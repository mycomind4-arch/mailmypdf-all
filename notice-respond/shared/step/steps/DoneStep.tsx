import { ProofTimeline, SectionCard, StatePanel } from "@mailmypdf/workflow-ui";
import type { NoticeHost } from "../host-types";
import { mailOptionById } from "../mail";
import { StepHeading } from "./parts";

export function DoneStep({ host }: { host: NoticeHost }) {
  const { copy, local, approval, profile } = host;
  const option = mailOptionById(local.mailClass);

  if (local.paymentConfirmedByUser !== true) {
    return (
      <>
        <StepHeading
          host={host}
          title="Did you finish paying?"
          lead="You opened secure payment. We can’t see the result from here, so tell us how it went."
        />
        <SectionCard
          title="Your payment"
          description="Your approved packet is saved either way. Nothing is mailed until payment is complete."
        >
          <div className="wf-draft-actions">
            <button
              type="button"
              className="wf-btn wf-btn--primary"
              onClick={() => host.patchLocal({ paymentConfirmedByUser: true })}
            >
              Yes, I paid
            </button>
            <button
              type="button"
              className="wf-btn wf-btn--outline"
              onClick={() => {
                host.patchLocal({ paymentConfirmedByUser: null, checkoutStarted: false });
                host.goTo("mail");
              }}
            >
              Not yet, take me back
            </button>
          </div>
          <p className="wf-notice-muted">
            If you paid but aren’t sure it went through, open your order page first. Please
            don’t pay a second time.
          </p>
          <a className="wf-btn wf-btn--outline" href="/orders">
            Find my order
          </a>
        </SectionCard>
      </>
    );
  }

  return (
    <>
      <StepHeading
        host={host}
        title="You’re done. Here’s what happens next."
        lead="You did the hard part. Your response is prepared, approved, and paid for."
      />

      <StatePanel
        tone="success"
        title="Your response is on its way to being mailed"
        description={`We mail the exact packet you approved using ${option.label}. We’ll only call it mailed once the mail provider reports it.`}
      />

      <SectionCard
        title="Where things stand"
        description="Each step turns complete only when it has actually happened."
      >
        <ProofTimeline
          steps={[
            {
              id: "approved",
              label: "You approved the exact packet",
              description: approval
                ? `Packet fingerprint ${approval.packetSha256.slice(0, 12)}`
                : undefined,
              state: "complete",
            },
            {
              id: "paid",
              label: "You paid",
              description:
                "You told us you completed payment. Your private order page shows the payment record.",
              state: "complete",
            },
            {
              id: "mailed",
              label: "We print and mail it",
              description:
                "This is recorded when the mail provider reports it. We don’t guess at timing.",
              state: "current",
            },
            {
              id: "tracking",
              label: option.id === "standard" ? "Mailing record" : "Tracking appears",
              description:
                option.id === "standard"
                  ? "Standard mail has no tracking. Your order page shows the mailing record."
                  : "USPS tracking and delivery updates appear on your order page as they come in.",
              state: "pending",
            },
          ]}
        />
      </SectionCard>

      <SectionCard
        title="Find your proof later"
        description="Keep these somewhere you’ll find them."
      >
        <ul className="wf-notice-list">
          <li>
            Your private order page is where your tracking and mailing records appear as they become
            available.
          </li>
          <li>You also have your own copy of the letter and the records you included. Keep them together.</li>
          <li>
            Keep your original notice. {copy.recipient.copiesReminder}
          </li>
        </ul>
        <div className="wf-draft-actions">
          <a className="wf-btn wf-btn--primary" href="/orders">
            Find my order
          </a>
          <a className="wf-btn wf-btn--outline" href={host.myMattersHref}>
            Go to my matters
          </a>
        </div>
      </SectionCard>

      <SectionCard
        title="What the IRS may do after it reads your response"
        description="From IRS guidance. We can’t predict which of these you’ll get."
      >
        <ul className="wf-notice-list wf-notice-list--spaced">
          {copy.afterMailing.outcomes.map((outcome) => (
            <li key={outcome.label}>
              <strong>{outcome.label}.</strong> {outcome.text}
            </li>
          ))}
        </ul>
      </SectionCard>

      <SectionCard
        title="If the IRS writes back"
        description={`Plain-language notes about replies to a ${profile.noticeLabel}.`}
      >
        <ul className="wf-notice-list wf-notice-list--spaced">
          {copy.afterMailing.ifIrsReplies.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
        <p className="wf-notice-muted">{copy.disclaimer}</p>
      </SectionCard>
    </>
  );
}
