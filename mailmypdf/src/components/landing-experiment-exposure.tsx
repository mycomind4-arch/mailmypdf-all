import { useEffect } from "react";
import { useServerFn } from "@tanstack/react-start";
import { getConsent } from "@/lib/analytics";
import { mergeAssignmentTokens } from "@/lib/experiments/engine";
import { recordLandingExposure } from "@/lib/landing-experiments.functions";
import type { ServedVariant } from "@/lib/experiments/engine";

const COOKIE = "mmp_exp";

function rememberAssignments(variants: readonly ServedVariant[]) {
  const current = document.cookie.split(";").map((part) => part.trim()).find((part) => part.startsWith(`${COOKIE}=`));
  const value = mergeAssignmentTokens(current ? decodeURIComponent(current.slice(COOKIE.length + 1)) : "", variants.map((variant) => variant.token));
  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${COOKIE}=${encodeURIComponent(value)}; Path=/; Max-Age=2592000; SameSite=Lax${secure}`;
}

/** Tokens not yet reported in this browser session (reloads do not count twice). */
function unreported(variants: readonly ServedVariant[]): string[] {
  const fresh: string[] = [];
  for (const variant of variants) {
    const key = `mmp_exp_seen:${variant.experimentId}.${variant.variantId}`;
    try {
      if (window.sessionStorage.getItem(key)) continue;
      window.sessionStorage.setItem(key, "1");
    } catch {
      // Storage blocked: report anyway rather than lose the exposure.
    }
    fresh.push(variant.token);
  }
  return fresh;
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
    const tokens = unreported(variants);
    if (tokens.length) void record({ data: { tokens, consented } }).catch(() => undefined);
    const onConsent = (event: Event) => {
      const detail = (event as CustomEvent<{ analytics?: boolean } | null>).detail;
      if (detail?.analytics) rememberAssignments(variants);
    };
    window.addEventListener("mmp-consent-changed", onConsent);
    return () => window.removeEventListener("mmp-consent-changed", onConsent);
  }, [variants, record]);
  return null;
}
