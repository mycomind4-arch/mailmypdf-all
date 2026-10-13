import { findStudioProject } from "@/studio/domain/studio-project";
import { isLocalDevelopmentHost } from "@/studio/access";
import type {
  EvidenceBuildRun,
  EvidenceQueue,
  EvidenceQueueAction,
  EvidenceQueueConfigSummary,
  EvidenceQueueSetup,
  EvidenceQueueSnapshot,
} from "@/studio/evidence-queue-types";

/**
 * Server side of Studio > Build Queue.
 *
 * The queue is a committed file (build-specs/evidence-files/build-queue.json)
 * shared by the cloud builder (.github/workflows/evidence-build.yml) and
 * Studio. Studio reads it and changes it through the GitHub contents API with
 * the file's blob sha, so a concurrent builder commit is never overwritten,
 * and starts builds with workflow_dispatch. Without GITHUB_ACCESS_TOKEN, a
 * local development server falls back to the file on disk (reads and queue
 * edits only; starting a cloud build needs the token).
 *
 * The status transitions here mirror `record` in scripts/evidence-build.mjs.
 */

export const QUEUE_PATH = "build-specs/evidence-files/build-queue.json";
export const CONFIG_PATH = "build-specs/evidence-files/build-queue.config.json";
export const WORKFLOW_FILE = "evidence-build.yml";
const ITEM_ID = /^[a-z0-9][a-z0-9-]*\/[a-z0-9][a-z0-9-]*$/;
const CLAUDE_SECRETS = ["ANTHROPIC_API_KEY", "CLAUDE_CODE_OAUTH_TOKEN"] as const;

export type {
  EvidenceBuildRun,
  EvidenceQueue,
  EvidenceQueueAction,
  EvidenceQueueConfigSummary,
  EvidenceQueueItem,
  EvidenceQueueSetup,
  EvidenceQueueSnapshot,
  EvidenceQueueStatus,
} from "@/studio/evidence-queue-types";

export class EvidenceQueueError extends Error {
  constructor(message: string, readonly status = 400) {
    super(message);
  }
}

function repository(): string {
  const project = findStudioProject("mailmypdf");
  if (!project) throw new EvidenceQueueError("MailMyPDF Studio project is not configured.", 500);
  const url = new URL(project.repoUrl);
  const [owner, name] = url.pathname.replace(/^\/+|\/+$/g, "").replace(/\.git$/, "").split("/");
  if (url.hostname !== "github.com" || !owner || !name) throw new EvidenceQueueError("Studio project repository is not a GitHub repository.", 500);
  return `${owner}/${name}`;
}

function branch(): string {
  return findStudioProject("mailmypdf")?.defaultBranch ?? "main";
}

function token(): string | null {
  return process.env.GITHUB_ACCESS_TOKEN?.trim() || process.env.GITHUB_TOKEN?.trim() || null;
}

async function github(path: string, init: RequestInit = {}): Promise<Response> {
  const accessToken = token();
  if (!accessToken) throw new EvidenceQueueError("GITHUB_ACCESS_TOKEN is not configured on the server.", 503);
  return fetch(`https://api.github.com${path}`, {
    ...init,
    headers: {
      Accept: "application/vnd.github+json",
      Authorization: `Bearer ${accessToken}`,
      "X-GitHub-Api-Version": "2022-11-28",
      "User-Agent": "mailmypdf-studio",
      ...(init.body ? { "Content-Type": "application/json" } : {}),
      ...init.headers,
    },
  });
}

function decodeBase64Utf8(value: string): string {
  const binary = atob(value.replace(/\s+/g, ""));
  return new TextDecoder().decode(Uint8Array.from(binary, (char) => char.charCodeAt(0)));
}

function encodeBase64Utf8(value: string): string {
  let binary = "";
  for (const byte of new TextEncoder().encode(value)) binary += String.fromCharCode(byte);
  return btoa(binary);
}

async function readRemoteFile(path: string): Promise<{ text: string; sha: string } | null> {
  const response = await github(`/repos/${repository()}/contents/${path}?ref=${encodeURIComponent(branch())}`);
  if (response.status === 404) return null;
  if (!response.ok) throw new EvidenceQueueError(`GitHub returned ${response.status} reading ${path}.`, 502);
  const body = (await response.json()) as { content?: string; encoding?: string; sha: string };
  if (body.content && body.encoding !== "none") return { text: decodeBase64Utf8(body.content), sha: body.sha };
  // Files over 1 MB come back without content; the blob API serves them up to 100 MB.
  const blob = await github(`/repos/${repository()}/git/blobs/${body.sha}`);
  if (!blob.ok) throw new EvidenceQueueError(`GitHub returned ${blob.status} reading ${path}.`, 502);
  const blobBody = (await blob.json()) as { content?: string };
  return { text: decodeBase64Utf8(blobBody.content ?? ""), sha: body.sha };
}

