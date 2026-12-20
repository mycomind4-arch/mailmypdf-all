import assert from "node:assert/strict";
import { mock, test } from "node:test";

let storageAvailable = false;
let billingAvailable = false;
const queries: string[] = [];
class AuthenticationError extends Error {}

mock.module("../src/lib/secure-core/auth.server.ts", {
  namedExports: {
    AuthenticationError,
    requireAuthenticatedUser: async () => ({
      user: { id: "10000000-0000-4000-8000-000000000001" },
      supabase: {
        from(table: string) {
          queries.push(table);
          return {
            select() {
              return this;
            },
            eq() {
              return this;
            },
            async limit() {
              return { error: storageAvailable ? null : { message: "private database detail" } };
            },
          };
        },
      },
    }),
  },
});
mock.module("../src/lib/mcp/connector-binding-health.server.ts", {
  namedExports: {
    probeMcpToolBindingHealth: async () => ({
      bindingHealth: {},
      probes: [],
      checkedAt: "2026-10-21T00:00:00.000Z",
    }),
  },
});
mock.module("../src/integrations/supabase/client.server.ts", {
  namedExports: {
    supabaseAdmin: {
      from(table: string) {
        queries.push(table);
        return {
          select() {
            return this;
          },
          eq() {
            return this;
          },
          async limit() {
            return { error: billingAvailable ? null : { message: "private billing detail" } };
          },
        };
      },
    },
  },
});

const { executeMcpTool } = await import("../src/lib/mcp/workflow-tools.server");
const request = new Request("https://mailmypdf.test/api/mcp");

test("recovery tool readiness fails closed when its table is missing", async () => {
  queries.length = 0;
  storageAvailable = false;
  const result = (await executeMcpTool(request, "get_connector_readiness", {
    tool_name: "list_recovery_cases",
  })) as {
    readiness: { ready: boolean; diagnostics: Array<{ code: string; message: string }> };
    storageHealth: { health: string; source: string };
  };
  assert.equal(result.readiness.ready, false);
  assert.deepEqual(result.storageHealth, {
    source: "recovery-case-storage",
    health: "unavailable",
  });
  assert.ok(result.readiness.diagnostics.some((item) => item.code === "BINDING_UNAVAILABLE"));
  assert.doesNotMatch(JSON.stringify(result), /private database detail/);
  assert.deepEqual(queries, ["recovery_case_goals"]);
});

test("recovery readiness recovers after storage becomes available", async () => {
  queries.length = 0;
  storageAvailable = true;
  const result = (await executeMcpTool(request, "get_connector_readiness", {
    tool_name: "list_recovery_cases",
  })) as { readiness: { ready: boolean }; storageHealth: { health: string } };
  assert.equal(result.readiness.ready, true);
  assert.equal(result.storageHealth.health, "healthy");
  assert.deepEqual(queries, ["recovery_case_goals"]);
});

test("payment-readiness probe detects absent billing storage without requiring approval", async () => {
  queries.length = 0;
  billingAvailable = false;
  const missing = (await executeMcpTool(request, "get_connector_readiness", {
    tool_name: "get_payment_readiness",
  })) as { readiness: { ready: boolean }; storageHealth: { health: string } };
  assert.equal(missing.readiness.ready, false);
  assert.equal(missing.storageHealth.health, "unavailable");
  billingAvailable = true;
  const restored = (await executeMcpTool(request, "get_connector_readiness", {
    tool_name: "get_payment_readiness",
  })) as { readiness: { ready: boolean }; storageHealth: { health: string } };
  assert.equal(restored.readiness.ready, true);
  assert.equal(restored.storageHealth.health, "healthy");
  assert.deepEqual(queries, ["account_billing_profiles", "account_billing_profiles"]);
});

test("storage-free tool readiness avoids extra queries", async () => {
  queries.length = 0;
  const result = (await executeMcpTool(request, "get_connector_readiness", {
    tool_name: "get_profile",
  })) as { readiness: { ready: boolean }; storageHealth?: unknown };
  assert.equal(result.readiness.ready, true);
  assert.equal(result.storageHealth, undefined);
  assert.deepEqual(queries, []);
});
