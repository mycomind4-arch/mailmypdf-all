import {
  analyzeCp2000Notice,
  buildCp2000EvidenceChecklist,
  validateCp2000Draft,
  type Cp2000AnalysisResult,
  type Cp2000Discrepancy,
  type Cp2000EvidenceChecklist,
  type Cp2000NoticeFacts,
  type WorkflowMatterAnalysis,
} from "@mailmypdf/workflows";
import { assembleCheckResult } from "../../../shared/step/checks";
import { overallItem } from "../../../shared/step/items";
import type {
  DraftCheckInput,
  DraftCheckResult,
  RecordsChecklistEntry,
  ReviewItem,
} from "../../../shared/step/types";

/**
 * CP2000-specific analysis plumbing. Everything here reads the analysis the
 * server already stored (`workflowDetails.cp2000Analysis`) and reuses the
 * domain pack's own functions; it never recomputes a tax conclusion.
 */

type Details = Record<string, unknown>;

function detailsOf(analysis: WorkflowMatterAnalysis | null): Details {
  const value = analysis?.result.workflowDetails;
  return value && typeof value === "object" ? (value as Details) : {};
}

function str(value: unknown): string | null {
  return typeof value === "string" && value.trim() ? value : null;
}

function strList(value: unknown): string[] {
  return Array.isArray(value)
    ? value.filter((entry): entry is string => typeof entry === "string" && entry.trim() !== "")
    : [];
}

/** Same facts the server feeds the CP2000 domain functions (case-analysis.server.ts). */
export function cp2000NoticeFacts(
  analysis: WorkflowMatterAnalysis | null,
): Cp2000NoticeFacts & { referenceNumber: string | null; proposedInterest: string | null } {
  const details = detailsOf(analysis);
  return {
    isCp2000: true,
    classificationConfidence: 1,
    taxYear: str(details.taxYear),
    responseDate: analysis?.result.deadline ?? null,
    proposedTax: str(details.proposedTax),
    proposedPenalty: str(details.proposedPenalty),
    proposedIncomeChanges: strList(details.proposedIncomeChanges),
    payerReferences: strList(details.payerReferences),
    reportedIncome: str(details.reportedIncome),
    irsReportedIncome: str(details.irsReportedIncome),
    incomeSource: str(details.incomeSource),
    referenceNumber: analysis?.result.referenceNumber ?? null,
    proposedInterest: str(details.proposedInterest),
  };
}

const analysisCache = new WeakMap<object, Cp2000AnalysisResult>();

/**
 * The stored analysis when present; otherwise the domain pack's own analysis
 * of the same facts. Fallback ids are re-keyed by position because the domain
 * function mints random ids, and ids must stay stable across renders.
 */
export function cp2000AnalysisOf(
  analysis: WorkflowMatterAnalysis | null,
): Cp2000AnalysisResult | null {
  if (!analysis) return null;
  const cached = analysisCache.get(analysis);
  if (cached) return cached;
  const stored = detailsOf(analysis).cp2000Analysis;
  let result: Cp2000AnalysisResult;
  if (stored && typeof stored === "object") {
    result = stored as Cp2000AnalysisResult;
  } else {
    const computed = analyzeCp2000Notice(cp2000NoticeFacts(analysis));
    const findingIds = new Map<string, string>();
    const findings = computed.findings.map((finding, index) => {
      const id = `finding-${index + 1}`;
      findingIds.set(finding.id, id);
      return { ...finding, id };
    });
    result = {
      ...computed,
      findings,
      discrepancies: computed.discrepancies.map((discrepancy, index) => ({
        ...discrepancy,
        id: `discrepancy-${index + 1}`,
        findingId: findingIds.get(discrepancy.findingId) ?? discrepancy.findingId,
      })),
    };
  }
  analysisCache.set(analysis, result);
  return result;
}

const TYPE_TITLES: Readonly<Record<string, string>> = {
  amount_mismatch: "Income that doesn’t match",
};

function digits(value: string | null | undefined): string {
  return (value ?? "").replace(/[^0-9.]/g, "");
}

