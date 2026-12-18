-- Permite al superadministrador cambiar su rol comunitario sin tocar su claim raíz.
-- El acceso de superadministrador permanece en app_metadata.role = 'superadmin'.
create or replace function public.admin_set_superadmin_own_community_role(p_role text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_is_root boolean;
  v_role_exists boolean;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión.';
  end if;

  v_is_root :=
    coalesce(auth.jwt()->'app_metadata'->>'role', '') = 'superadmin'
    or exists (
      select 1
      from public.profiles me
      where me.id = auth.uid()
        and me.role = 'superadmin'
    );

  if not v_is_root then
    raise exception 'Solo el administrador principal puede modificar su rol comunitario.';
  end if;

  if p_role is null or p_role in ('admin', 'superadmin') then
    raise exception 'El rol solicitado no está permitido.';
  end if;

  if p_role not in ('member', 'reciter', 'recitador', 'imam', 'teacher', 'volunteer') then
    select exists (
      select 1 from public.community_roles r where r.slug = p_role
    ) into v_role_exists;

    if not v_role_exists then
      raise exception 'El rol seleccionado no existe.';
    end if;
  end if;

  update public.profiles
  set role = p_role, updated_at = now()
  where id = auth.uid();

  if not found then
    raise exception 'No se encontró tu perfil.';
  end if;

  return true;
end;
$function$;

revoke all on function public.admin_set_superadmin_own_community_role(text) from public, anon;
grant execute on function public.admin_set_superadmin_own_community_role(text) to authenticated;
