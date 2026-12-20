type StorageTable = "account_billing_profiles" | "recovery_case_goals";

const RECOVERY_CASE_TOOLS = new Set([
  "save_recovery_case",
  "get_recovery_case",
  "list_recovery_cases",
  "update_recovery_case",
]);

export type McpToolStorageHealth = {
  source: "account-billing-storage" | "recovery-case-storage";
  health: "healthy" | "unavailable";
};

/** Check tool-specific tables without returning database errors or private rows. */
export async function probeMcpToolStorageHealth(
  toolName: string,
  query: (table: StorageTable) => Promise<boolean>,
): Promise<McpToolStorageHealth | null> {
  const table: StorageTable | null =
    toolName === "get_payment_readiness"
      ? "account_billing_profiles"
      : RECOVERY_CASE_TOOLS.has(toolName)
        ? "recovery_case_goals"
        : null;
  if (!table) return null;
  const source =
    table === "account_billing_profiles" ? "account-billing-storage" : "recovery-case-storage";

  try {
    return {
      source,
      health: (await query(table)) ? "healthy" : "unavailable",
    };
  } catch {
    return { source, health: "unavailable" };
  }
}
