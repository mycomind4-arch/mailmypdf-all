import { Field, RadioField, SectionCard, StatusPill, TextArea } from "@mailmypdf/workflow-ui";
import type { NoticeHost } from "../host-types";
import { ITEM_DECISION_LABELS, type ItemDecision } from "../types";
import { Callout, StepHeading, StepNav } from "./parts";

const DECISION_OPTIONS = (["agree", "partly", "disagree"] as const).map((value) => ({
  value,
  label: ITEM_DECISION_LABELS[value],
}));

const DECISION_HINT: Readonly<Record<ItemDecision, string>> = {
  agree: "What the notice says about this item is right, as far as you know.",
  partly: "Some of it is right and some isn't. Explain which part is which.",
  disagree: "What the notice says about this item isn't right. Explain why.",
};

export function ItemsStep({ host }: { host: NoticeHost }) {
  const { items, responses, copy } = host;
  const answered = items.filter((item) => Boolean(responses[item.id]?.decision)).length;
  const missingNote = items.filter((item) => {
    const response = responses[item.id];
    return (
      (response?.decision === "partly" || response?.decision === "disagree") &&
      !response.note.trim()
    );
  });
  const everythingAnswered = items.length > 0 && answered === items.length;
  const canContinue = everythingAnswered && missingNote.length === 0;

  const reasons: string[] = [];
  if (!everythingAnswered) reasons.push(`Answer every item (${answered} of ${items.length} so far).`);
  if (missingNote.length > 0)
    reasons.push("Add a sentence or two for each item you partly agree or disagree with.");

  return (
    <>
      <StepHeading
        host={host}
        title="Go through each proposed item"
        lead="One card per item. There’s no wrong answer here. Say what you think, and we’ll build your letter from it."
      />

      {host.extras.renderItemsIntro?.(host.analysis)}

      <Callout title="Good to know">
        <ul className="wf-notice-list">
          {copy.draftingNotes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      </Callout>

      <p className="wf-notice-progress" role="status">
        {answered} of {items.length} answered
      </p>

      {items.map((item, index) => {
        const response = responses[item.id];
        const decision = response?.decision ?? null;
        const needsNote = decision === "partly" || decision === "disagree";
        return (
          <SectionCard
            key={item.id}
            className="wf-notice-item"
            title={`${index + 1}. ${item.title}`}
            headerAside={
              <StatusPill
                tone={decision ? "success" : "neutral"}
                label={decision ? ITEM_DECISION_LABELS[decision] : "Not answered yet"}
              />
            }
          >
            {host.extras.renderItemBody ? (
              host.extras.renderItemBody(item)
            ) : (
              <p className="wf-notice-item-summary">{item.summary}</p>
            )}
            <RadioField
              label="What do you think about this item?"
              hint={decision ? DECISION_HINT[decision] : undefined}
              value={decision ?? ""}
              options={DECISION_OPTIONS}
              onChange={(value) =>
                host.setItemResponse(item.id, { decision: value as ItemDecision })
              }
            />
            {decision && (
              <Field
                label={
                  needsNote
                    ? "Why? (required for this answer)"
                    : "Anything you want to add? (optional)"
                }
                required={needsNote}
                hint="Only facts you can back up with a record. Don’t guess."
              >
                <TextArea
                  rows={3}
                  value={response?.note ?? ""}
                  onChange={(event) => host.setItemResponse(item.id, { note: event.target.value })}
                />
              </Field>
            )}
          </SectionCard>
        );
      })}

      <SectionCard
        title="Anything else you want the IRS to read? (optional)"
        description="General context that isn’t about one item."
      >
        <Field label="Additional explanation">
          <TextArea
            rows={4}
            value={host.extraExplanation}
            onChange={(event) => host.setExtraExplanation(event.target.value)}
          />
        </Field>
      </SectionCard>

      <StepNav
        host={host}
        canContinue={canContinue}
        reasons={reasons}
        continueLabel="Save my answers and continue"
        busyLabel="Saving…"
        onContinue={async () => {
          if (await host.saveItems()) host.goNext();
        }}
      />
    </>
  );
}
