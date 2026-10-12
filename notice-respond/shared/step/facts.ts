import {
  noticeResponseEvidenceReviewFingerprint,
  type NoticeResponseWorkflowProfile,
  type WorkflowMatterDocument,
} from "@mailmypdf/workflows";
import { isIsoDate } from "./dates";
import { extraExplanation, encodeItemResponses } from "./items";
import type { ItemResponses, ReviewItem } from "./types";

/** What the person confirms on the "Details" step. */
export interface NoticeFactsForm {
  taxpayerName: string;
  taxpayerAddress: string;
  phone: string;
  noticeNumber: string;
  taxPeriod: string;
  /** Notice date (ISO), as read from the notice or corrected by the person. */
  noticeDate: string;
  requestedAction: string;
  additionalFacts: string;
}

export function emptyFactsForm(profile: NoticeResponseWorkflowProfile): NoticeFactsForm {
  return {
    taxpayerName: "",
    taxpayerAddress: "",
    phone: "",
    noticeNumber: "",
    taxPeriod: "",
    noticeDate: "",
    requestedAction: profile.requestedActionDefault,
    additionalFacts: "",
  };
}

/** Flags that the runtime policy requires before drafting / packet assembly. */
export interface NoticeInputFlags {
  factsConfirmed: boolean;
  evidenceReviewComplete: boolean;
  mailingAppropriateConfirmed: boolean;
}

const REPLY_PREFIX = "Reply-by date confirmed by the taxpayer from the notice: ";
const NOTICE_PREFIX = "Notice date confirmed by the taxpayer from the notice: ";
const LINE = (prefix: string) => new RegExp(`^${prefix}(\\d{4}-\\d{2}-\\d{2})$`, "m");
const STRIP = (prefix: string) => new RegExp(`\\n*${prefix}.*$`, "m");

export interface ConfirmedDates {
  responseDate: string | null;
  noticeDate: string | null;
}

/** Writes the confirmed dates into the free-text facts, one line each. */
export function withConfirmedDates(additionalFacts: string, dates: ConfirmedDates): string {
  let cleaned = additionalFacts;
  for (const prefix of [REPLY_PREFIX, NOTICE_PREFIX]) {
    cleaned = cleaned.replace(STRIP(prefix), "");
  }
  cleaned = cleaned.trim();
  const lines = [
    dates.noticeDate ? `${NOTICE_PREFIX}${dates.noticeDate}` : "",
    dates.responseDate ? `${REPLY_PREFIX}${dates.responseDate}` : "",
  ].filter(Boolean);
  if (lines.length === 0) return cleaned;
  return `${cleaned}${cleaned ? "\n\n" : ""}${lines.join("\n")}`;
}

export function readConfirmedDates(additionalFacts: string): ConfirmedDates {
  return {
    responseDate: LINE(REPLY_PREFIX).exec(additionalFacts)?.[1] ?? null,
    noticeDate: LINE(NOTICE_PREFIX).exec(additionalFacts)?.[1] ?? null,
  };
}

export function readConfirmedDate(additionalFacts: string): string | null {
  return readConfirmedDates(additionalFacts).responseDate;
}

export function stripConfirmedDates(additionalFacts: string): string {
  return withConfirmedDates(additionalFacts, { responseDate: null, noticeDate: null });
}

export interface BuildInputArgs {
  profile: NoticeResponseWorkflowProfile;
  facts: NoticeFactsForm;
  items: readonly ReviewItem[];
  responses: ItemResponses;
  responseMode: string;
  /** Extra free text the person wrote beyond the per-item answers. */
  extraExplanation: string;
  confirmedResponseDate: string | null;
  flags: NoticeInputFlags;
}

