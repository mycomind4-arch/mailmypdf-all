import {
  EMPTY_LOCAL_STATE,
  type ItemDecision,
  type NoticeLocalState,
  type NoticeMailClassId,
} from "./types";

/**
 * Persistence for the small set of UI-only signals (which step flags have been
 * confirmed, the reply-by date typed from the notice, per-item decisions).
 *
 * Deliberately NOT stored here: names, addresses, explanations, notes, draft
 * text, or anything else personal. Those live only in the runtime matter.
 */

const DECISIONS: readonly ItemDecision[] = ["agree", "partly", "disagree"];
const MAIL_CLASSES: readonly NoticeMailClassId[] = [
  "standard",
  "certified",
  "certified_return_receipt",
];

export function matterStorageKey(workflowId: string): string {
  return `mailmypdf:${workflowId}:matter`;
}

export function uiStorageKey(workflowId: string, matterId: string): string {
  return `mailmypdf:${workflowId}:ui:${matterId || "new"}`;
}

export function orderStorageKey(workflowId: string): string {
  return `mailmypdf:${workflowId}:order`;
}

function storage(): Storage | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function bool(value: unknown): boolean {
  return value === true;
}

function str(value: unknown): string {
  return typeof value === "string" ? value : "";
}

/** Defensive parse: anything unexpected falls back to the empty default. */
export function parseLocalState(raw: unknown): NoticeLocalState {
  if (!raw || typeof raw !== "object") return EMPTY_LOCAL_STATE;
  const value = raw as Record<string, unknown>;
  const decisionsRaw =
    value.itemDecisions && typeof value.itemDecisions === "object"
      ? (value.itemDecisions as Record<string, unknown>)
      : {};
  const itemDecisions: Record<string, ItemDecision> = {};
  for (const [id, decision] of Object.entries(decisionsRaw)) {
    if (DECISIONS.includes(decision as ItemDecision)) itemDecisions[id] = decision as ItemDecision;
  }
  const linksRaw =
    value.recordLinks && typeof value.recordLinks === "object"
      ? (value.recordLinks as Record<string, unknown>)
      : {};
  const recordLinks: Record<string, string> = {};
  for (const [id, entry] of Object.entries(linksRaw)) {
    if (typeof entry === "string") recordLinks[id] = entry;
  }
  const mailClass = MAIL_CLASSES.includes(value.mailClass as NoticeMailClassId)
    ? (value.mailClass as NoticeMailClassId)
    : EMPTY_LOCAL_STATE.mailClass;
  return {
    welcomeAck: bool(value.welcomeAck),
    noticeType: str(value.noticeType),
    responseDateInput: str(value.responseDateInput),
    responseDateConfirmed: bool(value.responseDateConfirmed),
    noDateAcknowledged: bool(value.noDateAcknowledged),
    itemDecisions,
    itemsConfirmed: bool(value.itemsConfirmed),
    timelineConfirmed: bool(value.timelineConfirmed),
    recordsAcknowledged: bool(value.recordsAcknowledged),
    draftStale: bool(value.draftStale),
    approvalStale: false,
    approvalKey: str(value.approvalKey),
    warningsAcknowledged: bool(value.warningsAcknowledged),
    mailClass,
    previewSha: "",
    checkoutStarted: bool(value.checkoutStarted),
    orderId: str(value.orderId),
    paymentConfirmedByUser:
      value.paymentConfirmedByUser === true || value.paymentConfirmedByUser === false
        ? value.paymentConfirmedByUser
        : null,
    recordLinks,
  };
}

export function loadLocalState(workflowId: string, matterId: string): NoticeLocalState {
  const store = storage();
  if (!store) return EMPTY_LOCAL_STATE;
  try {
    const raw = store.getItem(uiStorageKey(workflowId, matterId));
    return raw ? parseLocalState(JSON.parse(raw)) : EMPTY_LOCAL_STATE;
  } catch {
    return EMPTY_LOCAL_STATE;
  }
}

export function saveLocalState(
  workflowId: string,
  matterId: string,
  state: NoticeLocalState,
): void {
  const store = storage();
  if (!store) return;
  try {
    const { previewSha: _previewSha, approvalStale: _approvalStale, ...persisted } = state;
    store.setItem(uiStorageKey(workflowId, matterId), JSON.stringify(persisted));
  } catch {
    // Storage can be full or blocked; the matter itself is the source of truth.
  }
}

export function clearLocalState(workflowId: string, matterId: string): void {
  try {
    storage()?.removeItem(uiStorageKey(workflowId, matterId));
  } catch {
    // ignore
  }
}

export function readStoredMatterId(workflowId: string): string {
  const fromUrl =
    typeof window === "undefined"
      ? ""
      : (new URLSearchParams(window.location.search).get("matter") ?? "");
  if (fromUrl) return fromUrl;
  try {
    return (
      storage()?.getItem(matterStorageKey(workflowId)) ||
      window.sessionStorage.getItem(matterStorageKey(workflowId)) ||
      ""
    );
  } catch {
    return "";
  }
}

export function storeMatterId(workflowId: string, matterId: string): void {
  try {
    storage()?.setItem(matterStorageKey(workflowId), matterId);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      if (url.searchParams.get("matter") !== matterId) {
        url.searchParams.set("matter", matterId);
        window.history.replaceState(window.history.state, "", url.toString());
      }
    }
  } catch {
    // ignore
  }
}

export function forgetMatterId(workflowId: string): void {
  try {
    storage()?.removeItem(matterStorageKey(workflowId));
    window.sessionStorage.removeItem(matterStorageKey(workflowId));
    const url = new URL(window.location.href);
    if (url.searchParams.has("matter")) {
      url.searchParams.delete("matter");
      window.history.replaceState(window.history.state, "", url.toString());
    }
  } catch {
    // ignore
  }
}
