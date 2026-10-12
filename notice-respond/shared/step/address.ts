import type {
  WorkflowMailingAddress,
  WorkflowMatterAnalysis,
} from "@mailmypdf/workflows";

export function addressReady(value: WorkflowMailingAddress): boolean {
  return Boolean(
    value.name.trim() &&
      value.line1.trim() &&
      value.city.trim() &&
      /^[A-Za-z]{2}$/.test(value.state.trim()) &&
      /^\d{5}(?:-\d{4})?$/.test(value.postal.trim()),
  );
}

/** The response address the notice analysis read off the printed notice. */
export function responseAddressFromAnalysis(
  analysis: WorkflowMatterAnalysis | null,
  fallbackName: string,
): WorkflowMailingAddress | null {
  const raw = analysis?.result.workflowDetails?.responseAddress;
  if (!raw || typeof raw !== "object") return null;
  const value = raw as Record<string, unknown>;
  const line1 = typeof value.line1 === "string" ? value.line1 : "";
  const city = typeof value.city === "string" ? value.city : "";
  const state = typeof value.state === "string" ? value.state : "";
  const postal = typeof value.postal === "string" ? value.postal : "";
  if (!line1 || !city || !state || !postal) return null;
  return {
    name:
      typeof value.name === "string" && value.name.trim() ? value.name : fallbackName,
    line1,
    line2: typeof value.line2 === "string" ? value.line2 : "",
    city,
    state,
    postal,
  };
}

function normalise(value: string | null | undefined): string {
  return (value ?? "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

/** Same street, city, state and ZIP (ignores case, spacing and punctuation). */
export function sameAddress(
  left: WorkflowMailingAddress,
  right: WorkflowMailingAddress,
): boolean {
  return (
    normalise(left.line1) === normalise(right.line1) &&
    normalise(left.line2) === normalise(right.line2) &&
    normalise(left.city) === normalise(right.city) &&
    normalise(left.state) === normalise(right.state) &&
    normalise(left.postal).slice(0, 5) === normalise(right.postal).slice(0, 5)
  );
}

export type RecipientWarningKind =
  | "no-notice-address"
  | "differs-from-notice"
  | "generic-irs-address";

export interface RecipientWarning {
  kind: RecipientWarningKind;
  severity: "warning" | "danger";
}

/**
 * The IRS headquarters street address is a public, well-known address that is
 * not where a CP2000 reply is sent. We only flag that one address pattern and
 * the Washington, DC headquarters ZIP range; anything else is compared against
 * the address read from the person's own notice rather than a list of ours.
 */
const GENERIC_STREET = /\b1111\s+constitution\b/i;
const HEADQUARTERS_ZIP = /^20(?:2[0-9]{2})(?:-\d{4})?$/;

export function looksLikeGenericIrsAddress(value: WorkflowMailingAddress): boolean {
  if (GENERIC_STREET.test(`${value.line1} ${value.line2 ?? ""}`)) return true;
  return (
    /^dc$/i.test(value.state.trim()) &&
    HEADQUARTERS_ZIP.test(value.postal.trim()) &&
    /internal\s+revenue\s+service|\birs\b/i.test(value.name)
  );
}

export function recipientWarnings(
  recipient: WorkflowMailingAddress,
  noticeAddress: WorkflowMailingAddress | null,
): RecipientWarning[] {
  const warnings: RecipientWarning[] = [];
  if (looksLikeGenericIrsAddress(recipient)) {
    warnings.push({ kind: "generic-irs-address", severity: "danger" });
  }
  if (!noticeAddress) {
    warnings.push({ kind: "no-notice-address", severity: "warning" });
  } else if (addressReady(recipient) && !sameAddress(recipient, noticeAddress)) {
    warnings.push({ kind: "differs-from-notice", severity: "warning" });
  }
  return warnings;
}

export function formatAddress(value: WorkflowMailingAddress): string {
  return [
    value.name,
    value.line1,
    value.line2 ?? "",
    `${value.city}, ${value.state} ${value.postal}`,
  ]
    .map((part) => part.trim())
    .filter((part) => part && part !== ",")
    .join(", ");
}

/**
 * Short, non-reversible-in-practice fingerprint (FNV-1a) of what an approval
 * covered: recipient address, mail option, and the exact packet hash. It is the
 * only trace of the address kept in the browser, and it lets us notice that
 * something changed after the person approved.
 */
export function approvalKey(
  recipient: WorkflowMailingAddress,
  mailClassId: string,
  packetSha256: string,
): string {
  const text = [
    recipient.name,
    recipient.line1,
    recipient.line2 ?? "",
    recipient.city,
    recipient.state,
    recipient.postal.slice(0, 5),
    mailClassId,
    packetSha256,
  ]
    .map(normalise)
    .join("|");
  let hash = 0x811c9dc5;
  for (let index = 0; index < text.length; index += 1) {
    hash ^= text.charCodeAt(index);
    hash = Math.imul(hash, 0x01000193) >>> 0;
  }
  return hash.toString(16).padStart(8, "0");
}
