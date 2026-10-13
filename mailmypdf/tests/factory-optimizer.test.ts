import assert from "node:assert/strict";
import test from "node:test";
import { applyQueuePlan, improvementSignals, observedMultiplier, planExperimentUpdate, planQueueUpdates } from "../src/lib/factory-optimizer";
import { seededRandom } from "../src/lib/experiments/engine";
import type { WorkflowPerformance } from "../src/lib/workflow-performance-math";

const perf = (fields: Partial<WorkflowPerformance> = {}): WorkflowPerformance => ({
  id: "notice-respond/cp2000-response", label: "CP2000", canonical: true,
  landingViews: 0, landingVisitors: 0, started: 0, drafted: 0, approved: 0, submitted: 0, abandoned: 0,
  paid: 0, mailed: 0, failed: 0, revenueCents: 0, estimatedMarginCents: 0, averageOrderCents: null,
  startToPaid: null, visitorToStart: null, ratings: 0, ratingAverage: null, solvedYes: 0, solvedNo: 0, biggestDropOff: null,
  ...fields,
});

test("multiplier compares real monthly profit with the public estimate, in quarter steps, clamped", () => {
  const item = { id: "notice-respond/cp2000-response", kind: "build", status: "built", score: 100, scoreMultiplier: null };
  assert.equal(observedMultiplier(perf({ paid: 2, started: 5 }), item), null, "too small a sample");
  // $600 margin over 90 days = $200/month vs $100 estimate => 2.
  assert.equal(observedMultiplier(perf({ paid: 10, estimatedMarginCents: 60000 }), item), 2);
  // Earlier multiplier is removed before comparing.
  assert.equal(observedMultiplier(perf({ paid: 10, estimatedMarginCents: 60000 }), { ...item, score: 200, scoreMultiplier: 2 }), 2);
  assert.equal(observedMultiplier(perf({ paid: 10, estimatedMarginCents: 10_000_000 }), item), 4, "clamped high");
  assert.equal(observedMultiplier(perf({ paid: 10, estimatedMarginCents: -5000 }), item), 0.25, "clamped low");
  assert.equal(observedMultiplier(perf({ paid: 10, estimatedMarginCents: 60000, ratings: 6, ratingAverage: 2.5 }), item), 1.5, "low ratings discount");
});

test("improvement signals are coarse and need enough data", () => {
  assert.deepEqual(improvementSignals(perf({ started: 10, drafted: 2, biggestDropOff: { from: "started", to: "drafted", lostShare: 0.8 } })), []);
  const signals = improvementSignals(perf({
    started: 50, drafted: 20, approved: 18, paid: 25, failed: 3,
    biggestDropOff: { from: "started", to: "drafted", lostShare: 0.6 },
    ratings: 8, ratingAverage: 3.1, solvedYes: 2, solvedNo: 5,
  }));
  assert.equal(signals.length, 4);
  assert.match(signals[0], /More than half of customers stop between the started and drafted stages/);
  assert.doesNotMatch(signals.join(" "), /\$|\d{3,}/, "no money or exact counts leak into the public queue");
});

test("queue plan sets multipliers and sends live workflows with problems back to the build line, with a cooldown", () => {
  const now = new Date("2026-11-01T00:00:00Z");
  const queue = { items: [
    { id: "notice-respond/cp2000-response", kind: "build", status: "built", score: 100, scoreMultiplier: null, improvement: null, lastImprovement: null, reason: null },
    { id: "notice-respond/other", kind: "build", status: "built", score: 50, scoreMultiplier: null, improvement: null, lastImprovement: { requestedAt: "2026-10-20T00:00:00Z" }, reason: null },
  ] };
  const rows = [
    perf({ paid: 10, estimatedMarginCents: 60000, started: 50, drafted: 20, biggestDropOff: { from: "started", to: "drafted", lostShare: 0.6 } }),
    perf({ id: "notice-respond/other", paid: 10, estimatedMarginCents: 15000, started: 50, drafted: 20, biggestDropOff: { from: "started", to: "drafted", lostShare: 0.6 } }),
  ];
  const plan = planQueueUpdates(queue, rows, now);
  assert.deepEqual(plan.multipliers, { "notice-respond/cp2000-response": 2 });
  assert.deepEqual(Object.keys(plan.improvements), ["notice-respond/cp2000-response"], "the other item is in its cooldown");
  const summary = applyQueuePlan(queue, plan, now);
  assert.match(summary!, /1 score multiplier\(s\), 1 improvement request\(s\)/);
  assert.equal(queue.items[0].status, "queued");
  assert.equal(queue.items[0].scoreMultiplier, 2);
  assert.equal(queue.items[0].improvement!.requestedAt, now.toISOString());
  assert.equal(applyQueuePlan(queue, planQueueUpdates(queue, rows, now), now), null, "idempotent once applied");
});

test("experiment plan reallocates approved variants and serves only the winner once concluded", () => {
  const experiment = {
    id: "e1", workflow_key: "notice-respond/cp2000-response", status: "running", min_exposures: 400, allocation: {},
    variants: [
      { id: "control", text: "A", approved: true, source: "control" as const },
      { id: "b", text: "B", approved: true, source: "admin" as const },
      { id: "c", text: "C", approved: false, source: "ai" as const },
    ],
  };
  const stats = [
    { variantId: "control", exposures: 1000, consentedExposures: 900, starts: 30, paid: 9, revenueCents: 76000 },
    { variantId: "b", exposures: 1000, consentedExposures: 900, starts: 70, paid: 40, revenueCents: 340000 },
    { variantId: "c", exposures: 0, consentedExposures: 0, starts: 0, paid: 0, revenueCents: 0 },
  ];
  const update = planExperimentUpdate(experiment, stats, (revenue) => Math.round(revenue * 0.7), seededRandom(3))!;
  assert.equal(update.winner, "b");
  assert.deepEqual(update.allocation, { b: 1 });
  assert.equal("c" in update.probabilityBest, false, "unapproved variants are not considered");
  assert.equal(planExperimentUpdate({ ...experiment, variants: experiment.variants.slice(0, 1) }, stats, () => 0), null);
});
