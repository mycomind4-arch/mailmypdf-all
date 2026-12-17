# MailaPDF Library Extraction Manifest

**Audit baseline:** `main` at `9c772670a957e0d35f329a11e053644d9170ff27`  
**Audit branch:** `audit/mailapdf-library-extraction`  
**Purpose:** controlled inventory and staged extraction plan. This document does not claim that packages have passed runtime tests or that extraction is complete.

## Safety rules

1. Do not move, rename, delete, or duplicate code until its import graph, exports, consumers, tests, runtime assumptions, and compatibility surface are mapped.
2. Keep `mailmypdf/` as the canonical single TanStack Start host. Keep existing `@mailmypdf/*` package names and compatibility paths unless a separately reviewed migration proves a rename is safe.
3. Keep canonical source code in this monorepo's `packages/*`. MycoMind Library should catalog package references, versions, capabilities, dependencies, test evidence, and maturity; it should not become a second drifting source-code copy.
4. A package's existence or a test script in package.json is not proof that the package builds or works. Record test outcomes only after executing them against the exact commit.
5. Extract one unit at a time. For each: baseline tests -> isolate/decouple -> package build/typecheck/tests -> host integration -> regression tests -> review -> mark verified. Keep a compatibility wrapper until all consumers are migrated.
6. No production data, payment, mailing, signature, identity, or document-retention behavior may be changed as part of a UI-only extraction.
7. Never expose secrets in this manifest. Record environment-variable names and provider requirements separately, never values.

## Repository baseline

- Canonical host: `mailmypdf/` (TanStack Start).
- Workspace includes `packages/*`, `apps/*`, `services/*`, the canonical host, and top-level product-family roots.
- 38 package directories and 38 package manifests were found under `packages/*`.
- 79 TypeScript/TSX component files were found under `mailmypdf/src/components/`.
- 15 canonical product-family sections are documented in `MAILMYPDF_APPLICATION_TOPOLOGY.md`.
- The earlier repository audit identified 449 workflow identities and 66 capability definitions; these are catalog entries, not proof of executable or verified workflows.
- Current GitHub tree contains 10,993 entries and is not truncated.
- No package test, build, typecheck, browser test, or production E2E test was run during this static GitHub audit.
- Current `main` was not modified by this audit. Work is isolated on the audit branch above.

## Shared package inventory

The dependency list below is read from each package's `package.json`. Test commands are declared scripts, not executed results.

