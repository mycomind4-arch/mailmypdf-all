import assert from "node:assert/strict";
import test from "node:test";
import { FULFILLMENT_COSTS } from "@mailmypdf/pricing";
import { biggestDropOff, estimateMarginCents, summarizePerformance, type PerformanceRow } from "../src/lib/workflow-performance-math";

const row = (key: string, fields: Partial<PerformanceRow> = {}): PerformanceRow => ({
  workflow_key: key,
  landing_views: 0, landing_visitors: 0,
  cases_started: 0, cases_drafted: 0, cases_approved: 0, cases_submitted: 0, cases_abandoned: 0,
  orders_paid: 0, orders_mailed: 0, orders_failed: 0, revenue_cents: 0, premium_mail_orders: 0,
  ratings: 0, rating_avg: null, solved_yes: 0, solved_no: 0,
  ...fields,
});

test("margin subtracts Stripe, postage by mail class and AI cost per paid order", () => {
  // Two paid orders, one certified: revenue 15991.
  const expected = Math.round(15991 - (15991 * 0.029 + 2 * 30) - (FULFILLMENT_COSTS.certifiedCostCents + FULFILLMENT_COSTS.standardCostCents) - 2 * 500);
  assert.equal(estimateMarginCents(15991, 2, 1), expected);
  assert.equal(estimateMarginCents(0, 0, 0), 0);
});

test("the biggest drop-off needs a minimum sample and reports the worst stage", () => {
  assert.equal(biggestDropOff([["started", 5], ["drafted", 1]]), null, "too few to judge");
  assert.deepEqual(biggestDropOff([["started", 100], ["drafted", 80], ["approved", 20], ["paid", 18]]), { from: "drafted", to: "approved", lostShare: 0.75 });
});

test("summaries canonicalize keys, merge aliases, compute rates and sort by profit", () => {
  const rows = [
    row("notice-respond/cp2000-response", { cases_started: 20, cases_drafted: 15, cases_approved: 12, orders_paid: 10, revenue_cents: 84930, premium_mail_orders: 10, landing_visitors: 400, ratings: 4, rating_avg: 4.5, solved_yes: 3 }),
    row("notice-respond/cp2000-response", { landing_views: 50, landing_visitors: 100, ratings: 4, rating_avg: 3.5 }),
    row("notice-respond/unregistered-thing", { cases_started: 3, orders_paid: 1, revenue_cents: 1999 }),
  ];
  const [first, second] = summarizePerformance(rows);
  assert.equal(first.id, "notice-respond/cp2000-response");
  assert.equal(first.canonical, true);
  assert.equal(first.label.length > 0, true);
  assert.equal(first.landingVisitors, 500, "duplicate keys merge");
  assert.equal(first.ratings, 8);
  assert.equal(first.ratingAverage, 4, "ratings average is weighted");
  assert.equal(first.startToPaid, 0.5);
  assert.equal(first.visitorToStart, 0.04);
  assert.equal(first.averageOrderCents, 8493);
  assert.equal(second.canonical, false);
  assert.ok(first.estimatedMarginCents > second.estimatedMarginCents);
});
