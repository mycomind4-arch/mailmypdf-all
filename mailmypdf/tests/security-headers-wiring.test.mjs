import test from "node:test";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const source = (path) => readFile(join(root, path), "utf8");

test("Worker boundary applies the shared security headers to success and error responses", async () => {
  const server = await source("src/server.ts");
  assert.match(server, /import \{ applySecurityHeaders \} from "\.\/lib\/security-headers"/);
  assert.match(server, /response = await normalizeCatastrophicSsrResponse\(response\)/);
  assert.match(server, /return applySecurityHeaders\(response\)/);
  assert.match(server, /return applySecurityHeaders\(new Response\(renderErrorPage\(\)/);
});

test("unknown runtime environment defaults to production security posture", async () => {
  const headers = await source("src/lib/security-headers.ts");
  assert.match(headers, /NODE_ENV === "development"/);
  assert.match(headers, /NODE_ENV === "test"/);
  assert.doesNotMatch(headers, /NODE_ENV !== "production"/);
});

test("CSP permits the external resources that the root shell can intentionally load", async () => {
  const headers = await source("src/lib/security-headers.ts");
  assert.match(headers, /https:\/\/fonts\.googleapis\.com/);
  assert.match(headers, /https:\/\/fonts\.gstatic\.com/);
  assert.match(headers, /https:\/\/plausible\.io/);
  assert.match(headers, /https:\/\/js\.stripe\.com/);
});

test("the root shell does not inject an optional analytics consent flow", async () => {
  const rootRoute = await source("src/routes/__root.tsx");
  assert.doesNotMatch(rootRoute, /AnalyticsConsent|PlausibleAnalytics|getConsent|startPageTracking|mmp-consent-changed/);
});
