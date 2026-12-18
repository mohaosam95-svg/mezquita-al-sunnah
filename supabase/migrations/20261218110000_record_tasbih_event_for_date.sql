-- Preserve the event's original Madrid date when an offline Tasbih queue is replayed.
create or replace function public.record_tasbih_event_for_date(
  p_event_id uuid,
  p_delta integer,
  p_dhikr text,
  p_activity_date date
)
returns integer
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_user_id uuid := auth.uid();
  v_today date := (now() at time zone 'Europe/Madrid')::date;
  v_total integer;
  v_inserted integer;
begin
  if v_user_id is null then
    raise exception 'Debes iniciar sesión.';
  end if;

  if p_event_id is null or p_delta is null or p_delta not in (-1, 1) then
    raise exception 'Registro de tasbih no válido.';
  end if;

  if p_activity_date is null
     or p_activity_date > v_today
     or p_activity_date < v_today - 365 then
    raise exception 'La fecha del registro de tasbih no es válida.';
  end if;

  insert into public.tasbih_actions(event_id, user_id, activity_date, delta, dhikr)
  values (
    p_event_id,
    v_user_id,
    p_activity_date,
    p_delta,
    left(coalesce(p_dhikr, ''), 160)
  )
  on conflict (event_id) do nothing;

  get diagnostics v_inserted = row_count;

  if v_inserted = 1 then
    insert into public.tasbih_daily_activity(
      user_id, activity_date, repetitions, updated_at
    )
    values (
      v_user_id, p_activity_date, greatest(0, p_delta), now()
    )
    on conflict (user_id, activity_date)
    do update set
      repetitions = greatest(
        0,
        public.tasbih_daily_activity.repetitions + p_delta
      ),
      updated_at = now();
  end if;

  select repetitions
    into v_total
    from public.tasbih_daily_activity
   where user_id = v_user_id
     and activity_date = p_activity_date;

  return coalesce(v_total, 0);
end;
$function$;

revoke all on function public.record_tasbih_event_for_date(uuid, integer, text, date)
  from public, anon;
grant execute on function public.record_tasbih_event_for_date(uuid, integer, text, date)
  to authenticated, service_role;
