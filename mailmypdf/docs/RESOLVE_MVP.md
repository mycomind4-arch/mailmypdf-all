# Resolve MVP

Resolve is layered onto the existing MailMyPDF workflow runtime. It reuses `workflow_cases` as the matter, `secure_documents`/`case_documents` for files, and the existing MailMyPDF mailing preparation and approval path. It does not create a second document vault or workflow engine.

## Current vertical slices

`security-deposit-recovery` supports:

1. `find_resolution_workflow` discovers the workflow.
2. `create_matter` with `workflow_id=security-deposit-recovery` and `section_id=resolve` creates an owner-scoped matter.
3. `add_evidence` records structured facts and optional existing secure documents.
4. `get_matter`, `advance_matter`, and `list_next_actions` expose state, missing facts, deadlines, actions, and outcomes for debugging and UI use.
5. `preview_action` creates an exact demand-letter preview.
6. `approve_action` records approval for that exact preview.
7. `execute_action` calls the MailMyPDF provider to prepare the exact mailing. It intentionally stops before payment and physical submission; the existing explicit review/payment/send tools remain the final irreversible boundary.

`billing-error-dispute` uses the same state machine and provider boundary. Its required facts are the consumer and merchant postal identities, disputed amount, and transaction date; its evidence vocabulary includes billing statements, receipts, contracts, cancellation proof, and correspondence.

The migration is `20261003090000_resolve_mvp.sql`. All Resolve rows are owner-scoped with RLS and composite matter-owner foreign keys. Action previews are idempotent by owner and retry key.

## Example fact keys

`tenant_name`, `tenant_address`, `tenant_city`, `tenant_state`, `tenant_postal`, `landlord_name`, `landlord_address`, `landlord_city`, `landlord_state`, `landlord_postal`, `deposit_amount_cents`, and `move_out_date`.

## Known gaps

- The first provider prepares a MailMyPDF order but does not yet bridge Resolve outcomes to carrier webhooks/tracking.
- Jurisdiction-specific deposit deadlines and demand language are not yet modeled; the workflow uses conservative generic language and makes no legal conclusion.
- Admin UI is currently the authenticated matter snapshot and structured action/outcome records; a dedicated dashboard is a follow-up.
