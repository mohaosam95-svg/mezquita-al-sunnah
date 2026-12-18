-- Keep the scheduled event reminder aligned with the event's recipient list.
create or replace function private.schedule_event_reminder()
returns trigger language plpgsql security definer set search_path=''
as $function$
declare
  v_due timestamptz;
  v_body text;
begin
  if tg_op='DELETE' then
    update public.admin_notifications
      set active=false,updated_at=now()
      where source_event_id=old.id;
    return old;
  end if;

  if new.starts_at<=now() then
    update public.admin_notifications
      set active=false,updated_at=now()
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
    1,'day',coalesce(new.audience,'all'),
    case when new.audience='selected' then coalesce(new.target_user_ids,'{}'::uuid[]) else '{}'::uuid[] end,
    v_due,'./?view=events&event='||new.id::text,new.id
  )
  on conflict (source_event_id) where source_event_id is not null
  do update set
    title=excluded.title,
    body=excluded.body,
    scheduled_at=excluded.scheduled_at,
    next_run_at=excluded.next_run_at,
    active=true,
    created_by=excluded.created_by,
    audience=excluded.audience,
    target_user_ids=excluded.target_user_ids,
    target_url=excluded.target_url,
    processing_until=null,
    updated_at=now();

  return new;
end;
$function$;

drop trigger if exists schedule_event_reminder on public.events;
create trigger schedule_event_reminder
  after insert or update of title,description,starts_at,location,audience,target_user_ids or delete
  on public.events for each row execute function private.schedule_event_reminder();
