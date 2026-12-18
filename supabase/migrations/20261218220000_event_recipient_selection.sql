-- Allow administrators to target community events to all members or selected members.
alter table public.events
  add column if not exists audience text not null default 'all',
  add column if not exists target_user_ids uuid[] not null default '{}'::uuid[];

alter table public.events
  drop constraint if exists events_audience_check;
alter table public.events
  add constraint events_audience_check
    check (audience in ('all','selected'));

-- Preserve the existing five-argument notification helper for other triggers.
-- This overload accepts an explicit recipient list for event notifications.
create or replace function private.enqueue_community_notification(
  p_title text,
  p_body text,
  p_author_id uuid default null,
  p_audience text default 'all',
  p_target_url text default './',
  p_target_user_ids uuid[] default null
) returns uuid
language plpgsql security definer set search_path=''
as $function$
declare
  v_targets uuid[] := '{}'::uuid[];
  v_id uuid;
begin
  if p_audience='selected' then
    if p_target_user_ids is null then
      select coalesce(array_agg(p.id),'{}'::uuid[]) into v_targets
      from public.profiles p
      where p.id is distinct from p_author_id;
    else
      select coalesce(array_agg(distinct p.id),'{}'::uuid[]) into v_targets
      from public.profiles p
      where p.id=any(p_target_user_ids)
        and p.id is distinct from p_author_id;
    end if;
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
revoke all on function private.enqueue_community_notification(text,text,uuid,text,text,uuid[]) from public,anon,authenticated;

create or replace function private.notify_new_event()
returns trigger language plpgsql security definer set search_path=''
as $function$
begin
  perform private.enqueue_community_notification(
    'Nuevo evento: '||new.title,
    left(coalesce(new.description,new.location,'Se ha publicado un nuevo evento.'),180),
    new.created_by,
    coalesce(new.audience,'all'),
    './?view=events&event='||new.id::text,
    case when new.audience='selected' then new.target_user_ids else null end
  );
  return new;
end;
$function$;
revoke all on function private.notify_new_event() from public,anon,authenticated;
drop trigger if exists notify_new_event on public.events;
create trigger notify_new_event
  after insert on public.events
  for each row execute function private.notify_new_event();
