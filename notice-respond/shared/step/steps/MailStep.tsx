import { useState } from "react";
import {
  ConfirmationPrompt,
  FulfillmentPanel,
  SectionCard,
} from "@mailmypdf/workflow-ui";
import { addressReady, formatAddress } from "../address";
import type { NoticeHost } from "../host-types";
import { formatCents, mailOptionById } from "../mail";
import { AddressFields, Callout, StepHeading } from "./parts";

export function MailStep({ host }: { host: NoticeHost }) {
  const { approval, sender, recipient, local } = host;
  const [confirming, setConfirming] = useState(false);
  const option = mailOptionById(local.mailClass);
  const total = host.packet?.quote.totalCents ?? host.context?.approval?.quote.totalCents ?? null;
  const ready = Boolean(approval) && !local.approvalStale && addressReady(sender);

  return (
    <>
      <StepHeading
        host={host}
        title="Pay and mail"
        lead="Payment is tied to the exact packet you approved. You’ll see the total here before anything is charged."
      />

      <FulfillmentPanel
        phase={approval ? "payment" : "review"}
        title="What you’re paying for"
        description="One charge, made on Stripe’s secure payment page after you press the button. We never see your card details."
        details={[
          { label: "Mail option", value: option.label },
          {
            label: "Mailed to",
            value: addressReady(recipient) ? formatAddress(recipient) : "Not set",
          },
          {
            label: "Packet fingerprint",
            value: approval ? approval.packetSha256.slice(0, 12) : "Not approved yet",
          },
          {
            label: "Total you will be charged",
            value: total === null ? "Shown once your packet is approved" : formatCents(total),
          },
        ]}
        actions={
          <button
            type="button"
            className="wf-btn wf-btn--primary"
            disabled={!ready || Boolean(host.busy)}
            onClick={() => setConfirming(true)}
          >
            {host.busy === "checkout" ? "Opening secure payment…" : "Pay securely and mail"}
          </button>
        }
      >
        <ul className="wf-notice-list">
          <li>Nothing has been charged yet.</li>
          <li>
            If you close the payment page, you can come back and press the button again. Doing so
            won’t create a second order for this approved packet.
          </li>
          <li>{host.copy.deadline.mailTiming}</li>
        </ul>
        <button
          type="button"
          className="wf-link-button"
          onClick={() => host.goTo("approve")}
        >
          Change the mail option or address (this needs a new approval)
        </button>
      </FulfillmentPanel>

      <SectionCard
        title="Return address"
        description="Printed as the sender on the envelope. Usually your own mailing address."
      >
        <AddressFields prefix="sender" value={sender} onChange={host.setSender} nameLabel="Your name" />
        {!addressReady(sender) && (
          <Callout title="One more thing">
            Fill in your return address to continue.
          </Callout>
        )}
      </SectionCard>

      <ConfirmationPrompt
        open={confirming}
        title="Go to secure payment?"
        description={`You’ll be taken to Stripe to pay ${total === null ? "the total shown" : formatCents(total)} for ${option.label}. After you pay, we mail the exact packet you approved.`}
        cancelLabel="Not yet"
        confirmLabel="Take me to payment"
        onCancel={() => setConfirming(false)}
        onConfirm={() => {
          setConfirming(false);
          void host.startCheckout();
        }}
      />

      <div className="wf-notice-nav">
        <div className="wf-draft-actions">
          <button type="button" className="wf-btn wf-btn--outline" onClick={host.goBack}>
            Back
          </button>
        </div>
      </div>
    </>
  );
}
