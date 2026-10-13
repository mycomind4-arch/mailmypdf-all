-- Self-optimizing landing pages: approved copy variants per workflow, served
-- by weight, measured by profit per exposure, and reallocated daily by the
-- factory optimizer (Thompson sampling). Service-role only.
--
-- Exposures are counted by the visitor's browser after the page renders (so
-- crawlers do not count). Conversions are attributed only for visitors who
-- accepted analytics: they carry a first-party cookie naming the variants they
-- saw, which case creation copies into workflow_cases.experiment_assignments.
-- Rates therefore use consented exposures as the denominator.

create table if not exists public.site_experiments (
  id uuid primary key default gen_random_uuid(),
  workflow_key text not null check (workflow_key ~ '^[a-z0-9-]+/[a-z0-9-]+$'),
  slot text not null check (slot in ('landing.headline', 'landing.cta')),
  status text not null default 'draft' check (status in ('draft', 'running', 'paused', 'concluded')),
  -- [{ "id": "a", "text": "...", "approved": true, "source": "control" | "admin" | "ai" }]
  variants jsonb not null default '[]'::jsonb check (jsonb_typeof(variants) = 'array'),
  -- { "<variant id>": weight between 0 and 1 }
  allocation jsonb not null default '{}'::jsonb check (jsonb_typeof(allocation) = 'object'),
  winner text,
  min_exposures integer not null default 400 check (min_exposures between 50 and 1000000),
  last_optimized_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create unique index if not exists site_experiments_one_active_per_slot
  on public.site_experiments (workflow_key, slot)
  where status in ('draft', 'running', 'paused');

create table if not exists public.site_experiment_daily (
  experiment_id uuid not null references public.site_experiments(id) on delete cascade,
  variant_id text not null check (length(variant_id) between 1 and 32),
  day date not null default current_date,
  exposures integer not null default 0 check (exposures >= 0),
  consented_exposures integer not null default 0 check (consented_exposures >= 0),
  primary key (experiment_id, variant_id, day)
);

alter table public.workflow_cases
  add column if not exists experiment_assignments jsonb not null default '{}'::jsonb;

alter table public.site_experiments enable row level security;
alter table public.site_experiment_daily enable row level security;
revoke all on table public.site_experiments from anon, authenticated;
revoke all on table public.site_experiment_daily from anon, authenticated;
grant all on table public.site_experiments to service_role;
grant all on table public.site_experiment_daily to service_role;

create or replace function public.record_experiment_exposure(p_experiment uuid, p_variant text, p_consented boolean)
returns void
language sql
security definer
set search_path = public
as $$
  insert into site_experiment_daily (experiment_id, variant_id, day, exposures, consented_exposures)
  select p_experiment, p_variant, current_date, 1, case when p_consented then 1 else 0 end
  from site_experiments e
  where e.id = p_experiment and e.status = 'running'
    and exists (select 1 from jsonb_array_elements(e.variants) v where v ->> 'id' = p_variant and (v ->> 'approved')::boolean)
  on conflict (experiment_id, variant_id, day) do update
    set exposures = site_experiment_daily.exposures + 1,
        consented_exposures = site_experiment_daily.consented_exposures + excluded.consented_exposures;
$$;

-- Per-variant exposures, attributed case starts, paid orders and revenue.
create or replace function public.experiment_results(p_experiment uuid)
returns table (
  variant_id text,
  exposures bigint,
  consented_exposures bigint,
  starts bigint,
  paid bigint,
  revenue_cents bigint
)
language sql
stable
security definer
set search_path = public
as $$
  with variants as (
    select v ->> 'id' as variant_id
    from site_experiments e, jsonb_array_elements(e.variants) v
    where e.id = p_experiment
  ),
  seen as (
    select variant_id, sum(exposures) as exposures, sum(consented_exposures) as consented
    from site_experiment_daily where experiment_id = p_experiment group by variant_id
  ),
  attributed as (
    select c.id as case_id, c.experiment_assignments ->> p_experiment::text as variant_id
    from workflow_cases c
    where c.experiment_assignments ? p_experiment::text
  ),
  converted as (
    select a.variant_id,
      count(distinct a.case_id) as starts,
      count(distinct o.id) filter (where o.paid_at is not null) as paid,
      coalesce(sum(o.price_cents) filter (where o.paid_at is not null), 0) as revenue
    from attributed a
    left join orders o on o.vertical_metadata ->> 'workflow_case_id' = a.case_id::text
    group by a.variant_id
  )
  select variants.variant_id,
    coalesce(seen.exposures, 0), coalesce(seen.consented, 0),
    coalesce(converted.starts, 0), coalesce(converted.paid, 0), coalesce(converted.revenue, 0)
  from variants
  left join seen using (variant_id)
  left join converted using (variant_id);
$$;

revoke all on function public.record_experiment_exposure(uuid, text, boolean) from public, anon, authenticated;
revoke all on function public.experiment_results(uuid) from public, anon, authenticated;
grant execute on function public.record_experiment_exposure(uuid, text, boolean) to service_role;
grant execute on function public.experiment_results(uuid) to service_role;

-- Optimizer run log (private): what it changed and why.
create table if not exists public.factory_optimizer_runs (
  id uuid primary key default gen_random_uuid(),
  ran_at timestamptz not null default now(),
  summary jsonb not null default '{}'::jsonb
);
alter table public.factory_optimizer_runs enable row level security;
revoke all on table public.factory_optimizer_runs from anon, authenticated;
grant all on table public.factory_optimizer_runs to service_role;
