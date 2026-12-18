-- Consolidated idempotent database changes. Applied and recorded as migration
-- 20261218104638_integral_fixes_december_2026 in Supabase.

create or replace function public.record_tasbih_event_for_date(
  p_event_id uuid, p_delta integer, p_dhikr text, p_activity_date date
)
returns integer language plpgsql security definer set search_path=''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_today date := (now() at time zone 'Europe/Madrid')::date;
  v_total integer;
  v_inserted integer;
begin
  if v_user_id is null then raise exception 'Debes iniciar sesión.'; end if;
  if p_event_id is null or p_delta is null or p_delta not in (-1,1) then raise exception 'Registro de tasbih no válido.'; end if;
  if p_activity_date is null or p_activity_date>v_today or p_activity_date<v_today-365 then raise exception 'La fecha del registro de tasbih no es válida.'; end if;
  insert into public.tasbih_actions(event_id,user_id,activity_date,delta,dhikr)
  values(p_event_id,v_user_id,p_activity_date,p_delta,left(coalesce(p_dhikr,''),160))
  on conflict(event_id) do nothing;
  get diagnostics v_inserted=row_count;
  if v_inserted=1 then
    insert into public.tasbih_daily_activity(user_id,activity_date,repetitions,updated_at)
    values(v_user_id,p_activity_date,greatest(0,p_delta),now())
    on conflict(user_id,activity_date)
    do update set repetitions=greatest(0,public.tasbih_daily_activity.repetitions+p_delta),updated_at=now();
  end if;
  select repetitions into v_total from public.tasbih_daily_activity where user_id=v_user_id and activity_date=p_activity_date;
  return coalesce(v_total,0);
end;
$function$;
revoke all on function public.record_tasbih_event_for_date(uuid,integer,text,date) from public,anon;
grant execute on function public.record_tasbih_event_for_date(uuid,integer,text,date) to authenticated,service_role;

create or replace function public.record_quran_reading_session_for_date(
  p_session_id uuid,p_ayah_count integer,p_recorded_at timestamptz
)
returns boolean language plpgsql security definer set search_path=''
as $function$
declare v_user_id uuid:=auth.uid(); v_inserted integer;
begin
  if v_user_id is null then raise exception 'Debes iniciar sesión.'; end if;
  if p_session_id is null or p_ayah_count is null or p_ayah_count<1 or p_ayah_count>6236 then raise exception 'Cantidad o identificador de lectura no válido.'; end if;
  if p_recorded_at is null or p_recorded_at>now()+interval '5 minutes' or p_recorded_at<now()-interval '365 days' then raise exception 'La fecha de lectura no es válida.'; end if;
  insert into public.quran_reading_sessions(user_id,session_id,ayah_count,recorded_at)
  values(v_user_id,p_session_id,p_ayah_count,p_recorded_at)
  on conflict(user_id,session_id) do nothing;
  get diagnostics v_inserted=row_count;
  return v_inserted=1;
end;
$function$;
revoke all on function public.record_quran_reading_session_for_date(uuid,integer,timestamptz) from public,anon;
grant execute on function public.record_quran_reading_session_for_date(uuid,integer,timestamptz) to authenticated,service_role;

create or replace function public.get_attendance_podium(p_period text default 'all')
returns table(rank_position bigint,user_id uuid,display_name text,avatar_url text,visit_count bigint)
language plpgsql security definer set search_path=''
as $function$
declare v_start timestamptz;
begin
  if auth.uid() is null then raise exception 'Debes iniciar sesión.'; end if;
  if p_period not in ('today','week','month','all') then raise exception 'Periodo no válido.'; end if;
  v_start:=case
    when p_period='today' then date_trunc('day',now() at time zone 'Europe/Madrid') at time zone 'Europe/Madrid'
    when p_period='week' then date_trunc('week',now() at time zone 'Europe/Madrid') at time zone 'Europe/Madrid'
    when p_period='month' then date_trunc('month',now() at time zone 'Europe/Madrid') at time zone 'Europe/Madrid'
    else '-infinity'::timestamptz end;
  return query
  with counts as (
    select v.user_id,count(*)::bigint total from public.visits v
    where v.source='gps' and v.visited_at>=v_start group by v.user_id
  ), scored as (
    select p.id,coalesce(nullif(p.display_name,''),nullif(p.first_name,''),'Miembro') nm,
      p.avatar_url,coalesce(c.total,0)::bigint total
    from public.profiles p left join counts c on c.user_id=p.id
  )
  select row_number() over(order by s.total desc,s.nm asc)::bigint,s.id,s.nm,s.avatar_url,s.total
  from scored s order by s.total desc,s.nm asc limit 100;
