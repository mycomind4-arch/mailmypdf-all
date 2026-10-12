import { useState } from "react";
import { findUnresolvedPlaceholders } from "@mailmypdf/workflows";
import {
  ConfirmationPrompt,
  Field,
  SectionCard,
  StrategyList,
  TextArea,
} from "@mailmypdf/workflow-ui";
import type { NoticeHost } from "../host-types";
import { ITEM_DECISION_LABELS, type ItemDecision } from "../types";
import { Callout, StepHeading, StepNav } from "./parts";

const POSITION_LABEL: Readonly<Record<string, string>> = {
  agree_all: "You agree with all of the proposed changes",
  disagree_some: "You partly agree, or dispute some of the proposed items",
  disagree_all: "You disagree with the proposed changes",
  insufficient_info: "More information is needed before the letter is final",
};

function saveLabel(host: NoticeHost): string {
  if (host.saveState === "saving") return "Saving your letter…";
  if (host.saveState === "error") return "We couldn’t save just now. We’ll keep trying.";
  if (host.draftDirty) return "Changes not saved yet";
  return host.draftText.trim() ? "Your letter is saved" : "Nothing to save yet";
}

export function DraftStep({ host }: { host: NoticeHost }) {
  const { items, responses, strategy, draftText } = host;
  const [confirmRewrite, setConfirmRewrite] = useState(false);
  const placeholders = findUnresolvedPlaceholders(draftText);
  const counts = (["agree", "partly", "disagree"] as ItemDecision[]).map((decision) => ({
    decision,
    count: items.filter((item) => responses[item.id]?.decision === decision).length,
  }));
  const hasDraft = Boolean(draftText.trim());

  const strategyItems = strategy
    ? [
        ...strategy.requestedActions.map((text, index) => ({
          id: `action-${index}`,
          title: "Next",
          description: text,
        })),
        ...strategy.riskFlags.map((text, index) => ({
          id: `risk-${index}`,
          title: "Worth reviewing",
          description: text,
        })),
      ]
    : [];

  return (
    <>
      <StepHeading
        host={host}
        title="Your response letter"
        lead="We’ll write a first draft from your answers. It’s yours to read and change."
      />

      <SectionCard
        title="Where your answers point"
        description="Your letter follows the answers you gave on each item."
      >
        <ul className="wf-notice-list">
          {counts
            .filter((entry) => entry.count > 0)
            .map((entry) => (
              <li key={entry.decision}>
                {ITEM_DECISION_LABELS[entry.decision]}: {entry.count} item
                {entry.count === 1 ? "" : "s"}
              </li>
            ))}
        </ul>
        {strategy && (
          <p className="wf-notice-paragraph">
            <strong>{POSITION_LABEL[strategy.position] ?? "Your response position"}.</strong>
          </p>
        )}
      </SectionCard>

      {host.local.draftStale && hasDraft && (
        <Callout tone="warning" title="Your answers changed after this letter was written">
          <p>
            Write it again so the letter matches, or, if you already edited it yourself and it still
            says what you mean, confirm that it still matches.
          </p>
          <div className="wf-draft-actions">
            <button
              type="button"
              className="wf-btn wf-btn--outline"
              onClick={host.confirmDraftStillMatches}
            >
              It still matches my answers
            </button>
          </div>
        </Callout>
      )}

      <SectionCard
        title="Draft"
        description="Edit it like any document. We save as you go."
        headerAside={<span className="wf-notice-muted">{saveLabel(host)}</span>}
        footer={
          <div className="wf-draft-actions">
            <button
              type="button"
              className="wf-btn wf-btn--outline"
              disabled={Boolean(host.busy)}
              onClick={() => (hasDraft ? setConfirmRewrite(true) : void host.generateDraft())}
            >
              {host.busy === "draft-generate"
                ? "Writing…"
                : hasDraft
                  ? "Write it again from my answers"
                  : "Write my first draft"}
            </button>
          </div>
        }
      >
        <Field label="Your letter" hint="Replace anything in [square brackets] with the real detail.">
          <TextArea
            rows={18}
            value={draftText}
            onChange={(event) => host.setDraftText(event.target.value)}
            placeholder="Choose “Write my first draft”, or type your own letter here."
            aria-describedby="draft-help"
          />
        </Field>
        <p id="draft-help" className="wf-notice-muted">
          Next we’ll run checks on the saved letter. Nothing is mailed from this step.
        </p>
        {placeholders.length > 0 && (
          <Callout tone="warning" title="A few blanks to fill in">
            Your letter still has {placeholders.join(", ")}. Replace each one with the real detail.
            The packet can’t be built until they’re gone.
          </Callout>
        )}
      </SectionCard>

      {strategyItems.length > 0 && (
        <StrategyList
          title="What we noticed while drafting"
          description="Suggestions, not instructions. You decide what goes in your letter."
          items={strategyItems}
        />
      )}

      <ConfirmationPrompt
        open={confirmRewrite}
        title="Replace your current letter?"
        description="Writing it again replaces the text above, including any edits you made. This can’t be undone."
        cancelLabel="Keep my letter"
        confirmLabel="Replace it"
        onCancel={() => setConfirmRewrite(false)}
        onConfirm={() => {
          setConfirmRewrite(false);
          void host.generateDraft();
        }}
      />

      <StepNav
        host={host}
        canContinue={hasDraft && placeholders.length === 0 && !host.local.draftStale}
        reasons={[
          ...(hasDraft ? [] : ["Write or paste your letter."]),
          ...(placeholders.length > 0 ? ["Fill in the blanks in [brackets]."] : []),
          ...(host.local.draftStale ? ["Confirm the letter matches your answers."] : []),
        ]}
        busyLabel="Saving…"
        continueLabel="Save and run the checks"
        onContinue={async () => {
          if (await host.saveDraftNow()) host.goNext();
        }}
      />
    </>
  );
}
