import type { AuthoredWorkflowSeoEntry } from ".";

const REVIEWED = "2026-10-11";

/**
 * Authority content for the CP2000 proposed-underreporter response workflow.
 *
 * Rewritten 2026-10-11 to match the public landing page
 * (notice-respond/workflows/cp2000-response/landing-content.ts). Every cited
 * fact was re-fetched live from IRS.gov / taxpayeradvocate.irs.gov that day;
 * see docs/workflows/cp2000/seo-brief.md for the verified-facts table and the
 * "do not claim" list. Related-workflow links use ids in WORKFLOW_INVENTORY.
 *
 * Scope follows notice-respond/shared/NoticeResponseWorkflow.tsx running the
 * cp2000-response profile: it reads the uploaded notice, itemizes proposed
 * discrepancies, and prepares a reviewed response packet. It does not decide
 * who is correct, calculate tax, or file anything with the IRS.
 */
const entry: AuthoredWorkflowSeoEntry = {
  id: "notice-respond/cp2000-response",
  content: {
    primaryKeyword: "CP2000 response",
    primaryIntent: "Someone who received an IRS CP2000 notice wants to understand which specific income items the IRS says do not match, and how to agree, dispute, or partially dispute each one before the response date.",
    secondaryKeywords: ["how to respond to CP2000", "CP2000 response letter", "CP2000 deadline", "CP2000 extension", "where to mail CP2000 response", "CP2000 agree or disagree"],
    seoTitle: "CP2000 Response: How to Reply & Mail It (Free Guide)",
    h1: "How to Respond to an IRS CP2000 Notice",
    metaDescription: "Got an IRS CP2000 notice? See how to respond, agree or disagree, meet your deadline, and mail your reply with proof of delivery. Not tax advice.",
    overview: "A CP2000 notice tells you that income or payment information the IRS received from employers, banks, or brokers does not match what you reported on your tax return, and it proposes a specific adjustment to your tax, penalties, and interest as a result. It is not a bill; it is a proposed change you can agree with, partially agree with, or dispute using your own records, within the window stated on the notice. This workflow reads the uploaded CP2000, itemizes each proposed change, and prepares a signed response addressing every item instead of a single generic statement of agreement or disagreement.",
    documentIdentification: [
      "The notice heading reads 'CP2000' and may include a series variant letter such as CP2000A on the first page.",
      "A 'Proposed Amount Due' or 'Summary of Proposed Changes' section lists each mismatched item side by side with what you reported and what the IRS received.",
      "A response form is generally enclosed for you to check agree, partially agree, or disagree with each item.",
      "The notice states a specific response date and tells you how to reply; the IRS says to respond within 30 days of the notice date (60 days if you live outside the United States).",
    ],
    issuerContext: "The IRS Automated Underreporter program generates a CP2000 by comparing third-party information returns, such as W-2s, 1099s, and K-1s, against the return you filed, and flags every line item where the two sources disagree.",
    whenToUse: [
      "You received a CP2000 proposing changes based on income or payment information you did or did not report.",
      "You want to respond to specific line items rather than accept every proposed change automatically.",
      "You have documentation, such as a corrected W-2 or 1099, that supports a different result than the notice proposes.",
    ],
    whenNotToUse: [
      "Your notice is a CP14 balance-due notice rather than a CP2000 proposed-adjustment notice; use the CP14 response workflow instead.",
      "You need to file a full amended return for reasons unrelated to the specific items the CP2000 raises.",
      "You are already working with a tax professional who is preparing your response directly with the IRS.",
    ],
    inspectOnDocument: [
      "Each individual proposed line item and the specific income or payment source it is based on.",
      "Whether the notice is a CP2000, CP2000A, or another letter in the same series, since instructions can differ slightly.",
      "The exact response date printed on the notice, separate from the notice date at the top.",
      "Whether a signed response form is enclosed, and what boxes it asks you to check for each item.",
      "The total proposed additional tax, penalty, and interest, broken out separately.",
    ],
    timingGuidance: [
      "IRS Tax Topic 652 says to respond within 30 days of the notice date, or 60 days if you live outside the United States. Your notice's own date and instructions control, and this workflow preserves the printed date instead of calculating a substitute.",
      "If the IRS cannot accept your explanation or does not hear from you by the due date, it sends a CP3219-A statutory notice of deficiency. The Tax Court deadline on that notice (90 days, or 150 if addressed abroad) is separate, and the IRS cannot extend it.",
    ],
    informationChecklist: [
      "Taxpayer name, address, and the tax year the CP2000 references.",
      "Every individual line item the notice proposes to change.",
      "Whether you agree, partially agree, or disagree with each specific item.",
      "Any income or payment document that differs from what the IRS lists.",
      "Whether an amended return already addresses any part of the proposed change.",
      "Prior IRS correspondence about the same tax year, if any.",
    ],
    evidenceChecklist: [
      "Corrected or original W-2s, 1099s, or K-1s for any item you dispute.",
      "Broker or bank statements that support a different amount than the notice proposes.",
      "Your originally filed tax return for the year in question.",
      "An IRS account transcript showing what was actually assessed, if available.",
      "Any prior correspondence with the payer who issued the disputed information return.",
    ],
    processSteps: [
      { title: "Complete intake and notice details", guidance: "Enter the tax year, notice number, response deadline, and the figures your notice shows so the discrepancy engine has real facts to analyze." },
      { title: "Upload documents", guidance: "Provide the CP2000 notice and any supporting income documents so the workflow can quarantine and scan them before they factor into your response." },
      { title: "Review the discrepancy analysis", guidance: "Confirm or dispute each specific item the engine identifies, such as an amount mismatch, choosing your position on every item individually." },
      { title: "Choose your response position", guidance: "Select agree, disagree, or partially agree, and add any additional facts the strategy engine should reflect in the letter." },
      { title: "Review the generated draft", guidance: "Read the itemized draft addressing every discrepancy and edit it in your own words before it moves to validation." },
      { title: "Clear the validation findings", guidance: "Resolve every blocking finding the two-pass validator raises before the packet can be approved for mailing." },
    ],
    issuesChecked: [
      "Whether every proposed line item has an explicit agree, disagree, or partial response.",
      "Whether the response date printed on the notice has already passed.",
      "Whether required evidence for a disputed item is still missing.",
      "Whether the draft actually addresses the specific dollar figures the notice cites.",
    ],
    commonMistakes: [
      "Responding to only the largest proposed item and ignoring smaller ones on the same notice.",
      "Assuming the proposed amount is a final bill rather than a proposal you can dispute.",
      "Sending a general disagreement letter without addressing each line item individually.",
      "Missing the response date while waiting for a corrected form from an employer or bank.",
      "Filing an amended return for the notice year as the response; the IRS says not to, and to use Form 1040-X marked \"CP2000\" only if the notice is correct and you have other items to report.",
      "Not keeping a copy of exactly which items were agreed to and which were disputed.",
    ],
    scenarios: [
      { title: "You agree with everything", situation: "Every proposed item in the CP2000 matches income you simply forgot to report on your original return.", responsePath: "This workflow helps you prepare a response agreeing to the proposed changes and explains what happens next regarding any amended return." },
      { title: "One item is wrong", situation: "Most proposed items are correct, but one entry lists income that was already reported under a different category.", responsePath: "This workflow helps you prepare a partial-agreement response that accepts the correct items while disputing the specific incorrect one with documentation." },
      { title: "The whole notice looks wrong", situation: "None of the proposed items match your records, and you believe the information return itself may be incorrect.", responsePath: "This workflow helps you prepare a full disagreement response referencing your own return and any statement from the payer who issued the disputed document." },
    ],
    responsePaths: [
      "Agree with all proposed changes and sign the enclosed response form.",
      "Disagree with all proposed changes and provide documentation supporting your original return.",
      "Partially agree, accepting some items while disputing others individually.",
      "Call the number printed on your notice and ask for more time if you cannot meet the deadline.",
    ],
    packetContents: [
      "A cover letter addressing each proposed line item individually.",
      "The signed response form, if the notice included one.",
      "Copies of the specific documents supporting any disputed item.",
      "A cover letter listing what is enclosed, mailed with tracking and proof of mailing if you choose certified mail.",
    ],
    submissionGuidance: [
      "Send your response to the address in the top left corner of your CP2000 notice, to the fax number for that location, or through the IRS document upload tool; do not use a generic IRS address.",
      "Send photocopies, not originals, and put your name, Social Security number, and tax year on every faxed page.",
    ],
    practicalChecklist: [
      "List every proposed item before deciding your response.",
      "Decide agree, disagree, or partial for each item separately.",
      "Gather the specific document that supports any disputed item.",
      "Read the itemized draft fully before approving it.",
      "Confirm the recipient address matches the notice before mailing.",
    ],
    templatesAndTools: [
      "IRS document upload tool, using the access code printed on your notice.",
      "Form 2848 to authorize a representative, and Form 14039 if identity theft is involved.",
    ],
    faqs: [
      { question: "What is a CP2000 notice?", answer: "A CP2000 is a notice proposing changes to your return because income or payment information reported by third parties does not match what you reported. It may raise, lower, or not change your tax, and the IRS says it is not a bill." },
      { question: "How long do I have to respond to a CP2000?", answer: "The IRS says to respond within 30 days of the notice date, or 60 days if you live outside the United States. The date and instructions printed on your notice control." },
      { question: "Can I get more time to respond to a CP2000?", answer: "If you cannot meet the deadline, call the phone number printed on your notice and ask for more time. The IRS pages reviewed publish no standard extension length for a CP2000, so rely on what your notice says." },
      { question: "How do I respond to a CP2000?", answer: "Complete and sign the response form if one is enclosed, say whether you agree or disagree, and attach supporting documents. Send it by mail, by fax, or through the IRS document upload tool, using the details on your notice." },
      { question: "Should I file an amended return in response to a CP2000?", answer: "The IRS says not to file an amended return for the notice year as your response. If the notice is correct and you have other items to report, file Form 1040-X, write CP2000 at the top, and send it with your response form." },
      { question: "What if I disagree with some but not all of the proposed changes?", answer: "You can respond item by item, agreeing with some and disputing others with a signed statement and photocopies of supporting records. This workflow prepares a response that addresses each item separately." },
      { question: "What happens if I do not respond to a CP2000?", answer: "The IRS may send a statutory notice of deficiency, CP3219-A, and then a bill. That notice starts a separate Tax Court deadline of 90 days, or 150 days if addressed outside the United States." },
      { question: "Is Form 5564 the CP2000 response form?", answer: "No. Form 5564 is the form you sign to agree to a CP3219-A notice of deficiency. A CP2000 uses the response form that came with your notice." },
    ],
    glossary: [
      { term: "Automated Underreporter", definition: "The IRS program that compares third-party information returns against filed tax returns and generates CP2000 notices when they disagree." },
      { term: "Statutory Notice of Deficiency (CP3219-A)", definition: "A formal notice the IRS issues if it cannot accept your CP2000 explanation or hears nothing by the due date, explaining your right to petition U.S. Tax Court within 90 days (150 if addressed abroad)." },
    ],
    sources: [
      { title: "Understanding Your CP2000 Series Notice", publisher: "Internal Revenue Service", url: "https://www.irs.gov/individuals/understanding-your-cp2000-series-notice", reviewedAt: REVIEWED, kind: "official" },
      { title: "Topic No. 652, Notice of Underreported Income (CP2000)", publisher: "Internal Revenue Service", url: "https://www.irs.gov/taxtopics/tc652", reviewedAt: REVIEWED, kind: "official" },
      { title: "IRS Letter CP2000: Proposed Changes to Your Tax Return (video text script)", publisher: "Internal Revenue Service", url: "https://www.irs.gov/newsroom/irs-letter-cp2000-proposed-changes-to-your-tax-return-youtube-video-text-script", reviewedAt: REVIEWED, kind: "official" },
      { title: "Understanding Your CP3219A Notice", publisher: "Taxpayer Advocate Service", url: "https://www.taxpayeradvocate.irs.gov/notices/cp-3219a/", reviewedAt: REVIEWED, kind: "official" },
      { title: "Accuracy-Related Penalty", publisher: "Internal Revenue Service", url: "https://www.irs.gov/payments/accuracy-related-penalty", reviewedAt: REVIEWED, kind: "official" },
    ],
    relatedWorkflowIds: [
      "notice-respond/irs-notice-response",
      "notice-respond/irs-underreporter-notice-response",
      "notice-respond/appeal-after-notice",
      "notice-respond/deadline-extension-request",
    ],
    reviewedAt: REVIEWED,
    disclaimer: "MailMyPDF is a document preparation and mailing service, not a law firm, CPA firm, enrolled agent, or tax preparer, and does not provide tax or legal advice. For complex underreporting, amended-return, or deficiency questions, consider consulting a tax professional.",
  },
};

export default entry;
