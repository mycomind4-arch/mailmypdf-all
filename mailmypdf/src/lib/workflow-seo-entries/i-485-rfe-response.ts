import type { AuthoredWorkflowSeoEntry } from ".";

const REVIEWED = "2026-10-03";

const entry: AuthoredWorkflowSeoEntry = {
  id: "immigration-mail/i-485-rfe-response",
  content: {
    primaryKeyword: "I-485 RFE response",
    primaryIntent: "An adjustment-of-status applicant needs to understand an I-485 Request for Evidence, organize the requested records, and prepare a reviewable response packet without guessing what USCIS requires.",
    secondaryKeywords: ["how to respond to I-485 RFE", "I-485 RFE response checklist", "adjustment of status RFE response", "I-485 RFE cover letter", "I-485 evidence response packet", "USCIS I-485 RFE deadline"],
    seoTitle: "I-485 RFE Response: Checklist & Packet Review",
    h1: "Prepare an I-485 RFE Response Around the Actual Notice",
    metaDescription: "Upload your I-485 RFE, map each requested item, organize adjustment-of-status evidence, prepare a cover letter, and review the exact packet before submission.",
    overview: "An I-485 Request for Evidence is not a generic immigration checklist. It is a case-specific notice about the adjustment-of-status record before USCIS, and it controls the evidence requested, response date, submission method, and destination. This workflow helps you read the actual notice, separate confirmed case facts from assumptions, organize evidence and translations, and assemble a response that follows the notice order. It does not decide eligibility, select a legal strategy, or guarantee adjustment of status.",
    documentIdentification: [
      "The notice identifies a pending Form I-485, Application to Register Permanent Residence or Adjust Status, or a related adjustment record.",
      "The notice includes the applicant's name and usually a receipt number, A-number, or other case identifier.",
      "The RFE lists one or more missing documents, eligibility questions, medical items, identity records, or explanations.",
      "The response date and USCIS submission instructions appear in the actual notice and must be preserved exactly.",
    ],
    issuerContext: "USCIS reviews a Form I-485 using the application, supporting evidence, and any later response the agency requests. An I-485 RFE may address a narrow missing record or several adjustment-related issues; the notice—not a general online checklist—determines what this case needs next.",
    whenToUse: [
      "You received an actual I-485 RFE and need to organize the response around the numbered requests.",
      "You are preparing a cover letter and exhibit index for adjustment-of-status evidence, translations, or explanations.",
      "You want a controlled packet review before mailing or uploading the final response.",
    ],
    whenNotToUse: [
      "You have not received an I-485 RFE or cannot verify that the notice belongs to the pending adjustment case.",
      "You need legal advice about inadmissibility, unauthorized employment, status violations, public charge, prior removal, fraud, or another eligibility issue.",
      "The notice is a NOID, interview notice, biometrics notice, denial, or a request concerning a different form or petition.",
    ],
    inspectOnDocument: [
      "The form type, receipt number, A-number, applicant name, and any derivative or family information shown on the notice.",
      "Each numbered request and whether USCIS asks for a document, explanation, original, certified translation, or other response.",
      "Any medical examination or vaccination-record instruction, including whether USCIS specifies a sealed or current document.",
      "The printed response date, delivery method, response address, upload instructions, and required cover sheet or barcode.",
      "Any warning about submitting only part of the requested response or failing to respond by the notice date.",
    ],
    timingGuidance: [
      "Use the exact response date printed on the I-485 RFE rather than assuming a standard number of days.",
      "Leave time for civil-document retrieval, certified translations, medical coordination, signatures, scanning, and delivery or upload confirmation.",
      "If the response date falls on a weekend or federal holiday, verify the current USCIS filing-period guidance and the notice-specific instructions before relying on the next business day.",
      "Do not treat a request for additional evidence as permission to ignore a different filing, interview, or biometrics deadline in the case.",
    ],
    informationChecklist: [
      "Applicant's full name, A-number, receipt number, date of birth, and current address as shown or confirmed for the case.",
      "The exact I-485 RFE date, response date, and submission method printed on the notice.",
      "The adjustment basis and related form numbers only when they are confirmed by the notice or the user's records.",
      "A response position for each numbered request and a clear indication of any document that is unavailable.",
      "The USCIS response destination or account path copied from the notice, not a guessed service-center address.",
    ],
    evidenceChecklist: [
      "A complete copy of the I-485 RFE and any USCIS cover sheet or barcode page it requires.",
      "The specific civil, identity, relationship, status, employment, financial, medical, or other records requested in the notice.",
      "Complete English translations and translator certifications for foreign-language records when required.",
      "A sealed medical examination or other protected item only when the notice and current USCIS instructions require it.",
      "A readable exhibit index matching every attachment to the numbered RFE request it addresses.",
    ],
    processSteps: [
      { title: "Upload the I-485 RFE", guidance: "Use the complete notice so the workflow can distinguish the form, identifiers, evidence requests, response date, and submission instructions." },
      { title: "Confirm adjustment-case facts", guidance: "Review extracted identifiers and confirm only facts supported by the notice or the records you provide." },
      { title: "Map each request to evidence", guidance: "Create a deliberate exhibit plan for every numbered request, including translations and explanations for gaps." },
      { title: "Prepare the response letter", guidance: "Generate an itemized cover letter and index that follows the RFE order and avoids unsupported eligibility conclusions." },
      { title: "Review the exact packet", guidance: "Check the notice, cover page, response, exhibits, translations, destination, page count, price, and deadline before approval." },
      { title: "Submit and preserve proof", guidance: "Use the method stated in the RFE and retain the final packet, upload confirmation, tracking, or available delivery record." },
    ],
    issuesChecked: [
      "The response uses the correct I-485 case identifiers and applicant information.",
      "Every numbered RFE request has a mapped document, explanation, or clearly identified unresolved gap.",
      "Translations, certifications, medical handling, and originals are treated according to the notice's instructions.",
      "The packet keeps the response cover sheet and required notice pages in the required position.",
      "The response does not state that an item proves eligibility unless that statement is supported and expressly confirmed.",
    ],
    commonMistakes: [
      "Using a generic I-485 checklist instead of answering the exact requests in the RFE.",
      "Sending unrelated evidence that makes it difficult to see how the packet answers the notice.",
      "Forgetting the RFE cover sheet, barcode, or full notice copy when instructed to include it.",
      "Submitting an incomplete translation or treating an explanation as a substitute for required evidence without professional review.",
      "Mailing to a lockbox or prior filing address instead of the destination printed on the RFE.",
      "Assuming a response receipt means USCIS accepted the evidence or approved the adjustment application.",
    ],
    scenarios: [
      { title: "Civil document request", situation: "The RFE requests a missing birth certificate, marriage record, divorce record, or certified translation.", responsePath: "Place the requested record and translation under a clearly labeled exhibit that mirrors the RFE item, while preserving the actual requirements in the notice." },
      { title: "Medical evidence request", situation: "The RFE asks for a medical examination or a specific medical-related document.", responsePath: "Follow the notice's handling instructions exactly and seek qualified immigration or medical guidance when the request involves a sealed or time-sensitive record." },
      { title: "Multiple adjustment issues", situation: "The notice asks for several categories of evidence and explanations tied to the same I-485 case.", responsePath: "Build an item-by-item index and review each exhibit against the request instead of sending an unstructured document bundle." },
    ],
    responsePaths: [
      "Submit the complete requested response in the order the I-485 RFE lists it.",
      "Provide a factually supported explanation and alternative evidence for an unavailable item when appropriate.",
      "Upload through the USCIS account only when the notice and account make that option available.",
      "Mail the packet to the exact address printed in the notice when a paper response is required.",
    ],
    packetContents: [
      "The required USCIS cover sheet, barcode, or response form, if provided.",
      "A complete copy of the I-485 RFE when the notice instructs the applicant to include it.",
      "An itemized cover letter identifying the adjustment case and requested evidence.",
      "Exhibits, translations, and explanations in the same order as the RFE requests.",
      "A retained copy of the exact submitted packet and its delivery or upload confirmation.",
    ],
    submissionGuidance: [
      "Follow the actual I-485 RFE for the response destination; current USCIS filing guidance warns against sending RFE responses to a general lockbox when the notice gives another address.",
      "Confirm the destination immediately before approval because an adjustment filing address is not automatically the correct RFE response address.",
      "If using a USCIS online account, preserve the uploaded file and the account confirmation as part of the case record.",
      "A mailing or upload record documents submission activity but does not guarantee acceptance, eligibility, or approval.",
    ],
    practicalChecklist: [
      "Upload the complete I-485 RFE.",
      "Confirm case identifiers and the printed response date.",
      "Map every numbered request to an exhibit or explanation.",
      "Verify translations and medical-document handling.",
      "Review the exact packet and destination before approval.",
      "Keep the final packet and submission proof.",
    ],
    templatesAndTools: [
      "USCIS Form I-485 instructions and current adjustment-of-status filing guidance.",
      "USCIS Policy Manual evidence guidance for the issue identified in the actual RFE.",
      "A cover letter and exhibit index that mirrors the notice's item order.",
    ],
    faqs: [
      { question: "What is an I-485 RFE?", answer: "It is a USCIS Request for Evidence concerning a pending Form I-485 application to register permanent residence or adjust status. The notice controls the evidence requested, response date, submission method, and destination for that case." },
      { question: "How should I organize an I-485 RFE response?", answer: "Answer each numbered request in the same order as the notice, include required cover pages, label the exhibits clearly, and keep translations or explanations with the records they support." },
      { question: "Can this workflow determine whether I qualify for a green card?", answer: "No. It organizes the actual RFE and the records you provide. It does not decide eligibility, resolve inadmissibility or status issues, or replace an immigration attorney or accredited representative." },
      { question: "Where do I mail an I-485 RFE response?", answer: "Use the exact response destination printed in your RFE. It may differ from the address used for the original I-485 filing, and USCIS instructions should control." },
      { question: "Does an I-485 RFE response need a cover letter?", answer: "A clear cover letter and exhibit index can make the response easier to review, but the actual RFE controls what USCIS requires. A cover letter is not a substitute for requested evidence." },
    ],
    glossary: [
      { term: "Form I-485", definition: "Application to Register Permanent Residence or Adjust Status, commonly used to request adjustment to lawful permanent resident status from within the United States." },
      { term: "RFE response date", definition: "The date printed in the notice by which USCIS instructs the applicant to respond; use the actual notice rather than a generic estimate." },
      { term: "Exhibit index", definition: "A structured list that maps each document in the packet to the I-485 RFE request it addresses." },
    ],
    sources: [
      { title: "Requests for Evidence and Notices of Intent to Deny", publisher: "U.S. Citizenship and Immigration Services", url: "https://www.uscis.gov/sites/default/files/document/policy-manual-updates/20210609-RFEs%26NOIDs.pdf", reviewedAt: REVIEWED, kind: "official" },
      { title: "Form I-485 Instructions", publisher: "U.S. Citizenship and Immigration Services", url: "https://www.uscis.gov/sites/default/files/document/forms/i-485instr.pdf", reviewedAt: REVIEWED, kind: "official" },
      { title: "Tips for Filing Forms by Mail", publisher: "U.S. Citizenship and Immigration Services", url: "https://www.uscis.gov/forms/filing-guidance/tips-for-filing-forms-by-mail", reviewedAt: REVIEWED, kind: "official" },
      { title: "Filing Periods Ending on Saturdays, Sundays, or Federal Holidays", publisher: "U.S. Citizenship and Immigration Services", url: "https://www.uscis.gov/sites/default/files/document/policy-manual-updates/20230329-TimelyFiling.pdf", reviewedAt: REVIEWED, kind: "official" },
    ],
    relatedWorkflowIds: [
      "immigration-mail/uscis-rfe-response",
      "immigration-mail/medical-rfe-response",
      "immigration-mail/immigration-filing-cover-letter",
      "immigration-mail/supplemental-evidence-submission",
    ],
    reviewedAt: REVIEWED,
    disclaimer: "This workflow organizes an I-485 RFE response for your review. It is not legal advice, does not determine eligibility or admissibility, does not replace an immigration attorney or accredited representative, and cannot guarantee USCIS acceptance or approval. Follow the current instructions in your actual notice.",
  },
};

export default entry;
