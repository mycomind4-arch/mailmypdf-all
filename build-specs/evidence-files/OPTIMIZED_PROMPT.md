# Optimized prompt — immigration evidence files

The original request, rewritten so an agent produces the intended result without drifting.
Re-use this shape when scaling to other verticals. Swap the vertical and the candidate list.

---

**Role and repo.** Work in `/Users/macdizzle/dev/mailmypdf-all-main`. Read `AGENTS.md`,
`context/CURRENT_WORK.md`, `context/WORKFLOW_UI_STANDARD.md`, `context/WORKFLOW_BUILD_TEMPLATE.md`,
`docs/architecture/WORKFLOW_MATERIALIZER.md`, `docs/architecture/FACTORY_JOB_ORCHESTRATOR.md` and the
existing `immigration-mail/` tree before writing anything. Do not create branches. Do not deploy, mail, charge
or call paid model swarms.

**Goal.** Produce research-complete, machine-checkable **evidence files** for the five immigration
mail workflows with the best combination of search demand and conversion inside MailMyPDF. Studio
will use them to build each workflow autonomously on the shared component architecture
(`@mailmypdf/step-workflow`, `@mailmypdf/workflow-ui`, `packages/*`). Every file must contain
everything needed to turn an uploaded USCIS notice into a reviewed, AI-drafted response packet PDF that
includes all required documents, plus the landing page, SEO and marketing content.

**Step 1 — choose the five (show your evidence).**
- Pull live keyword volume and Trends data with the connected keyword tools. Record the source and
  retrieval date for each number.
- Weigh conversion as well as volume: the share of self-filers, how much the case depends on a paper
  response by mail, urgency, willingness to pay, legal risk, and how much existing code can be reused.
- Exclude employer- or attorney-dominated categories and responses that a print-and-mail service
  physically cannot fulfil (for example, sealed originals). Explain each exclusion.

**Step 2 — research each workflow from primary sources.**
- Use current USCIS form instructions (record the edition dates), 8 CFR, the USCIS Policy Manual and
  2026 policy alerts.
- Use secondary sources only when they are labelled as such.
- Give every rule a source ID, a verification status and a volatility flag. Never state a rule from
  memory as verified.

**Step 3 — research mailing fulfilment against the actual constraints.** These include page and sheet
limits per mail piece, single-sided printing, deadlines measured by when USCIS *receives* the response,
proof of delivery, originals that only the customer holds, P.O. boxes compared with couriers, and the
security posture of each vendor. Recommend providers with routing rules. Do not stop at a vendor list.

**Step 4 — write the files in a strict, shared format.**
- `build-specs/evidence-files/schema/evidence-file.schema.json` defines the format.
- `_shared/uscis-response-core.evidence.json` holds the cross-cutting rules, engines, security protocol,
  fulfilment policy and drift guards.
- Each of the five workflow files `extends` the core and adds only what is specific to that workflow.
- Every section names the repo file or package it becomes (`buildTargets`).

**Step 5 — design what's missing.** Specify any new engines, document templates, and the security
protocol for sensitive government documents, each as a contract: inputs, outputs, the package it extends,
and acceptance tests.

**Step 6 — make drift mechanically detectable.**
- Add `scripts/check-evidence-files.mjs`. It validates the structure and cross-references: every claim
  cites a source, every template slot resolves to a fact, every request category maps to evidence kinds,
  and the landing arrays fall within the template's bounds.
- Run the script and fix every error.

**Definition of done.**
- The validator passes.
- Every `[VERIFY]` item and every question still open is listed with an owner.
- Nothing claims legal certainty or production readiness.
- The final report names what was verified, what remains unverified, and the next build step.
