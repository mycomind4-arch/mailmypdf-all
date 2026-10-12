import type { Database } from "@/integrations/supabase/types";
import { calculateTotalPrice, priceDescription, type MailClass } from "@/lib/pricing";
import { createStripeClient } from "@/lib/stripe.server";
import { getSubscriptionStatus, applyProPricing } from "@/lib/subscriptions";
import { supabaseAdmin } from "@/integrations/supabase/client.server";

type QuoteOrder = Pick<
  Database["public"]["Tables"]["orders"]["Row"],
  "email" | "page_count" | "color" | "mail_class"
>;

/** Shared by pre-checkout review and checkout; no session or charge is created. */
export async function mailCheckoutQuote(order: QuoteOrder) {
  const options = {
    pageCount: order.page_count,
    color: order.color ?? false,
    mailClass: (order.mail_class || "standard") as MailClass,
  };
  let totalCents = calculateTotalPrice(options);
  let description = priceDescription(options);

  // The local QA checkout path intentionally does not require Stripe to be
  // configured. Keep subscription lookup out of that path as well.
  const configuredBase = process.env.MAILMYPDF_BASE_URL || "http://localhost:8080";
  let isLocalTestCheckout = false;
  try {
    const hostname = new URL(configuredBase).hostname;
    isLocalTestCheckout =
      process.env.MAILMYPDF_TEST_CHECKOUT_BYPASS === "true" &&
      (process.env.PAYMENTS_ENV || "sandbox") === "sandbox" &&
      (hostname === "localhost" || hostname === "127.0.0.1");
  } catch {
    isLocalTestCheckout = false;
  }
  if (isLocalTestCheckout) return { totalCents, description };

  const subStatus = await getSubscriptionStatus(createStripeClient(), supabaseAdmin, order.email);
  if (subStatus.isActive) {
    const pro = applyProPricing({
      ...options,
      subStatus,
      basePriceCents: calculateTotalPrice({
        pageCount: order.page_count,
        color: false,
        mailClass: "standard",
      }),
    });
    totalCents = pro.totalCents;
    if (pro.breakdown) description += ` · ${pro.breakdown}`;
  }
  return { totalCents, description };
}
