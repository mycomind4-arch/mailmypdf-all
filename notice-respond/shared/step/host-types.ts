import type { StepProjectionContext } from "@mailmypdf/step-workflow";
import type {
  Cp2000StrategyPlan,
  NoticeResponseWorkflowProfile,
  WorkflowMailingAddress,
  WorkflowMatterAnalysis,
  WorkflowMatterDocument,
  WorkflowPacketPreview,
} from "@mailmypdf/workflows";
import type { NoticeFactsForm } from "./facts";
import type { NoticeGates } from "./gates";
import type {
  DraftCheckResult,
  ItemResponses,
  NoticeLocalState,
  NoticeStepCopy,
  NoticeStepExtras,
  NoticeStepId,
  RecordsChecklistEntry,
  ReviewItem,
} from "./types";

export type SaveState = "idle" | "saving" | "saved" | "error";

/** Everything a step component needs from the host. Steps hold no matter state. */
export interface NoticeHost {
  profile: NoticeResponseWorkflowProfile;
  extras: NoticeStepExtras;
  copy: NoticeStepCopy;
  myMattersHref: string;

  context: StepProjectionContext | null;
  documents: readonly WorkflowMatterDocument[];
  analysis: WorkflowMatterAnalysis | null;
  notice: WorkflowMatterDocument | null;
  items: readonly ReviewItem[];
  gates: NoticeGates;
  stepNumber: number;
  stepCount: number;

  local: NoticeLocalState;
  patchLocal(patch: Partial<NoticeLocalState>): void;

  /** Name of the action in flight ("" when idle). */
  busy: string;
  error: string;
  clearError(): void;
  saveState: SaveState;

  goTo(stepId: NoticeStepId): void;
  goNext(): void;
  goBack(): void;

  // Upload and analysis
  analysisState: "idle" | "scanning" | "analyzing" | "ready" | "failed";
  analysisError: string;
  uploadNotice(files: File[]): Promise<void>;
  removeNotice(): Promise<void>;
  retryAnalysis(): Promise<void>;

  // Details
  facts: NoticeFactsForm;
  setFacts(next: NoticeFactsForm): void;
  confirmDetails(): Promise<boolean>;

  // Items
  responses: ItemResponses;
  setItemResponse(itemId: string, patch: { decision?: "agree" | "partly" | "disagree"; note?: string }): void;
  extraExplanation: string;
  setExtraExplanation(value: string): void;
  saveItems(): Promise<boolean>;

  // Records
  checklist: readonly RecordsChecklistEntry[];
  uploadRecords(files: File[], kind: string, entryId?: string): Promise<void>;
  toggleRecord(document: WorkflowMatterDocument): Promise<void>;
  removeRecord(documentId: string): Promise<void>;
  confirmRecords(): Promise<boolean>;

  // Timeline
  responseDate: string | null;
  confirmTimeline(): void;

  // Draft
  draftText: string;
  setDraftText(value: string): void;
  strategy: Cp2000StrategyPlan | null;
  generateDraft(): Promise<void>;
  confirmDraftStillMatches(): void;
  draftDirty: boolean;
  saveDraftNow(): Promise<boolean>;

  // Review
  checks: DraftCheckResult | null;

  // Approve
  recipient: WorkflowMailingAddress;
  setRecipient(next: WorkflowMailingAddress): void;
  noticeAddress: WorkflowMailingAddress | null;
  packet: WorkflowPacketPreview | null;
  buildPacket(): Promise<void>;
  approvePacket(): Promise<void>;
  mailingConfirmed: boolean;
  setMailingConfirmed(value: boolean): Promise<void>;
  approval: { approvalId: string; packetSha256: string } | null;
  approvalMatchesPacket: boolean;

  // Pay & mail
  sender: WorkflowMailingAddress;
  setSender(next: WorkflowMailingAddress): void;
  startCheckout(): Promise<void>;
}
