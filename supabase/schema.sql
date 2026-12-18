-- Swaply production setup for Supabase Free
-- Run once in Supabase Dashboard > SQL Editor.
create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  role text not null default 'user' check (role in ('user', 'admin')),
  created_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  category text not null,
  price numeric(12,2) not null default 0,
  free boolean not null default false,
  condition text not null default 'Good',
  location text not null,
  description text not null,
  images jsonb not null default '[]'::jsonb,
  seller text not null,
  owner_id text not null,
  owner_role text not null default 'user' check (owner_role = 'user'),
  date text not null default to_char(now(), 'Mon DD, YYYY'),
  status text not null default 'active' check (status in ('active', 'hidden', 'deleted')),
  likes integer not null default 0,
  comments jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.posts enable row level security;

drop policy if exists "Profiles are readable by owner" on public.profiles;
drop policy if exists "Users can create their own profile" on public.profiles;
drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Profiles are readable by owner" on public.profiles for select using (auth.uid() = id);
create policy "Users can create their own profile" on public.profiles for insert with check (auth.uid() = id);
create policy "Users can update their own profile" on public.profiles for update using (auth.uid() = id) with check (auth.uid() = id);

drop policy if exists "Public can read active posts" on public.posts;
drop policy if exists "Members can create their own posts" on public.posts;
drop policy if exists "Members can update their own posts" on public.posts;
drop policy if exists "Members can delete their own posts" on public.posts;
create policy "Public can read active posts" on public.posts for select using (status = 'active' or auth.uid()::text = owner_id);
create policy "Members can create their own posts" on public.posts for insert to authenticated with check (auth.uid()::text = owner_id and owner_role = 'user');
create policy "Members can update their own posts" on public.posts for update to authenticated using (auth.uid()::text = owner_id) with check (auth.uid()::text = owner_id and owner_role = 'user');
create policy "Members can delete their own posts" on public.posts for delete to authenticated using (auth.uid()::text = owner_id);

-- Keep API schema cache current after creating the tables.
notify pgrst, 'reload schema';
