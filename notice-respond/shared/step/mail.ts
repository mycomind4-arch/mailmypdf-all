import { calculateQuote } from "@mailmypdf/pricing";
import type { NoticeMailClassId } from "./types";

/** The mail classes the runtime contract accepts today. */
export type RuntimeMailClass = "standard" | "certified" | "registered";

export interface NoticeMailOption {
  id: NoticeMailClassId;
  label: string;
  tagline: string;
  detail: string;
  recommended: boolean;
  /** Mail class sent to the runtime, or null when it cannot be requested yet. */
  runtimeClass: RuntimeMailClass | null;
}

/**
 * Set to true only when the runtime packet/approval/checkout contract and the
 * pricing engine both accept `certified_return_receipt` end to end. Until
 * then the option is not offered, so nobody is shown something we cannot send.
 */
export const RETURN_RECEIPT_RUNTIME_SUPPORTED = false;

export const NOTICE_MAIL_OPTIONS: readonly NoticeMailOption[] = Object.freeze([
  {
    id: "certified_return_receipt",
    label: "Certified Mail with return receipt",
    tagline: "Tracking and a signature record",
    detail:
      "USPS tracking plus an electronic record of who signed for it. The most paper trail for a mailing that matters.",
    recommended: false,
    runtimeClass: null,
  },
  {
    id: "certified",
    label: "Certified Mail",
    tagline: "Tracking you can show later",
    detail:
      "USPS tracking and proof the letter was mailed and delivered. A good choice for a reply with a printed date.",
    recommended: false,
    runtimeClass: "certified",
  },
  {
    id: "standard",
    label: "Standard first-class mail",
    tagline: "Included in the base price",
    detail:
      "Regular first-class mail with no tracking. It costs nothing extra, but you will not have a delivery record from us.",
    recommended: false,
    runtimeClass: "standard",
  },
]);

/** Options that can actually be requested right now; the first is recommended. */
export function offeredMailOptions(): NoticeMailOption[] {
  return NOTICE_MAIL_OPTIONS.filter((option) =>
    option.id === "certified_return_receipt"
      ? RETURN_RECEIPT_RUNTIME_SUPPORTED
      : option.runtimeClass !== null,
  ).map((option, index) => ({ ...option, recommended: index === 0 }));
}

export function recommendedMailOption(): NoticeMailOption {
  return offeredMailOptions()[0] ?? mailOptionById("certified");
}

export function defaultMailClassId(): NoticeMailClassId {
  return recommendedMailOption().id;
}

export function mailOptionById(id: NoticeMailClassId): NoticeMailOption {
  return NOTICE_MAIL_OPTIONS.find((option) => option.id === id) ?? NOTICE_MAIL_OPTIONS[1]!;
}

export function runtimeClassFor(id: NoticeMailClassId): RuntimeMailClass {
  return mailOptionById(id).runtimeClass ?? "certified";
}

export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`;
}

export interface MailPriceEstimate {
  totalCents: number;
  /** Cost added on top of the base price for this mail option. */
  mailExtraCents: number;
}

/**
 * Display-only estimate from `@mailmypdf/pricing` (the same engine the server
 * quotes with). The server's quote on the approved packet is the amount
 * actually charged, and the UI always shows that figure once a packet exists.
 */
export function estimateMailPrice(input: {
  workflowId: string;
  option: NoticeMailOption;
  responsePages: number;
  supportingPages: number;
}): MailPriceEstimate | null {
  if (!input.option.runtimeClass) return null;
  try {
    const quote = calculateQuote({
      workflowId: input.workflowId,
      verticalId: "notice-respond",
      actualPages: input.responsePages,
      supportingPages: input.supportingPages,
      mailClass: input.option.runtimeClass,
    });
    return { totalCents: quote.totalCents, mailExtraCents: quote.mailUpgradeCost };
  } catch {
    return null;
  }
}
