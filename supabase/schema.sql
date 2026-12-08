-- Illinois Spaces — database schema (PostgreSQL via Supabase)
-- Run this in the Supabase SQL editor (Dashboard → SQL → New query), then run `npm run seed`.
-- Safe to re-run: every statement is idempotent.

-- ---------------------------------------------------------------------------
-- Profiles: one row per auth user, holds the public username.
-- ---------------------------------------------------------------------------
create table if not exists public.profiles (
  id          uuid primary key references auth.users (id) on delete cascade,
  username    text not null unique check (username ~ '^[A-Za-z0-9_]{3,24}$'),
  created_at  timestamptz not null default now()
);

-- Create a profile automatically when someone signs up.
-- The client passes the username in signUp({ options: { data: { username } } }).
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, username)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'username', 'user_' || substr(new.id::text, 1, 8))
  );
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------------------------------------------------------------------------
-- Locations: the curated study spots (10–15 seeded; users do not create them).
-- Baseline attribute scores (1–5) are used until a spot has community reviews.
-- ---------------------------------------------------------------------------
create table if not exists public.locations (
  id             text primary key,                 -- slug, e.g. 'grainger-library'
  name           text not null,
  category       text not null check (category in ('library', 'academic', 'union', 'cafe', 'outdoor', 'recreation')),
  description    text not null default '',
  address        text not null default '',
  lat            double precision not null,
  lng            double precision not null,
  hours          text not null default '',
  image_url      text,
  noise          smallint not null check (noise between 1 and 5),    -- 1 silent … 5 loud
  outlets        smallint not null check (outlets between 1 and 5),  -- 1 none … 5 at every seat
  wifi           smallint not null check (wifi between 1 and 5),     -- 1 poor … 5 excellent
  seating        smallint not null check (seating between 1 and 5),  -- 1 hard to find a seat … 5 always open
  seating_types  text[] not null default '{}',     -- e.g. {tables, couches, desks, booths, outdoor}
  scenery_tags   text[] not null default '{}',     -- e.g. {natural-light, cozy, modern, historic, views}
  busy_times     smallint[] not null check (array_length(busy_times, 1) = 24), -- typical busyness 0–100 per hour
  created_at     timestamptz not null default now()
);

-- ---------------------------------------------------------------------------
-- Reviews: one per user per location; users can edit or delete their own.
-- ---------------------------------------------------------------------------
create table if not exists public.reviews (
  id           uuid primary key default gen_random_uuid(),
  location_id  text not null references public.locations (id) on delete cascade,
  user_id      uuid not null references public.profiles (id) on delete cascade,
  rating       smallint not null check (rating between 1 and 5),
  noise        smallint not null check (noise between 1 and 5),
  outlets      smallint not null check (outlets between 1 and 5),
  wifi         smallint not null check (wifi between 1 and 5),
  seating      smallint not null check (seating between 1 and 5),
  body         text not null default '' check (char_length(body) <= 2000),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  unique (location_id, user_id)
);

create index if not exists reviews_location_idx on public.reviews (location_id, created_at desc);
create index if not exists reviews_user_idx on public.reviews (user_id, created_at desc);

-- Aggregated community scores per location.
create or replace view public.location_stats
with (security_invoker = true) as
select
  location_id,
  count(*)::int          as review_count,
  avg(rating)::float8    as avg_rating,
  avg(noise)::float8     as avg_noise,
  avg(outlets)::float8   as avg_outlets,
  avg(wifi)::float8      as avg_wifi,
  avg(seating)::float8   as avg_seating
from public.reviews
group by location_id;

-- ---------------------------------------------------------------------------
-- Row-level security. The Express API uses the service-role key and enforces
-- ownership itself; these policies stop anyone from writing straight to the
-- database with the public anon key.
-- ---------------------------------------------------------------------------
alter table public.profiles  enable row level security;
alter table public.locations enable row level security;
alter table public.reviews   enable row level security;

drop policy if exists "profiles are readable" on public.profiles;
create policy "profiles are readable" on public.profiles for select using (true);

drop policy if exists "locations are readable" on public.locations;
create policy "locations are readable" on public.locations for select using (true);

drop policy if exists "reviews are readable" on public.reviews;
create policy "reviews are readable" on public.reviews for select using (true);

-- ---------------------------------------------------------------------------
-- Table privileges. Newer Supabase projects don't auto-grant the API roles
-- access to new tables, so grant them explicitly. RLS above still applies to
-- anon/authenticated (read-only); service_role (the Express API) can write.
-- ---------------------------------------------------------------------------
grant usage on schema public to anon, authenticated, service_role;
grant select on public.profiles, public.locations, public.reviews, public.location_stats to anon, authenticated;
grant all on public.profiles, public.locations, public.reviews, public.location_stats to service_role;
