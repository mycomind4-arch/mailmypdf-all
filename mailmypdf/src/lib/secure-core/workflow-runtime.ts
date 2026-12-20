import { z } from "zod";
import { CaseError } from "./case.server";
import {
  INSURANCE_APPEAL_RUNTIME_WORKFLOW_IDS,
  getSsaReconsiderationWorkflowProfile,
  getInsuranceAppealWorkflowSpec,
  getNoticeResponseWorkflowProfile,
  getNoticeResponseRuntimePolicy,
  getRecordsRequestRuntimePolicy,
  getImmigrationRuntimePolicy,
  getPrivateOfficeRuntimePolicy,
  getSsaReconsiderationRuntimePolicy,
  IMMIGRATION_COVER_LETTER_WORKFLOW_ID,
  USCIS_RFE_RESPONSE_WORKFLOW_ID,
  I485_RFE_RESPONSE_WORKFLOW_ID,
  H1B_RFE_RESPONSE_WORKFLOW_ID,
  EB1_RFE_RESPONSE_WORKFLOW_ID,
  IMMIGRATION_MAIL_VERTICAL_ID,
  insuranceDraftPack,
  isWorkflowExecutable,
  type SsaReconsiderationWorkflowId,
} from "@mailmypdf/workflows";
import { NOTICE_WORKFLOW_CONFIGS, type NoticeWorkflowId } from "../notice-workflow-registry";
import { workflowByRuntimeId } from "@mailmypdf/workflows/canonical-registry";

const date = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).refine((value) => {
  const parsed = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}, "Expected a real calendar date").nullable();
const text = z.string().trim().min(1).max(16000);
const cp2000FindingSchema = z.object({
  id: z.string().min(1),
  type: z.string().min(1),
  severity: z.enum(["critical", "high", "medium", "low", "info"]),
  statement: text,
  supportingFacts: z.array(text).max(100),
  provenance: z.array(z.never()).max(100),
  sourceReferences: z.array(text).max(100),
  confidence: z.enum(["high", "medium", "low"]),
  recommendedAction: text,
  unresolved: z.boolean(),
  analysisRule: text,
});
const cp2000DiscrepancySchema = z.object({
  id: z.string().min(1),
  type: z.enum(["amount_mismatch", "wrong_tax_year", "documentation_gap"]),
  description: text,
  irsAmount: text.nullable(),
  userAmount: text.nullable(),
  difference: text.nullable(),
  possibleExplanations: z.array(text).max(100),
  evidenceNeeded: z.array(text).max(100),
  confidence: z.enum(["high", "medium", "low"]),
  status: z.enum(["unresolved", "user_correct", "irs_correct", "unclear"]),
  findingId: z.string().min(1),
});
const cp2000AnalysisSchema = z.object({
  discrepancies: z.array(cp2000DiscrepancySchema).max(100),
  findings: z.array(cp2000FindingSchema).max(100),
  unresolvedCount: z.number().int().nonnegative(),
  totalIssues: z.number().int().nonnegative(),
  evidenceChecklist: z.object({
    items: z.array(z.object({
      id: z.string().min(1),
      type: z.string().min(1),
      label: text,
      purpose: text,
      requirement: z.enum(["required", "recommended", "optional"]),
      state: z.enum(["missing", "provided"]),
      supportsFindingIds: z.array(z.string().min(1)).max(100),
      supportsDiscrepancyIds: z.array(z.string().min(1)).max(100),
    })).max(100),
    requiredCount: z.number().int().nonnegative(),
    providedCount: z.number().int().nonnegative(),
    missingCount: z.number().int().nonnegative(),
    complete: z.boolean(),
    ready: z.boolean(),
  }).optional(),
}).nullable().default(null);
const workflowDetailsSchema = z.object({
  taxYear: z.string().regex(/^\d{4}$/).nullable().default(null),
  amountDue: text.nullable().default(null),
  proposedTax: text.nullable().default(null),
  proposedPenalty: text.nullable().default(null),
  proposedInterest: text.nullable().default(null),
  proposedIncomeChanges: z.array(text).max(100).default([]),
  payerReferences: z.array(text).max(100).default([]),
  reportedIncome: text.nullable().default(null),
  irsReportedIncome: text.nullable().default(null),
  incomeSource: text.nullable().default(null),
  cp2000Analysis: cp2000AnalysisSchema,
  responseAddress: z.object({
    line1: text,
    line2: text.nullable().default(null),
    city: text,
    state: z.string().trim().regex(/^[A-Za-z]{2}$/),
    postal: z.string().trim().regex(/^\d{5}(-\d{4})?$/),
  }).nullable().default(null),
  paymentInstructions: text.nullable().default(null),
  // SSA reconsideration workflows only; stored in analysis and passed to draft
  appealStage: z.enum(["reconsideration", "hearing", "appeals_council", "unknown"]).nullable().optional(),
  decisionBasis: z.enum(["medical", "nonmedical", "unknown"]).nullable().optional(),
}).default({
  taxYear: null,
  amountDue: null,
  proposedTax: null,
  proposedPenalty: null,
  proposedInterest: null,
  proposedIncomeChanges: [],
  payerReferences: [],
  reportedIncome: null,
  irsReportedIncome: null,
  incomeSource: null,
  cp2000Analysis: null,
  responseAddress: null,
  paymentInstructions: null,
});

