-- AVORÉL tables. All prefixed "avorel_" so they never touch the portfolio tables in this project.

create table if not exists public.avorel_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  created_at timestamptz not null default now()
);

create table if not exists public.avorel_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade default auth.uid(),
  dish text not null,
  title text,
  intro text,
  stove text not null,
  servings int not null check (servings between 1 and 50),
  skill text, spice text, time_pref text, diet text, cookware text, notes text,
  ingredients jsonb not null default '[]'::jsonb,
  total_steps int not null default 0,
  current_step int not null default 0,
  status text not null default 'planned' check (status in ('planned','cooking','finished')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists avorel_sessions_user_idx on public.avorel_sessions(user_id, created_at desc);

create table if not exists public.avorel_steps (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.avorel_sessions(id) on delete cascade,
  idx int not null,
  title text not null,
  instruction text not null,
  speak text,
  heat text,
  timer_seconds int,
  tip text,
  warning text,
  unique (session_id, idx)
);

alter table public.avorel_profiles enable row level security;
alter table public.avorel_sessions enable row level security;
alter table public.avorel_steps enable row level security;

create policy "own profile" on public.avorel_profiles for all to authenticated
  using ((select auth.uid()) = id) with check ((select auth.uid()) = id);

create policy "own sessions" on public.avorel_sessions for all to authenticated
  using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "own steps" on public.avorel_steps for all to authenticated
  using (exists (select 1 from public.avorel_sessions s where s.id = session_id and s.user_id = (select auth.uid())))
  with check (exists (select 1 from public.avorel_sessions s where s.id = session_id and s.user_id = (select auth.uid())));

create index if not exists avorel_steps_session_idx on public.avorel_steps(session_id, idx);

-- Auto-create a profile row when someone signs up (uses a namespaced function so it can't clash with existing ones).
create or replace function public.avorel_handle_new_user() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  insert into public.avorel_profiles (id, display_name) values (new.id, new.raw_user_meta_data->>'display_name')
  on conflict (id) do nothing;
  return new;
end $$;
revoke execute on function public.avorel_handle_new_user() from public, anon, authenticated;

drop trigger if exists avorel_on_auth_user_created on auth.users;
create trigger avorel_on_auth_user_created after insert on auth.users
  for each row execute function public.avorel_handle_new_user();
