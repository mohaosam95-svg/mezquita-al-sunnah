-- Keep database defaults aligned with the visible Valdepeñas settings in index.html.
alter table public.prayer_notification_settings
  alter column latitude set default 38.7621,
  alter column longitude set default -3.3848;
