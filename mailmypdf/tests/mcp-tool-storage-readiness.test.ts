import assert from "node:assert/strict";
import test from "node:test";

import { probeMcpToolStorageHealth } from "../src/lib/mcp/tool-storage-readiness";

test("billing and saved recovery case readiness probe their own storage", async () => {
  const queried: string[] = [];
  const query = async (table: string) => {
    queried.push(table);
    return true;
  };
  assert.deepEqual(await probeMcpToolStorageHealth("get_payment_readiness", query), {
    source: "account-billing-storage",
    health: "healthy",
  });
  for (const name of [
    "save_recovery_case",
    "get_recovery_case",
    "list_recovery_cases",
    "update_recovery_case",
  ]) {
    assert.deepEqual(await probeMcpToolStorageHealth(name, query), {
      source: "recovery-case-storage",
      health: "healthy",
    });
  }
  assert.deepEqual(queried, ["account_billing_profiles", ...Array(4).fill("recovery_case_goals")]);
});

test("missing storage and query errors fail closed without exposing database details", async () => {
  assert.deepEqual(await probeMcpToolStorageHealth("list_recovery_cases", async () => false), {
    source: "recovery-case-storage",
    health: "unavailable",
  });
  assert.deepEqual(
    await probeMcpToolStorageHealth("get_payment_readiness", async () => {
      throw new Error("private database address and credentials");
    }),
    {
      source: "account-billing-storage",
      health: "unavailable",
    },
  );
});

test("storage-free tools do not make an extra database query", async () => {
  const result = await probeMcpToolStorageHealth("scan_recovery_candidates", async () => {
    throw new Error("unexpected query");
  });
  assert.equal(result, null);
});
