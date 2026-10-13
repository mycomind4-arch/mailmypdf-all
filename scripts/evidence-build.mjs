#!/usr/bin/env node
/**
 * Evidence build queue.
 *
 * Turns research-complete evidence files (build-specs/evidence-files) into
 * built workflows, one item at a time, with an agent doing the work and this
 * script deciding whether the result may land:
 *
 *   import            sync build-queue.json from the evidence files; a changed
 *                     bundle hash on a built item marks it stale
 *   status            print the queue
 *   next              print the next buildable item id
 *   prompt <id>       write the builder prompt
 *   scope <id>        check changed files stay inside the item's build targets
 *   targets <id>      list declared build targets that do not exist yet
 *   gates <id>        run the configured gates (optionally against a baseline)
 *   run <id|next>     baseline gates -> agent -> scope -> gates, up to
 *                     maxAttemptsPerRun attempts, feeding failures back;
 *                     writes <workDir>/result.json and never touches the queue
 *   record <id>       write a run outcome (or a Studio action) into the queue
 *   pause | resume    stop or restart scheduled runs
 *
 * Trust model: the cloud runner copies this file outside the checkout before
 * the agent runs and sets EVIDENCE_BUILD_ROOT, so an agent cannot edit the
 * script, config or queue that judge its own work. Config and queue are read
 * once at startup. Gate commands never receive the agent's credentials.
 *
 * Usage: node scripts/evidence-build.mjs <command> [args] [--json]
 */
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readFileSync, readdirSync, statSync, writeFileSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = process.env.EVIDENCE_BUILD_ROOT
  ? resolve(process.env.EVIDENCE_BUILD_ROOT)
  : resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CONFIG_PATH = process.env.EVIDENCE_BUILD_CONFIG
  ? resolve(process.env.EVIDENCE_BUILD_CONFIG)
  : join(ROOT, "build-specs/evidence-files/build-queue.config.json");

const STATUSES = ["queued", "building", "partial", "built", "failed", "stale", "skipped"];
const PICKABLE = new Set(["queued", "stale", "partial"]);
const CREDENTIAL_ENV = ["ANTHROPIC_API_KEY", "CLAUDE_CODE_OAUTH_TOKEN", "GITHUB_TOKEN", "GH_TOKEN", "GITHUB_ACCESS_TOKEN"];
const ITEM_ID = /^[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*$/;
const MAX_PROMPT_CHARS = 100_000;
const TAIL_CHARS = 4_000;

// ── io ────────────────────────────────────────────────────────────────────────

function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function writeJson(path, value) {
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(value, null, 2) + "\n");
}

function fail(message) {
  console.error(`evidence-build: ${message}`);
  process.exit(2);
}

const config = readJson(CONFIG_PATH);
const QUEUE_PATH = join(ROOT, config.queueFile);
const WORK_DIR = join(ROOT, config.workDir);
const EVIDENCE_ROOT = join(ROOT, config.evidenceRoot);

function loadQueue() {
  if (!existsSync(QUEUE_PATH)) return { version: 1, updatedAt: null, paused: false, spend: { month: null, usd: 0 }, items: [] };
  return readJson(QUEUE_PATH);
}

function saveQueue(queue) {
  queue.updatedAt = new Date().toISOString();
  writeJson(QUEUE_PATH, queue);
}

function git(args, options = {}) {
  const result = spawnSync("git", args, { cwd: ROOT, encoding: "utf8", maxBuffer: 64 * 1024 * 1024, ...options });
  if (result.status !== 0 && !options.allowFailure) {
    fail(`git ${args.join(" ")} failed: ${result.stderr || result.stdout}`);
  }
  return result.stdout ?? "";
}

// ── evidence files and bundles ───────────────────────────────────────────────

function walkEvidence(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...walkEvidence(path));
    else if (name.endsWith(".evidence.json")) out.push(path);
  }
  return out.sort();
}

/** The file plus every ancestor reached through `extends`, nearest first, without duplicates. */
function extendsChain(file, seen = new Set()) {
  if (seen.has(file)) return [];
  seen.add(file);
  const doc = readJson(file);
  const chain = [file];
  for (const parent of doc.extends ?? []) {
    const parentPath = resolve(dirname(file), `${parent}.evidence.json`);
    if (existsSync(parentPath)) chain.push(...extendsChain(parentPath, seen));
  }
  return chain;
}

function bundleSha256(file) {
  const hash = createHash("sha256");
  for (const path of extendsChain(file)) {
    hash.update(relative(ROOT, path));
    hash.update("\0");
    hash.update(readFileSync(path));
    hash.update("\0");
  }
  return hash.digest("hex");
}

function workflowEvidenceFiles() {
  return walkEvidence(EVIDENCE_ROOT)
    .map((path) => ({ path, doc: readJson(path) }))
    .filter(({ doc }) => doc.kind === "workflow" && doc.identity?.canonicalId);
}

function verticalIndex(vertical) {
  const index = (config.verticalOrder ?? []).indexOf(vertical);
  return index < 0 ? Number.MAX_SAFE_INTEGER : index;
}

