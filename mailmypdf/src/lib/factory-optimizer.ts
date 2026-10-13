/**
 * The factory optimizer's decisions (pure; no server imports). Daily, from
 * first-party results:
 *   - score multipliers: how a live workflow's real profit compares with the
 *     factory's public-input estimate, coarsened to quarter steps so the
 *     public queue file never reveals revenue;
 *   - improvement requests: live workflows with a large funnel drop-off, low
 *     ratings, "did not solve it" feedback or mailing failures go back to the
 *     build line with coarse signals the builder must address;
 *   - experiment allocations and winners (see experiments/engine.ts).
 */
import {
  concludedWinner,
  optimizeAllocation,
  pooledMarginPerPaid,
  type ExperimentVariant,
  type VariantStats,
} from "@/lib/experiments/engine";
import type { WorkflowPerformance } from "@/lib/workflow-performance-math";

export const OPTIMIZER_RULES = Object.freeze({
  windowDays: 90,
  minPaidForMultiplier: 5,
  minStartedForMultiplier: 20,
  multiplierStep: 0.25,
  multiplierMin: 0.25,
  multiplierMax: 4,
  lowRating: 3.5,
  minRatings: 5,
  dropOffShare: 0.5,
  minStageCount: 20,
  solvedNoShare: 0.4,
  failureShare: 0.05,
  minPaidForFailureSignal: 20,
  improvementCooldownDays: 30,
  fallbackMarginPerPaidCents: 3000,
});

export type QueueItemForOptimizer = {
  id: string;
  kind: string;
  status: string;
  score: number | null;
  scoreBasis?: { baseMonthlyUsd?: number | null } | null;
  scoreMultiplier?: number | null;
  improvement?: { signals: string[]; requestedAt: string } | null;
  lastImprovement?: { requestedAt: string } | null;
  reason?: string | null;
};

export type QueueForOptimizer = { items: QueueItemForOptimizer[] };

function roundToStep(value: number): number {
  const { multiplierStep, multiplierMin, multiplierMax } = OPTIMIZER_RULES;
  return Math.min(multiplierMax, Math.max(multiplierMin, Math.round(value / multiplierStep) * multiplierStep));
}

/** The factory's estimate before any observed multiplier. */
function baseEstimate(item: QueueItemForOptimizer): number | null {
  const base = item.scoreBasis?.baseMonthlyUsd;
  if (typeof base === "number" && Number.isFinite(base)) return base;
  if (!item.score) return null;
  return item.score / (item.scoreMultiplier && item.scoreMultiplier > 0 ? item.scoreMultiplier : 1);
}

/**
 * Real monthly profit over the factory's estimate (the estimate without any
 * earlier multiplier). Null when the sample is too small to say.
 */
export function observedMultiplier(performance: WorkflowPerformance, item: QueueItemForOptimizer): number | null {
  const rules = OPTIMIZER_RULES;
  const estimateUsd = baseEstimate(item);
  if (!estimateUsd || estimateUsd <= 0) return null;
  if (performance.paid < rules.minPaidForMultiplier && performance.started < rules.minStartedForMultiplier) return null;
  const observedMonthlyUsd = Math.max(0, performance.estimatedMarginCents / 100) / (rules.windowDays / 30);
  let multiplier = observedMonthlyUsd / estimateUsd;
  if (performance.ratings >= rules.minRatings && performance.ratingAverage !== null && performance.ratingAverage < rules.lowRating) multiplier *= 0.75;
  return roundToStep(multiplier);
}

/** Coarse, customer-free signals that a live workflow needs work. */
export function improvementSignals(performance: WorkflowPerformance): string[] {
  const rules = OPTIMIZER_RULES;
  const signals: string[] = [];
  const drop = performance.biggestDropOff;
  const stageCount = drop ? { started: performance.started, drafted: performance.drafted, approved: performance.approved }[drop.from as "started" | "drafted" | "approved"] ?? 0 : 0;
  if (drop && drop.lostShare >= rules.dropOffShare && stageCount >= rules.minStageCount) {
    signals.push(`More than half of customers stop between the ${drop.from} and ${drop.to} stages. Find what makes that step hard (missing guidance, unclear inputs, errors) and fix it.`);
  }
  if (performance.ratings >= rules.minRatings && performance.ratingAverage !== null && performance.ratingAverage < rules.lowRating) {
    signals.push(`The average customer rating is below ${rules.lowRating} out of 5. Review the steps, wording and output quality for this workflow.`);
  }
  const answered = performance.solvedYes + performance.solvedNo;
  if (answered >= rules.minRatings && performance.solvedNo / answered > rules.solvedNoShare) {
    signals.push("Many customers who rated it say it did not solve their problem. Check that the output document matches what the recipient actually requires.");
  }
  if (performance.paid >= rules.minPaidForFailureSignal && performance.failed / performance.paid > rules.failureShare) {
    signals.push("More than 5% of paid orders failed to mail. Check page counts, address handling and the packet format against the fulfillment rules.");
  }
  return signals;
}

