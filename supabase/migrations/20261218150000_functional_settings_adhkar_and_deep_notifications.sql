-- Functional prayer settings, individual adhkar progress, and deep-linked community reminders.
alter table public.prayer_notification_settings
  add column if not exists prayer_options jsonb not null default '{"Fajr":{"pre_alert":true,"on_time":true},"Shuruq":{"pre_alert":false,"on_time":false},"Dhuhr":{"pre_alert":true,"on_time":true},"Asr":{"pre_alert":true,"on_time":true},"Maghrib":{"pre_alert":true,"on_time":true},"Isha":{"pre_alert":true,"on_time":true}}'::jsonb,
  add column if not exists adhan_mode text not null default 'notification',
  add column if not exists adhan_volume smallint not null default 80,
  add column if not exists fajr_voice text not null default 'official';

alter table public.prayer_notification_settings
  drop constraint if exists prayer_notification_settings_adhan_mode_check,
  add constraint prayer_notification_settings_adhan_mode_check
    check (adhan_mode in ('full','short','notification')),
  drop constraint if exists prayer_notification_settings_adhan_volume_check,
  add constraint prayer_notification_settings_adhan_volume_check
    check (adhan_volume between 0 and 100),
  drop constraint if exists prayer_notification_settings_fajr_voice_check,
  add constraint prayer_notification_settings_fajr_voice_check
    check (fajr_voice in ('official','voice1','voice2','same'));

alter table public.prayer_reminder_deliveries
  drop constraint if exists prayer_reminder_deliveries_prayer_name_check,
  add constraint prayer_reminder_deliveries_prayer_name_check
    check (prayer_name in ('Fajr','Shuruq','Dhuhr','Asr','Maghrib','Isha'));

create table if not exists public.adhkar_progress (
  user_id uuid not null references auth.users(id) on delete cascade,
  category_id text not null,
  item_id text not null,
  count integer not null default 0 check (count >= 0),
  completed boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key(user_id,category_id,item_id)
);
alter table public.adhkar_progress enable row level security;
drop policy if exists "Users read own adhkar progress" on public.adhkar_progress;
create policy "Users read own adhkar progress" on public.adhkar_progress
  for select to authenticated using ((select auth.uid())=user_id);
drop policy if exists "Users insert own adhkar progress" on public.adhkar_progress;
create policy "Users insert own adhkar progress" on public.adhkar_progress
  for insert to authenticated with check ((select auth.uid())=user_id);
drop policy if exists "Users update own adhkar progress" on public.adhkar_progress;
create policy "Users update own adhkar progress" on public.adhkar_progress
  for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
drop policy if exists "Users delete own adhkar progress" on public.adhkar_progress;
create policy "Users delete own adhkar progress" on public.adhkar_progress
  for delete to authenticated using ((select auth.uid())=user_id);

alter table public.admin_notifications
  add column if not exists target_url text not null default './',
  add column if not exists source_event_id uuid references public.events(id) on delete set null;
create unique index if not exists admin_notifications_source_event_unique
  on public.admin_notifications(source_event_id) where source_event_id is not null;

create or replace function private.enqueue_community_notification(
  p_title text,
  p_body text,
  p_author_id uuid default null,
  p_audience text default 'all',
  p_target_url text default './'
) returns uuid
language plpgsql security definer set search_path=''
as $function$
declare v_targets uuid[] := '{}'::uuid[]; v_id uuid;
begin
  if p_audience='selected' then
    select coalesce(array_agg(p.id),'{}'::uuid[]) into v_targets
    from public.profiles p where p.id is distinct from p_author_id;
  end if;
  insert into public.admin_notifications(
    title,body,scheduled_at,repeat_rule,active,created_by,timezone,
    repeat_interval,repeat_unit,audience,target_user_ids,next_run_at,target_url
  ) values (
    left(coalesce(p_title,'Aviso de la comunidad'),100),
    left(coalesce(p_body,'Hay novedades en la comunidad.'),1200),
    now(),'once',true,p_author_id,'Europe/Madrid',1,'day',
    p_audience,v_targets,now(),left(coalesce(p_target_url,'./'),500)
  ) returning id into v_id;
  return v_id;
