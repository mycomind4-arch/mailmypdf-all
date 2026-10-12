import { useState } from "react";
import {
  CheckboxField,
  Field,
  SectionCard,
  TextArea,
  TextField,
} from "@mailmypdf/workflow-ui";
import { formatLongDate } from "../dates";
import type { NoticeHost } from "../host-types";
import { Callout, StepHeading, StepNav } from "./parts";

function readDetail(host: NoticeHost, key: string): string | null {
  const details = host.analysis?.result.workflowDetails;
  const value = details?.[key];
  return typeof value === "string" && value.trim() ? value : null;
}

export function DetailsStep({ host }: { host: NoticeHost }) {
  const { facts, profile, analysis } = host;
  const [checked, setChecked] = useState(host.gates.details.complete);
  const read = analysis?.result;
  const proposed = [
    ["Proposed tax", readDetail(host, "proposedTax")],
    ["Proposed penalty", readDetail(host, "proposedPenalty")],
    ["Proposed interest", readDetail(host, "proposedInterest")],
  ].filter((row): row is [string, string] => Boolean(row[1]));

  const missing = [
    !facts.taxpayerName.trim() ? "your name" : "",
    !facts.taxpayerAddress.trim() ? "your mailing address" : "",
  ].filter(Boolean);

  const update = (patch: Partial<typeof facts>) => {
    setChecked(false);
    host.setFacts({ ...facts, ...patch });
  };

  return (
    <>
      <StepHeading
        host={host}
        title="Check your notice details"
        lead="We filled in what we could read. Please compare each one with your paper notice and fix anything that’s off."
      />

      {host.extras.renderDetailsExtras?.(analysis)}

      <SectionCard
        title="About you"
        description="This is how the letter will identify you. It stays private to this response."
      >
        <div className="wf-form-grid">
          <Field label="Your full name" required hint="As it appears on your tax return.">
            <TextField
              autoComplete="name"
              value={facts.taxpayerName}
              onChange={(event) => update({ taxpayerName: event.target.value })}
            />
          </Field>
          <Field label="Phone (optional)">
            <TextField
              type="tel"
              autoComplete="tel"
              value={facts.phone}
              onChange={(event) => update({ phone: event.target.value })}
            />
          </Field>
        </div>
        <Field
          label="Your mailing address"
          required
          hint="Where the IRS should write to you, usually the address on the notice."
        >
          <TextArea
            rows={3}
            autoComplete="street-address"
            value={facts.taxpayerAddress}
            onChange={(event) => update({ taxpayerAddress: event.target.value })}
          />
        </Field>
      </SectionCard>

      <SectionCard
        title="About the notice"
        description="Read from your notice. You can correct anything that’s wrong."
      >
        <div className="wf-form-grid">
          <Field label={`${profile.noticeLabel} notice number`}>
            <TextField
              value={facts.noticeNumber}
              onChange={(event) => update({ noticeNumber: event.target.value })}
            />
          </Field>
          <Field label="Tax year" hint="The year the notice is about.">
            <TextField
              inputMode="numeric"
              value={facts.taxPeriod}
              onChange={(event) => update({ taxPeriod: event.target.value })}
            />
          </Field>
          <Field label="Notice date" hint="Printed near the top of page 1.">
            <TextField
              type="date"
              value={facts.noticeDate}
              onChange={(event) => update({ noticeDate: event.target.value })}
            />
          </Field>
        </div>
        <dl className="wf-notice-facts">
          <div>
            <dt>Reply-by date we read</dt>
            <dd>
              {read?.deadline ? formatLongDate(read.deadline) : "Not found"}{" "}
              <button
                type="button"
                className="wf-link-button"
                onClick={() => host.goTo("timeline")}
              >
                Check it on the deadline step
              </button>
            </dd>
          </div>
          {read?.issuer && (
            <div>
              <dt>Issued by</dt>
              <dd>{read.issuer}</dd>
            </div>
          )}
          {proposed.map(([label, value]) => (
            <div key={label}>
              <dt>{label}</dt>
              <dd>{value}</dd>
            </div>
          ))}
        </dl>
        {proposed.length > 0 && (
          <p className="wf-notice-muted">
            These are amounts the IRS proposes. They aren’t a bill, and we’re not saying they
            are right or wrong.
          </p>
        )}
      </SectionCard>

      <SectionCard
        title="What you’re asking for"
        description="One or two sentences. You can leave our suggestion as it is."
      >
        <Field label="Your request to the IRS" required>
          <TextArea
            rows={3}
            value={facts.requestedAction}
            onChange={(event) => update({ requestedAction: event.target.value })}
          />
        </Field>
        <Field
          label="Anything else the IRS should know (optional)"
          hint="Only facts you can back up. Leave blank if there’s nothing to add."
        >
          <TextArea
            rows={3}
            value={facts.additionalFacts}
            onChange={(event) => update({ additionalFacts: event.target.value })}
          />
        </Field>
      </SectionCard>

      {missing.length > 0 && (
        <Callout title="Almost there">Add {missing.join(" and ")} to continue.</Callout>
      )}

      <SectionCard title="Does this match your notice?">
        <CheckboxField
          checked={checked}
          onChange={setChecked}
          label="I compared these details with my paper notice and they are correct."
        />
      </SectionCard>

      <StepNav
        host={host}
        canContinue={checked && missing.length === 0 && Boolean(facts.requestedAction.trim())}
        reasons={[
          ...(missing.length > 0 ? [`Add ${missing.join(" and ")}.`] : []),
          ...(facts.requestedAction.trim() ? [] : ["Say what you are asking the IRS to do."]),
          ...(checked ? [] : ["Tick the box to confirm the details."]),
        ]}
        busyLabel="Saving…"
        continueLabel="Save and continue"
        onContinue={async () => {
          if (await host.confirmDetails()) host.goNext();
        }}
      />
    </>
  );
}