| Package | Direct internal dependencies | Declared verification scripts | Initial role / handling |
|---|---|---|---|
| `@mailmypdf/agent-runtime` | core, documents, intelligence | build, typecheck, test | Agent orchestration runtime; inspect tool permissions and workflow boundary before reuse |
| `@mailmypdf/ai` | core | build, typecheck, test, lint | AI provider-neutral integration layer; inspect provider adapters and prompt boundaries |
| `@mailmypdf/audit` | none | build, typecheck, lint, test | Reusable audit/event primitives; strong early extraction candidate |
| `@mailmypdf/autonomous-publishing` | ai | build, typecheck, test, lint | Product-specific publishing automation; likely retain as capability module, not core document engine |
| `@mailmypdf/capability-services` | none | build, typecheck, lint, test | Provider-neutral reusable services; inspect each capability boundary |
| `@mailmypdf/core` | none | build, typecheck, test, lint | Shared primitives/contracts; foundational dependency, do not relocate casually |
| `@mailmypdf/design-system` | external: lucide-react, react | build, typecheck, test, lint | Shared visual primitives; high-value UI library candidate |
| `@mailmypdf/dev-agent-swarm` | none | build, typecheck, lint, test | Development tooling; keep out of customer runtime bundle |
| `@mailmypdf/document-intelligence` | core, documents | build, typecheck, test, lint | PDF/document parsing and intelligence; critical engine candidate |
| `@mailmypdf/documents` | core | build, typecheck, test, lint | Canonical document model/lifecycle; foundational engine |
| `@mailmypdf/ecosystem` | core, workflows | build, typecheck, test, lint | Product catalog/ecosystem integration; inspect overlap with host registries |
| `@mailmypdf/efiling` | none | build, typecheck, test, lint | Filing provider adapter/capability; optional module |
| `@mailmypdf/evidence-graph` | none | build, typecheck, test, lint | Evidence lineage/provenance engine; strong reusable candidate |
| `@mailmypdf/forms` | none | build, typecheck, lint, test | Form schema/rendering engine; strong reusable candidate |
| `@mailmypdf/fulfillment` | core | build, typecheck, test, lint | Fulfillment orchestration; preserve delivery boundaries |
| `@mailmypdf/identity-capacity` | core, intelligence | build, typecheck, test, lint | Identity/party resolution and capacity primitives; sensitive-data review required |
| `@mailmypdf/identity-verification` | none | build, typecheck, test, lint | Verification contracts/providers; optional, sensitive module |
| `@mailmypdf/intelligence` | core, documents | build, typecheck, test, lint | Shared intelligence relationships; inspect overlap with document intelligence |
| `@mailmypdf/jurisdiction-rules` | none | build, typecheck, test, lint | Versioned rules/authority packs; reusable with freshness controls |
| `@mailmypdf/mailing-client` | none | build, typecheck, test, lint | Mailing provider client adapter; keep optional and replaceable |
| `@mailmypdf/notarization` | identity-verification | build, typecheck, test, lint | Notarization capability adapter; optional, regulated workflow boundary |
| `@mailmypdf/notifications` | none | build, typecheck, test, lint | Notification adapters; reusable after provider/config audit |
| `@mailmypdf/packet-builder` | documents; external pdf-lib | build, typecheck, lint, test | PDF packet assembly engine; high-priority functional candidate |
| `@mailmypdf/payment-fulfillment` | core, mailing-client | build, typecheck, test, lint | Payment-to-fulfillment orchestration; critical transaction audit |
| `@mailmypdf/pricing` | external: typescript | build, typecheck, test, lint | Pricing/rules module; validate calculation contracts |
| `@mailmypdf/proof` | core | build, typecheck, test, lint | Proof/delivery evidence module; reusable with lifecycle integration |
| `@mailmypdf/registry-adapters` | identity-capacity | build, typecheck, test, lint | External registry adapter contracts; provider-neutral module |
| `@mailmypdf/secured-transactions` | identity-capacity, intelligence, jurisdiction-rules | build, typecheck, test, lint | Specialized secured-transactions capability; optional vertical module |
| `@mailmypdf/security` | none | build, typecheck, test, lint | Security/provenance controls; audit before any extraction or behavior change |
| `@mailmypdf/seo` | design-system | build, typecheck, lint | SEO rendering helpers; host integration module |
| `@mailmypdf/signature` | none | build, typecheck, test, lint | Signature contracts/providers; sensitive workflow boundary |
| `@mailmypdf/step-workflow` | workflows; peer: react | build, typecheck, test, lint | Canonical step execution UI/runtime contract; preserve as standard |
| `@mailmypdf/vertical-foundry` | core, agent-runtime | build, typecheck, test | Product/vertical scaffolding; not a customer runtime engine |
| `@mailmypdf/voice` | core; optional peers: LiveKit/Pipecat | build, typecheck, test, lint | Voice service adapter; optional integration |
| `@mailmypdf/voice-client` | optional peer: Pipecat | build, typecheck, lint | Browser voice client; optional UI capability |
| `@mailmypdf/workflow-acceptance` | documents, packet-builder, workflows; external pdf-lib/pdfjs-dist | build, typecheck, lint | Acceptance/verification harness; test infrastructure, not product engine |
| `@mailmypdf/workflow-ui` | step-workflow; peer: react/pdfjs-dist | build, typecheck, lint | Shared workflow UI layer; preserve compatibility with step-workflow |
| `@mailmypdf/workflows` | none | build, typecheck, test, capability validation, lint | Canonical workflow definitions/registry; do not fork into another registry |

## Application component inventory (79 files)

