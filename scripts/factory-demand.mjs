#!/usr/bin/env node
/**
 * Fetches US Google search volumes for queue items that have no sourced demand
 * yet, so the evidence factory ranks research by real demand instead of a
 * uniform prior. Writes build-specs/evidence-files/demand/keyword-volumes.json,
 * which scripts/evidence-build.mjs `rank` and the research prompt read.
 *
 * Source: DataForSEO Google Ads search volume (live), location 2840 (US),
 * language en, up to 1000 keywords per request (about $0.075 each). Keywords
 * are derived mechanically from each workflow title; research agents refine
 * them in the evidence file. A keyword without data is recorded as null,
 * never as zero.
 *
 * Usage:
 *   node scripts/factory-demand.mjs --dry-run            list keywords and cost
 *   DATAFORSEO_LOGIN=… DATAFORSEO_PASSWORD=… node scripts/factory-demand.mjs
 *   node scripts/factory-demand.mjs --response <file>    use a saved API response (tests)
 * Options: --max-age-days 90 (refetch older entries), --limit 1000 (keywords)
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = process.env.EVIDENCE_BUILD_ROOT
  ? resolve(process.env.EVIDENCE_BUILD_ROOT)
  : resolve(dirname(fileURLToPath(import.meta.url)), "..");
const CONFIG = JSON.parse(readFileSync(process.env.EVIDENCE_BUILD_CONFIG ?? join(ROOT, "build-specs/evidence-files/build-queue.config.json"), "utf8"));
const ENDPOINT = "https://api.dataforseo.com/v3/keywords_data/google_ads/search_volume/live";
const SOURCE = "DataForSEO Google Ads search volume (US, en)";
const BATCH = 1000;

function args() {
  const out = { dryRun: false, response: null, maxAgeDays: 90, limit: 3000 };
  const argv = process.argv.slice(2);
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--dry-run") out.dryRun = true;
    else if (argv[i] === "--response") out.response = argv[++i];
    else if (argv[i] === "--max-age-days") out.maxAgeDays = Number(argv[++i]);
    else if (argv[i] === "--limit") out.limit = Number(argv[++i]);
  }
  return out;
}

const GENERIC_SUFFIX = /\s+(notice response|response|request|reply|letter)$/;
const ACTION_VERBS = new Set(["appeal", "dispute", "request", "respond", "file", "cancel", "contest", "demand", "report", "claim", "challenge", "remove", "terminate", "revoke", "withdraw", "object", "reinstate", "replace", "renew"]);

/**
 * Up to four intent variants per workflow title, within Google Ads keyword
 * limits: the title, its head term without a generic suffix ("cp14 response"
 * -> "cp14"), "<head> letter", and "how to <title>" for action titles.
 */
export function keywordsFor(title) {
  const base = title.toLowerCase().replace(/\([^)]*\)/g, " ").replace(/[^a-z0-9 -]+/g, " ").replace(/\s+/g, " ").trim();
  if (!base) return [];
  const head = base.replace(GENERIC_SUFFIX, "").trim() || base;
  const variants = [base, head, `${head} letter`];
  if (ACTION_VERBS.has(base.split(" ")[0])) variants.push(`how to ${base}`);
  return [...new Set(variants)].filter((keyword) => keyword.length <= 80 && keyword.split(" ").length <= 10);
}

function loadJson(path, fallback) {
  return existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : fallback;
}

async function fetchVolumes(keywords, options) {
  if (options.response) return JSON.parse(readFileSync(resolve(options.response), "utf8"));
  const login = process.env.DATAFORSEO_LOGIN;
  const password = process.env.DATAFORSEO_PASSWORD;
  if (!login || !password) throw new Error("Set DATAFORSEO_LOGIN and DATAFORSEO_PASSWORD, or pass --dry-run.");
  const auth = Buffer.from(`${login}:${password}`).toString("base64");
  const tasks = [];
  for (let i = 0; i < keywords.length; i += BATCH) {
    const response = await fetch(ENDPOINT, {
      method: "POST",
      headers: { Authorization: `Basic ${auth}`, "Content-Type": "application/json" },
      body: JSON.stringify([{ keywords: keywords.slice(i, i + BATCH), location_code: 2840, language_code: "en" }]),
    });
    if (!response.ok) throw new Error(`DataForSEO returned ${response.status}`);
    const body = await response.json();
    tasks.push(...(body.tasks ?? []));
  }
  return { tasks };
}

async function main() {
  const options = args();
  const queue = loadJson(join(ROOT, CONFIG.queueFile), { items: [] });
  const outPath = join(ROOT, CONFIG.demandFile);
  const cache = loadJson(outPath, { version: 1, source: SOURCE, retrievedAt: null, workflows: {} });
  const today = new Date().toISOString().slice(0, 10);
  const stale = (entry) => !entry?.retrievedAt || (Date.parse(today) - Date.parse(entry.retrievedAt)) / 86_400_000 > options.maxAgeDays;

  const wanted = new Map();
  for (const item of queue.items) {
    if (item.kind !== "research" || item.status === "skipped" || !stale(cache.workflows[item.id])) continue;
    for (const keyword of keywordsFor(item.title ?? item.workflowId)) {
      if (wanted.size >= options.limit && !wanted.has(keyword)) break;
      wanted.set(keyword, [...(wanted.get(keyword) ?? []), item.id]);
    }
  }
  const keywords = [...wanted.keys()];
  const requests = Math.ceil(keywords.length / BATCH);
  console.log(`${keywords.length} keyword(s) for ${new Set([...wanted.values()].flat()).size} workflow(s); ${requests} request(s), about $${(requests * 0.075).toFixed(2)}.`);
  if (options.dryRun || !keywords.length) return;

  const body = await fetchVolumes(keywords, options);
  const volumes = new Map();
  for (const task of body.tasks ?? []) {
    if (task.status_code && task.status_code !== 20000) throw new Error(`DataForSEO task failed: ${task.status_code} ${task.status_message ?? ""}`);
    for (const row of task.result ?? []) {
      volumes.set(String(row.keyword).toLowerCase(), {
        usMonthlyVolume: Number.isFinite(row.search_volume) ? row.search_volume : null,
        cpcUsd: Number.isFinite(row.cpc) ? row.cpc : null,
      });
    }
  }

  const byItem = new Map();
  for (const [keyword, ids] of wanted) {
    const data = volumes.get(keyword) ?? { usMonthlyVolume: null, cpcUsd: null };
    for (const id of ids) byItem.set(id, [...(byItem.get(id) ?? []), { keyword, ...data }]);
  }
  for (const [id, entries] of byItem) {
    const numbers = entries.map((entry) => entry.usMonthlyVolume).filter(Number.isFinite);
    cache.workflows[id] = { retrievedAt: today, keywords: entries, total: numbers.length ? numbers.reduce((a, b) => a + b, 0) : null };
  }
  cache.source = SOURCE;
  cache.retrievedAt = today;
  mkdirSync(dirname(outPath), { recursive: true });
  writeFileSync(outPath, JSON.stringify(cache, null, 2) + "\n");
  console.log(`Wrote demand for ${byItem.size} workflow(s) to ${CONFIG.demandFile}.`);
}

main().catch((error) => { console.error(`factory-demand: ${error.message}`); process.exit(1); });
