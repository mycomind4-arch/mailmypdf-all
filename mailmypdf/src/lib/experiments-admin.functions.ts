/**
 * Studio administration of landing-page experiments. Admin only. Variants an
 * administrator writes are approved when they pass the copy lint; the current
 * page text is always the control. The optimizer reallocates traffic daily.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { WORKFLOW_REGISTRY } from "@mailmypdf/workflows/canonical-registry";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { lintVariant, optimizeAllocation, seededRandom, type ExperimentSlot, type ExperimentVariant, type VariantStats } from "@/lib/experiments/engine";
import { workflowAuthorityForPath } from "@/lib/workflow-authority-registry";
import { estimateMarginCents } from "@/lib/workflow-performance-math";

async function assertAdmin(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin.from("user_roles").select("role").eq("user_id", userId).eq("role", "admin").maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden: admin access required");
}

const SLOTS = ["landing.headline", "landing.cta"] as const;
const VARIANT_IDS = ["control", "b", "c", "d", "e", "f"];

export type ExperimentCandidate = { workflowKey: string; label: string; headline: string; cta: string };

export type ExperimentView = {
  id: string;
  workflowKey: string;
  slot: ExperimentSlot;
  status: string;
  winner: string | null;
  minExposures: number;
  lastOptimizedAt: string | null;
  variants: (ExperimentVariant & {
    exposures: number;
    consentedExposures: number;
    starts: number;
    paid: number;
    profitPerThousandCents: number;
    allocation: number;
    probabilityBest: number | null;
  })[];
};

/** Workflows with an authority landing page, and their current (control) copy. */
export function experimentCandidates(): ExperimentCandidate[] {
  const out: ExperimentCandidate[] = [];
  for (const workflow of WORKFLOW_REGISTRY) {
    const page = workflowAuthorityForPath(workflow.publicHref);
    if (!page?.authority) continue;
    out.push({ workflowKey: workflow.id, label: workflow.label, headline: page.authority.h1, cta: page.executionHref ? "Start workflow" : `Find this workflow in ${page.product}` });
  }
  return out.sort((a, b) => a.label.localeCompare(b.label));
}

async function db() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin as any;
}

async function clearCache() {
  const { clearExperimentCache } = await import("@/lib/experiments/experiments.server");
  clearExperimentCache();
}

export const listExperiments = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<{ experiments: ExperimentView[]; candidates: ExperimentCandidate[]; enabled: boolean }> => {
    await assertAdmin(context.userId);
    const client = await db();
    const { data, error } = await client
      .from("site_experiments")
      .select("id, workflow_key, slot, status, variants, allocation, winner, min_exposures, last_optimized_at, updated_at")
      .order("updated_at", { ascending: false })
      .limit(100);
    if (error) throw new Error(`Experiments are unavailable: ${error.message}. Apply migration 20261013130000_site_experiments.sql.`);
    const experiments: ExperimentView[] = [];
    for (const row of (data ?? []) as Record<string, any>[]) {
      const { data: results } = await client.rpc("experiment_results", { p_experiment: row.id });
      const stats: VariantStats[] = ((results ?? []) as Record<string, unknown>[]).map((entry) => ({
        variantId: String(entry.variant_id),
        exposures: Number(entry.exposures ?? 0),
        consentedExposures: Number(entry.consented_exposures ?? 0),
        starts: Number(entry.starts ?? 0),
        paid: Number(entry.paid ?? 0),
        revenueCents: Number(entry.revenue_cents ?? 0),
      }));
      const approved = stats.filter((entry) => (row.variants as ExperimentVariant[]).some((variant) => variant.id === entry.variantId && variant.approved));
      const paid = stats.reduce((sum, entry) => sum + entry.paid, 0);
      const revenue = stats.reduce((sum, entry) => sum + entry.revenueCents, 0);
      const marginPerPaid = paid >= 3 ? Math.round(estimateMarginCents(revenue, paid, 0) / paid) : 3000;
      const probability = approved.length >= 2 ? optimizeAllocation(approved, { marginPerPaidCents: marginPerPaid, samples: 2000, random: seededRandom(7) }).probabilityBest : {};
      experiments.push({
        id: row.id,
        workflowKey: row.workflow_key,
        slot: row.slot,
        status: row.status,
        winner: row.winner,
        minExposures: row.min_exposures,
        lastOptimizedAt: row.last_optimized_at,
        variants: (row.variants as ExperimentVariant[]).map((variant) => {
          const entry = stats.find((stat) => stat.variantId === variant.id);
          const consented = entry?.consentedExposures ?? 0;
          return {
            ...variant,
            exposures: entry?.exposures ?? 0,
            consentedExposures: consented,
            starts: entry?.starts ?? 0,
            paid: entry?.paid ?? 0,
            profitPerThousandCents: consented ? Math.round(((entry?.paid ?? 0) / consented) * marginPerPaid * 1000) : 0,
            allocation: Number((row.allocation as Record<string, number>)[variant.id] ?? 0),
            probabilityBest: variant.id in probability ? Math.round(probability[variant.id] * 1000) / 1000 : null,
          };
        }),
      });
    }
    const { experimentsEnabled } = await import("@/lib/experiments/experiments.server");
    return { experiments, candidates: experimentCandidates(), enabled: experimentsEnabled() };
  });

