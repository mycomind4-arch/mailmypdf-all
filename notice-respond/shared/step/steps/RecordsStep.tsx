import { useRef, useState } from "react";
import {
  CheckboxField,
  DocumentUpload,
  Field,
  SectionCard,
  StatusPill,
} from "@mailmypdf/workflow-ui";
import type { NoticeHost } from "../host-types";
import {
  checklistRowStates,
  missingRequiredEntries,
  scanStatus,
  type ChecklistRowState,
} from "../records";
import { evidenceReviewIsCurrent, includedEvidenceReady } from "../facts";
import { Callout, StepHeading, StepNav } from "./parts";

const REQUIREMENT_LABEL = {
  required: { label: "Usually needed", tone: "warning" as const },
  recommended: { label: "Helpful", tone: "info" as const },
  optional: { label: "Optional", tone: "neutral" as const },
};

function RowUpload({
  host,
  row,
}: {
  host: NoticeHost;
  row: ChecklistRowState;
}) {
  const input = useRef<HTMLInputElement>(null);
  return (
    <>
      <button
        type="button"
        className="wf-btn wf-btn--outline"
        disabled={Boolean(host.busy)}
        onClick={() => input.current?.click()}
        aria-label={`Add a file for: ${row.entry.label}`}
      >
        {row.state === "provided" ? "Add another file" : "Add a file"}
      </button>
      <input
        ref={input}
        type="file"
        className="wf-sr-only"
        tabIndex={-1}
        accept=".pdf,.png,.jpg,.jpeg,.tif,.tiff,application/pdf,image/png,image/jpeg,image/tiff"
        multiple
        onChange={(event) => {
          const files = Array.from(event.target.files ?? []);
          event.currentTarget.value = "";
          if (files.length) void host.uploadRecords(files, row.entry.uploadKind, row.entry.id);
        }}
      />
    </>
  );
}