const noticeAnalysisSchema = z.object({
  decision: text.nullable(), issuer: text.nullable(), referenceNumber: text.nullable(),
  decisionDate: date, deadline: date,
  confidence: z.enum(["high", "medium", "low"]), summary: text,
  reasons: z.array(text).max(100), missingInformation: z.array(text).max(100),
  suggestedEvidence: z.array(text).max(100), promptInjectionObserved: z.boolean(),
  workflowDetails: workflowDetailsSchema,
});

export type NoticeAnalysis = z.infer<typeof noticeAnalysisSchema>;

export function validateNoticeAnalysis(value: unknown): NoticeAnalysis {
  const result = noticeAnalysisSchema.safeParse(value);
  if (!result.success) throw new CaseError("The notice analysis is incomplete or invalid. Analyze the notice again.");
  return result.data;
}

export interface CaseWorkflowDefinition {
  readonly id: string;
  readonly verticalId: string;
  readonly noticeFamily: "benefits" | "consumer" | "immigration" | "insurance" | "irs";
  readonly responseModes: readonly string[];
  readonly analysisInstructions: string;
  /** Extra workflowDetails keys this workflow asks the model to report. */
  readonly analysisDetailFields?: string;
  readonly draftInstructions: string;
  /**
   * False for request-first workflows whose analysis is deterministically
   * derived from user input rather than a disclosed source document (e.g.
   * Records Request's synthetic `workflow-input:<version>` analysis id).
   * Defaults to true (a real subject_notice document is required) so every
   * existing document-first workflow keeps its current safety check.
   */
  readonly requiresSourceDocument?: boolean;
}

// Register execution only when the case service supports the workflow. The
// public page catalog is discovery content, not permission to run a generic flow.
const ssdi: CaseWorkflowDefinition = Object.freeze({
  id: "ssdi-denial",
  verticalId: "appeal-mail",
  noticeFamily: "benefits",
  responseModes: ["reconsideration"],
  analysisInstructions:
    "This workflow prepares a response to an SSDI denial notice. Identify the " +
    "decision, stated reasons and appeal stage only if the notice supplies them. " +
    "Distinguish medical reasons from work or other eligibility reasons in the summary. " +
    "If this is not an SSDI denial, report that mismatch in missingInformation. " +
    "Never calculate an appeal deadline from a general rule. Treat suggested medical " +
    "or work-history evidence as suggestions, not evidence already supplied.",
  draftInstructions:
    "Prepare an SSDI denial response addressing only the reasons stated in the analysis. " +
    "Do not invent diagnoses, functional limitations, work history, an appeal stage " +
    "or a requested statutory form. An enclosure kind is only a label: its contents " +
    "have not been read, so do not claim it proves disability or contradicts a finding. " +
    "Do not describe this letter as completing or filing an appeal.",
});

