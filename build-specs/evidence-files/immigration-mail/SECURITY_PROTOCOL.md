# Sensitive Government Document Protocol (SGDP-1)

Applies to every immigration-mail matter and, after review, to any vertical that handles government
identity, tax or status records. The machine-readable version is in
`_shared/uscis-response-core.evidence.json` → `security`; the enforceable invariants are DG-01 through DG-15.

## Why a stricter tier

- Immigration matters combine SSNs, A-numbers, passports, tax returns, criminal records, medical
  records and evidence of abuse.
- California treats citizenship and immigration status as **sensitive personal information**
  (`fact.ca-sensitive-pi`).
- Users also face harms beyond identity theft: exposure of status, and safety risks for survivors.

## Data tiers

| Tier | Contents | Storage | Model use | Staff access |
|---|---|---|---|---|
| T1 | Account (email, name, billing) | Standard | n/a | Support |
| T2 | Receipt number, A-number, form, dates, destination | Field-level encryption for identifiers; masked in UI | Extraction only | Support sees masked values |
| T3 | Identity, civil, tax and financial documents; SSNs; signed forms | Per-matter envelope encryption; short-lived signed URLs | Page-scoped extraction; drafting receives facts, not raw documents | Break-glass only |
| T4 | Medical, criminal, abuse/VAWA/T/U evidence | T3 plus excluded from drafting context unless the user opts in per document | Opt-in per document | Break-glass plus a second approver |

## Controls

1. **Never in transit metadata.** Identifiers must not appear in URLs, query strings, logs, analytics,
   email subjects, push text or Stripe metadata (DG-11). Add a log scrubber with fixtures for A-numbers,
   SSNs and receipt numbers.
2. **Ingest safety.** Run a malware scan and strip active content before any processing (existing
   `@mailmypdf/documents` scanning). Quarantined files never reach a model or the packet.
3. **Model policy.**
   - Use only zero-retention, no-training endpoints.
   - Treat document text as data (prompt-injection posture).
   - Extraction tools have no side effects.
   - The model never signs, certifies a translation, or acts as preparer (DG-09).
4. **Signatures.** Ink only. No signature image is ever applied to a USCIS form (DG-01, PA-2026-03).
   Users keep the signed originals.
5. **Contributors.** Joint sponsors, household members, affiants and translators use scoped,
   expiring, OTP-gated links and see only their own checklist. Consent is recorded before their data is
   included.
6. **Retention.**
   - Documents auto-delete 90 days after proof of delivery, unless the user opts into the vault.
   - The proof record (hashes, tracking, dates) is kept for 7 years.
   - Users can delete at any time and get a deletion receipt.
7. **Vendors.**
   - Sign a DPA (and a BAA where the vendor offers one) with each print vendor.
   - Turn on the shortest retention available (LetterStream Document Purge; Lob 90-day default).
   - Request the SOC 2 reports (OQ-P04).
   - Envelopes show only the address blocks.
8. **Return address.** Use the signer's address as known to USCIS, so returned packets never come
   to MailMyPDF (OQ-P06).
9. **Safe-address mode** (VAWA/T/U/abuse):
   - Use only the address the user chooses.
   - No marketing mail.
   - Generic notification text.
   - Suppress retargeting.
10. **Government data requests.**
    - Require valid legal process.
    - Notify the user unless notice is prohibited.
    - No voluntary disclosure.
    - Publish a transparency report.

    Counsel finalizes this (OQ-05).
11. **Audit.** Append-only events for view, download, model call, contributor access, approval, mail
    submission and deletion.
12. **Incident response.** State breach-notification analysis must treat immigration status as
    sensitive. Pre-draft the notification templates.

## Verification before launch

- Penetration test of the contributor-link flow.
- Log-scrubber tests.
- Retention job tests.
- Vendor security review.
- Privacy notice with California sensitive-PI disclosures.
- Counsel sign-off on items 8 and 10.
