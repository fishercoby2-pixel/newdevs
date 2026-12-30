-- ==========================================================================
-- NewDevs — Club Features Migration (Safe to run once in Supabase SQL Editor)
-- Adds:
--   1. Personal "Currently Building" status column on public.makers
--   2. Admin-editable public.club_settings table (Bulletin + Weekend Jam)
-- ==========================================================================

-- 1. Optional "Currently Building" status line on makers
alter table public.makers
  add column if not exists current_status text not null default '';

-- 2. Admin-editable Club Settings (bulletin, jam theme, jam number, etc.)
create table if not exists public.club_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now(),
  updated_by uuid references auth.users(id) on delete set null
);

alter table public.club_settings enable row level security;

drop policy if exists "club_settings_select_public" on public.club_settings;
create policy "club_settings_select_public" on public.club_settings
  for select using (true);

drop policy if exists "club_settings_write_admin" on public.club_settings;
create policy "club_settings_write_admin" on public.club_settings
  for insert with check (public.is_admin());

drop policy if exists "club_settings_update_admin" on public.club_settings;
create policy "club_settings_update_admin" on public.club_settings
  for update using (public.is_admin())
  with check (public.is_admin());

grant select on public.club_settings to anon;
grant select, insert, update on public.club_settings to authenticated;
