-- Community membership privacy, chat media, publication topics and automatic notifications.
alter table public.profiles
  add column if not exists member_sort_group smallint not null default 2
  check (member_sort_group between 0 and 2);

create table if not exists public.member_private_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  gender text not null default 'unspecified'
    check (gender in ('male','female','unspecified')),
  updated_at timestamptz not null default now()
);
alter table public.member_private_preferences enable row level security;
drop policy if exists "Members read own private preferences" on public.member_private_preferences;
drop policy if exists "Members insert own private preferences" on public.member_private_preferences;
drop policy if exists "Members update own private preferences" on public.member_private_preferences;
create policy "Members read own private preferences" on public.member_private_preferences
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Members insert own private preferences" on public.member_private_preferences
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Members update own private preferences" on public.member_private_preferences
  for update to authenticated using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);
revoke all on public.member_private_preferences from public, anon;
grant select, insert, update on public.member_private_preferences to authenticated;
grant all on public.member_private_preferences to service_role;

create or replace function private.sync_member_sort_group()
returns trigger language plpgsql security definer set search_path=''
as $function$
begin
  update public.profiles
  set member_sort_group = case new.gender
    when 'male' then 0
    when 'female' then 1
    else 2
  end
  where id = new.user_id;
  return new;
end;
$function$;
revoke all on function private.sync_member_sort_group() from public, anon, authenticated;
drop trigger if exists sync_member_sort_group on public.member_private_preferences;
create trigger sync_member_sort_group
  after insert or update of gender on public.member_private_preferences
  for each row execute function private.sync_member_sort_group();

insert into public.member_private_preferences(user_id,gender)
select p.id,'unspecified' from public.profiles p
on conflict(user_id) do nothing;

create or replace function private.can_upload_avatar(p_user_id uuid)
returns boolean language sql stable security definer set search_path=''
as $function$
  select p_user_id = (select auth.uid())
    and not exists (
      select 1 from public.member_private_preferences pref
      where pref.user_id = p_user_id and pref.gender = 'female'
    );
$function$;
revoke all on function private.can_upload_avatar(uuid) from public, anon;
grant execute on function private.can_upload_avatar(uuid) to authenticated;

create or replace function private.prevent_female_avatar_change()
returns trigger language plpgsql security definer set search_path=''
as $function$
begin
  if new.avatar_url is distinct from old.avatar_url
     and exists (
       select 1 from public.member_private_preferences pref
       where pref.user_id = new.id and pref.gender = 'female'
     ) then
    raise exception 'Los perfiles femeninos no pueden subir ni cambiar la fotografía.';
  end if;
  return new;
end;
$function$;
revoke all on function private.prevent_female_avatar_change() from public, anon, authenticated;
drop trigger if exists prevent_female_avatar_change on public.profiles;
create trigger prevent_female_avatar_change
  before update of avatar_url on public.profiles
  for each row execute function private.prevent_female_avatar_change();

drop policy if exists "Members upload their own avatar" on storage.objects;
drop policy if exists "Members update their own avatar" on storage.objects;
drop policy if exists "Members delete their own avatar" on storage.objects;
create policy "Members upload their own avatar"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and private.can_upload_avatar((select auth.uid()))
  );
create policy "Members update their own avatar"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and private.can_upload_avatar((select auth.uid()))
  )
  with check (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and private.can_upload_avatar((select auth.uid()))
  );
create policy "Members delete their own avatar"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and private.can_upload_avatar((select auth.uid()))
  );

alter table public.announcements
  add column if not exists topic text not null default 'General'
  check (char_length(btrim(topic)) between 2 and 60);

alter table public.forum_posts
  add column if not exists message_type text not null default 'text'
    check (message_type in ('text','audio','image','sticker')),
  add column if not exists attachment_path text,
  add column if not exists attachment_mime text,
  add column if not exists attachment_size bigint;
alter table public.forum_posts
  add constraint forum_posts_attachment_size_check
  check (attachment_size is null or attachment_size between 0 and 52428800);
