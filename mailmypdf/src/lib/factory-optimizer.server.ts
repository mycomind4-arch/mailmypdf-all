/**
 * Runs the daily factory optimizer (POST /api/internal/factory-optimize):
 * reallocates landing experiments, sends real-results score multipliers and
 * improvement requests to the factory queue, and logs what it did privately.
 * Its HTTP response carries counts only, because the scheduler's logs are
 * public for this repository.
 */
import { timingSafeEqual } from "node:crypto";
import { estimateMarginCents, summarizePerformance, type PerformanceRow } from "@/lib/workflow-performance-math";
import { applyQueuePlan, OPTIMIZER_RULES, planExperimentUpdate, planQueueUpdates, type ExperimentForOptimizer } from "@/lib/factory-optimizer";
import { clearExperimentCache } from "@/lib/experiments/experiments.server";
import type { VariantStats } from "@/lib/experiments/engine";

export type OptimizerSummary = {
  ok: true;
  workflowsMeasured: number;
  experimentsReallocated: number;
  experimentsConcluded: number;
  multipliersChanged: number;
  improvementsRequested: number;
  queue: "updated" | "unchanged" | "not-configured" | "error";
};

export function requireOptimizerAuthorization(request: Request): void {
  const expected = process.env.MAILMYPDF_OPTIMIZER_JOB_SECRET ?? "";
  const authorization = request.headers.get("authorization") ?? "";
  const supplied = authorization.startsWith("Bearer ") ? authorization.slice(7) : "";
  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  if (expected.length < 32 || a.length !== b.length || !timingSafeEqual(a, b)) {
    throw new Response("Unauthorized", { status: 401 });
  }
}

export async function runFactoryOptimizer(now = new Date()): Promise<OptimizerSummary> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const db = supabaseAdmin as any;
  const since = new Date(now.getTime() - OPTIMIZER_RULES.windowDays * 86_400_000).toISOString();

  const { data: rows, error } = await db.rpc("workflow_performance", { p_since: since });
  if (error) throw new Error(`workflow_performance failed: ${error.message}`);
  const performance = summarizePerformance((rows ?? []) as PerformanceRow[]);

  // Experiments.
  const { data: experiments } = await db.from("site_experiments").select("id, workflow_key, status, variants, allocation, min_exposures").eq("status", "running");
  const experimentLog: unknown[] = [];
  let reallocated = 0;
  let concluded = 0;
  for (const experiment of (experiments ?? []) as ExperimentForOptimizer[]) {
    const { data: results } = await db.rpc("experiment_results", { p_experiment: experiment.id });
    const stats: VariantStats[] = ((results ?? []) as Record<string, unknown>[]).map((row) => ({
      variantId: String(row.variant_id),
      exposures: Number(row.exposures ?? 0),
      consentedExposures: Number(row.consented_exposures ?? 0),
      starts: Number(row.starts ?? 0),
      paid: Number(row.paid ?? 0),
      revenueCents: Number(row.revenue_cents ?? 0),
    }));
    const update = planExperimentUpdate(experiment, stats, (revenue, paid) => estimateMarginCents(revenue, paid, 0));
    if (!update) continue;
    await db.from("site_experiments").update({
      allocation: update.allocation,
      winner: update.winner,
      status: update.winner ? "concluded" : "running",
      last_optimized_at: now.toISOString(),
      updated_at: now.toISOString(),
    }).eq("id", experiment.id).eq("status", "running");
    reallocated += 1;
    if (update.winner) concluded += 1;
    experimentLog.push({ ...update, workflow: experiment.workflow_key, stats });
  }
  if (reallocated) clearExperimentCache();

  // Factory queue (public file): coarse multipliers and improvement requests only.
  let queueState: OptimizerSummary["queue"] = "not-configured";
  let multipliersChanged = 0;
  let improvementsRequested = 0;
  const { githubQueueConfigured, mutateRemoteQueue } = await import("@/studio/evidence-queue.server");
  if (githubQueueConfigured()) {
    try {
      const summary = await mutateRemoteQueue((queue) => {
        const plan = planQueueUpdates(queue as never, performance, now);
        multipliersChanged = Object.keys(plan.multipliers).length;
        improvementsRequested = Object.keys(plan.improvements).length;
        return applyQueuePlan(queue as never, plan, now);
      }, "factory optimizer");
      queueState = summary ? "updated" : "unchanged";
    } catch (cause) {
      console.error("[factory-optimizer] queue update failed", cause);
      queueState = "error";
    }
  }

  await db.from("factory_optimizer_runs").insert({
    ran_at: now.toISOString(),
    summary: { performance, experiments: experimentLog, queue: queueState, multipliersChanged, improvementsRequested },
  });

  return {
    ok: true,
    workflowsMeasured: performance.length,
    experimentsReallocated: reallocated,
    experimentsConcluded: concluded,
    multipliersChanged,
    improvementsRequested,
    queue: queueState,
  };
}
