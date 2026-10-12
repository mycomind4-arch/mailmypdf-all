# Top 5 immigration mail workflows — selection

Date: 2026-10-12.

**Data sources:**
- DataForSEO US volumes via SEOmatic. Treat these as relative: the trend arrays the vendor returned
  were 2018–2021 snapshots.
- Google Trends, Jul–Oct 2026.
- Google autocomplete via KeywordTool.io (keyword strings only).
- USCIS primary sources, cited in each evidence file.

## Scoring

A workflow ranks high when it scores well on all six of:
- search demand
- share of self-filers (a DIY buyer exists)
- dependence on mail (the response goes on paper to the notice address)
- urgency and willingness to pay
- reuse of shared engines
- a legal risk that can be managed with guardrails

| Rank | Workflow | Demand signals (US monthly) | Why it converts | Main risk and how it is handled |
|---|---|---|---|---|
| 1 | **I-485 RFE response** | request for evidence 720 · uscis request for evidence 590 · i-485 rfe 260 · rfe response 170 (CPC $11.95) · Trends: i-485 rfe 40 vs h1b rfe 58 | Largest consumer RFE intent. Paper filers answer by mail. Since PA-2026-05 response windows are shorter and RFEs are not guaranteed. It is the hub that combines the I-864, civil-document and translation modules. | Criminal, status, public-charge and medical items: escalation gate and customer kit |
| 2 | **I-864 Affidavit of Support RFE** | i-864a 4,400 (CPC $2.84) · joint sponsor i-864 210 · i-864 rfe 20 | Reported as the most common I-485 RFE trigger. Needs math, a new 08/24/26 form, and ink signatures from several sponsors. The old edition has been rejected since 2026-10-01, which creates new RFEs. | NVC (consular) notices are routed away; sponsors' contract obligations are disclosed before signing |
| 3 | **I-130 RFE response** | request for initial evidence 5,400 (CPC $5.45, transactional) · bona fide marriage evidence 140 · i-130 rfe 50 | Captures the "Request for Initial Evidence Was Sent" status moment. The work is curating civil documents and marriage evidence, which is in scope. | Heightened standards (245(e), 5-year rule) get a strong referral; 204(c) is organize-only; DNA is never mailed |
| 4 | **I-751 RFE response** | i-751 evidence 390 · i-751 rfe 170 | Couples file for themselves. A large and growing pending inventory (secondary source: ~339,830 in FY2026 Q3). The evidence spans years; the timeline engine is the product. | Original affidavits go through the customer kit; waivers get a referral; abuse cases get safe-address mode |
| 5 | **NOID response (family-based)** | notice of intent to deny 390 (CPC $3.84, transactional) · uscis noid 140 · noid immigration 110 | Highest urgency (30 days at most, no extensions) and highest price point ($99.99 profile). Also serves attorneys who need fast assembly and proof of delivery. | Referral-first advisory, factual responses only, organize-only for fraud, asylum NOIDs excluded |

## Considered and excluded (for now)

| Candidate | Signal | Reason excluded | Path back in |
|---|---|---|---|
| H-1B RFE | Highest Trends interest (58); h1b rfe 480 | The petitioner is an employer and nearly always has counsel, so there is no DIY buyer | B2B "attorney assembly + proof" tier on the NOID/RFE engines |
| I-693 medical RFE | i-693 rfe 1,300 | The response is a civil surgeon's original sealed envelope, which print-and-mail cannot produce | Kit-only product once customer-kit mode exists |
| N-400 / N-14 request | form n-14 480 · n-14 uscis 110 | Strong candidate; many N-400s are filed online, so mail dependence is lower | **Rank 6.** Next file to write; same core |
| EB-1 / NIW RFE | niw rfe 170 (CPC $11.73) · eb1 rfe 50 | Mostly attorney-led; legal argument on merits | Attorney assembly tier |
| Asylum NOID | autocomplete only | Different regulations (PA-2026-05 n.5); high harm if wrong | Not planned |

## Catalog hygiene found while selecting

- `immigration-mail/config.ts` lists `h-1b-rfe-response` twice in `featured`.
- Near-duplicate canonical ids aim at the same search intent:
  - `notice-of-intent-to-deny-response` and `uscis-notice-of-intent-response`
  - `rfe-cover-letter`, `rfe-response-letter`, `request-for-evidence-response` and `uscis-rfe-response`

  Consolidate them as reviewed aliases instead of building each one, per `context/PROBLEM_TO_WORKFLOW.md`.
- About 46 `build-specs/specifications/workflows/*.spec.json` files for immigration-mail are placeholders
  (`"prompt": "Extract ID"`) with unsourced volumes such as `"searchVolume": 3200, "searchVolumeSource": "Market Research"`.
  They should not feed the factory.