function sortItems(items) {
  return [...items].sort((a, b) =>
    (b.score ?? -Infinity) - (a.score ?? -Infinity) ||
    (a.rank ?? 99) - (b.rank ?? 99) ||
    verticalIndex(a.vertical) - verticalIndex(b.vertical) ||
    a.id.localeCompare(b.id));
}

/** Sync queue items with the evidence files on disk. Returns a change log. */
function importQueue(queue) {
  const log = [];
  const byId = new Map(queue.items.map((item) => [item.id, item]));
  const present = new Set();
  for (const { path, doc } of workflowEvidenceFiles()) {
    const id = doc.identity.canonicalId;
    present.add(id);
    const sha = bundleSha256(path);
    const existing = byId.get(id);
    const base = {
      kind: "build",
      workflowId: doc.identity.id,
      vertical: doc.identity.vertical,
      title: doc.identity.title,
      path: relative(ROOT, path),
      rank: doc.identity.selectionRank ?? doc.selection?.rank ?? null,
      bundleSha256: sha,
    };
    if (!existing) {
      const item = {
        id, ...base, status: "queued", score: null, attempts: 0, runs: 0,
        builtFromSha256: null, lastRunUrl: null, lastRunAt: null, commitSha: null,
        gateSummary: null, report: null, followUps: [], reason: null,
      };
      queue.items.push(item);
      log.push(`added ${id}`);
      continue;
    }
    const changed = existing.bundleSha256 !== sha;
    Object.assign(existing, base);
    if (changed && (existing.status === "built" || existing.status === "partial")) {
      existing.status = "stale";
      existing.reason = "Evidence file or an inherited core changed after the last build.";
      log.push(`stale ${id}`);
    } else if (changed) {
      log.push(`updated ${id}`);
    }
  }
  const before = queue.items.length;
  queue.items = queue.items.filter((item) => item.kind !== "build" || present.has(item.id));
  if (queue.items.length !== before) log.push(`removed ${before - queue.items.length} item(s) whose evidence file is gone`);
  queue.items = sortItems(queue.items);
  return log;
}

function findItem(queue, id) {
  if (!ITEM_ID.test(id ?? "")) fail(`invalid item id '${id}' (expected <vertical>/<workflow-id>)`);
  const item = queue.items.find((candidate) => candidate.id === id);
  if (!item) fail(`unknown item '${id}'. Run import first.`);
  return item;
}

function nextItem(queue) {
  return sortItems(queue.items).find((item) =>
    PICKABLE.has(item.status) && (item.runs ?? 0) < (config.maxRunsPerItem ?? Infinity)) ?? null;
}

// ── scope ────────────────────────────────────────────────────────────────────

