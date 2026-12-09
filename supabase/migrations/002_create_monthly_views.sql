-- Monthly analytics counters for Excel Map Studio (views, hero apply clicks, studio uploads).
-- Safe to run multiple times in your Supabase SQL Editor alongside 001_create_suggestions.sql.

create table if not exists public.monthly_views (
  month text primary key,
  views bigint not null default 0,
  apply_clicks bigint not null default 0,
  studio_uploads bigint not null default 0,
  updated_at timestamptz not null default now()
);

-- Ensure columns exist if the table was created by an earlier version of this migration
alter table public.monthly_views
  add column if not exists apply_clicks bigint not null default 0,
  add column if not exists studio_uploads bigint not null default 0;

alter table public.monthly_views enable row level security;

-- Atomic monthly views increment RPC used by /api/views
create or replace function public.increment_monthly_views(target_month text)
returns bigint
language plpgsql
security definer
as $$
declare
  new_count bigint;
begin
  insert into public.monthly_views (month, views, updated_at)
  values (target_month, 1, now())
  on conflict (month)
  do update set
    views = public.monthly_views.views + 1,
    updated_at = now()
  returning views into new_count;

  return new_count;
end;
$$;

-- Atomic "Apply excel-mapping" click increment RPC (supports debounced batch deltas)
create or replace function public.increment_apply_clicks(target_month text, delta integer default 1)
returns bigint
language plpgsql
security definer
as $$
declare
  safe_delta integer := greatest(1, least(coalesce(delta, 1), 50));
  new_count bigint;
begin
  insert into public.monthly_views (month, apply_clicks, updated_at)
  values (target_month, safe_delta, now())
  on conflict (month)
  do update set
    apply_clicks = public.monthly_views.apply_clicks + safe_delta,
    updated_at = now()
  returning apply_clicks into new_count;

  return new_count;
end;
$$;

-- Atomic Studio spreadsheet upload increment RPC (count only — never stores file names or contents)
create or replace function public.increment_studio_uploads(target_month text, delta integer default 1)
returns bigint
language plpgsql
security definer
as $$
declare
  safe_delta integer := greatest(1, least(coalesce(delta, 1), 50));
  new_count bigint;
begin
  insert into public.monthly_views (month, studio_uploads, updated_at)
  values (target_month, safe_delta, now())
  on conflict (month)
  do update set
    studio_uploads = public.monthly_views.studio_uploads + safe_delta,
    updated_at = now()
  returning studio_uploads into new_count;

  return new_count;
end;
$$;
