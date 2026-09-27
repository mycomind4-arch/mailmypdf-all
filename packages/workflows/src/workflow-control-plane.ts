import { composeWorkflowForChat, type ChatWorkflowFactoryResult } from "./workflow-factory.js";
import {
  canonicalWorkflowChatExecution,
  type CanonicalWorkflowChatExecution,
} from "./workflow-chat-execution-registry.js";
import {
  workflowProtocolDefinitionFromManifest,
  type WorkflowProtocolDefinition,
} from "./workflow-protocol.js";

export const WORKFLOW_CONTROL_PLANE_VERSION = "mailmypdf.control-plane/v1" as const;

export type WorkflowControlPlaneRegistration = Readonly<{
  schemaVersion: typeof WORKFLOW_CONTROL_PLANE_VERSION;
  workflowId: string;
  execution: CanonicalWorkflowChatExecution | null;
  factory: ChatWorkflowFactoryResult | null;
  definition: WorkflowProtocolDefinition | null;
}>;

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