function globToRegExp(glob) {
  let source = "";
  for (let i = 0; i < glob.length; i++) {
    const c = glob[i];
    if (c === "*" && glob[i + 1] === "*") {
      const slash = glob[i + 2] === "/";
      source += slash ? "(?:.*/)?" : ".*";
      i += slash ? 2 : 1;
    } else if (c === "*") source += "[^/]*";
    else if (c === "?") source += "[^/]";
    else source += c.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${source}$`);
}

function substitute(text, item) {
  return text.replaceAll("{vertical}", item.vertical).replaceAll("{id}", item.workflowId);
}

/** Build-target paths declared by the item and its extends chain. Prose entries are skipped. */
function declaredTargets(item) {
  const targets = [];
  for (const file of extendsChain(join(ROOT, item.path))) {
    const doc = readJson(file);
    for (const [section, entries] of Object.entries(doc.buildTargets ?? {})) {
      for (const entry of entries) {
        const token = entry.split(/\s+/)[0].replace(/<vertical>/g, item.vertical);
        if (!token.includes("/") || /[<>]/.test(token) || !/^[\w@.-]/.test(token)) continue;
        const note = entry.slice(token.length).trim();
        targets.push({
          section,
          path: token,
          directory: token.endsWith("/"),
          declaredExisting: /\((exists|extend)/.test(note),
          inherited: file !== join(ROOT, item.path),
        });
      }
    }
  }
  return targets;
}

function targetAllows(target, file) {
  if (target.directory) return file.startsWith(target.path);
  if (file === target.path) return true;
  const dir = dirname(target.path);
  const stem = target.path.slice(dir.length + 1).replace(/\.[^.]+$/, "");
  return file === `${dir}/index.ts` || file === `${dir}/${stem}.test.ts` || file.startsWith(`${dir}/__tests__/`);
}

function changedFiles(base = "HEAD") {
  const tracked = git(["diff", "--name-only", "-z", base]).split("\0").filter(Boolean);
  const untracked = git(["ls-files", "--others", "--exclude-standard", "-z"]).split("\0").filter(Boolean);
  return [...new Set([...tracked, ...untracked])].sort();
}

function addedLines(file, base = "HEAD") {
  const numstat = git(["diff", "--numstat", base, "--", file], { allowFailure: true }).trim();
  if (!numstat) return existsSync(join(ROOT, file)) ? Infinity : 0;
  const added = numstat.split(/\s+/)[0];
  return added === "-" ? Infinity : Number(added);
}

function checkScope(item, base = "HEAD") {
  const scope = config.scope;
  const forbidden = scope.forbiddenPaths.map((glob) => globToRegExp(substitute(glob, item)));
  const allowed = scope.allowedPaths.map((glob) => globToRegExp(substitute(glob, item)));
  const ignored = (scope.ignoredPaths ?? []).map((glob) => globToRegExp(glob));
  const deletionOnly = new Set(scope.deletionOnlyPaths?.paths ?? []);
  const targets = declaredTargets(item);
  const violations = [];
  const files = changedFiles(base).filter((file) => !ignored.some((re) => re.test(file)));
  for (const file of files) {
    if (deletionOnly.has(file)) {
      if (addedLines(file, base) > 0) violations.push({ file, reason: "may only remove lines (deletion-only path)" });
      continue;
    }
    if (forbidden.some((re) => re.test(file))) {
      violations.push({ file, reason: "forbidden path" });
      continue;
    }
    if (!targets.some((target) => targetAllows(target, file)) && !allowed.some((re) => re.test(file))) {
      violations.push({ file, reason: "outside the item's build targets and allowlist" });
    }
  }
  return { ok: violations.length === 0, files, violations };
}

function missingTargets(item) {
  return declaredTargets(item)
    .filter((target) => !target.inherited)
    .filter((target) => !existsSync(join(ROOT, target.path)))
    .map((target) => `${target.section}: ${target.path}`);
}

/** Put forbidden or out-of-scope files back the way they were before the agent ran. */
function revertFiles(files, base = "HEAD") {
  const tracked = new Set(git(["ls-files", "-z"]).split("\0").filter(Boolean));
  for (const file of files) {
    if (tracked.has(file)) git(["checkout", base, "--", file], { allowFailure: true });
    else git(["clean", "-fq", "--", file], { allowFailure: true });
  }
}

// ── gates ────────────────────────────────────────────────────────────────────

function verticalScripts(vertical) {
  const path = join(ROOT, vertical, "package.json");
  return existsSync(path) ? readJson(path).scripts ?? {} : {};
}

function applicableGates(item) {
  const scripts = verticalScripts(item.vertical);
  return config.gates
    .filter((gate) => !gate.when?.verticalScript || scripts[gate.when.verticalScript])
    .map((gate) => ({ ...gate, label: substitute(gate.label, item), command: substitute(gate.command, item) }));
}

function gateEnv() {
  const env = { ...process.env, CI: process.env.CI ?? "true", FORCE_COLOR: "0" };
  for (const key of CREDENTIAL_ENV) delete env[key];
  return env;
}

function countMatches(pattern, output) {
  const re = new RegExp(pattern, "g");
  let total = 0;
  for (const match of output.matchAll(re)) total += match[1] !== undefined ? Number(match[1]) || 0 : 1;
  return total;
}

function runGate(gate) {
  const started = Date.now();
  const result = spawnSync(gate.command, {
    cwd: ROOT, shell: true, encoding: "utf8", env: gateEnv(),
    timeout: (gate.timeoutSeconds ?? 600) * 1000, maxBuffer: 256 * 1024 * 1024,
  });
  const output = `${result.stdout ?? ""}${result.stderr ?? ""}`;
  const timedOut = result.error?.code === "ETIMEDOUT";
  let snapshot = null;
  if (gate.mode === "invariant") {
    const line = (result.stdout ?? "").trim().split("\n").reverse().find((entry) => entry.trim().startsWith("{"));
    try { snapshot = line ? JSON.parse(line) : null; } catch { snapshot = null; }
  }
  return {
    id: gate.id,
    label: gate.label,
    command: gate.command,
    mode: gate.mode,
    exitCode: timedOut ? null : result.status,
    timedOut,
    durationMs: Date.now() - started,
    count: gate.countPattern ? countMatches(gate.countPattern, output) : null,
    invariant: gate.invariant ?? null,
    snapshot,
    tail: gate.mode === "invariant" ? (result.stderr ?? "").slice(-TAIL_CHARS) : output.slice(-TAIL_CHARS),
  };
}

const PRICE_FIELDS = [
  "band", "basePriceCents", "currency", "includedPages", "includedMail", "availableMailServices",
  "extraPageRateCents", "supportingPageRateCents", "certifiedMailSurchargeCents",
  "certifiedReturnReceiptMailSurchargeCents", "defaultMailClass", "registeredMailSurchargeCents",
  "commercialStatus",
];
const NOT_LIVE = new Set(["disabled", "internal", "test"]);

/**
 * Prices are an owner decision. The builder may add a price profile for a new
 * workflow, but it must not be able to take money, and nothing that already
 * exists may change.
 */
function pricingViolations(before, after) {
  const problems = [];
  for (const key of ["fulfillment", "mailClassPrices", "prices"]) {
    if (JSON.stringify(before[key]) !== JSON.stringify(after[key])) problems.push(`${key} changed`);
  }
  const previous = new Map(before.catalog.map((profile) => [profile.workflowId, profile]));
  const seen = new Set();
  for (const profile of after.catalog) {
    if (seen.has(profile.workflowId)) problems.push(`duplicate price profile ${profile.workflowId}`);
    seen.add(profile.workflowId);
    const old = previous.get(profile.workflowId);
    if (!old) {
      if (!NOT_LIVE.has(profile.commercialStatus)) problems.push(`new profile ${profile.workflowId} is '${profile.commercialStatus}'; new profiles must be test, internal or disabled`);
      continue;
    }
    for (const field of PRICE_FIELDS) {
      if (JSON.stringify(old[field]) !== JSON.stringify(profile[field])) problems.push(`${profile.workflowId}.${field} changed`);
    }
  }
  for (const id of previous.keys()) if (!seen.has(id)) problems.push(`price profile ${id} removed`);
  return problems;
}

function judge(result, baseline) {
  if (result.mode === "invariant") {
    if (result.exitCode !== 0 || !result.snapshot) return { ok: false, note: `could not read ${result.invariant} snapshot (exit ${result.exitCode})` };
    if (!baseline?.snapshot) return { ok: true, note: "snapshot taken" };
    const problems = result.invariant === "pricing" ? pricingViolations(baseline.snapshot, result.snapshot) : [`unknown invariant ${result.invariant}`];
    return problems.length ? { ok: false, note: problems.slice(0, 20).join("; ") } : { ok: true, note: "unchanged" };
  }
  if (result.exitCode === 0) return { ok: true, note: "passed" };
  if (result.timedOut) return { ok: false, note: "timed out" };
  if (result.mode !== "no-regression" || !baseline) return { ok: false, note: `exit ${result.exitCode}` };
  if (baseline.exitCode === 0) return { ok: false, note: `regression: passed at baseline, now exit ${result.exitCode}` };
  if (result.count !== null && baseline.count !== null && result.count > baseline.count) {
    return { ok: false, note: `regression: ${result.count} failures/errors vs ${baseline.count} at baseline` };
  }
  return { ok: true, note: `pre-existing failure at baseline (exit ${baseline.exitCode}${baseline.count !== null ? `, ${baseline.count} at baseline, ${result.count} now` : ""})` };
}

function runGates(item, baseline = null, { only = null, log = () => {} } = {}) {
  const results = [];
  for (const gate of applicableGates(item)) {
    if (only && !only.has(gate.id)) continue;
    log(`  gate ${gate.id}: ${gate.command}`);
    const result = runGate(gate);
    const verdict = judge(result, baseline?.find((entry) => entry.id === gate.id));
    results.push({ ...result, ok: verdict.ok, note: verdict.note });
    if (!verdict.ok && result.mode === "invariant") results.at(-1).tail = verdict.note;
    log(`    ${verdict.ok ? "ok" : "FAIL"} (${Math.round(result.durationMs / 1000)}s) ${verdict.note}`);
  }
  return { ok: results.every((result) => result.ok), results };
}

function summarizeGates(gates) {
  return gates.results.map(({ id, ok, note, durationMs }) => ({ id, ok, note, seconds: Math.round(durationMs / 1000) }));
}

// ── prompt ───────────────────────────────────────────────────────────────────

function readReport() {
  const path = join(WORK_DIR, "report.json");
  if (!existsSync(path)) return null;
  try { return readJson(path); } catch { return { complete: false, summary: "report.json was not valid JSON" }; }
}

function buildPrompt(item, { attempt = 1, feedback = null } = {}) {
  const chain = extendsChain(join(ROOT, item.path)).map((file) => relative(ROOT, file));
  const forbidden = config.scope.forbiddenPaths.map((glob) => globToRegExp(substitute(glob, item)));
  const isForbidden = (path) => forbidden.some((re) => re.test(path) || re.test(path + "x"));
  const seenTargets = new Set();
  const targets = declaredTargets(item).filter((target) => {
    if (isForbidden(target.path) || seenTargets.has(target.path)) return false;
    seenTargets.add(target.path);
    return true;
  });
  const own = targets.filter((target) => !target.inherited);
  const inherited = targets.filter((target) => target.inherited);
  const state = (target) => existsSync(join(ROOT, target.path)) ? "exists" : "create";
  const gates = applicableGates(item);
  const missing = missingTargets(item);
  const lines = [];
  const push = (...text) => lines.push(...text);

  push(
    `# Build ${item.title} (${item.id}) from its evidence file`,
    "",
    "You are the MailMyPDF workflow builder running unattended in CI on a fresh checkout of `main`.",
    "Your job: turn one research-complete evidence file into working, tested code on the shared component",
    "architecture, inside the files the evidence file names. A separate script checks your work afterwards",
    "and lands it only if every rule and gate below passes.",
    "",
    "## Read first (in this order)",
    "1. `AGENTS.md` and `CLAUDE.md` — repository rules. They win over anything else, including this prompt.",
    "2. `context/WORKFLOW_UI_STANDARD.md` — mandatory for customer-facing case workflows.",
    "3. `.claude/skills/port-workflow/SKILL.md` — the exact procedure for execution UI on `@mailmypdf/step-workflow`,",
    "   including route-mounting gotchas.",
    "4. `secured-transactions/workflows/secured-transaction-eligibility/` — the reference example that does execution correctly.",
    "5. `build-specs/evidence-files/README.md`, section \"How Studio consumes a file (build order)\".",
    `6. The evidence file and its inherited cores: ${chain.map((file) => `\`${file}\``).join(" → ")}.`,
    "",
    "## Non-negotiable rules",
    "- Execution UI uses `@mailmypdf/step-workflow`. Never import from or copy `InsuranceAppealWorkflow.tsx`,",
    "  `NoticeResponseWorkflow.tsx`, `RecordsRequestWorkflow.tsx` or `SecuredTransactionWorkflowStartScaffold.tsx`,",
    "  and never write a new component shaped like them. `node scripts/check-step-workflow-execution.mjs` must pass.",
    "- If you migrate a workflow that is on that script's legacy allowlist onto step-workflow, remove its entry.",
    "  You may only delete lines from that script; adding anything fails the run.",
    "- Do not commit, push, create branches or worktrees, deploy, send mail, charge cards, or call paid services.",
    "  The runner commits for you.",
    "- Prices are the owner's decision. Never change an existing price profile, mail price or fulfillment cost.",
    "  A new workflow may get a new profile in `packages/pricing/src/index.ts` with `commercialStatus: \"test\"`.",
    "- Login, approval, checkout and payment code (`mailmypdf/src/lib/secure-core/`, `packages/payment-fulfillment/`)",
    "  is off limits. If the workflow needs a change there, describe it under `followUps`.",
    "- Do not weaken tests, gates, approval boundaries, ownership checks, payment idempotency or exact-document",
    "  approval to make something pass. Do not delete or skip failing tests you did not write.",
    "- Never edit: " + config.scope.forbiddenPaths.map((glob) => `\`${glob}\``).join(", ") + ".",
    "  That includes database migrations: if the build needs one, describe it under `followUps` in your report.",
    "- Public copy keeps every disclaimer, makes no outcome guarantee or representation claim, and",
    "  `landing.contentStatus` stays `scaffold`. A human publishes.",
    "- Facts come from the evidence file. Do not add legal or procedural rules from memory; if something is",
    "  missing, list it under `remaining` in your report.",
    "",
    "## Files you may change",
    "Declared by this workflow's evidence file:",
    ...own.map((target) => `- \`${target.path}\` (${target.section}, ${state(target)})`),
    "",
    "Shared targets declared by the inherited cores (extend only what this workflow needs):",
    ...inherited.map((target) => `- \`${target.path}\` (${target.section}, ${state(target)})`),
    "",
    "Also allowed: " + config.scope.allowedPaths.map((glob) => `\`${substitute(glob, item)}\``).join(", ") +
      ", plus `index.ts` barrels and `*.test.ts` files beside a declared target file. Anything else is reverted.",
    "",
  );

  if (missing.length) {
    push("## Declared targets that do not exist yet", ...missing.map((entry) => `- ${entry}`), "");
  }

  if (item.report && (item.status === "partial" || item.status === "stale")) {
    push(
      "## Earlier progress",
      `A previous run landed partial work (${item.commitSha ?? "commit unknown"}). Continue from the current code.`,
      `Its report: ${item.report.summary ?? "(no summary)"}`,
      ...(item.report.remaining ?? []).map((entry) => `- remaining: ${entry}`),
      "",
    );
  }
  if (item.status === "stale") {
    push("The evidence file changed since that build. Bring the code in line with the current file.", "");
  }

  push(
    "## Gates the runner will enforce (run them yourself before finishing)",
    ...gates.map((gate) => `- ${gate.label}: \`${gate.command}\`${gate.mode === "no-regression" ? " — must not regress against the pre-run baseline" : " — must pass"}`),
    "",
    "## Finish by writing your report",
    `Write \`${config.workDir}/report.json\`:`,
    "```json",
    "{",
    '  "complete": false,',
    '  "summary": "one paragraph, plain language: what now works for a customer",',
    '  "done": ["each build-order step you finished, with the files"],',
    '  "remaining": ["each build-order step not finished yet"],',
    '  "followUps": ["migrations, legal questions, owner decisions or anything a human must do"]',
    "}",
    "```",
    "Set `complete` to true only when every build-order step for this workflow is done and its acceptance",
    "scenarios exist as tests that pass. Partial progress that passes every gate is still valuable: it lands,",
    "and the next run continues from it. Prefer finishing fewer steps properly over touching every step.",
  );

  if (feedback) {
    push(
      "",
      `## Attempt ${attempt}: fix these problems from the previous attempt`,
      "Your earlier changes are still in the working tree (out-of-scope files were reverted).",
      feedback,
    );
  }

  let prompt = lines.join("\n");
  if (prompt.length > MAX_PROMPT_CHARS) prompt = prompt.slice(0, MAX_PROMPT_CHARS) + "\n\n[truncated]";
  return prompt;
}

