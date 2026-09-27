import assert from "node:assert/strict";
import test from "node:test";

import {
  WORKFLOW_CONTROL_PLANE_VERSION,
  canonicalWorkflowChatExecution,
  getWorkflowControlPlaneRegistration,
} from "../src/index.js";

test("control plane resolves certified workflow families from the canonical registry", () => {
  const registration = getWorkflowControlPlaneRegistration({
    workflowId: "cp14-response",
    availableTools: [
      "create_matter",
      "get_workflow_state",
      "ingest_document",
      "get_document_status",
      "analyze_matter",
      "save_matter_input",
      "generate_draft",
      "save_draft",
      "preview_packet",
      "approve_packet",
      "prepare_checkout",
      "get_order_status",
    ],
  });

  assert.equal(registration.schemaVersion, WORKFLOW_CONTROL_PLANE_VERSION);
  assert.equal(registration.execution?.workflowId, "cp14-response");
  assert.equal(registration.factory?.chatReadiness.certified, true);
  assert.equal(registration.factory?.chatExecutable, true);
  assert.equal(registration.definition?.workflowId, "cp14-response");
  assert.equal(registration.definition?.packetRecipientField?.id, "recipientAddress");
});

test("control plane fails closed for catalog workflows without a promoted runtime", () => {
  assert.equal(canonicalWorkflowChatExecution("police-records-request"), null);
  const registration = getWorkflowControlPlaneRegistration({
    workflowId: "police-records-request",
    availableTools: [],
  });
  assert.equal(registration.execution, null);
  assert.equal(registration.factory, null);
  assert.equal(registration.definition, null);
});

test("control plane certification reflects the host connector surface", () => {
  const registration = getWorkflowControlPlaneRegistration({
    workflowId: "public-records-request",
    availableTools: ["create_matter", "get_workflow_state"],
  });
  assert.equal(registration.execution?.workflowId, "public-records-request");
  assert.equal(registration.factory?.chatExecutable, false);
  assert.equal(registration.definition, null);
  assert.ok(
    registration.factory?.chatReadiness.diagnostics.some(
      (diagnostic) => diagnostic.code === "CONNECTOR_TOOL_MISSING",
    ),
  );
});
