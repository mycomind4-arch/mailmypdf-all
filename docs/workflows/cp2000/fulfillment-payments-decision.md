# CP2000 Fulfillment and Payments Decision

Date: 2026-10-11. Status: recommendation, no code changed. Not legal or tax advice.
Facts marked **[UNVERIFIED]** could not be confirmed from a primary source; verify before building on them.

## 0. Recommendation (one answer)

| Item | Decision |
|---|---|
| Primary provider | **Lob** (already integrated: `packages/fulfillment/src/lob-provider.ts`, `mailmypdf/src/lib/lob.server.ts`) |
| Fallback provider | **PostGrid**, only after sales confirms certified + electronic return receipt via API **[UNVERIFIED]**; Click2Mail is the manual-ops backstop |
| Default mail class | **Certified Mail + Electronic Return Receipt** (`certified_return_receipt`), pre-selected, with standard first-class (already included in the $69.99 base) as an explicit downgrade |
| Customer price | Base $69.99 unchanged (8 pages + standard mail). Certified +$14.95. **Certified + ERR +$19.95 (recommended)**. Extra pages stay $0.40 |
| Checkout | Stripe **Checkout Session (hosted)**, created only after packet approval (existing `approved-checkout.ts` flow) |
| Biggest repo fixes | Add `certified_return_receipt` as a first-class priced class; set `double_sided=true`; fix stale per-page Lob cost; add `checkout.session.expired` and `charge.dispute.*` webhook handling; add Stripe Tax |

## 1. Audit: what exists

### 1.1 Reusable as-is
- **Approval-bound order creation.** `packages/payment-fulfillment/src/approved-checkout.ts:148-245` re-hashes the PDF against `packetSha256`, recounts pages, creates exactly one order per `approvalId` with a conflict-reload path. Hash is validated at `:119`, identity at `:103-116`.
- **Idempotent checkout session.** `approved-checkout.ts:252-349`: reuses an open session, releases expired ones by compare-and-set, and uses `idempotencyKey: workflow_checkout_${approvalId}` (`:320`). Losing concurrent sessions are expired (`:336`). `stripe-adapter.ts:78-93` passes the key through.
- **Payment gate.** `mailmypdf/src/routes/api/public/payments/webhook.ts`: signature verified via `constructEvent` (`stripe-adapter.ts:191`); handles `checkout.session.completed` and `async_payment_succeeded` (`webhook.ts:580-581`) and defers when `payment_status` is not settled (`:170-175`); event dedupe through `order_events.external_id` (`:122-157`); amount must equal `approved_price_cents` for any approval-bound order (`:339-368`); draft-to-paid is a conditional update (`:370-390`).
- **Mail gate.** `lob.server.ts:413-470` `submitOrderToLob`: skips if `lob_letter_id` set (`:426`), requires a submittable state, runs `assertApprovedOrderIntegrity` immediately before issuing the signed URL (`:439-441`), and sends `Idempotency-Key: order_${orderId}`. `lob_letter_id` is claimed with a null-guarded update (`:482-498`). Auto-submit follows payment in `webhook.ts:~425-440`. So the chain approval, then payment, then mail is enforced in code.
- **Lob webhook.** HMAC verify with timestamp tolerance (`lob-provider.ts:282-330`, `lob.server.ts:173-201`); certified events normalized via the `letter.certified.` prefix (`lob.server.ts:213-216`); reconciliation job (`:758`); refund path in the state machine (`order-state-machine.ts`) plus `charge.refunded`/`refund.*` handling (`webhook.ts:590-592`, `:475-550`).
- **Provider-confirmed send time.** `fulfillment-event.ts:42-98` never promotes `occurredAt` to `actualSentAt` (important for the CP2000 30-day clock).
- **Address verification.** `address-verification.ts:101-289` Lob verifier, fails closed on `undeliverable`.
- **Pricing engine.** `calculateQuote` (`pricing/src/index.ts:~1170-1260`) with the `cp2000-response` profile at $69.99, ADVANCED band, 8 included pages, standard mail included (`index.ts:381-385`). Quote snapshot and `quotesMatch` exist (`:1285`). Batch discount in `batch-pricing.ts:10-65` is unrelated to CP2000.

