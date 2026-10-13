// Runs supabase/migrations/20261013130000_site_experiments.sql against real
// PostgreSQL (PGlite): one active test per slot, exposures only for running
// tests and approved variants, attribution through cases to paid orders, and
// no browser access.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { readFile } from "node:fs/promises";
const { PGlite } = await import(process.env.MAILMYPDF_PGLITE_MODULE ?? "@electric-sql/pglite");

let db;
let experiment;
const variants = [
  { id: "control", text: "A", approved: true, source: "control" },
  { id: "b", text: "B", approved: true, source: "admin" },
  { id: "c", text: "C", approved: false, source: "ai" },
];

before(async () => {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create table public.orders(id uuid primary key default gen_random_uuid(), price_cents integer not null, paid_at timestamptz, vertical_metadata jsonb default '{}'::jsonb);
    create table public.workflow_cases(id uuid primary key default gen_random_uuid(), owner_id uuid not null, workflow_id text not null, vertical_id text not null, status text not null default 'intake');`);
  await db.exec(await readFile(new URL("../../supabase/migrations/20261013130000_site_experiments.sql", import.meta.url), "utf8"));
  const { rows } = await db.query("insert into public.site_experiments(workflow_key, slot, status, variants) values('notice-respond/cp2000-response','landing.headline','running',$1) returning id", [JSON.stringify(variants)]);
  experiment = rows[0].id;
});

after(async () => db?.close());

test("one active experiment per workflow slot", async () => {
  await assert.rejects(
    db.query("insert into public.site_experiments(workflow_key, slot, status) values('notice-respond/cp2000-response','landing.headline','draft')"),
    /site_experiments_one_active_per_slot/,
  );
  await db.query("insert into public.site_experiments(workflow_key, slot, status) values('notice-respond/cp2000-response','landing.cta','draft')");
  await assert.rejects(db.query("insert into public.site_experiments(workflow_key, slot) values('Not A Key','landing.cta')"), /check/);
});

test("exposures count only for running experiments and approved variants", async () => {
  await db.exec("set role service_role");
  try {
    for (const [variant, consented] of [["control", true], ["control", false], ["b", true], ["b", true], ["c", true], ["missing", true]]) {
      await db.query("select public.record_experiment_exposure($1,$2,$3)", [experiment, variant, consented]);
    }
    const { rows } = await db.query("select variant_id, exposures, consented_exposures from public.site_experiment_daily where experiment_id=$1 order by variant_id", [experiment]);
    assert.deepEqual(rows.map((row) => [row.variant_id, row.exposures, row.consented_exposures]), [["b", 2, 2], ["control", 2, 1]]);
  } finally {
    await db.exec("reset role");
  }
  await db.query("update public.site_experiments set status='paused' where id=$1", [experiment]);
  await db.exec("set role service_role");
  await db.query("select public.record_experiment_exposure($1,'b',true)", [experiment]);
  await db.exec("reset role");
  const { rows } = await db.query("select sum(exposures)::int as total from public.site_experiment_daily where experiment_id=$1", [experiment]);
  assert.equal(rows[0].total, 4, "paused experiments do not count");
  await db.query("update public.site_experiments set status='running' where id=$1", [experiment]);
});

test("results attribute cases and paid orders to the variant the visitor saw", async () => {
  const owner = "10000000-0000-4000-8000-000000000001";
  const insertCase = async (variant) => (await db.query(
    "insert into public.workflow_cases(owner_id, workflow_id, vertical_id, experiment_assignments) values($1,'cp2000-response','notice-respond',$2) returning id",
    [owner, JSON.stringify(variant ? { [experiment]: variant } : {})],
  )).rows[0].id;
  const b1 = await insertCase("b");
  const b2 = await insertCase("b");
  await insertCase("control");
  await insertCase(null);
  await db.query("insert into public.orders(price_cents, paid_at, vertical_metadata) values(8493, now(), $1)", [JSON.stringify({ workflow_case_id: b1 })]);
  await db.query("insert into public.orders(price_cents, paid_at, vertical_metadata) values(8493, null, $1)", [JSON.stringify({ workflow_case_id: b2 })]);
  await db.exec("set role service_role");
  try {
    const { rows } = await db.query("select * from public.experiment_results($1) order by variant_id", [experiment]);
    const byId = Object.fromEntries(rows.map((row) => [row.variant_id, row]));
    assert.equal(Number(byId.b.starts), 2);
    assert.equal(Number(byId.b.paid), 1, "unpaid orders do not count");
    assert.equal(Number(byId.b.revenue_cents), 8493);
    assert.equal(Number(byId.control.starts), 1);
    assert.equal(Number(byId.control.paid), 0);
    assert.equal(Number(byId.c.exposures), 0);
  } finally {
    await db.exec("reset role");
  }
});

test("browsers cannot read experiments or call the functions", async () => {
  await db.exec("set role anon");
  try {
    await assert.rejects(db.query("select * from public.site_experiments"), /permission denied/);
    await assert.rejects(db.query("select public.record_experiment_exposure($1,'b',true)", [experiment]), /permission denied/);
    await assert.rejects(db.query("select * from public.factory_optimizer_runs"), /permission denied/);
  } finally {
    await db.exec("reset role");
  }
});
