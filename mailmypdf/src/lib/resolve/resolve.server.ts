import { createCase, loadCase, type WorkflowCase } from "@/lib/secure-core/case.server";
import type { AuthenticatedUserContext } from "@/lib/secure-core/auth.server";
import { prepareConversationalLetterMail } from "@/lib/mcp/direct-mail.server";
import { actionProviderFor, resolutionWorkflowById, type ResolutionWorkflow } from "./registry";

export class ResolveError extends Error {
  constructor(readonly status: number, message: string, readonly details?: unknown) { super(message); }
}

type JsonObject = Record<string, unknown>;
type ResolveContext = AuthenticatedUserContext;

function asObject(value: unknown): JsonObject { return value && typeof value === "object" && !Array.isArray(value) ? value as JsonObject : {}; }
function resolveWorkflowId(caseRow: WorkflowCase): string {
  if (!caseRow.workflow_id.startsWith("resolve:")) throw new ResolveError(409, "Matter is not a Resolve matter");
  return caseRow.workflow_id.slice("resolve:".length);
}
async function stateFor(matterId: string, context: ResolveContext) {
  const { data, error } = await context.supabase.from("resolve_matter_state").select("*").eq("matter_id", matterId).eq("owner_id", context.user.id).single();
  if (error || !data) throw new ResolveError(404, "Resolve matter state not found");
  return data;
}
async function factsFor(matterId: string, context: ResolveContext): Promise<JsonObject> {
  const { data, error } = await context.supabase.from("resolve_evidence").select("kind, data").eq("matter_id", matterId).eq("owner_id", context.user.id).order("created_at", { ascending: true });
  if (error) throw new ResolveError(500, "Unable to load matter evidence");
  return (data ?? []).reduce<JsonObject>((facts, row) => ({ ...facts, ...asObject(row.data) }), {});
}
function workflowForMatter(caseRow: WorkflowCase): ResolutionWorkflow {
  const workflow = resolutionWorkflowById(resolveWorkflowId(caseRow));
  if (!workflow) throw new ResolveError(404, "Resolution workflow not found");
  return workflow;
}
function missingFacts(workflow: ResolutionWorkflow, facts: JsonObject): string[] {
  return workflow.requiredFacts.filter((key) => facts[key] === undefined || facts[key] === null || facts[key] === "");
}
function address(facts: JsonObject, prefix: string) {
  return {
    name: String(facts[`${prefix}_name`] ?? ""),
    line1: String(facts[`${prefix}_address`] ?? ""),
    line2: typeof facts[`${prefix}_address_line2`] === "string" ? facts[`${prefix}_address_line2`] : null,
    city: String(facts[`${prefix}_city`] ?? ""),
    state: String(facts[`${prefix}_state`] ?? ""),
    postal: String(facts[`${prefix}_postal`] ?? ""),
  };
}
function securityDepositLetter(facts: JsonObject): string {
  const amount = Number(facts.deposit_amount_cents ?? 0) / 100;
  const moveOut = String(facts.move_out_date ?? "");
  const deadline = String(facts.demand_deadline ?? "30 days after receipt");
  return `FORMAL DEMAND FOR RETURN OF SECURITY DEPOSIT\n\n${String(facts.landlord_name ?? "Landlord")}\n${String(facts.landlord_address ?? "")}\n\nRe: Security deposit for ${String(facts.tenant_address ?? "the rental property")}\n\nI moved out on ${moveOut}. I paid a security deposit of $${amount.toFixed(2)}. I request the prompt return of the full deposit, or an itemized statement identifying each lawful deduction with supporting documentation.\n\nPlease send the deposit and any required accounting within ${deadline} of receiving this letter. This demand is based on the lease, the move-out condition, payment records, and correspondence retained with this matter. Nothing in this letter waives any rights or remedies.\n\nSincerely,\n${String(facts.tenant_name ?? "Tenant")}\n${String(facts.tenant_address ?? "")}`;
}

function billingDisputeLetter(facts: JsonObject): string {
  const amount = Number(facts.disputed_amount_cents ?? 0) / 100;
  return `FORMAL BILLING DISPUTE\n\n${String(facts.merchant_name ?? "Merchant")}\n${String(facts.merchant_address ?? "")}\n\nRe: Disputed charge dated ${String(facts.transaction_date ?? "")}\n\nI dispute a charge of $${amount.toFixed(2)} associated with my account. Please investigate the charge, correct the account if it is inaccurate or unauthorized, and provide a written explanation of the result. Please also pause collection activity on the disputed amount while the matter is reviewed.\n\nThe supporting records and prior correspondence are retained with this matter. Nothing in this letter waives any rights or remedies.\n\nSincerely,\n${String(facts.consumer_name ?? "Consumer")}\n${String(facts.consumer_address ?? "")}`;
}

function actionDraft(workflowId: string, facts: JsonObject) {
  if (workflowId === "billing-error-dispute") {
    return {
      title: "Billing-error dispute letter",
      senderPrefix: "consumer",
      recipientPrefix: "merchant",
      letterText: billingDisputeLetter(facts),
    };
  }
  return {
    title: "Security deposit demand letter",
    senderPrefix: "tenant",
    recipientPrefix: "landlord",
    letterText: securityDepositLetter(facts),
  };
}

