-- Registro automático de asistencia dentro de los 30 minutos posteriores al adhan.
-- El identificador de sesión único evita registros duplicados por usuario/oración/día.
create or replace function public.register_adhan_attendance(
  p_prayer text,
  p_prayer_at timestamptz,
  p_latitude double precision,
  p_longitude double precision,
  p_accuracy_m double precision
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_distance_m double precision;
  v_session_key text;
  v_visit_id uuid;
begin
  if v_user_id is null then
    raise exception 'Debes iniciar sesión para registrar asistencia.';
  end if;
  if p_prayer not in ('Fajr','Dhuhr','Asr','Maghrib','Isha') then
    raise exception 'Oración no válida.';
  end if;
  if p_prayer_at is null or p_prayer_at > now() or p_prayer_at < now() - interval '30 minutes' then
    raise exception 'La ventana de asistencia de esta oración ya no está activa.';
  end if;
  if p_latitude is null or p_longitude is null
     or p_latitude < -90 or p_latitude > 90
     or p_longitude < -180 or p_longitude > 180 then
    raise exception 'La ubicación recibida no es válida.';
  end if;
  if p_accuracy_m is null or p_accuracy_m < 0 or p_accuracy_m > 50 then
    raise exception 'La precisión GPS es insuficiente. Se necesitan 50 metros o menos.';
  end if;

  v_distance_m := 6371000 * 2 * asin(
    sqrt(
      power(sin(radians(p_latitude - 38.7557089) / 2), 2) +
      cos(radians(38.7557089)) * cos(radians(p_latitude)) *
      power(sin(radians(p_longitude - (-3.3941322222222223)) / 2), 2)
    )
  );
  if v_distance_m > 100 then
    raise exception 'Estás fuera de la zona de asistencia de la mezquita (distancia aproximada: % metros).',
      round(v_distance_m)::integer;
  end if;

  v_session_key := 'adhan:' || to_char(p_prayer_at at time zone 'Europe/Madrid', 'YYYY-MM-DD') || ':' || p_prayer;
  insert into public.visits (user_id, visited_at, session_key, source)
  values (v_user_id, now(), v_session_key, 'gps')
  on conflict (user_id, session_key) where session_key is not null do nothing
  returning id into v_visit_id;

  if v_visit_id is null then
    return jsonb_build_object('success', false, 'already_registered', true, 'prayer', p_prayer);
  end if;
  return jsonb_build_object(
    'success', true, 'already_registered', false, 'visit_id', v_visit_id,
    'distance_m', round(v_distance_m)::integer, 'prayer', p_prayer, 'visited_at', now()
  );
end;
$function$;

revoke all on function public.register_adhan_attendance(text,timestamptz,double precision,double precision,double precision) from public;
grant execute on function public.register_adhan_attendance(text,timestamptz,double precision,double precision,double precision) to authenticated;
