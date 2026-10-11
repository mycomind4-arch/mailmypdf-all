import { createFileRoute } from "@tanstack/react-router";
import InsuranceAppealWorkflow from "../../../shared/InsuranceAppealWorkflow";
import workflow from "../manifest";

export function GovernmentDecisionStart() {
  return (
    <InsuranceAppealWorkflow
      config={{
        workflowId: workflow.manifest.id,
        title: workflow.manifest.title,
        primaryDocumentLabel: "Government decision notice",
        sourcePurpose: "government_decision_notice",
        defaultRequestedOutcome:
          "Request reconsideration of the government decision based on the notice, confirmed facts, and supporting records.",
      }}
    />
  );
}

export const Route = createFileRoute("/appeal-mail/workflows/appeal-government-decision/start/")({
  component: GovernmentDecisionStart,
});

export default GovernmentDecisionStart;
