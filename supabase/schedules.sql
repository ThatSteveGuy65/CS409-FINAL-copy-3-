-- Additive migration for Illinois Spaces. Run once in the Supabase SQL editor.
-- No changes to locations, reviews, profiles, auth, or their policies.
begin;
create table if not exists public.schedule_snapshots (
  id text primary key check (id = 'campus'),
  payload jsonb not null check (
    jsonb_typeof(payload) = 'object' and payload->>'version' = '1'
    and jsonb_typeof(payload->'locations') = 'object'
  ),
  updated_at timestamptz not null default now()
);
alter table public.schedule_snapshots enable row level security;
revoke all on public.schedule_snapshots from anon, authenticated;
grant select, insert, update on public.schedule_snapshots to service_role;
comment on table public.schedule_snapshots is
  'Public university hours and class schedules; server-only access, atomic snapshot updates.';
commit;
