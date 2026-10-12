import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import test from "node:test";
import { ACTION_PROVIDERS, findResolutionWorkflows, resolutionWorkflowById } from "../src/lib/resolve/registry";
import { MAILMYPDF_MCP_TOOLS } from "../src/lib/mcp/tool-catalog";

test("Resolve registry exposes the security-deposit vertical slice", () => {
  const matches = findResolutionWorkflows("my landlord kept my security deposit");
  assert.equal(matches[0]?.id, "security-deposit-recovery");
  assert.deepEqual(resolutionWorkflowById("security-deposit-recovery")?.requiredFacts.slice(0, 2), ["tenant_name", "tenant_address"]);
  assert.equal(ACTION_PROVIDERS.find((provider) => provider.id === "mailmypdf")?.irreversible, true);
});

test("Resolve registry exposes the billing-error vertical slice", () => {
  const matches = findResolutionWorkflows("the merchant sent me a wrong bill");
  assert.equal(matches[0]?.id, "billing-error-dispute");
  assert.ok(resolutionWorkflowById("billing-error-dispute")?.evidenceKinds.includes("billing_statement"));
  assert.equal(ACTION_PROVIDERS.find((provider) => provider.capabilities.includes("send_billing_dispute"))?.id, "mailmypdf");
});

test("Resolve MCP surface is discoverable and approval-gated", () => {
  const names = MAILMYPDF_MCP_TOOLS.map((tool) => tool.name);
  assert.equal(new Set(names).size, names.length, "every tool must have a unique name");
  assert.ok(names.includes("update_recovery_case"), "Resolve must not replace the existing case lifecycle tool");
  for (const name of ["find_resolution_workflow", "create_matter", "add_evidence", "get_matter", "advance_matter", "preview_action", "approve_action", "execute_action", "list_next_actions"]) {
    const tool = MAILMYPDF_MCP_TOOLS.find((candidate) => candidate.name === name);
    assert.ok(tool, `${name} should be registered`);
  }
  assert.equal(MAILMYPDF_MCP_TOOLS.find((tool) => tool.name === "execute_action")?.annotations.destructiveHint, true);
});

test("Resolve migration has owner-scoped state and deadline indexes", () => {
  const migration = readFileSync(join(import.meta.dirname, "../supabase/migrations/20261003090000_resolve_mvp.sql"), "utf8");
  assert.match(migration, /resolve_matter_state/);
  assert.match(migration, /foreign key \(matter_id, owner_id\)/i);
  assert.match(migration, /enable row level security/i);
  assert.match(migration, /resolve_deadlines_open_idx/);
  assert.match(migration, /unique \(owner_id, idempotency_key\)/i);
});
