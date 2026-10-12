import { DocumentUpload, SectionCard, StatePanel } from "@mailmypdf/workflow-ui";
import { formatLongDate } from "../dates";
import type { NoticeHost } from "../host-types";
import { scanStatus } from "../records";
import { Callout, StepHeading, StepNav } from "./parts";

function readingState(host: NoticeHost) {
  switch (host.analysisState) {
    case "scanning":
      return (
        <StatePanel
          tone="processing"
          title="Checking your file for safety"
          description="We scan every upload before we read it. This usually takes a moment. You can stay on this page."
        />
      );
    case "analyzing":
      return (
        <StatePanel
          tone="processing"
          title="Reading your notice"
          description="We’re pulling out the dates, the tax year and each proposed item. Nothing is final until you confirm it in the next steps."
        />
      );
    case "failed":
      return (
        <StatePanel
          tone="error"
          title="We couldn’t read that notice yet"
          description={
            host.analysisError ||
            "Your file is safe and saved. This can happen with blurry scans or photos taken at an angle."
          }
          actionLabel="Try reading it again"
          onAction={() => void host.retryAnalysis()}
        >
          <p className="wf-notice-muted">
            If it keeps failing, replace the file with a clearer scan or a PDF of the whole notice.
          </p>
        </StatePanel>
      );
    case "ready":
      return (
        <StatePanel
          tone="success"
          title="We’ve read your notice"
          description="Next you’ll check what we found. You’re the final word on every detail."
        />
      );
    default:
      return null;
  }
}

export function UploadStep({ host }: { host: NoticeHost }) {
  const { notice, analysis, profile } = host;
  const status = notice ? scanStatus(notice) : null;
  const read = analysis?.result;

  return (
    <>
      <StepHeading
        host={host}
        title={`Upload your ${profile.noticeLabel} notice`}
        lead="A clear scan or a photo of every page works. Include the response form if one came with it."
      />

      <DocumentUpload
        title={`Your ${profile.primaryDocumentLabel}`}
        description="The notice is the source of truth for everything that follows. Your file is kept private, scanned for safety, and only used for this response."
        multiple={false}
        disabled={Boolean(host.busy)}
        items={
          notice
            ? [
                {
                  id: notice.documentId,
                  name: notice.filename,
                  sizeBytes: notice.sizeBytes ?? undefined,
                  status: status?.label,
                  category: profile.primaryDocumentLabel,
                },
              ]
            : []
        }
        onUpload={host.uploadNotice}
        onRemove={notice ? () => host.removeNotice() : undefined}
      />

      {notice && readingState(host)}

      {read && host.analysisState === "ready" && (
        <SectionCard
          title="What we read on your notice"
          description="This is only what the notice itself says. You’ll confirm it on the next step."
        >
          <dl className="wf-notice-facts">
            <div>
              <dt>Notice</dt>
              <dd>{read.decision ?? "Not found"}</dd>
            </div>
            <div>
              <dt>Notice number</dt>
              <dd>{read.referenceNumber ?? "Not found"}</dd>
            </div>
            <div>
              <dt>Notice date</dt>
              <dd>{read.decisionDate ? formatLongDate(read.decisionDate) : "Not found"}</dd>
            </div>
            <div>
              <dt>Reply-by date printed</dt>
              <dd>{read.deadline ? formatLongDate(read.deadline) : "Not found"}</dd>
            </div>
          </dl>
          {read.confidence === "low" && (
            <Callout tone="warning" title="We’re not very sure about this reading">
              Please check each detail carefully against your paper notice on the next step.
            </Callout>
          )}
          {read.promptInjectionObserved && (
            <Callout tone="warning" title="Unusual text in your file">
              Your file contains text that looks like instructions rather than notice content. We
              ignored it. Please double-check everything we read.
            </Callout>
          )}
        </SectionCard>
      )}

      <StepNav
        host={host}
        canContinue={host.gates.upload.complete}
        reasons={host.gates.upload.blockers}
      />
    </>
  );
}
