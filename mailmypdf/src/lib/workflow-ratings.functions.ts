/**
 * Customer ratings of mailed orders.
 *
 * The order page is unlocked by the order's private lookup token, and so is
 * rating: only someone holding the confirmation link can rate that order.
 * Ratings are stored with the service role (no browser access to the table),
 * one per order; submitting again updates the rating. Comments stay private
 * unless the customer consents to an anonymous quote and an administrator
 * approves it.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const RATEABLE_STATUSES = new Set(["mailed", "in_transit", "delivered"]);

export type OrderRating = {
  rating: number;
  solved: "yes" | "partly" | "not_yet" | "no" | null;
  comment: string | null;
  testimonialConsent: boolean;
  updatedAt: string;
};

export type OrderRatingState = {
  eligible: boolean;
  rating: OrderRating | null;
};

const orderRef = z.object({
  id: z.string().uuid(),
  token: z.string().min(8).max(128),
});

const submitInput = orderRef.extend({
  rating: z.number().int().min(1).max(5),
  solved: z.enum(["yes", "partly", "not_yet", "no"]).nullable().optional(),
  comment: z.string().max(2000).nullable().optional(),
  testimonialConsent: z.boolean().optional(),
});

type OrderRow = {
  id: string;
  status: string;
  vertical_slug: string | null;
  vertical_metadata: Record<string, unknown> | null;
};

/** Strip control characters (keep newlines and tabs) and surrounding space. */
function cleanComment(value: string | null | undefined): string | null {
  if (!value) return null;
  const cleaned = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
  return cleaned ? cleaned.slice(0, 2000) : null;
}

async function orderForToken(id: string, token: string): Promise<OrderRow> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("orders")
    .select("id, status, vertical_slug, vertical_metadata")
    .eq("id", id)
    .eq("lookup_token", token)
    .maybeSingle();
  if (error) throw new Error("We couldn't load this order.");
  if (!data) throw new Error("Order not found.");
  return data as unknown as OrderRow;
}

function toRating(row: Record<string, unknown> | null): OrderRating | null {
  if (!row) return null;
  return {
    rating: Number(row.rating),
    solved: (row.solved as OrderRating["solved"]) ?? null,
    comment: (row.comment as string | null) ?? null,
    testimonialConsent: Boolean(row.testimonial_consent),
    updatedAt: String(row.updated_at),
  };
}

export const getOrderRating = createServerFn({ method: "GET" })
  .inputValidator((data: unknown) => orderRef.parse(data))
  .handler(async ({ data }): Promise<OrderRatingState> => {
    const order = await orderForToken(data.id, data.token);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row } = await (supabaseAdmin as any)
      .from("workflow_ratings")
      .select("rating, solved, comment, testimonial_consent, updated_at")
      .eq("order_id", order.id)
      .maybeSingle();
    return { eligible: RATEABLE_STATUSES.has(order.status), rating: toRating(row) };
  });

export const submitOrderRating = createServerFn({ method: "POST" })
  .inputValidator((data: unknown) => submitInput.parse(data))
  .handler(async ({ data }): Promise<OrderRatingState> => {
    const order = await orderForToken(data.id, data.token);
    if (!RATEABLE_STATUSES.has(order.status)) {
      throw new Error("You can rate this order once it has been mailed.");
    }
    const metadata = order.vertical_metadata ?? {};
    const workflowId = typeof metadata.workflow_id === "string" ? metadata.workflow_id : null;
    const verticalId = typeof metadata.vertical_id === "string" ? metadata.vertical_id : order.vertical_slug;
    const consent = data.testimonialConsent === true;
    const comment = cleanComment(data.comment);
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: row, error } = await (supabaseAdmin as any)
      .from("workflow_ratings")
      .upsert(
        {
          order_id: order.id,
          workflow_id: workflowId,
          vertical_id: verticalId,
          rating: data.rating,
          solved: data.solved ?? null,
          comment,
          testimonial_consent: consent,
          // A new or changed consented comment goes back to review; withdrawn consent unpublishes it.
          testimonial_status: consent && comment ? "pending" : "none",
          updated_at: new Date().toISOString(),
        },
        { onConflict: "order_id" },
      )
      .select("rating, solved, comment, testimonial_consent, updated_at")
      .single();
    if (error) throw new Error("We couldn't save your rating. Please try again.");
    return { eligible: true, rating: toRating(row) };
  });
