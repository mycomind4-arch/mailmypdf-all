/** Shared by the Build Queue page and its server module (no server imports here). */

export type EvidenceQueueStatus = "queued" | "building" | "partial" | "built" | "failed" | "stale" | "skipped";

export type EvidenceQueueKind = "research" | "build" | "refresh" | "discover";

export type EvidenceQueueItem = {
  id: string;
  kind: EvidenceQueueKind;
  origin?: string;
  workflowId: string;
  vertical: string;
  title: string;
  path: string;
  rank: number | null;
  /** Estimated monthly gross profit in USD from public inputs (see build-queue.config.json economics). */
  score: number | null;
  scoreBasis?: {
    searches: number;
    demandSource: string;
    unitMarginCents: number;
    unitRevenueCents: number | null;
    priced: boolean;
    commercialStatus: string | null;
    multiplier: number;
    baseMonthlyUsd?: number | null;
  } | null;
  scoreMultiplier?: number | null;
  review?: { verdict: string; problems: string[]; checkedFacts: string[] } | null;
  history?: Record<string, { runs?: number; outcome?: string; lastRunAt?: string; lastRunUrl?: string | null; commitSha?: string | null }>;
  dueOn?: string;
  improvement?: { signals: string[]; requestedAt: string } | null;
  bundleSha256: string | null;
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
  | { action: "build-next"; stage?: "build" | "research" }
  | { action: "build-item"; item: string; stage?: "build" | "research" }
  | { action: "pause" }
  | { action: "resume" }
  | { action: "retry"; item: string }
  | { action: "skip"; item: string }
  | { action: "unskip"; item: string };
