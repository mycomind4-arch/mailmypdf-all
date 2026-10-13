# Evidence files

An **evidence file** is the single, research-complete input the Studio factory uses to build one
workflow on the shared component architecture. It replaces the hollow `build-specs/specifications/workflows/*.spec.json`
placeholders. Many of those contain `"prompt": "Extract ID"` and unsourced "Market Research" search volumes,
which is why factory output has drifted in the past.

## Layout

```
build-specs/evidence-files/
  OPTIMIZED_PROMPT.md                      the reusable prompt that produced these files
  schema/evidence-file.schema.json         contract (JSON Schema draft-07)
  immigration-mail/
    SELECTION.md                           why these five, with keyword data and exclusions
    FULFILLMENT_DECISION.md                print/mail provider research and routing
    SECURITY_PROTOCOL.md                   Sensitive Government Document Protocol (SGDP-1)
    _shared/uscis-response-core.evidence.json   rules, engines, templates, drift guards shared by every USCIS response
    i-485-rfe-response.evidence.json                         rank 1
    i-864-affidavit-of-support-rfe-response.evidence.json    rank 2
    i-130-rfe-response.evidence.json                         rank 3
    i-751-rfe-response.evidence.json                         rank 4
    notice-of-intent-to-deny-response.evidence.json          rank 5
scripts/check-evidence-files.mjs           validator (schema + cross-references + drift lint)
```

## Rules that prevent drift

1. **Facts, not prose.** Every rule a workflow relies on is a `fact` with `sourceIds`, a `verification`
   level and a `volatile`/`recheck` cadence. Engines, templates, validation rules and escalations cite
   facts by id. The validator fails on any dangling reference and warns when a fact claims stronger
   verification than its sources.
2. **One family core, thin workflow files.** Cross-cutting rules live once in `_shared/`. A workflow
   file `extends` the core and adds only its own notice model, request taxonomy, forms, templates, steps
   and public content. Changing a USCIS rule happens in one place.
3. **Every section names its build target.** `buildTargets` maps each section to the exact repo file or
   package. Studio writes only there. The page and route shell is materialized; `config.ts`, SEO
   entries and domain profiles are authored from the file's content.
4. **Templates are slot-typed.** Each `{{slot}}` declares where its value comes from:
   `extraction:` (the notice schema), `confirmed:` (user-confirmed), `user:`, `computed:<engine>`, or
   `constant:`. The validator checks inherited templates against each workflow's extraction schema, so
   a shared cover letter cannot reference a field that a workflow forgot to extract.
5. **Drift guards are tests.** `driftGuards` (DG-01…DG-15) are invariants with a named check. Each one
   becomes an acceptance or unit test in the target package.
6. **Public copy is linted.** Landing, SEO and marketing strings are checked against
   `marketingForbiddenPatterns`, which blocks outcome guarantees, representation claims and extension
   promises while allowing negated disclaimers such as "not legal advice".
7. **Honest status.** `openQuestions` names an owner and whether the question blocks launch or build.
   Inline `[VERIFY …]` markers are counted on every run.

## How Studio consumes a file (build order)

1. Registry: add or bind the canonical id (`identity.registryStatus`), then run `pnpm registry:generate`.
2. Domain: `noticeModel.extractionSchema` becomes a `createDocumentExtractionSchema()` module.
   `requestTaxonomy`, `evidenceKinds`, `responseModes` and `aiPrompts` become the domain profile.
   `evidenceKinds` with `dbConstraintMigrationNeeded` go into one additive migration plus
   `evidence-kind-coverage.test.ts`.
3. Engines: build or extend each `engines[]` entry in its named package. `acceptanceTests` are the
   minimum unit tests.
4. Runtime policy: `gates`, `validation`, `escalation`, `deadlineModel`, `packetAssembly` and `fulfillment`
   are enforced server-side, never only in the UI.
5. Execution UI: `steps` become the `StepWorkflowDefinition` and a `StepShell` start page on
   `@mailmypdf/step-workflow`. Run `node scripts/check-step-workflow-execution.mjs`.
6. Public surface: `landing` becomes `config.ts` (`WorkflowLandingConfig`) and `seo` becomes
   `mailmypdf/src/lib/workflow-seo-entries/<id>.ts`. It must pass `seo:authority:validate` at 85 or above.
   `landing.contentStatus` stays `scaffold` until a human publishes it.
7. Acceptance: `acceptance.scenarios` plus the shared core scenarios become fixtures under
   `<vertical>/tests/acceptance/<id>/`.

## Commands

```bash
node scripts/check-evidence-files.mjs            # human summary; exits 1 on errors
node scripts/check-evidence-files.mjs --strict   # warnings fail too (use in CI)
node scripts/check-evidence-files.mjs --json     # machine-readable for Studio
```

When the checker was introduced, it was mutation-tested against 9 deliberate defects: unknown fact,
marketing guarantee, missing extraction field, mail step not last, landing array bounds, unknown evidence
kind, unknown engine, overclaimed verification and unknown canonical id. It caught all 9.

## The factory queue (cloud, continuous)

`build-queue.json` holds one item per registry workflow plus discovery and re-check items. It is
worked by `.github/workflows/evidence-build.yml` with `scripts/evidence-build.mjs` as the judge
(config: `build-queue.config.json`):

| Kind | What the agent does | What must hold before it lands |
|---|---|---|
| research | writes `<vertical>/<id>.evidence.json` (may create or add to the family core) | strict checker, quality bar, family core only grows, an independent reviewer agent accepts after fact-checking sources |
| build | builds the workflow inside its `buildTargets` | scope, price guard, repository gates vs a pre-run baseline |
| refresh | re-verifies a file past `identity.nextReviewDue` | strict checker, quality bar, reviewer accepts |
| discover | adds candidates to `build-specs/opportunity-discovery/opportunities.json` (weekly) | list only grows, every number sourced, acceptance bar |

Research can also reject a workflow that meets a kill criterion; the item is skipped instead of built.
A landed research file turns its item into a build item; a changed file marks a built item stale.

Items are ordered by estimated monthly gross profit: sourced searches × capture × conversion × unit
margin (pricing-catalog price minus Lob postage, Stripe fees and AI cost) × readiness and observed
multipliers. Without sourced demand every workflow gets the same prior, so ranking never rests on
invented volumes. `scripts/factory-demand.mjs` (monthly, optional DataForSEO secrets) supplies real
volumes. The repository is public, so observed revenue never enters these files; the optimizer
writes only a coarse `scoreMultiplier`.

```bash
node scripts/evidence-build.mjs status            # what is queued, built, failed
node scripts/evidence-build.mjs next --stage research --rank
node --test scripts/evidence-build.test.mjs       # mock-agent tests; never runs a paid model
```

## Scaling to the rest of the catalog

- Same family, new form (for example an N-400 / N-14 request): copy one workflow file, keep `extends`,
  and replace only the identity, selection, facts, notice model, taxonomy, forms, templates, steps and
  public content.
- New family (for example IRS notices or benefits appeals): create `<vertical>/_shared/<family>-core.evidence.json`
  with that family's rules, engines and drift guards first, then the workflow files.
- Run `OPTIMIZED_PROMPT.md` with the new vertical and candidate list.

## Status (2026-10-12)

Research complete for 5 workflows. Nothing in this directory is built, deployed or legally reviewed.
Launch is blocked by legal questions OQ-01, OQ-02, OQ-03 and OQ-05, and by vendor diligence OQ-P04
(see `_shared/uscis-response-core.evidence.json`).
