# Session handoff — 2026-10-12 (read this first to continue)

The owner is frustrated and has asked Claude to **take over**. Goals, in their words:

- Studio should work the way it's supposed to.
- Build workflows from the evidence files **automatically, without using my computer**.
- No branch confusion: keep one copy, `main`.
- Make MailMyPDF amazing.

Explain things in plain language and act. Don't hand back a list of options.

## Current git state (verify with `git status -sb`)

- `/Users/macdizzle/dev/mailmypdf-all-main` is on `main`, about 8 commits ahead of `origin/main`. **Nothing is pushed yet.** The owner authorized "push to main" once the consolidation is done.
- Commits made this session:
  - `69c213a7` evidence-file system + 5 immigration files
  - `7e3ea47a` checkpoint of earlier CP2000/super-agent work
  - `59d65ccf` merge of the integration branch
  - `4879cc7a` platform core + 5 Notice Respond (IRS) evidence files
  - `7a3073f4` landing gate fix
- **Admin login change:** `stash@{0}` (also tag `archive/2026-10-12/stash/admin-email-change`) holds the uncommitted change to `auth-middleware.ts`, `admin.functions.ts` and `studio/access.ts`. It switches admin checks from the `user_roles` table to an email match on `mycomind4@gmail.com`. The owner said "leave it alone for now". Do not commit it and do not drop it. Mention it when it's relevant.
  - The owner noticed some admin features don't work. Likely cause: their account has no `user_roles` admin row in hosted Supabase. This is unverified.
- **Archive tags:** 49 local tags under `archive/2026-10-12/` cover every branch tip with unmerged commits, the stashes, and the release-worktree lockfile change. They are **not pushed yet**. Push them before deleting any remote branch.

## Branch consolidation (in progress; owner said "don't delete branches, merge what's worth keeping, then clean up")

A prior session's audit is in `docs/verification/branch-consolidation-2026-10-08.md`. Its guarded prune Action and manifest are `.github/workflows/prune-merged-branches.yml` and `.github/scripts/reviewed_branch_retirements.json`. Use that path for remote deletions.

My review results, from test-merging against `origin/main` and measuring how much of each branch's content is already there:

