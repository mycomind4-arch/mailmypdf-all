# MailaPDF — Optimized Sitemap & Information Architecture

**Audit target:** `mycomind4-arch/mailmypdf-all`, branch `main`  
**Canonical host:** `mailmypdf/` (TanStack Start)  
**Prepared:** 2026-12-17  
**Scope:** Public website, product-family discovery, workflow discovery, authenticated workspace, and XML sitemap policy.

## Executive recommendation

Keep one application and one shared workflow/runtime platform. Give the user two clearly separated experiences:

1. **Public discovery:** understand the service, compare product families, and find the right workflow.
2. **Private workbench:** describe a task, add documents, let the orchestrator select the workflow, review the result, approve consequential actions, and track fulfillment.

Do not expose all 449 workflow identities as top-level navigation. Organize them under 15 canonical product families, grouped into five browse categories. Keep individual workflow URLs for search discovery only when their content passes the existing Authority Gate.

The existing `mailmypdf/` host and `SECTION_REGISTRY` / canonical workflow registry remain authoritative. This document does not propose another app host, another workflow registry, or another execution runtime.

---

## 1. Audit snapshot

| Finding | Current repository evidence | Sitemap implication |
|---|---|---|
| One canonical host | `MAILMYPDF_APPLICATION_TOPOLOGY.md` identifies `mailmypdf/` as the single TanStack Start host | All public and authenticated routes remain on one host |
| 15 product families | `mailmypdf/src/lib/section-registry.ts` | Product pages are the primary browse hierarchy |
| 449 workflow identities | `packages/workflows/src/canonical-workflows.json` | Workflow detail pages must be filtered, not blindly published |
| 30 execution declarations | Same canonical registry | A declaration is not proof of a working or production-certified workflow |
| 0 declarations marked verified | Current canonical registry has no `execution.verified: true` entries | Do not label these execution declarations as production-verified |
| 66 capability definitions | `docs/architecture/MASTER_CAPABILITY_REGISTRY.md` | Reuse the capability registry; do not add a second orchestrator/catalog |
| Four authored SEO authority entries | `mailmypdf/src/lib/workflow-seo-entries/index.ts` | Expand individual workflow SEO pages deliberately |
| Authority Gate exists | `workflow-authority-gate.ts`, minimum score 85 | Only pages with `eligibleForIndexing` should enter XML sitemap |
| Existing authenticated workflow browser | `/dashboard/workflows` and nested section/workflow routes | Keep workflow discovery inside the logged-in workspace too |
| Existing shared shell | `ecosystem-shell.tsx`, `authenticated-sidebar.tsx` | Refine the existing shell; do not create competing navigation |

### Important documentation conflict

`MAILMYPDF_APPLICATION_TOPOLOGY.md` is the current topology authority: one host under `mailmypdf/`, canonical section directories at repository root, and shared packages under `packages/`.

`BUILD_STATUS.md` contains older multi-app and pre-consolidation descriptions. It should be updated separately so future work does not revive the legacy `apps/verticals` application shells as new product hosts.

### Product-family maturity

Lifecycle status and execution maturity are separate fields. The public UI must show both accurately; a family marked live can still have a catalog-only workflow set.

| Family | Lifecycle | Execution state |
|---|---|---|
| Appeal Mail | Live | Catalog |
| Benefits Appeal | Planned | Catalog |
| Claim Proof | Live | Catalog |
| Code Enforcement | Planned | Catalog |
| Dispute Mail | Live | Catalog |
| Immigration Mail | Live | Catalog |
| Insurance Claims | Planned | Catalog |
| Legal Defense | Beta | Executable |
| Notice Respond | Live | Executable |
| Permit Reply | Live | Domain-ready |
| Private Office | Live | Catalog |
| Records Requests | Live | Executable |
| Secured Transactions | Planned | Domain-ready |
| Small Business | Planned | Catalog |
| Tenant Reply | Live | Catalog |

The `449` count is the canonical identity count. It must not be represented as 449 fully operational workflows.

---

## 2. Recommended public sitemap

```text
/
├── products/                         Product-family directory
│   ├── government-official/
│   │   ├── notice-respond/
│   │   ├── records-request/
│   │   ├── immigration-mail/
│   │   ├── permit-reply/
│   │   └── code-enforcement/
│   ├── appeals-claims/
│   │   ├── appeal-mail/
│   │   ├── benefits-appeal/
│   │   ├── insurance-claims/
│   │   └── claim-proof/
│   ├── disputes-housing/
│   │   ├── dispute-mail/
│   │   └── tenant-reply/
│   ├── legal-professional/
│   │   ├── legal-defense/
│   │   └── private-office/
│   └── business-transactions/
│       ├── small-business/
│       └── secured-transactions/
│
├── ecosystem/                        Searchable workflow directory
│   ├── ?q={problem-or-document}
│   ├── ?category={category}
│   └── ?family={section-id}
│
├── {section}/                         Canonical family landing page
│   └── workflows/                     Family-specific workflow listing
│       └── {workflow-slug}/            Individual workflow guide (qualified only)
│
├── mail-a-pdf/                         Core upload-and-mail product page
├── templates/                          Letter and document templates
├── bulk/                               Business / batch mailing
├── solutions/                          Use-case overview (only if distinct)
├── how-it-works/                       Shared process explanation
├── pro/                                Plans and pricing
├── chatgpt/                            ChatGPT integration
├── security/                           Security and safeguards
├── privacy/                            Privacy policy
├── retention/                          Data retention policy
├── terms/                              Terms
├── contact/                            Contact and support entry
├── about/                              Company / service information
└── sitemap.xml
```