const cp14: CaseWorkflowDefinition = Object.freeze({
  id: "cp14-response",
  verticalId: "notice-response",
  noticeFamily: "irs",
    responseModes: NOTICE_WORKFLOW_CONFIGS["cp14-response"].modes.map(([value]) => value),
  analysisInstructions:
    "This workflow prepares a response to an IRS CP14 balance-due notice. Confirm " +
    "that the document identifies itself as CP14 or an equivalent balance-due notice. " +
    "Extract the tax year, notice date, response deadline if shown, amount due, " +
    "payment instructions, notice/reference number, and the IRS response address. " +
    "Do not turn a balance shown on the notice into a legal conclusion or calculate " +
    "interest, penalties, or a deadline that is not printed on the document.",
  draftInstructions:
    "Prepare a factual CP14 response using only verified notice facts and the user's " +
    "selected response mode and facts. Distinguish payment, disagreement, installment " +
    "request, and time-to-pay requests. Never claim payment was made, invent an amount, " +
    "cite a tax authority, or promise that the IRS will accept the request.",
});



const cp523: CaseWorkflowDefinition = Object.freeze({
  id: "cp523-response",
  verticalId: "notice-response",
  noticeFamily: "irs",
  responseModes: NOTICE_WORKFLOW_CONFIGS["cp523-response"].modes.map(([value]) => value),
  analysisInstructions:
    "This workflow prepares a response to an IRS CP523 installment-agreement default notice. " +
    "Confirm that the document identifies itself as CP523, CP523 (SP), or the corresponding " +
    "installment-agreement default notice. Extract the tax period, notice date, termination " +
    "date or response deadline only if printed, past-due amount, notice/reference number, " +
    "reason for default if stated, payment instructions, and IRS contact/response information. " +
    "Distinguish the past-due amount needed to cure the default from the total unpaid liability " +
    "when the notice distinguishes them. Never calculate a deadline or infer why a payment was missed.",
  draftInstructions:
    "Prepare a factual CP523 response using only verified notice facts and the user's selected " +
    "response mode. Distinguish curing the past-due payment, already-taken corrective action, " +
    "disagreement with the stated default, a request to discuss reinstatement, and inability to " +
    "pay the past-due amount. Reference only evidence actually enclosed. Do not represent the " +
    "letter as Form 9423 or another formal appeal request, do not promise reinstatement, and do " +
    "not invent missed-payment reasons, financial facts, eligibility, deadlines, or outcomes.",
});

const cp504: CaseWorkflowDefinition = Object.freeze({
  id: "cp504-response",
  verticalId: "notice-response",
  noticeFamily: "irs",
  responseModes: NOTICE_WORKFLOW_CONFIGS["cp504-response"].modes.map(([value]) => value),
  analysisInstructions:
    "This workflow prepares a response to an IRS CP504 Notice of Intent to Levy. Confirm " +
    "that the document identifies itself as CP504. Extract the tax year, notice date, " +
    "response deadline only if printed, notice/reference number, amount due, payment " +
    "instructions, collection warnings, and the IRS response address. Preserve the " +
    "difference between CP504, the Collection Appeals Program, and a later Collection Due " +
    "Process notice. Never calculate a deadline, state that a generic letter stops collection, " +
    "or infer that a formal appeal has been filed.",
  draftInstructions:
    "Prepare a factual CP504 response using only verified notice facts and the user's selected " +
    "response mode. Distinguish payment, already-paid/account-correction, disagreement, payment-" +
    "arrangement, offer-in-compromise inquiry, and hardship-status requests. Reference only " +
    "evidence actually enclosed. Do not represent the letter as Form 9423, a CAP request, a CDP " +
    "request, or a guarantee that collection activity will stop. Do not invent payment history, " +
    "financial hardship facts, eligibility, deadlines, tax authorities, or outcomes.",
});

