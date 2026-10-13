import { createFileRoute } from "@tanstack/react-router";
import { adminFactoryAccessError } from "@/studio/access";
import {
  EvidenceQueueError,
  loadEvidenceQueue,
  parseQueueAction,
  performQueueAction,
} from "@/studio/evidence-queue.server";

function errorResponse(cause: unknown): Response {
  if (cause instanceof EvidenceQueueError) return Response.json({ error: cause.message }, { status: cause.status });
  console.error("[studio/evidence-queue]", cause);
  return Response.json({ error: "Build Queue request failed." }, { status: 500 });
}

/**
 * Admin-only control plane for the cloud evidence build queue. Works on the
 * deployed app (it talks to GitHub, not the local machine), so it uses the
 * authenticated admin gate rather than the localhost-only Studio gate.
 */
export const Route = createFileRoute("/api/studio/evidence-queue")({
  server: {
    handlers: {
      GET: async ({ request }) => {
        const accessError = await adminFactoryAccessError(request);
        if (accessError) return accessError;
        try {
          return Response.json(await loadEvidenceQueue(request), { headers: { "cache-control": "no-store" } });
        } catch (cause) {
          return errorResponse(cause);
        }
      },
      POST: async ({ request }) => {
        const accessError = await adminFactoryAccessError(request);
        if (accessError) return accessError;
        try {
          const action = parseQueueAction(await request.json().catch(() => null));
          await performQueueAction(request, action);
          return Response.json({ ok: true, action: action.action }, { headers: { "cache-control": "no-store" } });
        } catch (cause) {
          return errorResponse(cause);
        }
      },
    },
  },
});
