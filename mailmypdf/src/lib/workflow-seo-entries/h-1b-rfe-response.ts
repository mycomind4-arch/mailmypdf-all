import type { AuthoredWorkflowSeoEntry } from ".";

const REVIEWED = "2026-10-04";

const entry: AuthoredWorkflowSeoEntry = {
  id: "immigration-mail/h-1b-rfe-response",
  content: {
    primaryKeyword: "H-1B RFE response",
    primaryIntent: "An H-1B petitioner, employer, beneficiary, or immigration professional needs to understand an H-1B Request for Evidence and organize a response around the specific specialty-occupation, LCA, assignment, employer-employee, or beneficiary issues in the notice.",
    secondaryKeywords: ["how to respond to H-1B RFE", "H-1B RFE response checklist", "H-1B specialty occupation RFE", "H-1B RFE cover letter", "H-1B employer employee relationship RFE", "H-1B RFE response packet"],
    seoTitle: "H-1B RFE Response: Evidence Checklist & Packet",
    h1: "Prepare an H-1B RFE Response Around the Evidence USCIS Requested",
    metaDescription: "Upload your H-1B RFE, map each request, organize specialty-occupation and employer evidence, prepare a cover letter, and review the final packet.",
    overview: "An H-1B Request for Evidence can focus on the position, the employer's business, the Labor Condition Application, the employer-employee relationship, the beneficiary's qualifications, or whether specific work exists for the requested period. A convincing response has to answer the actual notice with evidence that corresponds to the petition record. This workflow keeps the H-1B RFE, confirmed petition facts, response letter, exhibits, review gates, and submission record connected without inventing a job, project, wage, duty, qualification, or immigration outcome.",
    documentIdentification: [
      "The notice identifies an H-1B petition or Form I-129 case and gives a receipt number or other case identifier.",
      "The notice lists the specific eligibility issue or evidence categories USCIS wants the petitioner to address.",
      "The request may refer to specialty occupation, position duties, degree requirements, LCA correspondence, worksite, assignments, employer-employee relationship, or the beneficiary's qualifications.",
      "The notice supplies the response date and the method and destination for submitting the response.",
    ],
    issuerContext: "USCIS evaluates an H-1B petition using the petition, supporting evidence, and any response to an RFE. USCIS materials identify recurring RFE topics such as specialty occupation, whether the certified LCA corresponds to the position, employer-employee relationship, and qualifying work. The actual notice controls the response scope for the individual petition.",
    whenToUse: [
      "You have the actual H-1B RFE and want to build an itemized response around the stated requests.",
      "You need to coordinate employer records, position evidence, LCA materials, assignment documents, and beneficiary qualifications into a reviewable packet.",
      "You want a cover letter and exhibit index that clearly maps evidence to the RFE instead of sending a generic employer letter.",
    ],
    whenNotToUse: [
      "You do not have the H-1B RFE or cannot verify the petition and beneficiary it concerns.",
      "You need legal strategy about eligibility, status, material changes, specialty occupation, maintenance of status, or a response that requires attorney judgment.",
      "The notice is a denial, NOID, audit, consular request, or a different employment-based petition request.",
    ],
    inspectOnDocument: [
      "The petition receipt number, petitioner, beneficiary, requested classification, employment dates, and position title shown in the notice.",
      "Each stated issue and the exact evidence USCIS asks the petitioner to provide.",
      "The duties, degree requirements, worksite, assignment, wage, LCA, and business-activity facts the notice references.",
      "The response deadline, submission address, required cover page, and any instruction about copies or originals.",
      "Whether the notice asks for evidence that existed at filing or clarifying documents tied to the original petition record.",
    ],
    timingGuidance: [
      "Use the response date printed on the H-1B RFE instead of relying on a generic RFE timeframe.",
      "Plan time to obtain employer records, client or assignment documentation, certified translations, signatures, and a final evidence cross-check.",
      "Keep the notice's required submission method and destination visible; an original petition mailing address may not be the RFE response address.",
      "If the response date raises a weekend or federal-holiday issue, verify current USCIS filing-period guidance and the notice-specific instruction before relying on a next-business-day rule.",
    ],
    informationChecklist: [
      "Petitioner name, beneficiary name, receipt number, position title, requested classification, and requested employment period.",
      "The exact H-1B RFE date and response date printed on the notice.",
      "The response position for each request, including whether the petitioner is providing, clarifying, or unable to provide an item.",
      "Confirmed job duties, degree requirements, worksite or assignment facts, and employer business facts that were actually true at filing.",
      "The response destination and submission method copied from the notice.",
    ],
    evidenceChecklist: [
      "A complete copy of the H-1B RFE and any required response cover sheet.",
      "Detailed, consistent position description and evidence showing how the duties relate to the required specialty knowledge.",
      "The certified LCA and evidence showing that the SOC, wage level, worksite, and position correspond to the petition.",
      "Contracts, statements of work, project records, client letters, schedules, or other evidence of qualifying work when the notice requests it.",
      "Employer-employee relationship evidence, organizational records, payroll or business records, and beneficiary degree or experience records when requested.",
      "Complete translations and certifications for foreign-language documents where required.",
    ],
    processSteps: [
      { title: "Upload the H-1B RFE", guidance: "Start with the actual notice so the workflow can identify the petition, requested issues, deadline, evidence categories, and response instructions." },
      { title: "Confirm petition facts", guidance: "Separate the notice's extracted facts from the employer's confirmed record and flag anything that needs professional review." },
      { title: "Build an issue-to-exhibit map", guidance: "Organize position, LCA, assignment, employer, and beneficiary evidence only where it responds to an actual RFE request." },
      { title: "Prepare the response letter", guidance: "Draft an itemized cover letter and exhibit index that follows the RFE order and makes no unsupported claims about eligibility." },
      { title: "Review the exact packet", guidance: "Check consistency across the petition facts, duties, LCA, dates, worksite, client evidence, exhibits, destination, and deadline." },
      { title: "Submit and preserve proof", guidance: "Use the method in the notice, retain the final response and submission evidence, and do not treat delivery as an approval guarantee." },
    ],
    issuesChecked: [
      "Every H-1B RFE request has a mapped exhibit, explanation, or clearly identified unresolved gap.",
      "Position duties, degree requirements, LCA details, wage, SOC, worksite, and dates are internally consistent.",
      "Evidence of employer-employee relationship and qualifying work is tied to the actual petition and requested period.",
      "Documents created after the RFE are not presented as if they independently prove eligibility at filing.",
      "The response does not claim USCIS received, accepted, or approved the petition.",
    ],
    commonMistakes: [
      "Using a generic specialty-occupation letter that does not answer the notice's exact concerns.",
      "Submitting a job description that is inconsistent with the LCA, petition, worksite, wage level, or client evidence.",
      "Relying on conclusory statements instead of documents that show the actual position and work.",
      "Ignoring the employer-employee or qualifying-work request because the beneficiary's degree evidence is strong.",
      "Adding new facts after the RFE without identifying and professionally reviewing the change.",
      "Sending to a prior filing address or omitting the notice-specific cover sheet.",
    ],
    scenarios: [
      { title: "Specialty occupation concern", situation: "The notice asks how the position's actual duties require a degree in a specific specialty.", responsePath: "Map each material duty to the position requirements and supporting business or industry evidence without replacing the petition record with generic occupation language." },
      { title: "LCA correspondence concern", situation: "The notice questions whether the SOC code, wage level, worksite, or LCA corresponds to the offered position.", responsePath: "Organize the certified LCA, position description, worksite facts, wage evidence, and any requested explanation as one consistency review." },
      { title: "Employer-employee or assignment concern", situation: "The notice asks for evidence of supervision, control, client work, contracts, statements of work, or specific assignments.", responsePath: "Build an exhibit map around the requested relationship and period of work, and obtain counsel review for sensitive or unavailable evidence." },
    ],
    responsePaths: [
      "Answer each H-1B RFE request in the order USCIS lists it.",
      "Provide independent records that corroborate the position, employer, LCA, assignment, and beneficiary facts requested.",
      "Explain a missing or unavailable record factually without inventing a substitute or promising that USCIS will accept it.",
      "Use the response method and destination printed in the H-1B RFE.",
    ],
    packetContents: [
      "Required USCIS response cover page or barcode, if supplied.",
      "A complete copy of the H-1B RFE when the notice instructs the petitioner to include it.",
      "Petitioner-signed response cover letter and exhibit index.",
      "Issue-specific exhibits in the order that maps to the RFE.",
      "A retained copy of the approved packet and delivery or upload record.",
    ],
    submissionGuidance: [
      "Follow the RFE's response address and submission method rather than assuming the original H-1B filing destination remains correct.",
      "For a mailed response, verify the packet, signature, address, delivery service, and response date immediately before approval.",
      "For an online response, retain the exact uploaded file and account confirmation with the petition record.",
      "Tracking or upload confirmation documents submission activity but does not establish H-1B eligibility or guarantee approval.",
    ],
    practicalChecklist: [
      "Upload the complete H-1B RFE.",
      "Confirm petitioner, beneficiary, receipt, position, and date details.",
      "Map every request to a specific exhibit or explanation.",
      "Cross-check duties, LCA, wage, worksite, assignment, and dates.",
      "Review the exact packet and response destination.",
      "Preserve the submitted packet and proof.",
    ],
    templatesAndTools: [
      "USCIS H-1B filing tips and RFE guidance.",
      "The certified LCA and Department of Labor records relevant to the petition.",
      "A response matrix that maps each RFE request to the exhibit and page where it is addressed.",
    ],
    faqs: [
      { question: "What is an H-1B RFE?", answer: "It is a USCIS Request for Evidence asking an H-1B petitioner for additional information or documents before USCIS continues reviewing the petition. The actual notice controls the requested evidence and response instructions." },
      { question: "What evidence is commonly requested in an H-1B RFE?", answer: "USCIS materials identify recurring topics including specialty occupation, whether the LCA corresponds to the position, employer-employee relationship, and qualifying work. The notice for the individual petition controls what must be addressed." },
      { question: "Can this workflow prove that an H-1B position qualifies?", answer: "No. It organizes the actual RFE and the records supplied by the petitioner. It does not make legal eligibility determinations, replace immigration counsel, or guarantee approval." },
      { question: "How should an H-1B RFE response be organized?", answer: "Answer each request in notice order, use an exhibit index, keep related records together, and cross-check that duties, LCA, wage, worksite, assignment, employer, and beneficiary facts are consistent." },
      { question: "Where should an H-1B RFE response be sent?", answer: "Use the response destination and method printed in the RFE. Do not substitute the original petition address without confirming the notice instructions." },
    ],
    glossary: [
      { term: "Specialty occupation", definition: "The H-1B position classification issue concerning whether the offered position requires specialized knowledge normally associated with a specific bachelor's degree or equivalent." },
      { term: "Labor Condition Application (LCA)", definition: "The certified Department of Labor filing associated with the H-1B employment terms; the RFE may ask whether it corresponds to the offered position, wage, and worksite." },
      { term: "Employer-employee relationship", definition: "The petition-specific relationship issue USCIS may ask the petitioner to document, including control and supervision facts where relevant." },
    ],
    sources: [
      { title: "H-1B Filing Tips and Understanding Requests for Evidence", publisher: "U.S. Citizenship and Immigration Services", url: "https://www.uscis.gov/sites/default/files/document/tip-sheets/H-1B_Filing_Tips_and_Understanding_Requests_for_Evidence_RFEs.pdf", reviewedAt: REVIEWED, kind: "official" },
      { title: "Requests for Evidence and Notices of Intent to Deny", publisher: "U.S. Citizenship and Immigration Services", url: "https://www.uscis.gov/sites/default/files/document/policy-manual-updates/20210609-RFEs%26NOIDs.pdf", reviewedAt: REVIEWED, kind: "official" },
      { title: "Tips for Filing Forms by Mail", publisher: "U.S. Citizenship and Immigration Services", url: "https://www.uscis.gov/forms/filing-guidance/tips-for-filing-forms-by-mail", reviewedAt: REVIEWED, kind: "official" },
    ],
    relatedWorkflowIds: [
      "immigration-mail/uscis-rfe-response",
      "immigration-mail/rfe-cover-letter",
      "immigration-mail/immigration-filing-cover-letter",
      "immigration-mail/eb-1-rfe-response",
    ],
    reviewedAt: REVIEWED,
    disclaimer: "This workflow organizes an H-1B RFE response for review. It is not legal advice, does not determine specialty-occupation or petition eligibility, does not replace an immigration attorney or accredited representative, and cannot guarantee USCIS acceptance or approval. Follow the current instructions in the actual notice.",
  },
};

export default entry;