async function localRoot(): Promise<string> {
  const { resolveProjectRoot } = await import("@/studio/domain/studio-project");
  const project = findStudioProject("mailmypdf");
  if (!project) throw new EvidenceQueueError("MailMyPDF Studio project is not configured.", 500);
  return resolveProjectRoot(project);
}

async function readLocalFile(path: string): Promise<string | null> {
  const { promises: fs } = await import("node:fs");
  const nodePath = await import("node:path");
  try {
    return await fs.readFile(nodePath.join(await localRoot(), path), "utf8");
  } catch {
    return null;
  }
}

function emptyQueue(): EvidenceQueue {
  return { version: 1, updatedAt: null, paused: false, spend: { month: null, usd: 0 }, items: [] };
}

function summarizeConfig(text: string | null): EvidenceQueueConfigSummary {
  if (!text) return { model: null, maxAttemptsPerRun: null, maxRunsPerItem: null, monthlyBudgetUsd: null, perRunBudgetUsd: null };
  const config = JSON.parse(text) as {
    agent?: { model?: string };
    maxAttemptsPerRun?: number;
    maxRunsPerItem?: number;
    budget?: { monthlyUsd?: number; perRunUsd?: number };
  };
  return {
    model: config.agent?.model ?? null,
    maxAttemptsPerRun: config.maxAttemptsPerRun ?? null,
    maxRunsPerItem: config.maxRunsPerItem ?? null,
    monthlyBudgetUsd: config.budget?.monthlyUsd ?? null,
    perRunBudgetUsd: config.budget?.perRunUsd ?? null,
  };
}

async function recentRuns(): Promise<EvidenceBuildRun[]> {
  const response = await github(`/repos/${repository()}/actions/workflows/${WORKFLOW_FILE}/runs?per_page=10`);
  if (!response.ok) return [];
  const body = (await response.json()) as {
    workflow_runs?: { id: number; display_title?: string; name?: string; status: string; conclusion: string | null; event: string; created_at: string; html_url: string }[];
  };
  return (body.workflow_runs ?? []).map((run) => ({
    id: run.id,
    title: run.display_title ?? run.name ?? "Evidence build",
    status: run.status,
    conclusion: run.conclusion,
    event: run.event,
    createdAt: run.created_at,
    url: run.html_url,
  }));
}

async function setupStatus(queueFileOnMain: boolean): Promise<EvidenceQueueSetup> {
  const repo = repository();
  const base: EvidenceQueueSetup = {
    githubTokenConfigured: Boolean(token()),
    repository: repo,
    workflowOnMain: null,
    claudeSecretConfigured: null,
    queueFileOnMain,
    secretsUrl: `https://github.com/${repo}/settings/secrets/actions`,
  };
  if (!token()) return base;
  const [workflow, secrets] = await Promise.all([
    github(`/repos/${repo}/actions/workflows/${WORKFLOW_FILE}`),
    github(`/repos/${repo}/actions/secrets?per_page=100`),
  ]);
  base.workflowOnMain = workflow.ok ? true : workflow.status === 404 ? false : null;
  if (secrets.ok) {
    const body = (await secrets.json()) as { secrets?: { name: string }[] };
    const names = new Set((body.secrets ?? []).map((secret) => secret.name));
    base.claudeSecretConfigured = CLAUDE_SECRETS.some((name) => names.has(name));
  }
  return base;
}

export async function loadEvidenceQueue(request: Request): Promise<EvidenceQueueSnapshot> {
  if (token()) {
    const [queueFile, configFile, runs] = await Promise.all([readRemoteFile(QUEUE_PATH), readRemoteFile(CONFIG_PATH), recentRuns()]);
    return {
      source: "github",
      queue: queueFile ? (JSON.parse(queueFile.text) as EvidenceQueue) : emptyQueue(),
      config: summarizeConfig(configFile?.text ?? null),
      runs,
      setup: await setupStatus(Boolean(queueFile)),
    };
  }
  if (!isLocalDevelopmentHost(new URL(request.url).host)) {
    throw new EvidenceQueueError("Build Queue needs GITHUB_ACCESS_TOKEN on the server to read the queue from GitHub.", 503);
  }
  const [queueText, configText] = await Promise.all([readLocalFile(QUEUE_PATH), readLocalFile(CONFIG_PATH)]);
  return {
    source: "local",
    queue: queueText ? (JSON.parse(queueText) as EvidenceQueue) : emptyQueue(),
    config: summarizeConfig(configText),
    runs: [],
    setup: await setupStatus(Boolean(queueText)),
  };
}

