/**
 * Public endpoints for landing-page experiments: which variants a workflow
 * page shows, and exposure reporting from the visitor's browser. Variants are
 * picked at random for every visitor alike (crawlers included), never by
 * user agent.
 */
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { workflowAuthorityForPath } from "@/lib/workflow-authority-registry";
import type { ServedVariant } from "@/lib/experiments/engine";

export const getLandingVariants = createServerFn({ method: "GET" })
  .inputValidator(z.object({ path: z.string().min(1).max(300) }))
  .handler(async ({ data }): Promise<ServedVariant[]> => {
    const page = workflowAuthorityForPath(data.path);
    if (!page?.authority) return [];
    const { variantsForWorkflow } = await import("@/lib/experiments/experiments.server");
    const key = page.id.includes("/") ? page.id : `${page.vertical}/${page.id}`;
    return variantsForWorkflow(key).catch(() => []);
  });

export const recordLandingExposure = createServerFn({ method: "POST" })
  .inputValidator(z.object({ tokens: z.array(z.string().max(120)).max(4), consented: z.boolean() }))
  .handler(async ({ data }) => {
    const { recordExposure } = await import("@/lib/experiments/experiments.server");
    let recorded = 0;
    for (const token of data.tokens) if (await recordExposure(token, data.consented).catch(() => false)) recorded += 1;
    return { recorded };
  });
