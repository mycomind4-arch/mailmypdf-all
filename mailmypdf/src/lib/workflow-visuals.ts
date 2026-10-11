/** Consistent visual language for authenticated workflow discovery. */
export const WORKFLOW_VISUALS: Record<string, string> = {
  "appeal-mail": "/homepage/justice-gavel-card.webp",
  "benefits-appeal": "/homepage/denial-package-card.webp",
  "claim-proof": "/homepage/tracking-proof.png",
  "code-enforcement": "/homepage/public-records-mail-card.webp",
  "dispute-mail": "/homepage/hero-mail-packet-card.webp",
  "immigration-mail": "/homepage/immigration-mail-card.webp",
  "insurance-claims": "/homepage/denial-package-card.webp",
  "legal-defense": "/homepage/legal-case-builder-card.webp",
  "notice-respond": "/homepage/government-notice.png",
  "permit-reply": "/homepage/public-records-mail-card.webp",
  "private-office": "/homepage/private-office-card.webp",
  "records-request": "/homepage/records-folders-card.webp",
  "secured-transactions": "/homepage/packet-builder.png",
  "small-business": "/homepage/business-mail-card.webp",
  "tenant-reply": "/homepage/family-record.png",
}

export const DEFAULT_WORKFLOW_VISUAL = "/images/workspace/mail-desk-still-life.png"

export function workflowVisual(sectionId: string) {
  return WORKFLOW_VISUALS[sectionId] ?? DEFAULT_WORKFLOW_VISUAL
}
