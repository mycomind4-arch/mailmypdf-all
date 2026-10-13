/** Shared by the Build Queue page and its server module (no server imports here). */

export type EvidenceQueueStatus = "queued" | "building" | "partial" | "built" | "failed" | "stale" | "skipped";

export type EvidenceQueueItem = {
  id: string;
  kind: string;
  workflowId: string;
  vertical: string;
  title: string;
  path: string;
  rank: number | null;
  score: number | null;
  bundleSha256: string;
  builtFromSha256: string | null;
  status: EvidenceQueueStatus;
  attempts: number;
  runs: number;
  lastRunUrl: string | null;
  lastRunAt: string | null;
  commitSha: string | null;
  gateSummary: { id: string; ok: boolean; note: string; seconds: number }[] | null;
  report: { complete?: boolean; summary?: string; done?: string[]; remaining?: string[]; followUps?: string[] } | null;
  followUps: string[];
  reason: string | null;
};

export type EvidenceQueue = {
  version: number;
  updatedAt: string | null;
  paused: boolean;
  spend: { month: string | null; usd: number };
  items: EvidenceQueueItem[];
};

export type EvidenceQueueConfigSummary = {
  model: string | null;
  maxAttemptsPerRun: number | null;
  maxRunsPerItem: number | null;
  monthlyBudgetUsd: number | null;
  perRunBudgetUsd: number | null;
};

export type EvidenceBuildRun = {
  id: number;
  title: string;
  status: string;
  conclusion: string | null;
  event: string;
  createdAt: string;
  url: string;
};

export type EvidenceQueueSetup = {
  githubTokenConfigured: boolean;
  repository: string;
  workflowOnMain: boolean | null;
  claudeSecretConfigured: boolean | null;
  queueFileOnMain: boolean;
  secretsUrl: string;
};

export type EvidenceQueueSnapshot = {
  source: "github" | "local";
  queue: EvidenceQueue;
  config: EvidenceQueueConfigSummary;
  runs: EvidenceBuildRun[];
  setup: EvidenceQueueSetup;
};

export type EvidenceQueueAction =
  | { action: "build-next" }
  | { action: "build-item"; item: string }
  | { action: "pause" }
  | { action: "resume" }
  | { action: "retry"; item: string }
  | { action: "skip"; item: string }
  | { action: "unskip"; item: string };
