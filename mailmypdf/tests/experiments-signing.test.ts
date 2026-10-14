import assert from "node:assert/strict";
import test from "node:test";

process.env.EXPERIMENT_SIGNING_SECRET = "test-secret-with-enough-length-0123456789";
const { signAssignment, verifyAssignment, experimentsEnabled } = await import("../src/lib/experiments/experiments.server");

const id = "11111111-2222-4333-8444-555555555555";

test("signed assignment tokens verify, and tampered or foreign tokens do not", async () => {
  assert.equal(experimentsEnabled(), true);
  const token = await signAssignment(id, "b");
  assert.deepEqual(await verifyAssignment(token), { experimentId: id, variantId: "b" });
  assert.equal(await verifyAssignment(token.replace(".b.", ".c.")), null, "changing the variant breaks the signature");
  assert.equal(await verifyAssignment(`${id}.b.${"A".repeat(22)}`), null, "made-up signature");
  assert.equal(await verifyAssignment("not a token"), null);
  process.env.EXPERIMENT_SIGNING_SECRET = "a-different-secret-with-enough-length-987";
  assert.equal(await verifyAssignment(token), null, "a token signed with another secret fails");
});