end;
$function$;
revoke all on function private.enqueue_community_notification(text,text,uuid,text,text) from public,anon,authenticated;

create or replace function private.notify_published_announcement()
returns trigger language plpgsql security definer set search_path=''
as $function$
begin
  if new.published and (tg_op='INSERT' or old.published is distinct from true) then
    perform private.enqueue_community_notification(
      'Nuevo aviso: '||new.title,left(new.body,180),new.created_by,'all',
      './?view=announcements&announcement='||new.id::text
    );
  end if;
  return new;
end;
$function$;

create or replace function private.notify_new_event()
returns trigger language plpgsql security definer set search_path=''
as $function$
begin
  perform private.enqueue_community_notification(
    'Nuevo evento: '||new.title,
    left(coalesce(new.description,new.location,'Se ha publicado un nuevo evento.'),180),
    new.created_by,'all','./?view=events&event='||new.id::text
  );
  return new;
end;
$function$;

create or replace function private.notify_new_forum_message()
returns trigger language plpgsql security definer set search_path=''
as $function$
declare v_title text; v_body text;
begin
  v_title:=case new.message_type
    when 'audio' then 'Nuevo audio en el foro'
    when 'image' then 'Nueva imagen en el foro'
    when 'sticker' then 'Nuevo sticker en el foro'
    else 'Nuevo mensaje en el foro' end;
  v_body:=case when char_length(btrim(coalesce(new.body,'')))>0
    then left(new.body,180) else 'Hay un nuevo mensaje en el chat de la comunidad.' end;
  perform private.enqueue_community_notification(
    v_title,v_body,new.author_id,'selected',
    './?view=community&message='||new.id::text
  );
  return new;
end;
$function$;

create or replace function private.schedule_event_reminder()
returns trigger language plpgsql security definer set search_path=''
as $function$
declare v_due timestamptz; v_body text;
begin
  if tg_op='DELETE' then
    update public.admin_notifications set active=false,updated_at=now()
    where source_event_id=old.id;
    return old;
  end if;
  if new.starts_at<=now() then
    update public.admin_notifications set active=false,updated_at=now()
    where source_event_id=new.id;
    return new;
  end if;
  v_due:=greatest(new.starts_at-interval '1 day',now());
  v_body:='Recuerda: mañana es '||new.title||'. '||
    coalesce(nullif(new.location,''),'')||
    case when nullif(new.description,'') is not null then ' · '||left(new.description,500) else '' end;
  insert into public.admin_notifications(
    title,body,scheduled_at,repeat_rule,active,created_by,timezone,
    repeat_interval,repeat_unit,audience,target_user_ids,next_run_at,
    target_url,source_event_id
  ) values (
    'Recordatorio: mañana hay un evento',
    left(v_body,1200),v_due,'once',true,new.created_by,'Europe/Madrid',
    1,'day','all','{}'::uuid[],v_due,
    './?view=events&event='||new.id::text,new.id
  )
  on conflict (source_event_id) where source_event_id is not null
  do update set
    title=excluded.title,body=excluded.body,scheduled_at=excluded.scheduled_at,
    next_run_at=excluded.next_run_at,active=true,created_by=excluded.created_by,
    target_url=excluded.target_url,processing_until=null,updated_at=now();
  return new;
end;
$function$;

drop trigger if exists schedule_event_reminder on public.events;
create trigger schedule_event_reminder
  after insert or update of title,description,starts_at,location or delete
  on public.events for each row execute function private.schedule_event_reminder();

-- Canonicalize the reciter role so the admin selector cannot confuse its aliases.
update public.profiles set role='recitador',updated_at=now() where role='reciter';
