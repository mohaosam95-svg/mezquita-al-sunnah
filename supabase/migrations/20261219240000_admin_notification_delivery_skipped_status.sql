alter table public.admin_notification_deliveries
  drop constraint if exists admin_notification_deliveries_status_check;
alter table public.admin_notification_deliveries
  add constraint admin_notification_deliveries_status_check
  check (status in ('pending','sent','failed','no_device','skipped'));
