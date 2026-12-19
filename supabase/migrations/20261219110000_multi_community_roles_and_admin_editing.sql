create table if not exists public.community_member_roles (
  user_id uuid not null references public.profiles(id) on delete cascade,
  role_slug text not null,
  assigned_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  primary key (user_id, role_slug),
  constraint community_member_roles_slug_check check (role_slug ~ '^[a-z0-9][a-z0-9-]{0,39}$')
);
create index if not exists community_member_roles_slug_idx on public.community_member_roles(role_slug);
alter table public.community_member_roles enable row level security;
revoke all on public.community_member_roles from anon, authenticated;
grant select on public.community_member_roles to authenticated;
drop policy if exists "Members can view community roles" on public.community_member_roles;
create policy "Members can view community roles" on public.community_member_roles for select to authenticated using (true);

insert into public.community_member_roles(user_id, role_slug, assigned_by)
select p.id, case when p.role = 'reciter' then 'recitador' else p.role end, null
from public.profiles p
where p.role not in ('member','admin','superadmin')
  and not exists (select 1 from auth.users u where u.id=p.id and u.raw_app_meta_data->>'role'='superadmin')
on conflict (user_id, role_slug) do nothing;

create or replace function public.admin_set_member_roles(p_user_id uuid, p_roles text[])
returns boolean language plpgsql security definer set search_path = ''
as $function$
declare v_target_auth_role text; v_role text;
begin
  if auth.uid() is null then raise exception 'Debes iniciar sesión.'; end if;
  if not private.is_admin() then raise exception 'Solo un administrador puede cambiar roles.'; end if;
  if p_user_id is null or p_roles is null then raise exception 'Selecciona un miembro y una lista de roles.'; end if;
  select raw_app_meta_data->>'role' into v_target_auth_role from auth.users where id=p_user_id;
  if not found then raise exception 'No existe el miembro.'; end if;
  if v_target_auth_role='superadmin' then raise exception 'La cuenta del administrador principal está protegida.'; end if;
  if cardinality(p_roles)>12 then raise exception 'Demasiados roles seleccionados.'; end if;
  foreach v_role in array p_roles loop
    if v_role in ('admin','superadmin') then raise exception 'Los permisos administrativos están protegidos.';
    elsif v_role not in ('member','reciter','recitador','imam','teacher','volunteer')
      and not exists(select 1 from public.community_roles r where r.slug=v_role) then
      raise exception 'El rol % no existe.',v_role;
    end if;
  end loop;
  delete from public.community_member_roles where user_id=p_user_id;
  insert into public.community_member_roles(user_id,role_slug,assigned_by)
  select p_user_id, normalized_role, auth.uid()
  from (select distinct case when role_value='reciter' then 'recitador' else role_value end normalized_role
        from unnest(p_roles) as roles(role_value)) selected
  where normalized_role<>'member';
  return true;
end;
$function$;
revoke all on function public.admin_set_member_roles(uuid,text[]) from public,anon;
grant execute on function public.admin_set_member_roles(uuid,text[]) to authenticated;

create or replace function public.admin_set_superadmin_own_community_roles(p_roles text[])
returns boolean language plpgsql security definer set search_path = ''
as $function$
declare v_role text;
begin
  if auth.uid() is null or coalesce(auth.jwt()->'app_metadata'->>'role','')<>'superadmin' then
    raise exception 'Solo el administrador principal puede gestionar sus roles comunitarios.';
  end if;
  if p_roles is null or cardinality(p_roles)>12 then raise exception 'Selecciona una lista válida de roles.'; end if;
  foreach v_role in array p_roles loop
    if v_role in ('admin','superadmin') then raise exception 'Los permisos administrativos están protegidos.';
    elsif v_role not in ('member','reciter','recitador','imam','teacher','volunteer')
      and not exists(select 1 from public.community_roles r where r.slug=v_role) then
      raise exception 'El rol % no existe.',v_role;
    end if;
  end loop;
  delete from public.community_member_roles where user_id=auth.uid();
  insert into public.community_member_roles(user_id,role_slug,assigned_by)
  select auth.uid(), normalized_role, auth.uid()
  from (select distinct case when role_value='reciter' then 'recitador' else role_value end normalized_role
        from unnest(p_roles) as roles(role_value)) selected
  where normalized_role<>'member';
  return true;
end;
$function$;
revoke all on function public.admin_set_superadmin_own_community_roles(text[]) from public,anon;
grant execute on function public.admin_set_superadmin_own_community_roles(text[]) to authenticated;

delete from public.community_member_roles
where user_id in (select id from auth.users where raw_app_meta_data->>'role'='superadmin')
and role_slug in ('recitador','reciter');
