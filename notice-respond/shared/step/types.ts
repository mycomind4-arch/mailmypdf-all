import type { ReactNode } from "react";
import type {
  NoticeResponseWorkflowProfile,
  WorkflowMailingAddress,
  WorkflowMatterAnalysis,
} from "@mailmypdf/workflows";

/** Ordered ids of the guided Notice Respond steps. Mail is always last. */
export const NOTICE_STEP_IDS = [
  "welcome",
  "upload",
  "details",
  "items",
  "records",
  "timeline",
  "draft",
  "review",
  "approve",
  "mail",
] as const;

export type NoticeStepId = (typeof NOTICE_STEP_IDS)[number];

/** Short labels: the stepper has to stay legible on a 390px phone. */
export const NOTICE_STEP_LABELS: Readonly<Record<NoticeStepId, string>> = {
  welcome: "Welcome",
  upload: "Upload",
  details: "Details",
  items: "Each item",
  records: "Records",
  timeline: "Deadline",
  draft: "Draft",
  review: "Checks",
  approve: "Approve",
  mail: "Pay & mail",
};

export type ItemDecision = "agree" | "partly" | "disagree";

export const ITEM_DECISION_LABELS: Readonly<Record<ItemDecision, string>> = {
  agree: "I agree",
  partly: "I partly agree",
  disagree: "I disagree",
};

/** One thing the notice proposes, answered one card at a time. */
export interface ReviewItem {
  id: string;
  title: string;
  /** Plain-language description taken from the notice or its analysis. */
  summary: string;
  irsAmount?: string | null;
  userAmount?: string | null;
  difference?: string | null;
  /** Records that would normally back up a disagreement on this item. */
  evidenceNeeded: readonly string[];
  /** Neutral possibilities to consider; never conclusions about who is right. */
  possibleExplanations: readonly string[];
}

export interface ItemResponse {
  decision: ItemDecision | null;
  note: string;
}

export type ItemResponses = Readonly<Record<string, ItemResponse>>;

/** A line in the per-item records checklist. */
export interface RecordsChecklistEntry {
  id: string;
  label: string;
  purpose: string;
  requirement: "required" | "recommended" | "optional";
  /** Evidence `kind` values that satisfy this entry once uploaded and included. */
  satisfiedByKinds: readonly string[];
  /** Kind pre-selected when the person uploads from this row. */
  uploadKind: string;
  /**
   * When true the row is satisfied only by documents the person attached from
   * this very row (used for generic kinds like "other").
   */
  linkedOnly?: boolean;
}

export type CheckSeverity = "block" | "error" | "warning" | "info";

export interface DraftCheckFinding {
  id: string;
  passed: boolean;
  severity: CheckSeverity;
  /** Which validator pass produced it: 1 = letter structure, 2 = notice facts. */
  pass: 1 | 2 | "gate";
  title: string;
  detail: string;
  /** Plain-language "how to fix this". */
  fix: string;
}

export interface DraftCheckResult {
  findings: readonly DraftCheckFinding[];
  /** Failed findings that stop the packet from being built or approved. */
  blocking: readonly DraftCheckFinding[];
  /** Failed findings worth a look that do not block. */
  warnings: readonly DraftCheckFinding[];
  placeholders: readonly string[];
  passed: boolean;
}

export interface DraftCheckInput {
  draft: string;
  analysis: WorkflowMatterAnalysis | null;
  items: readonly ReviewItem[];
  responses: ItemResponses;
  /** Free text the person supplied (used to recognise amounts they typed). */
  userFacts: string;
  includedEvidenceKinds: readonly string[];
  /** Reply-by date the person confirmed, when it differs from the notice read. */
  confirmedResponseDate: string | null;
}