### 1.2 Gaps (cite file:line)
1. **Return receipt is not a priced class.** `pricing/index.ts:34` has `certified_return_receipt` in `MailType`, but `MailClass` (`:36`) and `PRICING_KEY_MAP` (`:179`) collapse it to `certified`. `approved-checkout.ts:20` and `fulfillment/src/index.ts:3` (`MailingClass`) omit it. Only `lob-provider.ts:7` and `lob.server.ts:57` know it.
2. **Cost model is stale or incomplete.** `FULFILLMENT_COSTS` (`pricing/index.ts:226-232`): certified 695 matches Lob's add-on fee, but it excludes the base letter ($0.86-1.06) and ERR ($2.91). `extraPageCostCents: 5` is below Lob's $0.08-0.10/page. `estimateMargin` (`:1304-1305`) ignores the over-6-sheets fee ($2.495). `MAIL_CLASS_PRICES.certified` ($9.95 surcharge, `:237`) has a $3.00 margin built on the add-on only.
3. **Lob letters are single-sided.** `lob-provider.ts:136` and `lob-adapter.ts` set `double_sided=false`. Lob charges a $2.495 "over 6 sheets" fee, which single-sided hits at 7+ pages and duplex only above 12 pages.
4. **No `send_date`.** `lob-provider.ts:132-143` sets none, so there is no cancellation grace window for post-payment refunds. The Lob cancellation window is **[UNVERIFIED]**.
5. **Webhook coverage.** `webhook.ts:579-595` has no `checkout.session.expired`, `charge.dispute.created/closed`, or `radar.early_fraud_warning.created`. Expired sessions are handled lazily by `ensureApprovalCheckoutSession`.
6. **No tax.** `stripe-adapter.ts:78-93` has no `automatic_tax`, `receipt_email`, or `payment_intent_data.metadata`. The `StripeCheckoutGateway.create` interface (`approved-checkout.ts:83-92`) cannot carry them either.
7. **No PO-box or IRS-address policy.** Only the credit-bureau addresses are hard-coded (`workflow-runtime.ts:445-447`). Nothing checks the CP2000 recipient against the address printed on the notice.
8. **Lob cost capture.** `recordLobCost` (`lob.server.ts:932`) exists; confirm it is called with the actual per-piece price from the Lob response **[UNVERIFIED that it is wired]**.
9. **Two parallel Lob adapters** (`lob-provider.ts` and `mailmypdf/src/lib/lob.server.ts` / `providers/adapters/lob-adapter.ts`) duplicate create/verify logic. Drift risk, so converge on the package.

## 2. Provider research (as of 2026-10-11)