- **Merge (still to do):**
  - `audit-hardening-2026-10-07` (#152): release gates, cron dispatch, Stripe legacy quote reconciliation, remote-file allowlists, stack-trace hiding. 16 conflicts.
  - `seo/chatgpt-discovery` (#99): OAI-SearchBot, sitemap auto-discovery, discovery schema. 1 conflict.
  - `factory/ssa-supervised-adapter`: SSA family factory builds; generated SSA profiles absent in main. 2 conflicts.
- **Evaluate:**
  - `chat/factory-cp14-gold-slice-20260929` (#133): `workflow-artifact-plan.ts` and the gold-slice test are absent in main.
  - `feature/mcp-checkout-prep-e2e`: staging e2e harness; the `prepare_checkout` tool exists in main.
  - `chat/ssa-reconsideration-factory-20260929`: SSDI/SSI fact-confirmation commits.
  - `claude/gracious-fermi-o6vov9` (#124).
- **Superseded (archive + retire):**
  - All 8 `automation/normalize-trusted-workflow-assets*`.
  - `build/core-new-architecture-bridge`, `build/cp14-workflow-runtime-host`: old `apps/mailmypdf` paths; runtime host exists in main.
  - `chat/secured-transactions-core-registration` (#86) and `feat/secured-transactions-core-registration` (#91): integrated 9/25, plus #162.
  - `chatgpt/ssi-denial-new-architecture`.
  - `factory/isolated-acceptance-executor` (#142 closed), `factory/reviewed-build-executor` (#140 superseded), `factory/reviewed-build-plan` (#139 merged).
  - Local backups: `agent/integration`, `backup/*`, `rescue/*`, `codex/backup-*`, `allcopy/main`, `migration/*`, `claude/*`.
  - Stale local `origin/pr-*` and `verify/*` refs.
- **Owner decision needed:** `pricing/chat-acquisition-pricing-20260928` (#126). It changes customer prices (a $2.99 core mailing), so don't merge it without asking.
- **Worktrees to remove after archiving:**
  - `.claude/worktrees/hungry-bhaskara-062926`: clean and merged.
  - `~/Documents/Codex/2026-10-03/.../work/mailmypdf-release`: only a lockfile change (archived) plus node_modules copies.

## Evidence files (done, committed)

- Location: `build-specs/evidence-files/` (see its `README.md`).
- Structure:
  - `_platform/response-platform-core` holds the shared engines, templates, drift guards DG-01..15, fulfillment router and security.
  - `immigration-mail/_shared/uscis-response-core` and `notice-respond/_shared/irs-notice-response-core` each extend the platform core.
- 10 workflow files:
  - Immigration: I-485, I-864, I-130, I-751 RFEs and the family NOID.
  - IRS: CP2000, penalty relief / Form 843, CDP hearing / Form 12153 (`cp90-collection-notice-response`), notice of deficiency / Tax Court (`cp3219a-response`), balance due.
- Checker: `node scripts/check-evidence-files.mjs --strict` (resolves `extends` recursively). 13/13 pass. The 9 planted-defect mutation tests are all caught.
- Key verified facts that drive design:
  - USCIS requires single-sided pages and ink signatures (no pasted signature images, per PA-2026-03).
  - PA-2026-05: RFEs can be shorter than 12 weeks, there are no extensions, and a partial response is treated as a request for a decision on the record.
  - USCIS must **receive** the response by the deadline.
  - Lob certified mail holds only 6 sheets, so large packets route to Docsmit or LetterStream.
  - IRS/Tax Court deadlines use the §7502 mailbox rule, where private meter or online postage won't prove the mailing date. Use counter certified mail or e-file instead.
  - First-time penalty abatement becomes automatic (AEP) for 2025+ returns starting summer 2026.
- Open legal questions block launch, not building: OQ-01..03 and 05, OQ-IRS-01/02, OQ-DEF-01 (UPL, preparer status, §7216, CA immigration consultant law).

## Task in progress: cloud evidence build queue (owner's latest request)

Design decided. Not built yet; nothing written for it besides the landing fix.

1. **Queue file:** `build-specs/evidence-files/build-queue.json`, committed to the repo so cloud runs and Studio share it.
   - One item per workflow evidence file: id, path, vertical, rank, bundle sha256 over the file plus its `extends` chain, status (queued, building, built, failed, stale, skipped), attempts, last run URL, commit SHA, gate summary.
   - Config lives in `build-specs/evidence-files/build-queue.config.json` (gates, allowed-path scope, forbidden paths).
2. **Script:** `scripts/evidence-build.mjs` with these commands:
   - `import` syncs the queue from evidence files; a changed hash on a built item marks it stale.
   - `next` / `prompt <id>` writes the builder prompt.
   - `scope <id>` checks that changed files stay inside the `buildTargets` paths plus an allowlist. Forbidden: `AGENTS.md`, `CLAUDE.md`, `context/`, `build-specs/`, both checker scripts, `.github/`.
   - `gates <id>`
   - `record <id> --outcome ...`
   - `status`
3. **Cloud runner:** `.github/workflows/evidence-build.yml`.
   - Triggers: schedule plus `workflow_dispatch` with an optional item input. `concurrency: evidence-build` makes runs serial, one item at a time.
   - Setup: checkout with `persist-credentials: false` so the agent can't push; pnpm + Node 24 like `workspace-ui-ci.yml`; install; build workspace packages.
   - **Why the package build matters:** `mailmypdf` imports `@mailmypdf/workflows` from `dist/`. A stale dist caused a false "authority review metadata drift" today; rebuilding fixed it.
   - Agent step: install the Claude Code CLI, run `claude -p <prompt>` with acceptEdits and a Bash allowlist for pnpm/node/git reads, up to 3 attempts, feeding gate failures back each time.
   - Pass: commit and push to `main`. Fail: upload the patch as an artifact and commit only the queue status.
   - Needs a GitHub secret, `ANTHROPIC_API_KEY` or `CLAUDE_CODE_OAUTH_TOKEN` (from `claude setup-token`). The owner must add it; Claude must not handle credentials.
4. **Gates.** Baselines measured today:

   | Gate | Time |
   |---|---|
   | evidence checker --strict | 0s |
   | `check-step-workflow-execution` | 0s |
   | `pnpm registry:check` | 3s |
   | `pnpm workflow:materialize:check` | 2s |
   | `seo:authority:validate` (after the workflows rebuild) | 2s |
   | `seo:landing:validate` (after the fix) | 3s |

   Also run, against baseline: `pnpm --filter @mailmypdf/workflows test` and the vertical `test` / `test:acceptance` / `typecheck` scripts. Typecheck uses error-count comparison against the baseline.
5. **Studio Build Queue page:** `mailmypdf/src/routes/_authenticated/studio/build-queue.tsx` plus API route `mailmypdf/src/routes/api.studio.evidence-queue.ts`.
   - Access gate: `adminFactoryAccessError`, not the localhost-only gate, so it works when deployed.
   - Reads the queue and recent runs through the GitHub API (`GITHUB_ACCESS_TOKEN`; repo `mycomind4-arch/mailmypdf-all` from `studio-project.ts`). Falls back to the local file in dev.
   - Buttons: Build next / Build item (workflow_dispatch), Pause/Resume, Retry, Skip (contents API commit with sha).
   - Shows a setup checklist (secret present?).
   - Add a Shortcut in `mailmypdf/src/components/studio-command-center.tsx`.
6. **Agents:**
   - `msitarzewski/agency-agents` is MIT, about 160k stars, active.
   - Candidates for `.claude/agents/`: `engineering-frontend-developer`, `engineering-senior-developer`, `engineering-minimal-change-engineer`, `engineering-code-reviewer`, `engineering-pdf-engine-architect`, `engineering-privacy-engineer`, `engineering-payments-billing-engineer`, `design-ui-designer`, `design-ux-architect`, `marketing-seo-specialist`, `marketing-ai-citation-strategist`, and the testing division's reality checker / evidence collector (list the `testing/` folder).
   - Read every file before vendoring it, because they are prompts. Add MailMyPDF rules: step-workflow HARD RULE, no branches, evidence-file gates.

## Also noted

- Studio today:
  - Command Center (read-only dashboard).
  - Workflow Factory: supervised Factory Jobs; remote GitHub acceptance for Records Request and Notice Respond recipes.
  - Builder, Engine Workbench.
  - Super Agent: Ruthless research plus local Claude/Codex sessions. These run in git worktrees on branches, which conflicts with the owner's single-copy rule.
- Studio agent tools are localhost-only. Production deploy is blocked by missing GitHub secrets (see the 2026-10-08 consolidation doc).
- Catalog: 449 workflows; 33 have execution bindings; 8 have authority reviews. That's 2,212 commits in 30 days and 589 markdown files, so focus beats breadth.

## Next steps, in order

1. Build items 1–5 above. Test the script with a mock agent; never run paid models as a test. Commit.
2. Vendor the reviewed agency agents plus MailMyPDF-specific builder and reviewer agents. Commit.
3. Merge #99, the SSA adapter and #152 (resolve conflicts carefully); evaluate the rest. Run the gates. Commit.
4. Push archive tags, push `main`, then retire superseded branches through the guarded prune Action. Close superseded PRs with a comment linking the merge commit.
5. Tell the owner the one action they must take (add the Claude secret), then run the first queue item in the cloud.