### Canonical route decisions

- Keep `/products` as the product-family directory.
- Keep `/ecosystem` as the searchable workflow finder.
- Keep `/workflows` as a compatibility redirect to `/ecosystem`; do not index both.
- Keep the 15 existing family roots (for example `/notice-respond`) as canonical family landing pages. The nested `/products/{category}/{family}` paths above are a navigation grouping, not a requirement to create duplicate family URLs.
- Keep workflow detail URLs derived from the canonical workflow registry. Do not invent a second slug or route registry.
- Do not create category landing pages until each has genuinely distinct content and a useful search intent. Initially, categories can be filters on `/products` and `/ecosystem`.

### Product family grouping

| Browse category | Existing canonical family routes |
|---|---|
| Government & official | `/notice-respond`, `/records-request`, `/immigration-mail`, `/permit-reply`, `/code-enforcement` |
| Appeals & claims | `/appeal-mail`, `/benefits-appeal`, `/insurance-claims`, `/claim-proof` |
| Disputes & housing | `/dispute-mail`, `/tenant-reply` |
| Legal & professional | `/legal-defense`, `/private-office` |
| Business & transactions | `/small-business`, `/secured-transactions` |

---

## 3. Recommended authenticated workspace sitemap

This is the important part of the single-interface strategy. The user should not have to choose a separate product application before starting. The workspace should start with the user's task and route it to the right registered workflow behind the scenes.

```text
/dashboard                            Home / universal task intake
├── new                               Universal task composer (proposed)
│   ├── describe task
│   ├── add files
│   ├── identify document / situation
│   └── recommended workflow
├── workflows                         Search all registered workflows
│   └── {sectionId}
│       └── {workflowId}
│           └── start                 Shared step-workflow execution UI
├── documents                         Active job files and generated outputs (proposed)
├── mailings                           Orders, fulfillment and delivery status
│   └── {orderId}
├── activity                           Job history and execution events (proposed)
├── settings                           Profile, preferences and retention controls
└── help                               Support and workflow guidance

/studio                               Admin-only platform operations
├── builder                            Workflow Builder
├── engines                            Engine Workbench
└── super-agent                        Agent operations

/admin                                Admin-only operations
├── users
├── analytics
├── ai
├── publications
├── audit-log
└── entitlements
```

### Workspace navigation: keep it short

Recommended primary sidebar:

1. **Home** — universal task input, upload, recent work and attention items.
2. **Workflows** — searchable directory grouped by the five browse categories.
3. **Documents** — active job inputs, generated drafts and outputs; not a promise of permanent cloud storage.
4. **Mailings** — orders, payment state, fulfillment, tracking and available proof.
5. **Activity** — execution history, step status, approvals and failures.
6. **Settings** — account, privacy, retention and notifications.

The current `Send a PDF` and `Write a Letter` experiences should remain available as quick actions inside Home, not as competing top-level product destinations. They can continue to use their existing routes and shared PDF/mailing engines.

The current admin-only Studio and Operations destinations should not appear in ordinary customer navigation.

### Universal intake behavior

The universal composer should:

1. Accept a plain-language request and optional files.
2. Detect the document type, problem and requested outcome.
3. Search the canonical workflow registry and capability contracts.
4. Recommend one workflow and explain why it fits.
5. Ask only for missing required information.
6. Run the selected workflow through the existing step-workflow runtime.
7. Show the document, evidence and generated output for review.
8. Require explicit approval before payment, mailing, filing, disclosure or another consequential external action.
9. Record job status and execution events for recovery and support.

The AI must not bypass workflow schemas, authority checks, capability bindings, validation, or approval gates.

---

## 4. XML sitemap policy

The existing sitemap generator is in `mailmypdf/src/lib/sitemap.ts`. Keep that generator and improve its source lists and tests rather than introducing a second XML sitemap implementation.

### Include

- Homepage.
- Product-family pages that return 200, have a canonical URL, and contain useful, accurate content.
- `/products` and `/ecosystem` as distinct directory pages.
- Public service and use-case pages with distinct intent and indexable content.
- Individual workflow guides only when the existing Authority Gate says `eligibleForIndexing`.
- The small number of explicitly mounted workflow pages only when their publication metadata passes the same publication requirements.

### Exclude

- Authenticated routes: `/dashboard/**`, `/studio/**`, `/admin/**`.
- API and agent endpoints.
- Order lookup and private order records: `/orders`, `/orders/{id}`.
- Checkout, payment callbacks, OAuth callbacks and recovery links.
- Task execution screens and form states.
- Redirect-only aliases such as `/workflows`, `/account` and `/start`.
- Search/filter query-string variants.
- Workflow pages in DRAFT, pages that fail the Authority Gate, and pages without unique reviewed content.

