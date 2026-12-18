-- Community polls and compact, text-first media attachments for posts.
alter table public.announcements
  add column if not exists image_path text,
  add column if not exists image_alt text,
  add column if not exists image_mime text,
  add column if not exists image_size bigint;
alter table public.events
  add column if not exists image_path text,
  add column if not exists image_alt text,
  add column if not exists image_mime text,
  add column if not exists image_size bigint;

alter table public.announcements
  drop constraint if exists announcements_image_size_check,
  add constraint announcements_image_size_check
    check (image_size is null or image_size between 0 and 52428800);
alter table public.events
  drop constraint if exists events_image_size_check,
  add constraint events_image_size_check
    check (image_size is null or image_size between 0 and 52428800);

insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values ('community-media','community-media',true,52428800,
  array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set
  public=true,
  file_size_limit=52428800,
  allowed_mime_types=excluded.allowed_mime_types;

drop policy if exists "Community media is publicly readable" on storage.objects;
create policy "Community media is publicly readable"
  on storage.objects for select to public
  using (bucket_id='community-media');
drop policy if exists "Admins upload community media" on storage.objects;
create policy "Admins upload community media"
  on storage.objects for insert to authenticated
  with check (
    bucket_id='community-media'
    and private.is_admin()
    and (storage.foldername(name))[1]=(select auth.uid())::text
  );
drop policy if exists "Admins update own community media" on storage.objects;
create policy "Admins update own community media"
  on storage.objects for update to authenticated
  using (
    bucket_id='community-media'
    and private.is_admin()
    and (storage.foldername(name))[1]=(select auth.uid())::text
  )
  with check (
    bucket_id='community-media'
    and private.is_admin()
    and (storage.foldername(name))[1]=(select auth.uid())::text
  );
drop policy if exists "Admins delete own community media" on storage.objects;
create policy "Admins delete own community media"
  on storage.objects for delete to authenticated
  using (
    bucket_id='community-media'
    and private.is_admin()
    and (storage.foldername(name))[1]=(select auth.uid())::text
  );

create table if not exists public.community_polls (
  id uuid primary key default gen_random_uuid(),
  question text not null check (char_length(btrim(question)) between 3 and 240),
  description text,
  target_section text not null default 'forum'
    check (target_section in ('forum','announcements','both')),
  published boolean not null default true,
  active boolean not null default true,
  allow_multiple boolean not null default false,
  allow_change_vote boolean not null default false,
  anonymous boolean not null default true,
  show_results_before_vote boolean not null default false,
  starts_at timestamptz not null default now(),
  ends_at timestamptz,
  created_by uuid not null references auth.users(id) on delete restrict,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint community_polls_dates_check check (ends_at is null or ends_at > starts_at)
);
create index if not exists community_polls_visible_idx
  on public.community_polls(target_section,published,active,starts_at desc);
create index if not exists community_polls_creator_idx
  on public.community_polls(created_by,created_at desc);

create table if not exists public.community_poll_options (
  id uuid primary key default gen_random_uuid(),
  poll_id uuid not null references public.community_polls(id) on delete cascade,
  option_text text not null check (char_length(btrim(option_text)) between 1 and 180),
  sort_order smallint not null default 0,
  created_at timestamptz not null default now(),
  unique(poll_id,sort_order),
  unique(poll_id,option_text)
);
create index if not exists community_poll_options_poll_idx
  on public.community_poll_options(poll_id,sort_order);

create table if not exists public.community_poll_votes (
  poll_id uuid not null references public.community_polls(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  selected_option_ids uuid[] not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key(poll_id,user_id),
  constraint community_poll_votes_nonempty check (cardinality(selected_option_ids)>0)
);
create index if not exists community_poll_votes_poll_idx
  on public.community_poll_votes(poll_id);

alter table public.community_polls enable row level security;
alter table public.community_poll_options enable row level security;
alter table public.community_poll_votes enable row level security;

drop policy if exists "Members read published polls" on public.community_polls;
create policy "Members read published polls" on public.community_polls
  for select to authenticated using (published or private.is_admin());
drop policy if exists "Admins create polls" on public.community_polls;
create policy "Admins create polls" on public.community_polls
  for insert to authenticated with check (private.is_admin() and created_by=(select auth.uid()));
drop policy if exists "Admins update polls" on public.community_polls;
create policy "Admins update polls" on public.community_polls
  for update to authenticated using (private.is_admin()) with check (private.is_admin());
drop policy if exists "Admins delete polls" on public.community_polls;
create policy "Admins delete polls" on public.community_polls
  for delete to authenticated using (private.is_admin());

drop policy if exists "Members read options of visible polls" on public.community_poll_options;
create policy "Members read options of visible polls" on public.community_poll_options
  for select to authenticated using (
    exists(select 1 from public.community_polls p where p.id=poll_id and (p.published or private.is_admin()))
  );
drop policy if exists "Admins manage poll options" on public.community_poll_options;
create policy "Admins manage poll options" on public.community_poll_options
  for all to authenticated using (private.is_admin()) with check (private.is_admin());

drop policy if exists "Members read own poll votes" on public.community_poll_votes;
create policy "Members read own poll votes" on public.community_poll_votes
  for select to authenticated using (user_id=(select auth.uid()));
revoke insert,update,delete on public.community_poll_votes from anon,authenticated;

create or replace function public.cast_community_poll_vote(
  p_poll_id uuid,
  p_option_ids uuid[]
) returns void
language plpgsql
security definer
set search_path=''
as $function$
declare
  v_user uuid := auth.uid();
  v_poll public.community_polls%rowtype;
  v_existing boolean;
  v_option_count integer;
  v_distinct_count integer;
begin
  if v_user is null then raise exception 'Debes iniciar sesión para votar.'; end if;
  select * into v_poll from public.community_polls
    where id=p_poll_id and published and active
      and starts_at<=now() and (ends_at is null or ends_at>now())
    for update;
  if not found then raise exception 'Esta votación no está disponible.'; end if;
  if p_option_ids is null or cardinality(p_option_ids)=0 then
    raise exception 'Selecciona al menos una opción.';
  end if;
  if not v_poll.allow_multiple and cardinality(p_option_ids)<>1 then
    raise exception 'Esta votación solo permite una respuesta.';
  end if;
  select count(*),count(distinct selected.option_id) into v_option_count,v_distinct_count
    from unnest(p_option_ids) as selected(option_id);
  if v_option_count<>v_distinct_count then raise exception 'Has repetido una opción.'; end if;
  select count(*) into v_option_count from public.community_poll_options
    where poll_id=p_poll_id and id=any(p_option_ids);
  if v_option_count<>cardinality(p_option_ids) then
    raise exception 'Una de las opciones no pertenece a esta votación.';
  end if;
  select exists(select 1 from public.community_poll_votes
    where poll_id=p_poll_id and user_id=v_user) into v_existing;
  if v_existing and not v_poll.allow_change_vote then
    raise exception 'Ya has votado y esta votación no permite cambiar el voto.';
  end if;
  insert into public.community_poll_votes(poll_id,user_id,selected_option_ids)
    values(p_poll_id,v_user,p_option_ids)
  on conflict(poll_id,user_id) do update
    set selected_option_ids=excluded.selected_option_ids,updated_at=now();
end;
$function$;
revoke all on function public.cast_community_poll_vote(uuid,uuid[]) from public,anon;
grant execute on function public.cast_community_poll_vote(uuid,uuid[]) to authenticated;

create or replace function public.get_community_poll_results(p_poll_id uuid)
returns table(option_id uuid,option_text text,vote_count bigint,total_voters bigint)
language plpgsql
stable
security definer
set search_path=''
as $function$
declare
  v_user uuid := auth.uid();
  v_poll public.community_polls%rowtype;
  v_has_voted boolean;
begin
  if v_user is null then raise exception 'Debes iniciar sesión.'; end if;
  select * into v_poll from public.community_polls where id=p_poll_id and published;
  if not found then raise exception 'Votación no encontrada.'; end if;
  select exists(select 1 from public.community_poll_votes
    where poll_id=p_poll_id and user_id=v_user) into v_has_voted;
  if not (v_poll.show_results_before_vote or v_has_voted or private.is_admin() or not v_poll.active or (v_poll.ends_at is not null and v_poll.ends_at<=now())) then
    raise exception 'Los resultados estarán disponibles después de votar.';
  end if;
  return query
    select o.id,o.option_text,
      count(distinct v.user_id)::bigint,
      (select count(*)::bigint from public.community_poll_votes v2 where v2.poll_id=p_poll_id)
    from public.community_poll_options o
    left join public.community_poll_votes v
      on v.poll_id=o.poll_id and o.id=any(v.selected_option_ids)
    where o.poll_id=p_poll_id
    group by o.id,o.option_text,o.sort_order
    order by o.sort_order;
end;
$function$;
revoke all on function public.get_community_poll_results(uuid) from public,anon;
grant execute on function public.get_community_poll_results(uuid) to authenticated;

grant select on public.community_polls,public.community_poll_options,public.community_poll_votes to authenticated;

create or replace function public.get_community_poll_voters(p_poll_id uuid)
returns table(option_id uuid,option_text text,voter_name text)
language plpgsql
stable
security definer
set search_path=''
as $function$
declare v_poll public.community_polls%rowtype;
begin
  if auth.uid() is null or not private.is_admin() then
    raise exception 'Solo la administración puede consultar los nombres.';
  end if;
  select * into v_poll from public.community_polls where id=p_poll_id and published;
  if not found then raise exception 'Votación no encontrada.'; end if;
  if v_poll.anonymous then raise exception 'Esta votación es anónima.'; end if;
  return query
    select o.id,o.option_text,
      coalesce(nullif(btrim(concat_ws(' ',p.first_name,p.last_name)),''),p.display_name,'Miembro')
    from public.community_poll_votes v
    cross join lateral unnest(v.selected_option_ids) as selected(option_id)
    join public.community_poll_options o on o.id=selected.option_id and o.poll_id=p_poll_id
    left join public.profiles p on p.id=v.user_id
    where v.poll_id=p_poll_id
    order by o.sort_order,v.created_at;
end;
$function$;
revoke all on function public.get_community_poll_voters(uuid) from public,anon;
grant execute on function public.get_community_poll_voters(uuid) to authenticated;

grant select,insert,update,delete on public.community_polls,public.community_poll_options to authenticated;
