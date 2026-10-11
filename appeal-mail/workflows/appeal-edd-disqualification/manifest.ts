import { createInsuranceAppealManifest } from "@mailmypdf/workflows";

export const eddDisqualificationManifest = createInsuranceAppealManifest({
  workflowId: "appeal-edd-disqualification",
  title: "Appeal EDD Disqualification",
  primaryDocumentId: "edd-disqualification-notice",
  primaryDocumentLabel: "EDD disqualification notice",
  extractionSchema: "claim-denial-letter-v1",
  supportingEvidenceLabel: "Benefits and employment evidence",
  adapters: ["government", "benefits"],
});

export default eddDisqualificationManifest;