export function RecordsStep({ host }: { host: NoticeHost }) {
  const { documents, profile, local, items } = host;
  const rows = checklistRowStates(host.checklist, documents, local.recordLinks);
  const missingRequired = missingRequiredEntries(rows);
  const evidence = documents.filter((document) => document.role === "evidence");
  const ready = includedEvidenceReady(documents);
  const reviewed = evidenceReviewIsCurrent(host.context?.input?.input ?? null, documents);
  const [kind, setKind] = useState(profile.evidenceKinds[0]?.value ?? "other");
  const itemsWithRecords = items.filter((item) => item.evidenceNeeded.length > 0);

  const reasons: string[] = [];
  if (!ready) reasons.push("Wait for every included file to finish its security scan.");
  if (!reviewed) reasons.push("Confirm your records below.");

  return (
    <>
      <StepHeading
        host={host}
        title="Add the records that back up your answers"
        lead="Add what you have. If you agreed with every item you may not need anything, and that’s fine."
      />

      {itemsWithRecords.length > 0 && (
        <SectionCard
          title="Records for each item"
          description="What usually backs up each item. It’s a guide, not a requirement."
        >
          <ul className="wf-notice-list wf-notice-list--spaced">
            {itemsWithRecords.map((item) => {
              const number = items.indexOf(item) + 1;
              const decision = host.responses[item.id]?.decision;
              return (
                <li key={item.id}>
                  <strong>
                    Item {number}
                    {decision === "agree" ? " (you agreed)" : ""}
                  </strong>
                  <ul>
                    {item.evidenceNeeded.map((record) => (
                      <li key={record}>{record}</li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>
        </SectionCard>
      )}

      <SectionCard
        title="Your checklist"
        description="Add a file right from the row it belongs to. We scan every file before it can be mailed."
      >
        <ul className="wf-notice-checklist">
          {rows.map((row) => {
            const requirement = REQUIREMENT_LABEL[row.entry.requirement];
            const attached = [...row.satisfiedBy, ...row.pending];
            return (
              <li key={row.entry.id} className="wf-notice-checklist-row">
                <div className="wf-notice-checklist-main">
                  <div className="wf-notice-checklist-title">
                    <strong>{row.entry.label}</strong>
                    <StatusPill tone={requirement.tone} label={requirement.label} />
                    <StatusPill
                      tone={
                        row.state === "provided"
                          ? "success"
                          : row.state === "scanning"
                            ? "info"
                            : "neutral"
                      }
                      label={
                        row.state === "provided"
                          ? "Added"
                          : row.state === "scanning"
                            ? "Scanning"
                            : "Not added"
                      }
                    />
                  </div>
                  <p className="wf-notice-muted">{row.entry.purpose}</p>
                  {attached.length > 0 && (
                    <ul className="wf-notice-list">
                      {attached.map((document) => (
                        <li key={document.documentId}>
                          {document.filename} <em>({scanStatus(document).label})</em>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                <RowUpload host={host} row={row} />
              </li>
            );
          })}
        </ul>
      </SectionCard>

      <SectionCard
        title="Other records"
        description="Anything else you want the IRS to see. Pick what it is, then add the file."
      >
        <Field label="What kind of record is it?">
          <select
            className="wf-input"
            value={kind}
            onChange={(event) => setKind(event.target.value)}
          >
            {profile.evidenceKinds.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>
        <DocumentUpload
          title="Add files"
          description="PDF, PNG, JPG or TIFF."
          disabled={Boolean(host.busy)}
          items={[]}
          onUpload={(files) => host.uploadRecords(files, kind)}
        />
      </SectionCard>

      {evidence.length > 0 && (
        <SectionCard
          title="Files you’ve added"
          description="Only files that are included and scanned clean go in your packet."
        >
          <ul className="wf-notice-files">
            {evidence.map((document) => {
              const status = scanStatus(document);
              const kindLabel =
                profile.evidenceKinds.find((option) => option.value === document.evidenceKind)
                  ?.label ?? "Supporting record";
              return (
                <li key={document.documentId} className="wf-notice-file">
                  <div className="wf-notice-file-main">
                    <strong>{document.filename}</strong>
                    <span className="wf-notice-muted">{kindLabel}</span>
                    <StatusPill tone={status.tone} label={status.label} />
                  </div>
                  <div className="wf-notice-file-actions">
                    <CheckboxField
                      checked={document.included}
                      onChange={() => void host.toggleRecord(document)}
                      label="Include in my packet"
                    />
                    <button
                      type="button"
                      className="wf-btn wf-btn--outline"
                      disabled={Boolean(host.busy)}
                      onClick={() => void host.removeRecord(document.documentId)}
                      aria-label={`Remove ${document.filename}`}
                    >
                      Remove
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </SectionCard>
      )}

      {missingRequired.length > 0 && (
        <Callout tone="warning" title="Some records are not added yet">
          <ul className="wf-notice-list">
            {missingRequired.map((row) => (
              <li key={row.entry.id}>{row.entry.label}</li>
            ))}
          </ul>
          <p>
            You can continue without them. They just won’t be in the packet, and the IRS will
            only see what you send.
          </p>
        </Callout>
      )}

      <SectionCard
        title="Confirm your records"
        description="This locks in exactly which files go in your packet. If you add, remove or exclude a file later, you’ll confirm again."
      >
        <CheckboxField
          checked={reviewed || local.recordsAcknowledged}
          onChange={(checked) => host.patchLocal({ recordsAcknowledged: checked })}
          label="I’ve added everything I have, and I understand only included, scanned files will be mailed."
        />
        <div className="wf-draft-actions">
          <button
            type="button"
            className="wf-btn wf-btn--primary"
            disabled={
              !ready || !(reviewed || local.recordsAcknowledged) || Boolean(host.busy) || reviewed
            }
            onClick={() => void host.confirmRecords()}
          >
            {reviewed ? "Records confirmed" : host.busy === "records" ? "Saving…" : "Confirm my records"}
          </button>
        </div>
      </SectionCard>

      <StepNav
        host={host}
        canContinue={host.gates.records.complete}
        reasons={reasons.length ? reasons : host.gates.records.blockers}
      />
    </>
  );
}
