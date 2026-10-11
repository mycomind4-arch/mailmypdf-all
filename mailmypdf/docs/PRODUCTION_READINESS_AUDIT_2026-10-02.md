# MailMyPDF production-readiness audit

Date: 2026-10-02  
Scope: unauthenticated public surface, authenticated workspace/admin surface, payment and mailing boundaries, scheduled work, MCP, storage, and launch verification.

## Decision

**64/100 — risky; do not open for general production traffic yet.**

The application has strong server-side boundaries and the complete local test suites pass, but the release is not yet independently verified against the production Cloudflare, Supabase, Stripe, Lob, Resend, scanner, and scheduled-job configuration. The repository typecheck is also not clean.

## Evidence checked

- 675 JavaScript tests: **675 passed**.
- 328 TypeScript tests: **328 passed**.
- `git diff --check`: passed.
- Local public route smoke checks: homepage, templates, writer, ecosystem, help, security, and proof-of-mailing rendered successfully.
- Local authenticated workspace: dashboard/workflows rendered with the authenticated sidebar, workflow search, family navigation, and readiness labels.
- Unauthenticated internal job request: `401`.
- Unauthenticated detailed health request: `401`.
- Unauthenticated Lob webhook submission without a signature: rejected.
- Server-side tests cover ownership, admin role checks, RLS boundaries, approval hashes, provider idempotency, webhook verification, document scanning, prompt-injection framing, and connector action gates.

## Changes made during this audit

- Added durable scheduled-mail processing to the Cloudflare Worker cron dispatch.
- Updated deploy and launch-runbook messaging to include scheduled mail.
- Regenerated the workflow inventory from the canonical 449-workflow registry.
- Updated the workflow registry test for the intentionally added probate and family-trust workflows.
- Aligned the ChatGPT MCP marketing test with the canonical `/api/mcp` endpoint.
- Restored an explicit conversational safety boundary distinguishing checkout from payment and mailing.
- Strengthened production preflight to require both encryption master keys and reject the local checkout bypass during live preflight.

## Blockers before public launch

1. Run the live production preflight with the exact production Supabase project and verify all required secrets, migrations, private storage buckets, malware scanner health, live Stripe keys/webhook, Lob webhook, Resend sender, and job secrets.
2. Configure and manually verify Cloudflare Worker cron plus GitHub secure-core jobs in the deployed environment. Code now dispatches proof, publication, and scheduled-mail processors every five minutes.
3. Run a staging-only Stripe test → fulfillment → Lob test flow, including duplicate webhook delivery, provider retry, delivery evidence, and recovery from a failed Lob submission.
4. Resolve the repository typecheck failures. Current failures include missing workspace design-system declarations plus existing route, scheduled-mail, connector-reconciliation, PDF byte-array, and generic response typing errors.
5. Add bot/abuse protection to anonymous upload/order creation before public marketing traffic. Current rate limiting is present, but CAPTCHA or equivalent abuse friction is not.
6. Add external alerting for payment webhook failures, Lob failures, scanner failures, scheduled-job failures, and stale provider submissions.

## High-value hardening still recommended

- Return explicit `405` JSON responses for unsupported methods on API/webhook routes instead of allowing an HTML application-shell fallback.
- Add browser E2E coverage with a clean unauthenticated context and a seeded staging account. The current browser evidence used an authenticated local session, so it does not prove fresh-session redirect behavior across every protected route.
- Keep catalog workflows visibly labeled as unavailable until their runtime binding is certified; the workspace currently exposes 449 workflows, with readiness labels distinguishing executable from catalog-only entries.
- Add a rollback drill covering the application build, database migrations, Worker version, and scheduled-job secrets.

## Strengths

- Payment and mailing are separated by explicit approval, payment, and fulfillment gates.
- Stripe and Lob webhook paths verify signatures and deduplicate external events.
- Document access is owner-bound, scan-gated, hash-bound, and backed by private storage.
- Admin functions require server-verified roles rather than client metadata.
- MCP tools separate preparation, approval, checkout, payment, and mailing, with idempotency and explicit user confirmation.
- Scheduled mailing is now included in the authoritative Worker cron path.

## Next launch sequence

1. Fix typecheck errors and add unsupported-method API responses.
2. Configure staging secrets and run the full provider E2E flow.
3. Verify production migrations, cron schedules, alerts, and rollback.
4. Run fresh-session browser QA at desktop and mobile breakpoints.
5. Re-run this audit and promote only after the blockers are closed.