function feedbackFrom(scope, gates) {
  const parts = [];
  if (scope && !scope.ok) {
    parts.push("### Scope violations (reverted)", ...scope.violations.map((v) => `- \`${v.file}\`: ${v.reason}`));
  }
  if (gates && !gates.ok) {
    for (const result of gates.results.filter((entry) => !entry.ok)) {
      parts.push(`### Gate failed: ${result.label} — ${result.note}`, `Command: \`${result.command}\``, "```", result.tail.trim(), "```");
    }
  }
  return parts.join("\n");
}

// ── agent ────────────────────────────────────────────────────────────────────

function agentSettingsFile() {
  const path = join(WORK_DIR, "agent-settings.json");
  writeJson(path, {
    permissions: {
      allow: config.agent.allowedTools,
      deny: config.agent.disallowedTools ?? [],
    },
  });
  return path;
}

/**
 * Run one agent attempt. `agent` is "claude" for the real CLI or a shell
 * command (used by tests with a mock agent). Returns { exitCode, costUsd }.
 */
function runAgent(agent, promptPath, item, attempt, remainingBudgetUsd) {
  const env = { ...process.env, EVIDENCE_BUILD_PROMPT_FILE: promptPath, EVIDENCE_BUILD_ITEM: item.id, EVIDENCE_BUILD_ATTEMPT: String(attempt) };
  for (const key of ["GITHUB_TOKEN", "GH_TOKEN", "GITHUB_ACCESS_TOKEN"]) delete env[key];
  if (agent !== "claude") {
    const result = spawnSync(agent, { cwd: ROOT, shell: true, stdio: "inherit", env });
    return { exitCode: result.status, costUsd: 0 };
  }
  const args = [
    "-p", readFileSync(promptPath, "utf8"),
    "--model", config.agent.model,
    "--permission-mode", "acceptEdits",
    "--settings", agentSettingsFile(),
    "--output-format", "json",
    "--no-session-persistence",
  ];
  if (Number.isFinite(remainingBudgetUsd)) args.push("--max-budget-usd", String(Math.max(1, Math.floor(remainingBudgetUsd))));
  const result = spawnSync("claude", args, { cwd: ROOT, encoding: "utf8", env, maxBuffer: 64 * 1024 * 1024, stdio: ["ignore", "pipe", "inherit"] });
  let costUsd = 0;
  try {
    const parsed = JSON.parse(result.stdout);
    costUsd = Number(parsed.total_cost_usd ?? 0);
    writeJson(join(WORK_DIR, `agent-attempt-${attempt}.json`), {
      isError: parsed.is_error, subtype: parsed.subtype, turns: parsed.num_turns, costUsd, result: String(parsed.result ?? "").slice(-8000),
    });
  } catch {
    writeFileSync(join(WORK_DIR, `agent-attempt-${attempt}.txt`), (result.stdout ?? "").slice(-20000));
  }
  return { exitCode: result.status, costUsd };
}