alter table public.forum_posts
  add constraint forum_posts_attachment_consistency_check
  check (
    (message_type = 'text' and attachment_path is null)
    or (message_type in ('audio','image') and attachment_path is not null)
    or message_type = 'sticker'
  );

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values (
  'forum-media','forum-media',false,52428800,
  array['audio/webm','audio/ogg','audio/mp4','audio/mpeg','audio/wav',
        'image/jpeg','image/png','image/webp','image/gif']
)
on conflict(id) do update set
  public=false,
  file_size_limit=least(excluded.file_size_limit,52428800),
  allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "Members read forum chat media" on storage.objects;
drop policy if exists "Members upload own forum chat media" on storage.objects;
drop policy if exists "Members delete own forum chat media" on storage.objects;
create policy "Members read forum chat media"
  on storage.objects for select to authenticated
  using (bucket_id='forum-media');
create policy "Members upload own forum chat media"
  on storage.objects for insert to authenticated
  with check (
    bucket_id='forum-media'
    and (storage.foldername(name))[1]=(select auth.uid())::text
  );
create policy "Members delete own forum chat media"
  on storage.objects for delete to authenticated
  using (
    bucket_id='forum-media'
    and (storage.foldername(name))[1]=(select auth.uid())::text
  );

do $publication$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname='supabase_realtime'
      and schemaname='public' and tablename='forum_posts'
  ) then
    alter publication supabase_realtime add table public.forum_posts;
  end if;
end;
$publication$;

create or replace function private.enqueue_community_notification(
  p_title text, p_body text, p_author_id uuid default null,
  p_audience text default 'all'
)
returns uuid language plpgsql security definer set search_path=''
as $function$
declare
  v_targets uuid[] := '{}'::uuid[];
  v_id uuid;
begin
  if p_audience = 'selected' then
    select coalesce(array_agg(p.id), '{}'::uuid[]) into v_targets
    from public.profiles p
    where p.id is distinct from p_author_id;
  end if;

  insert into public.admin_notifications(
    title,body,scheduled_at,repeat_rule,active,created_by,timezone,
    repeat_interval,repeat_unit,audience,target_user_ids,next_run_at
  ) values (
    left(coalesce(p_title,'Aviso de la comunidad'),100),
    left(coalesce(p_body,'Hay novedades en la comunidad.'),1200),
    now(),'once',true,p_author_id,'Europe/Madrid',1,'day',
    p_audience, v_targets, now()
  ) returning id into v_id;
  return v_id;
end;
$function$;
revoke all on function private.enqueue_community_notification(text,text,uuid,text) from public, anon, authenticated;
grant execute on function private.enqueue_community_notification(text,text,uuid,text) to service_role;

create or replace function private.notify_new_forum_message()
returns trigger language plpgsql security definer set search_path=''
as $function$
declare v_title text; v_body text;
begin
  v_title := case new.message_type
    when 'audio' then 'Nuevo audio en el foro'
    when 'image' then 'Nueva imagen en el foro'
    when 'sticker' then 'Nuevo sticker en el foro'
    else 'Nuevo mensaje en el foro'
  end;
  v_body := case when char_length(btrim(coalesce(new.body,''))) > 0
    then left(new.body,180) else 'Hay un nuevo mensaje en el chat de la comunidad.' end;
  perform private.enqueue_community_notification(v_title,v_body,new.author_id,'selected');
  return new;
end;
$function$;
revoke all on function private.notify_new_forum_message() from public, anon, authenticated;
drop trigger if exists notify_new_forum_message on public.forum_posts;
create trigger notify_new_forum_message
  after insert on public.forum_posts
  for each row execute function private.notify_new_forum_message();

create or replace function private.notify_published_announcement()
returns trigger language plpgsql security definer set search_path=''
as $function$
begin
  if tg_op = 'INSERT' then
    if new.published then
      perform private.enqueue_community_notification(
        'Nuevo aviso: ' || new.title,left(new.body,180),new.created_by,'all'
      );
    end if;
  elsif tg_op = 'UPDATE' and new.published and old.published is distinct from true then
    perform private.enqueue_community_notification(
      'Nuevo aviso: ' || new.title,left(new.body,180),new.created_by,'all'
    );
  end if;
  return new;
