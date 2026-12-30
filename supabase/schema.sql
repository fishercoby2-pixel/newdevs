-- ==========================================================================
-- NewDevs — Supabase Database Schema, RLS, Realtime & Storage
-- Safe to run multiple times (idempotent) in the Supabase SQL Editor.
-- ==========================================================================

-- Needed for gen_random_uuid() if not already enabled
create extension if not exists pgcrypto;

-- --------------------------------------------------------------------------
-- 1. Tables
-- --------------------------------------------------------------------------

create table if not exists public.makers (
  id uuid primary key references auth.users(id) on delete cascade,
  handle text not null unique check (handle ~ '^[a-zA-Z0-9_]{2,24}$'),
  bio text not null default '',
  open_to text not null default 'just vibing'
    check (open_to in ('down to jam', 'swapping feedback', 'co-building', 'just vibing')),
  favorite_stack text not null default '',
  color text not null default '#1d4b8f',
  pattern int[] not null default array[1,0,1,0,1,1,1,1,0,0,1,0,1,0,1],
  is_admin boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.creations (
  id uuid primary key default gen_random_uuid(),
  maker_id uuid not null references public.makers(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 80),
  stage text not null default 'wip' check (stage in ('wip', 'shipped')),
  demo_url text,
  image_url text,
  playable boolean not null default false,
  remixable boolean not null default true,
  remixed_from uuid references public.creations(id) on delete set null,
  table_slug text not null default 'tiny-games'
    check (table_slug in ('tiny-games', 'weird-tools', 'ui-craft', 'wip-kitchen', 'prompt-notes')),
  vibe_tags text[] not null default '{}',
  jam_id text,
  featured boolean not null default false,
  spark text not null check (char_length(trim(spark)) between 1 and 600),
  tools text not null default '',
  time_spent text not null default '',
  happy_accident text not null default '',
  looking_for text not null default 'Just vibes',
  created_at timestamptz not null default now()
);

create table if not exists public.creation_reactions (
  creation_id uuid not null references public.creations(id) on delete cascade,
  maker_id uuid not null references public.makers(id) on delete cascade,
  reaction_key text not null
    check (reaction_key in ('upvote', 'sparked', 'greatFeel', 'cleverTrick', 'wouldUse')),
  created_at timestamptz not null default now(),
  primary key (creation_id, maker_id, reaction_key)
);

create table if not exists public.creation_comments (
  id uuid primary key default gen_random_uuid(),
  creation_id uuid not null references public.creations(id) on delete cascade,
  maker_id uuid not null references public.makers(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 1200),
  created_at timestamptz not null default now()
);

create table if not exists public.threads (
  id uuid primary key default gen_random_uuid(),
  maker_id uuid not null references public.makers(id) on delete cascade,
  title text not null check (char_length(trim(title)) between 1 and 120),
  table_slug text not null default 'prompt-notes'
    check (table_slug in ('tiny-games', 'weird-tools', 'ui-craft', 'wip-kitchen', 'prompt-notes')),
  pinned boolean not null default false,
  views integer not null default 0,
  last_active_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.thread_posts (
  id uuid primary key default gen_random_uuid(),
  thread_id uuid not null references public.threads(id) on delete cascade,
  maker_id uuid not null references public.makers(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 4000),
  created_at timestamptz not null default now()
);

create table if not exists public.guestbook_notes (
  id uuid primary key default gen_random_uuid(),
  target_maker_id uuid not null references public.makers(id) on delete cascade,
  author_maker_id uuid not null references public.makers(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 300),
  created_at timestamptz not null default now()
);

create table if not exists public.shouts (
  id uuid primary key default gen_random_uuid(),
  maker_id uuid not null references public.makers(id) on delete cascade,
  body text not null check (char_length(trim(body)) between 1 and 200),
  created_at timestamptz not null default now()
);

-- --------------------------------------------------------------------------
-- 2. Indexes
-- --------------------------------------------------------------------------

create index if not exists idx_creations_created_at on public.creations (created_at desc);
create index if not exists idx_shouts_created_at on public.shouts (created_at desc);
create index if not exists idx_threads_last_active_at on public.threads (last_active_at desc);
create index if not exists idx_creation_comments_creation_id on public.creation_comments (creation_id, created_at asc);
create index if not exists idx_thread_posts_thread_id on public.thread_posts (thread_id, created_at asc);
create index if not exists idx_guestbook_notes_target on public.guestbook_notes (target_maker_id, created_at desc);

-- --------------------------------------------------------------------------
-- 3. Helpers & Triggers
-- --------------------------------------------------------------------------

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.makers
    where id = auth.uid()
      and is_admin = true
  );
$$;

create or replace function public.bump_thread_last_active()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.threads
  set last_active_at = now()
  where id = new.thread_id;
  return new;
end;
$$;

drop trigger if exists trg_bump_thread_last_active on public.thread_posts;
create trigger trg_bump_thread_last_active
  after insert on public.thread_posts
  for each row
  execute function public.bump_thread_last_active();

-- Prevent non-admins from escalating privileged flags on UPDATE
create or replace function public.guard_maker_admin_flag()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.is_admin is distinct from old.is_admin and not public.is_admin() then
    raise exception 'Only admins can change is_admin';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_maker_admin_flag on public.makers;
create trigger trg_guard_maker_admin_flag
  before update on public.makers
  for each row
  execute function public.guard_maker_admin_flag();

create or replace function public.guard_creation_featured_flag()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.featured is distinct from old.featured and not public.is_admin() then
    raise exception 'Only admins can change featured';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_creation_featured_flag on public.creations;
create trigger trg_guard_creation_featured_flag
  before update on public.creations
  for each row
  execute function public.guard_creation_featured_flag();

create or replace function public.guard_thread_pinned_flag()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.pinned is distinct from old.pinned and not public.is_admin() then
    raise exception 'Only admins can change pinned';
  end if;
  return new;
end;
$$;

drop trigger if exists trg_guard_thread_pinned_flag on public.threads;
create trigger trg_guard_thread_pinned_flag
  before update on public.threads
  for each row
  execute function public.guard_thread_pinned_flag();

-- --------------------------------------------------------------------------
-- 4. Row-Level Security (RLS)
-- --------------------------------------------------------------------------

alter table public.makers enable row level security;
alter table public.creations enable row level security;
alter table public.creation_reactions enable row level security;
alter table public.creation_comments enable row level security;
alter table public.threads enable row level security;
alter table public.thread_posts enable row level security;
alter table public.guestbook_notes enable row level security;
alter table public.shouts enable row level security;

-- makers
drop policy if exists "makers_select_public" on public.makers;
create policy "makers_select_public" on public.makers
  for select using (true);

drop policy if exists "makers_insert_own" on public.makers;
create policy "makers_insert_own" on public.makers
  for insert with check (auth.uid() = id and is_admin = false);

drop policy if exists "makers_update_own_or_admin" on public.makers;
create policy "makers_update_own_or_admin" on public.makers
  for update using (auth.uid() = id or public.is_admin())
  with check (auth.uid() = id or public.is_admin());

drop policy if exists "makers_delete_own_or_admin" on public.makers;
create policy "makers_delete_own_or_admin" on public.makers
  for delete using (auth.uid() = id or public.is_admin());

-- creations
drop policy if exists "creations_select_public" on public.creations;
create policy "creations_select_public" on public.creations
  for select using (true);

drop policy if exists "creations_insert_auth" on public.creations;
create policy "creations_insert_auth" on public.creations
  for insert with check (auth.uid() = maker_id and (featured = false or public.is_admin()));

drop policy if exists "creations_update_own_or_admin" on public.creations;
create policy "creations_update_own_or_admin" on public.creations
  for update using (auth.uid() = maker_id or public.is_admin())
  with check (auth.uid() = maker_id or public.is_admin());

drop policy if exists "creations_delete_own_or_admin" on public.creations;
create policy "creations_delete_own_or_admin" on public.creations
  for delete using (auth.uid() = maker_id or public.is_admin());

-- creation_reactions
drop policy if exists "reactions_select_public" on public.creation_reactions;
create policy "reactions_select_public" on public.creation_reactions
  for select using (true);

drop policy if exists "reactions_insert_own" on public.creation_reactions;
create policy "reactions_insert_own" on public.creation_reactions
  for insert with check (auth.uid() = maker_id);

drop policy if exists "reactions_delete_own_or_admin" on public.creation_reactions;
create policy "reactions_delete_own_or_admin" on public.creation_reactions
  for delete using (auth.uid() = maker_id or public.is_admin());

-- creation_comments
drop policy if exists "comments_select_public" on public.creation_comments;
create policy "comments_select_public" on public.creation_comments
  for select using (true);

drop policy if exists "comments_insert_auth" on public.creation_comments;
create policy "comments_insert_auth" on public.creation_comments
  for insert with check (auth.uid() = maker_id);

drop policy if exists "comments_update_own_or_admin" on public.creation_comments;
create policy "comments_update_own_or_admin" on public.creation_comments
  for update using (auth.uid() = maker_id or public.is_admin())
  with check (auth.uid() = maker_id or public.is_admin());

drop policy if exists "comments_delete_own_or_admin" on public.creation_comments;
create policy "comments_delete_own_or_admin" on public.creation_comments
  for delete using (auth.uid() = maker_id or public.is_admin());

-- threads
drop policy if exists "threads_select_public" on public.threads;
create policy "threads_select_public" on public.threads
  for select using (true);

drop policy if exists "threads_insert_auth" on public.threads;
create policy "threads_insert_auth" on public.threads
  for insert with check (auth.uid() = maker_id and (pinned = false or public.is_admin()));

drop policy if exists "threads_update_own_or_admin" on public.threads;
create policy "threads_update_own_or_admin" on public.threads
  for update using (auth.uid() = maker_id or public.is_admin())
  with check (auth.uid() = maker_id or public.is_admin());

drop policy if exists "threads_delete_own_or_admin" on public.threads;
create policy "threads_delete_own_or_admin" on public.threads
  for delete using (auth.uid() = maker_id or public.is_admin());

-- thread_posts
drop policy if exists "thread_posts_select_public" on public.thread_posts;
create policy "thread_posts_select_public" on public.thread_posts
  for select using (true);

drop policy if exists "thread_posts_insert_auth" on public.thread_posts;
create policy "thread_posts_insert_auth" on public.thread_posts
  for insert with check (auth.uid() = maker_id);

drop policy if exists "thread_posts_update_own_or_admin" on public.thread_posts;
create policy "thread_posts_update_own_or_admin" on public.thread_posts
  for update using (auth.uid() = maker_id or public.is_admin())
  with check (auth.uid() = maker_id or public.is_admin());

drop policy if exists "thread_posts_delete_own_or_admin" on public.thread_posts;
create policy "thread_posts_delete_own_or_admin" on public.thread_posts
  for delete using (auth.uid() = maker_id or public.is_admin());

-- guestbook_notes
drop policy if exists "guestbook_select_public" on public.guestbook_notes;
create policy "guestbook_select_public" on public.guestbook_notes
  for select using (true);

drop policy if exists "guestbook_insert_auth" on public.guestbook_notes;
create policy "guestbook_insert_auth" on public.guestbook_notes
  for insert with check (auth.uid() = author_maker_id);

drop policy if exists "guestbook_delete_author_target_or_admin" on public.guestbook_notes;
create policy "guestbook_delete_author_target_or_admin" on public.guestbook_notes
  for delete using (
    auth.uid() = author_maker_id
    or auth.uid() = target_maker_id
    or public.is_admin()
  );

-- shouts
drop policy if exists "shouts_select_public" on public.shouts;
create policy "shouts_select_public" on public.shouts
  for select using (true);

drop policy if exists "shouts_insert_auth" on public.shouts;
create policy "shouts_insert_auth" on public.shouts
  for insert with check (auth.uid() = maker_id);

drop policy if exists "shouts_delete_own_or_admin" on public.shouts;
create policy "shouts_delete_own_or_admin" on public.shouts
  for delete using (auth.uid() = maker_id or public.is_admin());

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

-- Explicit table grants (required on newer Supabase projects alongside RLS)
grant usage on schema public to anon, authenticated;
grant select on public.makers, public.creations, public.creation_reactions, public.creation_comments, public.threads, public.thread_posts, public.thread_upvotes, public.guestbook_notes, public.shouts to anon;
grant select, insert, update, delete on public.makers, public.creations, public.creation_reactions, public.creation_comments, public.threads, public.thread_posts, public.thread_upvotes, public.guestbook_notes, public.shouts to authenticated;

-- --------------------------------------------------------------------------
-- 5. Realtime Publication (Shoutbox)
-- --------------------------------------------------------------------------

do $$
begin
  alter publication supabase_realtime add table public.shouts;
exception
  when duplicate_object then null;
  when undefined_object then null;
end $$;

-- --------------------------------------------------------------------------
-- 6. Storage Bucket for Creation Previews (5 MB limit, images only)
-- --------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'creation-previews',
  'creation-previews',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "creation_previews_read_public" on storage.objects;
create policy "creation_previews_read_public" on storage.objects
  for select using (bucket_id = 'creation-previews');

drop policy if exists "creation_previews_insert_own_folder" on storage.objects;
create policy "creation_previews_insert_own_folder" on storage.objects
  for insert with check (
    bucket_id = 'creation-previews'
    and auth.uid() is not null
    and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "creation_previews_delete_own_or_admin" on storage.objects;
create policy "creation_previews_delete_own_or_admin" on storage.objects
  for delete using (
    bucket_id = 'creation-previews'
    and (
      (storage.foldername(name))[1] = auth.uid()::text
      or public.is_admin()
    )
  );