### 2.1 USPS baseline (effective July 12, 2026)
- Certified Mail fee $5.55, Electronic Return Receipt $2.91, FCM 1 oz letter $0.82 (source: LetterStream summary of the USPS change, https://www.letterstream.com/?p=36618). Green-card return receipt (PS 3811) was $4.40 in Jan 2026 (https://www.postgrid.com/usps-certified-mail-costs-rates/); I did not find the post-July figure. Primary source to check: https://www.usps.com/business/prices.htm.

### 2.2 Lob (primary)
- **Letter pricing tiers**, post-July 12, 2026: Developer $0 monthly, B&W first-class letter $1.060, extra B&W page $0.10; Startup (from $260/mo) $0.890 and $0.09; Growth (from $550/mo) $0.860 and $0.08. Color first-class $1.22 / $0.93 / $0.89. Over-6-sheets fee $2.495. Source: https://help.lob.com/print-and-mail/ready-to-get-started/pricing-details and https://www.lob.com/pricing/print-mail. A small rise is scheduled 11/01/2026 on the same page. Whether the first page is included in the base price is my inference **[UNVERIFIED]**.
- **Certified add-ons** (all tiers): Certified $6.95; ERR $2.91; Certified + ERR $9.86; Registered $24.50 (first class only). Same pricing-details page. These are added to the letter price. Lob says it adds no fee when USPS rates rise beyond the postage pass-through.
- **API.** `extra_service` accepts `certified`, `certified_return_receipt`, `registered` (the Lob help page spells the parameter `extra_services`; the repo uses `extra_service`, verify in the API reference https://docs.lob.com, which I could not fetch). Domestic only, first class only. Source: https://help.lob.com/print-and-mail/building-a-mail-strategy/mailing-classes-and-postage/certified-mail-or-registered-mail.
- **Tracking.** Certified pieces get a carrier tracking number immediately or up to 3 days later, and standard scan events (Mailed, In Transit, In Local Area, Processed for Delivery, Delivered, Re-routed, Returned to Sender). Webhooks cover in_transit, in_local_area, processed_for_delivery, re-routed, delivered, returned_to_sender; Received and In Production have no webhook. Source: https://help.lob.com/print-and-mail/getting-data-and-results/tracking-your-mail. The repo's `letter.certified.*` prefix handling (`lob.server.ts:213`) should be verified against real event ids.
- **ERR delivery.** The signature PDF is obtained from usps.com with the certified tracking number or via the "Return Receipt Email" option; it is not obviously pushed to us via API **[UNVERIFIED]**. Plan on storing the tracking number and fetching or emailing the receipt, which is an ops step to design.
- **PO boxes.** Lob's blog says certified mail can go to a PO Box (https://www.lob.com/blog/what-is-certified-mail via search snippet; the fetched page did not repeat it). USPS practice is a notice slip and a signature at the retail counter, from general knowledge **[UNVERIFIED]**; DMM 503/508 not confirmed. Do a single live test mailing to a real PO box before launch.
- **Address verification.** US: $0.05 per verification (Developer), $0.025 (Startup, 1,000 for $25/mo), $0.009 (Growth). https://www.lob.com/pricing/print-mail.
- **Webhooks and signing.** Repo verifies `lob-signature` + `lob-signature-timestamp`. Idempotency header: used by the repo; Lob's documented retention window not confirmed **[UNVERIFIED]**.
- **Test vs live keys.** Separate environments; test mode renders proofs, prints and mails nothing, and incurs no charge, and test pieces get no tracking events. So certified tracking and ERR cannot be validated in test mode. Source: https://help.lob.com/account-management/api-keys.
- **Compliance.** Claims annual SOC 2 Type 2 and HIPAA (BAA available). Request the current report. https://www.lob.com/security.

### 2.3 Alternatives
| Provider | Certified + ERR via API | Price evidence | Webhooks | Compliance | Verdict |
|---|---|---|---|---|---|
| **PostGrid** | "Yes, contact sales"; self-serve not confirmed **[UNVERIFIED]** | No public rate card; marketing page shows USPS-based scenarios only (certified + ERR 1 oz online $8.86 at Jan 2026 rates) https://www.postgrid.com/usps-certified-mail-costs-rates/ | Documented in API guide, event list not seen | Pages say SOC 2 Type II; an old (2021) support article says audit in progress. Ask for the report | Best fallback if sales confirms certified API |
| **Click2Mail** | API supports certified and ERR (ordered at submission, cannot be added after) https://blog.click2mail.com/category/api/ | Calculator only, opaque | Not found **[UNVERIFIED]** | Not checked | Ops backstop (polling), longer scan retention is a plus |
| **Stannp** | Not found | US price not found | n/a | n/a | Reject for this use |
| **Docsmit** | Certified-focused with electronic return receipts, API listed | No verified price ($0.95 on Capterra is unexplained) | Not verified | Not checked | Possible niche fallback, needs sales call |
| **Direct USPS** (PS 3800 + ERR or PS 3811 green card) | n/a | $5.55 + $2.91 + $0.82 = ~$9.28 plus extra ounces, plus our print and labor | USPS Tracking only | n/a | Manual contingency only, not an API path |
LetterStream benchmark for a full certified send: from $8.63, with ERR from $11.54 (July 2026) https://www.letterstream.com/?p=36618. That is slightly cheaper than Lob Developer for 1-page letters (Lob $10.92) but not an API we have integrated.

### 2.4 Reliability and address caveats
- CP2000 replies go to the address printed on the notice (often a PO box or an IRS service center). Rules: (a) the mailing address must be user-confirmed from the notice, not inferred; (b) Lob address verification must not hard-block an IRS address; treat `undeliverable` as a warning requiring explicit user confirmation, not silent send; (c) first-class and certified to a PO box are generally allowed, but private delivery services cannot deliver to PO boxes (general knowledge, **[UNVERIFIED]**).
- Timeliness: certified mail postmark evidence matters for deadlines (IRC section 7502, confirm with counsel). The sent timestamp must come from the provider scan, which `fulfillment-event.ts` already enforces.

## 3. Mail-class default and why
- **Default: Certified + ERR.** CP2000 has a response deadline and the taxpayer needs proof of timely mailing and receipt. Cost is $9.86 at Lob against a $19.95 price. Standard first class remains included in the base price for users who decline.
- Do not default to Registered: $24.50 cost, only first-class, rarely useful here.
- Certified without ERR is the middle option at +$14.95.

## 4. Stripe design

### 4.1 Checkout Session vs Payment Element
Keep **hosted Checkout Session**. The repo already has a CAS-bound, idempotent session lifecycle (`approved-checkout.ts:252-349`) and webhook with amount check. Hosted Checkout gives SCA/3DS, Link, wallets, receipts and Tax with little code. Payment Element only pays off if we need an in-page embedded flow; it would duplicate session-binding logic. Checkout is included at no extra charge on standard pricing. Source: https://stripe.com/pricing.

### 4.2 Pricing (flat tiers, one line item)
- Base $69.99 (8 pages incl., standard mail included), +$0.40/extra response page, +$0.25/supporting page (existing profile defaults, `pricing/index.ts:316-317`).
- Mail upsell shown on the approval screen, before checkout, as part of the approved total (`expected_total_cents` is already bound to the packet hash in the approve call).
- Charge only after `approve` returns an immutable `approvalId` + `packetSha256`. If the user changes the packet or mail class, a new approval is needed and the old session expires (existing behavior).

### 4.3 Tax
Use Stripe Tax on the Checkout Session (`automatic_tax: {enabled: true}`, `customer_update`/billing address collection). Cost: 0.5% per transaction where registered (no-code), or $0.50 per transaction via API integration. https://stripe.com/pricing. Whether document-preparation and mailing services are taxable depends on state; choose a tax code and registrations with an accountant **[UNVERIFIED]**. Prices stay tax-exclusive; the webhook amount check must then compare against `amount_subtotal` (or approved price plus tax), not `amount_total`. This is a required change at `webhook.ts:343-347`.

### 4.4 Receipts
Stripe email receipt (`payment_intent_data.receipt_email`) plus the existing `sendPaymentConfirmationEmail` showing packet sha256 prefix, mail class and page count.

### 4.5 Refund policy relative to mail already sent
- Before Lob submission: full refund, automatic.
- After Lob submission but before USPS pickup: refund minus nothing if Lob cancel succeeds (window **[UNVERIFIED]**); recommend adding `send_date` of about now+24h so a cancel path exists. Cost: up to 24h delay vs. the 30-day clock; make it opt-in "send immediately" if the deadline is close.
- After mailed: mail and analysis are not refundable, except fulfillment failures (misprint, returned for our address error, lost): re-mail free, or full refund.
- Stripe does not return the original processing fee on refunds (https://stripe.com/pricing), so every refund costs about 2.9% + $0.30.

### 4.6 Idempotency keys
- Checkout create: `workflow_checkout_${approvalId}` (exists).
- Lob create: `order_${orderId}` (exists). Recommend `order_${orderId}_${packetSha256.slice(0,12)}` so a re-approved packet cannot collide.
- Refunds: `refund_${orderId}_${reason}`.
- Webhook dedupe: Stripe `event.id` stored in `order_events` (exists) and a Lob event id (`providerEventId`, `fulfillment-event.ts:15`).

### 4.7 Webhook events to rely on
`checkout.session.completed` (check `payment_status === "paid"`), `checkout.session.async_payment_succeeded`, `checkout.session.async_payment_failed`, `checkout.session.expired` (add), `charge.refunded` (exists), `charge.dispute.created` and `charge.dispute.closed` (add), `radar.early_fraud_warning.created` (optional). Never fulfill on the redirect to `success_url`.

### 4.8 Pass-through of Lob cost
Do not itemize Lob cost to the customer. Show "Certified Mail with electronic return receipt" as a fixed line. Record real cost per order with `recordLobCost` (`lob.server.ts:932`) and review margin monthly; reprice when Lob or USPS moves (next: 11/01/2026 Lob increase of about $0.006/letter).

### 4.9 Fraud and disputes
- Fee: $15 per dispute, plus the disputed amount; $15 refunded on a won countered dispute (https://stripe.com/pricing). Smart Disputes costs 30% of recovered amount.
- Risk is low for an approved, tracked, signed-for letter. Evidence bundle: approval record (timestamp, IP, user id), packet sha256, Lob letter id, USPS tracking and ERR PDF, email receipt.
- Enable Radar defaults; require verified email; consider 3DS on first purchase above $50; block disposable emails.
- Refund proactively on "unauthorized" claims before a dispute is filed when mail has not been sent.

## 5. Margin table (Lob Developer tier, B&W, duplex, Stripe 2.9% + $0.30, AI cost $5.00 from `estimateMargin`, tax excluded)
Lob cost = $1.06 letter + $0.10 per extra page + add-on + $2.495 if sheets > 6 (pages > 12 duplex).

| Pages | Mail class | Price | Lob cost | Stripe fee | AI | Net | Margin |
|---|---|---|---|---|---|---|---|
| 8 | Standard (included) | $69.99 | $1.76 | $2.33 | $5.00 | $60.90 | 87% |
| 8 | Certified (+$14.95) | $84.94 | $8.71 | $2.76 | $5.00 | $68.47 | 81% |
| 8 | **Certified + ERR (+$19.95)** | $89.94 | $11.62 | $2.91 | $5.00 | $70.41 | 78% |
| 20 | Certified + ERR | $94.74 | $15.32 | $3.05 | $5.00 | $71.37 | 75% |
| 30 | Standard | $78.79 | $6.46 | $2.58 | $5.00 | $64.75 | 82% |
| 30 | Certified + ERR | $98.74 | $16.32 | $3.16 | $5.00 | $74.26 | 75% |

Lob cost by page count (duplex, Developer, B&W):

| Pages | Standard FC | Certified | Certified + ERR |
|---|---|---|---|
| 1 | $1.06 | $8.01 | $10.92 |
| 5 | $1.46 | $8.41 | $11.32 |
| 8 | $1.76 | $8.71 | $11.62 |
| 12 | $2.16 | $9.11 | $12.02 |
| 20 | $5.46 | $12.41 | $15.32 |
| 30 | $6.46 | $13.41 | $16.32 |

Single-sided at 8 pages adds $2.495 (standard $4.26), which is why `double_sided=true` matters. Startup tier saves about $0.17 on the letter and $0.01 per extra page at $260/month, so it only pays off above roughly 1,500 letters a month (my estimate). Stripe Tax would add about $0.45-0.50 per taxable order. Postage for very heavy letters beyond Lob's sheet fee is **[UNVERIFIED]**.

## 6. Exact adapter changes (no edits made now)
Pricing
- `packages/pricing/src/index.ts`: add `certified_return_receipt` to `MailClass`/`PricingKey`; add `returnReceiptCostCents: 291` and set certified+ERR cost to 986; update `FULFILLMENT_COSTS` (letter 106, extra page 10, over-6-sheets 249.5 -> store as 250 rounding or use mills); `MAIL_CLASS_PRICES`, `getMailPrice/Surcharge/Cost` (`:235-268`); `calculateQuote` mail branch (`:1196-1207`); `estimateMargin` (`:1304`) to include sheet fee and duplex; `PRICING_KEY_MAP` (`:179`); set cp2000 profile `availableMailServices` to include the new class (`:381`) and 1990 vs 2495 surcharge constants to $14.95 / $19.95.
- `packages/pricing/src/canonical-workflow-pricing.ts`: no change except re-exports if types are added.
- Update tests in `packages/pricing/tests/*.test.ts`.

Fulfillment
- `packages/fulfillment/src/index.ts:3`: extend `MailingClass`.
- `packages/fulfillment/src/lob-provider.ts`: `double_sided=true` (`:136`), optional `sendDate` input with `send_date` (`:132-143`), return `price` and `trackingEvents` if present, add `cancelLobLetter()`, map class to `extra_service`.
- `packages/fulfillment/src/mailing-order.ts`: no change; add an IRS-address confirmation flag in `metadata` and validation hook (`validateMailingOrderDraft`, `:23`).
- `packages/fulfillment/src/address-verification.ts`: add a "PO box / IRS notice address" warning path rather than failing closed for confirmed addresses.
- `packages/fulfillment/src/fulfillment-event.ts`: add `returnReceiptArtifactId` to `ProviderFulfillmentEvent`.

Payment
- `packages/payment-fulfillment/src/approved-checkout.ts`: `mailClass` union (`:20`); extend `StripeCheckoutGateway.create` (`:83-92`) with `automaticTax`, `receiptEmail`, `paymentIntentMetadata`.
- `packages/payment-fulfillment/src/saved-payment.ts`: no change.

App (mailmypdf/src)
- `providers/adapters/stripe-adapter.ts:78-93`: `automatic_tax`, `payment_intent_data`.
- `routes/api/public/payments/webhook.ts`: handle `checkout.session.expired`, `charge.dispute.*`; compare against approved subtotal if tax is on (`:343-347`).
- `lib/lob.server.ts`: converge on the package adapter, pass `double_sided`, capture and record price (`:932`), handle ERR PDF retrieval, handle `returned_to_sender` as refund/re-mail ticket.
- `lib/secure-core/workflow-runtime.ts`: mail-class assertion (`assertMailClass`) allows the new class; default to certified+ERR for `cp2000-response`.
- `lib/notice-response-workflow-client.ts:60-63`: UI types for the new class.
- Feature flags `isAutoSubmitEnabled`/`isLobEnabled` remain the live-mail kill switch.

## 7. Pre-launch checklist (needs the owner, not code)
1. Request the Lob SOC 2 Type 2 report and confirm the API parameter name and idempotency window in https://docs.lob.com.
2. One live certified + ERR test mailing to a real PO box (small real cost), confirm webhook event ids and ERR retrieval.
3. Confirm tax treatment with an accountant before enabling Stripe Tax.
4. Per project memory, have counsel review the CP2000 pack before activation.
5. Ask PostGrid sales about certified + ERR via API and its SOC 2 report before relying on it as fallback.
