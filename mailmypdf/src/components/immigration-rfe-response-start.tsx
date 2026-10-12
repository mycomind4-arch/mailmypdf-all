import { useMemo, useState } from "react";
import { ArrowLeft, CheckCircle2, FileText, Loader2, LockKeyhole, UploadCloud } from "lucide-react";
import { Link } from "@tanstack/react-router";
import {
  analyzeWorkflowCase,
  approveWorkflowPacket,
  attachWorkflowDocument,
  checkoutWorkflowCase,
  createWorkflowCase,
  generateWorkflowDraft,
  previewWorkflowPacket,
  saveWorkflowDraft,
  saveWorkflowInput,
  uploadSecureWorkflowDocument,
  type MailingAddress,
  type PacketPreview,
  type WorkflowCaseDocument,
  type WorkflowAnalysis,
} from "../../../immigration-mail/workflows/immigration-filing-cover-letter/start/runtime-client";
import { workflowNavigationItem } from "@/lib/workflow-navigation";

const DEFAULT_WORKFLOW_ID = "uscis-rfe-response";
const VERTICAL_ID = "immigration-mail";
type Step = "source" | "facts" | "evidence" | "draft" | "review";

const EMPTY_ADDRESS: MailingAddress = { name: "", line1: "", line2: "", city: "", state: "", postal: "" };

