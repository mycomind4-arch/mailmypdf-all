import { CheckboxField, SectionCard, StatePanel, StatusPill } from "@mailmypdf/workflow-ui";
import type { NoticeHost } from "../host-types";
import type { DraftCheckFinding, NoticeStepId } from "../types";
import { StepHeading, StepNav } from "./parts";

function whereToFix(finding: DraftCheckFinding): { step: NoticeStepId; label: string } {
  if (finding.id === "unresolved_issues") return { step: "items", label: "Go to each item" };
  if (finding.id === "empty-draft") return { step: "draft", label: "Go to the letter" };
  return { step: "draft", label: "Edit the letter" };
}

function FindingList({
  host,
  findings,
  tone,
}: {
  host: NoticeHost;
  findings: readonly DraftCheckFinding[];
  tone: "danger" | "warning";
}) {
  return (
    <ul className="wf-notice-findings">
      {findings.map((finding) => {
        const target = whereToFix(finding);
        return (
          <li key={finding.id} className={`wf-notice-finding wf-notice-finding--${tone}`}>
            <div className="wf-notice-finding-head">
              <StatusPill
                tone={tone}
                label={tone === "danger" ? "Fix before mailing" : "Worth a look"}
              />
              <strong>{finding.title}</strong>
            </div>
            <p className="wf-notice-muted">{finding.detail}</p>
            <p>
              <strong>How to fix it:</strong> {finding.fix}
            </p>
            {tone === "danger" && (
              <button
                type="button"
                className="wf-btn wf-btn--outline"
                onClick={() => host.goTo(target.step)}
              >
                {target.label}
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function ReviewStep({ host }: { host: NoticeHost }) {
  const checks = host.checks;
  const passed = checks?.findings.filter((finding) => finding.passed) ?? [];
  const passOne = passed.filter((finding) => finding.pass === 1).length;
  const passTwo = passed.filter((finding) => finding.pass === 2).length;
  const blocking = checks?.blocking ?? [];
  const warnings = checks?.warnings ?? [];

  return (
    <>
      <StepHeading
        host={host}
        title="Review and checks"
        lead="Before anything can be built or mailed, we check the letter you saved against your notice and your answers."
      />

      {!checks && (
        <StatePanel
          tone="empty"
          title="No saved letter to check yet"
          description="Go back to the letter step and save your letter."
          actionLabel="Go to the letter"
          onAction={() => host.goTo("draft")}
        />
      )}

      {checks && blocking.length === 0 && warnings.length === 0 && (
        <StatePanel
          tone="success"
          title="Your letter passed every check"
          description="That means the letter is complete and consistent with your notice. It doesn’t decide any tax question. You still read it before approving."
        />
      )}

      {checks && blocking.length > 0 && (
        <StatePanel
          tone="error"
          title={`${blocking.length} thing${blocking.length === 1 ? "" : "s"} to fix before this can be mailed`}
          description="Nothing moves forward until these are fixed. Each one tells you what to do."
        />
      )}

      {blocking.length > 0 && (
        <SectionCard title="Must fix" description="These stop the packet from being built.">
          <FindingList host={host} findings={blocking} tone="danger" />
        </SectionCard>
      )}

      {warnings.length > 0 && (
        <SectionCard
          title="Worth a look"
          description="These won’t stop you, but you may want to adjust your letter."
        >
          <FindingList host={host} findings={warnings} tone="warning" />
          {blocking.length === 0 && (
            <CheckboxField
              checked={host.local.warningsAcknowledged}
              onChange={(checked) => host.patchLocal({ warningsAcknowledged: checked })}
              label="I looked at these suggestions and I’m happy with my letter."
            />
          )}
        </SectionCard>
      )}

      {checks && (
        <SectionCard
          title="What we checked"
          description="Two passes, run on the exact text you saved."
        >
          <ul className="wf-notice-list">
            <li>
              <strong>Check 1, the letter itself:</strong> greeting, closing, “Re:” line,
              leftover placeholders, wording we don’t include. {passOne} passed.
            </li>
            <li>
              <strong>Check 2, facts and requirements:</strong> amounts match your notice, each
              item is addressed, records you’re sending are mentioned, and you’ve answered
              every item. {passTwo} passed.
            </li>
          </ul>
          <p className="wf-notice-muted">
            These checks look for gaps and mismatches. They don’t tell you whether you owe
            anything or how the IRS will respond.
          </p>
        </SectionCard>
      )}

      <StepNav
        host={host}
        canContinue={host.gates.review.complete}
        reasons={host.gates.review.blockers}
        continueLabel="Looks good, continue"
      />
    </>
  );
}
