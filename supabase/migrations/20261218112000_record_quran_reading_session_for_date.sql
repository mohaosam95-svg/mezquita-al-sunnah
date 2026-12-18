-- Preserve the time at which an offline Quran reading session was completed.
create or replace function public.record_quran_reading_session_for_date(
  p_session_id uuid,
  p_ayah_count integer,
  p_recorded_at timestamptz
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_inserted integer;
begin
  if v_user_id is null then
    raise exception 'Debes iniciar sesión.';
  end if;

  if p_session_id is null
     or p_ayah_count is null
     or p_ayah_count < 1
     or p_ayah_count > 6236 then
    raise exception 'Cantidad o identificador de lectura no válido.';
  end if;

  if p_recorded_at is null
     or p_recorded_at > now() + interval '5 minutes'
     or p_recorded_at < now() - interval '365 days' then
    raise exception 'La fecha de lectura no es válida.';
  end if;

  insert into public.quran_reading_sessions(
    user_id, session_id, ayah_count, recorded_at
  )
  values (
    v_user_id, p_session_id, p_ayah_count, p_recorded_at
  )
  on conflict (user_id, session_id) do nothing;

  get diagnostics v_inserted = row_count;
  return v_inserted = 1;
end;
$function$;

revoke all on function public.record_quran_reading_session_for_date(uuid, integer, timestamptz)
  from public, anon;
grant execute on function public.record_quran_reading_session_for_date(uuid, integer, timestamptz)
  to authenticated, service_role;
