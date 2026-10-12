import type {
  NoticeResponseWorkflowProfile,
  WorkflowMatterAnalysis,
  WorkflowMatterDocument,
} from "@mailmypdf/workflows";
import { findUnresolvedPlaceholders } from "@mailmypdf/workflows";
import { isIsoDate } from "./dates";
import { evidenceReviewIsCurrent, includedEvidenceReady } from "./facts";
import { allItemsAnswered } from "./items";
import {
  NOTICE_STEP_IDS,
  type DraftCheckResult,
  type NoticeLocalState,
  type NoticeStepId,
  type ReviewItem,
  type StepGate,
} from "./types";

export interface GateInput {
  profile: NoticeResponseWorkflowProfile;
  documents: readonly WorkflowMatterDocument[];
  analysis: WorkflowMatterAnalysis | null;
  /** The input the runtime has stored (not the unsaved form). */
  savedInput: Record<string, unknown> | null;
  savedDraft: string | null;
  approval: { approvalId: string; packetSha256: string } | null;
  items: readonly ReviewItem[];
  local: NoticeLocalState;
  /** Result of the checks run on the *saved* draft text. */
  checks: DraftCheckResult | null;
  /** True when the notice type chosen on the welcome step cannot be handled here. */
  noticeTypeBlocked: boolean;
}

export type NoticeGates = Readonly<Record<NoticeStepId, StepGate>>;

function gate(blockers: string[]): StepGate {
  return { complete: blockers.length === 0, blockers };
}

export function sourceNotice(
  documents: readonly WorkflowMatterDocument[],
): WorkflowMatterDocument | null {
  return documents.find((document) => document.role === "subject_notice") ?? null;
}

/** The reply-by date we rely on: what the person confirmed, never one we derive. */
export function effectiveResponseDate(
  local: Pick<NoticeLocalState, "responseDateInput">,
  analysis: WorkflowMatterAnalysis | null,
): string | null {
  if (isIsoDate(local.responseDateInput)) return local.responseDateInput;
  const read = analysis?.result.deadline ?? null;
  return isIsoDate(read) ? read : null;
}

export function evaluateGates(input: GateInput): NoticeGates {
  const { documents, analysis, savedInput, local } = input;
  const notice = sourceNotice(documents);
  const noticeClean = Boolean(notice?.usable && notice.securityStatus === "clean");
  const analysisReady = Boolean(
    analysis?.result.summary && notice && analysis.documentId === notice.documentId,
  );

  const welcomeBlockers: string[] = [];
  if (!notice) {
    if (!local.noticeType) welcomeBlockers.push("Tell us which notice you have.");
    else if (input.noticeTypeBlocked)
      welcomeBlockers.push("This tool is not built for the notice you chose.");
    if (!local.welcomeAck) welcomeBlockers.push("Press “Let’s begin” when you are ready.");
  }

  const uploadBlockers: string[] = [];
  if (!notice) uploadBlockers.push("Upload your notice.");
  else if (notice.securityStatus === "rejected")
    uploadBlockers.push("That file could not be used. Please upload a different copy.");
  else if (!noticeClean) uploadBlockers.push("Waiting for the security scan to finish.");
  else if (!analysisReady) uploadBlockers.push("Reading your notice…");

  const detailsBlockers: string[] = [];
  const text = (key: string): string =>
    typeof savedInput?.[key] === "string" ? (savedInput[key] as string).trim() : "";
  if (!text("taxpayerName")) detailsBlockers.push("Add your name.");
  if (!text("taxpayerAddress")) detailsBlockers.push("Add your mailing address.");
  if (savedInput?.factsConfirmed !== true)
    detailsBlockers.push("Confirm the details above are right.");

  const itemsBlockers: string[] = [];
  if (input.items.length === 0) itemsBlockers.push("We are still preparing your items.");
  else if (!allItemsAnswered(input.items, local.itemDecisions))
    itemsBlockers.push("Answer every item: agree, partly agree, or disagree.");
  else if (!local.itemsConfirmed) itemsBlockers.push("Save your answers to continue.");

  const recordsBlockers: string[] = [];
  if (!includedEvidenceReady(documents))
    recordsBlockers.push("Every file you included must finish its security scan.");
  if (!evidenceReviewIsCurrent(savedInput, documents))
    recordsBlockers.push("Confirm your set of records.");

  const timelineBlockers: string[] = [];
  const date = effectiveResponseDate(local, analysis);
  if (!date && !local.noDateAcknowledged)
    timelineBlockers.push(
      "Enter the reply-by date printed on your notice, or tell us you can’t find one.",
    );
  if (!local.timelineConfirmed) timelineBlockers.push("Confirm your reply-by date.");

  const draftBlockers: string[] = [];
  if (!input.savedDraft?.trim()) draftBlockers.push("Generate or write your letter, then save it.");
  else if (findUnresolvedPlaceholders(input.savedDraft).length > 0)
    draftBlockers.push("Fill in the bracketed placeholders in your letter.");
  if (local.draftStale)
    draftBlockers.push(
      "Your answers changed after this letter was made. Regenerate it, or confirm it still matches.",
    );

  const reviewBlockers: string[] = [];
  if (!input.checks) reviewBlockers.push("Run the checks on your saved letter.");
  else if (input.checks.blocking.length > 0) {
    const count = input.checks.blocking.length;
    reviewBlockers.push(`${count} thing${count === 1 ? "" : "s"} must be fixed before mailing.`);
  } else if (input.checks.warnings.length > 0 && !local.warningsAcknowledged) {
    reviewBlockers.push("Look over the suggestions and tick the box to continue.");
  }

  const approveBlockers: string[] = [];
  if (!input.approval) approveBlockers.push("Approve the exact packet.");
  else if (local.approvalStale)
    approveBlockers.push("Something changed after you approved. Approve the new packet.");

  const mailBlockers: string[] = [];
  if (!input.approval) mailBlockers.push("Approve the exact packet first.");
  else if (!local.checkoutStarted) mailBlockers.push("Continue to secure payment.");

  return {
    welcome: gate(welcomeBlockers),
    upload: gate(uploadBlockers),
    details: gate(detailsBlockers),
    items: gate(itemsBlockers),
    records: gate(recordsBlockers),
    timeline: gate(timelineBlockers),
    draft: gate(draftBlockers),
    review: gate(reviewBlockers),
    approve: gate(approveBlockers),
    mail: gate(mailBlockers),
  };
}

/** A step can be opened once every earlier step is complete. */
export function canEnterStep(gates: NoticeGates, stepId: NoticeStepId): boolean {
  const index = NOTICE_STEP_IDS.indexOf(stepId);
  return NOTICE_STEP_IDS.slice(0, index).every((id) => gates[id].complete);
}

/** First incomplete step (where a returning person should land). */
export function firstIncompleteStep(gates: NoticeGates): NoticeStepId {
  return NOTICE_STEP_IDS.find((id) => !gates[id].complete) ?? "mail";
}

export function completedStepIds(gates: NoticeGates): NoticeStepId[] {
  return NOTICE_STEP_IDS.filter((id) => gates[id].complete);
}
