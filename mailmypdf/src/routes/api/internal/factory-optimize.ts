import { createFileRoute } from "@tanstack/react-router";
import { requireOptimizerAuthorization, runFactoryOptimizer } from "@/lib/factory-optimizer.server";

/**
 * Internal daily job (.github/workflows/factory-optimizer.yml). Reallocates
 * landing experiments and sends live results to the factory queue. Never
 * changes prices, legal copy, payments or mailings. Responds with counts only.
 */
export const Route = createFileRoute("/api/internal/factory-optimize")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          requireOptimizerAuthorization(request);
          return Response.json(await runFactoryOptimizer(), { headers: { "Cache-Control": "no-store" } });
        } catch (error) {
          if (error instanceof Response) return error;
          console.error("[factory-optimizer] job failed", error);
          return Response.json({ error: "Optimizer job failed" }, { status: 500, headers: { "Cache-Control": "no-store" } });
        }
      },
    },
  },
});