end;
$function$;
revoke all on function public.get_attendance_podium(text) from public,anon;
grant execute on function public.get_attendance_podium(text) to authenticated,service_role;

create table if not exists public.prayer_notification_settings(
  user_id uuid primary key references auth.users(id) on delete cascade,
  city text not null default 'Valdepeñas' check(char_length(city) between 1 and 120),
  latitude double precision not null default 38.7621 check(latitude between -90 and 90),
  longitude double precision not null default -3.3848 check(longitude between -180 and 180),
  method smallint not null default 3 check(method in (2,3,4,5)),
  school smallint not null default 0 check(school in (0,1)),
  pre_alert boolean not null default true,
  on_time_alert boolean not null default true,
  voice text not null default 'official' check(voice in ('official','voice1','voice2','silent')),
  timezone text not null default 'Europe/Madrid' check(char_length(timezone) between 1 and 64),
  enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.prayer_notification_settings alter column latitude set default 38.7621;
alter table public.prayer_notification_settings alter column longitude set default -3.3848;

create table if not exists public.prayer_times_cache(
  user_id uuid not null references auth.users(id) on delete cascade,
  prayer_date date not null,
  timings jsonb not null,
  timezone text not null default 'Europe/Madrid',
  fetched_at timestamptz not null default now(),
  latitude double precision,longitude double precision,method smallint,school smallint,
  primary key(user_id,prayer_date)
);
alter table public.prayer_times_cache add column if not exists latitude double precision;
alter table public.prayer_times_cache add column if not exists longitude double precision;
alter table public.prayer_times_cache add column if not exists method smallint;
alter table public.prayer_times_cache add column if not exists school smallint;

create table if not exists public.prayer_reminder_deliveries(
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  prayer_date date not null,
  prayer_name text not null check(prayer_name in ('Fajr','Dhuhr','Asr','Maghrib','Isha')),
  alert_type text not null check(alert_type in ('pre_10','on_time')),
  scheduled_at timestamptz not null,
  status text not null default 'pending' check(status in ('pending','sent','no_device','failed')),
  sent_at timestamptz,error text,created_at timestamptz not null default now(),
  unique(user_id,prayer_date,prayer_name,alert_type)
);
alter table public.prayer_notification_settings enable row level security;
alter table public.prayer_times_cache enable row level security;
alter table public.prayer_reminder_deliveries enable row level security;
drop policy if exists "Users read own prayer notification settings" on public.prayer_notification_settings;
drop policy if exists "Users insert own prayer notification settings" on public.prayer_notification_settings;
drop policy if exists "Users update own prayer notification settings" on public.prayer_notification_settings;
create policy "Users read own prayer notification settings" on public.prayer_notification_settings for select to authenticated using(auth.uid()=user_id);
create policy "Users insert own prayer notification settings" on public.prayer_notification_settings for insert to authenticated with check(auth.uid()=user_id);
create policy "Users update own prayer notification settings" on public.prayer_notification_settings for update to authenticated using(auth.uid()=user_id) with check(auth.uid()=user_id);
revoke all on public.prayer_notification_settings from public,anon;
grant select,insert,update on public.prayer_notification_settings to authenticated;
grant all on public.prayer_notification_settings to service_role;
revoke all on public.prayer_times_cache from public,anon,authenticated;
grant all on public.prayer_times_cache to service_role;
revoke all on public.prayer_reminder_deliveries from public,anon,authenticated;
grant all on public.prayer_reminder_deliveries to service_role;

create table if not exists public.adhkar_preferences(
  user_id uuid primary key references auth.users(id) on delete cascade,
  show_arabic boolean not null default true,
  show_transliteration boolean not null default true,
  show_translation boolean not null default true,
  show_benefit boolean not null default true,
  show_references boolean not null default true,
  arabic_size smallint not null default 30 check(arabic_size between 24 and 44),
  updated_at timestamptz not null default now()
);
alter table public.adhkar_preferences enable row level security;
drop policy if exists "Users read own Adhkar preferences" on public.adhkar_preferences;
drop policy if exists "Users insert own Adhkar preferences" on public.adhkar_preferences;
drop policy if exists "Users update own Adhkar preferences" on public.adhkar_preferences;
create policy "Users read own Adhkar preferences" on public.adhkar_preferences for select to authenticated using(auth.uid()=user_id);
create policy "Users insert own Adhkar preferences" on public.adhkar_preferences for insert to authenticated with check(auth.uid()=user_id);
create policy "Users update own Adhkar preferences" on public.adhkar_preferences for update to authenticated using(auth.uid()=user_id) with check(auth.uid()=user_id);
revoke all on public.adhkar_preferences from public,anon;
grant select,insert,update on public.adhkar_preferences to authenticated;
grant all on public.adhkar_preferences to service_role;

create or replace function private.is_superadmin()
returns boolean language sql stable security definer set search_path=''
as $function$
  select coalesce(auth.jwt()->'app_metadata'->>'role'='superadmin',false)
    or exists(select 1 from public.profiles p where p.id=(select auth.uid()) and p.role='superadmin');
$function$;
create or replace function private.is_superadmin_profile(p_user_id uuid)
returns boolean language sql stable security definer set search_path=''
as $function$
  select coalesce((select u.raw_app_meta_data->>'role'='superadmin' from auth.users u where u.id=p_user_id),false)
    or exists(select 1 from public.profiles p where p.id=p_user_id and p.role='superadmin');
$function$;
create or replace function private.is_admin_profile(p_user_id uuid)
returns boolean language sql stable security definer set search_path=''
as $function$
  select coalesce((select u.raw_app_meta_data->>'role' in ('admin','superadmin') from auth.users u where u.id=p_user_id),false)
    or exists(select 1 from public.profiles p where p.id=p_user_id and p.role in ('admin','superadmin'));
$function$;
revoke all on function private.is_superadmin() from public,anon;
revoke all on function private.is_superadmin_profile(uuid) from public,anon;
revoke all on function private.is_admin_profile(uuid) from public,anon;
grant execute on function private.is_superadmin() to authenticated,service_role;
grant execute on function private.is_superadmin_profile(uuid) to authenticated,service_role;
grant execute on function private.is_admin_profile(uuid) to authenticated,service_role;

create or replace function private.guard_profile_role_change()
returns trigger language plpgsql security definer set search_path=''
as $function$
begin
  if new.role='superadmin' then raise exception 'El rol de administrador principal está reservado.'; end if;
  if new.role='admin' and not private.is_superadmin() then raise exception 'Solo el administrador principal puede nombrar administradores.'; end if;
  if tg_op='INSERT' and new.role<>'member' and not private.is_admin() then raise exception 'Solo un administrador puede asignar roles.'; end if;
  if tg_op='UPDATE' and new.role is distinct from old.role then
    if private.is_superadmin_profile(old.id) then raise exception 'No se puede modificar el rol del administrador principal.'; end if;
    if not private.is_admin() then raise exception 'Solo un administrador puede cambiar roles.'; end if;
    if private.is_admin_profile(old.id) and not private.is_superadmin() then raise exception 'Solo el administrador principal puede modificar a otro administrador.'; end if;
  end if;
  if new.role not in ('member','reciter','imam','teacher','volunteer','admin')
     and not exists(select 1 from public.community_roles r where r.slug=new.role) then
    raise exception 'El rol seleccionado no existe.';
  end if;
  return new;
end;
$function$;

drop policy if exists "Admins manage profiles" on public.profiles;
drop policy if exists "admins manage profiles" on public.profiles;
drop policy if exists "admins manage permitted profiles" on public.profiles;
create policy "admins manage permitted profiles" on public.profiles for all to authenticated
using(private.is_admin() and not private.is_superadmin_profile(id) and (private.is_superadmin() or not private.is_admin_profile(id)))
with check(private.is_admin() and not private.is_superadmin_profile(id) and (private.is_superadmin() or not private.is_admin_profile(id)));
revoke update on public.profiles from authenticated;
grant update(first_name,last_name,display_name,display_name_ar,avatar_url,bio,preferred_language,updated_at)
on public.profiles to authenticated;

do $schedule$
begin
  if not exists(select 1 from cron.job where jobname='alsunnah-prayer-reminders-every-minute') then
    perform cron.schedule('alsunnah-prayer-reminders-every-minute','* * * * *',$job$
      select net.http_post(
        url := 'https://faqfipofrexhbyhycjfq.supabase.co/functions/v1/prayer-reminders',
        body := '{"mode":"process_prayer_reminders"}'::jsonb,
        headers := jsonb_build_object('Content-Type','application/json','Authorization','Bearer ' || (
          select decrypted_secret from vault.decrypted_secrets where name='push_cron_secret' limit 1
        )),
        timeout_milliseconds := 10000
      );
    $job$);
  end if;
end;
$schedule$;
