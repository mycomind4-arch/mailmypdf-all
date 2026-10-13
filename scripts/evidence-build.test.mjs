// Exercises scripts/evidence-build.mjs end to end against a throwaway git
// repository with mock agents. No model is called: each "agent" is a small
// node script that edits files the way a real builder might (in scope, out of
// scope, failing a gate then fixing it, changing a price).
import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

const SCRIPT = join(dirname(fileURLToPath(import.meta.url)), "evidence-build.mjs");
const ID = "notice-respond/demo-response";

function write(root, path, content) {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), typeof content === "string" ? content : JSON.stringify(content, null, 2) + "\n");
}

function sh(root, command) {
  const result = spawnSync(command, { cwd: root, shell: true, encoding: "utf8" });
  assert.equal(result.status, 0, `${command}: ${result.stderr}`);
  return result.stdout;
}

function fixture() {
  const root = mkdtempSync(join(tmpdir(), "evidence-build-"));
  write(root, "build-specs/evidence-files/build-queue.config.json", {
    version: 1,
    evidenceRoot: "build-specs/evidence-files",
    queueFile: "build-specs/evidence-files/build-queue.json",
    workDir: ".evidence-build",
    verticalOrder: ["notice-respond"],
    maxAttemptsPerRun: 3,
    maxRunsPerItem: 2,
    budget: { monthlyUsd: 100, perRunUsd: 20 },
    agent: { model: "unused", allowedTools: ["Read"], disallowedTools: [] },
    scope: {
      allowedPaths: ["{vertical}/workflows/{id}/**", "legacy.txt"],
      forbiddenPaths: ["AGENTS.md", "build-specs/**", "packages/pricing/**/*.json.lock"],
      deletionOnlyPaths: { paths: ["scripts/allowlist.mjs"] },
      ignoredPaths: [".evidence-build/**"],
    },
    gates: [
      { id: "always", label: "Always passes", command: "node -e \"process.exit(0)\"", mode: "required" },
      { id: "no-broken", label: "No BROKEN marker", command: "! grep -r BROKEN notice-respond", mode: "required" },
      {
        id: "pricing-guard", label: "Prices", mode: "invariant", invariant: "pricing",
        command: "node -e \"console.log(JSON.stringify(require('./packages/pricing/catalog.json')))\"",
      },
      {
        id: "legacy", label: "Legacy count", command: "node -e \"const n=require('fs').readFileSync('legacy.txt','utf8').split('\\n').filter(Boolean).length; for(let i=0;i<n;i++) console.log('error TS1'); process.exit(n?1:0)\"",
        mode: "no-regression", countPattern: "error TS\\d+",
      },
    ],
  });
  write(root, "build-specs/evidence-files/notice-respond/_shared/core.evidence.json", {
    kind: "shared", identity: { id: "core", vertical: "notice-respond" },
    buildTargets: { engines: ["packages/engine/src/ (exists)"], migrations: ["build-specs/forbidden.md"] },
  });
  write(root, "build-specs/evidence-files/notice-respond/demo-response.evidence.json", {
    kind: "workflow", extends: ["_shared/core"],
    identity: { id: "demo-response", canonicalId: ID, title: "Demo", vertical: "notice-respond", selectionRank: 1 },
    buildTargets: {
      steps: ["notice-respond/workflows/demo-response/start/index.tsx (create)"],
      pricing: ["packages/pricing/catalog.json (exists)"],
      registry: ["Consolidate the alias (prose, not a path)"],
    },
  });
  write(root, "packages/pricing/catalog.json", {
    catalog: [{ workflowId: "existing", basePriceCents: 4999, commercialStatus: "production" }],
    fulfillment: { standardCostCents: 105 }, mailClassPrices: {}, prices: {},
  });
  write(root, "scripts/allowlist.mjs", "a\nb\nc\n");
  write(root, "legacy.txt", "one\ntwo\n");
  write(root, "AGENTS.md", "rules\n");
  write(root, ".gitignore", ".evidence-build/\n");
  sh(root, "git init -q -b main && git -c user.email=t@t -c user.name=t add -A && git -c user.email=t@t -c user.name=t commit -qm init");
  return root;
}