function currentMonth() {
  return new Date().toISOString().slice(0, 7);
}

function monthSpend(queue) {
  return queue.spend?.month === currentMonth() ? Number(queue.spend.usd ?? 0) : 0;
}

function remainingRunBudget(queue, spentThisRun) {
  const monthly = config.budget?.monthlyUsd;
  const perRun = config.budget?.perRunUsd;
  const monthLeft = Number.isFinite(monthly) ? monthly - monthSpend(queue) - spentThisRun : Infinity;
  const runLeft = Number.isFinite(perRun) ? perRun - spentThisRun : Infinity;
  return Math.min(monthLeft, runLeft);
}

function writePatch(base) {
  git(["add", "-A", "--intent-to-add"]);
  git(["rm", "-r", "-q", "--cached", "--ignore-unmatch", "--", config.workDir]);
  const patch = git(["diff", "--binary", base]);
  git(["reset", "-q"], { allowFailure: true });
  writeFileSync(join(WORK_DIR, "patch.diff"), patch);
  return patch.length;
}

function run(queue, requested, agent, log) {
  importQueue(queue);
  const item = requested === "next" ? nextItem(queue) : findItem(queue, requested);
  if (!item) return { id: null, outcome: "idle", reason: "Nothing is queued." };
  if (requested !== "next" && (item.runs ?? 0) >= (config.maxRunsPerItem ?? Infinity) && item.status !== "queued") {
    return { id: item.id, outcome: "failed", reason: `Run budget of ${config.maxRunsPerItem} exhausted; retry from Studio after review.` };
  }
  if (remainingRunBudget(queue, 0) <= 0) {
    return { id: item.id, outcome: "idle", reason: "Monthly agent budget reached." };
  }
  if (changedFiles().filter((file) => !file.startsWith(`${config.workDir}/`)).length) {
    fail("working tree is not clean; run from a fresh checkout");
  }

  mkdirSync(WORK_DIR, { recursive: true });
  const base = git(["rev-parse", "HEAD"]).trim();
  log(`Item ${item.id} (${item.status}) at ${base.slice(0, 12)}`);
  log("Baseline gates:");
  const baseline = runGates(item, null, { log }).results;
  writeJson(join(WORK_DIR, "baseline.json"), baseline);

  let feedback = null;
  let scope = null;
  let gates = null;
  let costUsd = 0;
  let attempts = 0;
  const maxAttempts = config.maxAttemptsPerRun ?? 3;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const budget = remainingRunBudget(queue, costUsd);
    if (budget <= 0) { log("Budget reached; stopping attempts."); break; }
    attempts = attempt;
    const promptPath = join(WORK_DIR, `prompt-${attempt}.md`);
    writeFileSync(promptPath, buildPrompt(item, { attempt, feedback }));
    log(`Attempt ${attempt}/${maxAttempts}: running agent`);
    const agentResult = runAgent(agent, promptPath, item, attempt, budget);
    costUsd += agentResult.costUsd;
    log(`  agent exit ${agentResult.exitCode}, cost $${agentResult.costUsd.toFixed(2)}`);

    scope = checkScope(item, base);
    if (!scope.ok) {
      log(`  scope: ${scope.violations.length} violation(s); reverting them`);
      revertFiles(scope.violations.map((v) => v.file), base);
      feedback = feedbackFrom(scope, null);
      const remaining = checkScope(item, base);
      if (!remaining.ok) { scope = remaining; continue; }
    }
    const files = checkScope(item, base).files;
    if (!files.length) {
      gates = null;
      feedback = (feedback ? feedback + "\n" : "") + "You made no in-scope changes. Build at least one build-order step.";
      log("  no in-scope changes");
      continue;
    }
    log("Gates:");
    gates = runGates(item, baseline, { log });
    if (gates.ok) { scope = checkScope(item, base); break; }
    feedback = [feedback && !scope.ok ? feedbackFrom(scope, null) : null, feedbackFrom(null, gates)].filter(Boolean).join("\n");
  }

  const finalScope = checkScope(item, base);
  const report = readReport();
  const missing = missingTargets(item);
  const landed = finalScope.ok && finalScope.files.length > 0 && gates?.ok;
  const outcome = !landed ? "failed" : report?.complete === true && missing.length === 0 ? "built" : "partial";
  const patchBytes = landed ? 0 : writePatch(base);
  const result = {
    id: item.id,
    outcome,
    base,
    attempts,
    costUsd: Math.round(costUsd * 100) / 100,
    files: finalScope.files,
    scopeViolations: finalScope.violations,
    gateSummary: gates ? summarizeGates(gates) : null,
    missingTargets: missing,
    report,
    patchBytes,
    reason: landed ? null : !finalScope.files.length ? "No in-scope changes." : !finalScope.ok ? "Scope violations remain." : "Gates failed after all attempts.",
  };
  writeJson(join(WORK_DIR, "result.json"), result);
  return result;
}

