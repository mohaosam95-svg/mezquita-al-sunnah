-- Store the locale reported by each push device. A member can have several devices
-- with different system languages; the push worker resolves the locale per device.
alter table public.push_devices
  add column if not exists device_language text not null default 'es';

update public.push_devices
set device_language = 'es'
where device_language is null or btrim(device_language) = '';

alter table public.push_devices
  drop constraint if exists push_devices_device_language_check;
alter table public.push_devices
  add constraint push_devices_device_language_check
  check (device_language in ('es','en','ar'));

comment on column public.push_devices.device_language is
  'Normalized browser/device locale captured when the push subscription is registered.';
