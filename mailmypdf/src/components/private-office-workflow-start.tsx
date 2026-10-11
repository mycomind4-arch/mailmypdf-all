import { useMemo, useState } from "react";
import { ArrowLeft, CheckCircle2, FileText, Loader2, LockKeyhole, UploadCloud } from "lucide-react";
import { Link } from "@tanstack/react-router";
import {
  approveWorkflowPacket,
  attachWorkflowDocument,
  checkoutWorkflowCase,
  createWorkflowCase,
  generateWorkflowDraft,
  loadWorkflowDraft,
  previewWorkflowPacket,
  saveWorkflowDraft,
  saveWorkflowInput,
  uploadSecureWorkflowDocument,
  type MailingAddress,
  type PacketPreview,
  type WorkflowCaseDocument,
} from "@mailmypdf/workflows";
import { workflowNavigationItem } from "@/lib/workflow-navigation";

type Step = "facts" | "documents" | "draft" | "review";

const emptyAddress = (): MailingAddress => ({ name: "", line1: "", line2: "", city: "", state: "", postal: "" });

export default function PrivateOfficeWorkflowStart() {
  const workflowId = useMemo(() => {
    if (typeof window === "undefined") return "trust-beneficiary-notice";
    const parts = window.location.pathname.split("/").filter(Boolean);
    return parts[parts.indexOf("workflows") + 2] ?? "trust-beneficiary-notice";
  }, []);
  const entry = workflowNavigationItem("private-office", workflowId);
  const [step, setStep] = useState<Step>("facts");
  const [caseId, setCaseId] = useState<string | null>(null);
  const [documents, setDocuments] = useState<WorkflowCaseDocument[]>([]);
  const [draft, setDraft] = useState("");
  const [packet, setPacket] = useState<PacketPreview | null>(null);
  const [approvalId, setApprovalId] = useState<string | null>(null);
  const [recipient, setRecipient] = useState<MailingAddress>(emptyAddress());
  const [sender, setSender] = useState<MailingAddress>(emptyAddress());
  const [input, setInput] = useState({
    matterTitle: entry?.workflow.label ?? "Private Office matter",
    jurisdiction: "",
    decedentOrTrustName: "",
    userRole: "",
    knownDates: "",
    facts: "",
    requestedAction: "",
    factsConfirmed: false,
    authorityReviewed: false,
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [mailClass, setMailClass] = useState<"standard" | "certified" | "registered">("certified");

  function updateInput(key: keyof typeof input, value: string | boolean) {
    setInput((current) => ({ ...current, [key]: value }));
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    setError(null);
    try { await action(); } catch (caught) { setError(caught instanceof Error ? caught.message : "The workflow could not continue."); }
    finally { setBusy(false); }
  }

  async function ensureCase() {
    if (caseId) return caseId;
    const created = await createWorkflowCase(workflowId, "private-office");
    setCaseId(created.id);
    return created.id;
  }

  async function saveFactsAndDraft() {
    const id = await ensureCase();
    await saveWorkflowInput(id, {
      "matter-title": input.matterTitle,
      jurisdiction: input.jurisdiction,
      "decedent-or-trust-name": input.decedentOrTrustName,
      "user-role": input.userRole,
      "recipient-name": recipient.name,
      "recipient-address": [recipient.line1, recipient.line2, recipient.city, recipient.state, recipient.postal].filter(Boolean).join(", "),
      "known-dates": input.knownDates,
      facts: input.facts,
      "requested-action": input.requestedAction,
      "facts-confirmed": input.factsConfirmed,
      "authority-reviewed": input.authorityReviewed,
    });
    const generated = await generateWorkflowDraft(id);
    setDraft(generated.bodyText);
    setStep("draft");
  }

  async function addDocument(file: File, role: "subject_notice" | "evidence") {
    const id = await ensureCase();
    const uploaded = await uploadSecureWorkflowDocument({ file, workflowId, purpose: role });
    const next = await attachWorkflowDocument({ caseId: id, documentId: uploaded.id, role });
    setDocuments(next);
  }

  async function preparePacket() {
    const id = await ensureCase();
    await saveWorkflowDraft(id, draft);
    const preview = await previewWorkflowPacket(id, mailClass);
    setPacket(preview);
    setStep("review");
  }

  async function approvePacketAndContinue() {
    if (!caseId || !packet) throw new Error("Review the packet before approving it.");
    const approved = await approveWorkflowPacket({ caseId, preview: packet, recipient, mailClass });
    setApprovalId(approved.approvalId);
  }

  async function checkout() {
    if (!caseId || !approvalId) throw new Error("Approve the exact packet before checkout.");
    const result = await checkoutWorkflowCase({ caseId, approvalId, sender });
    window.location.assign(result.checkoutUrl);
  }

  if (!entry) return <div className="rounded-xl border border-rule bg-card p-8">Workflow not found.</div>;

  return <main className="mx-auto max-w-5xl px-5 py-8 sm:px-8 lg:py-12">
    <Link to="/dashboard/workflows/$sectionId/$workflowId" params={{ sectionId: "private-office", workflowId }} className="inline-flex items-center gap-2 text-xs font-semibold text-cobalt"><ArrowLeft className="h-3.5 w-3.5" /> Back to workflow</Link>
    <div className="mt-6 flex items-start justify-between gap-5"><div><div className="postmark w-fit">Private Office · secure matter</div><h1 className="mt-3 font-serif text-4xl">{entry.workflow.label}</h1><p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">Organize the record, confirm the facts, prepare reviewable correspondence, and keep the exact packet behind an explicit approval gate.</p></div><LockKeyhole className="mt-2 hidden h-7 w-7 text-cobalt sm:block" /></div>
    <div className="mt-8 grid gap-2 sm:grid-cols-4">{(["facts", "documents", "draft", "review"] as Step[]).map((item, index) => <div key={item} className={`rounded-lg border px-3 py-3 text-xs ${step === item ? "border-cobalt bg-cobalt/5 text-cobalt" : "border-rule bg-card text-muted-foreground"}`}><span className="font-mono">0{index + 1}</span><span className="ml-2 capitalize">{item}</span></div>)}</div>
    {error ? <div role="alert" className="mt-6 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{error}</div> : null}

    {step === "facts" ? <section className="mt-6 rounded-xl border border-rule bg-card p-6"><h2 className="font-serif text-2xl">Matter facts</h2><p className="mt-2 text-sm text-muted-foreground">Use known facts only. If something is uncertain, say so explicitly.</p><div className="mt-6 grid gap-4 sm:grid-cols-2"><Field label="Matter title" value={input.matterTitle} onChange={(v) => updateInput("matterTitle", v)} /><Field label="Decedent, trust, or estate name" value={input.decedentOrTrustName} onChange={(v) => updateInput("decedentOrTrustName", v)} /><Field label="Your role" value={input.userRole} onChange={(v) => updateInput("userRole", v)} placeholder="Beneficiary, executor, trustee, heir…" /><Field label="Jurisdiction" value={input.jurisdiction} onChange={(v) => updateInput("jurisdiction", v)} placeholder="State, county, court, or governing document" /></div><Field label="Known dates and deadlines" value={input.knownDates} onChange={(v) => updateInput("knownDates", v)} multiline /><Field label="What happened?" value={input.facts} onChange={(v) => updateInput("facts", v)} multiline /><Field label="What would you like the recipient to do?" value={input.requestedAction} onChange={(v) => updateInput("requestedAction", v)} multiline /><label className="mt-5 flex items-start gap-3 text-sm"><input type="checkbox" checked={input.factsConfirmed} onChange={(e) => updateInput("factsConfirmed", e.target.checked)} className="mt-1" /><span>I confirm these facts and dates are accurate to the best of my knowledge.</span></label><label className="mt-3 flex items-start gap-3 text-sm"><input type="checkbox" checked={input.authorityReviewed} onChange={(e) => updateInput("authorityReviewed", e.target.checked)} className="mt-1" /><span>I have reviewed the relevant trust, probate, court, or jurisdiction instructions and understand this is not legal advice.</span></label><AddressFields label="Recipient" value={recipient} onChange={setRecipient} /><button type="button" disabled={busy} onClick={() => void run(saveFactsAndDraft)} className="mt-6 inline-flex items-center gap-2 rounded-full bg-cobalt px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">{busy ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Save facts and prepare draft</button></section> : null}

    {step === "draft" ? <section className="mt-6 rounded-xl border border-rule bg-card p-6"><h2 className="font-serif text-2xl">Reviewable draft</h2><textarea value={draft} onChange={(e) => setDraft(e.target.value)} className="mt-5 min-h-[420px] w-full rounded-lg border border-rule bg-background p-4 text-sm leading-7 outline-none focus:border-cobalt" /><div className="mt-5 flex flex-wrap gap-3"><button type="button" onClick={() => setStep("documents")} className="rounded-full border border-rule px-5 py-3 text-sm font-semibold">Add supporting records</button><button type="button" disabled={busy || !draft.trim()} onClick={() => void run(preparePacket)} className="rounded-full bg-cobalt px-5 py-3 text-sm font-semibold text-white disabled:opacity-50">Save draft and preview packet</button></div></section> : null}

    {step === "documents" ? <section className="mt-6 rounded-xl border border-rule bg-card p-6"><h2 className="font-serif text-2xl">Supporting records</h2><p className="mt-2 text-sm text-muted-foreground">Upload the trust instrument, probate notice, accounting, correspondence, or other records you want attached. Security scanning must clear before they can be included.</p><label className="mt-6 flex cursor-pointer items-center gap-3 rounded-lg border border-dashed border-cobalt/40 bg-cobalt/5 p-5 text-sm"><UploadCloud className="h-5 w-5 text-cobalt" /><span>Choose a document<input type="file" className="sr-only" onChange={(e) => { const file = e.target.files?.[0]; if (file) void run(() => addDocument(file, "evidence")); }} /></span></label><div className="mt-5 space-y-2">{documents.map((document) => <div key={document.id} className="flex items-center justify-between rounded-lg border border-rule px-4 py-3 text-sm"><span className="flex items-center gap-2"><FileText className="h-4 w-4 text-cobalt" />{document.filename}</span><span className="text-xs text-muted-foreground">{document.security_status}</span></div>)}</div><button type="button" onClick={() => setStep("draft")} className="mt-6 rounded-full bg-cobalt px-5 py-3 text-sm font-semibold text-white">Return to draft</button></section> : null}

    {step === "review" ? <section className="mt-6 rounded-xl border border-rule bg-card p-6"><h2 className="font-serif text-2xl">Exact packet review</h2><div className="mt-5 grid gap-4 sm:grid-cols-3"><div className="rounded-lg bg-paper-deep p-4"><div className="text-xs text-muted-foreground">Packet hash</div><div className="mt-2 break-all font-mono text-xs">{packet?.packetSha256 ?? "—"}</div></div><div className="rounded-lg bg-paper-deep p-4"><div className="text-xs text-muted-foreground">Pages</div><div className="mt-2 font-serif text-2xl">{(packet?.responsePages ?? 0) + (packet?.supportingPages ?? 0)}</div></div><div className="rounded-lg bg-paper-deep p-4"><div className="text-xs text-muted-foreground">Total</div><div className="mt-2 font-serif text-2xl">${((packet?.quote.totalCents ?? 0) / 100).toFixed(2)}</div></div></div><div className="mt-5"><label className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Mail class<select value={mailClass} onChange={(e) => setMailClass(e.target.value as typeof mailClass)} className="ml-3 rounded border border-rule bg-background px-3 py-2 text-sm"><option value="standard">Standard</option><option value="certified">Certified</option><option value="registered">Registered</option></select></label></div>{approvalId ? <div className="mt-6 rounded-lg border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900"><CheckCircle2 className="mr-2 inline h-4 w-4" />Exact packet approved. Add the sender address to continue to checkout.</div> : <button type="button" disabled={busy} onClick={() => void run(approvePacketAndContinue)} className="mt-6 rounded-full bg-cobalt px-5 py-3 text-sm font-semibold text-white">Approve exact packet</button>}<AddressFields label="Sender" value={sender} onChange={setSender} /><button type="button" disabled={busy || !approvalId} onClick={() => void run(checkout)} className="mt-5 rounded-full border border-cobalt px-5 py-3 text-sm font-semibold text-cobalt">Continue to secure checkout</button></section> : null}
  </main>;
}

function Field({ label, value, onChange, multiline = false, placeholder }: { label: string; value: string; onChange: (value: string) => void; multiline?: boolean; placeholder?: string }) {
  const props = { value, placeholder, onChange: (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => onChange(event.target.value), className: "mt-2 w-full rounded-lg border border-rule bg-background px-3 py-2.5 text-sm outline-none focus:border-cobalt" };
  return <label className="mt-4 block text-sm font-medium">{label}{multiline ? <textarea {...props} rows={4} /> : <input {...props} />}</label>;
}

function AddressFields({ label, value, onChange }: { label: string; value: MailingAddress; onChange: (value: MailingAddress) => void }) {
  const set = (key: keyof MailingAddress, next: string) => onChange({ ...value, [key]: next });
  return <fieldset className="mt-6 rounded-lg border border-rule p-4 sm:col-span-2"><legend className="px-2 text-sm font-semibold">{label}</legend><div className="grid gap-3 sm:grid-cols-2"><Field label="Name" value={value.name} onChange={(v) => set("name", v)} /><Field label="Address line" value={value.line1} onChange={(v) => set("line1", v)} /><Field label="City" value={value.city} onChange={(v) => set("city", v)} /><Field label="State" value={value.state} onChange={(v) => set("state", v)} /><Field label="Postal code" value={value.postal} onChange={(v) => set("postal", v)} /></div></fieldset>;
}
