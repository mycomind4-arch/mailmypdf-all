# MailMyPDF connector function audit — 2026-10-21 PDT

Target: the installed MailMyPDF ChatGPT app at `https://mailmypdf.mycomind4.workers.dev/api/mcp`, connected to the owner's account. The live Worker advertised 38 functions. `get_connector_readiness` was called separately for **each of the 38**. The table distinguishes actual live calls from readiness claims and local tests. A readiness result alone is not proof that a function succeeds.

| # | Function | Live result / limit |
| --- | --- | --- |
| 1 | `scan_recovery_candidates` | Readiness ready; no live scan because no user-supplied transactions. Local recovery scan tests pass. |
| 2 | `save_recovery_case` | Readiness ready; no live save because no user-approved candidate. Local save/idempotency tests pass. |
| 3 | `get_recovery_case` | Live nonexistent UUID returned “Recovery case not found,” after migration. |
| 4 | `list_recovery_cases` | **Failed before repair** with unavailable recovery storage; **passed after** migration, returning `{"cases":[],"externalActionsAuthorized":false}` and rendering the empty recovery widget. |
| 5 | `update_recovery_case` | Readiness ready; no live update without an owned case and event. Local revision/ownership tests pass. |
| 6 | `find_workflow` | Live success. |
| 7 | `get_workflow` | Live success. |
| 8 | `get_profile` | Live success after reconnecting OAuth. |
| 9 | `get_payment_readiness` | Live success: account ready, saved payment not ready, charging unauthorized. Readiness itself says `APPROVAL_REQUIRED`, a false negative for this read-only call. |
| 10 | `create_matter` | Live success: synthetic unpaid Public Records Request matter `09adb858-278b-4afe-aa2f-1e416932b0cb`. |
| 11 | `list_recent_matters` | Live success. |
| 12 | `get_matter` | Live success for the synthetic owned matter. |
| 13 | `get_workflow_state` | Live success; matter remains before facts. |
| 14 | `get_order_status` | Live “Order not found,” expected because no order was created. Readiness says `APPROVAL_REQUIRED` for a read-only lookup. |
| 15 | `get_document_status` | Live “Document not found on this matter” for a nonexistent UUID. Readiness blocked by scanner configuration. |
| 16 | `get_operation_status` | Live “Connector operation not found” for a nonexistent UUID. |
| 17 | `get_connector_readiness` | Live success for each advertised function. It incorrectly reported recovery case tools ready while their storage table was absent. |
| 18 | `ingest_direct_pdf` | Readiness blocked: malware scanner unavailable. No user file uploaded. |
| 19 | `prepare_conversational_letter` | Readiness ready; no live preparation without user-reviewed text and addresses. Mock-provider harness passed. |
| 20 | `prepare_direct_pdf_mail` | Readiness blocked by scanner; no clean owned PDF exists. |
| 21 | `list_saved_addresses` | Live success for sender and recipient lists. |
| 22 | `save_mailing_address` | Readiness ready; no live save without verified owned order/address evidence. Local owner/verification tests pass. |
| 23 | `archive_mailing_address` | Readiness ready; no live archive without a saved entry and user confirmation. Local tests pass. |
| 24 | `get_mailing_context` | Live success. |
| 25 | `review_direct_pdf_mail` | Live nonexistent order returned “Order not found”; no postal provider called. Local review tests pass. |
| 26 | `approve_direct_pdf_mail` | Readiness ready; no live approval without exact PDF/address/price review and user approval. Local gates pass. |
| 27 | `prepare_direct_pdf_checkout` | Live nonexistent order returned “Order not found”; no checkout created. |
| 28 | `charge_and_send_direct_pdf_mail` | Readiness requires approval and resilience binding is unknown. No charge or mailing attempted. This live function is absent from the current Codex tool cache. |
| 29 | `schedule_direct_pdf_mail` | Readiness requires approval; no scheduled mailing or saved-payment authorization. |
| 30 | `cancel_scheduled_mail` | Readiness requires approval; no existing schedule or cancellation request. |
| 31 | `ingest_document` | Readiness blocked by scanner; no user document uploaded. |
| 32 | `save_matter_input` | Live empty input correctly rejected “Requester name is required”; no facts saved. |
| 33 | `analyze_matter` | Readiness blocked by scanner (AI binding unknown). No paid model call. |
| 34 | `generate_draft` | Live premature call correctly rejected “Save workflow facts before drafting”; no paid model call. |
| 35 | `save_draft` | Readiness ready; no live save without reviewed draft text. |
| 36 | `preview_packet` | Readiness ready; no live preview without draft/document and recipient. |
| 37 | `approve_packet` | Readiness ready; no live approval without exact packet and user confirmation. |
| 38 | `prepare_checkout` | Readiness requires approval; no approved packet or checkout created. |

## Repairs and unresolved deployment gaps

Local follow-up after this audit: deployment preflight now probes the billing and recovery tables, authenticated launch readiness calls both affected read-only tools, and per-tool readiness checks their storage. Capability metadata for the three read-only status functions was corrected. These source changes passed 63 focused tests but are **not deployed**; the live results in the table above describe the Worker before this follow-up.

- The existing additive migration `mailmypdf/supabase/migrations/20261004085640_recovery_goals_and_governed_actions.sql` was applied to production Supabase project `akpjuhrzypmcbivgsegt` as migration `20261022010442` (`recovery_goals_and_governed_actions_20261004`). Before application, `recovery_case_goals` and `recovery_action_approvals` were absent; dependent `workflow_cases` and `secure_documents` existed. Afterwards all four new public recovery tables have RLS enabled; `authenticated` has SELECT but no INSERT/UPDATE table privilege. The live list and missing-case retry confirm the original storage failure is repaired.
- The document scan binding remains unavailable. The runtime requires `MAILMYPDF_MALWARE_SCANNER_URL`, `MAILMYPDF_MALWARE_SCANNER_KEY`, and `MAILMYPDF_SCANNER_JOB_SECRET`. These names are absent from the repository's GitHub Actions secrets list; there is no verified production scanner endpoint/key to configure. The document gate was not weakened.
- The live Worker advertises 38 functions, while the checked-in contract requires 45. The missing seven are `find_resolution_workflow`, `add_evidence`, `advance_matter`, `preview_action`, `approve_action`, `execute_action`, and `list_next_actions`. The Codex plugin cache also exposes `prepare_batch_mailing` and `review_batch_mailing` even though the Worker does not; a safe call to `review_batch_mailing` returned MCP `Unknown tool`. Refreshing the ChatGPT app tool catalog made the recovery tools callable in a fresh ChatGPT chat, but did not update this Codex thread's static tool cache. Deployment was not used as a test. The local tree has unresolved merge entries in unrelated factory files, and the deployment workflow lacks required secrets.
- Local checks: recovery storage PGlite tests 13/13; recovery case/scan/store tests 20/20; connector, direct-mail, saved-address, and recovery service tests 88/88; Resolve registry/MCP/migration tests 4/4; prior connector/harness/mailing-orchestration checks 73/73, 14/14, and 10/10. These use mocks or local SQL where applicable; they do not establish live payment, provider mailing, or document scanning.
