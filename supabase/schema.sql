-- Meridian Kanban — Supabase Postgres Schema & Row Level Security
-- Run this script once in your Supabase Dashboard -> SQL Editor.

create extension if not exists pgcrypto;

-- 1. Tables
create table if not exists public.board_columns (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 40),
  position integer not null check (position >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint board_columns_user_position_unique unique (user_id, position)
);

create table if not exists public.board_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  column_id uuid not null references public.board_columns(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  details text not null default '',
  assignee text not null default 'Unassigned' check (char_length(trim(assignee)) > 0),
  position integer not null check (position >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. Indexes for RLS lookups, sorting, and foreign keys
create index if not exists board_columns_user_position_idx
  on public.board_columns (user_id, position);

create index if not exists board_cards_user_column_position_idx
  on public.board_cards (user_id, column_id, position);

create index if not exists board_cards_column_id_idx
  on public.board_cards (column_id);

-- 3. Automatic updated_at maintenance (SECURITY INVOKER, pinned search_path)
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = pg_catalog.now();
  return new;
end;
$$;

drop trigger if exists board_columns_set_updated_at on public.board_columns;
create trigger board_columns_set_updated_at
  before update on public.board_columns
  for each row execute function public.set_updated_at();

drop trigger if exists board_cards_set_updated_at on public.board_cards;
create trigger board_cards_set_updated_at
  before update on public.board_cards
  for each row execute function public.set_updated_at();

-- 4. Privileges & Row Level Security
revoke all on public.board_columns from anon, public;
revoke all on public.board_cards from anon, public;

grant usage on schema public to authenticated;
grant select, insert, update, delete on public.board_columns to authenticated;
grant select, insert, update, delete on public.board_cards to authenticated;

alter table public.board_columns enable row level security;
alter table public.board_cards enable row level security;

-- board_columns RLS policies
drop policy if exists "board_columns_select_own" on public.board_columns;
create policy "board_columns_select_own"
  on public.board_columns
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "board_columns_insert_own" on public.board_columns;
create policy "board_columns_insert_own"
  on public.board_columns
  for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "board_columns_update_own" on public.board_columns;
create policy "board_columns_update_own"
  on public.board_columns
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "board_columns_delete_own" on public.board_columns;
create policy "board_columns_delete_own"
  on public.board_columns
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- board_cards RLS policies (also ensures column_id belongs to the same user)
drop policy if exists "board_cards_select_own" on public.board_cards;
create policy "board_cards_select_own"
  on public.board_cards
  for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "board_cards_insert_own" on public.board_cards;
create policy "board_cards_insert_own"
  on public.board_cards
  for insert
  to authenticated
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.board_columns c
      where c.id = column_id
        and c.user_id = (select auth.uid())
    )
  );

drop policy if exists "board_cards_update_own" on public.board_cards;
create policy "board_cards_update_own"
  on public.board_cards
  for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check (
    (select auth.uid()) = user_id
    and exists (
      select 1
      from public.board_columns c
      where c.id = column_id
        and c.user_id = (select auth.uid())
    )
  );

drop policy if exists "board_cards_delete_own" on public.board_cards;
create policy "board_cards_delete_own"
  on public.board_cards
  for delete
  to authenticated
  using ((select auth.uid()) = user_id);
