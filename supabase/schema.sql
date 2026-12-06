-- =====================================================================
-- Curing tracker: database schema (Supabase / PostgreSQL)
--
-- This file is a RECORD of what exists in the database. It is not meant
-- to be run again on a database that already has these tables:
-- "create table" would fail because they already exist.
-- Use it to see how the database is built, or to create a new project.
-- =====================================================================

-- ---------------------------------------------------------------------
-- 1. Profiles (Step 9): the username of each account.
-- ---------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  username text not null
    check (char_length(username) between 3 and 20 and username ~ '^[a-zA-Z0-9_]+$'),
  created_at timestamptz not null default now()
);

-- Unique ignoring upper/lower case: "Juan" and "juan" count as the same name.
create unique index profiles_username_key on public.profiles (lower(username));

alter table public.profiles enable row level security;

create policy "read own profile" on public.profiles
  for select to authenticated using (auth.uid() = id);

create policy "insert own profile" on public.profiles
  for insert to authenticated with check (auth.uid() = id);

create policy "update own profile" on public.profiles
  for update to authenticated
  using (auth.uid() = id) with check (auth.uid() = id);

-- ---------------------------------------------------------------------
-- 2. Sync trigger function (corrected version from Step 10B),
--    shared by all synced tables.
--    * Sets synced_at with the SERVER clock on every write.
--    * A deleted row stays deleted, whatever arrives later.
--    * A delete always wins over an edit.
--    * Otherwise only a strictly newer edit replaces the stored version.
-- ---------------------------------------------------------------------
create or replace function public.touch_synced_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' then
    -- A deleted row stays deleted, whatever arrives later.
    if old.deleted_at is not null then
      return null;
    end if;

    -- A delete always wins, even over a newer edit made on another device.
    if new.deleted_at is not null then
      new.synced_at := now();
      return new;
    end if;

    -- Otherwise only a strictly newer edit replaces the stored version.
    -- (Equal or older: ignore it and do NOT touch synced_at.)
    if new.updated_at <= old.updated_at then
      return null;
    end if;
  end if;

  new.synced_at := now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------
-- 3. Pieces. The nested objects (curing, drying) are stored as jsonb,
--    so they map 1:1 to our TypeScript objects.
-- ---------------------------------------------------------------------
create table public.pieces (
  id uuid primary key,
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  code text not null check (char_length(code) between 1 and 30),
  type text not null,
  initial_weight_g integer not null check (initial_weight_g > 0),
  thickness_cm numeric,
  status text not null check (status in ('curing', 'drying', 'ready')),
  curing jsonb not null,
  drying jsonb,
  notes text,
  rating smallint check (rating between 1 and 5),
  created_at timestamptz not null,
  updated_at timestamptz not null,
  deleted_at timestamptz,
  synced_at timestamptz not null default now()
);

-- A label is unique per user, but only among pieces that are not deleted.
create unique index pieces_user_code_key
  on public.pieces (user_id, code) where deleted_at is null;

-- ---------------------------------------------------------------------
-- 4. Weigh-ins.
-- ---------------------------------------------------------------------
create table public.weigh_ins (
  id uuid primary key,
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  piece_id uuid not null references public.pieces (id) on delete cascade,
  measured_at timestamptz not null,
  weight_g integer not null check (weight_g > 0),
  temperature_c numeric,
  humidity_pct numeric check (humidity_pct between 0 and 100),
  updated_at timestamptz not null,
  deleted_at timestamptz,
  synced_at timestamptz not null default now()
);

create index weigh_ins_piece_idx on public.weigh_ins (piece_id);

-- ---------------------------------------------------------------------
-- 5. Editable lists (piece types, drying types).
-- ---------------------------------------------------------------------
create table public.options (
  id uuid primary key,
  user_id uuid not null default auth.uid()
    references auth.users (id) on delete cascade,
  kind text not null check (kind in ('pieceType', 'dryingType')),
  label text not null check (char_length(label) between 1 and 60),
  updated_at timestamptz not null,
  deleted_at timestamptz,
  synced_at timestamptz not null default now()
);

create unique index options_user_kind_label_key
  on public.options (user_id, kind, lower(label)) where deleted_at is null;

-- ---------------------------------------------------------------------
-- 6. Same security setup for the three synced tables.
-- ---------------------------------------------------------------------
do $$
declare t text;
begin
  foreach t in array array['pieces', 'weigh_ins', 'options'] loop
    execute format('alter table public.%I enable row level security', t);

    execute format($p$create policy "select own" on public.%I
      for select to authenticated using (auth.uid() = user_id)$p$, t);
    execute format($p$create policy "insert own" on public.%I
      for insert to authenticated with check (auth.uid() = user_id)$p$, t);
    execute format($p$create policy "update own" on public.%I
      for update to authenticated
      using (auth.uid() = user_id) with check (auth.uid() = user_id)$p$, t);
    -- No DELETE policy on purpose: rows are never really deleted from the
    -- app, only marked with deleted_at.

    execute format($p$create trigger touch_synced_at
      before insert or update on public.%I
      for each row execute function public.touch_synced_at()$p$, t);

    -- Used by "give me everything that changed since my last sync".
    execute format('create index %I on public.%I (user_id, synced_at)',
      t || '_pull_idx', t);
  end loop;
end $$;

grant select, insert, update
  on public.pieces, public.weigh_ins, public.options to authenticated;