export type QueuePlan = {
  multipliers: Record<string, number>;
  improvements: Record<string, string[]>;
};

export function planQueueUpdates(queue: QueueForOptimizer, performance: readonly WorkflowPerformance[], now: Date): QueuePlan {
  const byId = new Map(performance.map((row) => [row.id, row]));
  const plan: QueuePlan = { multipliers: {}, improvements: {} };
  const cooldownMs = OPTIMIZER_RULES.improvementCooldownDays * 86_400_000;
  for (const item of queue.items) {
    if (item.kind !== "build" && item.kind !== "research") continue;
    const row = byId.get(item.id);
    if (!row) continue;
    const multiplier = observedMultiplier(row, item);
    if (multiplier !== null && multiplier !== (item.scoreMultiplier ?? 1)) plan.multipliers[item.id] = multiplier;
    if (item.kind !== "build" || item.status !== "built" || item.improvement) continue;
    const last = item.lastImprovement?.requestedAt ? Date.parse(item.lastImprovement.requestedAt) : 0;
    if (now.getTime() - last < cooldownMs) continue;
    const signals = improvementSignals(row);
    if (signals.length) plan.improvements[item.id] = signals;
  }
  return plan;
}

/** Applies a plan to the queue document; returns a commit summary, or null when nothing changed. */
export function applyQueuePlan(queue: QueueForOptimizer, plan: QueuePlan, now: Date): string | null {
  let multipliers = 0;
  let improvements = 0;
  for (const item of queue.items) {
    if (item.id in plan.multipliers) {
      const base = baseEstimate(item);
      item.scoreMultiplier = plan.multipliers[item.id];
      if (base !== null) {
        item.scoreBasis = { ...(item.scoreBasis ?? {}), baseMonthlyUsd: base };
        item.score = Math.round(base * item.scoreMultiplier * 100) / 100;
      }
      multipliers += 1;
    }
    const signals = plan.improvements[item.id];
    if (signals?.length && item.status === "built" && !item.improvement) {
      item.improvement = { signals, requestedAt: now.toISOString() };
      item.status = "queued";
      item.reason = "Live results asked for a fix (see improvement signals).";
      improvements += 1;
    }
  }
  if (!multipliers && !improvements) return null;
  return `apply live results: ${multipliers} score multiplier(s), ${improvements} improvement request(s)`;
}

export type ExperimentForOptimizer = {
  id: string;
  workflow_key: string;
  status: string;
  variants: ExperimentVariant[];
  allocation: Record<string, number>;
  min_exposures: number;
};

export type ExperimentUpdate = {
  id: string;
  allocation: Record<string, number>;
  winner: string | null;
  probabilityBest: Record<string, number>;
};

export function planExperimentUpdate(
  experiment: ExperimentForOptimizer,
  stats: readonly VariantStats[],
  estimateMargin: (revenueCents: number, paid: number) => number,
  random?: () => number,
): ExperimentUpdate | null {
  const approved = new Set(experiment.variants.filter((variant) => variant.approved).map((variant) => variant.id));
  const live = stats.filter((entry) => approved.has(entry.variantId));
  if (live.length < 2) return null;
  const marginPerPaidCents = pooledMarginPerPaid(live, estimateMargin, OPTIMIZER_RULES.fallbackMarginPerPaidCents);
  const result = optimizeAllocation(live, { marginPerPaidCents, random });
  const winner = concludedWinner(live, result.probabilityBest, experiment.min_exposures);
  return {
    id: experiment.id,
    allocation: winner ? { [winner]: 1 } : result.allocation,
    winner,
    probabilityBest: result.probabilityBest,
  };
}