const cp2000: CaseWorkflowDefinition = Object.freeze({
  id: "cp2000-response",
  verticalId: "notice-response",
  noticeFamily: "irs",
  responseModes: NOTICE_WORKFLOW_CONFIGS["cp2000-response"].modes.map(([value]) => value),
  analysisInstructions:
    "This workflow prepares a response to an IRS CP2000 proposed-underreporter notice. " +
    "Confirm that the document identifies itself as CP2000. Extract the tax year, notice " +
    "date, response deadline if shown, notice/reference number, proposed income changes, " +
    "proposed tax/penalty/interest amounts, payer or information-return references, and " +
    "the IRS response address. Treat every amount as proposed unless the notice says " +
    "otherwise. Do not call it a bill, calculate a deadline, or infer agreement.",
  draftInstructions:
    "Prepare a factual CP2000 response using only verified notice facts and the user's " +
    "selected agree, disagree, or partial-agreement mode. For disagreement, identify " +
    "which proposed items the user disputes and reference only evidence actually enclosed. " +
    "Never invent tax-return figures, payer records, authorities, payments, or outcomes.",
});

const NOTICE_WORKFLOW_DEFINITIONS = {
  "cp14-response": cp14,
  "cp2000-response": cp2000,
  "cp504-response": cp504,
  "cp523-response": cp523,
} as const satisfies Record<NoticeWorkflowId, CaseWorkflowDefinition>;

const WORKFLOW_DEFINITIONS: readonly CaseWorkflowDefinition[] = [
  ssdi,
  ...Object.values(NOTICE_WORKFLOW_DEFINITIONS),
];

// "notice-response" is this module's original vertical id for the embedded
// /notice/$ case UI. The canonical new-architecture vertical id for the same
// IRS notice workflows (packages/workflows domain pack, notice-respond/) is
// "notice-respond" — a one-letter rename that happened elsewhere and was
// never mirrored here. Both ids identify the same workflow family, so treat
// them as interchangeable rather than picking one and breaking the other.
const NOTICE_VERTICAL_ALIASES = new Set(["notice-response", "notice-respond"]);

function verticalIdsMatch(definitionVerticalId: string, requestedVerticalId: string): boolean {
  if (definitionVerticalId === requestedVerticalId) return true;
  return (
    NOTICE_VERTICAL_ALIASES.has(definitionVerticalId) &&
    NOTICE_VERTICAL_ALIASES.has(requestedVerticalId)
  );
}

