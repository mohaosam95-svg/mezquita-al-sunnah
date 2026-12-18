-- User-owned prayer reminder preferences and service-role-only delivery/cache tables.
create table public.prayer_notification_settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  city text not null default 'Valdepeñas' check (char_length(city) between 1 and 120),
  latitude double precision not null default 38.7557089 check (latitude between -90 and 90),
  longitude double precision not null default -3.3941322 check (longitude between -180 and 180),
  method smallint not null default 3 check (method in (2, 3, 4, 5)),
  school smallint not null default 0 check (school in (0, 1)),
  pre_alert boolean not null default true,
  on_time_alert boolean not null default true,
  voice text not null default 'official' check (voice in ('official', 'voice1', 'voice2', 'silent')),
  timezone text not null default 'Europe/Madrid' check (char_length(timezone) between 1 and 64),
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.prayer_times_cache (
  user_id uuid not null references auth.users(id) on delete cascade,
  prayer_date date not null,
  timings jsonb not null,
  timezone text not null default 'Europe/Madrid',
  fetched_at timestamptz not null default now(),
  primary key (user_id, prayer_date)
);

create table public.prayer_reminder_deliveries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  prayer_date date not null,
  prayer_name text not null check (prayer_name in ('Fajr', 'Dhuhr', 'Asr', 'Maghrib', 'Isha')),
  alert_type text not null check (alert_type in ('pre_10', 'on_time')),
  scheduled_at timestamptz not null,
  status text not null default 'pending' check (status in ('pending', 'sent', 'no_device', 'failed')),
  sent_at timestamptz,
  error text,
  created_at timestamptz not null default now(),
  unique (user_id, prayer_date, prayer_name, alert_type)
);

alter table public.prayer_notification_settings enable row level security;
alter table public.prayer_times_cache enable row level security;
alter table public.prayer_reminder_deliveries enable row level security;

create policy "Users read own prayer notification settings"
on public.prayer_notification_settings for select to authenticated
using (auth.uid() = user_id);

create policy "Users insert own prayer notification settings"
on public.prayer_notification_settings for insert to authenticated
with check (auth.uid() = user_id);

create policy "Users update own prayer notification settings"
on public.prayer_notification_settings for update to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

revoke all on public.prayer_notification_settings from public, anon;
grant select, insert, update on public.prayer_notification_settings to authenticated;
grant all on public.prayer_notification_settings to service_role;

revoke all on public.prayer_times_cache from public, anon, authenticated;
grant all on public.prayer_times_cache to service_role;

revoke all on public.prayer_reminder_deliveries from public, anon, authenticated;
grant all on public.prayer_reminder_deliveries to service_role;
