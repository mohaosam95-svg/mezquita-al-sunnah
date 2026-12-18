-- Cache identity includes the user's location and calculation settings.
alter table public.prayer_times_cache
  add column latitude double precision,
  add column longitude double precision,
  add column method smallint,
  add column school smallint;
