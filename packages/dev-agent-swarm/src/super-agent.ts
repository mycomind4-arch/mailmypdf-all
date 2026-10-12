import { promises as fs } from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { planAgentTeam } from "./team-planner";
import { runAgentCli, type AgentCallResult } from "./providers";
import { prepareWorktree, runDir, runsDir } from "./orchestrator";
import type { AgentProviderName, AgentRole, AgentRunBudget } from "./types";

/**
 * The Super Agent is the one place where delegation is explicit:
 *
 *   planner -> bounded read-only specialists -> tool-enabled supervisor
 *
 * Specialists never edit the worktree. The final supervisor gets their
 * reports, can inspect the repository with its provider's normal tools, and
 * owns all edits. This keeps parallel advice useful without creating
 * competing writers or an unbounded recursive agent loop.
 */
export type SuperAgentRequest = {
  repoRoot: string;
  verticalId: string;
  workflowId: string;
  instructions: string;
  provider?: AgentProviderName;
  model?: string;
  requestedRoles?: AgentRole[];
  budget?: Partial<AgentRunBudget>;
};

export type SuperAgentResult = {
  runId: string;
  worktreeDir: string;
  supervisor: AgentCallResult;
  specialists: Array<{ role: AgentRole; result: AgentCallResult }>;
};

const MAX_SPECIALISTS = 6;
const DEFAULT_TIMEOUT_MS = 15 * 60 * 1000;

async function mapWithConcurrency<T, R>(items: T[], limit: number, fn: (item: T) => Promise<R>): Promise<R[]> {
  const results: R[] = [];
  let next = 0;
  async function worker(): Promise<void> {
    while (next < items.length) {
      const index = next++;
      results[index] = await fn(items[index]!);
    }
  }
  await Promise.all(Array.from({ length: Math.min(Math.max(1, limit), items.length) }, () => worker()));
  return results;
}

export function selectSuperAgentRoles(request: SuperAgentRequest): AgentRole[] {
  const planned = request.requestedRoles?.length
    ? request.requestedRoles
    : planAgentTeam(request.instructions).roles;
  return [...new Set(planned)].slice(0, MAX_SPECIALISTS);
}

export function buildSpecialistPrompt(request: SuperAgentRequest, role: AgentRole): string {
  return [
    `You are the ${role} specialist subagent for MailMyPDF.`,
    `Review vertical "${request.verticalId}" and workflow "${request.workflowId}".`,
    `User objective: ${request.instructions}`,
    "Inspect the current repository and return a concise, evidence-backed report.",
    "You are advisory and read-only: do not edit files, commit, push, deploy, send mail, or make external changes.",
    "Call out concrete file paths, failed checks, risks, and recommended next actions.",
  ].join("\n\n");
}

export function buildSupervisorPrompt(
  request: SuperAgentRequest,
  reports: Array<{ role: AgentRole; text: string }>,
): string {
  const reportText = reports.length
    ? reports.map(({ role, text }) => `### ${role}\n${text.slice(0, 12000)}`).join("\n\n")
    : "No specialist reports were available; inspect the repository yourself.";
  return [
    "You are the MailMyPDF Super Agent and accountable implementation owner.",
    `Work on vertical "${request.verticalId}" and workflow "${request.workflowId}".`,
    `User objective: ${request.instructions}`,
    "Use every relevant tool available through this provider to inspect, edit, and verify the isolated worktree.",
    "Read AGENTS.md and the required context before changing files. Follow the repository's workflow execution and verification rules.",
    "Reconcile specialist advice against the actual code; reports are evidence, not authority.",
    "Implement the smallest durable change, run focused checks, and report exactly what passed, failed, or remains unverified.",
    "Do not push, deploy, send mail, charge a payment, or weaken an authorization/safety boundary.",
    "\nSpecialist reports:\n" + reportText,
  ].join("\n\n");
}

/** Runs one bounded delegation cycle in a disposable worktree. */
export async function runSuperAgent(request: SuperAgentRequest): Promise<SuperAgentResult> {
  const provider = request.provider ?? "codex";
  const runId = `super-${request.workflowId}-${Date.now().toString(36)}-${randomUUID().slice(0, 6)}`;
  const worktreeDir = path.join(runDir(request.repoRoot, runId), "work");
  const branch = `agent/${runId}`;
  await fs.mkdir(runDir(request.repoRoot, runId), { recursive: true });
  await fs.writeFile(path.join(runDir(request.repoRoot, runId), "super-agent.json"), JSON.stringify({ runId, branch, worktreeDir, status: "preparing" }, null, 2));

  const prepared = await prepareWorktree(request.repoRoot, worktreeDir, branch, () => undefined);
  if (!prepared.pass) throw new Error(`Super Agent worktree could not be prepared: ${prepared.detail}`);

  const timeoutMs = request.budget?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const roles = selectSuperAgentRoles(request);
  const specialists = await mapWithConcurrency(roles, request.budget?.maxConcurrentAgents ?? 4, async (role) => ({
    role,
    result: await runAgentCli({
      provider,
      model: request.model,
      mode: "chat",
      cwd: worktreeDir,
      prompt: buildSpecialistPrompt(request, role),
      timeoutMs,
    }),
  }));
  const reports = specialists.map(({ role, result }) => ({
    role,
    text: result.stdout || result.stderr || `(subagent exited with code ${result.exitCode})`,
  }));
  const supervisor = await runAgentCli({
    provider,
    model: request.model,
    mode: "work",
    cwd: worktreeDir,
    prompt: buildSupervisorPrompt(request, reports),
    timeoutMs,
  });
  await fs.writeFile(path.join(runDir(request.repoRoot, runId), "super-agent.json"), JSON.stringify({
    runId,
    branch,
    worktreeDir,
    status: supervisor.exitCode === 0 ? "completed" : "failed",
    roles,
    supervisorExitCode: supervisor.exitCode,
  }, null, 2));
  return { runId, worktreeDir, supervisor, specialists };
}

export function superAgentRunsDir(repoRoot: string): string {
  return runsDir(repoRoot);
}
