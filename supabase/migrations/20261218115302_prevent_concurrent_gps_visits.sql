-- Evita que dos peticiones GPS simultáneas registren visitas duplicadas
-- del mismo usuario dentro de la ventana obligatoria de dos horas.
create or replace function public.register_gps_visit(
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
  v_visit_id uuid;
  v_last_visit timestamptz;
begin
  if v_user_id is null then
    raise exception 'Debes iniciar sesión para registrar una visita.';
  end if;

  if p_latitude is null or p_longitude is null
     or p_latitude < -90 or p_latitude > 90
     or p_longitude < -180 or p_longitude > 180 then
    raise exception 'La ubicación recibida no es válida.';
  end if;

  if p_accuracy_m is null or p_accuracy_m < 0 or p_accuracy_m > 50 then
    raise exception 'La precisión GPS es insuficiente. Inténtalo de nuevo en un lugar abierto.';
  end if;

  v_distance_m := 6371000 * 2 * asin(
    sqrt(
      power(sin(radians(p_latitude - 38.7557089) / 2), 2) +
      cos(radians(38.7557089)) * cos(radians(p_latitude)) *
      power(sin(radians(p_longitude - (-3.3941322222222223)) / 2), 2)
    )
  );

  if v_distance_m > 100 then
    raise exception 'Estás fuera de la zona de registro. Acércate a la mezquita (distancia aproximada: % metros).',
      round(v_distance_m)::integer;
  end if;

  -- Serializa los registros de este usuario hasta terminar la transacción.
  -- Así, dos clics/peticiones paralelas no pueden saltarse el límite de 2 horas.
  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(v_user_id::text, 0)
  );

  select visited_at into v_last_visit
  from public.visits
  where user_id = v_user_id
    and source = 'gps'
    and visited_at > now() - interval '2 hours'
  order by visited_at desc
  limit 1;

  if v_last_visit is not null then
    raise exception 'Ya has registrado una visita recientemente. Podrás registrar otra después de que pasen dos horas.';
  end if;

  insert into public.visits (user_id, visited_at, session_key, source)
  values (v_user_id, now(), 'gps:' || gen_random_uuid()::text, 'gps')
  returning id into v_visit_id;

  return jsonb_build_object(
    'success', true,
    'visit_id', v_visit_id,
    'distance_m', round(v_distance_m)::integer,
    'visited_at', now()
  );
end;
$function$;
