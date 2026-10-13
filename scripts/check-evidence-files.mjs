#!/usr/bin/env node
/**
 * Evidence-file checker.
 *
 * Validates every build-specs/evidence-files/** /*.evidence.json against the
 * shared JSON Schema, resolves `extends`, and enforces the cross-reference
 * contract that keeps Studio-built workflows from drifting:
 *   - every fact cites existing sources; every factIds reference resolves
 *   - template slots resolve to extraction fields or engines
 *   - request categories resolve to evidence kinds, documents, escalations
 *   - steps follow WORKFLOW_UI_STANDARD (separate draft/review, mail last)
 *   - marketing strings contain no outcome/representation claims
 *   - verification labels are not stronger than their sources
 *   - canonical ids agree with packages/workflows/src/canonical-workflows.json
 *
 * Usage: node scripts/check-evidence-files.mjs [--json] [--strict]
 *   --strict  treat warnings as errors
 */
import { readFileSync, readdirSync, statSync, existsSync } from "node:fs";
import { dirname, join, relative, resolve } from "node:path";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";

const require = createRequire(import.meta.url);
const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const BASE = process.env.EVIDENCE_FILES_DIR ? resolve(process.env.EVIDENCE_FILES_DIR) : join(ROOT, "build-specs/evidence-files");
const SCHEMA_PATH = join(BASE, "schema/evidence-file.schema.json");
const args = new Set(process.argv.slice(2));

const MERGE_ARRAYS = [
  "sources", "facts", "evidenceKinds", "engines", "templates", "escalation",
  "driftGuards", "officialForms", "requestTaxonomy", "requiredDocuments", "openQuestions",
];
const WORKFLOW_REQUIRED = [
  "noticeModel", "requestTaxonomy", "requiredDocuments", "steps", "gates", "pricing",
  "landing", "seo", "marketing", "aiPrompts", "acceptance", "selection",
];
const VERIFICATION_RANK = {
  "verified-primary": 4, "verified-mirror": 3, "verified-secondary": 2,
  "derived": 2, "cited-not-fetched": 1, "general-knowledge-unverified": 0, "unverified": 0,
};

function walk(dir) {
  const out = [];
  for (const name of readdirSync(dir)) {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) out.push(...walk(path));
    else if (name.endsWith(".evidence.json")) out.push(path);
  }
  return out;
}

function load(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}

function idOf(item) {
  return item.id ?? item.value;
}

function merge(base, overlay) {
  const merged = { ...base, ...overlay };
  for (const key of MERGE_ARRAYS) {
    merged[key] = [...(base[key] ?? []), ...(overlay[key] ?? [])];
  }
  if (base.validation || overlay.validation) {
    const v = {};
    for (const part of [base.validation ?? {}, overlay.validation ?? {}]) {
      for (const [key, value] of Object.entries(part)) {
        v[key] = Array.isArray(value) ? [...(v[key] ?? []), ...value] : value;
      }
    }
    merged.validation = v;
  }
  return merged;
}

function resolveExtends(file, doc, errors, chain) {
  let merged = { ...doc };
  for (const key of MERGE_ARRAYS) merged[key] = doc[key] ?? [];
  for (const parent of doc.extends ?? []) {
    const parentPath = resolve(dirname(file), `${parent}.evidence.json`);
    if (!existsSync(parentPath)) {
      errors.push(`extends: ${parent} not found at ${relative(ROOT, parentPath)}`);
      continue;
    }
    if (chain.has(parentPath)) {
      errors.push(`extends: cycle through ${relative(ROOT, parentPath)}`);
      continue;
    }
    const parentDoc = resolveExtends(parentPath, load(parentPath), errors, new Set([...chain, parentPath]));
    merged = merge(parentDoc, merged);
  }
  return merged;
}

/** Collect every value of `key` anywhere in a JSON tree, with its JSON path. */
function collect(node, key, path = "$", out = []) {
  if (Array.isArray(node)) node.forEach((child, i) => collect(child, key, `${path}[${i}]`, out));
  else if (node && typeof node === "object") {
    for (const [k, v] of Object.entries(node)) {
      if (k === key) out.push({ path: `${path}.${k}`, value: v });
      collect(v, key, `${path}.${k}`, out);
    }
  }
  return out;
}

function strings(node, path = "$", out = []) {
  if (typeof node === "string") out.push({ path, value: node });
  else if (Array.isArray(node)) node.forEach((child, i) => strings(child, `${path}[${i}]`, out));
  else if (node && typeof node === "object") {
    for (const [k, v] of Object.entries(node)) strings(v, `${path}.${k}`, out);
  }
  return out;
}

const Ajv = require("ajv");
const ajv = new Ajv({ allErrors: true, jsonPointers: true });
const validateSchema = ajv.compile(load(SCHEMA_PATH));

let canonicalIds = null;
const canonicalPath = join(ROOT, "packages/workflows/src/canonical-workflows.json");
if (existsSync(canonicalPath)) {
  const raw = load(canonicalPath);
  const list = Array.isArray(raw) ? raw : Array.isArray(raw.workflows) ? raw.workflows : Object.values(raw);
  canonicalIds = new Set(list.map((r) => r.id ?? r.workflowId).filter(Boolean));
}

