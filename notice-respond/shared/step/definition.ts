import {
  mergeApprovalGate,
  stepStatusFromPresence,
  type DeriveSteps,
  type StepProjectionContext,
  type StepProjectionPatch,
  type StepWorkflowDefinition,
} from "@mailmypdf/step-workflow";
import type { NoticeResponseWorkflowProfile } from "@mailmypdf/workflows";
import { effectiveResponseDate, evaluateGates, sourceNotice, type GateInput, type NoticeGates } from "./gates";
import { readConfirmedDate } from "./facts";
import {
  EMPTY_LOCAL_STATE,
  NOTICE_STEP_IDS,
  NOTICE_STEP_LABELS,
  type ItemResponses,
  type NoticeLocalState,
  type NoticeStepExtras,
  type NoticeStepId,
} from "./types";

export const NOTICE_STEP_VERTICAL_ID = "notice-respond";

/** Decisions are enough for the validators; notes are not consulted. */
export function responsesFromDecisions(
  decisions: NoticeLocalState["itemDecisions"],
): ItemResponses {
  return Object.fromEntries(
    Object.entries(decisions).map(([id, decision]) => [id, { decision, note: "" }]),
  );
}

/**
 * Everything the gates need, projected from one backend snapshot plus the
 * person's local UI signals. Used by both the step-workflow derivation and the
 * host component so there is exactly one source of truth for "can I continue".
 */
export function buildGateInput(
  profile: NoticeResponseWorkflowProfile,
  extras: NoticeStepExtras,
  context: StepProjectionContext | null,
  local: NoticeLocalState,
): GateInput {
  const documents = context?.documents ?? [];
  const analysis = context?.analysis ?? null;
  const savedInput = (context?.input?.input as Record<string, unknown> | undefined) ?? null;
  const savedDraft = context?.draft?.bodyText ?? null;
  const items = extras.buildItems(analysis);
  const blockedType = extras.copy.triage.options.find((option) => option.value === local.noticeType);

  const checks = savedDraft?.trim()
    ? extras.runDraftChecks({
        draft: savedDraft,
        analysis,
        items,
        responses: responsesFromDecisions(local.itemDecisions),
        userFacts: [savedInput?.additionalFacts, savedInput?.responseExplanation]
          .filter((value): value is string => typeof value === "string")
          .join("\n"),
        includedEvidenceKinds: documents
          .filter((document) => document.role === "evidence" && document.included)
          .map((document) => document.evidenceKind ?? "other"),
        confirmedResponseDate:
          readConfirmedDate(
            typeof savedInput?.additionalFacts === "string" ? savedInput.additionalFacts : "",
          ) ?? effectiveResponseDate(local, analysis),
      })
    : null;

  return {
    profile,
    documents,
    analysis,
    savedInput,
    savedDraft,
    approval: context?.approval ?? null,
    items,
    local,
    checks,
    noticeTypeBlocked: Boolean(blockedType?.blocker),
  };
}

function checklistFrom(gates: NoticeGates, stepId: NoticeStepId) {
  return gates[stepId].blockers.map((label, index) => ({
    id: `${stepId}-${index}`,
    label,
    done: false,
  }));
}

export interface NoticeStepWorkflowBundle {
  definition: StepWorkflowDefinition;
  /** Projects a live matter snapshot using only backend state (no UI signals). */
  deriveSteps: DeriveSteps;
  /** Same projection, bound to the person's UI-only signals. */
  createDeriveSteps(local: NoticeLocalState): DeriveSteps;
  profile: NoticeResponseWorkflowProfile;
  extras: NoticeStepExtras;
}

/**
 * Builds the real `@mailmypdf/step-workflow` definition for a Notice Respond
 * profile. Mail is always the last step and requires matter approval first.
 */
export function createNoticeStepWorkflowDefinition(
  profile: NoticeResponseWorkflowProfile,
  extras: NoticeStepExtras,
): NoticeStepWorkflowBundle {
  const definition: StepWorkflowDefinition = {
    id: profile.workflowId,
    title: profile.title,
    steps: NOTICE_STEP_IDS.map((id) => ({ id, label: NOTICE_STEP_LABELS[id] })),
    requiresApprovalBeforeStep: "mail",
  };

  function createDeriveSteps(local: NoticeLocalState): DeriveSteps {
    return (context) => {
      const gateInput = buildGateInput(profile, extras, context, local);
      const gates = evaluateGates(gateInput);
      const approved = Boolean(context.approval);
      const notice = sourceNotice(context.documents);
      const checks = gateInput.checks;

      const presence: Record<NoticeStepId, boolean> = {
        welcome: local.welcomeAck || Boolean(notice),
        upload: Boolean(notice),
        details: Boolean(context.input),
        items: Object.keys(local.itemDecisions).length > 0,
        records: context.documents.some((document) => document.role === "evidence"),
        timeline: Boolean(effectiveResponseDate(local, context.analysis)),
        draft: Boolean(context.draft?.bodyText.trim()),
        review: Boolean(context.draft?.bodyText.trim()),
        approve: approved,
        mail: approved,
      };

      const patches: Record<string, StepProjectionPatch> = {};
      for (const stepId of NOTICE_STEP_IDS) {
        const needsReview = stepId === "review" && Boolean(checks && checks.blocking.length > 0);
        const status = mergeApprovalGate({
          status: stepStatusFromPresence({
            hasPresence: presence[stepId],
            isComplete: gates[stepId].complete,
            needsReview,
          }),
          stepId,
          requiresApprovalBeforeStep: definition.requiresApprovalBeforeStep,
          approved,
        });
        patches[stepId] = {
          status,
          checklist: checklistFrom(gates, stepId),
          completedAt: status === "complete" ? context.matter.updatedAt : null,
          data: {
            ...(stepId === "upload" && notice ? { documentId: notice.documentId } : {}),
            ...(stepId === "approve" && context.approval
              ? { packetSha256: context.approval.packetSha256 }
              : {}),
          },
        };
      }
      return patches;
    };
  }

  return {
    definition,
    deriveSteps: createDeriveSteps(EMPTY_LOCAL_STATE),
    createDeriveSteps,
    profile,
    extras,
  };
}
