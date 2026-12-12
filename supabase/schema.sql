-- Apex To-Do: schema + Row Level Security
-- Run once in Supabase: Dashboard > SQL Editor > New query > paste > Run

create table if not exists public.lists (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title      text not null check (char_length(btrim(title)) between 1 and 100),
  created_at timestamptz not null default now()
);

create table if not exists public.items (
  id         uuid primary key default gen_random_uuid(),
  list_id    uuid not null references public.lists(id) on delete cascade,
  user_id    uuid not null default auth.uid() references auth.users(id) on delete cascade,
  title      text not null check (char_length(btrim(title)) between 1 and 200),
  is_done    boolean not null default false,
  priority   text not null default 'medium' check (priority in ('low','medium','high')),
  due_date   date,
  created_at timestamptz not null default now()
);

create index if not exists lists_user_id_idx on public.lists(user_id);
create index if not exists items_list_id_idx on public.items(list_id);
create index if not exists items_user_id_idx on public.items(user_id);

-- Lock everything down: with RLS on and no matching policy, access is denied.
alter table public.lists enable row level security;
alter table public.items enable row level security;

-- LISTS: a user can only see and change rows where user_id is their own id.
create policy "lists_select_own" on public.lists
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "lists_insert_own" on public.lists
  for insert to authenticated
  with check (user_id = (select auth.uid()));

create policy "lists_update_own" on public.lists
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "lists_delete_own" on public.lists
  for delete to authenticated
  using (user_id = (select auth.uid()));

-- ITEMS: same, and an item can only point at a list the user owns.
create policy "items_select_own" on public.items
  for select to authenticated
  using (user_id = (select auth.uid()));

create policy "items_insert_own" on public.items
  for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.lists l
                where l.id = list_id and l.user_id = (select auth.uid()))
  );

create policy "items_update_own" on public.items
  for update to authenticated
  using (user_id = (select auth.uid()))
  with check (
    user_id = (select auth.uid())
    and exists (select 1 from public.lists l
                where l.id = list_id and l.user_id = (select auth.uid()))
  );

create policy "items_delete_own" on public.items
  for delete to authenticated
  using (user_id = (select auth.uid()));