// ── record ───────────────────────────────────────────────────────────────────

function record(queue, item, outcome, options) {
  const result = options.result ? readJson(resolve(options.result)) : null;
  if (result && result.id !== item.id) fail(`result is for ${result.id}, not ${item.id}`);
  const now = new Date().toISOString();
  switch (outcome) {
    case "built":
    case "partial":
    case "failed": {
      item.runs = (item.runs ?? 0) + 1;
      item.attempts = (item.attempts ?? 0) + (result?.attempts ?? 0);
      item.lastRunAt = now;
      item.lastRunUrl = options.runUrl ?? item.lastRunUrl;
      item.gateSummary = result?.gateSummary ?? item.gateSummary;
      if (result?.report) item.report = result.report;
      if (result?.report?.followUps?.length) item.followUps = [...new Set([...(item.followUps ?? []), ...result.report.followUps])];
      if (outcome === "failed") {
        item.status = "failed";
        item.reason = options.reason ?? result?.reason ?? "Run failed.";
      } else {
        item.commitSha = options.commit ?? item.commitSha;
        item.builtFromSha256 = item.bundleSha256;
        const exhausted = outcome === "partial" && item.runs >= (config.maxRunsPerItem ?? Infinity);
        item.status = exhausted ? "failed" : outcome;
        item.reason = exhausted ? `Still partial after ${item.runs} runs; needs a human look.` : null;
      }
      if (result?.costUsd) {
        const month = currentMonth();
        if (queue.spend?.month !== month) queue.spend = { month, usd: 0 };
        queue.spend.usd = Math.round((queue.spend.usd + result.costUsd) * 100) / 100;
      }
      break;
    }
    case "retry":
      item.status = item.builtFromSha256 && item.builtFromSha256 !== item.bundleSha256 ? "stale" : "queued";
      item.runs = 0;
      item.reason = null;
      break;
    case "skip":
      item.status = "skipped";
      item.reason = options.reason ?? "Skipped by an administrator.";
      break;
    case "unskip":
      item.status = "queued";
      item.reason = null;
      break;
    default:
      fail(`unknown outcome '${outcome}'`);
  }
}

