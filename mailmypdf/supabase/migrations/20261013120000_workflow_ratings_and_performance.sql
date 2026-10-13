-- Customer ratings of mailed workflow orders, and the per-workflow
-- performance aggregate the factory optimizer and Studio read.
--
-- Ratings are written and read only through server functions with the
-- service role. A customer proves ownership of an order with its lookup token,
-- exactly like the order page. Comments may contain personal details: they
-- are never published unless the customer consented and an administrator
-- approved them as a testimonial.

create table if not exists public.workflow_ratings (
  id uuid primary key default gen_random_uuid(),
  order_id uuid not null references public.orders(id) on delete cascade,
  workflow_id text check (workflow_id is null or length(workflow_id) between 1 and 160),
  vertical_id text check (vertical_id is null or length(vertical_id) between 1 and 128),
  rating smallint not null check (rating between 1 and 5),
  solved text check (solved in ('yes', 'partly', 'not_yet', 'no')),
  comment text check (comment is null or length(comment) <= 2000),
  testimonial_consent boolean not null default false,
  testimonial_status text not null default 'none'
    check (testimonial_status in ('none', 'pending', 'approved', 'rejected')),
  outcome text check (outcome in ('resolved', 'partly_resolved', 'denied', 'waiting', 'other')),
  outcome_reported_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint workflow_ratings_one_per_order unique (order_id),
  constraint workflow_ratings_testimonial_needs_consent
    check (testimonial_status in ('none', 'rejected') or testimonial_consent)
);

create index if not exists workflow_ratings_workflow_idx
  on public.workflow_ratings (vertical_id, workflow_id, created_at desc);

alter table public.workflow_ratings enable row level security;
revoke all on table public.workflow_ratings from anon, authenticated;
grant all on table public.workflow_ratings to service_role;
-- No policies: only server functions (service role) read or write ratings.

comment on table public.workflow_ratings is
  'One rating per mailed order. Comments are private unless testimonial_consent is true and testimonial_status is approved.';

-- Per-workflow funnel, revenue and satisfaction since p_since. Keys are
-- "<vertical>/<workflow>" to match the canonical registry and the factory
-- queue. Landing views come from consented analytics only, so they are a
-- lower bound; cases, orders and ratings are complete.
create or replace function public.workflow_performance(p_since timestamptz)
returns table (
  workflow_key text,
  landing_views bigint,
  landing_visitors bigint,
  cases_started bigint,
  cases_drafted bigint,
  cases_approved bigint,
  cases_submitted bigint,
  cases_abandoned bigint,
  orders_paid bigint,
  orders_mailed bigint,
  orders_failed bigint,
  revenue_cents bigint,
  premium_mail_orders bigint,
  ratings bigint,
  rating_avg numeric,
  solved_yes bigint,
  solved_no bigint
)
language sql
stable
security definer
set search_path = public
as $$
  with views as (
    select
      split_part(page, '/', 2) || '/' || split_part(page, '/', 3) as key,
      count(*) as views,
      count(distinct visitor_id) as visitors
    from analytics_events
    where event_name = 'page_view'
      and occurred_at >= p_since
      and page ~ '^/[a-z0-9-]+/[a-z0-9-]+/?$'
    group by 1
  ),
  cases as (
    select
      case when workflow_id like '%/%' then workflow_id else vertical_id || '/' || workflow_id end as key,
      count(*) as started,
      count(*) filter (where status in ('drafted', 'approved', 'submitted')) as drafted,
      count(*) filter (where status in ('approved', 'submitted')) as approved,
      count(*) filter (where status = 'submitted') as submitted,
      count(*) filter (where status = 'abandoned') as abandoned
    from workflow_cases
    where created_at >= p_since
    group by 1
  ),
  paid_orders as (
    select
      case
        when (vertical_metadata ->> 'workflow_id') like '%/%' then vertical_metadata ->> 'workflow_id'
        else coalesce(vertical_metadata ->> 'vertical_id', vertical_slug) || '/' || (vertical_metadata ->> 'workflow_id')
      end as key,
      count(*) filter (where paid_at is not null) as paid,
      count(*) filter (where status in ('mailed', 'in_transit', 'delivered')) as mailed,
      count(*) filter (where status = 'failed') as failed,
      coalesce(sum(price_cents) filter (where paid_at is not null), 0) as revenue,
      count(*) filter (where paid_at is not null and mail_class <> 'standard') as premium
    from orders
    where created_at >= p_since
      and vertical_metadata ? 'workflow_id'
    group by 1
  ),
  rates as (
    select
      case when workflow_id like '%/%' then workflow_id else vertical_id || '/' || workflow_id end as key,
      count(*) as n,
      round(avg(rating)::numeric, 2) as avg_rating,
      count(*) filter (where solved = 'yes') as yes,
      count(*) filter (where solved = 'no') as no
    from workflow_ratings
    where created_at >= p_since
      and workflow_id is not null
    group by 1
  ),
  keys as (
    select key from cases
    union select key from paid_orders
    union select key from rates
    union select views.key from views join (select key from cases union select key from paid_orders) known using (key)
  )
  select
    keys.key,
    coalesce(views.views, 0),
    coalesce(views.visitors, 0),
    coalesce(cases.started, 0),
    coalesce(cases.drafted, 0),
    coalesce(cases.approved, 0),
    coalesce(cases.submitted, 0),
    coalesce(cases.abandoned, 0),
    coalesce(paid_orders.paid, 0),
    coalesce(paid_orders.mailed, 0),
    coalesce(paid_orders.failed, 0),
    coalesce(paid_orders.revenue, 0),
    coalesce(paid_orders.premium, 0),
    coalesce(rates.n, 0),
    rates.avg_rating,
    coalesce(rates.yes, 0),
    coalesce(rates.no, 0)
  from keys
  left join views using (key)
  left join cases using (key)
  left join paid_orders using (key)
  left join rates using (key)
  where keys.key is not null and keys.key <> '/';
$$;

revoke all on function public.workflow_performance(timestamptz) from public, anon, authenticated;
grant execute on function public.workflow_performance(timestamptz) to service_role;
