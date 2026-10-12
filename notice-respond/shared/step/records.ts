import type { WorkflowMatterDocument } from "@mailmypdf/workflows";
import type { RecordsChecklistEntry } from "./types";

export interface ChecklistRowState {
  entry: RecordsChecklistEntry;
  /** Included, clean documents that satisfy this row. */
  satisfiedBy: WorkflowMatterDocument[];
  /** Documents the person added from this row that are still being scanned. */
  pending: WorkflowMatterDocument[];
  state: "provided" | "scanning" | "missing";
}

/**
 * Derives each checklist row from the *actual* uploaded documents. The server
 * checklist only describes what should be collected; it never claims a file
 * exists (see cp2000-evidence.ts), so "provided" is decided here from the live
 * document set.
 */
export function checklistRowStates(
  entries: readonly RecordsChecklistEntry[],
  documents: readonly WorkflowMatterDocument[],
  links: Readonly<Record<string, string>> = {},
): ChecklistRowState[] {
  const evidence = documents.filter((document) => document.role === "evidence");
  return entries.map((entry) => {
    const matching = evidence.filter((document) =>
      entry.linkedOnly
        ? links[document.documentId] === entry.id
        : document.evidenceKind !== null &&
          entry.satisfiedByKinds.includes(document.evidenceKind),
    );
    const satisfiedBy = matching.filter(
      (document) =>
        document.included && document.usable && document.securityStatus === "clean",
    );
    const pending = matching.filter(
      (document) => !document.usable && document.securityStatus !== "rejected",
    );
    return {
      entry,
      satisfiedBy,
      pending,
      state: satisfiedBy.length > 0 ? "provided" : pending.length > 0 ? "scanning" : "missing",
    };
  });
}

export function missingRequiredEntries(rows: readonly ChecklistRowState[]): ChecklistRowState[] {
  return rows.filter((row) => row.entry.requirement === "required" && row.state !== "provided");
}

export type ScanLabel = { label: string; tone: "success" | "info" | "warning" | "danger" | "neutral" };

/** Plain-language scan status for one uploaded document. */
export function scanStatus(document: WorkflowMatterDocument): ScanLabel {
  if (document.securityStatus === "rejected") {
    return { label: "Couldn't be used — please upload a different copy", tone: "danger" };
  }
  if (!document.usable) return { label: "Security scan in progress", tone: "info" };
  if (document.securityStatus !== "clean") return { label: "Needs attention", tone: "warning" };
  return { label: document.included ? "Scanned and included" : "Scanned, not included", tone: document.included ? "success" : "neutral" };
}

export function anyDocumentScanning(documents: readonly WorkflowMatterDocument[]): boolean {
  return documents.some(
    (document) => !document.usable && document.securityStatus !== "rejected",
  );
}