export interface NoticeStepCopy {
  /** Page title shown in the breadcrumb/shell (defaults to the profile title). */
  title?: string;
  subtitle: string;
  welcomeHeading: string;
  /** "What this is, and what it is not" paragraphs. */
  whatThisIs: readonly string[];
  /** What the person should have within reach. */
  whatYouNeed: readonly string[];
  /** Reassurance shown on the welcome step. */
  reassurance: readonly string[];
  triage: {
    question: string;
    options: readonly {
      value: string;
      label: string;
      /** When set the person is told this tool is not built for that notice. */
      blocker?: string;
    }[];
  };
  deadline: {
    /** Neutral general guidance, with the notice's own date taking priority. */
    general: string;
    moreTime: string;
    dateLabel: string;
    dateHint: string;
    mailTiming: string;
  };
  notDoing: readonly string[];
  disclaimer: string;
  /** Step-7 notes about the position-selection and drafting. */
  draftingNotes: readonly string[];
  recipient: {
    sourceHint: string;
    notFoundHint: string;
    genericWarning: string;
    copiesReminder: string;
    perPageNote: string;
  };
  afterMailing: {
    outcomes: readonly { label: string; text: string }[];
    ifIrsReplies: readonly string[];
  };
}

export interface NoticeStepExtras {
  copy: NoticeStepCopy;
  /** Turns the stored notice analysis into one card per proposed item. */
  buildItems(analysis: WorkflowMatterAnalysis | null): ReviewItem[];
  /** The per-item records checklist (profile-specific). */
  buildChecklist(
    analysis: WorkflowMatterAnalysis | null,
    items: readonly ReviewItem[],
  ): RecordsChecklistEntry[];
  /** Real validator for this notice type (two-pass for CP2000). */
  runDraftChecks(input: DraftCheckInput): DraftCheckResult;
  /** Notice-specific body of each item card (amounts, possible explanations). */
  renderItemBody?(item: ReviewItem): ReactNode;
  /** Notice-specific flags shown above the item cards (read-only). */
  renderItemsIntro?(analysis: WorkflowMatterAnalysis | null): ReactNode;
  /** Extra notice-specific facts shown above the details form. */
  renderDetailsExtras?(analysis: WorkflowMatterAnalysis | null): ReactNode;
  /** Maps all item responses to one of the profile's response-mode values. */
  deriveResponseMode?(
    items: readonly ReviewItem[],
    responses: ItemResponses,
    profile: NoticeResponseWorkflowProfile,
  ): string;
}

export type NoticeMailClassId = "standard" | "certified" | "certified_return_receipt";

export interface NoticeLocalState {
  welcomeAck: boolean;
  noticeType: string;
  /** Reply-by date typed from the notice (ISO). Empty until provided. */
  responseDateInput: string;
  responseDateConfirmed: boolean;
  /** The person looked and their notice shows no reply-by date. */
  noDateAcknowledged: boolean;
  itemDecisions: Readonly<Record<string, ItemDecision>>;
  itemsConfirmed: boolean;
  timelineConfirmed: boolean;
  recordsAcknowledged: boolean;
  /** An input that feeds the draft changed after the draft was made. */
  draftStale: boolean;
  /**
   * Derived by the host, never trusted from storage: an approval exists but
   * no longer matches the recipient, mail option, or exact packet.
   */
  approvalStale: boolean;
  /** Fingerprint of what the person approved (see approvalKey); "" = none. */
  approvalKey: string;
  warningsAcknowledged: boolean;
  mailClass: NoticeMailClassId;
  /** Packet sha currently shown to the person (never persisted). */
  previewSha: string;
  checkoutStarted: boolean;
  orderId: string;
  paymentConfirmedByUser: boolean | null;
  /** documentId -> checklist entry id the person attached it from. */
  recordLinks: Readonly<Record<string, string>>;
}

export const EMPTY_LOCAL_STATE: NoticeLocalState = Object.freeze({
  welcomeAck: false,
  noticeType: "",
  responseDateInput: "",
  responseDateConfirmed: false,
  noDateAcknowledged: false,
  itemDecisions: Object.freeze({}),
  itemsConfirmed: false,
  timelineConfirmed: false,
  recordsAcknowledged: false,
  draftStale: false,
  approvalStale: false,
  approvalKey: "",
  warningsAcknowledged: false,
  mailClass: "certified" as NoticeMailClassId,
  previewSha: "",
  checkoutStarted: false,
  orderId: "",
  paymentConfirmedByUser: null,
  recordLinks: Object.freeze({}),
});

export const EMPTY_ADDRESS: WorkflowMailingAddress = Object.freeze({
  name: "",
  line1: "",
  line2: "",
  city: "",
  state: "",
  postal: "",
});

/** Result of a step's readiness check, shared by gating and the rail. */
export interface StepGate {
  complete: boolean;
  /** Plain-language reasons the person cannot continue yet. */
  blockers: readonly string[];
}