/** Exactly the shape the notice runtime policy validates and stores. */
export function buildServerInput(args: BuildInputArgs): Record<string, unknown> {
  const itemText = encodeItemResponses(args.items, args.responses);
  const explanation = [itemText, args.extraExplanation.trim()]
    .filter(Boolean)
    .join("\n\n");
  return {
    taxpayerName: args.facts.taxpayerName.trim(),
    taxpayerAddress: args.facts.taxpayerAddress.trim(),
    phone: args.facts.phone.trim(),
    noticeNumber: args.facts.noticeNumber.trim() || args.profile.noticeLabel,
    taxPeriod: args.facts.taxPeriod.trim(),
    responseMode: args.responseMode,
    responseExplanation: explanation,
    requestedAction: args.facts.requestedAction.trim(),
    additionalFacts: withConfirmedDates(args.facts.additionalFacts, {
      responseDate: args.confirmedResponseDate,
      noticeDate: isIsoDate(args.facts.noticeDate) ? args.facts.noticeDate : null,
    }),
    evidenceReviewComplete: args.flags.evidenceReviewComplete,
    factsConfirmed: args.flags.factsConfirmed,
    mailingAppropriateConfirmed: args.flags.mailingAppropriateConfirmed,
  };
}

/**
 * Client mirror of the server's `validateInput` required-field rules. It exists
 * so autosave only sends input the runtime will accept; the server stays the
 * authority and still rejects anything this misses.
 */
export function serverInputProblems(
  input: Record<string, unknown>,
  profile: NoticeResponseWorkflowProfile,
): string[] {
  const problems: string[] = [];
  const text = (key: string): string =>
    typeof input[key] === "string" ? (input[key] as string).trim() : "";
  if (!text("taxpayerName")) problems.push("Your name is needed.");
  if (!text("taxpayerAddress")) problems.push("Your mailing address is needed.");
  if (!text("requestedAction")) problems.push("Say what you would like the IRS to do.");
  const mode = text("responseMode");
  if (!profile.responseModes.some((candidate) => candidate.value === mode)) {
    problems.push("Choose how you want to respond.");
  } else if (
    profile.explanationRequiredModes.includes(mode) &&
    !text("responseExplanation")
  ) {
    problems.push("Add a short explanation for the items you do not fully agree with.");
  }
  return problems;
}

/** Restore the editable form from the saved runtime input. */
export function factsFormFromInput(
  profile: NoticeResponseWorkflowProfile,
  input: Record<string, unknown> | null | undefined,
): NoticeFactsForm {
  const base = emptyFactsForm(profile);
  if (!input) return base;
  const text = (key: string, fallback = ""): string =>
    typeof input[key] === "string" ? (input[key] as string) : fallback;
  return {
    taxpayerName: text("taxpayerName"),
    taxpayerAddress: text("taxpayerAddress"),
    phone: text("phone"),
    noticeNumber: text("noticeNumber"),
    taxPeriod: text("taxPeriod"),
    noticeDate: readConfirmedDates(text("additionalFacts")).noticeDate ?? "",
    requestedAction: text("requestedAction", base.requestedAction),
    additionalFacts: stripConfirmedDates(text("additionalFacts")),
  };
}

export function savedExplanationExtra(input: Record<string, unknown> | null | undefined): string {
  return typeof input?.responseExplanation === "string"
    ? extraExplanation(input.responseExplanation)
    : "";
}

/** True only when the saved review still matches the current document set. */
export function evidenceReviewIsCurrent(
  input: Record<string, unknown> | null | undefined,
  documents: readonly WorkflowMatterDocument[],
): boolean {
  return (
    input?.evidenceReviewComplete === true &&
    input.evidenceReviewFingerprint ===
      noticeResponseEvidenceReviewFingerprint(documents)
  );
}

/** Every included evidence document must be usable and virus-clean. */
export function includedEvidenceReady(
  documents: readonly WorkflowMatterDocument[],
): boolean {
  return documents
    .filter((document) => document.role === "evidence" && document.included)
    .every((document) => document.usable && document.securityStatus === "clean");
}
