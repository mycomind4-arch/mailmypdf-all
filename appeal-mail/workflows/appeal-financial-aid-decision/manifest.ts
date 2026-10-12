import { createInsuranceAppealManifest } from "@mailmypdf/workflows";

export const financialAidDecisionManifest = createInsuranceAppealManifest({
  workflowId: "appeal-financial-aid-decision",
  title: "Appeal Financial Aid Decision",
  primaryDocumentId: "financial-aid-decision",
  primaryDocumentLabel: "financial aid decision notice",
  extractionSchema: "claim-denial-letter-v1",
  supportingEvidenceLabel: "Financial aid and enrollment evidence",
  adapters: ["government", "benefits"],
});

export default financialAidDecisionManifest;