export async function createResolveMatter(workflowId: string, context: ResolveContext) {
  const workflow = resolutionWorkflowById(workflowId);
  if (!workflow) throw new ResolveError(404, "Resolution workflow not found");
  const matter = await createCase({ workflowId: `resolve:${workflow.id}`, verticalId: "resolve" }, context);
  const { error } = await context.supabase.from("resolve_matter_state").insert({ matter_id: matter.id, owner_id: context.user.id, resolution_workflow_id: workflow.id, facts: {} });
  if (error) throw new ResolveError(500, "Matter was created but Resolve state could not be initialized");
  return { matter, workflow, state: "intake", nextAction: "Add facts and evidence with add_evidence." };
}

export async function addResolveEvidence(input: { matterId: string; kind: string; title: string; data: JsonObject; secureDocumentId?: string | null }, context: ResolveContext) {
  const matter = await loadCase(input.matterId, context);
  const workflow = workflowForMatter(matter);
  if (!workflow.evidenceKinds.includes(input.kind)) throw new ResolveError(400, `Evidence kind ${input.kind} is not supported by this workflow`);
  if (input.secureDocumentId) {
    const { data } = await context.supabase.from("secure_documents").select("id").eq("id", input.secureDocumentId).eq("owner_id", context.user.id).maybeSingle();
    if (!data) throw new ResolveError(404, "Secure evidence document not found");
  }
  const { data, error } = await context.supabase.from("resolve_evidence").insert({ matter_id: input.matterId, owner_id: context.user.id, kind: input.kind, title: input.title, data: input.data, secure_document_id: input.secureDocumentId ?? null }).select("*").single();
  if (error || !data) throw new ResolveError(500, "Unable to add evidence");
  const facts = await factsFor(input.matterId, context);
  const missing = missingFacts(workflow, facts);
  await context.supabase.from("resolve_matter_state").update({ facts, state: missing.length ? "intake" : "ready" }).eq("matter_id", input.matterId).eq("owner_id", context.user.id);
  return { evidence: data, state: missing.length ? "intake" : "ready", missingFacts: missing };
}

export async function getResolveMatter(matterId: string, context: ResolveContext) {
  const matter = await loadCase(matterId, context);
  const workflow = workflowForMatter(matter);
  const state = await stateFor(matterId, context);
  const [evidence, actions, deadlines, outcomes] = await Promise.all([
    context.supabase.from("resolve_evidence").select("*").eq("matter_id", matterId).eq("owner_id", context.user.id).order("created_at", { ascending: true }),
    context.supabase.from("resolve_actions").select("id, capability_id, provider_id, status, preview, provider_reference, approved_at, executed_at, created_at").eq("matter_id", matterId).eq("owner_id", context.user.id).order("created_at", { ascending: false }),
    context.supabase.from("resolve_deadlines").select("*").eq("matter_id", matterId).eq("owner_id", context.user.id).eq("status", "open").order("due_at", { ascending: true }),
    context.supabase.from("resolve_outcomes").select("*").eq("matter_id", matterId).eq("owner_id", context.user.id).order("created_at", { ascending: false }),
  ]);
  if (evidence.error || actions.error || deadlines.error || outcomes.error) throw new ResolveError(500, "Unable to load Resolve matter visibility");
  const facts = await factsFor(matterId, context);
  return { matter, workflow, state: { ...state, facts }, evidence: evidence.data ?? [], actions: actions.data ?? [], deadlines: deadlines.data ?? [], outcomes: outcomes.data ?? [], missingFacts: missingFacts(workflow, facts) };
}

export async function advanceResolveMatter(matterId: string, context: ResolveContext) {
  const snapshot = await getResolveMatter(matterId, context);
  const current = snapshot.state.state;
  const next = current === "intake" && snapshot.missingFacts.length === 0 ? "ready" : current === "ready" ? "action_pending" : current === "approved" ? "in_flight" : current;
  if (next !== current) await context.supabase.from("resolve_matter_state").update({ state: next }).eq("matter_id", matterId).eq("owner_id", context.user.id);
  return { matterId, previousState: current, state: next, nextActions: nextActions({ ...snapshot, state: { ...snapshot.state, state: next } }) };
}

