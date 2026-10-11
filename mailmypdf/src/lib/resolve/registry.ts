export type ResolutionWorkflow = Readonly<{
  id: string;
  title: string;
  description: string;
  aliases: readonly string[];
  requiredFacts: readonly string[];
  evidenceKinds: readonly string[];
  capabilities: readonly string[];
  steps: readonly string[];
}>;

export const RESOLUTION_WORKFLOWS: readonly ResolutionWorkflow[] = [
  {
    id: "security-deposit-recovery",
    title: "Security deposit recovery",
    description: "Prepare and send a documented demand for the return of a withheld residential security deposit.",
    aliases: ["security deposit", "landlord kept my deposit", "deposit dispute", "rental deposit"],
    requiredFacts: ["tenant_name", "tenant_address", "tenant_city", "tenant_state", "tenant_postal", "landlord_name", "landlord_address", "landlord_city", "landlord_state", "landlord_postal", "deposit_amount_cents", "move_out_date"],
    evidenceKinds: ["lease", "move_out_proof", "deposit_record", "deduction_statement", "photo", "correspondence", "fact"],
    capabilities: ["draft_demand_letter", "send_demand_letter", "schedule_follow_up"],
    steps: ["intake", "ready", "action_pending", "approved", "in_flight", "follow_up", "resolved"],
  },
  {
    id: "billing-error-dispute",
    title: "Billing-error dispute",
    description: "Prepare and send a documented dispute for an incorrect, unauthorized, or unresolved consumer bill.",
    aliases: ["billing error", "wrong bill", "incorrect charge", "subscription charge", "unauthorized charge"],
    requiredFacts: ["consumer_name", "consumer_address", "consumer_city", "consumer_state", "consumer_postal", "merchant_name", "merchant_address", "merchant_city", "merchant_state", "merchant_postal", "disputed_amount_cents", "transaction_date"],
    evidenceKinds: ["receipt", "billing_statement", "contract", "cancellation_proof", "correspondence", "fact"],
    capabilities: ["draft_billing_dispute", "send_billing_dispute", "schedule_follow_up"],
    steps: ["intake", "ready", "action_pending", "approved", "in_flight", "follow_up", "resolved"],
  },
];

export function resolutionWorkflowById(id: string): ResolutionWorkflow | null {
  return RESOLUTION_WORKFLOWS.find((workflow) => workflow.id === id) ?? null;
}

export function findResolutionWorkflows(query: string, limit = 8): ResolutionWorkflow[] {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return [];
  const tokens = normalized.split(/[^a-z0-9]+/).filter((token) => token.length > 2);
  return RESOLUTION_WORKFLOWS
    .map((workflow) => {
      const haystack = [workflow.id, workflow.title, workflow.description, ...workflow.aliases].join(" ").toLowerCase();
      const score = (haystack.includes(normalized) ? 10 : 0) + tokens.filter((token) => haystack.includes(token)).length;
      return { workflow, score };
    })
    .filter(({ score }) => score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, Math.max(1, Math.min(20, limit)))
    .map(({ workflow }) => workflow);
}

export type ActionProvider = Readonly<{
  id: string;
  title: string;
  capabilities: readonly string[];
  irreversible: boolean;
}>;

export const ACTION_PROVIDERS: readonly ActionProvider[] = [
  { id: "mailmypdf", title: "MailMyPDF physical mail", capabilities: ["send_demand_letter", "send_billing_dispute"], irreversible: true },
];

export function actionProviderFor(capabilityId: string): ActionProvider | null {
  return ACTION_PROVIDERS.find((provider) => provider.capabilities.includes(capabilityId)) ?? null;
}
