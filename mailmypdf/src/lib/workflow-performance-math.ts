/**
 * Pure per-workflow performance math (no server imports), shared by the
 * Studio server function and its tests.
 */
import { FULFILLMENT_COSTS } from "@mailmypdf/pricing";
import { workflowById, workflowByPublicPath } from "@mailmypdf/workflows/canonical-registry";

/** Assumptions for the margin estimate; the same ones the factory ranking uses. */
export const MARGIN_ASSUMPTIONS = Object.freeze({
  stripePercent: 0.029,
  stripeFixedCents: 30,
  aiCostCents: 500,
});

export type PerformanceRow = {
  workflow_key: string;
  landing_views: number | string;
  landing_visitors: number | string;
  cases_started: number | string;
  cases_drafted: number | string;
  cases_approved: number | string;
  cases_submitted: number | string;
  cases_abandoned: number | string;
  orders_paid: number | string;
  orders_mailed: number | string;
  orders_failed: number | string;
  revenue_cents: number | string;
  premium_mail_orders: number | string;
  ratings: number | string;
  rating_avg: number | string | null;
  solved_yes: number | string;
  solved_no: number | string;
};

export type WorkflowPerformance = {
  id: string;
  label: string;
  canonical: boolean;
  landingViews: number;
  landingVisitors: number;
  started: number;
  drafted: number;
  approved: number;
  submitted: number;
  abandoned: number;
  paid: number;
  mailed: number;
  failed: number;
  revenueCents: number;
  estimatedMarginCents: number;
  averageOrderCents: number | null;
  startToPaid: number | null;
  visitorToStart: number | null;
  ratings: number;
  ratingAverage: number | null;
  solvedYes: number;
  solvedNo: number;
  /** The funnel stage that loses the largest share of customers, if the sample is large enough. */
  biggestDropOff: { from: string; to: string; lostShare: number } | null;
};

export type WorkflowFeedback = {
  id: string;
  workflowId: string | null;
  verticalId: string | null;
  rating: number;
  solved: string | null;
  comment: string | null;
  testimonialConsent: boolean;
  testimonialStatus: string;
  createdAt: string;
};

export type WorkflowPerformanceReport = {
  days: number;
  since: string;
  totals: { revenueCents: number; estimatedMarginCents: number; paid: number; started: number; ratings: number; ratingAverage: number | null };
  workflows: WorkflowPerformance[];
  feedback: WorkflowFeedback[];
  assumptions: typeof MARGIN_ASSUMPTIONS & { standardMailCents: number; certifiedMailCents: number };
  limitations: string[];
};

const n = (value: number | string | null | undefined) => Number(value ?? 0) || 0;

function canonicalKey(key: string): string {
  if (workflowById(key)) return key;
  return workflowByPublicPath(`/${key}`)?.id ?? key;
}

/** Revenue minus Stripe fees, postage (certified for premium orders, standard otherwise) and AI cost. */
export function estimateMarginCents(revenueCents: number, paid: number, premium: number): number {
  const stripe = revenueCents * MARGIN_ASSUMPTIONS.stripePercent + paid * MARGIN_ASSUMPTIONS.stripeFixedCents;
  const postage = premium * FULFILLMENT_COSTS.certifiedCostCents + Math.max(0, paid - premium) * FULFILLMENT_COSTS.standardCostCents;
  return Math.round(revenueCents - stripe - postage - paid * MARGIN_ASSUMPTIONS.aiCostCents);
}

export function biggestDropOff(stages: [string, number][], minimum = 10): WorkflowPerformance["biggestDropOff"] {
  let worst: WorkflowPerformance["biggestDropOff"] = null;
  for (let i = 1; i < stages.length; i++) {
    const [fromLabel, from] = stages[i - 1];
    const [toLabel, to] = stages[i];
    if (from < minimum) continue;
    const lostShare = Math.max(0, (from - to) / from);
    if (!worst || lostShare > worst.lostShare) worst = { from: fromLabel, to: toLabel, lostShare: Math.round(lostShare * 1000) / 1000 };
  }
  return worst;
}

export function summarizePerformance(rows: PerformanceRow[]): WorkflowPerformance[] {
  const merged = new Map<string, PerformanceRow & { premium: number }>();
  for (const row of rows) {
    const key = canonicalKey(row.workflow_key);
    const previous = merged.get(key);
    if (!previous) { merged.set(key, { ...row, workflow_key: key, premium: n(row.premium_mail_orders) }); continue; }
    const totalRatings = n(previous.ratings) + n(row.ratings);
    const avg = totalRatings
      ? (n(previous.rating_avg) * n(previous.ratings) + n(row.rating_avg) * n(row.ratings)) / totalRatings
      : null;
    for (const field of ["landing_views", "landing_visitors", "cases_started", "cases_drafted", "cases_approved", "cases_submitted", "cases_abandoned", "orders_paid", "orders_mailed", "orders_failed", "revenue_cents", "ratings", "solved_yes", "solved_no"] as const) {
      (previous as Record<string, unknown>)[field] = n(previous[field]) + n(row[field]);
    }
    previous.premium += n(row.premium_mail_orders);
    previous.rating_avg = avg;
  }
  return [...merged.values()].map((row) => {
    const started = n(row.cases_started);
    const paid = n(row.orders_paid);
    const revenue = n(row.revenue_cents);
    const visitors = n(row.landing_visitors);
    const definition = workflowById(row.workflow_key);
    return {
      id: row.workflow_key,
      label: definition?.label ?? row.workflow_key,
      canonical: Boolean(definition),
      landingViews: n(row.landing_views),
      landingVisitors: visitors,
      started,
      drafted: n(row.cases_drafted),
      approved: n(row.cases_approved),
      submitted: n(row.cases_submitted),
      abandoned: n(row.cases_abandoned),
      paid,
      mailed: n(row.orders_mailed),
      failed: n(row.orders_failed),
      revenueCents: revenue,
      estimatedMarginCents: estimateMarginCents(revenue, paid, row.premium),
      averageOrderCents: paid ? Math.round(revenue / paid) : null,
      startToPaid: started ? Math.round((paid / started) * 1000) / 1000 : null,
      visitorToStart: visitors ? Math.round((started / visitors) * 1000) / 1000 : null,
      ratings: n(row.ratings),
      ratingAverage: row.rating_avg === null ? null : Math.round(n(row.rating_avg) * 100) / 100,
      solvedYes: n(row.solved_yes),
      solvedNo: n(row.solved_no),
      biggestDropOff: biggestDropOff([["started", started], ["drafted", n(row.cases_drafted)], ["approved", n(row.cases_approved)], ["paid", paid]]),
    };
  }).sort((a, b) => b.estimatedMarginCents - a.estimatedMarginCents || b.started - a.started);
}
