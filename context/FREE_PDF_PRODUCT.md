# MailMyPDF — free PDF-only migration (2026-11-29)

Owner decision: remove Stripe and Lob from the customer product, retain document analysis, response drafting and guided workflows, and deliver only downloadable PDFs without charge. Require a verified account for demand measurement; SEO descriptions stay public. No paid infrastructure or paid AI fallback.

## Verified source findings
- Canonical repository: mailmypdf-all; active host mailmypdf/; shared packages/workflows and packages/ai; keep @mailmypdf/step-workflow rather than recreating verticals.
- mailmypdf/src/lib/secure-core/ai-gateway.server.ts hardcodes Anthropic and Claude Sonnet 5; document disclosure accepts verified PDF bytes, writes an audit event and rechecks ownership, malware and retention before transmission.
- case-approval.server.ts already assembles reviewed packets and validates exact hash, page counts and attachment manifest, but also computes mailing quotes and requires mailing class/recipient.
- workflow-runtime-host.server.ts and packages/workflows/src/matter-runtime-{server,client}.ts still wire checkout. Removal is cross-cutting across legacy web/MCP endpoints, UI, deployment configuration, webhook and background work.
- mailmypdf/package.json includes Stripe packages and builds pricing/fulfillment packages. Do not remove dependencies until imports and callers are migrated.
- Existing context/WORKFLOW_UI_STANDARD.md is preserved for layout and validation; the final Mail step becomes Download, and mailing prerequisites are replaced by reviewed-PDF prerequisites.

## Implementation sequence and acceptance
1. Introduce a shared authenticated PDF-only terminal action. Reuse secure owned-document assembly, exact approval, stale-draft and clean attachment gates. Remove price, mailing class, sender/recipient-as-mailing prerequisites (retain addresses if actually needed in letter content). Return application/pdf with fixed safe attachment name, no-store, nosniff; reject foreign cases, stale approvals and altered bytes. No order or provider writes. Add regressions, inspect resulting PDFs.
2. Switch the shared step-workflow UI and all executable workflow/MCP surfaces to Review -> Download. Keep individualized workflows, required facts and source validation. Remove pay/mail/track CTAs. Public copy: free PDF preparation, no submission to agency or court. No live service claims until deployment.
3. Remove Stripe/Lob SDK initialization, live endpoints, new checkout/order writes, fulfillment workers, provider-facing MCP tools, new mailing quote UI and provider-required deployment secrets. Legacy paid orders/receipts remain read-only and reconciled separately; do not automatically cancel/refund/fulfill old transactions. Verify direct calls cannot create new checkout or mailing actions, including webhooks and scheduled jobs. Preserve history; no destructive database migration.
4. Replace paid Anthropic gateway with Cloudflare Workers AI server binding on verified Workers Free plan. The existing PDF media contract is not a raw-PDF interface for text models: use bounded, safe extraction of text from verified PDF; scanned PDFs require explicitly tested OCR/rendering path, or user-supplied text. Do not send unsupported raw PDF base64 to a text model. Preserve case ownership, disclosure audit (actual model), consent, untrusted-data prompt framing, typed output validation, no content logs, source spans, and human review. No fabricated deadlines or facts; use authoritative rule sources. Start benchmarking Gemma 4 26B, GLM 4.7 Flash and GPT-OSS 20B. No automatic paid fallback. Cloudflare free-plan quota 10,000 neurons/day, shared at account scope; enforce per-account rate limits and an atomic global daily cap before calls. Stop on quota/plan errors. Use deterministic manual mode when AI unavailable. Test real inference with synthetic notices only, verify account plan and pricing before enablement.
5. Preserve account registration, verified ownership and minimal usage events (workflow ID, event type, account ID, timestamp, dedup ID; no document text or personal case contents). Restrict owner reporting; record actual completions and PDF downloads, not model guesses.
6. Run shared execution guard, focused tests, full workspace type/build/tests, authenticated PDF download and legacy-mutation denial smoke; inspect synthetic notice/draft/packet. Public deploy only after verified checks and separate deployment authorization as required by repository policy. No paid purchases or live mail/payment canaries.

## References checked 2026-11-29
https://developers.cloudflare.com/workers-ai/platform/pricing/
https://developers.cloudflare.com/changelog/post/2026-07-28-models-require-workers-paid/
https://developers.cloudflare.com/workers-ai/models/gemma-4-26b-a4b-it/
https://developers.cloudflare.com/workers-ai/models/glm-4.7-flash/
https://developers.cloudflare.com/workers-ai/models/gpt-oss-20b/
https://developers.cloudflare.com/workers-ai/platform/data-usage/

Status: owner policy recorded; runtime conversion, live account access, AI benchmark, full build and production deployment are NOT verified. This is a migration specification, not a claim of completed removal.