end;
$function$;
revoke all on function private.notify_published_announcement() from public, anon, authenticated;
drop trigger if exists notify_published_announcement on public.announcements;
create trigger notify_published_announcement
  after insert or update of published on public.announcements
  for each row execute function private.notify_published_announcement();

create or replace function private.notify_new_event()
returns trigger language plpgsql security definer set search_path=''
as $function$
begin
  perform private.enqueue_community_notification(
    'Nuevo evento: ' || new.title,
    left(coalesce(new.description,new.location,'Se ha publicado un nuevo evento.'),180),
    new.created_by,
    'all'
  );
  return new;
end;
$function$;
revoke all on function private.notify_new_event() from public, anon, authenticated;
drop trigger if exists notify_new_event on public.events;
create trigger notify_new_event
  after insert on public.events
  for each row execute function private.notify_new_event();

create table if not exists public.monthly_attendance_winners (
  month_start date primary key,
  winner_user_id uuid references public.profiles(id) on delete set null,
  visit_count bigint not null default 0 check (visit_count >= 0),
  notification_id uuid references public.admin_notifications(id) on delete set null,
  created_at timestamptz not null default now()
);
alter table public.monthly_attendance_winners enable row level security;
revoke all on public.monthly_attendance_winners from public, anon, authenticated;
grant all on public.monthly_attendance_winners to service_role;

create or replace function private.publish_monthly_attendance_winner()
returns void language plpgsql security definer set search_path=''
as $function$
declare
  v_today date := (now() at time zone 'Europe/Madrid')::date;
  v_month_start date;
  v_previous_start date;
  v_winner_id uuid;
  v_winner_name text;
  v_count bigint := 0;
  v_notification_id uuid;
begin
  if extract(day from v_today) <> 1 then return; end if;
  v_month_start := date_trunc('month',v_today)::date;
  v_previous_start := (v_month_start - interval '1 month')::date;
  if exists(select 1 from public.monthly_attendance_winners where month_start=v_previous_start) then
    return;
  end if;

  select p.id,
    coalesce(nullif(p.display_name,''),nullif(p.first_name,''),'Miembro'),
    count(v.id)::bigint
  into v_winner_id,v_winner_name,v_count
  from public.visits v
  join public.profiles p on p.id=v.user_id
  where v.source='gps'
    and v.visited_at >= (v_previous_start::timestamp at time zone 'Europe/Madrid')
    and v.visited_at < (v_month_start::timestamp at time zone 'Europe/Madrid')
  group by p.id,p.display_name,p.first_name
  order by count(v.id) desc, coalesce(nullif(p.display_name,''),nullif(p.first_name,''),'Miembro') asc
  limit 1;

  insert into public.monthly_attendance_winners(month_start,winner_user_id,visit_count)
  values(v_previous_start,v_winner_id,coalesce(v_count,0))
  on conflict(month_start) do nothing;

  if v_winner_id is null then
    v_notification_id := private.enqueue_community_notification(
      'Podio mensual de accesos',
      'El mes pasado no hubo visitas GPS registradas, por lo que el podio quedó vacío.',
      null,'all'
    );
  else
    v_notification_id := private.enqueue_community_notification(
      'Ganador del podio mensual',
      'El primer puesto del podio de accesos de ' ||
        to_char(v_previous_start,'TMMonth YYYY') || ' es ' ||
        v_winner_name || ', con ' || v_count || ' visitas. ¡Enhorabuena!',
      null,'all'
    );
  end if;

  update public.monthly_attendance_winners
  set notification_id=v_notification_id
  where month_start=v_previous_start and notification_id is null;
end;
$function$;
revoke all on function private.publish_monthly_attendance_winner() from public, anon, authenticated;
grant execute on function private.publish_monthly_attendance_winner() to service_role;

do $schedule$
begin
  if not exists(select 1 from cron.job where jobname='alsunnah-monthly-attendance-winner') then
    perform cron.schedule(
      'alsunnah-monthly-attendance-winner',
      '5 0 * * *',
      $job$select private.publish_monthly_attendance_winner();$job$
    );
  end if;
end;
$schedule$;
