import test from "node:test";
import assert from "node:assert/strict";
import { buildSpecialistPrompt, buildSupervisorPrompt, selectSuperAgentRoles } from "./super-agent";
import type { SuperAgentRequest } from "./super-agent";

const request: SuperAgentRequest = {
  repoRoot: "/tmp/repo",
  verticalId: "benefits-appeal",
  workflowId: "benefits-denial",
  instructions: "Improve the denial response journey with safe document review.",
};

test("super agent selects a bounded, deterministic delegation team", () => {
  const roles = selectSuperAgentRoles({ ...request, requestedRoles: ["safety_reviewer", "visual_qa", "safety_reviewer"] });
  assert.deepEqual(roles, ["safety_reviewer", "visual_qa"]);
  assert.ok(roles.length <= 6);
});

test("specialists are explicitly read-only while the supervisor owns tools and edits", () => {
  const specialist = buildSpecialistPrompt(request, "safety_reviewer");
  assert.match(specialist, /read-only/i);
  assert.match(specialist, /do not edit files/i);

  const supervisor = buildSupervisorPrompt(request, [{ role: "safety_reviewer", text: "Check ownership." }]);
  assert.match(supervisor, /every relevant tool/i);
  assert.match(supervisor, /isolated worktree/i);
  assert.match(supervisor, /Check ownership/);
});