// ── cli ──────────────────────────────────────────────────────────────────────

function parseArgs(argv) {
  const positional = [];
  const options = {};
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    if (!arg.startsWith("--")) { positional.push(arg); continue; }
    const key = arg.slice(2).replace(/-([a-z])/g, (_, c) => c.toUpperCase());
    const next = argv[i + 1];
    if (next === undefined || next.startsWith("--")) options[key] = true;
    else { options[key] = next; i++; }
  }
  return { positional, options };
}

function printStatus(queue, json) {
  if (json) {
    console.log(JSON.stringify({ paused: queue.paused, spend: queue.spend, items: queue.items }, null, 2));
    return;
  }
  const counts = Object.fromEntries(STATUSES.map((status) => [status, queue.items.filter((item) => item.status === status).length]));
  console.log(`Evidence build queue — ${queue.items.length} item(s)${queue.paused ? " — PAUSED" : ""}`);
  console.log(STATUSES.filter((status) => counts[status]).map((status) => `${status}: ${counts[status]}`).join("  "));
  console.log(`Spend ${queue.spend?.month ?? currentMonth()}: $${monthSpend(queue).toFixed(2)}${config.budget?.monthlyUsd ? ` of $${config.budget.monthlyUsd}` : ""}`);
  console.log("");
  for (const item of sortItems(queue.items)) {
    const gates = item.gateSummary ? ` gates ${item.gateSummary.filter((g) => g.ok).length}/${item.gateSummary.length}` : "";
    console.log(`${item.status.padEnd(8)} ${item.id.padEnd(58)} rank ${String(item.rank ?? "-").padEnd(2)} runs ${item.runs ?? 0}${gates}${item.reason ? `  — ${item.reason}` : ""}`);
  }
}

