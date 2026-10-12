import { createFileRoute } from "@tanstack/react-router";
import { AuthenticationError, requireAuthenticatedUser } from "@/lib/secure-core/auth.server";

const noStore = { "Cache-Control": "no-store", Pragma: "no-cache" };

export const Route = createFileRoute("/api/v2/privacy/delete")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        try {
          const context = await requireAuthenticatedUser(request);
          const body = await request.json().catch(() => ({}));
          if (body?.confirm !== true) {
            return Response.json({ error: "Deletion requires explicit confirmation." }, { status: 400, headers: noStore });
          }

          const { data: documents, error: listError } = await context.supabase
            .from("secure_documents")
            .select("id")
            .eq("owner_id", context.user.id)
            .neq("security_status", "deleted");
          if (listError) throw new Error("Unable to find secure documents");

          let requested = 0;
          for (const document of documents ?? []) {
            const { data, error } = await context.supabase.rpc("request_secure_document_deletion", {
              document_id: document.id,
            });
            if (error) throw new Error("Unable to request document deletion");
            if (data === true) requested += 1;
          }

          return Response.json({
            ok: true,
            requested,
            message: requested
              ? "Your uploaded documents are queued for deletion. Order and mailing records may be retained as required for service, accounting, and proof of mailing."
              : "No active uploaded documents needed deletion.",
          }, { headers: noStore });
        } catch (error) {
          if (error instanceof AuthenticationError) {
            return Response.json({ error: error.message }, { status: 401, headers: noStore });
          }
          console.error("[secure-data-delete] request failed", error);
          return Response.json({ error: "Secure document deletion request failed" }, { status: 500, headers: noStore });
        }
      },
    },
  },
});
