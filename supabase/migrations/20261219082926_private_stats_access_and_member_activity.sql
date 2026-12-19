create table if not exists public.admin_panel_access (
  user_id uuid primary key references auth.users(id) on delete cascade,
  enabled boolean not null default true,
  added_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.admin_panel_access enable row level security;
grant select, insert, update, delete on public.admin_panel_access to authenticated;

create policy "panel access self or superadmin read"
on public.admin_panel_access for select to authenticated
using (user_id = (select auth.uid()) or private.is_superadmin());
create policy "superadmins manage panel access"
on public.admin_panel_access for all to authenticated
using (private.is_superadmin()) with check (private.is_superadmin());

create table if not exists public.member_access_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  event_type text not null default 'app_open' check (event_type in ('app_open','login')),
  page_path text not null default '/',
  session_key text,
  created_at timestamptz not null default now()
);
create index if not exists member_access_logs_user_created_idx
on public.member_access_logs(user_id, created_at desc);
alter table public.member_access_logs enable row level security;
grant select, insert on public.member_access_logs to authenticated;

create policy "members record own app access"
on public.member_access_logs for insert to authenticated
with check (user_id = (select auth.uid()));
create policy "panel users read member access logs"
on public.member_access_logs for select to authenticated
using (private.is_superadmin() or exists (
  select 1 from public.admin_panel_access a
  where a.user_id = (select auth.uid()) and a.enabled = true
));

create policy "panel users read profiles"
on public.profiles for select to authenticated
using (private.is_superadmin() or exists (
  select 1 from public.admin_panel_access a
  where a.user_id = (select auth.uid()) and a.enabled = true
));
create policy "panel users read visits"
on public.visits for select to authenticated
using (private.is_superadmin() or exists (
  select 1 from public.admin_panel_access a
  where a.user_id = (select auth.uid()) and a.enabled = true
));
create policy "panel users read audit logs"
on public.admin_logs for select to authenticated
using (private.is_superadmin() or exists (
  select 1 from public.admin_panel_access a
  where a.user_id = (select auth.uid()) and a.enabled = true
));
create policy "panel users read push devices"
on public.push_devices for select to authenticated
using (private.is_superadmin() or exists (
  select 1 from public.admin_panel_access a
  where a.user_id = (select auth.uid()) and a.enabled = true
));
create policy "panel users read admin notifications"
on public.admin_notifications for select to authenticated
using (private.is_superadmin() or exists (
  select 1 from public.admin_panel_access a
  where a.user_id = (select auth.uid()) and a.enabled = true
));
create policy "panel users read notification deliveries"
on public.admin_notification_deliveries for select to authenticated
using (private.is_superadmin() or exists (
  select 1 from public.admin_panel_access a
  where a.user_id = (select auth.uid()) and a.enabled = true
));
create policy "panel users read prayer reminder deliveries"
on public.prayer_reminder_deliveries for select to authenticated
using (private.is_superadmin() or exists (
  select 1 from public.admin_panel_access a
  where a.user_id = (select auth.uid()) and a.enabled = true
));