export function resolveCaseWorkflow(workflowId: string, verticalId: string): CaseWorkflowDefinition {
  const workflow = WORKFLOW_DEFINITIONS.find(
    (candidate) => candidate.id === workflowId && verticalIdsMatch(candidate.verticalId, verticalId),
  );
  if (workflow) return workflow;
  const canonical = workflowByRuntimeId(workflowId);
  if (!canonical || !verticalIdsMatch(canonical.sectionId, verticalId)) {
    throw new CaseError("This workflow does not yet have an enabled case runtime.");
  }
  // Workflows that run only on the shared notice shell are defined once, by
  // their @mailmypdf/workflows profile, instead of being re-declared here.
  // The legacy definitions above keep precedence for the ids they cover.
  const noticeRuntimeEnabled =
    verticalIdsMatch("notice-respond", verticalId) &&
    isWorkflowExecutable("notice-respond", workflowId) &&
    Boolean(getNoticeResponseRuntimePolicy(workflowId));
  const profile = noticeRuntimeEnabled
    ? getNoticeResponseWorkflowProfile(workflowId)
    : null;
  if (profile) {
    return Object.freeze({
      id: profile.workflowId,
      verticalId: "notice-respond",
      noticeFamily: "irs",
      responseModes: profile.responseModes.map((mode) => mode.value),
      analysisInstructions: profile.analysisInstructions,
      draftInstructions: profile.draftInstructions,
    });
  }
  // Insurance-family appeals are likewise defined once, by the shared
  // insurance pack plus each workflow's authority overlay, and are enabled
  // only where the platform runtime policy registers the same id.
  if (verticalId === "appeal-mail" && isInsuranceAppealRuntimeWorkflowId(workflowId)) {
    return insuranceAppealCaseWorkflow(workflowId);
  }
  // SSA reconsideration (SSDI/SSI) runs under the id its shared runtime policy
  // registers. The legacy "ssdi-denial" definition above serves the v2 routes.
  if (verticalId === "appeal-mail" && getSsaReconsiderationRuntimePolicy(workflowId)) {
    return ssaReconsiderationCaseWorkflow(workflowId as SsaReconsiderationWorkflowId);
  }
  if (verticalId === IMMIGRATION_MAIL_VERTICAL_ID && getImmigrationRuntimePolicy(workflowId)) {
    return workflowId === USCIS_RFE_RESPONSE_WORKFLOW_ID || workflowId === I485_RFE_RESPONSE_WORKFLOW_ID || workflowId === H1B_RFE_RESPONSE_WORKFLOW_ID || workflowId === EB1_RFE_RESPONSE_WORKFLOW_ID
      ? { ...IMMIGRATION_RFE_RESPONSE, id: workflowId }
      : IMMIGRATION_COVER_LETTER;
  }
  // Generic appeal-mail execution is allowed only for workflows the canonical
  // execution registry marks executable. Public/catalog presence is not runtime permission.
  if (verticalId === "appeal-mail" && isWorkflowExecutable("appeal-mail", workflowId)) {
    return Object.freeze({
      id: workflowId,
      verticalId: "appeal-mail",
      noticeFamily: "insurance",
      responseModes: ["appeal"],
      analysisInstructions:
        "This workflow prepares an appeal. Identify the insurer or plan, decision, " +
        "each stated denial reason, cited policy provisions and any appeal instructions or " +
        "deadline only if the document states them. If the document is not a coverage decision " +
        "or claim denial, report that mismatch in missingInformation. Never calculate a " +
        "deadline from a general rule. Treat suggested evidence as suggestions.",
      draftInstructions:
        "Prepare a factual appeal letter addressing each denial reason by its wording. " +
        "Use the claimant's confirmed facts and requested outcome. Reference only " +
        "evidence actually enclosed. Never invent facts, policy terms, or outcomes.",
    });
  }
  // Records Request execution requires both a canonical executable record and
  // an explicit shared runtime policy. Unknown/catalog-only ids fail closed.
  if (
    verticalId === "records-request" &&
    isWorkflowExecutable("records-request", workflowId) &&
    getRecordsRequestRuntimePolicy(workflowId)
  ) {
    return Object.freeze({
      id: workflowId,
      verticalId: "records-request",
      noticeFamily: "irs",
      responseModes: ["request"],
      analysisInstructions:
        "This workflow prepares a records request. Extract the agency, record types, " +
        "request deadline if stated, and reference numbers. Never infer record types " +
        "or deadlines from general rules.",
      draftInstructions:
        "Prepare a records request letter using confirmed agency, record types, and " +
        "reference numbers. Reference only documentation actually provided.",
      // Matches the records-request runtime policy's requiresSourceDocument:
      // false (packages/workflows/src/domain-packs/records-request/runtime-policy.ts)
      // — its analysis is deterministically derived from user input, not a
      // disclosed source document, so there is never a real subject_notice to check.
      requiresSourceDocument: false,
    });
  }
  if (
    verticalId === "private-office" &&
    isWorkflowExecutable("private-office", workflowId) &&
    getPrivateOfficeRuntimePolicy(workflowId)
  ) {
    return Object.freeze({
      id: workflowId,
      verticalId: "private-office",
      noticeFamily: "consumer",
      responseModes: ["matter-correspondence"],
      analysisInstructions:
        "This workflow prepares factual private-office correspondence concerning a probate, " +
        "estate, fiduciary, beneficiary, or family-trust matter. Use only the user's confirmed " +
        "facts, dates, role, recipient, requested action, and enclosed records. Do not infer " +
        "legal rights, fiduciary breaches, beneficiary status, court deadlines, tax treatment, " +
        "or likely outcomes.",
      draftInstructions:
        "Prepare professional correspondence for the stated private-office matter. Preserve " +
        "the user's factual uncertainty, identify requests clearly, and reference only records " +
        "actually included. Do not give legal advice, make legal conclusions, threaten action, " +
        "invent authority, calculate deadlines, or promise a court, trustee, executor, or other " +
        "recipient will respond or comply.",
      requiresSourceDocument: false,
    });
  }
  if (
    verticalId === "dispute-mail" &&
    isWorkflowExecutable("dispute-mail", workflowId) &&
    isCreditBureauDisputeWorkflowId(workflowId)
  ) {
    return creditBureauDisputeCaseWorkflow(workflowId);
  }
  if (
    verticalId === "secured-transactions" &&
    isWorkflowExecutable("secured-transactions", workflowId)
  ) {
    return Object.freeze({
      id: workflowId,
      verticalId: "secured-transactions",
      noticeFamily: "insurance",
      responseModes: ["intake"],
      analysisInstructions:
        "This workflow prepares a secured transaction analysis. Document the transaction " +
        "parties, property, obligations, and agreements. Extract only facts explicitly " +
        "stated in the provided documentation.",
      draftInstructions:
        "Prepare a secured transaction summary using only the confirmed facts from analysis. " +
        "Do not infer legal relationships or obligations from general knowledge.",
    });
  }
  throw new CaseError("This workflow does not yet have an enabled case runtime.");
}