export const createExperiment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({
    workflowKey: z.string().regex(/^[a-z0-9-]+\/[a-z0-9-]+$/),
    slot: z.enum(SLOTS),
    variants: z.array(z.string().max(200)).min(1).max(5),
  }))
  .handler(async ({ context, data }) => {
    await assertAdmin(context.userId);
    const candidate = experimentCandidates().find((entry) => entry.workflowKey === data.workflowKey);
    if (!candidate) throw new Error("That workflow has no published landing page to test.");
    const control = data.slot === "landing.headline" ? candidate.headline : candidate.cta;
    const texts = [...new Set(data.variants.map((text) => text.trim()).filter((text) => text && text !== control))];
    if (!texts.length) throw new Error("Add at least one variant that differs from the current text.");
    const problems = texts.flatMap((text) => lintVariant(data.slot, text).map((problem) => `"${text}": ${problem}`));
    if (problems.length) throw new Error(problems.join(" "));
    const variants: ExperimentVariant[] = [
      { id: "control", text: control, approved: true, source: "control" },
      ...texts.map((text, index) => ({ id: VARIANT_IDS[index + 1], text, approved: true, source: "admin" as const })),
    ];
    const client = await db();
    const { data: row, error } = await client
      .from("site_experiments")
      .insert({ workflow_key: data.workflowKey, slot: data.slot, status: "draft", variants, allocation: {} })
      .select("id")
      .single();
    if (error) throw new Error(error.code === "23505" ? "This workflow already has an active test for that slot." : error.message);
    return { id: row.id as string };
  });

export const updateExperiment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ id: z.string().uuid(), action: z.enum(["start", "pause", "resume", "stop"]) }))
  .handler(async ({ context, data }) => {
    await assertAdmin(context.userId);
    const client = await db();
    const { data: row, error } = await client.from("site_experiments").select("status, variants").eq("id", data.id).maybeSingle();
    if (error || !row) throw new Error("Experiment not found.");
    const approved = (row.variants as ExperimentVariant[]).filter((variant) => variant.approved);
    const transitions: Record<string, { from: string[]; to: Record<string, unknown> }> = {
      start: { from: ["draft"], to: { status: "running" } },
      pause: { from: ["running"], to: { status: "paused" } },
      resume: { from: ["paused"], to: { status: "running" } },
      // Ending without a winner returns every visitor to the current page text.
      stop: { from: ["draft", "running", "paused"], to: { status: "concluded", winner: null, allocation: { control: 1 } } },
    };
    const transition = transitions[data.action];
    if (!transition.from.includes(row.status)) throw new Error(`Cannot ${data.action} a ${row.status} experiment.`);
    if (data.action === "start" && approved.length < 2) throw new Error("A test needs the control and at least one approved variant.");
    const { error: updateError } = await client
      .from("site_experiments")
      .update({ ...transition.to, updated_at: new Date().toISOString() })
      .eq("id", data.id)
      .eq("status", row.status);
    if (updateError) throw new Error(updateError.message);
    await clearCache();
    return { ok: true };
  });