### Product/application components
- `ConnectedApps.tsx`
- `WorkflowFactoryPage.tsx`
- `admin-header.tsx`
- `admin-studio.tsx`
- `analytics-consent.tsx`
- `authenticated-sidebar.tsx`
- `authenticated-workflow-browser.tsx`
- `authenticated-workflow-detail.tsx`
- `document-upload.tsx`
- `ecosystem-shell-config.ts`
- `ecosystem-shell.tsx`
- `enterprise-chrome.tsx`
- `factory-ci-polling.ts`
- `mailing-record-downloads.tsx`
- `payment-test-mode-banner.tsx`
- `pro-upsell.tsx`
- `product-family-page.tsx`
- `product-placeholder-page.tsx`
- `public-vertical-page.tsx`
- `seo-landing.tsx`
- `shared/design-system.tsx`
- `shared/states.tsx`
- `shared/vertical-shell.tsx`
- `site-chrome.tsx`
- `studio-command-center.tsx`
- `use-letter-document.ts`
- `use-mail-order.ts`
- `use-mail-review.ts`
- `vertical-landing.tsx`
- `workflow-authority-page.tsx`
- `workflow-authority-rich-page.tsx`
- `workflows/irs-notice-workflow.tsx`
- `workflows/ssdi-denial-workflow.tsx`

### Generic UI primitives
- `ui/accordion.tsx`
- `ui/alert-dialog.tsx`
- `ui/alert.tsx`
- `ui/aspect-ratio.tsx`
- `ui/avatar.tsx`
- `ui/badge.tsx`
- `ui/breadcrumb.tsx`
- `ui/button.tsx`
- `ui/calendar.tsx`
- `ui/card.tsx`
- `ui/carousel.tsx`
- `ui/chart.tsx`
- `ui/checkbox.tsx`
- `ui/collapsible.tsx`
- `ui/command.tsx`
- `ui/context-menu.tsx`
- `ui/dialog.tsx`
- `ui/drawer.tsx`
- `ui/dropdown-menu.tsx`
- `ui/form.tsx`
- `ui/hover-card.tsx`
- `ui/input-otp.tsx`
- `ui/input.tsx`
- `ui/label.tsx`
- `ui/menubar.tsx`
- `ui/navigation-menu.tsx`
- `ui/pagination.tsx`
- `ui/popover.tsx`
- `ui/progress.tsx`
- `ui/radio-group.tsx`
- `ui/resizable.tsx`
- `ui/scroll-area.tsx`
- `ui/select.tsx`
- `ui/separator.tsx`
- `ui/sheet.tsx`
- `ui/sidebar.tsx`
- `ui/skeleton.tsx`
- `ui/slider.tsx`
- `ui/sonner.tsx`
- `ui/switch.tsx`
- `ui/table.tsx`
- `ui/tabs.tsx`
- `ui/textarea.tsx`
- `ui/toggle-group.tsx`
- `ui/toggle.tsx`
- `ui/tooltip.tsx`

All paths above are relative to `mailmypdf/src/components/`. The component count is a file count, not a claim that all files are generic or independently reusable. The generic UI primitives should be compared against `@mailmypdf/design-system` before moving anything; avoid duplicate component libraries.

## Product-family roots (15)

`appeal-mail`, `benefits-appeal`, `claim-proof`, `code-enforcement`, `dispute-mail`, `immigration-mail`, `insurance-claims`, `legal-defense`, `notice-respond`, `permit-reply`, `private-office`, `records-request`, `secured-transactions`, `small-business`, `tenant-reply`.

These are workflow/product families, not generic engines. Their domain rules and workflow-specific UI remain with their family unless a truly reusable contract is identified.

## Extraction sequence and test gates

### Stage 0 — baseline and dependency map (no moves)
- Verify the current working tree/local workspace and reconcile any local-only work with GitHub before implementation.
- Read every package manifest, `exports`, `tsconfig`, source entrypoint, tests, and host import sites.
- Build a dependency graph including package-to-package and host-to-package edges.
- Capture baseline package tests, topology checks, workflow registry checks, full host build, and available acceptance tests.
- Record runtime/provider/environment requirements by variable name only.

### Stage 1 — reusable UI foundations
1. Compare the 46 `ui/*` primitives with `@mailmypdf/design-system`; choose one canonical implementation per component.
2. Extract or consolidate one low-risk primitive (button/card/input) with existing imports preserved through wrappers.
3. Test package build/typecheck/unit tests, then host build and route smoke tests.
4. Repeat one primitive at a time. Only then evaluate shared shells and navigation components.

