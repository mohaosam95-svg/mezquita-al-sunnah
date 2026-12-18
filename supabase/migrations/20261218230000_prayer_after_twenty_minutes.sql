alter table public.prayer_reminder_deliveries
  drop constraint if exists prayer_reminder_deliveries_alert_type_check;
alter table public.prayer_reminder_deliveries
  add constraint prayer_reminder_deliveries_alert_type_check
    check (alert_type in ('pre_10','on_time','after_20'));