function main() {
  const { positional, options } = parseArgs(process.argv.slice(2));
  const [command, target] = positional;
  const queue = loadQueue();
  const log = (message) => console.error(message);

  switch (command) {
    case "import": {
      const changes = importQueue(queue);
      saveQueue(queue);
      console.log(changes.length ? changes.join("\n") : "Queue already matches the evidence files.");
      return 0;
    }
    case "status":
      importQueue(queue);
      printStatus(queue, options.json);
      return 0;
    case "next": {
      importQueue(queue);
      if (queue.paused && !options.ignorePause) {
        if (options.json) console.log(JSON.stringify({ id: null, paused: true }));
        else console.log("Queue is paused.");
        return 0;
      }
      const item = nextItem(queue);
      if (options.json) console.log(JSON.stringify({ id: item?.id ?? null, paused: false }));
      else console.log(item ? item.id : "Nothing is queued.");
      return 0;
    }
    case "prompt": {
      importQueue(queue);
      const item = target === "next" ? nextItem(queue) : findItem(queue, target);
      if (!item) fail("nothing is queued");
      const prompt = buildPrompt(item);
      if (options.out) { mkdirSync(dirname(resolve(options.out)), { recursive: true }); writeFileSync(resolve(options.out), prompt); console.log(resolve(options.out)); }
      else console.log(prompt);
      return 0;
    }
    case "scope": {
      importQueue(queue);
      const result = checkScope(findItem(queue, target), options.base ?? "HEAD");
      if (options.json) console.log(JSON.stringify(result, null, 2));
      else {
        console.log(`${result.files.length} changed file(s), ${result.violations.length} violation(s)`);
        for (const v of result.violations) console.log(`  ${v.file}: ${v.reason}`);
      }
      return result.ok ? 0 : 1;
    }
    case "targets": {
      importQueue(queue);
      const missing = missingTargets(findItem(queue, target));
      console.log(missing.length ? missing.join("\n") : "Every declared build target exists.");
      return 0;
    }
    case "gates": {
      importQueue(queue);
      const item = findItem(queue, target);
      const baseline = options.baseline ? readJson(resolve(options.baseline)) : null;
      const only = options.only ? new Set(String(options.only).split(",")) : null;
      const gates = runGates(item, baseline, { only, log });
      if (options.writeBaseline) writeJson(resolve(options.writeBaseline), gates.results);
      if (options.json) console.log(JSON.stringify(gates, null, 2));
      else console.log(gates.ok ? "All gates passed." : "Gates failed.");
      return gates.ok ? 0 : 1;
    }
    case "run": {
      if (!options.agent) fail("run needs --agent claude or --agent '<mock command>'");
      const result = run(queue, target ?? "next", String(options.agent), log);
      console.log(JSON.stringify({ id: result.id, outcome: result.outcome, reason: result.reason ?? null }));
      return 0;
    }
    case "record": {
      importQueue(queue);
      const item = findItem(queue, target);
      if (!options.outcome) fail("record needs --outcome built|partial|failed|retry|skip|unskip");
      record(queue, item, String(options.outcome), options);
      saveQueue(queue);
      console.log(`${item.id}: ${item.status}`);
      return 0;
    }
    case "pause":
    case "resume":
      importQueue(queue);
      queue.paused = command === "pause";
      saveQueue(queue);
      console.log(queue.paused ? "Queue paused." : "Queue resumed.");
      return 0;
    default:
      console.error("Usage: node scripts/evidence-build.mjs <import|status|next|prompt|scope|targets|gates|run|record|pause|resume> [id] [options]");
      return 2;
  }
}

process.exit(main());