/** Pure queue mutation; mirrors `record` and `pause`/`resume` in scripts/evidence-build.mjs. */
export function applyQueueAction(queue: EvidenceQueue, action: EvidenceQueueAction): string {
  if (action.action === "pause" || action.action === "resume") {
    queue.paused = action.action === "pause";
    return queue.paused ? "pause the evidence build queue" : "resume the evidence build queue";
  }
  if (action.action === "build-next" || action.action === "build-item") throw new EvidenceQueueError("Build actions do not edit the queue.");
  const item = queue.items.find((candidate) => candidate.id === action.item);
  if (!item) throw new EvidenceQueueError(`Unknown queue item ${action.item}.`, 404);
  switch (action.action) {
    case "retry":
      item.status = item.builtFromSha256 && item.builtFromSha256 !== item.bundleSha256 ? "stale" : "queued";
      item.runs = 0;
      item.reason = null;
      return `retry ${item.id}`;
    case "skip":
      item.status = "skipped";
      item.reason = "Skipped by an administrator in Studio.";
      return `skip ${item.id}`;
    case "unskip":
      item.status = "queued";
      item.reason = null;
      return `unskip ${item.id}`;
  }
}

/**
 * Read-modify-write of the queue on main through the contents API, retried
 * when the builder commits in between. `mutate` returns a commit summary, or
 * null when it changed nothing (no commit is made).
 */
export async function mutateRemoteQueue(mutate: (queue: EvidenceQueue) => string | null, source = "via Studio"): Promise<string | null> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const file = await readRemoteFile(QUEUE_PATH);
    if (!file) throw new EvidenceQueueError("The queue file is not on main yet.", 409);
    const queue = JSON.parse(file.text) as EvidenceQueue;
    const summary = mutate(queue);
    if (!summary) return null;
    queue.updatedAt = new Date().toISOString();
    const response = await github(`/repos/${repository()}/contents/${QUEUE_PATH}`, {
      method: "PUT",
      body: JSON.stringify({
        message: `chore(factory): ${summary} (${source})`,
        content: encodeBase64Utf8(JSON.stringify(queue, null, 2) + "\n"),
        sha: file.sha,
        branch: branch(),
      }),
    });
    if (response.ok) return summary;
    if (response.status !== 409 && response.status !== 422) {
      throw new EvidenceQueueError(`GitHub returned ${response.status} updating the queue.`, 502);
    }
  }
  throw new EvidenceQueueError("The queue kept changing underneath this update; try again.", 409);
}

export function githubQueueConfigured(): boolean {
  return Boolean(token());
}

async function updateRemoteQueue(action: EvidenceQueueAction): Promise<void> {
  await mutateRemoteQueue((queue) => applyQueueAction(queue, action));
}

async function updateLocalQueue(action: EvidenceQueueAction): Promise<void> {
  const { promises: fs } = await import("node:fs");
  const nodePath = await import("node:path");
  const path = nodePath.join(await localRoot(), QUEUE_PATH);
  const queue = JSON.parse(await fs.readFile(path, "utf8")) as EvidenceQueue;
  applyQueueAction(queue, action);
  queue.updatedAt = new Date().toISOString();
  await fs.writeFile(path, JSON.stringify(queue, null, 2) + "\n");
}

async function dispatchBuild(item: string | null, stage: "build" | "research"): Promise<void> {
  const response = await github(`/repos/${repository()}/actions/workflows/${WORKFLOW_FILE}/dispatches`, {
    method: "POST",
    body: JSON.stringify({ ref: branch(), inputs: { item: item ?? "", stage } }),
  });
  if (response.status === 404) throw new EvidenceQueueError("The evidence-build workflow is not on main yet. Push main first.", 409);
  if (!response.ok) throw new EvidenceQueueError(`GitHub returned ${response.status} starting the build.`, 502);
}

export function parseQueueAction(value: unknown): EvidenceQueueAction {
  const body = (value ?? {}) as { action?: unknown; item?: unknown; stage?: unknown };
  const action = typeof body.action === "string" ? body.action : "";
  const item = typeof body.item === "string" ? body.item : "";
  const stage = body.stage === "research" ? "research" : "build";
  if (action === "build-next") return { action, stage };
  if (action === "pause" || action === "resume") return { action };
  if (action === "build-item") {
    if (!ITEM_ID.test(item)) throw new EvidenceQueueError("A valid queue item id is required.");
    return { action, item, stage };
  }
  if (action === "retry" || action === "skip" || action === "unskip") {
    if (!ITEM_ID.test(item)) throw new EvidenceQueueError("A valid queue item id is required.");
    return { action, item };
  }
  throw new EvidenceQueueError("Unknown Build Queue action.");
}

export async function performQueueAction(request: Request, action: EvidenceQueueAction): Promise<void> {
  if (action.action === "build-next" || action.action === "build-item") {
    if (!token()) throw new EvidenceQueueError("Starting a cloud build needs GITHUB_ACCESS_TOKEN on the server.", 503);
    return dispatchBuild(action.action === "build-item" ? action.item : null, action.stage ?? "build");
  }
  if (token()) return updateRemoteQueue(action);
  if (!isLocalDevelopmentHost(new URL(request.url).host)) {
    throw new EvidenceQueueError("Queue edits need GITHUB_ACCESS_TOKEN on the server.", 503);
  }
  return updateLocalQueue(action);
}