export async function previewResolveAction(input: { matterId: string; capabilityId: string; idempotencyKey: string }, context: ResolveContext) {
  const snapshot = await getResolveMatter(input.matterId, context);
  const provider = actionProviderFor(input.capabilityId);
  if (!provider || !snapshot.workflow.capabilities.includes(input.capabilityId)) throw new ResolveError(400, "Capability is not available for this matter");
  if (snapshot.missingFacts.length) throw new ResolveError(409, "Matter is missing facts required to preview this action", { missingFacts: snapshot.missingFacts });
  const existing = await context.supabase.from("resolve_actions").select("*").eq("owner_id", context.user.id).eq("idempotency_key", input.idempotencyKey).maybeSingle();
  if (existing.error) throw new ResolveError(500, "Unable to check action idempotency");
  if (existing.data) return { action: existing.data, reused: true };
  const facts = snapshot.state.facts as JsonObject;
  const draft = actionDraft(snapshot.workflow.id, facts);
  const request = { letterText: draft.letterText, sender: address(facts, draft.senderPrefix), recipient: address(facts, draft.recipientPrefix), mailClass: "certified", color: false };
  const amountAtIssueCents = Number(facts.deposit_amount_cents ?? facts.disputed_amount_cents);
  const preview = { title: draft.title, provider: provider.title, irreversible: provider.irreversible, requiresFinalSendApproval: true, letterText: request.letterText, sender: request.sender, recipient: request.recipient, mailClass: request.mailClass, amountAtIssueCents };
  const { data, error } = await context.supabase.from("resolve_actions").insert({ matter_id: input.matterId, owner_id: context.user.id, capability_id: input.capabilityId, provider_id: provider.id, request, preview, idempotency_key: input.idempotencyKey }).select("*").single();
  if (error || !data) throw new ResolveError(error?.code === "23505" ? 409 : 500, "Unable to save action preview");
  await context.supabase.from("resolve_matter_state").update({ state: "action_pending" }).eq("matter_id", input.matterId).eq("owner_id", context.user.id);
  return { action: data, reused: false, nextAction: "Show the exact preview, then call approve_action." };
}

export async function approveResolveAction(actionId: string, context: ResolveContext) {
  const { data, error } = await context.supabase.from("resolve_actions").update({ status: "approved", approved_at: new Date().toISOString() }).eq("id", actionId).eq("owner_id", context.user.id).eq("status", "previewed").select("*").single();
  if (error || !data) throw new ResolveError(409, "Action is not available for approval");
  await context.supabase.from("resolve_matter_state").update({ state: "approved" }).eq("matter_id", data.matter_id).eq("owner_id", context.user.id);
  return { action: data, nextAction: "Call execute_action to prepare this approved mailing." };
}

export async function executeResolveAction(actionId: string, request: Request, context: ResolveContext) {
  const { data: action, error } = await context.supabase.from("resolve_actions").select("*").eq("id", actionId).eq("owner_id", context.user.id).maybeSingle();
  if (error || !action) throw new ResolveError(404, "Action not found");
  if (action.status !== "approved") throw new ResolveError(409, "Action must be approved before execution");
  const payload = asObject(action.request);
  try {
    const result = await prepareConversationalLetterMail(request, { letterText: payload.letterText, sender: payload.sender, recipient: payload.recipient, mailClass: payload.mailClass, color: payload.color, idempotencyKey: `resolve-${action.id}` });
    const order = asObject(asObject(result).order);
    const providerReference = typeof order.orderId === "string" ? order.orderId : null;
    await context.supabase.from("resolve_actions").update({ status: "prepared", provider_reference: providerReference, executed_at: new Date().toISOString() }).eq("id", action.id).eq("owner_id", context.user.id);
    await context.supabase.from("resolve_outcomes").insert({ matter_id: action.matter_id, owner_id: context.user.id, action_id: action.id, status: "prepared", summary: "MailMyPDF prepared the exact Resolve mailing for final review and send.", provider_reference: providerReference, metadata: { provider: "mailmypdf", result } });
    const dueAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
    await context.supabase.from("resolve_deadlines").insert({ matter_id: action.matter_id, owner_id: context.user.id, action_id: action.id, kind: "provider_follow_up", due_at: dueAt, description: "Review the recipient response or follow up on the prepared mailing." });
    await context.supabase.from("resolve_matter_state").update({ state: "in_flight" }).eq("matter_id", action.matter_id).eq("owner_id", context.user.id);
    return { actionId: action.id, provider: "mailmypdf", execution: "prepared_for_final_send", providerReference, result, nextAction: "Review the prepared mailing, then use the existing explicit payment/send flow." };
  } catch (error) {
    await context.supabase.from("resolve_actions").update({ status: "failed", error: { message: error instanceof Error ? error.message : "Provider failed" } }).eq("id", action.id).eq("owner_id", context.user.id);
    throw new ResolveError(502, "MailMyPDF could not prepare the action");
  }
}

function nextActions(snapshot: Awaited<ReturnType<typeof getResolveMatter>>) {
  if (snapshot.missingFacts.length) return [{ id: "add_evidence", reason: "Required facts are missing", missingFacts: snapshot.missingFacts }];
  if (snapshot.state.state === "ready") return [{ id: "advance_matter", reason: "Facts are complete" }];
  if (snapshot.state.state === "action_pending") return [{ id: "preview_action", reason: "Preview the demand letter" }];
  if (snapshot.state.state === "approved") return [{ id: "execute_action", reason: "Prepare the approved mailing" }];
  if (snapshot.state.state === "in_flight") return [{ id: "list_next_actions", reason: "Review provider status and follow-up deadline" }];
  return [];
}

export async function listResolveNextActions(matterId: string, context: ResolveContext) {
  const snapshot = await getResolveMatter(matterId, context);
  return { matterId, state: snapshot.state.state, actions: nextActions(snapshot), deadlines: snapshot.deadlines, outcomes: snapshot.outcomes };
}