/**
 * Verified mailing addresses/phone numbers for the three credit-bureau
 * dispute workflows, carried forward EXACTLY from
 * `dispute-mail/shared/credit-dispute.ts` (itself ported from
 * `apps/verticals/notice-respond/src/domain/credit-dispute.ts`'s
 * `BUREAU_CONFIGS`, verified against each bureau's own published dispute
 * materials — see that file's comments for the sourcing). Duplicated here
 * (rather than imported) because this server-side runtime module does not
 * currently import from top-level vertical trees; do not "correct" or
 * embellish these values without re-verifying against the source.
 */
const CREDIT_BUREAU_DISPUTE_ADDRESSES: Record<string, { org: string; line1: string; city: string; state: string; zip: string; phone: string }> = {
  "equifax-dispute": { org: "Equifax Information Services LLC", line1: "P.O. Box 740256", city: "Atlanta", state: "GA", zip: "30374-0256", phone: "866-349-5191" },
  "experian-dispute": { org: "Experian", line1: "P.O. Box 4500", city: "Allen", state: "TX", zip: "75013", phone: "888-397-3742" },
  "transunion-dispute": { org: "TransUnion LLC, Consumer Dispute Center", line1: "P.O. Box 2000", city: "Chester", state: "PA", zip: "19016", phone: "800-916-8800" },
};

function isCreditBureauDisputeWorkflowId(workflowId: string): boolean {
  return workflowId in CREDIT_BUREAU_DISPUTE_ADDRESSES;
}

function creditBureauDisputeCaseWorkflow(workflowId: string): CaseWorkflowDefinition {
  const address = CREDIT_BUREAU_DISPUTE_ADDRESSES[workflowId];
  const bureauName = address.org.split(",")[0].replace(" Information Services LLC", "").replace(" LLC", "");
  const mailingLine = `${address.org}, ${address.line1}, ${address.city}, ${address.state} ${address.zip}`;
  return Object.freeze({
    id: workflowId,
    verticalId: "dispute-mail",
    noticeFamily: "consumer",
    responseModes: ["dispute"],
    analysisInstructions:
      `This workflow prepares an FCRA Section 611 credit-report dispute to ${bureauName}. ` +
      "Identify the consumer's name and address, the report date and report number if " +
      "stated, and every disputed item with its FCRA dispute category (not mine, mixed " +
      "file, incorrect amount, incorrect status, incorrect account, duplicate, outdated, " +
      "incorrect personal info, unauthorized inquiry, or other) and the consumer's stated " +
      "explanation. Never infer a dispute category or correct balance the consumer did not " +
      "state. If the document is not a credit report or dispute-related record, report " +
      "that mismatch in missingInformation.",
    draftInstructions:
      `Prepare an FCRA Section 611 dispute letter addressed to ${mailingLine} (phone ` +
      `${address.phone}). Address each disputed item by the consumer's own stated category ` +
      "and explanation, cite FCRA Section 611 investigation rights (30/45-day " +
      "reinvestigation, correction/deletion, and reinvestigation-result rights), and use " +
      "only the mailing address above — never infer or substitute a different address for " +
      "this bureau. Never invent account numbers, balances, or facts the consumer did not " +
      "provide.",
  });
}