const files = walk(BASE);
const results = [];
const today = new Date().toISOString().slice(0, 10);

for (const file of files) {
  const rel = relative(ROOT, file);
  const errors = [];
  const warnings = [];
  const doc = load(file);

  if (!validateSchema(doc)) {
    for (const e of validateSchema.errors) errors.push(`schema ${e.dataPath || "/"} ${e.message}`);
  }

  // Resolve extends recursively (workflow -> family core -> platform core).
  let merged = resolveExtends(file, doc, errors, new Set([file]));
  merged.identity = doc.identity;

  // Unique ids per merged collection.
  for (const key of MERGE_ARRAYS) {
    const seen = new Map();
    for (const item of merged[key] ?? []) {
      const id = idOf(item);
      if (!id) continue;
      if (seen.has(id)) errors.push(`duplicate ${key} id '${id}'`);
      seen.set(id, true);
    }
  }
  for (const key of ["steps"]) {
    const ids = (doc[key] ?? []).map((s) => s.id);
    const dup = ids.filter((id, i) => ids.indexOf(id) !== i);
    if (dup.length) errors.push(`duplicate step ids: ${[...new Set(dup)].join(", ")}`);
  }

  const sourceById = new Map(merged.sources.map((s) => [s.id, s]));
  const factIds = new Set(merged.facts.map((f) => f.id));
  const evidenceKinds = new Set(merged.evidenceKinds.map((k) => k.value));
  const engineIds = new Set(merged.engines.map((e) => e.id));
  const templateIds = new Set(merged.templates.map((t) => t.id));
  const escalationIds = new Set(merged.escalation.map((e) => e.id));
  const docIds = new Set(merged.requiredDocuments.map((d) => d.id));
  const formIds = new Set(merged.officialForms.map((f) => f.id));
  const extractionIds = new Set((doc.noticeModel?.extractionSchema?.fields ?? []).map((f) => f.id));

  // Facts -> sources, verification honesty, volatility.
  for (const fact of doc.facts ?? []) {
    const srcs = fact.sourceIds.map((id) => sourceById.get(id));
    fact.sourceIds.forEach((id, i) => { if (!srcs[i]) errors.push(`fact ${fact.id}: unknown source '${id}'`); });
    const best = Math.max(-1, ...srcs.filter(Boolean).map((s) => VERIFICATION_RANK[s.verification] ?? 0));
    if ((VERIFICATION_RANK[fact.verification] ?? 0) > best && fact.verification !== "derived") {
      warnings.push(`fact ${fact.id}: labelled '${fact.verification}' but strongest source is weaker`);
    }
    if (fact.volatile && !fact.recheck) warnings.push(`fact ${fact.id}: volatile without recheck cadence`);
  }

  // Every factIds reference anywhere resolves.
  for (const { path, value } of collect(doc, "factIds")) {
    for (const id of value ?? []) if (!factIds.has(id)) errors.push(`${path}: unknown fact '${id}'`);
  }
  for (const { path, value } of collect(doc, "sourceId")) {
    if (!sourceById.has(value)) errors.push(`${path}: unknown source '${value}'`);
  }

  // Request taxonomy references.
  for (const cat of doc.requestTaxonomy ?? []) {
    for (const k of cat.evidenceKinds) if (!evidenceKinds.has(k)) errors.push(`category ${cat.id}: unknown evidence kind '${k}'`);
    for (const d of cat.requiredDocumentIds ?? []) if (!docIds.has(d)) errors.push(`category ${cat.id}: unknown required document '${d}'`);
    for (const e of cat.escalationIds ?? []) if (!escalationIds.has(e)) errors.push(`category ${cat.id}: unknown escalation '${e}'`);
  }

  // Required documents -> templates / forms.
  for (const d of doc.requiredDocuments ?? []) {
    if (d.templateId && !templateIds.has(d.templateId)) errors.push(`document ${d.id}: unknown template '${d.templateId}'`);
    if (d.officialFormId && !formIds.has(d.officialFormId)) errors.push(`document ${d.id}: unknown official form '${d.officialFormId}'`);
  }

  // Template slots: workflow files check every inherited template against their own extraction schema.
  const templatesToCheck = doc.kind === "workflow" ? merged.templates : doc.templates ?? [];
  for (const t of templatesToCheck) {
    for (const slot of t.slots) {
      const [kind, ref] = slot.from.split(/:(.*)/s);
      if (kind === "extraction" && doc.kind === "workflow" && !extractionIds.has(ref)) {
        errors.push(`template ${t.id} slot '${slot.slot}': extraction field '${ref}' missing from ${doc.noticeModel?.extractionSchema?.id ?? "extraction schema"}`);
      }
      if (kind === "computed") {
        const engine = ref.split(".").slice(0, 2).join(".");
        if (!engineIds.has(engine)) errors.push(`template ${t.id} slot '${slot.slot}': unknown engine '${engine}'`);
      }
      if (!["extraction", "computed", "confirmed", "user", "constant"].includes(kind)) {
        errors.push(`template ${t.id} slot '${slot.slot}': invalid source kind '${kind}'`);
      }
    }
    // Placeholders outside {{#each}} blocks must be declared slots (loop items carry their own fields).
    const outsideLoops = t.body.replace(/{{#each[\s\S]*?{{\/each}}/g, "");
    for (const placeholder of outsideLoops.matchAll(/{{\s*([a-z_][a-z0-9_]*)\s*}}/g)) {
      const name = placeholder[1];
      const declared = t.slots.some((s) => s.slot === name);
      if (!declared && !t.rules?.some((r) => r.includes("computed outputs"))) {
        warnings.push(`template ${t.id}: placeholder '{{${name}}}' not declared as a slot`);
      }
    }
  }

  // Engine references from steps.
  const stepIds = new Set((doc.steps ?? []).map((s) => s.id));
  for (const step of doc.steps ?? []) {
    for (const e of step.engines ?? []) if (!engineIds.has(e)) errors.push(`step ${step.id}: unknown engine '${e}'`);
    for (const r of step.requires ?? []) if (!stepIds.has(r)) errors.push(`step ${step.id}: requires unknown step '${r}'`);
  }

  if (doc.kind === "workflow") {
    for (const key of WORKFLOW_REQUIRED) if (!doc[key]) errors.push(`workflow file missing section '${key}'`);
    const order = (doc.steps ?? []).map((s) => s.id);
    if (order.length) {
      if (order[order.length - 1] !== "mail") errors.push("WORKFLOW_UI_STANDARD: last step must be 'mail'");
      const di = order.indexOf("draft");
      const ri = order.indexOf("review");
      if (di < 0 || ri < 0) errors.push("WORKFLOW_UI_STANDARD: separate 'draft' and 'review' steps required");
      else if (di > ri) errors.push("WORKFLOW_UI_STANDARD: 'draft' must precede 'review'");
    }
    if (!doc.acceptance?.scenarios?.length) errors.push("no acceptance scenarios");

    // Canonical registry agreement.
    const cid = doc.identity.canonicalId;
    if (canonicalIds && cid) {
      const present = canonicalIds.has(cid);
      if (doc.identity.registryStatus === "existing-canonical" && !present) errors.push(`canonical id ${cid} not found in canonical-workflows.json`);
      if (doc.identity.registryStatus === "new-canonical-required" && present) warnings.push(`canonical id ${cid} already exists; set registryStatus to existing-canonical`);
    }
  }

  // Marketing lint on public-facing strings (DG-08).
  const patterns = (merged.validation?.marketingForbiddenPatterns ?? []).map((p) => new RegExp(p, "i"));
  for (const section of ["landing", "seo", "marketing"]) {
    if (!doc[section]) continue;
    for (const { path, value } of strings(doc[section], `$.${section}`)) {
      if (/complianceRules|forbidden/i.test(path)) continue;
      for (const re of patterns) {
        if (re.test(value)) errors.push(`DG-08 ${path}: matches /${re.source}/ -> "${value.slice(0, 90)}"`);
      }
    }
  }

  // Staleness.
  if (doc.identity.nextReviewDue && doc.identity.nextReviewDue < today) warnings.push(`review overdue since ${doc.identity.nextReviewDue}`);

  // Build-target existence for paths declared as existing.
  for (const [section, targets] of Object.entries(doc.buildTargets ?? {})) {
    for (const target of targets) {
      if (!/\((exists|extend)/.test(target)) continue;
      const path = target.split(" ")[0];
      if (!existsSync(join(ROOT, path))) warnings.push(`buildTargets.${section}: declared existing but missing: ${path}`);
    }
  }

  const verifyMarkers = strings(doc).filter((s) => s.value.includes("[VERIFY")).length;
  const launchBlocking = (doc.openQuestions ?? []).filter((q) => q.blocking === "launch").length;
  const weakSources = (doc.sources ?? []).filter((s) => VERIFICATION_RANK[s.verification] <= 1).length;
  results.push({ file: rel, kind: doc.kind, id: doc.identity.id, errors, warnings, verifyMarkers, launchBlocking, weakSources, facts: (doc.facts ?? []).length, sources: (doc.sources ?? []).length });
}

const strict = args.has("--strict");
const failed = results.filter((r) => r.errors.length || (strict && r.warnings.length));

if (args.has("--json")) {
  console.log(JSON.stringify({ results, ok: failed.length === 0 }, null, 2));
} else {
  for (const r of results) {
    const status = r.errors.length ? "FAIL" : r.warnings.length ? "WARN" : "OK  ";
    console.log(`${status} ${r.file}  [${r.kind}] facts=${r.facts} sources=${r.sources} verify=${r.verifyMarkers} launch-blocking-questions=${r.launchBlocking} weak-sources=${r.weakSources}`);
    for (const e of r.errors) console.log(`    error   ${e}`);
    for (const w of r.warnings) console.log(`    warning ${w}`);
  }
  console.log(`\n${results.length} evidence file(s), ${failed.length} failing${strict ? " (strict)" : ""}.`);
}
process.exit(failed.length ? 1 : 0);
