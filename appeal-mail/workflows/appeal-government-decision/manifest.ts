import { createInsuranceAppealManifest } from "@mailmypdf/workflows";

export const governmentDecisionManifest = createInsuranceAppealManifest({
  workflowId: "appeal-government-decision",
  title: "Appeal Government Decision",
  primaryDocumentId: "government-decision",
  primaryDocumentLabel: "government decision notice",
  extractionSchema: "claim-denial-letter-v1",
  supportingEvidenceLabel: "Government decision evidence",
  adapters: ["government"],
});

export default governmentDecisionManifest;
