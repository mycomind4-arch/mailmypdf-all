import test from "node:test"
import assert from "node:assert/strict"
import { SECTION_REGISTRY } from "../src/lib/section-registry"
import { DEFAULT_WORKFLOW_VISUAL, workflowVisual } from "../src/lib/workflow-visuals"

test("every enabled workflow family resolves to a visual", () => {
  for (const section of SECTION_REGISTRY.filter((entry) => entry.enabled)) {
    assert.ok(workflowVisual(section.id), `missing visual for ${section.id}`)
  }
})

test("unknown workflow families use the authored desk fallback", () => {
  assert.equal(workflowVisual("future-family"), DEFAULT_WORKFLOW_VISUAL)
})