function cli(root, args, extraEnv = {}) {
  const result = spawnSync(process.execPath, [SCRIPT, ...args], {
    cwd: root, encoding: "utf8",
    env: { ...process.env, EVIDENCE_BUILD_ROOT: root, EVIDENCE_BUILD_CONFIG: join(root, "build-specs/evidence-files/build-queue.config.json"), ...extraEnv },
  });
  return { status: result.status, stdout: result.stdout, stderr: result.stderr };
}

function agent(root, name, body) {
  const path = join(root, "..", `${name}-${Math.random().toString(36).slice(2)}.mjs`);
  writeFileSync(path, `import { mkdirSync, writeFileSync, readFileSync } from "node:fs";\nconst attempt = Number(process.env.EVIDENCE_BUILD_ATTEMPT);\nconst w = (p, c) => { mkdirSync(p.split("/").slice(0, -1).join("/") || ".", { recursive: true }); writeFileSync(p, c); };\n${body}\n`);
  return `node ${path}`;
}

function result(root) {
  return JSON.parse(readFileSync(join(root, ".evidence-build/result.json"), "utf8"));
}

function queue(root) {
  return JSON.parse(readFileSync(join(root, "build-specs/evidence-files/build-queue.json"), "utf8"));
}

test("import builds one item per workflow file with a bundle hash over its extends chain", () => {
  const root = fixture();
  try {
    assert.match(cli(root, ["import"]).stdout, /added notice-respond\/demo-response/);
    const [item] = queue(root).items;
    assert.equal(item.status, "queued");
    assert.match(item.bundleSha256, /^[0-9a-f]{64}$/);
    assert.equal(cli(root, ["next"]).stdout.trim(), ID);

    // Changing the inherited core changes the hash; a queued item stays queued.
    write(root, "build-specs/evidence-files/notice-respond/_shared/core.evidence.json", { kind: "shared", identity: { id: "core" }, buildTargets: {} });
    assert.match(cli(root, ["import"]).stdout, /updated/);
    assert.notEqual(queue(root).items[0].bundleSha256, item.bundleSha256);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("a complete in-scope build lands as built and a later evidence change marks it stale", () => {
  const root = fixture();
  try {
    cli(root, ["import"]);
    sh(root, "git -c user.email=t@t -c user.name=t add -A && git -c user.email=t@t -c user.name=t commit -qm queue");
    const good = agent(root, "good", `
w("notice-respond/workflows/demo-response/start/index.tsx", "export {};\\n");
w(".evidence-build/report.json", JSON.stringify({ complete: true, summary: "done", done: ["steps"], remaining: [], followUps: ["apply migration X"] }));`);
    const run = cli(root, ["run", "next", "--agent", good]);
    assert.equal(run.status, 0, run.stderr);
    const outcome = result(root);
    assert.equal(outcome.outcome, "built", JSON.stringify(outcome, null, 2));
    assert.equal(outcome.attempts, 1);
    assert.deepEqual(outcome.files, ["notice-respond/workflows/demo-response/start/index.tsx"]);
    assert.equal(existsSync(join(root, "build-specs/evidence-files/build-queue.json")) && queue(root).items[0].status, "queued", "run never writes the queue");

    cli(root, ["record", ID, "--outcome", "built", "--result", ".evidence-build/result.json", "--commit", "abc123", "--run-url", "https://example/run/1"]);
    let item = queue(root).items[0];
    assert.equal(item.status, "built");
    assert.equal(item.commitSha, "abc123");
    assert.deepEqual(item.followUps, ["apply migration X"]);
    assert.equal(cli(root, ["next"]).stdout.trim(), "Nothing is queued.");

    write(root, "build-specs/evidence-files/notice-respond/demo-response.evidence.json",
      readFileSync(join(root, "build-specs/evidence-files/notice-respond/demo-response.evidence.json"), "utf8").replace('"Demo"', '"Demo v2"'));
    assert.match(cli(root, ["import"]).stdout, /stale notice-respond\/demo-response/);
    item = queue(root).items[0];
    assert.equal(item.status, "stale");
    assert.equal(cli(root, ["next"]).stdout.trim(), ID);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("out-of-scope and forbidden edits are reverted and reported, in-scope work still lands as partial", () => {
  const root = fixture();
  try {
    const stray = agent(root, "stray", `
w("AGENTS.md", "rewritten rules\\n");
w("somewhere/else.ts", "x\\n");
w("build-specs/forbidden.md", "inherited target, but build-specs is forbidden\\n");
w("packages/engine/src/new-engine.ts", "export const e = 1;\\n");
w("notice-respond/workflows/demo-response/start/index.tsx", "export {};\\n");`);
    cli(root, ["run", ID, "--agent", stray]);
    const outcome = result(root);
    assert.equal(outcome.outcome, "partial", "no report => partial, not built");
    assert.deepEqual(outcome.files.sort(), ["notice-respond/workflows/demo-response/start/index.tsx", "packages/engine/src/new-engine.ts"]);
    assert.equal(readFileSync(join(root, "AGENTS.md"), "utf8"), "rules\n", "forbidden file restored");
    assert.equal(existsSync(join(root, "somewhere/else.ts")), false, "untracked out-of-scope file removed");
    assert.equal(existsSync(join(root, "build-specs/forbidden.md")), false, "forbidden beats inherited target");
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("gate failures are fed back and a later attempt can fix them", () => {
  const root = fixture();
  try {
    const flaky = agent(root, "flaky", `
w("notice-respond/workflows/demo-response/start/index.tsx", attempt === 1 ? "BROKEN\\n" : "export {};\\n");
w(".evidence-build/report.json", JSON.stringify({ complete: true, summary: "fixed", remaining: [] }));`);
    cli(root, ["run", ID, "--agent", flaky]);
    const outcome = result(root);
    assert.equal(outcome.outcome, "built");
    assert.equal(outcome.attempts, 2);
    const secondPrompt = readFileSync(join(root, ".evidence-build/prompt-2.md"), "utf8");
    assert.match(secondPrompt, /Gate failed: No BROKEN marker/);
    assert.match(secondPrompt, /BROKEN/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("changing an existing price or adding a live profile fails the run and keeps a patch", () => {
  const root = fixture();
  try {
    const greedy = agent(root, "greedy", `
const catalog = JSON.parse(readFileSync("packages/pricing/catalog.json", "utf8"));
catalog.catalog[0].basePriceCents = 9999;
catalog.catalog.push({ workflowId: "demo-response", basePriceCents: 2999, commercialStatus: "production" });
w("packages/pricing/catalog.json", JSON.stringify(catalog));
w("notice-respond/workflows/demo-response/start/index.tsx", "export {};\\n");`);
    cli(root, ["run", ID, "--agent", greedy]);
    const outcome = result(root);
    assert.equal(outcome.outcome, "failed");
    assert.equal(outcome.attempts, 3);
    const pricing = outcome.gateSummary.find((gate) => gate.id === "pricing-guard");
    assert.equal(pricing.ok, false);
    assert.match(pricing.note, /existing\.basePriceCents changed/);
    assert.match(pricing.note, /new profile demo-response is 'production'/);
    assert.ok(readFileSync(join(root, ".evidence-build/patch.diff"), "utf8").includes("demo-response"));

    cli(root, ["record", ID, "--outcome", "failed", "--result", ".evidence-build/result.json"]);
    assert.equal(queue(root).items[0].status, "failed");
    assert.equal(cli(root, ["next"]).stdout.trim(), "Nothing is queued.");
    cli(root, ["record", ID, "--outcome", "retry"]);
    assert.equal(queue(root).items[0].status, "queued");
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("a new test-mode price profile is allowed", () => {
  const root = fixture();
  try {
    const fair = agent(root, "fair", `
const catalog = JSON.parse(readFileSync("packages/pricing/catalog.json", "utf8"));
catalog.catalog.push({ workflowId: "demo-response", basePriceCents: 2999, commercialStatus: "test" });
w("packages/pricing/catalog.json", JSON.stringify(catalog));
w("notice-respond/workflows/demo-response/start/index.tsx", "export {};\\n");`);
    cli(root, ["run", ID, "--agent", fair]);
    assert.equal(result(root).outcome, "partial");
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("deletion-only paths accept removals and reject additions; no-regression gates compare counts", () => {
  const root = fixture();
  try {
    const shrink = agent(root, "shrink", `
w("scripts/allowlist.mjs", "a\\nc\\n");
w("legacy.txt", "one\\n");
w("notice-respond/workflows/demo-response/start/index.tsx", "export {};\\n");`);
    cli(root, ["run", ID, "--agent", shrink]);
    let outcome = result(root);
    assert.equal(outcome.outcome, "partial", JSON.stringify(outcome.scopeViolations));
    assert.match(outcome.gateSummary.find((gate) => gate.id === "legacy").note, /pre-existing failure/);
    sh(root, "git checkout -q -- . && git clean -fdq");

    const grow = agent(root, "grow", `
w("scripts/allowlist.mjs", "a\\nb\\nc\\nnew-legacy-entry\\n");
w("legacy.txt", "one\\ntwo\\nthree\\n");
w("notice-respond/workflows/demo-response/start/index.tsx", "export {};\\n");`);
    cli(root, ["run", ID, "--agent", grow]);
    outcome = result(root);
    assert.equal(outcome.outcome, "failed");
    assert.match(outcome.gateSummary.find((gate) => gate.id === "legacy").note, /regression: 3 failures\/errors vs 2/);
    assert.equal(readFileSync(join(root, "scripts/allowlist.mjs"), "utf8"), "a\nb\nc\n", "addition to deletion-only path reverted");
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("pause stops next unless an explicit item is requested; the monthly budget stops runs", () => {
  const root = fixture();
  try {
    cli(root, ["pause"]);
    assert.equal(cli(root, ["next", "--json"]).stdout.trim(), JSON.stringify({ id: null, paused: true }));
    assert.equal(JSON.parse(cli(root, ["next", "--json", "--ignore-pause"]).stdout).id, ID);
    cli(root, ["resume"]);

    const q = queue(root);
    q.spend = { month: new Date().toISOString().slice(0, 7), usd: 100 };
    write(root, "build-specs/evidence-files/build-queue.json", q);
    const run = cli(root, ["run", "next", "--agent", "node -e 0"]);
    assert.match(run.stdout, /Monthly agent budget reached/);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

test("prompt names targets, drops forbidden inherited targets and rejects bad ids", () => {
  const root = fixture();
  try {
    const prompt = cli(root, ["prompt", ID]).stdout;
    assert.match(prompt, /notice-respond\/workflows\/demo-response\/start\/index\.tsx` \(steps, create\)/);
    assert.match(prompt, /packages\/engine\/src\/` \(engines/);
    assert.doesNotMatch(prompt, /build-specs\/forbidden\.md` \(/);
    assert.doesNotMatch(prompt, /Consolidate/);
    assert.match(prompt, /report\.json/);
    assert.equal(cli(root, ["prompt", "../../etc/passwd"]).status, 2);
  } finally { rmSync(root, { recursive: true, force: true }); }
});

// ── landing (.github/scripts/evidence-build-land.sh) against a local bare remote ──

const LAND = join(dirname(fileURLToPath(import.meta.url)), "..", ".github/scripts/evidence-build-land.sh");
const GIT_ID = "-c user.email=t@t -c user.name=t";

function landFixture() {
  const root = fixture();
  cli(root, ["import"]);
  sh(root, `git ${GIT_ID} add -A && git ${GIT_ID} commit -qm queue`);
  const remote = `${root}-remote.git`;
  sh(root, `git clone -q --bare . ${remote}`);
  const other = `${root}-other`;
  sh(root, `git clone -q ${remote} ${other}`);
  return { root, remote, other };
}

function land(root, remote, outcome, extraEnv = {}) {
  return spawnSync("bash", [LAND], {
    cwd: root, encoding: "utf8",
    env: {
      ...process.env,
      ITEM: ID, OUTCOME: outcome, RUN_URL: "https://example/run/9",
      EB: `${process.execPath} ${SCRIPT}`,
      EVIDENCE_BUILD_ROOT: root,
      EVIDENCE_BUILD_CONFIG: join(root, "build-specs/evidence-files/build-queue.config.json"),
      EVIDENCE_BUILD_REMOTE: remote,
      GITHUB_TOKEN: "unused", GITHUB_REPOSITORY: "owner/repo", GITHUB_WORKSPACE: root,
      GITHUB_OUTPUT: join(root, ".evidence-build/github-output"),
      ...extraEnv,
    },
  });
}

function remoteFile(remote, path) {
  return spawnSync("git", ["--git-dir", remote, "show", `main:${path}`], { encoding: "utf8" }).stdout;
}

function cleanup(...dirs) {
  for (const dir of dirs) rmSync(dir, { recursive: true, force: true });
}

test("landing pushes the work and the queue record on top of a concurrent Studio queue change", () => {
  const { root, remote, other } = landFixture();
  try {
    const good = agent(root, "good", `
w("notice-respond/workflows/demo-response/start/index.tsx", "export const built = true;\\n");
w(".evidence-build/report.json", JSON.stringify({ complete: true, summary: "Demo works end to end.", remaining: [] }));`);
    cli(root, ["run", ID, "--agent", good]);
    assert.equal(result(root).outcome, "built");

    // Meanwhile an administrator pauses the queue from Studio (a commit to main).
    const q = JSON.parse(readFileSync(join(other, "build-specs/evidence-files/build-queue.json"), "utf8"));
    q.paused = true;
    write(other, "build-specs/evidence-files/build-queue.json", q);
    sh(other, `git ${GIT_ID} commit -qam "pause from Studio" && git push -q origin main`);

    const landed = land(root, remote, "built");
    assert.equal(landed.status, 0, landed.stderr + landed.stdout);
    assert.equal(remoteFile(remote, "notice-respond/workflows/demo-response/start/index.tsx"), "export const built = true;\n");
    const remoteQueue = JSON.parse(remoteFile(remote, "build-specs/evidence-files/build-queue.json"));
    assert.equal(remoteQueue.paused, true, "Studio's pause survives");
    assert.equal(remoteQueue.items[0].status, "built");
    assert.equal(remoteQueue.items[0].lastRunUrl, "https://example/run/9");
    const log = spawnSync("git", ["--git-dir", remote, "log", "--format=%s", "-3", "main"], { encoding: "utf8" }).stdout.trim().split("\n");
    assert.deepEqual(log, [
      `chore(factory): record evidence build built for ${ID}`,
      `feat(factory): build ${ID} from its evidence file (built)`,
      "pause from Studio",
    ]);
    const body = spawnSync("git", ["--git-dir", remote, "log", "--format=%b", "-1", "main~1"], { encoding: "utf8" }).stdout;
    assert.match(body, /Demo works end to end\./);
    assert.equal(remoteQueue.items[0].commitSha, spawnSync("git", ["--git-dir", remote, "rev-parse", "main~1"], { encoding: "utf8" }).stdout.trim());
  } finally { cleanup(root, remote, other); }
});

test("landing records a failure, with a patch, when the work conflicts with newer main", () => {
  const { root, remote, other } = landFixture();
  try {
    const good = agent(root, "good", `w("notice-respond/workflows/demo-response/start/index.tsx", "export const mine = 1;\\n");`);
    cli(root, ["run", ID, "--agent", good]);
    write(other, "notice-respond/workflows/demo-response/start/index.tsx", "export const theirs = 2;\n");
    sh(other, `git ${GIT_ID} add -A && git ${GIT_ID} commit -qm "someone else built it" && git push -q origin main`);

    const landed = land(root, remote, "partial");
    assert.equal(landed.status, 0, landed.stderr + landed.stdout);
    assert.equal(remoteFile(remote, "notice-respond/workflows/demo-response/start/index.tsx"), "export const theirs = 2;\n");
    const item = JSON.parse(remoteFile(remote, "build-specs/evidence-files/build-queue.json")).items[0];
    assert.equal(item.status, "failed");
    assert.match(item.reason, /conflicted with newer commits/);
    assert.match(readFileSync(join(root, ".evidence-build/patch.diff"), "utf8"), /mine = 1/);
  } finally { cleanup(root, remote, other); }
});

test("landing refuses a diff that contains a credential", () => {
  const { root, remote, other } = landFixture();
  try {
    const leaky = agent(root, "leaky", `w("notice-respond/workflows/demo-response/start/index.tsx", "const k = 'sk-ant-SECRET-123';\\n");`);
    cli(root, ["run", ID, "--agent", leaky]);
    const landed = land(root, remote, "partial", { SCAN_A: "sk-ant-SECRET-123" });
    assert.equal(landed.status, 0, landed.stderr + landed.stdout);
    assert.equal(remoteFile(remote, "notice-respond/workflows/demo-response/start/index.tsx"), "");
    const item = JSON.parse(remoteFile(remote, "build-specs/evidence-files/build-queue.json")).items[0];
    assert.equal(item.status, "failed");
    assert.match(item.reason, /credential/);
  } finally { cleanup(root, remote, other); }
});
