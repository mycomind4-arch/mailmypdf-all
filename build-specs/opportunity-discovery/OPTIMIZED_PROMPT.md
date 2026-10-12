# Optimized prompt — find high-demand problems that convert to paid, mailed workflows

The original request was: "search for the best problems with high search volume keywords that you could
create solution workflows for that are most likely to get paying customers and if possible end with
mailing a document through mailmypdf". Below it is rewritten so the result is ranked, sourced and
ready to build.

---

**Context.** Work in `/Users/macdizzle/dev/mailmypdf-all-main`. Read these first:
- `AGENTS.md`
- `context/CURRENT_WORK.md`
- `context/PROBLEM_TO_WORKFLOW.md`
- `build-specs/evidence-files/README.md`

Then inventory what already exists:
- `packages/workflows/src/canonical-workflows.json` (about 441 ids)
- `mailmypdf/WORKFLOW_INVENTORY.json`
- the pricing profiles in `packages/pricing/src/index.ts`
- `build-specs/evidence-files/immigration-mail/SELECTION.md` (five immigration workflows already chosen; don't redo them)

Don't commit, push, deploy, mail, charge, or run paid agent swarms.

**Goal.** Rank **problems**, not keywords, where all of the following hold:
1. Many people search for help with the problem.
2. People already pay to solve it.
3. MailMyPDF can solve it as a guided workflow driven by a document: a notice or letter arrives, and a
   reviewed response document goes out.
4. Ideally, a rule or practical need requires a **mailed** document (certified mail, a paper-only
   agency, a statutory notice), so mailing is the product rather than an add-on.

**Step 1 — Long list (at least 60 candidates).**
Seed it from the existing verticals plus these categories where mail is required or favored:
- IRS and state tax notices, penalty abatement, Form 8822
- Credit report disputes (FCRA) and debt validation (FDCPA / Reg F)
- Medical bill and No Surprises Act disputes
- Health, auto and home insurance appeals
- SSA reconsideration, SSA overpayment waiver (SSA-632), unemployment appeals, Medicaid/SNAP fair hearings
- Security deposit demands, repair requests, notices to vacate
- Small-claims demand letters
- Mechanic's lien preliminary notices and notices of intent to lien
- HOA violations, code enforcement, parking and traffic ticket appeals
- FOIA, HIPAA records and CCPA deletion requests
- Contract or timeshare cancellations and rescission
- Cease-and-desist letters, unpaid-wage demands
- Mail-in government forms such as DS-82 passport renewal

For each candidate, record:
- the problem in the user's own words, and who has it
- the trigger document they received
- the output document they need
- the recipient
- the rule that requires or favors mail, cited, or marked "unverified"

**Step 2 — Demand data, with a strict budget.**
- **SEOmatic `keyword_research` `metrics`:** look up all seed terms in a single turn, so the whole lookup
  counts as one free question (13 remained on 2026-10-12). Use 3–6 terms per candidate: the problem
  phrasing, the form or notice number, "how to respond to …", "… letter template / sample", and
  "… address / where to mail". Record volume, CPC and intent.
- **Google Trends `compare_trends`** (free, 5 terms per call): normalize across clusters and check how
  recent and how seasonal the interest is. Never use the vendor's `monthlyTrend` arrays; they were 2018–2021
  snapshots last time.
- **KeywordTool guest autocomplete** (120 requests a day, keyword strings only): mine long-tail intent,
  especially terms containing "mail", "address", "certified", "template", "deadline", "sample".
- Score the **cluster**: total the distinct-intent terms. A term with no data is "no data", never zero.
  Never estimate a number.

**Step 3 — Evidence that people will pay.**
Gather, with sources:
- CPC
- paid competitors and their prices (fetch the pricing pages)
- the cost of the alternative (an attorney, CPA or consultant)
- what's at stake (money, status, housing, credit) and the deadline

A statute or agency rule that requires certified or paper mail is a conversion multiplier. Cite it.

**Step 4 — Feasibility and risk.**
- **Document fit:** can a response be drafted from the notice plus the user's facts? Expected page count;
  originals required?
- **Fulfillment fit:** Lob certified holds about 6 sheets; Docsmit about 47; LetterStream boxes larger
  packets (see `immigration-mail/FULFILLMENT_DECISION.md`).
- **Legal risk:** unauthorized practice of law, the Credit Repair Organizations Act ban on advance fees,
  debt-relief rules, notario laws.
- **Privacy tier.**
- **Reuse** of the engines in `immigration-mail/_shared/uscis-response-core.evidence.json`.

**Step 5 — Score and show the math.**

| Factor | Weight |
|---|---|
| Demand | 20 |
| Commercial intent and willingness to pay | 20 |
| Urgency and stakes | 15 |
| Mail necessity | 15 |
| Feasibility and engine reuse | 10 |
| Competition gap | 10 |
| Repeat use / lifetime value | 5 |
| Legal-risk penalty | 0 to −25 |

**Kill criteria (exclude the candidate if any apply):**
- online-only submission, with no mailing role and no document-prep value
- requires licensed representation
- can't be fulfilled physically
- a fee model the law prohibits

Explain each exclusion.

**Step 6 — Deliverables.**
- `build-specs/opportunity-discovery/OPPORTUNITY_MAP.md`:
  - a ranked table of the top 25 with scores, data and sources
  - the excluded list with reasons
  - each candidate's existing canonical id, flagging duplicates to consolidate rather than rebuild
- `build-specs/opportunity-discovery/opportunities.json`: one machine-readable row per candidate.
- Evidence files for the **top 5 not already covered**:
  - use `build-specs/evidence-files/schema`
  - create a `_shared/<family>-core` file per new family
  - pass `node scripts/check-evidence-files.mjs --strict`
- Offer, but don't publish, a dashboard artifact.

**Definition of done.**
- Every number has a source and a retrieval date.
- Every claim that mail is required cites a primary source or is marked unverified.
- The validator passes.
- The final reply gives the top 5 with one line each on why, plus the exclusions, the open legal
  questions, and the next build step.
