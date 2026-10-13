/**
 * Per-workflow performance for Studio: funnel, revenue, estimated gross
 * margin and satisfaction, from first-party data (cases, orders, ratings and
 * consented page views). Admin only. Nothing here is written to the public
 * repository; the optimizer turns it into coarse score multipliers.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { FULFILLMENT_COSTS } from "@mailmypdf/pricing";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import {
  MARGIN_ASSUMPTIONS,
  summarizePerformance,
  type PerformanceRow,
  type WorkflowPerformanceReport,
} from "@/lib/workflow-performance-math";

export type { WorkflowFeedback, WorkflowPerformance, WorkflowPerformanceReport } from "@/lib/workflow-performance-math";

async function assertAdmin(userId: string) {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("user_roles")
    .select("role")
    .eq("user_id", userId)
    .eq("role", "admin")
    .maybeSingle();
  if (error) throw new Error(error.message);
  if (!data) throw new Error("Forbidden: admin access required");
}

export const getWorkflowPerformance = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ days: z.number().int().min(7).max(365).default(90) }))
  .handler(async ({ context, data }): Promise<WorkflowPerformanceReport> => {
    await assertAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const since = new Date(Date.now() - data.days * 86_400_000).toISOString();
    const { data: rows, error } = await (supabaseAdmin as any).rpc("workflow_performance", { p_since: since });
    if (error) throw new Error(`Workflow performance is unavailable: ${error.message}. Apply migration 20261013120000_workflow_ratings_and_performance.sql.`);
    const workflows = summarizePerformance((rows ?? []) as PerformanceRow[]);
    const { data: feedbackRows } = await (supabaseAdmin as any)
      .from("workflow_ratings")
      .select("id, workflow_id, vertical_id, rating, solved, comment, testimonial_consent, testimonial_status, created_at")
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(100);
    const ratingCount = workflows.reduce((sum, row) => sum + row.ratings, 0);
    const ratingSum = workflows.reduce((sum, row) => sum + (row.ratingAverage ?? 0) * row.ratings, 0);
    return {
      days: data.days,
      since,
      totals: {
        revenueCents: workflows.reduce((sum, row) => sum + row.revenueCents, 0),
        estimatedMarginCents: workflows.reduce((sum, row) => sum + row.estimatedMarginCents, 0),
        paid: workflows.reduce((sum, row) => sum + row.paid, 0),
        started: workflows.reduce((sum, row) => sum + row.started, 0),
        ratings: ratingCount,
        ratingAverage: ratingCount ? Math.round((ratingSum / ratingCount) * 100) / 100 : null,
      },
      workflows,
      feedback: ((feedbackRows ?? []) as Record<string, unknown>[]).map((row) => ({
        id: String(row.id),
        workflowId: (row.workflow_id as string | null) ?? null,
        verticalId: (row.vertical_id as string | null) ?? null,
        rating: Number(row.rating),
        solved: (row.solved as string | null) ?? null,
        comment: (row.comment as string | null) ?? null,
        testimonialConsent: Boolean(row.testimonial_consent),
        testimonialStatus: String(row.testimonial_status),
        createdAt: String(row.created_at),
      })),
      assumptions: { ...MARGIN_ASSUMPTIONS, standardMailCents: FULFILLMENT_COSTS.standardCostCents, certifiedMailCents: FULFILLMENT_COSTS.certifiedCostCents },
      limitations: [
        "Landing views count only visitors who accepted analytics, so visitor-to-start rates are upper bounds.",
        "Margin is an estimate: Stripe 2.9% + 30¢, certified postage for premium mail and standard otherwise, $5 AI per paid order; refunds are not subtracted.",
      ],
    };
  });

export const reviewTestimonial = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(z.object({ ratingId: z.string().uuid(), status: z.enum(["approved", "rejected"]) }))
  .handler(async ({ context, data }) => {
    await assertAdmin(context.userId);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await (supabaseAdmin as any)
      .from("workflow_ratings")
      .update({ testimonial_status: data.status, updated_at: new Date().toISOString() })
      .eq("id", data.ratingId)
      .eq("testimonial_consent", true)
      .select("id, testimonial_status")
      .maybeSingle();
    if (error) throw new Error(error.message);
    if (!row) throw new Error("Only comments whose author consented can be published.");
    return { id: row.id as string, status: row.testimonial_status as string };
  });
