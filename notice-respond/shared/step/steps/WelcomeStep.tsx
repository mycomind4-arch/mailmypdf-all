import {
  DeadlineSummary,
  Field,
  RadioField,
  SectionCard,
  TextField,
} from "@mailmypdf/workflow-ui";
import { daysUntil, deadlineUrgency, formatLongDate, isIsoDate } from "../dates";
import type { NoticeHost } from "../host-types";
import { Callout, StepHeading } from "./parts";

export function WelcomeStep({ host }: { host: NoticeHost }) {
  const { copy, local, profile } = host;
  const selected = copy.triage.options.find((option) => option.value === local.noticeType);
  const blocked = Boolean(selected?.blocker);
  const date = isIsoDate(local.responseDateInput) ? local.responseDateInput : null;
  const days = daysUntil(date);
  const urgency = deadlineUrgency(days);
  const returning = Boolean(host.notice);

  return (
    <>
      <StepHeading
        host={host}
        title={copy.welcomeHeading}
        lead={
          returning
            ? "Welcome back. Everything you’ve done is saved. Pick up where you left off."
            : copy.subtitle
        }
      />

      <SectionCard
        title={`What a ${profile.noticeLabel} is, and what it isn’t`}
        description="In plain language, before you do anything."
      >
        {copy.whatThisIs.map((paragraph) => (
          <p key={paragraph} className="wf-notice-paragraph">
            {paragraph}
          </p>
        ))}
      </SectionCard>

      <SectionCard
        title="Which notice do you have?"
        description="A quick check so we don’t send you down the wrong path."
      >
        <RadioField
          label={copy.triage.question}
          value={local.noticeType}
          onChange={(value) => host.patchLocal({ noticeType: value })}
          options={copy.triage.options.map(({ value, label }) => ({ value, label }))}
        />
        {selected?.blocker && (
          <Callout tone="warning" title="This isn’t the right tool for that notice">
            {selected.blocker}
          </Callout>
        )}
        {selected && !selected.blocker && selected.value === "other" && (
          <Callout title="That’s okay">
            When you upload it we’ll check whether it looks like a {profile.noticeLabel} and tell
            you if it doesn’t.
          </Callout>
        )}
      </SectionCard>

      <SectionCard
        title="Your date comes first"
        description="The date printed on your notice is the one that matters, so let’s start there."
      >
        <p className="wf-notice-paragraph">{copy.deadline.general}</p>
        <Field label={copy.deadline.dateLabel} hint={copy.deadline.dateHint}>
          <TextField
            type="date"
            value={local.responseDateInput}
            onChange={(event) =>
              host.patchLocal({
                responseDateInput: event.target.value,
                responseDateConfirmed: false,
                timelineConfirmed: false,
              })
            }
          />
        </Field>
        {date && (
          <DeadlineSummary
            label="Reply-by date you entered"
            date={formatLongDate(date)}
            daysRemaining={days}
            sourceLabel="You, from your notice. We’ll compare it with what we read on the next steps."
            verified={false}
            warning={
              urgency === "overdue"
                ? "This date has passed. Don’t wait: call the phone number printed on your notice and ask about your options."
                : urgency === "today"
                  ? "Your date is today. If you can’t finish today, call the phone number printed on your notice and ask for more time."
                  : urgency === "soon"
                    ? "Your date is close. You can still work through this, and you can also call the phone number printed on your notice to ask for more time."
                    : undefined
            }
          />
        )}
        <p className="wf-notice-muted">{copy.deadline.moreTime}</p>
      </SectionCard>

      <SectionCard title="What to have within reach">
        <ul className="wf-notice-list">
          {copy.whatYouNeed.map((entry) => (
            <li key={entry}>{entry}</li>
          ))}
        </ul>
      </SectionCard>

      <SectionCard title="You’re in control">
        <ul className="wf-notice-list">
          {copy.reassurance.map((entry) => (
            <li key={entry}>{entry}</li>
          ))}
        </ul>
      </SectionCard>

      <SectionCard title="What we don’t do">
        <ul className="wf-notice-list">
          {copy.notDoing.map((entry) => (
            <li key={entry}>{entry}</li>
          ))}
        </ul>
      </SectionCard>

      <div className="wf-notice-nav">
        {host.gates.welcome.blockers.length > 0 && !returning && (
          <p className="wf-notice-nav-reason" role="status">
            <strong>To begin:</strong> {host.gates.welcome.blockers.join(" ")}
          </p>
        )}
        <div className="wf-draft-actions">
          <button
            type="button"
            className="wf-btn wf-btn--primary"
            disabled={!returning && (!local.noticeType || blocked)}
            onClick={() => {
              host.patchLocal({ welcomeAck: true });
              host.goNext();
            }}
          >
            {returning ? "Continue" : "Let’s begin"}
          </button>
        </div>
      </div>
    </>
  );
}
