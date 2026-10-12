import { useEffect, useRef, type ReactNode } from "react";
import { Field, StatusPill, TextField } from "@mailmypdf/workflow-ui";
import type { WorkflowMailingAddress } from "@mailmypdf/workflows";
import type { NoticeHost } from "../host-types";

/**
 * Heading for the current step. Receives focus when the step changes so
 * keyboard and screen-reader users land at the top of the new content.
 */
export function StepHeading({
  host,
  title,
  lead,
}: {
  host: NoticeHost;
  title: string;
  lead?: string;
}) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    ref.current?.focus({ preventScroll: false });
  }, [title]);
  return (
    <header className="wf-notice-step-head">
      <p className="wf-notice-step-count">
        Step {host.stepNumber} of {host.stepCount}
      </p>
      <h2 className="wf-notice-step-title" tabIndex={-1} ref={ref}>
        {title}
      </h2>
      {lead && <p className="wf-notice-step-lead">{lead}</p>}
    </header>
  );
}

/** Back / Continue row. The reason Continue is disabled is always spelled out. */
export function StepNav({
  host,
  canContinue,
  continueLabel = "Continue",
  onContinue,
  reasons,
  hideBack,
  busyLabel,
}: {
  host: NoticeHost;
  canContinue: boolean;
  continueLabel?: string;
  onContinue?: () => void | Promise<void>;
  reasons?: readonly string[];
  hideBack?: boolean;
  busyLabel?: string;
}) {
  const working = Boolean(host.busy);
  return (
    <div className="wf-notice-nav">
      {!canContinue && reasons && reasons.length > 0 && (
        <p className="wf-notice-nav-reason" role="status">
          <strong>To continue:</strong> {reasons.join(" ")}
        </p>
      )}
      <div className="wf-draft-actions">
        {!hideBack && (
          <button
            type="button"
            className="wf-btn wf-btn--outline"
            onClick={host.goBack}
            disabled={working}
          >
            Back
          </button>
        )}
        <button
          type="button"
          className="wf-btn wf-btn--primary"
          disabled={!canContinue || working}
          onClick={() => void (onContinue ? onContinue() : host.goNext())}
        >
          {working && busyLabel ? busyLabel : continueLabel}
        </button>
      </div>
    </div>
  );
}

export function AddressFields({
  value,
  onChange,
  prefix,
  nameLabel = "Name",
}: {
  value: WorkflowMailingAddress;
  onChange: (next: WorkflowMailingAddress) => void;
  prefix: string;
  nameLabel?: string;
}) {
  return (
    <div className="wf-form-grid" data-address={prefix}>
      <Field label={nameLabel} required>
        <TextField
          autoComplete="off"
          value={value.name}
          onChange={(event) => onChange({ ...value, name: event.target.value })}
        />
      </Field>
      <Field label="Street address" required>
        <TextField
          autoComplete="off"
          value={value.line1}
          onChange={(event) => onChange({ ...value, line1: event.target.value })}
        />
      </Field>
      <Field label="Suite, P.O. box, or other line">
        <TextField
          autoComplete="off"
          value={value.line2 ?? ""}
          onChange={(event) => onChange({ ...value, line2: event.target.value })}
        />
      </Field>
      <Field label="City" required>
        <TextField
          autoComplete="off"
          value={value.city}
          onChange={(event) => onChange({ ...value, city: event.target.value })}
        />
      </Field>
      <Field label="State (2 letters)" required>
        <TextField
          autoComplete="off"
          maxLength={2}
          value={value.state}
          onChange={(event) =>
            onChange({ ...value, state: event.target.value.toUpperCase() })
          }
        />
      </Field>
      <Field label="ZIP code" required>
        <TextField
          autoComplete="off"
          inputMode="numeric"
          value={value.postal}
          onChange={(event) => onChange({ ...value, postal: event.target.value })}
        />
      </Field>
    </div>
  );
}

export function Callout({
  tone = "info",
  title,
  children,
}: {
  tone?: "info" | "warning" | "danger";
  title?: string;
  children: ReactNode;
}) {
  return (
    <div
      className={`wf-callout${tone === "info" ? "" : ` wf-callout--${tone}`}`}
      role={tone === "danger" ? "alert" : undefined}
    >
      {title && <strong>{title}</strong>}
      <div>{children}</div>
    </div>
  );
}

export function ScanPill({
  label,
  tone,
}: {
  label: string;
  tone: "success" | "info" | "warning" | "danger" | "neutral";
}) {
  return <StatusPill tone={tone} label={label} />;
}
