/**
 * Landing-page experiment engine (pure; no server or browser imports).
 *
 * Variants are served by weight. Weights are re-estimated by Thompson
 * sampling on estimated gross profit per consented exposure: each variant's
 * paid-conversion rate gets a Beta(1 + paid, 1 + exposures - paid) posterior,
 * multiplied by the pooled profit per paid order. Every approved variant keeps
 * an exploration floor until the experiment concludes, which needs both a
 * minimum sample and a 95% probability of being best.
 */

export type ExperimentSlot = "landing.headline" | "landing.cta";

export type ExperimentVariant = Readonly<{
  id: string;
  text: string;
  approved: boolean;
  source: "control" | "admin" | "ai";
}>;

export type VariantStats = Readonly<{
  variantId: string;
  exposures: number;
  consentedExposures: number;
  starts: number;
  paid: number;
  revenueCents: number;
}>;

/** A variant chosen for one page view, with its signed assignment token. */
export type ServedVariant = {
  experimentId: string;
  variantId: string;
  slot: ExperimentSlot;
  text: string;
  token: string;
};

export type AllocationResult = Readonly<{
  allocation: Record<string, number>;
  probabilityBest: Record<string, number>;
  profitPerExposureCents: Record<string, number>;
}>;

/**
 * Copy rules shared with the evidence files' marketing lint
 * (build-specs/evidence-files/_platform/response-platform-core.evidence.json,
 * validation.marketingForbiddenPatterns). A test keeps the two in step.
 */
export const FORBIDDEN_COPY_PATTERNS: readonly string[] = [
  "(?<!not |no |never |cannot |can't |doesn't |does not |without )guarantee(d|s)?\\b",
  "\\bwill be approved\\b",
  "\\b(approval|success|abatement|refund) (is )?(certain|assured)\\b",
  "\\byou (will )?qualify\\b",
  "(?<!not |no |isn't |is not |never )\\b(legal|tax) advice\\b(?! *\\?)",
  "\\bwe represent you\\b",
  "\\bour (attorneys|lawyers|CPAs|enrolled agents)\\b",
  "\\b(USCIS|IRS)[- ](approved|endorsed|partner)\\b",
  "\\bnotario\\b",
  "\\bstop (the )?(IRS|levy|garnishment) (today|now|immediately)\\b",
  "\\bwipe out\\b",
];

const SLOT_LIMITS: Record<ExperimentSlot, number> = { "landing.headline": 120, "landing.cta": 40 };