export default function ImmigrationRfeResponseStart() {
  const workflowId = useMemo(() => {
    if (typeof window === "undefined") return DEFAULT_WORKFLOW_ID;
    const parts = window.location.pathname.split("/").filter(Boolean);
    return parts[parts.indexOf("workflows") + 2] ?? DEFAULT_WORKFLOW_ID;
  }, []);
  const entry = workflowNavigationItem(VERTICAL_ID, workflowId);
  const [step, setStep] = useState<Step>("source");
  const [caseId, setCaseId] = useState<string | null>(null);
  const [documents, setDocuments] = useState<WorkflowCaseDocument[]>([]);
  const [analysis, setAnalysis] = useState<WorkflowAnalysis | null>(null);
  const [draft, setDraft] = useState("");
  const [packet, setPacket] = useState<PacketPreview | null>(null);
  const [approvalId, setApprovalId] = useState<string | null>(null);
  const [recipient, setRecipient] = useState<MailingAddress>(EMPTY_ADDRESS);
  const [sender, setSender] = useState<MailingAddress>(EMPTY_ADDRESS);
  const [mailClass, setMailClass] = useState<"standard" | "certified" | "registered">("certified");
  const [input, setInput] = useState({
    applicantName: "",
    petitionerName: "",
    formNumber: "",
    receiptNumber: "",
    responsePosition: "",
    confirmedFacts: "",
    factsConfirmed: false,
    authorityReviewed: false,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const notice = documents.find((document) => document.role === "subject_notice");
  const cleanNotice = Boolean(notice?.usable && notice.security_status === "clean");
  const supporting = documents.filter((document) => document.role === "evidence");

  function setField(key: keyof typeof input, value: string | boolean) {
    setInput((current) => ({ ...current, [key]: value }));
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try { await action(); } catch (cause) { setError(cause instanceof Error ? cause.message : "The workflow could not continue."); }
    finally { setBusy(false); }
  }

  async function ensureCase() {
    if (caseId) return caseId;
    const created = await createWorkflowCase(workflowId, VERTICAL_ID);
    setCaseId(created.id);
    return created.id;
  }

  async function uploadNotice(file: File) {
    const id = await ensureCase();
    const uploaded = await uploadSecureWorkflowDocument({ file, workflowId, purpose: "uscis_rfe_notice" });
    const next = await attachWorkflowDocument({ caseId: id, documentId: uploaded.id, role: "subject_notice", position: 0 });
    setDocuments(next);
    setAnalysis(null);
    setPacket(null);
    setApprovalId(null);
  }

  async function analyzeNotice() {
    if (!caseId) throw new Error("Upload the RFE before analyzing it.");
    const next = await analyzeWorkflowCase(caseId);
    setAnalysis(next);
    setStep("facts");
  }

  async function saveFactsAndPrepareDraft() {
    const id = await ensureCase();
    await saveWorkflowInput(id, {
      applicantName: input.applicantName,
      petitionerName: input.petitionerName,
      formNumber: input.formNumber,
      receiptNumber: input.receiptNumber,
      responsePosition: input.responsePosition,
      confirmedFacts: input.confirmedFacts,
      factsConfirmed: input.factsConfirmed,
      authorityReviewed: input.authorityReviewed,
      "recipient-name": recipient.name,
      "recipient-address": [recipient.line1, recipient.line2, recipient.city, recipient.state, recipient.postal].filter(Boolean).join(", "),
    });
    const generated = await generateWorkflowDraft(id);
    setDraft(generated.bodyText);
    setStep("draft");
  }

  async function uploadEvidence(file: File) {
    const id = await ensureCase();
    const uploaded = await uploadSecureWorkflowDocument({ file, workflowId, purpose: "uscis_rfe_evidence" });
    setDocuments(await attachWorkflowDocument({ caseId: id, documentId: uploaded.id, role: "evidence", evidenceKind: "rfe_response_evidence", position: documents.length + 1 }));
    setPacket(null);
    setApprovalId(null);
  }

  async function preparePacket() {
    if (!caseId || !draft.trim()) throw new Error("Save a response draft before previewing the packet.");
    await saveWorkflowDraft(caseId, draft);
    setPacket(await previewWorkflowPacket(caseId, mailClass));
    setStep("review");
  }

  async function approvePacket() {
    if (!caseId || !packet) throw new Error("Preview the exact packet before approving it.");
    const approved = await approveWorkflowPacket({ caseId, preview: packet, recipient, mailClass });
    setApprovalId(approved.approvalId);
  }

  async function checkout() {
    if (!caseId || !approvalId) throw new Error("Approve the exact packet before checkout.");
    const result = await checkoutWorkflowCase({ caseId, approvalId, sender });
    window.location.assign(result.checkoutUrl);
  }

  const summary = useMemo(() => analysis?.result.summary ?? "The notice analysis will appear here after the RFE clears security checks.", [analysis]);
  if (!entry) return <div className="rounded-xl border border-rule bg-card p-8">Workflow not found.</div>;

  return <main className="mx-auto max-w-5xl px-5 py-8 sm:px-8 lg:py-12">
    <Link to="/dashboard/workflows/$sectionId/$workflowId" params={{ sectionId: VERTICAL_ID, workflowId }} className="inline-flex items-center gap-2 text-xs font-semibold text-cobalt"><ArrowLeft className="h-3.5 w-3.5" /> Back to workflow</Link>
    <div className="mt-6 flex items-start justify-between gap-5"><div><div className="postmark w-fit">Immigration Mail · source-first RFE response</div><h1 className="mt-3 font-serif text-4xl">{entry.workflow.label}</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">Start with the actual USCIS notice, map every request, organize evidence, review the exact response packet, and preserve the submission record.</p></div><LockKeyhole className="mt-2 hidden h-7 w-7 text-cobalt sm:block" /></div>
    <div className="mt-8 grid gap-2 sm:grid-cols-5">{(["source", "facts", "evidence", "draft", "review"] as Step[]).map((item, index) => <div key={item} className={`rounded-lg border px-3 py-3 text-xs ${step === item ? "border-cobalt bg-cobalt/5 text-cobalt" : "border-rule bg-card text-muted-foreground"}`}><span className="font-mono">0{index + 1}</span><span className="ml-2 capitalize">{item}</span></div>)}</div>
    {error ? <div role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div> : null}

    {step === "source" ? <section className="mt-6 rounded-xl border border-rule bg-card p-6"><h2 className="font-serif text-2xl">Upload the actual RFE</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Use the complete, readable notice. The workflow will not guess the response date, evidence requests, or submission address.</p><label className="mt-6 flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-cobalt/40 bg-cobalt/5 p-5 text-sm"><UploadCloud className="h-5 w-5 text-cobalt" /><span>Choose the USCIS RFE PDF or image<input type="file" accept="application/pdf,image/png,image/jpeg,image/tiff" className="sr-only" onChange={(event) => { const file = event.target.files?.[0]; if (file) void run(() => uploadNotice(file)); }} /></span></label>{notice ? <div className="mt-5 rounded-lg border border-rule px-4 py-3 text-sm"><FileText className="mr-2 inline h-4 w-4 text-cobalt" />{notice.filename}<span className="ml-2 text-xs text-muted-foreground">{notice.security_status}</span></div> : null}<button type="button" disabled={busy || !cleanNotice} onClick={() => void run(analyzeNotice)} className="mt-6 inline-flex items-center gap-2 rounded-full bg-cobalt px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Analyze notice</button></section> : null}

    {step === "facts" ? <section className="mt-6 rounded-xl border border-rule bg-card p-6"><h2 className="font-serif text-2xl">Confirm the RFE facts</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">The notice is the source of truth. Confirm the extracted details and add only facts you can support.</p><div className="mt-5 rounded-lg bg-paper-deep p-4 text-sm leading-6"><div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Notice analysis</div><p className="mt-2">{summary}</p></div><div className="mt-5 grid gap-4 sm:grid-cols-2"><Field label="Applicant or beneficiary" value={input.applicantName} onChange={(value) => setField("applicantName", value)} /><Field label="Petitioner, if applicable" value={input.petitionerName} onChange={(value) => setField("petitionerName", value)} /><Field label="Form or benefit type" value={input.formNumber} onChange={(value) => setField("formNumber", value)} placeholder="I-485, I-140, H-1B…" /><Field label="Receipt number" value={input.receiptNumber} onChange={(value) => setField("receiptNumber", value)} /></div><Field label="Response position for the requested items" value={input.responsePosition} onChange={(value) => setField("responsePosition", value)} multiline placeholder="What you are providing, explaining, or unable to provide" /><Field label="Confirmed facts and context" value={input.confirmedFacts} onChange={(value) => setField("confirmedFacts", value)} multiline /><label className="mt-5 flex items-start gap-3 text-sm"><input type="checkbox" checked={input.factsConfirmed} onChange={(event) => setField("factsConfirmed", event.target.checked)} className="mt-1" /><span>I confirm these facts and dates are accurate to the best of my knowledge.</span></label><label className="mt-3 flex items-start gap-3 text-sm"><input type="checkbox" checked={input.authorityReviewed} onChange={(event) => setField("authorityReviewed", event.target.checked)} className="mt-1" /><span>I reviewed the current instructions in the actual USCIS notice. I understand this is not legal advice.</span></label><AddressFields label="Response destination from the RFE" value={recipient} onChange={setRecipient} /><button type="button" disabled={busy} onClick={() => void run(saveFactsAndPrepareDraft)} className="mt-6 inline-flex items-center gap-2 rounded-full bg-cobalt px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Save facts and prepare draft</button></section> : null}

    {step === "evidence" ? <section className="mt-6 rounded-xl border border-rule bg-card p-6"><h2 className="font-serif text-2xl">Organize RFE evidence</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Upload only documents you intend to include. The packet should answer the notice item by item and keep translations with the evidence they support.</p><label className="mt-6 flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-cobalt/40 bg-cobalt/5 p-5 text-sm"><UploadCloud className="h-5 w-5 text-cobalt" /><span>Choose supporting documents<input type="file" multiple accept="application/pdf,image/png,image/jpeg,image/tiff" className="sr-only" onChange={(event) => { const files = Array.from(event.target.files ?? []); void run(async () => { for (const file of files) await uploadEvidence(file); }); }} /></span></label><div className="mt-5 space-y-2">{supporting.map((document) => <div key={document.id} className="flex items-center justify-between rounded-lg border border-rule px-4 py-3 text-sm"><span><FileText className="mr-2 inline h-4 w-4 text-cobalt" />{document.filename}</span><span className="text-xs text-muted-foreground">{document.security_status}</span></div>)}</div><button type="button" onClick={() => setStep("draft")} className="mt-6 rounded-full bg-cobalt px-5 py-3 text-sm font-semibold text-white">Continue to response draft</button></section> : null}

    {step === "draft" ? <section className="mt-6 rounded-xl border border-rule bg-card p-6"><h2 className="font-serif text-2xl">Review the response draft</h2><p className="mt-2 text-sm leading-6 text-muted-foreground">Edit the response in your own words. It should answer the notice, not promise a result.</p><textarea value={draft} onChange={(event) => setDraft(event.target.value)} className="mt-5 min-h-[460px] w-full rounded-lg border border-rule bg-background p-4 text-sm leading-7 outline-none focus:border-cobalt" /><div className="mt-5 flex flex-wrap gap-3"><button type="button" onClick={() => setStep("evidence")} className="rounded-full border border-rule px-5 py-3 text-sm font-semibold">Add or review evidence</button><button type="button" disabled={busy || !draft.trim()} onClick={() => void run(preparePacket)} className="rounded-full bg-cobalt px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">Save draft and preview packet</button></div></section> : null}

    {step === "review" ? <section className="mt-6 rounded-xl border border-rule bg-card p-6"><h2 className="font-serif text-2xl">Review the exact response packet</h2><div className="mt-5 grid gap-4 sm:grid-cols-3"><div className="rounded-lg bg-paper-deep p-4"><div className="text-xs text-muted-foreground">Packet hash</div><div className="mt-2 break-all font-mono text-xs">{packet?.packetSha256 ?? "—"}</div></div><div className="rounded-lg bg-paper-deep p-4"><div className="text-xs text-muted-foreground">Pages</div><div className="mt-2 font-serif text-2xl">{(packet?.responsePages ?? 0) + (packet?.supportingPages ?? 0)}</div></div><div className="rounded-lg bg-paper-deep p-4"><div className="text-xs text-muted-foreground">Total</div><div className="mt-2 font-serif text-2xl">${((packet?.quote.totalCents ?? 0) / 100).toFixed(2)}</div></div></div><div className="mt-5"><label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Mail class<select value={mailClass} onChange={(event) => setMailClass(event.target.value as typeof mailClass)} className="ml-3 rounded border border-rule bg-background px-3 py-2 text-sm"><option value="standard">Standard</option><option value="certified">Certified</option><option value="registered">Registered</option></select></label></div>{approvalId ? <div className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"><CheckCircle2 className="mr-2 inline h-4 w-4" />Exact packet approved. Add a sender address to continue.</div> : <button type="button" disabled={busy} onClick={() => void run(approvePacket)} className="mt-6 rounded-full bg-cobalt px-5 py-3 text-sm font-semibold text-white">Approve exact packet</button>}<AddressFields label="Sender" value={sender} onChange={setSender} /><button type="button" disabled={busy || !approvalId} onClick={() => void run(checkout)} className="mt-5 rounded-full border border-cobalt px-5 py-3 text-sm font-semibold text-cobalt">Continue to secure checkout</button></section> : null}
  </main>;
}

function Field({ label, value, onChange, multiline = false, placeholder }: { label: string; value: string; onChange: (value: string) => void; multiline?: boolean; placeholder?: string }) {
  const className = "mt-2 w-full rounded-lg border border-rule bg-background px-3 py-2.5 text-sm outline-none focus:border-cobalt";
  return <label className="mt-4 block text-sm font-medium">{label}{multiline ? <textarea value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} rows={4} className={className} /> : <input value={value} placeholder={placeholder} onChange={(event) => onChange(event.target.value)} className={className} />}</label>;
}

function AddressFields({ label, value, onChange }: { label: string; value: MailingAddress; onChange: (value: MailingAddress) => void }) {
  const set = (key: keyof MailingAddress, next: string) => onChange({ ...value, [key]: next });
  return <fieldset className="mt-6 rounded-lg border border-rule p-4 sm:col-span-2"><legend className="px-2 text-sm font-semibold">{label}</legend><div className="grid gap-3 sm:grid-cols-2"><Field label="Name" value={value.name} onChange={(next) => set("name", next)} /><Field label="Address line" value={value.line1} onChange={(next) => set("line1", next)} /><Field label="City" value={value.city} onChange={(next) => set("city", next)} /><Field label="State" value={value.state} onChange={(next) => set("state", next)} /><Field label="Postal code" value={value.postal} onChange={(next) => set("postal", next)} /></div></fieldset>;
}
