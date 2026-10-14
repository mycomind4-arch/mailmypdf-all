import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  concludedWinner,
  FORBIDDEN_COPY_PATTERNS,
  lintVariant,
  optimizeAllocation,
  mergeAssignmentTokens,
  parseAssignmentTokens,
  pickVariant,
  seededRandom,
  servingWeights,
  type ExperimentVariant,
} from "../src/lib/experiments/engine";

const variants: ExperimentVariant[] = [
  { id: "control", text: "Respond to an IRS CP2000 notice", approved: true, source: "control" },
  { id: "b", text: "Answer your CP2000 notice with the right documents", approved: true, source: "admin" },
  { id: "c", text: "Unapproved idea", approved: false, source: "ai" },
];

test("copy lint matches the evidence files' marketing rules and rejects claims", () => {
  const core = JSON.parse(readFileSync(new URL("../../build-specs/evidence-files/_platform/response-platform-core.evidence.json", import.meta.url), "utf8"));
  assert.deepEqual(FORBIDDEN_COPY_PATTERNS, core.validation.marketingForbiddenPatterns, "engine and evidence core must not drift");
  assert.deepEqual(lintVariant("landing.headline", "Respond to your CP2000 notice on time"), []);
  assert.ok(lintVariant("landing.headline", "Guaranteed IRS approval").length);
  assert.ok(lintVariant("landing.headline", "Our attorneys handle your notice").length);
  assert.deepEqual(lintVariant("landing.headline", "This is not legal advice"), [], "negated disclaimers are fine");
  assert.ok(lintVariant("landing.cta", "A button label that is far too long to fit on a button").length);
  assert.ok(lintVariant("landing.headline", "Visit https://example.com").length);
});

test("serving uses approved variants only, by weight, uniform without an allocation", () => {
  assert.deepEqual(servingWeights(variants, {}), [["control", 0.5], ["b", 0.5]]);
  assert.deepEqual(servingWeights(variants, { control: 3, b: 1, c: 100 }), [["control", 0.75], ["b", 0.25]]);
  const random = seededRandom(42);
  const counts: Record<string, number> = {};
  for (let i = 0; i < 4000; i++) {
    const picked = pickVariant(variants, { control: 0.2, b: 0.8 }, random)!;
    counts[picked.id] = (counts[picked.id] ?? 0) + 1;
  }
  assert.equal(counts.c, undefined, "unapproved variants are never served");
  assert.ok(counts.b > 3000 && counts.b < 3400, JSON.stringify(counts));
  assert.equal(pickVariant([{ ...variants[2] }], {}), null);
});

test("Thompson sampling favors the variant with more profit per consented view, keeps a floor, and concludes only with evidence", () => {
  const stats = [
    { variantId: "control", exposures: 2000, consentedExposures: 1500, starts: 60, paid: 15, revenueCents: 127000 },
    { variantId: "b", exposures: 2000, consentedExposures: 1500, starts: 110, paid: 45, revenueCents: 381000 },
  ];
  const result = optimizeAllocation(stats, { marginPerPaidCents: 6000, random: seededRandom(1) });
  assert.ok(result.probabilityBest.b > 0.99);
  assert.ok(result.allocation.control >= 0.04, "exploration floor");
  assert.ok(result.allocation.b > 0.9);
  assert.equal(concludedWinner(stats, result.probabilityBest, 400), "b");
  assert.equal(concludedWinner(stats, result.probabilityBest, 5000), null, "not enough consented views yet");
  const even = optimizeAllocation(
    [{ ...stats[0], paid: 20 }, { ...stats[1], paid: 21 }],
    { marginPerPaidCents: 6000, random: seededRandom(2) },
  );
  assert.equal(concludedWinner([{ ...stats[0], paid: 20 }, { ...stats[1], paid: 21 }], even.probabilityBest, 400), null, "a near tie does not conclude");
});

test("assignment cookie keeps only well-formed signed tokens, one per experiment", () => {
  const id = "11111111-2222-4333-8444-555555555555";
  const other = "66666666-7777-4888-8999-000000000000";
  const sig = "A".repeat(22);
  const token = `${id}.b.${sig}`;
  assert.deepEqual(parseAssignmentTokens(`${token}, junk, ${id}.c, <script>.x.${sig}`), [token], "unsigned or malformed entries are dropped");
  assert.equal(mergeAssignmentTokens(token, [`${id}.c.${"B".repeat(22)}`, `${other}.control.${sig}`]), `${id}.c.${"B".repeat(22)},${other}.control.${sig}`, "a newer token for the same experiment replaces the older one");
  assert.deepEqual(parseAssignmentTokens(undefined), []);
});
