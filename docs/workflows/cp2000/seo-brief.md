# SEO Brief: "CP2000 response" landing page + workflow

Date researched: 2026-10-11. Target: Google US, people who received an IRS CP2000 notice.

## 0. Data caveats (read first)

- KeywordTool guest access returned keyword strings only. **No search volumes were available** (all "requires Pro"). Volume column below is marked n/a; ranking is by suggestion order and intent, not volume. Pull volumes with Keyword Tool Pro or Google Keyword Planner before final prioritization.
- WebFetch could not read some competitor pages (H&R Block returned 403; getirshelp.com returned a base64 blob). Those are assessed from SERP snippets only.
- Quirk to exploit: SERP for the head term is polluted by template-spam sites ("Cp2000 Response Letter Template" on unrelated domains with 2013 deadlines). A current, dated, IRS-cited page can beat them.

## 1. Verified facts (live-fetched 2026-10-11) with sources

| # | Fact | Source |
|---|------|--------|
| V1 | CP2000 series = CP2000, CP2000A, B, C, D, E. Triggered when third-party income/payment info does not match the return. Change may increase, decrease, or not change tax. "This notice isn't a bill and your response may be required." | https://www.irs.gov/individuals/understanding-your-cp2000-series-notice |
| V2 | Reply by the date listed on the notice. If a response form is included: complete, sign, say agree/disagree, attach supporting docs. No form: follow the notice's instructions. | same as V1 |
| V3 | Reply options: IRS document upload tool (JPG/PNG/PDF, access code on the page), fax to number for location at top left of notice, or mail to address at top left of notice page 1. IRS lists seven fax numbers (e.g. Andover MA 877-477-9485, Ogden UT 877-477-9640). | same as V1 |
| V4 | If you agree and have no other income/credits/expenses to report, you do not need to amend. If notice is correct AND you have other items to report: file Form 1040-X, write "CP2000" on top, submit with the response form. | same as V1; https://www.irs.gov/taxtopics/tc652 |
| V5 | Do NOT file an amended return for the notice tax year as your response (IRS video script). Consider amending other years if the same error recurred. | https://www.irs.gov/newsroom/irs-letter-cp2000-proposed-changes-to-your-tax-return-youtube-video-text-script |
| V6 | Respond within 30 days of the notice date, or 60 days if you live outside the United States. | https://www.irs.gov/taxtopics/tc652 (IRS video script also says 30 days) |
| V7 | If you can't meet the deadline, call the number on the notice to ask for more time. Notice page 1 includes a phone number. IRS pages do not publish a general AUR number. | video script (V5 URL); tc652 |
| V8 | Interest runs from the original return due date and accrues until paid in full. Certain penalties may also apply but may not be shown. Paying the proposed amount within 30 days stops additional interest and possibly penalties. | https://www.irs.gov/taxtopics/tc652 |
| V9 | If you can't pay in full: payment plan or offer in compromise. Payment mailing addresses depend on issuing office (table on IRS page). | V1 URL |
| V10 | Authorize a representative via Form 2848; or authorize contact using the Authorization section of the response form. Identity theft: send Form 14039 with reply. In-person help at Taxpayer Assistance Centers. Publication 5181 covers more. | V1 URL |
| V11 | If IRS accepts explanation: letter confirming resolution. Partial: revised CP2000. If IRS can't accept or no response by due date: CP3219-A statutory notice of deficiency, explaining right to challenge in U.S. Tax Court. | video script (V5 URL); https://www.taxpayeradvocate.irs.gov/notices/cp-3219a/ |
| V12 | CP3219A: petition U.S. Tax Court (not IRS) within 90 days of notice date, 150 days if addressed outside US. IRS cannot extend it; responding to IRS does not extend it. Deadline 11:59 p.m. ET on last day; next business day if weekend/DC holiday. Miss it and tax, penalties, interest are assessed. | https://www.taxpayeradvocate.irs.gov/notices/cp-3219a/ ; https://www.irs.gov/newsroom/irs-letter-cp3219a-statutory-notice-of-deficiency-youtube-video-text-script |
| V13 | **Form 5564 = the form you sign to AGREE to a CP3219A/notice of deficiency**, mailed/faxed to the address on that letter (TAS page calls it "Notice of Deficiency-Waiver"). It is NOT the CP2000 response form. Do not describe it as the CP2000 response. | https://www.taxpayeradvocate.irs.gov/notices/cp-3219a/ ; CP3219A video script |
| V14 | Accuracy-related penalty = 20% of the portion of underpayment due to negligence/disregard, or substantial understatement (10% of required tax or $5,000, whichever greater, for individuals; 5% threshold if claiming QBI deduction). | https://www.irs.gov/payments/accuracy-related-penalty |
| V15 | Letter 2531 is a separate third-party mismatch letter: respond with Form 15114 (agree/disagree); 30-day extension by calling the number on the letter. Not a CP2000. | https://www.irs.gov/individuals/understanding-your-letter-2531 |
| V16 | Faxed pages: write name, SSN, tax year on each page. Send photocopies, not originals. | video script (V5 URL) |

