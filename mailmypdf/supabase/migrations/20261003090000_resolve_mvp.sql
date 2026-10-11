-- Resolve MVP: reusable action state layered onto the existing workflow_cases
-- matter/document model. No duplicate matter or file vault is introduced.

begin;

create table if not exists public.resolve_matter_state (
  matter_id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  resolution_workflow_id text not null check (length(resolution_workflow_id) between 1 and 128),
  state text not null default 'intake' check (state in ('intake', 'ready', 'action_pending', 'approved', 'in_flight', 'follow_up', 'resolved', 'closed')),
  facts jsonb not null default '{}'::jsonb check (jsonb_typeof(facts) = 'object'),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint resolve_matter_owner_fk foreign key (matter_id, owner_id)
    references public.workflow_cases(id, owner_id) on delete cascade
);

create table if not exists public.resolve_evidence (
  id uuid primary key default gen_random_uuid(),
  matter_id uuid not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (length(kind) between 1 and 64),
  title text not null check (length(title) between 1 and 240),
  data jsonb not null default '{}'::jsonb check (jsonb_typeof(data) = 'object'),
  secure_document_id uuid references public.secure_documents(id) on delete set null,
  verified boolean not null default false,
  created_at timestamptz not null default now(),
  constraint resolve_evidence_owner_fk foreign key (matter_id, owner_id)
    references public.workflow_cases(id, owner_id) on delete cascade
);

create table if not exists public.resolve_actions (
  id uuid primary key default gen_random_uuid(),
  matter_id uuid not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  capability_id text not null,
  provider_id text not null,
  status text not null default 'previewed' check (status in ('previewed', 'approved', 'prepared', 'executed', 'failed', 'cancelled')),
  request jsonb not null default '{}'::jsonb check (jsonb_typeof(request) = 'object'),
  preview jsonb not null default '{}'::jsonb check (jsonb_typeof(preview) = 'object'),
  provider_reference text,
  idempotency_key text not null check (length(idempotency_key) between 8 and 128),
  approved_at timestamptz,
  executed_at timestamptz,
  error jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (owner_id, idempotency_key),
  constraint resolve_actions_owner_fk foreign key (matter_id, owner_id)
    references public.workflow_cases(id, owner_id) on delete cascade
);

create table if not exists public.resolve_deadlines (
  id uuid primary key default gen_random_uuid(),
  matter_id uuid not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  action_id uuid references public.resolve_actions(id) on delete set null,
  kind text not null check (length(kind) between 1 and 64),
  due_at timestamptz not null,
  status text not null default 'open' check (status in ('open', 'completed', 'dismissed', 'overdue')),
  description text not null check (length(description) between 1 and 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint resolve_deadlines_owner_fk foreign key (matter_id, owner_id)
    references public.workflow_cases(id, owner_id) on delete cascade
);

create table if not exists public.resolve_outcomes (
  id uuid primary key default gen_random_uuid(),
  matter_id uuid not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  action_id uuid references public.resolve_actions(id) on delete set null,
  status text not null check (status in ('prepared', 'submitted', 'delivered', 'recovered', 'failed', 'closed')),
  summary text not null check (length(summary) between 1 and 1000),
  recovered_cents integer check (recovered_cents is null or recovered_cents >= 0),
  provider_reference text,
  metadata jsonb not null default '{}'::jsonb check (jsonb_typeof(metadata) = 'object'),
  created_at timestamptz not null default now(),
  constraint resolve_outcomes_owner_fk foreign key (matter_id, owner_id)
    references public.workflow_cases(id, owner_id) on delete cascade
);

create index if not exists resolve_evidence_matter_idx on public.resolve_evidence(matter_id, created_at desc);
create index if not exists resolve_actions_matter_idx on public.resolve_actions(matter_id, created_at desc);
create index if not exists resolve_deadlines_open_idx on public.resolve_deadlines(owner_id, due_at) where status = 'open';
create index if not exists resolve_outcomes_matter_idx on public.resolve_outcomes(matter_id, created_at desc);

alter table public.resolve_matter_state enable row level security;
alter table public.resolve_evidence enable row level security;
alter table public.resolve_actions enable row level security;
alter table public.resolve_deadlines enable row level security;
alter table public.resolve_outcomes enable row level security;

create policy "owners read resolve state" on public.resolve_matter_state for select to authenticated using (owner_id = auth.uid());
create policy "owners write resolve state" on public.resolve_matter_state for insert to authenticated with check (owner_id = auth.uid());
create policy "owners advance resolve state" on public.resolve_matter_state for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "owners read resolve evidence" on public.resolve_evidence for select to authenticated using (owner_id = auth.uid());
create policy "owners add resolve evidence" on public.resolve_evidence for insert to authenticated with check (
  owner_id = auth.uid()
  and (secure_document_id is null or exists (
    select 1 from public.secure_documents d
    where d.id = secure_document_id and d.owner_id = auth.uid()
  ))
);
create policy "owners read resolve actions" on public.resolve_actions for select to authenticated using (owner_id = auth.uid());
create policy "owners write resolve actions" on public.resolve_actions for insert to authenticated with check (owner_id = auth.uid());
create policy "owners update resolve actions" on public.resolve_actions for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "owners read resolve deadlines" on public.resolve_deadlines for select to authenticated using (owner_id = auth.uid());
create policy "owners write resolve deadlines" on public.resolve_deadlines for insert to authenticated with check (owner_id = auth.uid());
create policy "owners update resolve deadlines" on public.resolve_deadlines for update to authenticated using (owner_id = auth.uid()) with check (owner_id = auth.uid());
create policy "owners read resolve outcomes" on public.resolve_outcomes for select to authenticated using (owner_id = auth.uid());
create policy "owners write resolve outcomes" on public.resolve_outcomes for insert to authenticated with check (owner_id = auth.uid());

revoke all on public.resolve_matter_state, public.resolve_evidence, public.resolve_actions, public.resolve_deadlines, public.resolve_outcomes from anon;
grant select, insert, update on public.resolve_matter_state to authenticated;
grant select, insert on public.resolve_evidence to authenticated;
grant select, insert, update on public.resolve_actions to authenticated;
grant select, insert, update on public.resolve_deadlines to authenticated;
grant select, insert on public.resolve_outcomes to authenticated;

create or replace function public.touch_resolve_updated_at() returns trigger language plpgsql as $$
begin new.updated_at = now(); return new; end;
$$;
create trigger resolve_matter_state_touch before update on public.resolve_matter_state for each row execute function public.touch_resolve_updated_at();
create trigger resolve_actions_touch before update on public.resolve_actions for each row execute function public.touch_resolve_updated_at();
create trigger resolve_deadlines_touch before update on public.resolve_deadlines for each row execute function public.touch_resolve_updated_at();

commit;
