/**
 * Date helpers for the notice guided workflow.
 *
 * Hard rule (seo-brief section 12): we never compute or invent a deadline. The
 * only date we do arithmetic on is a date the IRS printed on the notice (or one
 * the person typed from their notice). "Days remaining" is calendar arithmetic
 * between today and that printed date, nothing more.
 */

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** Parse a strict `YYYY-MM-DD` calendar date. Returns null for anything else. */
export function parseIsoDate(value: string | null | undefined): Date | null {
  if (!value) return null;
  const match = ISO_DATE.exec(value.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(Date.UTC(year, month - 1, day));
  if (
    date.getUTCFullYear() !== year ||
    date.getUTCMonth() !== month - 1 ||
    date.getUTCDate() !== day
  ) {
    return null;
  }
  return date;
}

export function isIsoDate(value: string | null | undefined): value is string {
  return parseIsoDate(value) !== null;
}

/** Today as a local-calendar `YYYY-MM-DD` string. */
export function todayIso(now: Date = new Date()): string {
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${now.getFullYear()}-${month}-${day}`;
}

/**
 * Whole calendar days from `today` until `target` (negative once passed).
 * Null when `target` is not a real calendar date.
 */
export function daysUntil(
  target: string | null | undefined,
  today: string = todayIso(),
): number | null {
  const targetDate = parseIsoDate(target);
  const todayDate = parseIsoDate(today);
  if (!targetDate || !todayDate) return null;
  return Math.round((targetDate.getTime() - todayDate.getTime()) / 86_400_000);
}

const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

/** "March 3, 2027" for a valid ISO date, otherwise the input unchanged. */
export function formatLongDate(value: string | null | undefined): string {
  const parsed = parseIsoDate(value);
  if (!parsed || !value) return value?.trim() || "";
  return `${MONTHS[parsed.getUTCMonth()]} ${parsed.getUTCDate()}, ${parsed.getUTCFullYear()}`;
}

export type DeadlineUrgency = "unknown" | "overdue" | "today" | "soon" | "comfortable";

/**
 * Coarse urgency used only to choose reassuring-but-honest microcopy. The
 * threshold is a UI nudge about leaving mailing time, not a legal statement.
 */
export function deadlineUrgency(days: number | null): DeadlineUrgency {
  if (days === null) return "unknown";
  if (days < 0) return "overdue";
  if (days === 0) return "today";
  if (days <= 10) return "soon";
  return "comfortable";
}