### Could NOT verify (do not state on the page without a source)
- Any AUR phone number (e.g. 1-800-829-3676). Instruct users to use the number on their notice.
- That a CP2000 extension is typically 30 days. IRS CP2000 pages say only "call for more time"; the 30-day extension appears on the Letter 2531 page. Use "ask for more time" only.
- "Letter 3219" as the CP2000 follow-up name: IRS/TAS name it **CP3219A** (AUR). Letter 3219 is a different (exam) notice. Use CP3219A.
- 60/180-day IRS processing times after response (one non-IRS source says 60-180 days; unverified).
- Form 5564 "30/60 days" etc. Nothing found linking them.
- The IRS CP2000 page does NOT state 30/60 days; V6 comes from Tax Topic 652. Always tell users the notice's own date controls.

## 2. SERP landscape ("cp2000 response")

Observed ranking/appearing: H&R Block (two URLs: tax-dictionary-cp2000-response, irs-notice-cp2000), getirshelp.com (Law Offices of Darrin T. Mish, "Step-by-Step Process"), SuperMoney, Beancount.io guide, TaxGPT answer, TheTaxBook forum, Henssler, Fiducial, 1099fire, East Coast Tax Consulting, irs.gov/cp2000 and the understanding-your-notice page, plus several template-spam clones. Reddit not seen in the standard results but suggestions include "cp2000 response reddit" (expect Reddit/forum blocks in SERP).

Content formats winning: explainer guides (1,200-2,000 words), step lists, "agree vs disagree" splits, sample letters/templates (high suggestion volume: "response letter sample/template/example"), FAQ blocks, law-firm "get help" CTAs.

## 3. Keyword table

Volume n/a for all (see caveats). Priority = my judgment from intent + suggestion rank.

| Keyword | Vol | Intent | Priority | Target section |
|---|---|---|---|---|
| cp2000 response | n/a | Transactional/Informational (head) | P0 | H1, title, intro, tool CTA |
| irs cp2000 response | n/a | Same | P0 | Title variant, intro |
| how to respond to cp2000 / cp2000 notice | n/a | Informational how-to | P0 | "How to respond" step section |
| cp2000 response letter | n/a | Commercial/template | P0 | Letter builder section |
| cp2000 response letter sample / template / example | n/a | Template seeking | P0 | Sample section (+ free generator) |
| cp2000 notice / irs cp2000 notice | n/a | Informational | P1 | "What is a CP2000" |
| cp2000 response form / form pdf | n/a | Navigational | P1 | "The response form" section |
| where to mail cp2000 response / mailing address / cp2000 address | n/a | Transactional (mail) | P0 | "Where to send" (mail/fax/upload) |
| cp2000 response online / respond online | n/a | How-to | P1 | "Respond online, fax or mail" |
| cp2000 deadline / missed deadline / timeline | n/a | Informational/urgent | P1 | Deadline section |
| cp2000 extension / extension request (letter) | n/a | How-to | P1 | Extension section |
| cp2000 agree disagree / disagreement letter (sample) | n/a | Informational | P1 | Agree vs disagree |
| cp2000 response time / how long for irs to respond | n/a | Informational | P2 | "What happens after" |
| is cp2000 an audit / does cp2000 trigger audit | n/a | Informational | P2 | FAQ |
| cp2000 notice reddit / response reddit | n/a | Social proof | P2 | FAQ + "common situations" |
| fake cp2000 notice / cp2000 notice email | n/a | Scam concern | P2 | FAQ (verify authenticity) |
| can turbotax help with cp2000 | n/a | Comparison | P2 | FAQ/comparison |
| cp2000 vs cp2501 | n/a | Informational | P3 | Related notices |
| cp2000 pay online / how to pay cp2000 | n/a | Transactional | P2 | Paying section |
| irs phone number for cp2000 notice | n/a | Navigational | P2 | FAQ (use number on notice) |
| when does irs send cp2000 / how common | n/a | Informational | P3 | "What is it" |

