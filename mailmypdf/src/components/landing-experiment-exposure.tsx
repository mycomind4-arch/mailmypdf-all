import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getConsent } from "@/lib/analytics";
import { parseAssignmentCookie, serializeAssignmentCookie } from "@/lib/experiments/engine";
import { recordLandingExposure } from "@/lib/landing-experiments.functions";
import type { ServedVariant } from "@/lib/experiments/engine";

const COOKIE = "mmp_exp";

function rememberAssignments(variants: readonly ServedVariant[]) {
  const current = document.cookie.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${COOKIE}=`));
  const assignments = parseAssignmentCookie(current ? decodeURIComponent(current.slice(COOKIE.length + 1)) : "");
  for (const variant of variants) assignments[variant.experimentId] = variant.variantId;
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${COOKIE}=${encodeURIComponent(serializeAssignmentCookie(assignments))}; Path=/; Max-Age=2592000; SameSite=Lax${secure}`;
}

/**
 * Reports that this browser saw the served variants (crawlers that do not run
 * scripts are not counted). Remembers the assignment in a first-party cookie
 * only when the visitor has accepted analytics, now or later on this page, so
 * a later case can be credited to the variant.
 */
export function LandingExperimentExposure({ variants }: { variants: readonly ServedVariant[] }) {
  const record = useServerFn(recordLandingExposure);
  useEffect(() => {
    if (!variants.length) return;
    const consented = getConsent()?.analytics === true;
    if (consented) rememberAssignments(variants);
    void record({ data: { tokens: variants.map((variant) => variant.token), consented } }).catch(() => undefined);
    const onConsent = (event: Event) => {
      const detail = (event as CustomEvent<{ analytics?: boolean } | null>).detail;
      if (detail?.analytics) rememberAssignments(variants);
    };
    window.addEventListener("mmp-consent-changed", onConsent);
    return () => window.removeEventListener("mmp-consent-changed", onConsent);
  }, [variants, record]);
  return null;
}