/** Problems with a proposed variant; empty means it may be approved. */
export function lintVariant(slot: ExperimentSlot, text: string): string[] {
  const problems: string[] = [];
  const trimmed = text.trim();
  if (!trimmed) problems.push("Text is empty.");
  if (trimmed.length > SLOT_LIMITS[slot]) problems.push(`Keep it under ${SLOT_LIMITS[slot]} characters.`);
  if (/[<>{}]|https?:\/\//i.test(trimmed)) problems.push("No markup or links.");
  for (const pattern of FORBIDDEN_COPY_PATTERNS) {
    if (new RegExp(pattern, "i").test(trimmed)) problems.push(`Makes a claim the site may not make (/${pattern}/).`);
  }
  return problems;
}

/** Serving weights over approved variants, normalized; uniform when no allocation exists yet. */
export function servingWeights(variants: readonly ExperimentVariant[], allocation: Readonly<Record<string, number>>): [string, number][] {
  const ids = variants.filter((variant) => variant.approved).map((variant) => variant.id);
  if (!ids.length) return [];
  const raw = ids.map((id) => [id, Number.isFinite(allocation[id]) && allocation[id] > 0 ? allocation[id] : 0] as [string, number]);
  const total = raw.reduce((sum, [, weight]) => sum + weight, 0);
  return total > 0 ? raw.map(([id, weight]) => [id, weight / total]) : ids.map((id) => [id, 1 / ids.length]);
}

export function pickVariant(variants: readonly ExperimentVariant[], allocation: Readonly<Record<string, number>>, random: () => number = Math.random): ExperimentVariant | null {
  const weights = servingWeights(variants, allocation);
  if (!weights.length) return null;
  let roll = random();
  for (const [id, weight] of weights) {
    roll -= weight;
    if (roll < 0) return variants.find((variant) => variant.id === id) ?? null;
  }
  return variants.find((variant) => variant.id === weights[weights.length - 1][0]) ?? null;
}

/** Deterministic PRNG for reproducible allocation (mulberry32). */
export function seededRandom(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function normal(random: () => number): number {
  let u = 0;
  while (u === 0) u = random();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * random());
}

/** Marsaglia–Tsang gamma sampler (shape >= 1, which Beta(1 + a, 1 + b) guarantees). */
function gamma(shape: number, random: () => number): number {
  const d = shape - 1 / 3;
  const c = 1 / Math.sqrt(9 * d);
  for (;;) {
    let x: number;
    let v: number;
    do {
      x = normal(random);
      v = 1 + c * x;
    } while (v <= 0);
    v = v * v * v;
    const u = random();
    if (u < 1 - 0.0331 * x ** 4 || Math.log(u) < 0.5 * x * x + d * (1 - v + Math.log(v))) return d * v;
  }
}

function beta(a: number, b: number, random: () => number): number {
  const x = gamma(a, random);
  const y = gamma(b, random);
  return x / (x + y);
}

/**
 * Thompson-sampling allocation over approved variants. `marginPerPaidCents`
 * turns revenue into estimated profit per order; it is pooled across
 * variants because copy changes conversion, not price.
 */
export function optimizeAllocation(
  stats: readonly VariantStats[],
  options: { marginPerPaidCents: number; samples?: number; floor?: number; random?: () => number },
): AllocationResult {
  const samples = options.samples ?? 4000;
  const floor = options.floor ?? 0.05;
  const random = options.random ?? Math.random;
  const ids = stats.map((entry) => entry.variantId);
  const wins: Record<string, number> = Object.fromEntries(ids.map((id) => [id, 0]));
  for (let i = 0; i < samples; i++) {
    let best = ids[0];
    let bestValue = -Infinity;
    for (const entry of stats) {
      const trials = Math.max(entry.consentedExposures, entry.paid);
      const value = beta(1 + entry.paid, 1 + trials - entry.paid, random) * options.marginPerPaidCents;
      if (value > bestValue) { bestValue = value; best = entry.variantId; }
    }
    wins[best] += 1;
  }
  const probabilityBest = Object.fromEntries(ids.map((id) => [id, wins[id] / samples]));
  const floored = ids.map((id) => [id, Math.max(floor, probabilityBest[id])] as [string, number]);
  const total = floored.reduce((sum, [, weight]) => sum + weight, 0);
  const allocation = Object.fromEntries(floored.map(([id, weight]) => [id, Math.round((weight / total) * 1000) / 1000]));
  const profitPerExposureCents = Object.fromEntries(stats.map((entry) => [
    entry.variantId,
    entry.consentedExposures ? Math.round((entry.paid / entry.consentedExposures) * options.marginPerPaidCents * 100) / 100 : 0,
  ]));
  return { allocation, probabilityBest, profitPerExposureCents };
}

/** The winning variant, once there is enough evidence; otherwise null. */
export function concludedWinner(stats: readonly VariantStats[], probabilityBest: Readonly<Record<string, number>>, minExposures: number, threshold = 0.95): string | null {
  const consented = stats.reduce((sum, entry) => sum + entry.consentedExposures, 0);
  if (stats.length < 2 || consented < minExposures) return null;
  const [leader] = Object.entries(probabilityBest).sort((a, b) => b[1] - a[1]);
  return leader && leader[1] >= threshold ? leader[0] : null;
}

/** Pooled estimated profit per paid order across variants (cents), for allocation. */
export function pooledMarginPerPaid(stats: readonly VariantStats[], estimateMargin: (revenueCents: number, paid: number) => number, fallbackCents: number): number {
  const paid = stats.reduce((sum, entry) => sum + entry.paid, 0);
  const revenue = stats.reduce((sum, entry) => sum + entry.revenueCents, 0);
  if (paid < 3) return fallbackCents;
  return Math.max(1, Math.round(estimateMargin(revenue, paid) / paid));
}

const TOKEN = /^([0-9a-f-]{36})\.([a-z0-9-]{1,32})\.([A-Za-z0-9_-]{22})$/;

/**
 * The first-party assignment cookie holds the server-signed tokens a visitor
 * was served ("experiment.variant.signature", comma separated, at most 8, one
 * per experiment). The server verifies each signature before crediting a case,
 * so a visitor cannot claim a variant they were never shown.
 */
export function parseAssignmentTokens(value: string | null | undefined): string[] {
  const byExperiment = new Map<string, string>();
  for (const part of (value ?? "").split(",").slice(0, 16)) {
    const token = part.trim();
    const match = TOKEN.exec(token);
    if (match) byExperiment.set(match[1], token);
  }
  return [...byExperiment.values()].slice(-8);
}

/** Adds served tokens to the cookie value, replacing earlier tokens for the same experiment. */
export function mergeAssignmentTokens(existing: string | null | undefined, tokens: readonly string[]): string {
  return parseAssignmentTokens([...parseAssignmentTokens(existing), ...tokens].join(",")).join(",");
}
