// Runs supabase/migrations/20261013120000_workflow_ratings_and_performance.sql
// against real PostgreSQL (PGlite) with minimal stand-ins for the tables it
// reads, then checks the ratings constraints, the access boundary and the
// per-workflow performance aggregate.
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { readFile } from "node:fs/promises";
const { PGlite } = await import(process.env.MAILMYPDF_PGLITE_MODULE ?? "@electric-sql/pglite");

const owner = "10000000-0000-4000-8000-000000000001";
const since = "2026-10-01T00:00:00Z";
let db;

const order = (id, fields = {}) => ({
  id,
  price_cents: 8493,
  status: "mailed",
  paid_at: "2026-10-05T00:00:00Z",
  mail_class: "certified",
  vertical_slug: "notice-respond",
  vertical_metadata: { workflow_id: "cp2000-response", vertical_id: "notice-respond" },
  created_at: "2026-10-05T00:00:00Z",
  ...fields,
});

async function insertOrder(row) {
  await db.query(
    "insert into public.orders(id,price_cents,status,paid_at,mail_class,vertical_slug,vertical_metadata,created_at) values($1,$2,$3,$4,$5,$6,$7,$8)",
    [row.id, row.price_cents, row.status, row.paid_at, row.mail_class, row.vertical_slug, row.vertical_metadata, row.created_at],
  );
}

before(async () => {
  db = new PGlite();
  await db.exec(`create role anon; create role authenticated; create role service_role bypassrls;
    create table public.orders(
      id uuid primary key, price_cents integer not null, status text not null, paid_at timestamptz,
      mail_class text not null default 'standard', vertical_slug text, vertical_metadata jsonb default '{}'::jsonb,
      created_at timestamptz not null default now());
    create table public.workflow_cases(
      id uuid primary key default gen_random_uuid(), owner_id uuid not null, workflow_id text not null,
      vertical_id text not null, status text not null, created_at timestamptz not null default now());
    create table public.analytics_events(
      id uuid primary key default gen_random_uuid(), event_name text not null, occurred_at timestamptz not null,
      visitor_id text, page text);`);
  await db.exec(await readFile(new URL("../../supabase/migrations/20261013120000_workflow_ratings_and_performance.sql", import.meta.url), "utf8"));

  await insertOrder(order("20000000-0000-4000-8000-000000000001"));
  await insertOrder(order("20000000-0000-4000-8000-000000000002", { status: "delivered", mail_class: "standard", price_cents: 7498 }));
  await insertOrder(order("20000000-0000-4000-8000-000000000003", { status: "draft", paid_at: null }));
  await insertOrder(order("20000000-0000-4000-8000-000000000004", { created_at: "2026-09-01T00:00:00Z" }));
  await insertOrder(order("20000000-0000-4000-8000-000000000005", { vertical_metadata: {}, vertical_slug: null }));
  for (const status of ["intake", "drafted", "approved", "submitted", "submitted", "abandoned"]) {
    await db.query("insert into public.workflow_cases(owner_id,workflow_id,vertical_id,status,created_at) values($1,'cp2000-response','notice-respond',$2,'2026-10-04')", [owner, status]);
  }
  for (const [visitor, page] of [["v1", "/notice-respond/cp2000-response"], ["v1", "/notice-respond/cp2000-response"], ["v2", "/notice-respond/cp2000-response/"], ["v3", "/pricing/plans"], ["v4", "/notice-respond/cp2000-response?x"]]) {
    await db.query("insert into public.analytics_events(event_name,occurred_at,visitor_id,page) values('page_view','2026-10-03',$1,$2)", [visitor, page]);
  }
});

after(async () => db?.close());

test("ratings: one per order, 1-5 stars, testimonial only with consent", async () => {
  await db.query("insert into public.workflow_ratings(order_id,workflow_id,vertical_id,rating,solved,created_at) values($1,'cp2000-response','notice-respond',5,'yes','2026-10-06')", ["20000000-0000-4000-8000-000000000001"]);
  await db.query("insert into public.workflow_ratings(order_id,workflow_id,vertical_id,rating,solved,created_at) values($1,'cp2000-response','notice-respond',2,'no','2026-10-07')", ["20000000-0000-4000-8000-000000000002"]);
  await assert.rejects(db.query("insert into public.workflow_ratings(order_id,rating) values($1,4)", ["20000000-0000-4000-8000-000000000001"]), /workflow_ratings_one_per_order/);
  await assert.rejects(db.query("insert into public.workflow_ratings(order_id,rating) values($1,6)", ["20000000-0000-4000-8000-000000000003"]), /check/);
  await assert.rejects(
    db.query("insert into public.workflow_ratings(order_id,rating,testimonial_status) values($1,5,'approved')", ["20000000-0000-4000-8000-000000000003"]),
    /workflow_ratings_testimonial_needs_consent/,
  );
});

test("browser roles cannot read ratings or run the aggregate", async () => {
  await db.exec("set role authenticated");
  try {
    await assert.rejects(db.query("select * from public.workflow_ratings"), /permission denied/);
    await assert.rejects(db.query("select * from public.workflow_performance($1)", [since]), /permission denied/);
  } finally {
    await db.exec("reset role");
  }
  await db.exec("set role anon");
  try {
    await assert.rejects(db.query("select * from public.workflow_ratings"), /permission denied/);
  } finally {
    await db.exec("reset role");
  }
});

test("the aggregate joins views, funnel, revenue and ratings per workflow", async () => {
  await db.exec("set role service_role");
  try {
    const { rows } = await db.query("select * from public.workflow_performance($1)", [since]);
    const cp2000 = rows.find((row) => row.workflow_key === "notice-respond/cp2000-response");
    assert.ok(cp2000, JSON.stringify(rows));
    assert.equal(Number(cp2000.landing_views), 3, "trailing slash counted, query string and other pages excluded");
    assert.equal(Number(cp2000.landing_visitors), 2);
    assert.equal(Number(cp2000.cases_started), 6);
    assert.equal(Number(cp2000.cases_drafted), 4);
    assert.equal(Number(cp2000.cases_approved), 3);
    assert.equal(Number(cp2000.cases_submitted), 2);
    assert.equal(Number(cp2000.cases_abandoned), 1);
    assert.equal(Number(cp2000.orders_paid), 2, "draft and pre-window orders excluded");
    assert.equal(Number(cp2000.orders_mailed), 2);
    assert.equal(Number(cp2000.revenue_cents), 8493 + 7498);
    assert.equal(Number(cp2000.premium_mail_orders), 1);
    assert.equal(Number(cp2000.ratings), 2);
    assert.equal(Number(cp2000.rating_avg), 3.5);
    assert.equal(Number(cp2000.solved_yes), 1);
    assert.equal(Number(cp2000.solved_no), 1);
    assert.equal(rows.some((row) => row.workflow_key === "pricing/plans"), false, "pages without workflow activity are not workflows");
  } finally {
    await db.exec("reset role");
  }
});
