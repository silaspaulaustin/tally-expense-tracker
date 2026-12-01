-- Tally: initial schema
-- Run once in the Supabase SQL editor (or with `supabase db push`).
-- Every financial table is protected by Row Level Security so a user can only
-- ever read or change rows where user_id = auth.uid().

create extension if not exists pgcrypto;

/* ---------------------------------------------------------------- helpers */

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

/* --------------------------------------------------------------- profiles */

create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) <= 80),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Create a profile automatically when someone signs up.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, left(coalesce(new.raw_user_meta_data ->> 'display_name', ''), 80));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

/* ------------------------------------------------------------- categories */
-- The six shared categories. Read-only for users; managed by migrations.

create table public.categories (
  name       text primary key check (char_length(name) between 1 and 40),
  color      text not null check (color ~ '^#[0-9A-Fa-f]{6}$'),
  sort_order smallint not null default 0
);

insert into public.categories (name, color, sort_order) values
  ('Food',           '#E0892B', 1),
  ('Transportation', '#2A9DB5', 2),
  ('Entertainment',  '#8B5CD6', 3),
  ('Shopping',       '#D6457A', 4),
  ('Bills',          '#4C5FD5', 5),
  ('Other',          '#7C8A86', 6);

/* --------------------------------------------------------------- expenses */

create table public.expenses (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date        date not null check (date between '2000-01-01' and '2100-12-31'),
  cents       bigint not null check (cents > 0 and cents <= 100000000),
  category    text not null references public.categories (name) on update cascade,
  description text not null check (char_length(description) between 1 and 80),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index expenses_user_date_idx on public.expenses (user_id, date desc);

create trigger expenses_updated_at
  before update on public.expenses
  for each row execute function public.set_updated_at();

/* ----------------------------------------------------------------- income */

create table public.income (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null default auth.uid() references auth.users (id) on delete cascade,
  date        date not null check (date between '2000-01-01' and '2100-12-31'),
  cents       bigint not null check (cents > 0 and cents <= 100000000),
  source      text not null check (char_length(source) between 1 and 80),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create index income_user_date_idx on public.income (user_id, date desc);

create trigger income_updated_at
  before update on public.income
  for each row execute function public.set_updated_at();

/* ---------------------------------------------------------------- budgets */
-- One row per user, month and category. category = null is the overall
-- monthly budget across all categories.

create table public.budgets (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users (id) on delete cascade,
  month      date not null check (extract(day from month) = 1),
  category   text references public.categories (name) on update cascade,
  cents      bigint not null check (cents > 0 and cents <= 100000000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint budgets_one_per_month unique nulls not distinct (user_id, month, category)
);

create index budgets_user_month_idx on public.budgets (user_id, month);

create trigger budgets_updated_at
  before update on public.budgets
  for each row execute function public.set_updated_at();

/* ------------------------------------------------------ row level security */

alter table public.profiles   enable row level security;
alter table public.categories enable row level security;
alter table public.expenses   enable row level security;
alter table public.income     enable row level security;
alter table public.budgets    enable row level security;

-- Signed-out visitors get nothing, even if a policy were added by mistake.
revoke all on public.profiles, public.expenses, public.income, public.budgets from anon;
revoke insert, update, delete on public.categories from anon, authenticated;

create policy "profiles: read own"   on public.profiles for select to authenticated using ((select auth.uid()) = id);
create policy "profiles: update own" on public.profiles for update to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "categories: read" on public.categories for select to authenticated using (true);

-- Same four policies for each financial table.
do $$
declare t text;
begin
  foreach t in array array['expenses', 'income', 'budgets'] loop
    execute format(
      'create policy "%1$s: read own" on public.%1$I for select to authenticated using ((select auth.uid()) = user_id)', t);
    execute format(
      'create policy "%1$s: insert own" on public.%1$I for insert to authenticated with check ((select auth.uid()) = user_id)', t);
    execute format(
      'create policy "%1$s: update own" on public.%1$I for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id)', t);
    execute format(
      'create policy "%1$s: delete own" on public.%1$I for delete to authenticated using ((select auth.uid()) = user_id)', t);
  end loop;
end;
$$;
