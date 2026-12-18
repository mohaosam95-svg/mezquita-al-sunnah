-- Per-member notification language and category preferences.
create table if not exists public.notification_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  language_mode text not null default 'app' check (language_mode in ('app','device','custom')),
  language text not null default 'es' check (language in ('es','en','ar')),
  prayer_reminders boolean not null default true,
  announcements boolean not null default true,
  events boolean not null default true,
  forum_messages boolean not null default true,
  admin_reminders boolean not null default true,
  updated_at timestamptz not null default now()
);
alter table public.notification_preferences enable row level security;
drop policy if exists "Members manage own notification preferences" on public.notification_preferences;
create policy "Members manage own notification preferences"
  on public.notification_preferences for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
grant select, insert, update, delete on public.notification_preferences to authenticated;
