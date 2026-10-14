/**
 * Server side of landing-page experiments: which variant to show, signed
 * assignment tokens, exposure counting and case attribution.
 *
 * Experiments are off unless EXPERIMENT_SIGNING_SECRET is set. Tokens are
 * HMAC-signed "experiment.variant" pairs so a client can only report exposure
 * for a variant it was actually served.
 */
import { parseAssignmentTokens, pickVariant, type ExperimentSlot, type ExperimentVariant, type ServedVariant } from "@/lib/experiments/engine";

export type { ServedVariant } from "@/lib/experiments/engine";

export const ASSIGNMENT_COOKIE = "mmp_exp";
const CACHE_MS = 60_000;

export type ExperimentRow = {
  id: string;
  workflow_key: string;
  slot: ExperimentSlot;
  status: "draft" | "running" | "paused" | "concluded";
  variants: ExperimentVariant[];
  allocation: Record<string, number>;
  winner: string | null;
  min_exposures: number;
  last_optimized_at: string | null;
  created_at: string;
  updated_at: string;
};

let cache: { at: number; rows: ExperimentRow[] } | null = null;

function secret(): string | null {
  return process.env.EXPERIMENT_SIGNING_SECRET?.trim() || null;
}

export function experimentsEnabled(): boolean {
  return Boolean(secret());
}

function base64url(bytes: ArrayBuffer): string {
  let binary = "";
  for (const byte of new Uint8Array(bytes)) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

async function sign(message: string): Promise<string> {
  const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(secret() ?? ""), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  return base64url(await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(message))).slice(0, 22);
}

function constantTimeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export async function signAssignment(experimentId: string, variantId: string): Promise<string> {
  return `${experimentId}.${variantId}.${await sign(`${experimentId}.${variantId}`)}`;
}

export async function verifyAssignment(token: string): Promise<{ experimentId: string; variantId: string } | null> {
  if (!experimentsEnabled()) return null;
  const match = /^([0-9a-f-]{36})\.([a-z0-9-]{1,32})\.([A-Za-z0-9_-]{22})$/.exec(token);
  if (!match) return null;
  const expected = await sign(`${match[1]}.${match[2]}`);
  return constantTimeEqual(expected, match[3]) ? { experimentId: match[1], variantId: match[2] } : null;
}

/** Running experiments, plus concluded ones that keep serving their winner. */
export async function runningExperiments(): Promise<ExperimentRow[]> {
  if (cache && Date.now() - cache.at < CACHE_MS) return cache.rows;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await (supabaseAdmin as any)
    .from("site_experiments")
    .select("id, workflow_key, slot, status, variants, allocation, winner, min_exposures, last_optimized_at, created_at, updated_at")
    // Concluded experiments keep serving their winner (allocation is { winner: 1 }).
    .in("status", ["running", "concluded"]);
  const rows = error ? [] : ((data ?? []) as ExperimentRow[]);
  cache = { at: Date.now(), rows };
  return rows;
}

export function clearExperimentCache(): void {
  cache = null;
}

/** One served variant per running experiment for this workflow (headline, CTA). */
export async function variantsForWorkflow(workflowKey: string): Promise<ServedVariant[]> {
  if (!experimentsEnabled()) return [];
  const served: ServedVariant[] = [];
  for (const experiment of (await runningExperiments()).filter((row) => row.workflow_key === workflowKey)) {
    const variant = pickVariant(experiment.variants, experiment.allocation);
    if (!variant) continue;
    served.push({
      experimentId: experiment.id,
      variantId: variant.id,
      slot: experiment.slot,
      text: variant.text,
      token: await signAssignment(experiment.id, variant.id),
    });
  }
  return served;
}

export async function recordExposure(token: string, consented: boolean): Promise<boolean> {
  const assignment = await verifyAssignment(token);
  if (!assignment) return false;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { error } = await (supabaseAdmin as any).rpc("record_experiment_exposure", {
    p_experiment: assignment.experimentId,
    p_variant: assignment.variantId,
    p_consented: consented,
  });
  return !error;
}

/**
 * Verified experiment assignments from the current request's first-party
 * cookie (signed tokens only), for case attribution. The cookie exists only for visitors who accepted
 * analytics. Returns {} outside a request or when experiments are off.
 */
export async function assignmentsFromRequest(): Promise<Record<string, string>> {
  if (!experimentsEnabled()) return {};
  try {
    const { getRequest } = await import("@tanstack/react-start/server");
    const cookie = getRequest()?.headers.get("cookie") ?? "";
    const raw = cookie.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${ASSIGNMENT_COOKIE}=`));
    if (!raw) return {};
    const assignments: Record<string, string> = {};
    for (const token of parseAssignmentTokens(decodeURIComponent(raw.slice(ASSIGNMENT_COOKIE.length + 1)))) {
      const verified = await verifyAssignment(token);
      if (verified) assignments[verified.experimentId] = verified.variantId;
    }
    return assignments;
  } catch {
    return {};
  }
}

/**
 * Assignments worth recording on a new case: only running experiments for
 * this workflow, and only variants that experiment actually serves.
 */
export async function experimentAssignmentsFor(workflowId: string, verticalId: string): Promise<Record<string, string>> {
  const assignments = await assignmentsFromRequest();
  if (!Object.keys(assignments).length) return {};
  const workflowKey = workflowId.includes("/") ? workflowId : `${verticalId}/${workflowId}`;
  const out: Record<string, string> = {};
  for (const experiment of await runningExperiments()) {
    const variant = assignments[experiment.id];
    if (experiment.status !== "running" || experiment.workflow_key !== workflowKey || !variant) continue;
    if (experiment.variants.some((entry) => entry.id === variant && entry.approved)) out[experiment.id] = variant;
  }
  return out;
}
