import type { NoticeResponseWorkflowProfile } from "@mailmypdf/workflows";
import {
  ITEM_DECISION_LABELS,
  type ItemDecision,
  type ItemResponse,
  type ItemResponses,
  type ReviewItem,
} from "./types";

const DECISION_BY_LABEL: Readonly<Record<string, ItemDecision>> = {
  Agree: "agree",
  "Partly agree": "partly",
  Disagree: "disagree",
};

const LABEL_BY_DECISION: Readonly<Record<ItemDecision, string>> = {
  agree: "Agree",
  partly: "Partly agree",
  disagree: "Disagree",
};

export function decisionPlainLabel(decision: ItemDecision): string {
  return ITEM_DECISION_LABELS[decision];
}

/** Collapse whitespace so one answer is always one line when stored. */
function oneLine(value: string): string {
  return value.replace(/\s+/g, " ").trim();
}

/**
 * The runtime stores only the notice facts form (unknown keys are dropped by
 * the server-side normaliser), so each card's answer is written into the
 * response explanation in a fixed, parseable format. It is also exactly what
 * the drafting step reads, so the letter reflects the answers given per item.
 */
export function encodeItemResponses(
  items: readonly ReviewItem[],
  responses: ItemResponses,
): string {
  const blocks: string[] = [];
  items.forEach((item, index) => {
    const response = responses[item.id];
    if (!response?.decision) return;
    const number = index + 1;
    const note = oneLine(response.note);
    blocks.push(
      `Proposed item ${number}: ${oneLine(item.summary)}\n` +
        `My response to item ${number}: ${LABEL_BY_DECISION[response.decision]}.` +
        (note ? ` ${note}` : ""),
    );
  });
  return blocks.join("\n\n");
}

const RESPONSE_LINE = /^My response to item (\d+): (Agree|Partly agree|Disagree)\.(?: (.*))?$/;

/** Inverse of {@link encodeItemResponses}; unknown or out-of-range lines are ignored. */
export function decodeItemResponses(
  items: readonly ReviewItem[],
  explanation: string,
): Record<string, ItemResponse> {
  const result: Record<string, ItemResponse> = {};
  for (const line of explanation.split("\n")) {
    const match = RESPONSE_LINE.exec(line.trim());
    if (!match) continue;
    const item = items[Number(match[1]) - 1];
    const decision = DECISION_BY_LABEL[match[2]!];
    if (!item || !decision) continue;
    result[item.id] = { decision, note: match[3] ?? "" };
  }
  return result;
}

/** Any text the person wrote outside the per-item answers. */
export function extraExplanation(explanation: string): string {
  const kept = explanation
    .split(/\n{2,}/)
    .filter(
      (block) =>
        !/^Proposed item \d+: /.test(block.trim()) &&
        !/^My response to item \d+: /m.test(block),
    );
  return kept.join("\n\n").trim();
}

export function allItemsAnswered(
  items: readonly ReviewItem[],
  decisions: Readonly<Record<string, ItemDecision | null | undefined>>,
): boolean {
  return items.length > 0 && items.every((item) => Boolean(decisions[item.id]));
}

/** agree -> "agree", mix -> "partial-agreement", all disagree -> "disagree". */
export function defaultDeriveResponseMode(
  items: readonly ReviewItem[],
  responses: ItemResponses,
  profile: NoticeResponseWorkflowProfile,
): string {
  const values = new Set(profile.responseModes.map((mode) => mode.value));
  const pick = (preferred: string): string =>
    values.has(preferred) ? preferred : (profile.responseModes[0]?.value ?? preferred);

  const decisions = items.map((item) => responses[item.id]?.decision ?? null);
  if (decisions.length === 0 || decisions.some((decision) => decision === null)) {
    return pick("agree");
  }
  if (decisions.every((decision) => decision === "agree")) return pick("agree");
  if (decisions.every((decision) => decision === "disagree")) return pick("disagree");
  return pick("partial-agreement");
}

/** Used when the analysis produced nothing itemised. */
export function overallItem(profileNoticeLabel: string): ReviewItem {
  return {
    id: "overall",
    title: `The changes proposed in your ${profileNoticeLabel}`,
    summary: `The overall changes your ${profileNoticeLabel} proposes.`,
    evidenceNeeded: [],
    possibleExplanations: [],
  };
}

/**
 * Items responded to may only be marked decided for ids that still exist in
 * the current analysis; a re-analysis that changes items must be re-answered.
 */
export function pruneDecisions(
  items: readonly ReviewItem[],
  decisions: Readonly<Record<string, ItemDecision>>,
): Record<string, ItemDecision> {
  const ids = new Set(items.map((item) => item.id));
  return Object.fromEntries(
    Object.entries(decisions).filter(([id]) => ids.has(id)),
  );
}
