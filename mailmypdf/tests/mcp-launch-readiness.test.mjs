import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

const root=path.resolve(import.meta.dirname,"..");
const readiness=fs.readFileSync(path.join(root,"scripts/mcp-launch-readiness.mjs"),"utf8");
const smoke=fs.readFileSync(path.join(root,"scripts/mcp-smoke.mjs"),"utf8");

test("launch required tools match the canonical tool catalog",()=>{
  const catalog=fs.readFileSync(path.join(root,"src/lib/mcp/tool-catalog.ts"),"utf8");
  const catalogBlock=catalog.slice(catalog.indexOf("export const MAILMYPDF_MCP_TOOLS"));
  const names=[...catalogBlock.matchAll(/^    name: "([^"]+)",/gm)].map(match=>match[1]);
  const requiredBlock=readiness.match(/const requiredTools=\[([\s\S]*?)\];/)?.[1];
  assert.ok(requiredBlock);
  const required=[...requiredBlock.matchAll(/"([^"]+)"/g)].map(match=>match[1]);
  assert.equal(names.length,45);
  assert.deepEqual(required.sort(),names.sort());
});

test("launch readiness invokes only read-only MCP tools",()=>{
  const calls=[...readiness.matchAll(/callTool\("([^"]+)"/g)].map(match=>match[1]);
  assert.deepEqual([...new Set(calls)].sort(),["find_workflow","get_payment_readiness","get_profile","list_recent_matters","list_recovery_cases"]);
  for(const forbidden of [
    "create_matter",
    "ingest_document",
    "save_matter_input",
    "analyze_matter",
    "generate_draft",
    "save_draft",
    "preview_packet",
    "approve_packet",
    "prepare_checkout",
  ]){
    assert.equal(calls.includes(forbidden),false,`readiness must not invoke ${forbidden}`);
  }
});

test("launch readiness verifies public submission surfaces",()=>{
  for(const route of ["/support","/privacy","/terms","/security"]){
    assert.ok(readiness.includes(route),`readiness should check ${route}`);
  }
  assert.match(readiness,/resources\/list/);
  assert.match(readiness,/resources\/read/);
  assert.match(readiness,/View exact PDF/);
  assert.match(readiness,/OPENAI_CHALLENGE_EXPECTED_TOKEN/);
});

test("smoke test follows the current stateless discovery response",()=>{
  assert.match(smoke,/supportedVersions/);
  assert.match(smoke,/io\.modelcontextprotocol\/serverInfo/);
  assert.doesNotMatch(smoke,/result\?\.protocolVersion/);
  assert.doesNotMatch(smoke,/result\?\.serverInfo/);
});

test("launch readiness verifies both recovery apps without changing a private case",()=>{
  assert.ok(readiness.includes("ui://mailmypdf/recovery-scan-v1.html"));
  assert.ok(readiness.includes("ui://mailmypdf/recovery-case-v1.html"));
  assert.ok(readiness.includes("Confirm and save outcome"));
  assert.ok(readiness.includes("recoveryResources"));
  assert.doesNotMatch(readiness,/callTool\("(?:save|update)_recovery_case"/);
});