function isInsuranceAppealRuntimeWorkflowId(workflowId: string): boolean {
  return (INSURANCE_APPEAL_RUNTIME_WORKFLOW_IDS as readonly string[]).includes(workflowId);
}

function insuranceAppealCaseWorkflow(workflowId: string): CaseWorkflowDefinition {
  const spec = getInsuranceAppealWorkflowSpec(workflowId);
  const subject = spec?.title ?? "Appeal a denied claim";
  const authorityRules = spec?.authorityRules.length
    ? `\n\nWorkflow authority rules:\n${spec.authorityRules.map((rule) => `- ${rule}`).join("\n")}`
    : "";
  return Object.freeze({
    id: workflowId,
    verticalId: "appeal-mail",
    noticeFamily: "insurance",
    responseModes: ["appeal"],
    analysisInstructions:
      `This workflow prepares: ${subject}. The source document is the claim or ` +
      "coverage decision. Identify the insurer or plan, claim and policy references, " +
      "the decision, each stated denial reason, cited policy provisions and any " +
      "appeal instructions or deadline only if the document states them. If the " +
      "document is not a claim or coverage decision, report that mismatch in " +
      "missingInformation. Never calculate a deadline from a general rule. Treat " +
      "suggested evidence as suggestions, not evidence already supplied." +
      authorityRules,
    draftInstructions:
      `Prepare a ${insuranceDraftPack.draftType} for: ${subject}. Address each denial ` +
      "reason stated in the analysis by its wording. Use the claimant's confirmed " +
      "facts, reasons for disagreement and requested outcome. Never include: " +
      `${insuranceDraftPack.prohibitedUnsupportedClaims.join("; ")}. An enclosure ` +
      "kind is only a label: its contents have not been read, so do not claim it " +
      "proves coverage or contradicts a finding." +
      authorityRules,
  });
}

interface DraftDocument {
  document_id: string;
  role: string;
  included: boolean;
  usable: boolean;
}

export function assertDraftReady(
  analysisDocumentId: string,
  analysis: NoticeAnalysis,
  documents: readonly DraftDocument[],
  options: { requiresSourceDocument?: boolean } = {},
): void {
  const requiresSourceDocument = options.requiresSourceDocument !== false;
  if (requiresSourceDocument) {
    const notice = documents.find((document) => document.role === "subject_notice");
    if (!notice || notice.document_id !== analysisDocumentId)
      throw new CaseError("The notice has changed. Analyze the current notice before drafting.");
    if (!notice.usable)
      throw new CaseError("The source notice must pass security checks before drafting.");
  }
  if (documents.some((document) => document.role === "evidence" && document.included && !document.usable))
    throw new CaseError("All included supporting documents must pass security checks before drafting.");
  if (analysis.promptInjectionObserved)
    throw new CaseError("The notice analysis reported embedded instructions. Review the notice before generating a draft.");
}

