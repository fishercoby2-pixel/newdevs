-- ==========================================================================
-- NewDevs — Upvotes Migration (Safe to run once in Supabase SQL Editor)
-- ==========================================================================

-- 1. Allow 'upvote' alongside vibe reactions on creations
alter table public.creation_reactions
  drop constraint if exists creation_reactions_reaction_key_check;

alter table public.creation_reactions
  add constraint creation_reactions_reaction_key_check
  check (reaction_key in ('upvote', 'sparked', 'greatFeel', 'cleverTrick', 'wouldUse'));

-- 2. Thread upvotes table + RLS + explicit grants
create table if not exists public.thread_upvotes (
  thread_id uuid not null references public.threads(id) on delete cascade,
  maker_id uuid not null references public.makers(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (thread_id, maker_id)
);

alter table public.thread_upvotes enable row level security;

drop policy if exists "thread_upvotes_select_public" on public.thread_upvotes;
create policy "thread_upvotes_select_public" on public.thread_upvotes for select using (true);

drop policy if exists "thread_upvotes_insert_own" on public.thread_upvotes;
create policy "thread_upvotes_insert_own" on public.thread_upvotes for insert with check (auth.uid() = maker_id);

drop policy if exists "thread_upvotes_delete_own_or_admin" on public.thread_upvotes;
create policy "thread_upvotes_delete_own_or_admin" on public.thread_upvotes for delete using (auth.uid() = maker_id or public.is_admin());

grant select on public.thread_upvotes to anon;
grant select, insert, delete on public.thread_upvotes to authenticated;
