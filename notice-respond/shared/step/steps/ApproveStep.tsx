import {
  ApprovalChecklist,
  ChoiceCardGrid,
  CheckboxField,
  PacketSummary,
  SectionCard,
  StatePanel,
  StatusPill,
} from "@mailmypdf/workflow-ui";
import { addressReady, formatAddress, recipientWarnings } from "../address";
import type { NoticeHost } from "../host-types";
import {
  estimateMailPrice,
  formatCents,
  mailOptionById,
  offeredMailOptions,
} from "../mail";
import { AddressFields, Callout, StepHeading, StepNav } from "./parts";

export function ApproveStep({ host }: { host: NoticeHost }) {
  const { copy, recipient, packet, noticeAddress, local, profile } = host;
  const warnings = recipientWarnings(recipient, noticeAddress);
  const options = offeredMailOptions();
  const selected = mailOptionById(local.mailClass);
  const canBuild =
    addressReady(recipient) &&
    host.mailingConfirmed &&
    Boolean(host.checks?.passed) &&
    !host.busy;
  const approved = host.approvalMatchesPacket;
  const pages = packet ? packet.responsePages + packet.supportingPages : 0;

  const perOption = (id: string) => {
    const option = options.find((candidate) => candidate.id === id);
    if (!option) return null;
    return estimateMailPrice({
      workflowId: profile.workflowId,
      option,
      responsePages: packet?.responsePages ?? 1,
      supportingPages: packet?.supportingPages ?? 0,
    });
  };

  return (
    <>
      <StepHeading
        host={host}
        title="Approve your exact packet"
        lead="This is the last look before payment. You approve exactly what will be printed and mailed, and nothing is charged until you do."
      />

      <SectionCard
        title="Where it’s going"
        description={noticeAddress ? copy.recipient.sourceHint : copy.recipient.notFoundHint}
      >
        <AddressFields
          prefix="recipient"
          value={recipient}
          onChange={host.setRecipient}
          nameLabel="Addressed to"
        />
        {warnings.map((warning) => (
          <Callout
            key={warning.kind}
            tone={warning.severity}
            title={
              warning.kind === "generic-irs-address"
                ? "Check this address"
                : warning.kind === "differs-from-notice"
                  ? "This differs from your notice"
                  : "We couldn’t read an address from your notice"
            }
          >
            {warning.kind === "generic-irs-address"
              ? copy.recipient.genericWarning
              : warning.kind === "differs-from-notice"
                ? "The address above is different from the one we read on your notice. If you changed it on purpose, that’s fine. Otherwise compare it with the top left corner of page 1."
                : copy.recipient.notFoundHint}
          </Callout>
        ))}
      </SectionCard>

      <SectionCard
        title="How it travels"
        description="Pick one. You’ll see exactly what you’ll pay before you approve."
      >
        <ChoiceCardGrid
          ariaLabel="Mail option"
          mode="single"
          columns={1}
          selected={[local.mailClass]}
          onChange={(next) => {
            const id = next[0];
            if (id) host.patchLocal({ mailClass: id as typeof local.mailClass });
          }}
          options={options.map((option) => {
            const price = perOption(option.id);
            return {
              id: option.id,
              title: option.label,
              description: `${option.tagline}. ${option.detail}`,
              badge: option.recommended ? "Recommended" : undefined,
              badgeTone: "success" as const,
              meta: price
                ? price.mailExtraCents > 0
                  ? `Adds ${formatCents(price.mailExtraCents)} to the base price`
                  : "Included in the base price"
                : undefined,
            };
          })}
        />
        <p className="wf-notice-muted">{copy.deadline.mailTiming}</p>
      </SectionCard>

      <SectionCard
        title="Before we build your packet"
        description="We build the packet from your saved letter and the records you included."
      >
        <CheckboxField
          checked={host.mailingConfirmed}
          onChange={(checked) => void host.setMailingConfirmed(checked)}
          label="I confirm that sending a written, mailed response to this address is what I want to do."
        />
        {!host.checks?.passed && (
          <Callout tone="warning" title="Your letter needs attention first">
            Go back to the checks step. The packet can’t be built until your letter passes.
          </Callout>
        )}
        <div className="wf-draft-actions">
          <button
            type="button"
            className="wf-btn wf-btn--primary"
            disabled={!canBuild}
            onClick={() => void host.buildPacket()}
          >
            {host.busy === "packet"
              ? "Building…"
              : packet
                ? "Rebuild the exact packet"
                : "Build the exact packet"}
          </button>
        </div>
      </SectionCard>

      {packet && (
        <>
          <PacketSummary
            title="Exactly what will be mailed"
            description="This is the packet we built from what you saved. Any change after this needs a fresh approval."
            totalPages={pages}
            items={packet.manifest.map((entry) => ({
              id: entry.documentId,
              title: entry.filename,
              meta: `${entry.pageCount} page${entry.pageCount === 1 ? "" : "s"}`,
              status: entry.role === "evidence" ? "Your record" : "Your letter",
            }))}
          />

          {approved ? (
            <StatePanel
              tone="success"
              title="You approved this exact packet"
              description={`Packet fingerprint ${packet.packetSha256.slice(0, 12)}. If anything changes, you’ll be asked to approve again.`}
            />
          ) : host.approval ? (
            <Callout tone="warning" title="This packet is different from the one you approved before">
              Approve this new packet to continue.
            </Callout>
          ) : null}

          {!approved && (
            <ApprovalChecklist
              key={packet.packetSha256 + selected.id}
              title="Final review"
              description="Three quick confirmations, then you approve."
              reviewItems={[
                {
                  id: "pages",
                  label: "Pages",
                  detail: `${packet.responsePages} page${packet.responsePages === 1 ? "" : "s"} of letter and ${packet.supportingPages} of records (${pages} total)`,
                  status: "Counted",
                  tone: "info",
                },
                {
                  id: "to",
                  label: "Mailed to",
                  detail: formatAddress(recipient),
                  status: "Check",
                  tone: "warning",
                },
                {
                  id: "service",
                  label: "Mail option",
                  detail: selected.label,
                  status: "Chosen",
                  tone: "info",
                },
                {
                  id: "hash",
                  label: "Packet fingerprint",
                  detail: packet.packetSha256.slice(0, 12),
                  status: "Locked",
                  tone: "success",
                },
                {
                  id: "price",
                  label: "You will be charged",
                  detail: `${formatCents(packet.quote.totalCents)} once, at checkout. Not before.`,
                  status: "Quoted",
                  tone: "info",
                },
              ]}
              confirmations={[
                {
                  id: "content",
                  label: "I read my letter and every record I included.",
                },
                {
                  id: "recipient",
                  label:
                    "The address matches the one printed on my notice (top left of page 1).",
                },
                {
                  id: "copies",
                  label: `I’ll keep my own copy. ${copy.recipient.copiesReminder}`,
                },
              ]}
              approveLabel={host.busy === "approve" ? "Approving…" : "Approve this exact packet"}
              onApprove={() => host.approvePacket()}
            />
          )}

          <SectionCard title="Good to know">
            <ul className="wf-notice-list">
              <li>{copy.recipient.copiesReminder}</li>
              <li>{copy.recipient.perPageNote}</li>
            </ul>
          </SectionCard>
        </>
      )}

      {approved && (
        <p className="wf-notice-muted">
          <StatusPill tone="success" label="Approved" /> Next is payment. You’ll see the total
          again before you pay.
        </p>
      )}

      <StepNav
        host={host}
        canContinue={host.gates.approve.complete && approved}
        reasons={
          host.gates.approve.complete && !approved
            ? ["Rebuild the packet so we can confirm it matches your approval."]
            : host.gates.approve.blockers
        }
        continueLabel="Continue to payment"
      />
    </>
  );
}
