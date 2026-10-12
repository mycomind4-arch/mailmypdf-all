import type { WorkflowLandingConfig } from "@mailmypdf/design-system"
import { cp2000Faqs, cp2000LongForm, cp2000Sources } from "./landing-content"

export const workflowConfig = {
  id: "cp2000-response",
  sectionId: "notice-respond",
  sectionName: "Notice Respond",
  sectionPath: "/notice-respond",
  path: "/notice-respond/workflows/cp2000-response",
  startPath: "/notice-respond/workflows/cp2000-response/start",
  title: "IRS CP2000 Response",
  seoTitle: "CP2000 Response: How to Reply & Mail It (Free Guide)",
  seoDescription: "Got an IRS CP2000 notice? See how to respond, agree or disagree, meet your deadline, and mail your reply with proof of delivery. Not tax advice.",
  eyebrow: "IRS CP2000 response workflow",
  heroTitle: "How to Respond to an IRS CP2000 Notice",
  heroDescription: "Start with the actual CP2000 notice, review each income or payment item the IRS says does not match your return, choose whether you agree, disagree, or partially agree, organize supporting records, and review the exact response packet before anything is mailed.",
  heroImage: "/workflow-images/cp2000-response.png",
  heroImageAlt: "IRS CP2000 response workflow",
  heroTone: "dark",
  indexable: true,
  contentStatus: "reviewed",
  whatYouDo: [
    "Start from the actual CP2000 notice and identify the tax year, printed response date, proposed changes, and each income or payment item the IRS says does not match your return.",
    "Review each proposed item separately instead of treating the notice as one all-or-nothing disagreement.",
    "Record whether you agree, disagree, or partially agree with the proposed changes and connect supporting records to the items they address.",
    "Prepare a factual, itemized response and review the exact packet before any mailing step.",
  ],
  whatYouNeed: [
    "The complete CP2000 notice, including the pages listing the proposed changes, response date, and mailing instructions",
    "Your filed tax return for the year identified on the notice",
    "Relevant W-2s, 1099s, K-1s, broker statements, bank statements, corrected forms, or other records tied to disputed items",
    "Any prior IRS correspondence or payer correspondence about the same income item or tax year",
  ],
  outputs: [
    "A structured response addressing the proposed discrepancies item by item",
    "A reviewed response packet containing the supporting records you choose to include",
    "A confirmed mailing destination taken from your notice rather than a generic IRS address",
    "Tracking and proof retained with the matter after the approved packet is mailed",
  ],
  workspaceHighlights: [
    [
      "Item-by-item discrepancy review",
      "Break the CP2000 into the specific income or payment items the IRS says do not match so each one can be reviewed on its own facts.",
    ],
    [
      "Evidence-connected response",
      "Attach the W-2, 1099, K-1, broker statement, bank record, corrected form, or other document that supports a disputed item.",
    ],
    [
      "Reviewed mailing packet",
      "Generate the response, review the exact draft and attachments, confirm the notice-specific mailing address, then retain tracking and proof.",
    ],
  ],
  workflowSteps: [
    [
      "Upload the CP2000",
      "Add the complete notice you actually received so the workflow can work from the tax year, proposed items, response date, and instructions printed on it.",
    ],
    [
      "Review the discrepancies",
      "Confirm each proposed mismatch and the income or payment source the notice associates with it.",
    ],
    [
      "Choose your position",
      "Record whether you agree, disagree, or partially agree and identify which specific items need supporting evidence.",
    ],
    [
      "Add supporting records",
      "Connect relevant tax forms, broker or bank records, corrected information returns, and prior correspondence to the items they support.",
    ],
    [
      "Build and review the response",
      "Prepare an itemized response, read the draft, review the attached evidence, and correct anything that does not match your records.",
    ],
    [
      "Approve and mail",
      "Confirm the response address from your notice, approve the exact packet, complete the mailing step, and retain tracking and proof.",
    ],
  ],
  readyItems: [
    [
      "Your CP2000 notice",
      "Use the complete notice, especially the pages showing the proposed changes, response date, and IRS mailing instructions.",
    ],
    [
      "Your filed return",
      "Have the tax return for the year referenced by the notice so you can compare what you filed with what the IRS says it received.",
    ],
    [
      "Income and payment records",
      "Gather the W-2s, 1099s, K-1s, broker statements, bank records, corrected forms, or other records relevant to the disputed items.",
    ],
    [
      "Prior correspondence",
      "Include any relevant IRS, employer, bank, broker, or payer correspondence about the same item or tax year.",
    ],
  ],
  faqs: cp2000Faqs,
  relatedWorkflows: [
    {
      title: "IRS CP14 Response",
      path: "/notice-respond/workflows/cp14-response",
      description: "Use this when the IRS notice is a CP14 balance-due notice rather than a CP2000 proposed-adjustment notice.",
    },
    {
      title: "IRS CP504 Response",
      path: "/notice-respond/workflows/cp504-response",
      description: "Use this when the notice is a CP504 collection notice and you need a workflow built around the facts and instructions printed on that notice.",
    },
    {
      title: "IRS Balance Due Notice Response",
      path: "/notice-respond/workflows/irs-balance-due-notice-response",
      description: "Use this for an IRS balance-due notice that does not match the CP2000 proposed-adjustment workflow.",
    },
  ],
  primaryCtaLabel: "Start your response",
  secondaryCtaLabel: "Read the guide",
  overview: "The IRS says a CP2000 is a proposed-adjustment notice issued when income or payment information reported by third parties does not match the tax return on file. It is not itself a bill. The notice explains the proposed changes and tells you how and when to respond. This workflow turns the notice into an item-by-item review so your response can match the records you actually have.",
  responseOptions: [
    ["Agree", "Confirm the proposed items you agree with and prepare the response materials the notice asks for."],
    ["Partially agree", "Accept the items that match your records while identifying and documenting the specific items you dispute."],
    ["Disagree", "Identify each proposed item you believe is inaccurate and connect the records that support your position."],
  ],
  commonMistakes: [
    "Treating the proposed amount as a final bill instead of reviewing the individual proposed changes first.",
    "Sending a broad disagreement without identifying each disputed item and why it is wrong.",
    "Waiting for a corrected form without also tracking the response date printed on the notice.",
    "Using a generic IRS mailing address instead of the reply address or submission instructions on the actual CP2000.",
    "Sending original supporting records instead of retaining originals and reviewing exactly what is included in the response packet.",
  ],
  sources: cp2000Sources,
  disclaimer: "MailMyPDF is a document preparation and mailing service, not a law firm, CPA firm, enrolled agent, or tax preparer. It helps organize your CP2000, disputed items, supporting records, correspondence, and mailing proof. It does not provide tax or legal advice or determine whether an IRS adjustment is correct. Follow the response date and instructions on your own notice.",
  longForm: cp2000LongForm,
} as const satisfies WorkflowLandingConfig

export default workflowConfig
