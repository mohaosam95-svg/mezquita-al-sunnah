-- Permite guardar las diez grabaciones del catálogo de Adhan.
-- Conserva las preferencias antiguas asignándolas a su equivalente actual.
alter table public.prayer_notification_settings
  drop constraint if exists prayer_notification_settings_voice_check;

update public.prayer_notification_settings
set voice = case voice
  when 'official' then 'mishary_dubai'
  when 'voice1' then 'ahmad_alnafees'
  when 'voice2' then 'hafiz_mustafa'
  else voice
end
where voice in ('official', 'voice1', 'voice2');

alter table public.prayer_notification_settings
  alter column voice set default 'mishary_dubai';

alter table public.prayer_notification_settings
  add constraint prayer_notification_settings_voice_check
  check (voice in (
    'mishary_dubai',
    'ahmad_alnafees',
    'hafiz_mustafa',
    'mishary_alafasy',
    'mansour_zahrani',
    'ahmed_al_imadi',
    'majed_al_hamathani',
    'mokhtar_hadj_slimane',
    'nasser_al_qatami',
    'aaqib_azeez',
    'silent'
  ));