## 4. On-page elements

- **Title tag (<=60):** `CP2000 Response: How to Reply & Mail It (Free Guide)` (51 chars). Alt: `CP2000 Response Letter & Mailing Guide | MailMyPDF` (50).
- **Meta description (<=155):** `Got an IRS CP2000 notice? See how to respond, agree or disagree, meet your deadline, and mail your reply with proof of delivery. Not tax advice.` (146 chars; count before ship)
- **H1:** `How to Respond to an IRS CP2000 Notice`
- **Slug:** `/cp2000-response` (alt `/irs-cp2000-response`; keep one canonical)
- **Canonical:** self. Add "Last reviewed: <date>" visible and in schema `dateModified`.

## 5. H2/H3 outline mapped to queries

1. **Quick answer box (above fold)** - "Reply by the date on your notice. Agree: sign and return the form (and pay). Disagree: sign the form, explain why, attach copies." Cites V2, V6. CTA: "Start your response" + "Mail it with tracking". Targets: cp2000 response, how to respond.
2. **What is a CP2000 notice?** (cp2000 notice, what is cp2000, is cp2000 an audit)
   - H3 It's a proposal, not a bill (V1, tc652 quote)
   - H3 Why you got one (third-party info mismatch: W-2/1099/1099-K) (V1)
   - H3 CP2000 vs CP2501 vs Letter 2531 (V15) - link to separate pages
3. **Your deadline** (cp2000 deadline, missed deadline, timeline)
   - H3 30 days (60 if abroad) and why the notice date controls (V6)
   - H3 What happens if you miss it: CP3219A (V11)
   - H3 The 90-day Tax Court clock is separate and can't be extended (V12)
4. **Need more time? CP2000 extension** (cp2000 extension, extension request letter)
   - H3 Call the number on your notice (V7)
   - H3 Written extension request: sample (attach to our workflow; wording is generic, not advice)
5. **Agree or disagree: which response is right?** (agree disagree, disagreement letter)
   - H3 If you agree (sign form, pay) (V2, V8)
   - H3 If you partly agree
   - H3 If you disagree (signed statement + photocopies) (V2, V16)
   - H3 Don't file an amended return as the response; when 1040-X applies (V4, V5)
   - H3 Reduce interest by paying (V8) and options if you can't (V9)
6. **What to include in your response package** (checklist: signed form, statement, copies of 1099/W-2/basis records, each page marked name/SSN/year per V16, authorization section, Form 2848 if a pro, Form 14039 if ID theft) (V10)
7. **Sample CP2000 response letter** (response letter sample/template/example)
   - H3 Disagreement statement example (placeholders only)
   - H3 Extension request example
   - H3 Cover letter for mailed package
   - Interactive CTA: generate your letter in the MailMyPDF workflow
8. **Where to send it: mail, fax or upload** (where to mail, address, respond online)
   - H3 Use the address/fax on YOUR notice (top left) (V3)
   - H3 IRS upload tool (V3)
   - H3 Mailing with proof of delivery (our product: certified/tracked print-and-mail; say what we do, no outcome claims)
9. **What happens after you respond** (response time, status)
   - H3 Possible outcomes: resolved / revised CP2000 / CP3219A (V11)
   - H3 Timing: say "varies; check the notice" (processing time unverified)
10. **Penalties and interest explained** (accuracy-related penalty 20% V14; interest V8) - neutral, cite IRS.
11. **Common situations** (crypto/1099-B basis, 1099-K, 1099-NEC, duplicate reporting, wrong SSN/identity theft) - short factual pointers, flag as "talk to a pro for complex items"; do not give advice. (Reddit-intent coverage.)
12. **Is your notice real?** (fake cp2000 notice, email) - IRS first contact is by mail; verify against the notice's contents. (**Source needed: not verified this run; do not publish until sourced.**)
13. **When to get professional help** (CPA/EA/attorney; Form 2848; TAS) - honest disclaimer.
14. **FAQ** (Section 6)
15. **Sources and review** (list IRS URLs from Section 1, reviewer, date)

## 6. FAQ (FAQPage-ready, answers verified)

