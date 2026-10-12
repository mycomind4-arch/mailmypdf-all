import type { AuthoredWorkflowSeoEntry } from ".";

const REVIEWED = "2026-10-03";

const entry: AuthoredWorkflowSeoEntry = {
  id: "immigration-mail/uscis-rfe-response",
  content: {
    primaryKeyword: "USCIS RFE response",
    primaryIntent: "A USCIS applicant, beneficiary, petitioner, or representative needs to understand a Request for Evidence, organize a complete response, and review the exact evidence packet before submitting it.",
    secondaryKeywords: ["how to respond to USCIS RFE", "RFE response cover letter", "USCIS request for evidence response", "RFE response packet", "RFE evidence checklist", "RFE response deadline"],
    seoTitle: "USCIS RFE Response: Checklist, Packet & Review",
    h1: "Prepare a USCIS RFE Response That an Officer Can Follow",
    metaDescription: "Upload your USCIS RFE, map every requested item, organize exhibits, prepare a cover letter, and review the complete response packet before submission.",
    overview: "A Request for Evidence is specific to the pending benefit request and the record before USCIS. A useful response does more than collect documents: it identifies every request in the notice, answers those requests in order, labels the supporting exhibits, preserves the notice and any required cover sheet, and uses the submission instructions printed on the RFE. This workflow turns the actual notice and the records you provide into a reviewable response packet without inventing facts, eligibility, deadlines, or a filing address.",
    documentIdentification: [
      "The first page identifies the document as a Request for Evidence or an equivalent request for additional evidence.",
      "The notice names the pending form, petition, application, or benefit request and usually provides a receipt or case number.",
      "The notice lists one or more evidence requests, explanations, or deficiencies that the response must address.",
      "The notice prints the response deadline and instructions for submitting the response or uploading it to a USCIS account.",
    ],
    issuerContext: "U.S. Citizenship and Immigration Services issues an RFE when the record needs additional evidence or information before the agency can continue adjudication of a pending immigration benefit request. The notice is case-specific: it controls the requests, deadline, response method, destination, identifiers, and any cover-sheet instructions. USCIS policy materials explain that the notice should give the requestor enough information to respond, but the agency's current instructions and the actual RFE—not a generic checklist—control the response.",
    whenToUse: [
      "You have the actual USCIS RFE and want to build a complete, itemized response around it.",
      "You need a cover letter and exhibit index that make it easy to match each requested item to the evidence you are submitting.",
      "You want a final packet review that separates the RFE, cover sheet, response letter, and exhibits before submission or mailing.",
    ],
    whenNotToUse: [
      "You do not have the RFE or cannot verify which USCIS case and evidence requests the response concerns.",
      "You need legal advice about eligibility, a difficult evidentiary issue, fraud concerns, or a strategy that depends on immigration law.",
      "Your document is a NOID, NOIR, denial, biometrics appointment notice, or court filing rather than an RFE.",
    ],
    inspectOnDocument: [
      "The exact notice type, form or benefit request, receipt number, and names of the applicant, beneficiary, and petitioner if shown.",
      "Every numbered evidence request, question, deficiency, and document specification in the notice.",
      "The response deadline as printed, including any instruction about when USCIS must receive the response.",
      "The response address, online upload instructions, page or file limits, and any required cover sheet or original notice copy.",
      "Any language explaining that a partial response may be treated as a request for a decision on the record.",
    ],
    timingGuidance: [
      "Use the response date printed on the RFE and preserve the notice's wording; do not substitute a general RFE timeframe.",
      "If the notice distinguishes a mailed response from an online response, keep that distinction visible during packet review.",
      "Build in time for translation, signatures, scanning, address verification, and delivery so the packet can satisfy the notice's actual instructions.",
      "If the printed date falls on a weekend or federal holiday, verify the current USCIS filing-period rule and the notice-specific instructions before relying on an extension.",
    ],
    informationChecklist: [
      "Applicant or beneficiary name, petitioner name if applicable, form or benefit type, and receipt number.",
      "The notice date, printed response deadline, and the exact USCIS submission method stated in the RFE.",
      "A short response position for each requested item: provided, unavailable with explanation, or requires professional review.",
      "Any changes, corrections, or material facts the user confirms and wants the cover letter to address.",
      "The mailing or upload destination exactly as shown in the notice, including any service-center or account-specific routing.",
    ],
    evidenceChecklist: [
      "A complete copy of the RFE and any required response cover sheet or barcode page.",
      "Clear copies of documents matched to each requested item in the same order as the notice.",
      "Complete English translations and translator certifications where the notice or current USCIS instructions require them.",
      "Declarations, explanations, records, or correspondence that the user actually has and explicitly chooses to include.",
      "A final exhibit index that identifies each document without claiming a document proves something it does not establish.",
    ],
    processSteps: [
      { title: "Upload the actual RFE", guidance: "Start with the notice itself so the workflow can identify the case, requests, response date, and submission instructions from the source document." },
      { title: "Map every request", guidance: "Review the extracted checklist and confirm the wording of each evidence item before choosing a response position." },
      { title: "Organize the exhibits", guidance: "Upload supporting documents, label them by RFE item, and keep translations or explanations beside the evidence they support." },
      { title: "Prepare the cover letter", guidance: "Generate a concise response letter and exhibit index that follows the notice order and uses only confirmed facts and included documents." },
      { title: "Review the exact packet", guidance: "Check the notice, cover sheet, response, exhibit order, destination, page count, and deadline before approval." },
      { title: "Submit and preserve proof", guidance: "Use the method and destination stated in the RFE, then retain the approved packet, receipt, tracking, and available delivery proof." },
    ],
    issuesChecked: [
      "Every numbered RFE request has a visible response or an explicitly identified gap.",
      "The response letter uses the case identifiers and form information shown on the notice.",
      "Each exhibit is readable, included intentionally, and cross-referenced to the request it supports.",
      "The packet retains required USCIS cover pages and does not replace a notice-specific destination with a guessed address.",
      "The draft does not turn suggested evidence into evidence already supplied or promise an approval outcome.",
    ],
    commonMistakes: [
      "Sending a generic letter that does not answer the RFE item by item.",
      "Omitting the RFE, required cover sheet, barcode, or other notice-specific page.",
      "Submitting evidence in an order that forces the reviewer to search for the answer to each request.",
      "Using incomplete translations, illegible scans, or documents that were not actually reviewed.",
      "Mailing to a lockbox or other address when the RFE gives a different response destination.",
      "Assuming a mailing receipt, online upload, or tracking event guarantees USCIS acceptance or approval.",
    ],
    scenarios: [
      { title: "One RFE item is straightforward", situation: "The notice requests a specific document that is already available and easy to identify.", responsePath: "Map the document to the exact request, include a clear copy, and keep the response concise rather than adding unrelated records." },
      { title: "Several requests need a coordinated packet", situation: "The RFE asks for multiple categories of evidence, explanations, and translations.", responsePath: "Use an item-by-item index with stable exhibit labels so each requested category can be reviewed independently." },
      { title: "A requested document is unavailable", situation: "The user cannot obtain one item before the response date or believes an alternative record is relevant.", responsePath: "Identify the gap clearly, document the confirmed circumstances, and seek qualified immigration advice when the choice affects eligibility or strategy." },
    ],
    responsePaths: [
      "Provide all requested evidence in the order the RFE lists it.",
      "Provide an explanation and alternative evidence for a request the user cannot satisfy exactly, when appropriate and supported by confirmed facts.",
      "Use the USCIS online account when the notice permits or requires online submission.",
      "Mail the response to the exact destination printed in the notice when the RFE requires a paper response.",
    ],
    packetContents: [
      "Required USCIS response cover sheet or barcode page, if supplied.",
      "A complete copy of the RFE, when the notice instructs the user to include it.",
      "Response cover letter with case identifiers and an itemized exhibit index.",
      "Evidence and translations in the order that makes each RFE request easy to verify.",
      "A retained copy of the exact approved response packet and its submission record.",
    ],
    submissionGuidance: [
      "Follow the RFE's own submission instructions; USCIS states that RFE responses should not be sent to a general lockbox when the notice gives a different destination.",
      "For mailed responses, confirm the address against the current notice immediately before approval and use a service that creates the level of delivery record the matter requires.",
      "For online responses, preserve the uploaded file, confirmation screen, timestamp, and any case-account receipt as part of the matter record.",
      "A mailing or upload record proves an attempted submission; it does not replace the user's responsibility to satisfy the RFE or guarantee a decision.",
    ],
    practicalChecklist: [
      "Upload the complete, readable RFE.",
      "Confirm every request and the printed response date.",
      "Match each exhibit to an RFE item.",
      "Verify translations and certifications where applicable.",
      "Review the exact packet and destination before approval.",
      "Retain the final packet and submission proof.",
    ],
    templatesAndTools: [
      "USCIS Policy Manual and current filing guidance for the applicable benefit request.",
      "USCIS online account, when the RFE authorizes an online response.",
      "A document index and exhibit-labeling system that mirrors the order of the actual notice.",
    ],
    faqs: [
      { question: "What is a USCIS RFE?", answer: "A Request for Evidence is a notice from USCIS asking for additional evidence or information in a pending benefit request. The actual notice controls what is requested, how to respond, where to respond, and the response date." },
      { question: "How should I organize a USCIS RFE response?", answer: "Read the notice item by item, answer each request in the same order, include the required cover sheet or notice copy when instructed, and use an exhibit index that lets a reviewer match each document to the request it supports." },
      { question: "Can MailMyPDF tell me what evidence USCIS will approve?", answer: "No. The workflow can organize the notice and the documents you provide, but it cannot determine eligibility, replace immigration counsel, or guarantee that USCIS will accept the evidence or approve the case." },
      { question: "Can I respond to an RFE online instead of mailing it?", answer: "Only when the specific notice and USCIS account provide that option. Follow the method and instructions printed in the RFE, then retain the exact submitted file and confirmation record." },
      { question: "Does an RFE response need a cover letter?", answer: "A cover letter and exhibit index can make a response easier to review, but the notice-specific instructions control what USCIS requires. The workflow prepares a reviewable cover letter without treating it as a substitute for the requested evidence or filing." },
    ],
    glossary: [
      { term: "Request for Evidence (RFE)", definition: "A USCIS notice requesting additional evidence or information before the agency continues adjudicating a pending benefit request." },
      { term: "Receipt number", definition: "The case identifier printed on the USCIS notice and used to associate a response with the pending benefit request." },
      { term: "Exhibit index", definition: "A structured list that identifies the documents in a response packet and maps them to the RFE requests they address." },
    ],
    sources: [
      { title: "Requests for Evidence and Notices of Intent to Deny", publisher: "U.S. Citizenship and Immigration Services", url: "https://www.uscis.gov/sites/default/files/document/policy-manual-updates/20210609-RFEs%26NOIDs.pdf", reviewedAt: REVIEWED, kind: "official" },
      { title: "Tips for Filing Forms by Mail", publisher: "U.S. Citizenship and Immigration Services", url: "https://www.uscis.gov/forms/filing-guidance/tips-for-filing-forms-by-mail", reviewedAt: REVIEWED, kind: "official" },
      { title: "Filing Periods Ending on Saturdays, Sundays, or Federal Holidays", publisher: "U.S. Citizenship and Immigration Services", url: "https://www.uscis.gov/sites/default/files/document/policy-manual-updates/20230329-TimelyFiling.pdf", reviewedAt: REVIEWED, kind: "official" },
    ],
    relatedWorkflowIds: [
      "immigration-mail/immigration-filing-cover-letter",
      "immigration-mail/supplemental-evidence-submission",
      "immigration-mail/uscis-evidence-submission",
      "immigration-mail/notice-of-intent-to-deny-response",
    ],
    reviewedAt: REVIEWED,
    disclaimer: "This workflow organizes a USCIS RFE response for your review. It is not legal advice, does not determine eligibility, does not replace an immigration attorney or accredited representative, and cannot guarantee USCIS acceptance or approval. Follow the current instructions in your actual notice.",
  },
};

export default entry;
