-- Verify the single root administrator is anchored in immutable Auth app_metadata.
-- profiles.role is deliberately not rewritten: private.guard_profile_role_change()
-- protects the root identity and private.is_superadmin_profile() reads Auth metadata.

do $block$
declare
  v_root_count integer;
  v_root_profile_count integer;
begin
  select count(*) into v_root_count
  from auth.users
  where raw_app_meta_data ->> 'role' = 'superadmin';

  if v_root_count <> 1 then
    raise exception 'Se esperaba exactamente un superadministrador en Auth; encontrados: %', v_root_count;
  end if;

  select count(*) into v_root_profile_count
  from auth.users u
  join public.profiles p on p.id = u.id
  where u.raw_app_meta_data ->> 'role' = 'superadmin';

  if v_root_profile_count <> 1 then
    raise exception 'El superadministrador debe tener exactamente un perfil asociado; encontrados: %', v_root_profile_count;
  end if;
end;
$block$;