1. **What is a CP2000 notice?** A notice proposing changes to your return because income or payment information reported by third parties doesn't match what you reported. It may raise, lower, or not change your tax, and it is not a bill. (V1)
2. **How long do I have to respond to a CP2000?** The IRS says respond within 30 days of the notice date, or 60 days if you live outside the United States. Use the date printed on your notice. (V6)
3. **Can I get more time to respond?** Call the phone number on your notice and ask for more time. (V7)
4. **How do I respond to a CP2000?** Complete and sign the response form, say whether you agree or disagree, and attach supporting documents. Send it by mail, fax, or the IRS upload tool using the details on your notice. (V2, V3)
5. **Where do I mail my CP2000 response?** To the address in the top left corner of the notice's first page, or the fax number for that location. Payment addresses differ by issuing office. (V3, V9)
6. **Should I file an amended return in response to a CP2000?** The IRS says not to file an amended return for the notice year as your response. If the notice is correct and you have other items to report, file Form 1040-X, write "CP2000" at the top, and send it with your response form. (V4, V5)
7. **What if I agree with the notice?** Sign and return the form, and pay to stop additional interest. If you have no other income, credits, or expenses to report, you don't need to amend. (V2, V4, V8)
8. **What if I disagree?** Check the disagree section, include a signed statement explaining why, and send photocopies (not originals) of supporting documents. (V2, V5)
9. **What happens if I don't respond?** The IRS may send a statutory notice of deficiency (CP3219-A) and then a bill. (V1, V11)
10. **How long do I have to go to Tax Court after a CP3219A?** 90 days from the notice date (150 if addressed outside the US). The IRS can't extend it and responding to the IRS doesn't pause it. (V12)
11. **Is Form 5564 the CP2000 response form?** No. Form 5564 is signed to agree to a CP3219A notice of deficiency. (V13)
12. **What is the penalty on a CP2000?** Interest accrues from the original due date. If an accuracy-related penalty applies it is 20% of the part of the underpayment attributable to negligence or a substantial understatement. (V8, V14)
13. **Can I pay over time?** If you can't pay in full, you can apply for a payment plan or an offer in compromise. (V9)
14. **Can someone else handle this for me?** Yes; authorize a representative with Form 2848, or use the authorization section of the response form. (V10)
15. **Is a CP2000 an audit?** Not verified from IRS source this run; omit from schema until sourced.

## 7. Schema.org types to emit

- `WebPage` + `Article` (headline, dateModified, author=Organization/Person reviewer, publisher) 
- `FAQPage` (Q1-Q14 above)
- `HowTo` (steps: read notice, gather records, choose agree/disagree, assemble package, send, keep proof). Note Google has reduced HowTo rich results; low cost, still useful for entity clarity.
- `BreadcrumbList` (Home > Workflows > CP2000 response)
- `Organization` (+ `sameAs`, contact), `SoftwareApplication`/`WebApplication` for the letter + mail workflow (applicationCategory FinanceApplication, offers only if pricing is public)
- `Service` for the print-and-mail step (areaServed US). No `AggregateRating`/`Review` unless real, first-party and compliant.

## 8. Internal link ideas

- To: the CP2000 workflow start page; certified/tracked mail product page; pricing; "IRS notices" hub.
- Spokes (build out): CP2501 response; Letter 2531/Form 15114; CP3219A / notice of deficiency explainer (carefully scoped); CP14 balance-due response (existing CP14 route); Letter 2030; "how to mail documents to the IRS"; "proof of mailing / certified mail IRS".
- From: homepage popular workflows, IRS notices hub, blog posts on 1099-K/crypto mismatches.
- Anchor text variety: "CP2000 response", "respond to a CP2000", "CP2000 response letter", "mail your CP2000 reply".

## 9. E-E-A-T and trust elements

- Visible "Reviewed by [credentialed EA/CPA, name, EA/CPA number] on [date]" only if a real reviewer exists. Otherwise "Compiled from IRS.gov sources, last checked [date]" (do not invent a reviewer).
- Source list with direct irs.gov links on page; IRS quotes limited and attributed.
- Clear statement: MailMyPDF is a document preparation and mailing service, not a law firm, CPA firm or tax preparer, and does not give tax advice.
- Process transparency: what happens to uploaded documents, retention/deletion, encryption, no sharing. Link to privacy policy and security page.
- Show tracking/proof-of-delivery example (screenshot of delivery confirmation) - real product artifacts only.
- Date stamps, change log, "report an error" link.
- Human contact method (support email) and company details.
- Pair with TAS and IRS resources as outbound links (helps trust; reduces "thin affiliate" feel).