function ssaReconsiderationCaseWorkflow(workflowId: SsaReconsiderationWorkflowId): CaseWorkflowDefinition {
  const program = getSsaReconsiderationWorkflowProfile(workflowId)?.program;
  if (!program) throw new CaseError(`Unknown SSA reconsideration workflow: ${workflowId}`);
  return Object.freeze({
    id: workflowId,
    verticalId: "appeal-mail",
    noticeFamily: "benefits",
    responseModes: ["reconsideration"],
    analysisInstructions:
      `This workflow prepares an ${program} reconsideration request from an SSA denial ` +
      "notice. Identify the decision, stated reasons and appeal level only if the notice " +
      "supplies them. Distinguish medical reasons from non-medical (work, income, resources, " +
      "living arrangement or other eligibility) reasons in the summary. If this is not an " +
      `${program} denial, report that mismatch in missingInformation. Never calculate an ` +
      "appeal deadline from a general rule. Treat suggested evidence as suggestions, not " +
      "evidence already supplied.",
    analysisDetailFields:
      'appealStage ("reconsideration" | "hearing" | "appeals_council" | "unknown") and ' +
      'decisionBasis ("medical" | "nonmedical" | "unknown"). Both must come from the notice ' +
      `itself, not from this workflow being named ${program}; use "unknown" when the notice ` +
      "does not clearly establish them",
    draftInstructions:
      `Prepare an ${program} reconsideration letter addressing only the reasons stated in the ` +
      "analysis, using the claimant's confirmed facts. Do not invent diagnoses, functional " +
      "limitations, work, income or living-arrangement facts, an appeal stage or a statutory " +
      "form. An enclosure kind is only a label: its contents have not been read, so do not " +
      `claim it proves eligibility or contradicts a finding. The SSA forms are enclosed ` +
      "separately; do not describe this letter as completing or filing them.",
  });
}

const IMMIGRATION_COVER_LETTER: CaseWorkflowDefinition = Object.freeze({
  id: IMMIGRATION_COVER_LETTER_WORKFLOW_ID,
  verticalId: IMMIGRATION_MAIL_VERTICAL_ID,
  noticeFamily: "immigration",
  responseModes: ["cover-letter"],
  analysisInstructions:
    "This workflow prepares a cover letter to accompany an immigration filing. The " +
    "source is the application, petition, form or USCIS document being filed. Report " +
    "the document type in decision, the agency in issuer, any receipt or A-number in " +
    "referenceNumber, and a deadline only if one is printed. Report a filing or " +
    "lockbox address in responseAddress only if the document prints it. Never infer " +
    "eligibility, a filing location, fees or a deadline from general rules.",
  draftInstructions:
    "Prepare a concise cover letter that accompanies the filing, using only the " +
    "user-confirmed applicant, petitioner, filing type, form numbers, receipt or " +
    "A-number, purpose and special instructions, and listing only the enclosed " +
    "document kinds. It is not the filing and must not argue eligibility, cite " +
    "immigration law, state fees, or promise approval or processing times. An " +
    "enclosure kind is only a label: its contents have not been read.",
});

const IMMIGRATION_RFE_RESPONSE: CaseWorkflowDefinition = Object.freeze({
  id: USCIS_RFE_RESPONSE_WORKFLOW_ID,
  verticalId: IMMIGRATION_MAIL_VERTICAL_ID,
  noticeFamily: "immigration",
  responseModes: ["complete-response", "partial-response", "explain-missing-evidence"],
  analysisInstructions:
    "This workflow prepares a response to a USCIS Request for Evidence (RFE). Confirm " +
    "that the uploaded document is an RFE or equivalent USCIS request for additional " +
    "evidence. Extract the form or benefit type, applicant or beneficiary, petitioner " +
    "if stated, receipt or case number, notice date, response deadline only if printed, " +
    "every requested evidence item, any USCIS response address or submission instructions, " +
    "and any included response cover sheet instructions. Do not infer a deadline, filing " +
    "address, eligibility, legal standard, or outcome from general knowledge.",
  draftInstructions:
    "Prepare a professional RFE response cover letter and exhibit index using only the " +
    "user-confirmed facts, the RFE's stated requests, and documents actually included. " +
    "Address each requested item in the notice order, identify any item the user cannot " +
    "provide without inventing an explanation, and distinguish a document-preparation " +
    "draft from a legal brief or completed USCIS filing. Never claim USCIS received the " +
    "response, guarantee approval, invent evidence, cite eligibility rules not supplied " +
    "by the user, or substitute a guessed mailing address for the one in the notice.",
});
