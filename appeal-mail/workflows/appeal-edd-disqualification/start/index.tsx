import { createFileRoute } from "@tanstack/react-router";
import InsuranceAppealWorkflow from "../../../shared/InsuranceAppealWorkflow";
import workflow from "../manifest";

export function EddDisqualificationStart() {
  return (
    <InsuranceAppealWorkflow
      config={{
        workflowId: workflow.manifest.id,
        title: workflow.manifest.title,
        primaryDocumentLabel: "EDD disqualification notice",
        sourcePurpose: "edd_disqualification_notice",
        defaultRequestedOutcome:
          "Request reconsideration of the disqualification based on the notice, confirmed employment facts, and supporting records.",
      }}
    />
  );
}

export const Route = createFileRoute("/appeal-mail/workflows/appeal-edd-disqualification/start/")({
  component: EddDisqualificationStart,
});

export default EddDisqualificationStart;
