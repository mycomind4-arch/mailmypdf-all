import { chatExecutionBindingFor } from "./chat-execution-registry.js";
import { composeWorkflowForChat, type ChatWorkflowFactoryResult } from "./workflow-factory.js";
import type { WorkflowManifest } from "./workflow-manifest.js";
import type { WorkflowRuntimePolicy } from "./matter-runtime-server.js";
import {
  workflowProtocolDefinitionFromManifest,
  type WorkflowProtocolDefinition,
} from "./workflow-protocol.js";

export const WORKFLOW_CONTROL_PLANE_VERSION = "mailmypdf.control-plane/v1" as const;

export type CanonicalWorkflowChatExecution = Readonly<{
  workflowId: string;
  manifest: WorkflowManifest;
  runtimePolicy: WorkflowRuntimePolicy;
}>;

export type WorkflowControlPlaneRegistration = Readonly<{
  schemaVersion: typeof WORKFLOW_CONTROL_PLANE_VERSION;
  workflowId: string;
  execution: CanonicalWorkflowChatExecution | null;
  factory: ChatWorkflowFactoryResult | null;
  definition: WorkflowProtocolDefinition | null;
}>;

/** Resolve a workflow only through the current canonical chat-execution registry. */
export function canonicalWorkflowChatExecution(
  workflowId: string,
): CanonicalWorkflowChatExecution | null {
  const normalized = workflowId.trim();
  if (!normalized) return null;
  const binding = chatExecutionBindingFor(normalized);
  return binding
    ? Object.freeze({
        workflowId: normalized,
        manifest: binding.manifest,
        runtimePolicy: binding.policy,
      })
    : null;
}

/**
 * Side-effect-free registration lookup shared by browser and connector hosts.
 * Each host supplies its actual tool surface so certification stays honest.
 */
export function getWorkflowControlPlaneRegistration(input: {
  workflowId: string;
  availableTools: ReadonlySet<string> | readonly string[];
}): WorkflowControlPlaneRegistration {
  const execution = canonicalWorkflowChatExecution(input.workflowId);
  const factory = execution
    ? composeWorkflowForChat({
        manifest: execution.manifest,
        runtimePolicy: execution.runtimePolicy,
        availableTools: input.availableTools,
      })
    : null;
  const definition =
    execution && factory?.chatExecutable && execution.runtimePolicy.chatContract
      ? workflowProtocolDefinitionFromManifest(
          execution.manifest,
          execution.runtimePolicy.chatContract,
        )
      : null;

  return Object.freeze({
    schemaVersion: WORKFLOW_CONTROL_PLANE_VERSION,
    workflowId: input.workflowId,
    execution,
    factory,
    definition,
  });
}