### Stage 2 — document pipeline
5. `@mailmypdf/core` contracts.
6. `@mailmypdf/documents` document model and lifecycle.
7. `@mailmypdf/document-intelligence` parsing/OCR/text extraction (verify PDF.js worker/runtime and browser/server boundaries).
8. `@mailmypdf/packet-builder` PDF assembly (verify forms, attachments, page order, metadata, fonts and output validity).
9. `@mailmypdf/evidence-graph` provenance and source-to-output lineage.

### Stage 3 — workflow and execution
10. `@mailmypdf/workflows` canonical definitions/registry.
11. `@mailmypdf/step-workflow` canonical execution experience.
12. `@mailmypdf/workflow-ui` shared presentation layer.
13. `@mailmypdf/agent-runtime` only after permission, approval, idempotency, and audit tests.

### Stage 4 — security and fulfillment
14. `@mailmypdf/security`, `@mailmypdf/audit`, `@mailmypdf/proof`.
15. `@mailmypdf/pricing`, `@mailmypdf/payment-fulfillment`.
16. `@mailmypdf/fulfillment`, `@mailmypdf/mailing-client`, `@mailmypdf/notifications`.
17. Signature, identity verification, notarization, e-filing, registry and vertical-specific packages only when their product workflows require them.

### Required acceptance journey for MailaPDF
- Upload/select a source document.
- Parse/extract text and structured fields with page-level source references.
- Choose the intended task through the canonical workflow registry.
- Generate a draft/output through the correct workflow engine.
- Review/edit and explicitly approve.
- Build a valid downloadable PDF; validate it opens and matches expected pages/content.
- Preserve an auditable record and correct document lineage.
- If the user explicitly chooses mailing, hand off to the optional mailing adapter and verify provider response/tracking/proof. Download-only must work without a mailing provider.
- Test failure/retry/idempotency, authorization, tenant isolation, retention/deletion behavior, payment boundaries, and provider-unavailable states.

## Per-unit verification record

For each extracted unit, add a row with: source path and commit, target package/export, consumers migrated, compatibility wrapper, tests run and exact commands, CI run URL/result, host integration result, regression result, reviewer, and status.

Allowed statuses: `INVENTORIED`, `MAPPED`, `EXTRACTED_NOT_TESTED`, `PACKAGE_TESTED`, `HOST_INTEGRATED`, `E2E_VERIFIED`, `BLOCKED`. Never mark a unit verified based only on static inspection.

## First proposed extraction

Start with the design-system consolidation audit, not a mass move. Compare the 46 generic `ui/*` files, `shared/design-system.tsx`, and all exports/consumers of `@mailmypdf/design-system`. Select exactly one small component with low coupling for the first extraction. Do not start the document or payment engines until the dependency map and baseline tests are available.


## Additional local Standalone Engines library inventory

A separate local catalog was found at `/Users/macdizzle/Projects/Standalone Engines`. Its README describes it as the central local library for independently testable engines and reusable components. This catalog is outside the MailMyPDF Git repository and must remain separately protected until its source-control and integration strategy is settled.

### Existing original engines and workspaces
- PDF Engine (`@mycomind/pdf-engine`, v0.1.0): browser-first PDF page operations, PDF.js viewer adapter, form filling, image-to-PDF, text extraction and optional Tesseract OCR.
- Document Platform (`mycomind-document-platform`, v0.1.0): grouped workspace for core, documents, document-intelligence, packet-builder, intelligence, identity-capacity, agent-runtime, fulfillment and jurisdiction-rules. It is a separate extracted workspace; the corresponding `@mailmypdf/*` packages also exist in the app monorepo and must be reconciled rather than duplicated.
- Workflow Engine (`@mycomind/workflow-engine`, v0.1.0): workflow manifests, capability registry/runtime, validation/certification, durable runner, connector lifecycle, approvals and domain-pack contracts.
- Evidence Graph Engine (`@mycomind4/evidence-graph`, v0.1.0): source/finding/strategy/draft provenance graph.
- Veritio Evidence Engine (`@mycomind4/veritio-evidence-engine`, v0.1.0): hash-chained audit records, evidence commits, provenance helpers and portable export bundles. Its README explicitly says durable tenant-scoped storage/D1 adapter is pending and Node crypto compatibility must be checked for Cloudflare Workers.
- Platform Foundations: five independent workspaces—Backend Foundation, Universal Forms, Search & Knowledge, Notifications and Observability.
- God's Eye View extraction collection: README reports eight independent packages; inspect exact contents and integration contracts before reuse.