function discrepancyMatchesChange(discrepancy: Cp2000Discrepancy, change: string): boolean {
  const haystack = digits(change);
  return [discrepancy.irsAmount, discrepancy.userAmount].some((amount) => {
    const wanted = digits(amount);
    return wanted.length > 0 && haystack.includes(wanted);
  });
}

export interface Cp2000ItemModel {
  items: ReviewItem[];
  /** item id -> the stored discrepancy it answers (when there is one). */
  discrepancyIdByItemId: Readonly<Record<string, string>>;
}

const itemCache = new WeakMap<object, Cp2000ItemModel>();

/**
 * One card per proposed item. The notice's own printed changes come first, in
 * the notice's words; any computed income mismatch that is not already one of
 * those lines gets its own card. Anything else the analysis flagged (a
 * documentation gap, an odd tax year) is shown as a flag, not as a decision.
 */
export function cp2000ItemModel(analysis: WorkflowMatterAnalysis | null): Cp2000ItemModel {
  if (analysis) {
    const cached = itemCache.get(analysis);
    if (cached) return cached;
  }
  const model = computeItemModel(analysis);
  if (analysis) itemCache.set(analysis, model);
  return model;
}

function computeItemModel(analysis: WorkflowMatterAnalysis | null): Cp2000ItemModel {
  if (!analysis) return { items: [], discrepancyIdByItemId: {} };
  const facts = cp2000NoticeFacts(analysis);
  const result = cp2000AnalysisOf(analysis);
  const mismatches = (result?.discrepancies ?? []).filter(
    (discrepancy) => discrepancy.type === "amount_mismatch",
  );
  const used = new Set<string>();
  const items: ReviewItem[] = [];
  const discrepancyIdByItemId: Record<string, string> = {};

  facts.proposedIncomeChanges.forEach((change, index) => {
    const match = mismatches.find(
      (discrepancy) => !used.has(discrepancy.id) && discrepancyMatchesChange(discrepancy, change),
    );
    const id = `change-${index + 1}`;
    if (match) {
      used.add(match.id);
      discrepancyIdByItemId[id] = match.id;
    }
    items.push({
      id,
      title: `Proposed change ${index + 1}`,
      summary: change,
      irsAmount: match?.irsAmount ?? null,
      userAmount: match?.userAmount ?? null,
      difference: match?.difference ?? null,
      evidenceNeeded: match?.evidenceNeeded ?? [],
      possibleExplanations: match?.possibleExplanations ?? [],
    });
  });

  for (const discrepancy of mismatches) {
    if (used.has(discrepancy.id)) continue;
    discrepancyIdByItemId[discrepancy.id] = discrepancy.id;
    items.push({
      id: discrepancy.id,
      title: TYPE_TITLES[discrepancy.type] ?? "Item to review",
      summary: discrepancy.description,
      irsAmount: discrepancy.irsAmount,
      userAmount: discrepancy.userAmount,
      difference: discrepancy.difference,
      evidenceNeeded: discrepancy.evidenceNeeded,
      possibleExplanations: discrepancy.possibleExplanations,
    });
  }

  if (items.length === 0) items.push(overallItem("CP2000"));
  return { items, discrepancyIdByItemId };
}

export function buildCp2000Items(analysis: WorkflowMatterAnalysis | null): ReviewItem[] {
  return cp2000ItemModel(analysis).items;
}

/** Flags the analysis raised that are not decisions (shown, not answered). */
export function cp2000Flags(analysis: WorkflowMatterAnalysis | null) {
  const result = cp2000AnalysisOf(analysis);
  return (result?.findings ?? []).filter((finding) => finding.type !== "proposed_change");
}

const CHECKLIST_KINDS: Readonly<
  Record<string, { kinds: readonly string[]; upload: string; linkedOnly?: boolean }>
> = {
  tax_return: { kinds: ["tax_return"], upload: "tax_return" },
  information_return: { kinds: ["information_return"], upload: "information_return" },
  bank_statement: { kinds: ["bank_record", "payment_record"], upload: "bank_record" },
  corrected_return: { kinds: ["other"], upload: "other", linkedOnly: true },
  correspondence: { kinds: ["prior_correspondence", "account_transcript"], upload: "prior_correspondence" },
};

