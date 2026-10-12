import type { WorkflowLongFormContent } from "@mailmypdf/design-system"

/**
 * Long-form SEO content for the public CP2000 response page.
 * Every factual statement traces to a source checked live on 2026-10-11 (see
 * docs/workflows/cp2000/seo-brief.md, "Verified facts" and "Do NOT claim").
 * Do not add phone numbers, processing times, outcome promises, or a standard
 * extension length without a primary source.
 */

export const CP2000_LAST_REVIEWED = { iso: "2026-10-11", label: "October 11, 2026" } as const

export const cp2000Sources = [
  { title: "Understanding your CP2000 series notice", publisher: "Internal Revenue Service", href: "https://www.irs.gov/individuals/understanding-your-cp2000-series-notice" },
  { title: "Topic no. 652, Notice of underreported income (CP2000)", publisher: "Internal Revenue Service", href: "https://www.irs.gov/taxtopics/tc652" },
  { title: "IRS Letter CP2000: proposed changes to your tax return (video text script)", publisher: "Internal Revenue Service", href: "https://www.irs.gov/newsroom/irs-letter-cp2000-proposed-changes-to-your-tax-return-youtube-video-text-script" },
  { title: "Understanding your CP3219A notice", publisher: "Taxpayer Advocate Service", href: "https://www.taxpayeradvocate.irs.gov/notices/cp-3219a/" },
  { title: "Accuracy-related penalty", publisher: "Internal Revenue Service", href: "https://www.irs.gov/payments/accuracy-related-penalty" },
  { title: "Understanding your Letter 2531", publisher: "Internal Revenue Service", href: "https://www.irs.gov/individuals/understanding-your-letter-2531" },
] as const

export const cp2000Faqs = [
  ["What is a CP2000 notice?", "A CP2000 is a notice proposing changes to your return because income or payment information reported by third parties does not match what you reported. It may raise, lower, or not change your tax, and the IRS says it is not a bill."],
  ["How long do I have to respond to a CP2000?", "The IRS says to respond within 30 days of the notice date, or 60 days if you live outside the United States. The notice's own date and instructions control, so use the date printed on your notice."],
  ["Can I get more time to respond to a CP2000?", "If you cannot meet the deadline, call the phone number printed on your notice and ask for more time. The IRS pages we reviewed do not publish a general number or a standard extension length, so rely on what your notice says."],
  ["How do I respond to a CP2000?", "Complete and sign the response form if one is enclosed, say whether you agree or disagree, and attach supporting documents. You can send it by mail, by fax, or through the IRS document upload tool, using the details on your notice."],
  ["Where do I mail my CP2000 response?", "Use the address in the top left corner of the first page of your notice, or the fax number for that location. Payment addresses depend on the issuing office, so check the IRS page for your notice."],
  ["Should I file an amended return in response to a CP2000?", "The IRS says not to file an amended return for the notice year as your response. If the notice is correct and you have other income, credits, or expenses to report, file Form 1040-X, write \"CP2000\" at the top, and send it with your response form."],
  ["What if I agree with the notice?", "Sign and return the response form, and pay to stop additional interest. If you have no other income, credits, or expenses to report, you do not need to amend."],
  ["What if I disagree with the notice?", "Mark that you disagree, include a signed statement explaining why, and send photocopies, not originals, of the records that support your position."],
  ["What happens if I do not respond to a CP2000?", "The IRS may send a statutory notice of deficiency (CP3219-A) and then a bill. The IRS sends it when it cannot accept your explanation or does not hear from you by the due date. MailMyPDF cannot promise any particular outcome."],
  ["How long do I have to go to Tax Court after a CP3219-A?", "Generally 90 days from the notice date, or 150 days if the notice is addressed outside the United States. The IRS cannot extend that period, and contacting the IRS does not pause it."],
  ["Is Form 5564 the CP2000 response form?", "No. Form 5564 is the form you sign to agree to a CP3219-A notice of deficiency. The CP2000 uses the response form that came with your notice."],
  ["What is the penalty on a CP2000?", "Interest accrues from the original due date of the return until paid in full. If an accuracy-related penalty applies, it is 20% of the part of the underpayment attributable to negligence or a substantial understatement. Penalties may not be shown on the notice."],
  ["Can I pay over time?", "If you cannot pay in full, the IRS says you can apply for a payment plan or an offer in compromise. Interest continues to accrue until the balance is paid."],
  ["Can someone else handle this for me?", "Yes. You can authorize a representative with Form 2848, or authorize contact using the authorization section of the response form."],
] as const satisfies ReadonlyArray<readonly [string, string]>