### Specific current sitemap corrections

The current static sitemap list includes `/write`, but does not include `/send`. Both are transactional task flows and should be treated consistently: keep them reachable through the workspace and navigation, set them to noindex, and exclude them from the XML sitemap. Keep `/mail-a-pdf` as the public search landing page.

The current static list also omits useful site destinations linked from the shared footer/header, including `/products`, `/how-it-works`, `/security`, `/privacy`, `/terms`, `/retention`, `/contact` and `/about`. Add only the routes that exist, return 200, have self-consistent canonical metadata, and are intended for indexing.

The current generator already filters workflow authority pages by `page.indexable`. Preserve this. Do not replace it with a rule that indexes all 449 workflow identities.

### XML sitemap acceptance checks

- Every URL returns 200 and is canonical.
- No URL redirects, requires authentication, or contains private identifiers/tokens.
- No duplicate normalized paths.
- No noindex page appears in the sitemap.
- Every workflow URL passes the Authority Gate.
- Every section URL resolves through the canonical section registry.
- Sitemap entries and page canonical tags agree.
- Sitemap count is generated from source registries, never maintained by hand.
- Tests cover a DRAFT workflow, a gate-approved SEO page, an unverified execution entry, a redirect alias and a private workspace route.

---

## 5. Navigation and discovery improvements

### Product directory (`/products`)

Use the five categories above. Each family card should show:
- What problem the family handles.
- Whether it is Live, Beta or Planned.
- Whether the underlying workflows are executable, domain-ready or catalog-only.
- One clear next action: Explore, Start, or Join/Check availability.

Do not make every card's CTA say "Start" when the underlying workflows are not executable.

### Workflow finder (`/ecosystem`)

Keep one search box that accepts natural language, document names, agencies and problem descriptions. Add filters for:
- Category.
- Product family.
- Document / agency.
- Availability: executable, guided/domain-ready, catalog/planned.

Search results should distinguish:
- **Available:** verified execution target and required capabilities are healthy.
- **Guided:** useful preparation or document guidance exists, but execution is not fully verified.
- **Coming soon:** registered catalog entry without a verified start path.

Do not equate `SEO_READY` with executable, or an execution declaration with verified production readiness.

### Workflow detail page

Every detail page should have the same information architecture:
1. What this workflow helps with.
2. When to use it / when not to use it.
3. Documents and information needed.
4. What the system will do.
5. What the user must review.
6. What the output contains.
7. Whether mailing or another external action is available.
8. Sources, limitations and last review date.
9. Related workflows in the same family.
10. One CTA that accurately reflects actual availability.

---

## 6. Implementation order

1. **Lock the sitemap and route policy.** Keep existing canonical routes; do not move product families or duplicate their landing pages.
2. **Reconcile documentation.** Update stale `BUILD_STATUS.md` descriptions to match `MAILMYPDF_APPLICATION_TOPOLOGY.md`.
3. **Refine the public navigation.** Make `/products` the family directory and `/ecosystem` the workflow finder.
4. **Refine the authenticated shell.** Use the short workspace navigation and make Home the universal intake front door.
5. **Add the universal composer.** Build on the existing workflow registry, capability registry and `@mailmypdf/step-workflow`; do not add a parallel runtime.
6. **Correct sitemap inputs and metadata.** Add missing canonical informational routes, remove task-flow routes, and preserve Authority Gate filtering.
7. **Verify workflow maturity.** Audit each declared execution target, capability binding, acceptance fixture and provider dependency before showing an Available badge.
8. **Run regression checks.** Topology, route generation, workflow registry, capability registry, authority SEO, build, and end-to-end task journeys.

## 7. Source files inspected

- `MAILMYPDF_APPLICATION_TOPOLOGY.md`
- `BUILD_STATUS.md`
- `package.json` and `pnpm-workspace.yaml`
- `mailmypdf/package.json`
- `mailmypdf/src/lib/section-registry.ts`
- `packages/workflows/src/canonical-workflows.json`
- `mailmypdf/src/lib/workflow-registry.ts`
- `mailmypdf/src/lib/workflow-navigation.ts`
- `mailmypdf/src/lib/workflow-seo-catalog.ts`
- `mailmypdf/src/lib/workflow-authority-registry.ts`
- `mailmypdf/src/lib/workflow-authority-gate.ts`
- `mailmypdf/src/lib/sitemap.ts`
- `mailmypdf/src/lib/seo-pages.ts`
- `mailmypdf/src/components/ecosystem-shell.tsx`
- `mailmypdf/src/components/authenticated-sidebar.tsx`
- `mailmypdf/src/routes/index.tsx`
- `mailmypdf/src/routes/ecosystem.tsx`
- `mailmypdf/src/routes/_authenticated/dashboard/index.tsx`
- `mailmypdf/src/routes/_authenticated/dashboard/workflows/**`

**Change boundary:** This is an information-architecture and implementation specification. It does not change application routes, navigation components, database schema, storage behavior, or production deployment.
