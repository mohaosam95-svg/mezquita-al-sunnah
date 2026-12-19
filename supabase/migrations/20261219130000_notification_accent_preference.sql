-- Per-member preference for Spanish accent marks in push notification text.
alter table public.notification_preferences
  add column if not exists use_accents boolean not null default true;