### Existing reusable libraries
- MyComind Advanced UI Components (`@mycomind/ui-components`, v0.4.0): React primitives, forms, app shell/navigation, tables, workflow/timeline, interactions, AI/approval patterns and document workspace components.
- MyComind Legal & Evidence Components (`@mycomind/legal-evidence-components`, v0.1.0): evidence cards, source/provenance citations, timelines, claim/evidence matrices, audit trails, comparisons and annotations. Presentation only; not an evidence verifier.
- Marketplace Domain Engine: provider-neutral marketplace domain functions; README says private pending ownership/licensing review.
- MyComind Newsletter Engine: reusable publishing/campaign components and adapter contracts.
- Legal Intelligence Library: source registry, citation parsing/resolution, statutory retrieval, deadline arithmetic, jurisdiction packs, Social Security source pack and disability evidence-readiness engine.
- Reusable Libraries also contains Component Foundry and Adaptive Workspace Research; inspect their contents before promoting them as runtime dependencies.

### Existing adapters
- Document Intelligence Adapter: provider-neutral local interface with optional Docling backend; model assets/runtime are not installed by the adapter itself.
- Browser Agent Adapter: Browser Use adapter; runtime is optional and separate.
- Web Ingestion Adapter: provider-neutral web ingestion adapter; live Firecrawl service is separate.

### Third-party source candidates (not first-party engines)
- Docling (MIT), Browser Use (MIT), OpenHands SDK (MIT), Firecrawl Local (AGPL-3.0), RAGFlow (Apache-2.0), GoRules ZEN (MIT), Veritio Evidence Protocol (Apache-2.0).
- The local folder tree also contains Harper, doc-parse, Gotenberg, Foliate-JS, Browserable and OpenDataLoader PDF. These are cataloged candidates only until their source, version, license, runtime, and tests are audited.
- Keep upstream source isolated. Do not copy or relicense it into first-party packages without a source/license review.

### First component compatibility probe — Button
The existing `@mycomind/ui-components` package was tested locally:
- `npm test`: **29 tests passed across 6 test files**.
- `npm run typecheck`: passed.
- `npm run build`: passed.
- No MailaPDF host integration test has been run.

The current MailMyPDF app's `mailmypdf/src/components/ui/button.tsx` is not a drop-in replacement for the library's Button. The app uses Radix Slot / `asChild`, class-variance-authority variants (`default`, `destructive`, `outline`, `secondary`, `ghost`, `link`) and the app's `cn` utility. The library uses its own CSS classes and variants (`primary`, `secondary`, `ghost`, `danger`, `outline`), and does not currently expose `asChild`. Directly swapping imports would break API/style compatibility. First unit is therefore **Button compatibility adapter**, not a blind replacement.

### Repository/workspace protection finding
The local MailMyPDF checkout is `~/Projects/mailmypdf-all-main`, branch `main`, at `416cdd5f`, 41 commits ahead of `origin/main`, with 253 modified/staged paths and 9 untracked paths at audit time. It contains extensive in-progress work. No checkout, reset, stash, branch switch, merge, or code edit was performed there. The local Standalone Engines directory is outside that repository and its source-control boundary has not yet been established; do not treat it as a clean Git repository based on a parent-directory Git result.

### Updated next step
Before any source movement, reconcile the 41 local-only commits and dirty worktree as a protected snapshot/worktree, then map the local standalone engines to the 38 monorepo packages by source hashes, exports, API contracts and tests. The first actual migration should be a single Button compatibility adapter in an isolated branch/worktree, followed by the MailaPDF app's existing button unit tests and full UI/build regression. Do not migrate the document, payment or mailing engines until this compatibility workflow is proven.
