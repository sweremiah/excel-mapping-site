-- Run this SQL in your Supabase SQL Editor.
-- Safe to re-run if you already created the earlier suggestions table.

create table if not exists public.suggestions (
  id uuid primary key default gen_random_uuid(),
  name text check (name is null or char_length(name) <= 100),
  description text not null check (char_length(description) between 5 and 1000),
  created_at timestamptz not null default now()
);

-- Migrate from earlier schema if it already exists
alter table public.suggestions add column if not exists name text;
alter table public.suggestions drop column if exists title;
alter table public.suggestions drop column if exists category;
alter table public.suggestions drop column if exists votes;

-- Keep submissions private: RLS enabled with INSERT-only policy (no public SELECT).
-- Works with either SUPABASE_SERVICE_ROLE_KEY or anon key; read entries in Supabase Table Editor.
alter table public.suggestions enable row level security;

do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'suggestions'
      and policyname = 'Allow public insert on suggestions'
  ) then
    create policy "Allow public insert on suggestions"
      on public.suggestions
      for insert
      to anon, authenticated
      with check (true);
  end if;
end $$;
