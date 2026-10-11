import type { AuthoredWorkflowSeoEntry } from ".";

const REVIEWED = "2026-10-04";

const entry: AuthoredWorkflowSeoEntry = {
  id: "immigration-mail/eb-1-rfe-response",
  content: {
    primaryKeyword: "EB-1 RFE response",
    primaryIntent: "An EB-1 petitioner or beneficiary needs to understand a Request for Evidence, map the extraordinary-ability evidence to the specific criteria USCIS identified, and prepare a reviewable response without confusing evidence organization with a legal eligibility determination.",
    secondaryKeywords: ["how to respond to EB-1 RFE", "EB-1A RFE response checklist", "EB-1 extraordinary ability RFE", "EB-1 RFE response cover letter", "EB-1 final merits RFE", "EB-1 evidence response packet"],
    seoTitle: "EB-1 RFE Response: Evidence, Criteria & Packet",
    h1: "Prepare an EB-1 RFE Response Around the Criteria USCIS Identified",
    metaDescription: "Upload your EB-1 RFE, map each requested issue to evidence, organize criteria and final-merits material, prepare a cover letter, and review the packet.",
    overview: "An EB-1 RFE response requires more than a larger stack of supporting documents. The response must address the exact concerns in the notice, distinguish the regulatory criteria from the totality or final-merits discussion, and show how each exhibit relates to the petitioner's confirmed record. This workflow creates an issue-to-evidence map around the actual EB-1 RFE, keeps source facts separate from interpretation, and assembles a reviewable response packet without claiming that any criterion is satisfied or that USCIS will approve the petition.",
    documentIdentification: [
      "The notice identifies an EB-1 petition or extraordinary-ability case and includes a receipt number or petitioner and beneficiary identifiers.",
      "The RFE names specific evidentiary criteria, final-merits concerns, field-of-endeavor questions, or other petition issues.",
      "The notice may ask for evidence concerning awards, memberships, published material, judging, original contributions, scholarly authorship, exhibitions, leading or critical roles, or high remuneration.",
      "The response date, method, destination, and any required cover sheet appear in the actual notice.",
    ],
    issuerContext: "USCIS evaluates an EB-1 extraordinary-ability petition using the petition record and the evidence submitted in response to the notice. Current USCIS guidance explains that a petitioner generally must satisfy at least three regulatory criteria and that USCIS then considers the record in its totality for the final merits determination. The RFE controls which gaps or concerns the response must address.",
    whenToUse: [
      "You have the actual EB-1 RFE and need to organize a criterion-by-criterion response.",
      "You need to distinguish evidence that addresses a named regulatory criterion from evidence that supports acclaim, field impact, or final merits.",
      "You want a cover letter, exhibit index, and exact packet review that makes the response easier for a reviewer to follow.",
    ],
    whenNotToUse: [
      "You do not have the EB-1 RFE or cannot confirm which petition and beneficiary it concerns.",
      "You need legal strategy about whether a criterion qualifies, how to frame a final-merits argument, or how to address a complicated immigration history.",
      "The notice is for EB-2 NIW, EB-1B outstanding professor or researcher, O-1, a denial, or a different employment-based classification.",
    ],
    inspectOnDocument: [
      "The classification, receipt number, petitioner, beneficiary, field of endeavor, and petition dates stated in the notice.",
      "Each criterion USCIS says is not established, including any definition or evidence concern quoted in the RFE.",
      "Any final-merits, sustained-acclaim, top-of-field, or totality-of-the-evidence concern distinct from a single criterion.",
      "The response deadline, submission destination, cover sheet, page or file instructions, and any originals or translations requested.",
      "Whether USCIS asks for evidence that existed at filing, clarification of existing evidence, or both.",
    ],
    timingGuidance: [
      "Use the response date printed on the EB-1 RFE rather than assuming a standard response period.",
      "Reserve time to obtain independent records, publication or judging documentation, expert letters, translations, signatures, and a final cross-reference review.",
      "Keep the notice's submission destination visible; an original filing address is not automatically the response address.",
      "If the date raises a weekend or federal-holiday issue, verify current USCIS filing-period guidance before relying on a next-business-day rule.",
    ],
    informationChecklist: [
      "Petitioner name, beneficiary name, receipt number, classification, and field of endeavor as confirmed by the notice and petition record.",
      "The exact EB-1 RFE date and response deadline.",
      "Each criterion or final-merits issue the notice identifies and the petitioner's response position for it.",
      "A confirmed description of the beneficiary's work, achievements, field, roles, publications, judging, awards, or contributions as relevant to the notice.",
      "The response method and destination copied from the notice, including any required cover sheet or barcode.",
    ],
    evidenceChecklist: [
      "A complete copy of the EB-1 RFE and any required response cover page.",
      "Evidence mapped to each named criterion, with dates, source, role, and relationship to the beneficiary's work identified.",
      "Published material, citation or impact records, judging invitations or proof, awards, membership rules, original-contribution evidence, or leading-role records when the notice requests them.",
      "Independent expert or industry evidence that is actually available and clearly distinguished from the petitioner's own assertions.",
      "A separate final-merits section that synthesizes the record without treating a checklist of criteria as an automatic approval.",
      "Complete translations and certifications for foreign-language evidence when required.",
    ],
    processSteps: [
      { title: "Upload the EB-1 RFE", guidance: "Start from the complete notice so the workflow can identify the criteria, final-merits concerns, response date, and submission instructions." },
      { title: "Confirm petition facts", guidance: "Review identifiers, field, achievements, and dates while keeping notice-derived facts separate from the user's confirmed record." },
      { title: "Map criteria and final merits", guidance: "Create an issue-to-exhibit map that distinguishes evidence for a named criterion from broader evidence of acclaim and significance." },
      { title: "Prepare the response letter", guidance: "Generate a structured cover letter and index that follows the RFE order and references only the documents actually included." },
      { title: "Review the exact packet", guidance: "Check every criterion cross-reference, exhibit label, date, translation, response instruction, destination, and page count before approval." },
      { title: "Submit and preserve proof", guidance: "Use the response method in the notice and retain the final packet and delivery or upload record without treating submission as an outcome guarantee." },
    ],
    issuesChecked: [
      "Every EB-1 RFE request has a mapped exhibit, explanation, or clearly identified unresolved gap.",
      "Criterion evidence is not presented as final-merits proof without explaining the distinction.",
      "Dates, names, field descriptions, award or publication details, and beneficiary roles are internally consistent.",
      "Evidence is identified by source and does not claim independent recognition when it is only a petitioner statement.",
      "The response does not promise that satisfying three criteria alone guarantees approval.",
    ],
    commonMistakes: [
      "Treating an EB-1 response as a generic biography instead of answering the notice's criteria and final-merits questions.",
      "Submitting a large evidence bundle without an index that explains which request each exhibit addresses.",
      "Conflating EB-1 extraordinary ability with EB-2 exceptional ability or another classification.",
      "Using self-authored or petitioner-created documents as if they were independent recognition evidence.",
      "Ignoring the difference between meeting a regulatory criterion and demonstrating acclaim in the totality of the record.",
      "Sending to the wrong address or omitting the response cover sheet and RFE copy when required.",
    ],
    scenarios: [
      { title: "Criterion-specific gap", situation: "USCIS identifies a problem with one criterion such as judging, published material, awards, or original contributions.", responsePath: "Build a focused exhibit map that answers the stated concern and describes the source, date, role, and relevance of each record." },
      { title: "Final-merits concern", situation: "The notice says the record does not establish sustained acclaim or that the beneficiary is among the small percentage at the top of the field.", responsePath: "Separate the final-merits synthesis from the criterion evidence and seek qualified professional review for the argument and legal framing." },
      { title: "Several criteria need reconciliation", situation: "The RFE questions multiple criteria and the consistency of the field, achievements, or evidence.", responsePath: "Use one response matrix, stable exhibit labels, and a consistent field-and-achievement vocabulary across the full packet." },
    ],
    responsePaths: [
      "Answer every criterion-specific request in the order USCIS lists it.",
      "Provide independent and primary evidence where it actually exists, with a precise explanation of what each exhibit shows.",
      "Address final merits separately from the initial criterion threshold when the notice distinguishes them.",
      "Use the exact response method and destination printed in the EB-1 RFE.",
    ],
    packetContents: [
      "Required USCIS response cover sheet or barcode, if provided.",
      "A complete copy of the EB-1 RFE when instructed.",
      "A signed response cover letter and criterion-by-criterion exhibit index.",
      "Evidence organized by request, with translations and source explanations where needed.",
      "A separate final-merits synthesis that is clearly identified for professional review.",
      "A retained copy of the approved packet and submission record.",
    ],
    submissionGuidance: [
      "Follow the RFE's response destination and method; do not substitute a general USCIS filing address.",
      "Before approval, verify the packet's criterion labels, exhibit sequence, signatures, address, delivery service, and response date.",
      "For online submission, preserve the exact file and account confirmation; for mail, preserve the final packet and tracking record.",
      "Submission proof documents delivery activity and does not establish extraordinary ability, final merits, or approval.",
    ],
    practicalChecklist: [
      "Upload the complete EB-1 RFE.",
      "Confirm the classification, petitioner, beneficiary, and field.",
      "Map each criterion and final-merits concern to evidence.",
      "Separate independent evidence from petitioner assertions.",
      "Review every cross-reference and the exact response destination.",
      "Preserve the final packet and submission proof.",
    ],
    templatesAndTools: [
      "USCIS Policy Manual Volume 6, Part F, Chapter 2 for current extraordinary-ability guidance.",
      "A criterion-to-exhibit response matrix with page-level references.",
      "A separate final-merits review checklist for qualified professional review.",
    ],
    faqs: [
      { question: "What is an EB-1 RFE?", answer: "It is a USCIS Request for Evidence concerning an EB-1 petition. The notice may ask for evidence under specific extraordinary-ability criteria, a final-merits determination, or another petition issue." },
      { question: "How should I organize an EB-1 RFE response?", answer: "Follow the notice order, map each request to clearly labeled exhibits, distinguish criterion evidence from final-merits evidence, and keep the exact response destination and deadline visible throughout review." },
      { question: "Does meeting three EB-1 criteria guarantee approval?", answer: "No. USCIS guidance describes an initial criteria review and a totality or final-merits evaluation. This workflow organizes evidence but does not determine eligibility or predict the outcome." },
      { question: "Can this workflow write my final-merits argument?", answer: "It can help organize confirmed facts and draft a reviewable document, but final-merits framing is legally and factually sensitive and should receive qualified professional review." },
      { question: "Where do I send an EB-1 RFE response?", answer: "Use the response method and destination printed in the actual RFE. Do not assume the original petition address is the correct response address." },
    ],
    glossary: [
      { term: "Extraordinary ability", definition: "The EB-1 classification concept requiring evidence of sustained national or international acclaim and recognition of achievements in the field." },
      { term: "Regulatory criterion", definition: "A defined evidentiary category used in the initial review of an extraordinary-ability petition." },
      { term: "Final merits", definition: "The totality-of-the-record evaluation of whether the evidence demonstrates the required level of acclaim and recognition after the initial criteria review." },
    ],
    sources: [
      { title: "Extraordinary Ability Criteria Clarification", publisher: "U.S. Citizenship and Immigration Services", url: "https://www.uscis.gov/sites/default/files/document/policy-manual-updates/20241002-ExtraordinaryAbility.pdf", reviewedAt: REVIEWED, kind: "official" },
      { title: "Extraordinary Ability, Volume 6, Part F, Chapter 2", publisher: "U.S. Citizenship and Immigration Services", url: "https://www.uscis.gov/policy-manual/volume-6-part-f-chapter-2", reviewedAt: REVIEWED, kind: "official" },
      { title: "Requests for Evidence and Notices of Intent to Deny", publisher: "U.S. Citizenship and Immigration Services", url: "https://www.uscis.gov/sites/default/files/document/policy-manual-updates/20210609-RFEs%26NOIDs.pdf", reviewedAt: REVIEWED, kind: "official" },
    ],
    relatedWorkflowIds: [
      "immigration-mail/uscis-rfe-response",
      "immigration-mail/h-1b-rfe-response",
      "immigration-mail/niw-rfe-response",
      "immigration-mail/immigration-filing-cover-letter",
    ],
    reviewedAt: REVIEWED,
    disclaimer: "This workflow organizes an EB-1 RFE response for review. It is not legal advice, does not determine whether a criterion or final-merits standard is satisfied, does not replace an immigration attorney or accredited representative, and cannot guarantee USCIS acceptance or approval. Follow the current instructions in the actual notice.",
  },
};

export default entry;