## 10. Competitor gap table

| Competitor | Strength | Gap we can beat |
|---|---|---|
| H&R Block (hrblock.com tax-dictionary / irs-notice-cp2000) | Brand authority, two ranking URLs | Page not readable (403); snippets suggest definitional content with a "get a pro" CTA, no letter, no mailing mechanics |
| SuperMoney (supermoney.com/cp2000-notice) | Clear sequence, FAQ, key takeaways, ~1,300 words | Vague deadlines ("timeframe provided"), no extension how-to, no addresses/fax, no sample letter, ads for loans/tax relief mid-article, last updated 2024 |
| Beancount.io guide (2026-04) | Examples (1099-NEC, crypto, gambling), timeline, penalties | No citations, no table, vague 20% ("generally"), unexplained 1040-X warning, missing TAS, embedded self-promo |
| getirshelp.com (Law Offices of Darrin T. Mish) | Law-firm authority, step-by-step | Unreadable body in fetch (huge page weight); law-firm lead-gen angle; likely no letter builder or mailing |
| Fiducial / Henssler / East Coast Tax (firm blogs) | Local-firm credibility | Generic, "call us" CTAs, little executable help |
| TaxGPT answer / TheTaxBook forum / 1099fire | Direct Q&A, conversational | Uncited, inconsistent (e.g. "CP2000 = amend vs answer" confusion), forum noise |
| irs.gov understanding-your-notice | Authoritative | No 30/60 days stated (found in tc652), no templates, no worked examples, dense; no execution help |
| Template clone sites ("Cp2000 Response Letter Template") | Match template queries | Scraped, outdated (2013 deadlines), untrustworthy; beatable with a current, cited, interactive version |

Our differentiators: (1) one page that states verified deadlines with IRS citations and explains the notice-date rule, (2) agree/partial/disagree decision helper, (3) package checklist (name/SSN/year on every page, photocopies not originals), (4) letter/statement generator, (5) mail/fax/upload routing using the notice's own address, (6) proof-of-delivery mailing, (7) clearly separates CP2000 from CP3219A/Form 5564 and the 90-day Tax Court clock (most competitors blur these).

## 11. Content gaps to verify before publishing
- Whether a CP2000 can be answered by phone (Letter 2531 page says phone responses may work; CP2000 not verified).
- Real processing timeframes after response (unverified).
- Scam-notice guidance: find an IRS source ("tax scams" pages) first.
- Current fax numbers: link to IRS page rather than copy the seven numbers (they can change).
- Pull volumes and SERP features (PAA, video, snippets) via a paid tool; this run could not capture literal PAA boxes. PAA-style questions above are derived from KeywordTool "questions" suggestions: when does irs send cp2000, are cp2000 auto generated, is cp2000 an audit, can you respond online, can i pay online, can turbotax help, how long does it take, where do i mail, what does cp2000 stand for, does it trigger an audit.

## 12. "Do NOT claim" list

- Do not say or imply MailMyPDF is a law firm, CPA, enrolled agent, or tax preparer; no legal or tax advice; no attorney-client relationship.
- Do not promise outcomes: no "get your CP2000 dismissed", "reduce your tax", "avoid penalties", "guaranteed accepted", "IRS approves".
- Do not say mailing with us extends or satisfies the deadline; only that we provide tracking/proof of mailing. Delivery speed claims only with data.
- Do not state an IRS phone number (AUR or otherwise) or a fixed processing time unless sourced; tell users to use the number on their notice.
- Do not call Form 5564 the CP2000 response form; do not call the follow-up "Letter 3219" (use CP3219-A).
- Do not claim a 30-day extension is standard for CP2000 (only verified for Letter 2531).
- Do not tell users to amend as their response, nor to ignore a notice; do not tell users whether they owe.
- Do not state the notice is wrong/in error ("many CP2000s are wrong") without a source; avoid "most".
- Do not use IRS logos/seal or imply IRS affiliation or endorsement; do not use "official" language.
- Do not fabricate reviewer credentials, testimonials, ratings, or customer counts.
- Do not present sample letters as legal templates that work in every case; label as examples to adapt.
- Do not collect SSNs/documents without stating handling, retention, and security accurately.
