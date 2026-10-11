import { createFileRoute } from "@tanstack/react-router";
import InsuranceAppealWorkflow from "../../../shared/InsuranceAppealWorkflow";
import workflow from "../manifest";

export function FinancialAidDecisionStart() {
  return (
    <InsuranceAppealWorkflow
      config={{
        workflowId: workflow.manifest.id,
        title: workflow.manifest.title,
        primaryDocumentLabel: "Financial aid decision notice",
        sourcePurpose: "financial_aid_decision",
        defaultRequestedOutcome:
          "Request reconsideration of the financial aid decision based on the notice, confirmed student facts, and supporting records.",
      }}
    />
  );
}

export const Route = createFileRoute("/appeal-mail/workflows/appeal-financial-aid-decision/start/")({
  component: FinancialAidDecisionStart,
});

export default FinancialAidDecisionStart;
