-- Protect the primary superadmin and all administrator accounts from direct
-- profile updates/deletes by ordinary administrators. The RPC keeps the same
-- authorization rules, and the trigger also protects the root's role field.
create or replace function private.is_superadmin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select
    coalesce(auth.jwt()->'app_metadata'->>'role' = 'superadmin', false)
    or exists (
      select 1 from public.profiles p
      where p.id = (select auth.uid()) and p.role = 'superadmin'
    );
$function$;

create or replace function private.is_superadmin_profile(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select
    coalesce((
      select u.raw_app_meta_data->>'role' = 'superadmin'
      from auth.users u where u.id = p_user_id
    ), false)
    or exists (
      select 1 from public.profiles p
      where p.id = p_user_id and p.role = 'superadmin'
    );
$function$;

create or replace function private.is_admin_profile(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $function$
  select
    coalesce((
      select u.raw_app_meta_data->>'role' in ('admin','superadmin')
      from auth.users u where u.id = p_user_id
    ), false)
    or exists (
      select 1 from public.profiles p
      where p.id = p_user_id and p.role in ('admin','superadmin')
    );
$function$;

revoke all on function private.is_superadmin() from public, anon;
revoke all on function private.is_superadmin_profile(uuid) from public, anon;
revoke all on function private.is_admin_profile(uuid) from public, anon;
grant execute on function private.is_superadmin() to authenticated, service_role;
grant execute on function private.is_superadmin_profile(uuid) to authenticated, service_role;
grant execute on function private.is_admin_profile(uuid) to authenticated, service_role;

create or replace function private.guard_profile_role_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
begin
  if new.role = 'superadmin' then
    raise exception 'El rol de administrador principal está reservado.';
  end if;

  if new.role = 'admin' and not private.is_superadmin() then
    raise exception 'Solo el administrador principal puede nombrar administradores.';
  end if;

  if tg_op = 'INSERT' and new.role <> 'member' and not private.is_admin() then
    raise exception 'Solo un administrador puede asignar roles.';
  end if;

  if tg_op = 'UPDATE' and new.role is distinct from old.role then
    if private.is_superadmin_profile(old.id) then
      raise exception 'No se puede modificar el rol del administrador principal.';
    end if;

    if not private.is_admin() then
      raise exception 'Solo un administrador puede cambiar roles.';
    end if;

    if private.is_admin_profile(old.id) and not private.is_superadmin() then
      raise exception 'Solo el administrador principal puede modificar a otro administrador.';
    end if;
  end if;

  if new.role not in ('member','reciter','imam','teacher','volunteer','admin')
     and not exists (
       select 1 from public.community_roles r where r.slug = new.role
     ) then
    raise exception 'El rol seleccionado no existe.';
  end if;

  return new;
end;
$function$;

drop policy if exists "admins manage profiles" on public.profiles;

create policy "admins manage permitted profiles"
on public.profiles
for all
to authenticated
using (
  private.is_admin()
  and not private.is_superadmin_profile(id)
  and (private.is_superadmin() or not private.is_admin_profile(id))
)
with check (
  private.is_admin()
  and not private.is_superadmin_profile(id)
  and (private.is_superadmin() or not private.is_admin_profile(id))
);


-- Let members edit safe profile fields, while role changes remain guarded by
-- the trigger and role-management RPC.
revoke update on public.profiles from authenticated;
grant update (first_name,last_name,display_name,display_name_ar,avatar_url,bio,preferred_language,updated_at)
on public.profiles to authenticated;