export const RESPONSE_FORM_ENTRY: RecordsChecklistEntry = {
  id: "signed-response-form",
  label: "Your signed response form (if your notice came with one)",
  purpose:
    "The IRS asks you to complete the response form, sign it, say whether you agree or disagree, and attach supporting documents. Sign it by hand, then add a clear scan or photo here.",
  requirement: "recommended",
  satisfiedByKinds: ["other"],
  uploadKind: "other",
  linkedOnly: true,
};

function storedChecklist(analysis: WorkflowMatterAnalysis | null): Cp2000EvidenceChecklist | null {
  const stored = cp2000AnalysisOf(analysis);
  if (!analysis || !stored) return null;
  const fromStore = (stored as { evidenceChecklist?: Cp2000EvidenceChecklist }).evidenceChecklist;
  return (
    fromStore ?? buildCp2000EvidenceChecklist(cp2000NoticeFacts(analysis), stored)
  );
}

export function buildCp2000Checklist(analysis: WorkflowMatterAnalysis | null): RecordsChecklistEntry[] {
  const checklist = storedChecklist(analysis);
  const entries: RecordsChecklistEntry[] = [RESPONSE_FORM_ENTRY];
  for (const item of checklist?.items ?? []) {
    if (item.type === "cp2000_notice") continue;
    const mapping = CHECKLIST_KINDS[item.type] ?? { kinds: ["other"], upload: "other", linkedOnly: true };
    entries.push({
      id: item.id,
      label: item.label,
      purpose: item.purpose,
      requirement: item.requirement,
      satisfiedByKinds: mapping.kinds,
      uploadKind: mapping.upload,
      linkedOnly: mapping.linkedOnly,
    });
  }
  return entries;
}

/**
 * Item decision -> the stored discrepancy status the validator understands:
 * agreeing with the IRS = "irs_correct", disagreeing = "user_correct", partly =
 * "unclear". An item the person has not answered stays "unresolved", which the
 * validator blocks on, so an unanswered item can never reach the mail.
 * Flags that are not decisions (no card) are treated as surfaced, i.e. "unclear".
 */
export function discrepancyStatusFor(
  decision: "agree" | "partly" | "disagree" | null | undefined,
): Cp2000Discrepancy["status"] {
  if (decision === "agree") return "irs_correct";
  if (decision === "disagree") return "user_correct";
  if (decision === "partly") return "unclear";
  return "unresolved";
}

export function runCp2000DraftChecks(input: DraftCheckInput): DraftCheckResult {
  const base = cp2000AnalysisOf(input.analysis);
  if (!input.analysis || !base) return assembleCheckResult(null, input.draft);
  const model = cp2000ItemModel(input.analysis);
  const decisionByDiscrepancy = new Map<string, "agree" | "partly" | "disagree" | null>();
  for (const [itemId, discrepancyId] of Object.entries(model.discrepancyIdByItemId)) {
    decisionByDiscrepancy.set(discrepancyId, input.responses[itemId]?.decision ?? null);
  }
  const allItemsHaveAnAnswer =
    input.items.length > 0 && input.items.every((item) => Boolean(input.responses[item.id]?.decision));
  const analysis: Cp2000AnalysisResult = {
    ...base,
    discrepancies: base.discrepancies.map((discrepancy) => ({
      ...discrepancy,
      status: decisionByDiscrepancy.has(discrepancy.id)
        ? discrepancyStatusFor(decisionByDiscrepancy.get(discrepancy.id))
        : // Flags with no card are shown to the person, not answered.
          allItemsHaveAnAnswer
          ? "unclear"
          : "unresolved",
    })),
  };
  const notice = cp2000NoticeFacts(input.analysis);
  const validation = validateCp2000Draft({
    draft: input.draft,
    notice: {
      ...notice,
      responseDate: input.confirmedResponseDate ?? notice.responseDate,
    },
    analysis,
    userFacts: input.userFacts,
    includedEvidenceKinds: input.includedEvidenceKinds,
    requireRequestedAction: true,
  });
  return assembleCheckResult(validation, input.draft);
}
