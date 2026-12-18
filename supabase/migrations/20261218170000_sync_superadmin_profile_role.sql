-- Keep the profile role aligned with the immutable Auth app_metadata root role.
-- The root identity is selected by metadata, never by an email or hard-coded user id.

do $block$
declare
  v_root_count integer;
begin
  select count(*) into v_root_count
  from auth.users
  where raw_app_meta_data ->> 'role' = 'superadmin';

  if v_root_count <> 1 then
    raise exception 'Se esperaba exactamente un superadministrador en Auth; encontrados: %', v_root_count;
  end if;

  update public.profiles p
  set role = 'superadmin',
      updated_at = now()
  from auth.users u
  where u.id = p.id
    and u.raw_app_meta_data ->> 'role' = 'superadmin'
    and p.role is distinct from 'superadmin';

  if not exists (
    select 1
    from public.profiles p
    join auth.users u on u.id = p.id
    where u.raw_app_meta_data ->> 'role' = 'superadmin'
      and p.role = 'superadmin'
  ) then
    raise exception 'No se pudo sincronizar el rol del superadministrador en profiles.';
  end if;
end;
$block$;
