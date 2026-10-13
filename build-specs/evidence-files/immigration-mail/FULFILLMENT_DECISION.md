# Immigration fulfillment decision

Date: 2026-10-12. Status: recommendation; no code changed. This builds on
`docs/workflows/cp2000/fulfillment-payments-decision.md` (2026-10-11) and changes it **for USCIS
packets only**. Fact ids refer to `_shared/uscis-response-core.evidence.json`.

## The constraints that decide it

| Constraint | Source | Consequence |
|---|---|---|
| Every page must be single-sided, 8.5×11 | `fact.single-sided-letter` (USCIS Tips, updated 2026-07-10) | Print simplex: sheets equal pages. This reverses the CP2000 duplex recommendation for this vertical. |
| USCIS must *receive* the response by the date on the notice; no extensions | `fact.receipt-not-postmark`, `fact.no-extensions` | A postmark proves nothing. Delivery speed and proof of delivery are required. |
| Everything in one package, with the original notice | `fact.all-at-once-with-original-notice` | Never split a response across mail pieces. A per-piece sheet limit is a hard constraint. |
| Typical packets run 25–150+ pages | Evidence-file packet estimates | Most packets exceed 6 sheets, and many exceed 47. |
| Some originals only the customer holds (sealed I-693, I-751 affidavits, passport photos, possibly the notice) | `fact.i751.affidavits-original`, `fact.i485.i693-with-filing`, OQ-01 | A **customer kit** channel is required. |
| Courier services can't deliver to P.O. boxes [VERIFY] | `fact.po-box-couriers` | P.O. box destinations get USPS classes only. |
| Some cases are answered online | `fact.online-rfe-response` | Provide an **upload-ready** channel, not just mail. |

## Providers (verified 2026-10-12)

| Provider | Fits USCIS packets | Key facts | Gaps to close (OQ-P04) |
|---|---|---|---|
| **Docsmit** | ≤47 sheets (flat) / ≤50 (Priority letter) | API: Priority Mail, **Priority with Signature**, Certified + ERR, Express listed in pricing. `sided=1` is the default. A **Certification PDF** contains the mailed copy, tracking and USPS proof of delivery. Tracksmit sandbox. Pricing: Priority with Signature $16.20, Express $31.95, Certified + ERR $10.30, $0.10/page. | Delivery webhooks marked "coming soon", so poll `GET /messages/sent`. Security report and retention defaults unknown. Express not in the API sendType list. |
| **LetterStream** | Certified flat ≤75 sheets; **>75 auto-boxed** (Priority Certified) | Certified + ERR (must be chosen at mailing). Simplex example: 75 pages $25.82. API approval required; test mode; callbacks every 4 hours; **Document Purge**; HIPAA claim. | Single-sided API parameter, box pricing, SOC 2 report, delivery-time SLAs. |
| **Lob** (current) | ≤6 sheets certified; ≤60 sheets first-class flat | Certified/Registered are first-class only; flats are first-class. 90-day retention. SOC 2 Type 2 / HIPAA claims. | Certified flats appear unsupported (confirm with Lob). First-class flats have no delivery proof, so they are **not allowed** for USCIS deadline packets. |
| Click2Mail / PostGrid / Mailform | — | Click2Mail support page was blocked by the fetch tool; PostGrid caps envelopes at 5 sheets and says to contact sales for certified mail | Not recommended without a sales confirmation. |

## Decision

1. **Add a provider-agnostic router** (`eng.fulfillment-router`) to `packages/fulfillment`. Keep Lob for the rest of MailMyPDF.
2. **Up to 47 sheets → Docsmit, Priority Mail with Signature** (default). Switch to **Priority Mail Express** when urgency is red. Certified + ERR is the budget option.
3. **48–75 sheets → LetterStream Certified Flat + ERR. Over 75 sheets → LetterStream box** (auto Priority Certified).
4. **Lob only for responses of 6 sheets or fewer** (rare) and never for packets without delivery proof.
5. **Originals required → customer kit:**
   - The assembled packet is printed and shipped to the customer, or offered as a free download.
   - Placeholder pages mark where each original goes.
   - The customer mails it and enters their tracking number.
6. **Online-eligible → upload-ready files** (merged and per-exhibit PDFs). No mailing.
7. **Proof record:**
   - packet SHA-256
   - provider order id
   - USPS tracking number and delivery event
   - the Docsmit Certification PDF or LetterStream ERR, when available

## Pricing changes (proposal)

Add the classes `priority_signature`, `priority_express`, `certified_flat_large` and
`customer_kit_print_ship` to `packages/pricing` (`MailClass`, `PRICING_KEY_MAP`, `MAIL_CLASS_PRICES`) and
to `packages/fulfillment` `MailingClass`.

Customer prices proposed in the evidence files:

| Class | Price |
|---|---|
| Priority with Signature | $29.95 |
| Express | $49.95 |
| Certified + ERR (large flat) | $24.95 |
| Kit print and ship | $19.95 |
| Download only | $0 |

Validate margins against real invoices before launch.

## Repo gaps found

- `packages/packet-builder/src/exhibit-index.ts` labels exhibits with `String.fromCharCode(65 + index)`, so
  exhibit 27 becomes `[`. Continue as AA, AB, … (DG-15).
- `CorrespondencePacketPlan.mailingClass` only allows `standard | certified | registered`.
- The CP2000 decision's `double_sided=true` must not be applied to immigration packets (DG-05).

## Before launch (no live mail in tests)

Make one live mailing per class to a staff P.O. box and a staff street address. Record delivery
time, the proof artifacts and the real cost. Test mode at Lob and Tracksmit cannot validate delivery
proof.