const agreeSteps = [
  "Complete and sign the response form that came with your notice and mark that you agree.",
  "Send it by mail, fax, or the IRS upload tool, using the details on your notice.",
  "Paying the proposed amount within 30 days of the notice date stops additional interest, according to the IRS.",
  "If you have no other income, credits, or expenses to report, you do not need to amend your return.",
]

export const cp2000LongForm: WorkflowLongFormContent = {
  quickAnswer: {
    heading: "Reply by the date on your notice.",
    lead: "If you agree, sign and return the response form and pay. If you disagree, sign the form, explain why in writing, and attach photocopies of your records. Send it to the address, fax number, or upload tool shown on your own notice.",
    bullets: [
      "A CP2000 is a proposal, not a bill. Your response may be required.",
      "The IRS says respond within 30 days of the notice date (60 days if you live outside the U.S.). Your notice's own date controls.",
      "Do not file an amended return for the notice year as your response.",
    ],
    note: "MailMyPDF is a document preparation and mailing service. It is not a law firm, CPA firm, enrolled agent, or tax preparer and does not give tax or legal advice.",
  },
  keyFacts: {
    heading: "At a glance",
    facts: [
      ["Deadline", "30 days from the notice date; 60 if you live abroad. Use the date on your notice."],
      ["Need more time?", "Call the number printed on your notice."],
      ["Send it to", "The address or fax in the top left of your notice, or the IRS upload tool."],
      ["Do not send", "Original documents. Send photocopies."],
    ],
    note: `Last reviewed ${CP2000_LAST_REVIEWED.label}.`,
  },
  trustPoints: [
    ["Cited to IRS sources", "Every deadline and rule on this page links to the IRS or Taxpayer Advocate Service page it came from."],
    ["You approve the exact packet", "Review each item, the draft, and the final packet before anything is paid for or mailed."],
    ["Mailing proof", "Choose certified mail with an electronic return receipt, and keep tracking with your matter."],
  ],
  lastReviewed: {
    iso: CP2000_LAST_REVIEWED.iso,
    label: CP2000_LAST_REVIEWED.label,
    basis: "Compiled from IRS.gov and Taxpayer Advocate Service pages checked on that date. No individual tax professional reviewed this page. If something looks out of date, follow your notice.",
  },
  schema: {
    articleHeadline: "How to Respond to an IRS CP2000 Notice",
    datePublished: CP2000_LAST_REVIEWED.iso,
    serviceName: "CP2000 response preparation and mailing",
    serviceDescription: "Guided preparation of a response to an IRS CP2000 notice, review of the exact packet, and print-and-mail with tracking.",
    applicationName: "MailMyPDF CP2000 response workflow",
  },
  sections: [
    {
      id: "what-is-a-cp2000",
      heading: "What is a CP2000 notice?",
      tocLabel: "What is a CP2000?",
      intro: [
        "A CP2000 is a notice from the IRS saying that income or payment information it received from third parties, such as employers, banks, or brokers, does not match what is on your return. It proposes changes that could increase, decrease, or leave your tax unchanged.",
      ],
      subsections: [
        { heading: "It is a proposal, not a bill", paragraphs: ["The IRS states that the notice is not a bill and that a response may be required. If you do not reply or the issue is not resolved, the IRS may send another notice and a bill."] },
        { heading: "Why you got one", paragraphs: ["The notice lists each item the IRS says does not match, such as wages, a 1099 payment, or a brokerage or payment-app amount. Review each item separately against your own records."] },
        { heading: "CP2000 vs. CP2501 vs. Letter 2531", paragraphs: ["The CP2000 series includes CP2000, CP2000A, CP2000B, CP2000C, CP2000D, and CP2000E. Letter 2531 is a different third-party mismatch letter answered with Form 15114, so follow the instructions on whichever letter you actually received."] },
      ],
    },
    {
      id: "deadline",
      heading: "Your CP2000 deadline",
      tocLabel: "Deadline",
      kind: "prose",
      facts: [
        ["Standard reply window", "30 days from the notice date", "IRS Topic 652"],
        ["If you live outside the U.S.", "60 days from the notice date", "IRS Topic 652"],
        ["Tax Court after a CP3219-A", "90 days (150 if addressed abroad)", "Separate clock; the IRS cannot extend it"],
      ],
      callout: {
        tone: "warning",
        title: "The date on your notice controls",
        body: "The IRS CP2000 page does not itself state 30 or 60 days; those figures come from Tax Topic 652. Always follow the response date and instructions printed on your own notice. Mailing through MailMyPDF does not extend or satisfy your deadline; it gives you tracking and proof of mailing.",
      },
      subsections: [
        { heading: "What happens if you miss it", paragraphs: ["If the IRS cannot accept your explanation or does not hear from you by the due date, it will send a CP3219-A, a statutory notice of deficiency that explains your right to challenge the proposal in U.S. Tax Court."] },
        { heading: "The Tax Court clock is separate", paragraphs: ["After a CP3219-A, you generally have 90 days from the notice date (150 if addressed outside the U.S.) to petition U.S. Tax Court. The IRS cannot extend that period, and responding to the IRS does not pause it. If you miss it, the tax, penalties, and interest can be assessed."] },
      ],
    },
    {
      id: "more-time",
      heading: "Need more time? Asking for a CP2000 extension",
      tocLabel: "Need more time?",
      intro: ["If you cannot meet the deadline, call the phone number on your notice and ask for more time. The IRS does not publish a general number for this on the pages we reviewed, so use the number on your notice."],
      callout: {
        tone: "info",
        title: "No standard extension length",
        body: "A 30-day extension is documented for Letter 2531, not for the CP2000. For a CP2000 the IRS says only to call and ask, so do not assume a particular length of extra time.",
      },
      subsections: [
        { heading: "Written requests", paragraphs: ["The IRS pages we reviewed describe asking by phone. If you also send a short written note, the sample extension request below is a generic example to adapt, not advice."] },
      ],
    },
    {
      id: "agree-or-disagree",
      heading: "Agree or disagree: which response fits?",
      tocLabel: "Agree or disagree?",
      kind: "decision",
      intro: ["Decide item by item. You can agree with some proposed changes and disagree with others, and attach records only for the ones you dispute."],
      decisionOptions: [
        { label: "I agree", title: "The notice matches my records", summary: "You accept the proposed changes.", steps: agreeSteps },
        { label: "I partly agree", title: "Some items are right, some are not", summary: "Accept the items that match your records and explain the rest.", steps: [
          "On the response form, indicate which items you agree with and which you do not.",
          "For each disputed item, write what is different and why.",
          "Attach photocopies of the records that support each disputed item.",
          "Sign the form and send it using your notice's instructions.",
        ] },
        { label: "I disagree", title: "The notice does not match my records", summary: "You dispute the proposed changes.", steps: [
          "Mark that you disagree on the response form and sign it.",
          "Include a signed statement explaining why.",
          "Send photocopies of supporting documents, not originals.",
          "Do not file an amended return for the notice year as your response.",
        ] },
      ],
      subsections: [
        { heading: "When Form 1040-X applies", paragraphs: ["If the notice is correct and you have other income, credits, or expenses to report for that year, the IRS says to complete Form 1040-X, write \"CP2000\" at the top, and submit it with your response form. If the same kind of error happened in other years, consider amending those years."] },
        { heading: "Reducing interest, and if you cannot pay", paragraphs: ["Interest accrues from the original due date of the return until the amount is paid in full. Paying the proposed amount within 30 days of the notice date stops additional interest and possibly additional penalties. If you cannot pay in full, the IRS says you can apply for a payment plan or an offer in compromise."] },
      ],
    },
    {
      id: "what-to-include",
      heading: "What to include in your response package",
      tocLabel: "What to include",
      bullets: [
        "The signed response form from your notice, if one was enclosed.",
        "A signed statement for any item you disagree with.",
        "Photocopies of supporting records: W-2s, 1099s, corrected forms, broker or bank statements, and other records tied to the item.",
        "Your name, Social Security number, and tax year on each page (the IRS asks for this on faxed pages).",
        "The authorization section of the response form, or Form 2848, if someone else will deal with the IRS for you.",
        "Form 14039 if the income was reported because of identity theft.",
        "Form 1040-X marked \"CP2000\" only if the notice is correct and you have other items to report.",
      ],
      callout: { tone: "info", title: "Keep your originals", body: "The IRS says not to send original documents. Send photocopies and keep the originals." },
    },
    {
      id: "sample-letters",
      heading: "Sample CP2000 response letters (placeholders only)",
      tocLabel: "Sample letters",
      kind: "samples",
      intro: ["These are generic examples to adapt to your own facts. They are not legal templates and will not fit every case. Replace every bracketed placeholder with information from your own notice and records."],
      sampleDisclaimer: "Examples only. They do not predict any IRS outcome. Use the response form and instructions on your own notice first.",
      sampleLetters: [
        {
          title: "Disagreement statement",
          description: "Attach to the response form for an item you dispute.",
          text: "[YOUR FULL NAME]\n[YOUR ADDRESS]\n[DATE]\n\nRe: Notice CP2000 dated [NOTICE DATE], tax year [TAX YEAR]\nTaxpayer: [YOUR FULL NAME]   SSN: [YOUR SSN, on each page you send]\n\nI am responding to the notice above.\n\nItem [ITEM NUMBER FROM NOTICE] ([PAYER NAME], [AMOUNT SHOWN BY IRS]): I disagree. [EXPLAIN IN YOUR OWN WORDS WHAT IS DIFFERENT, FOR EXAMPLE THE CORRECT AMOUNT OR WHERE IT WAS REPORTED ON YOUR RETURN.]\n\nEnclosed are photocopies of: [LIST EACH RECORD, e.g. FORM 1099-B, BROKER STATEMENT, CORRECTED FORM].\n\n[SIGNATURE]\n[YOUR FULL NAME]",
        },
        {
          title: "Extension request",
          description: "A short written note to accompany a phone call.",
          text: "[YOUR FULL NAME]\n[YOUR ADDRESS]\n[DATE]\n\nRe: Notice CP2000 dated [NOTICE DATE], tax year [TAX YEAR]\nSSN: [YOUR SSN]\n\nI am writing to request additional time to respond to the notice above because [BRIEF, FACTUAL REASON, e.g. I AM WAITING FOR A CORRECTED INFORMATION RETURN FROM [PAYER NAME]]. I spoke with [NAME OR ID IF GIVEN] on [DATE OF CALL] at the number on the notice.\n\n[SIGNATURE]\n[YOUR FULL NAME]",
        },
        {
          title: "Cover letter for a mailed package",
          description: "Lists what is enclosed.",
          text: "[YOUR FULL NAME]\n[YOUR ADDRESS]\n[DATE]\n\n[ADDRESS FROM THE TOP LEFT OF YOUR NOTICE]\n\nRe: Response to Notice CP2000 dated [NOTICE DATE], tax year [TAX YEAR]\nSSN: [YOUR SSN]\n\nEnclosed is my response to the notice above:\n1. Signed response form ([AGREE / PARTLY AGREE / DISAGREE])\n2. Signed statement ([NUMBER] pages)\n3. Photocopies of supporting records ([NUMBER] pages)\n\n[SIGNATURE]\n[YOUR FULL NAME]",
        },
      ],
    },
    {
      id: "where-to-send",
      heading: "Where to send your response: mail, fax, or upload",
      tocLabel: "Where to send it",
      intro: ["Use the details on your own notice. The IRS lists three ways to reply."],
      bullets: [
        "Mail: the address in the top left corner of the first page of your notice.",
        "Fax: the number for your IRS location, shown at the top left of your notice. Put your name, SSN, and tax year on every page.",
        "Upload: the IRS document upload tool accepts JPG, PNG, or PDF files, using the access code printed on your notice.",
      ],
      callout: { tone: "info", title: "Do not use a generic IRS address", body: "Reply addresses and fax numbers differ by IRS location, and payment addresses depend on the issuing office. We do not list them here because they can change; confirm yours on your notice and on the IRS page." },
      subsections: [
        { heading: "Mailing with proof of delivery", paragraphs: ["If you mail your response through MailMyPDF, we print and mail the exact packet you approved to the address you confirm from your notice. You can choose certified mail with an electronic return receipt, and tracking stays with your matter. This is a mailing service: it does not change your deadline or the IRS's decision."] },
      ],
    },
    {
      id: "how-it-works",
      heading: "How the MailMyPDF workflow works",
      tocLabel: "How our workflow works",
      kind: "steps",
      intro: ["The guided workflow follows the same reviewed sequence every time, and nothing is mailed until you approve the exact packet."],
    },
    {
      id: "after-you-respond",
      heading: "What happens after you respond",
      tocLabel: "After you respond",
      intro: ["Timing varies, and we do not have a sourced processing time, so check your notice and your IRS account for updates. The IRS describes three possible results:"],
      bullets: [
        "If the IRS accepts your explanation, it sends a letter confirming the issue is resolved.",
        "If only some items are resolved, it sends a revised CP2000 with a new proposed tax calculation.",
        "If it cannot accept your explanation, or you did not respond by the due date, it sends a CP3219-A statutory notice of deficiency, which explains your right to challenge the proposal in U.S. Tax Court.",
      ],
    },
    {
      id: "penalties-and-interest",
      heading: "Penalties and interest explained",
      tocLabel: "Penalties and interest",
      intro: ["Interest generally runs from the original due date of the return and keeps accruing until the balance is paid in full. Penalties may also apply and may not be shown on the notice."],
      subsections: [
        { heading: "Accuracy-related penalty", paragraphs: ["If it applies, the accuracy-related penalty is 20% of the part of the underpayment attributable to negligence or disregard of the rules, or to a substantial understatement. For individuals, a substantial understatement generally means the understatement exceeds the greater of 10% of the tax required to be shown or $5,000 (5% if you claim the qualified business income deduction)."] },
        { heading: "Whether you owe", paragraphs: ["Whether any amount is owed depends on your facts. MailMyPDF cannot tell you whether the IRS is right or what you owe."] },
      ],
    },
    {
      id: "common-situations",
      heading: "Common situations that lead to a CP2000",
      tocLabel: "Common situations",
      intro: ["These are short pointers, not advice. For complex items, consider a tax professional."],
      subsections: [
        { heading: "Investment sales and crypto", bullets: ["Gather the broker statement, the Form 1099-B, and your own purchase records for the item the notice lists."] },
        { heading: "Payment-app or marketplace income (1099-K)", bullets: ["Collect the 1099-K and the underlying transaction records for the amount the notice lists."] },
        { heading: "Contractor or freelance income (1099-NEC)", bullets: ["Compare the payer's form with what you reported and keep invoices or payment records."] },
        { heading: "The same income reported twice", bullets: ["If two forms cover the same payment, write down both and explain where it appears on your return."] },
        { heading: "A wrong name or Social Security number, or identity theft", bullets: ["If someone used your identity, the IRS says to send Form 14039 with your reply."] },
      ],
    },
    {
      id: "get-help",
      heading: "When to get professional help",
      tocLabel: "Getting help",
      intro: ["Consider a CPA, enrolled agent, or tax attorney if the amounts are large, the situation is complex, or you are unsure how to answer. You can authorize a representative with Form 2848, or use the authorization section of the response form. The IRS also offers in-person help at Taxpayer Assistance Centers, and the Taxpayer Advocate Service publishes plain-language notice pages."],
    },
    {
      id: "pricing",
      heading: "What the MailMyPDF workflow costs",
      tocLabel: "Pricing",
      kind: "pricing",
      intro: ["You see the exact total, and approve the exact packet, before you pay. Reading this guide is free."],
      pricingLines: [
        ["Guided response and standard mailing", "$69.99", "Includes up to 8 pages and standard first-class mail"],
        ["Each additional response page", "$0.40"],
        ["Each supporting-document page", "$0.25"],
        ["Upgrade to Certified Mail", "+$14.95"],
        ["Upgrade to Certified Mail with electronic return receipt", "+$19.95", "Recommended for CP2000 responses; standard mail stays available"],
      ],
      pricingFootnote: "Prices are for the mailing and preparation service only, not any amount you may owe the IRS. The final total is shown at approval.",
    },
    { id: "faq", heading: "CP2000 response FAQ", tocLabel: "FAQ", kind: "faq" },
    { id: "sources", heading: "Sources and last review", tocLabel: "Sources", kind: "sources" },
  ],
}
