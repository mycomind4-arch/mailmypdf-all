import {
  createInsuranceAppealManifestForWorkflow,
} from "./domain-packs/appeal/insurance-manifest.js";
import { getInsuranceAppealRuntimePolicy } from "./domain-packs/appeal/insurance-runtime-policy.js";
import {
  createNoticeResponseManifest,
  getNoticeResponseRuntimePolicy,
  getNoticeResponseWorkflowProfile,
} from "./domain-packs/notice-response/index.js";
import { createRecordsRequestManifest } from "./domain-packs/records-request/manifest.js";
import { getRecordsRequestRuntimePolicy } from "./domain-packs/records-request/runtime-policy.js";
import { workflowByRuntimeId } from "./canonical-workflow-registry.js";
import type { WorkflowManifest } from "./workflow-manifest.js";
import type { WorkflowRuntimePolicy } from "./matter-runtime-server.js";

/** Canonical input to the shared control plane for chat-guided execution. */
export type CanonicalWorkflowChatExecution = Readonly<{
  workflowId: string;
  manifest: WorkflowManifest;
  runtimePolicy: WorkflowRuntimePolicy;
}>;

function resolveCanonicalExecution(workflowId: string): CanonicalWorkflowChatExecution | null {
  const canonical = workflowByRuntimeId(workflowId);
  if (!canonical || canonical.execution?.kind !== "platform") return null;

  switch (canonical.execution.policyFamily) {
    case "notice-response": {
      const profile = getNoticeResponseWorkflowProfile(workflowId);
      const runtimePolicy = getNoticeResponseRuntimePolicy(workflowId);
      if (!profile || !runtimePolicy) return null;
      return Object.freeze({
        workflowId,
        manifest: createNoticeResponseManifest({ profile }),
        runtimePolicy,
      });
    }
    case "insurance-appeal": {
      const manifest = createInsuranceAppealManifestForWorkflow(workflowId);
      const runtimePolicy = getInsuranceAppealRuntimePolicy(workflowId);
      if (!manifest || !runtimePolicy || canonical.sectionId !== "appeal-mail") return null;
      return Object.freeze({ workflowId, manifest: manifest.manifest, runtimePolicy });
    }
    case "records-request": {
      const runtimePolicy = getRecordsRequestRuntimePolicy(workflowId);
      if (canonical.sectionId !== "records-request" || !runtimePolicy) return null;
      return Object.freeze({
        workflowId,
        manifest: createRecordsRequestManifest({
          workflowId: workflowId as Parameters<typeof createRecordsRequestManifest>[0]["workflowId"],
          title: canonical.label,
        }).manifest,
        runtimePolicy,
      });
    }
    default:
      // Unpromoted families fail closed; there is no generic workflow fallback.
      return null;
  }
}

const executionCache = new Map<string, CanonicalWorkflowChatExecution | null>();

/** Resolve one family-owned execution contract from the canonical registry. */
export function canonicalWorkflowChatExecution(
  workflowId: string,
): CanonicalWorkflowChatExecution | null {
  const normalized = workflowId.trim();
  if (!normalized) return null;
  if (!executionCache.has(normalized)) {
    executionCache.set(normalized, resolveCanonicalExecution(normalized));
  }
  return executionCache.get(normalized) ?? null;
}
