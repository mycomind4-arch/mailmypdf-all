import {
  CheckboxField,
  DeadlineSummary,
  Field,
  RadioField,
  SectionCard,
  TextField,
  TimelineList,
  type TimelineEvent,
} from "@mailmypdf/workflow-ui";
import { daysUntil, deadlineUrgency, formatLongDate, isIsoDate, todayIso } from "../dates";
import type { NoticeHost } from "../host-types";
import { Callout, StepHeading, StepNav } from "./parts";

export function TimelineStep({ host }: { host: NoticeHost }) {
  const { copy, local, analysis, facts } = host;
  const read = analysis?.result;
  const readDeadline = isIsoDate(read?.deadline) ? read!.deadline! : null;
  const typed = isIsoDate(local.responseDateInput) ? local.responseDateInput : null;
  const date = host.responseDate;
  const days = daysUntil(date);
  const urgency = deadlineUrgency(days);
  const noticeDate = isIsoDate(facts.noticeDate)
    ? facts.noticeDate
    : isIsoDate(read?.decisionDate)
      ? read!.decisionDate!
      : null;
  const mismatch = Boolean(readDeadline && typed && readDeadline !== typed);

  const events: TimelineEvent[] = [];
  if (noticeDate) {
    events.push({
      id: "notice-date",
      date: formatLongDate(noticeDate),
      title: "Date on your notice",
      description: "Printed by the IRS near the top of page 1.",
      tag: "From your notice",
    });
  }
  events.push({
    id: "today",
    date: formatLongDate(todayIso()),
    title: "Today",
    description: "You are working on your response now. Your progress is saved.",
  });
  if (date) {
    events.push({
      id: "reply-by",
      date: formatLongDate(date),
      title: "Reply-by date",
      description:
        days === null
          ? undefined
          : days < 0
            ? "This date has passed."
            : days === 0
              ? "This is today."
              : `${days} day${days === 1 ? "" : "s"} from today.`,
      tag: "From your notice",
    });
  }

  return (
    <>
      <StepHeading
        host={host}
        title="Your dates"
        lead="Your notice sets the date, not us. Let’s make sure we’re using the right one."
      />

      {mismatch && readDeadline && typed && (
        <SectionCard
          title="Two different dates"
          description="What you typed on the first step doesn’t match what we read. Check page 1 of your paper notice and choose the one printed there."
        >
          <RadioField
            label="Which date is printed on your notice?"
            value={local.responseDateInput}
            onChange={(value) =>
              host.patchLocal({ responseDateInput: value, timelineConfirmed: false })
            }
            options={[
              { value: typed, label: `${formatLongDate(typed)} (what I typed)` },
              { value: readDeadline, label: `${formatLongDate(readDeadline)} (what we read)` },
            ]}
          />
        </SectionCard>
      )}

      {date ? (
        <DeadlineSummary
          label="Your reply-by date"
          date={formatLongDate(date)}
          daysRemaining={days}
          sourceLabel={
            typed && !readDeadline
              ? "The date you entered from your notice"
              : readDeadline && (!typed || typed === readDeadline)
                ? "Read from your notice"
                : "The date you chose from your notice"
          }
          verified={Boolean(readDeadline && date === readDeadline)}
          warning={
            urgency === "overdue"
              ? "This date has passed. Call the phone number printed on your notice and ask about your options. You can still prepare your response here."
              : urgency === "today"
                ? "This is today. If you can’t finish and mail in time, call the phone number printed on your notice and ask for more time."
                : urgency === "soon"
                  ? "This date is close. Mail takes time to travel, so consider calling the phone number printed on your notice to ask for more time."
                  : undefined
          }
        />
      ) : (
        <SectionCard
          title="We don’t have a reply-by date yet"
          description="We couldn’t read one from your notice."
        >
          <Field label={copy.deadline.dateLabel} hint={copy.deadline.dateHint}>
            <TextField
              type="date"
              value={local.responseDateInput}
              onChange={(event) =>
                host.patchLocal({
                  responseDateInput: event.target.value,
                  timelineConfirmed: false,
                  noDateAcknowledged: false,
                })
              }
            />
          </Field>
          <CheckboxField
            checked={local.noDateAcknowledged}
            onChange={(checked) =>
              host.patchLocal({ noDateAcknowledged: checked, timelineConfirmed: false })
            }
            label="I looked, and my notice doesn’t show a reply-by date I can find."
          />
          {local.noDateAcknowledged && (
            <Callout tone="warning" title="Let’s not guess">
              We won’t make up a date. {copy.deadline.moreTime}
            </Callout>
          )}
        </SectionCard>
      )}

      {date && !mismatch && (
        <SectionCard title="Fix the date if it’s wrong">
          <Field label={copy.deadline.dateLabel} hint="Only change this if it doesn’t match your paper notice.">
            <TextField
              type="date"
              value={date}
              onChange={(event) =>
                host.patchLocal({ responseDateInput: event.target.value, timelineConfirmed: false })
              }
            />
          </Field>
        </SectionCard>
      )}

      <SectionCard title="Your timeline" description="Just the dates that come from your notice.">
        <TimelineList events={events} emptyLabel="Add your dates above." />
      </SectionCard>

      <SectionCard title="Good to know about timing">
        <p className="wf-notice-paragraph">{copy.deadline.general}</p>
        <p className="wf-notice-paragraph">{copy.deadline.moreTime}</p>
        <p className="wf-notice-paragraph">{copy.deadline.mailTiming}</p>
      </SectionCard>

      <SectionCard
        title="Confirm your date"
        description="This only records which date you’re working from. It doesn’t change anything with the IRS."
      >
        <CheckboxField
          checked={local.timelineConfirmed}
          onChange={(checked) => (checked ? host.confirmTimeline() : host.patchLocal({ timelineConfirmed: false }))}
          label={
            date
              ? `The reply-by date printed on my notice is ${formatLongDate(date)}.`
              : "I’ve checked my notice and I’ll continue without a reply-by date."
          }
        />
      </SectionCard>

      <StepNav
        host={host}
        canContinue={host.gates.timeline.complete}
        reasons={host.gates.timeline.blockers}
      />
    </>
  );
}
