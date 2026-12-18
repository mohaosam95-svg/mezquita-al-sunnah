-- Use Spanish month names in the monthly access podium announcement.
create or replace function private.publish_monthly_attendance_winner()
returns void language plpgsql security definer set search_path=''
as $function$
declare
  v_today date := (now() at time zone 'Europe/Madrid')::date;
  v_month_start date;
  v_previous_start date;
  v_month_label text;
  v_winner_id uuid;
  v_winner_name text;
  v_count bigint := 0;
  v_notification_id uuid;
begin
  if extract(day from v_today) <> 1 then return; end if;
  v_month_start := date_trunc('month',v_today)::date;
  v_previous_start := (v_month_start - interval '1 month')::date;
  if exists(select 1 from public.monthly_attendance_winners where month_start=v_previous_start) then
    return;
  end if;

  v_month_label := case extract(month from v_previous_start)
    when 1 then 'enero' when 2 then 'febrero' when 3 then 'marzo'
    when 4 then 'abril' when 5 then 'mayo' when 6 then 'junio'
    when 7 then 'julio' when 8 then 'agosto' when 9 then 'septiembre'
    when 10 then 'octubre' when 11 then 'noviembre' when 12 then 'diciembre'
  end;

  select p.id,
    coalesce(nullif(p.display_name,''),nullif(p.first_name,''),'Miembro'),
    count(v.id)::bigint
  into v_winner_id,v_winner_name,v_count
  from public.visits v
  join public.profiles p on p.id=v.user_id
  where v.source='gps'
    and v.visited_at >= (v_previous_start::timestamp at time zone 'Europe/Madrid')
    and v.visited_at < (v_month_start::timestamp at time zone 'Europe/Madrid')
  group by p.id,p.display_name,p.first_name
  order by count(v.id) desc, coalesce(nullif(p.display_name,''),nullif(p.first_name,''),'Miembro') asc
  limit 1;

  insert into public.monthly_attendance_winners(month_start,winner_user_id,visit_count)
  values(v_previous_start,v_winner_id,coalesce(v_count,0))
  on conflict(month_start) do nothing;

  if v_winner_id is null then
    v_notification_id := private.enqueue_community_notification(
      'Podio mensual de accesos',
      'En ' || v_month_label || ' no hubo visitas GPS registradas, por lo que el podio quedó vacío.',
      null,'all'
    );
  else
    v_notification_id := private.enqueue_community_notification(
      'Ganador del podio mensual',
      'El primer puesto del podio de accesos de ' ||
        v_month_label || ' de ' || extract(year from v_previous_start)::text ||
        ' es ' || v_winner_name || ', con ' || v_count || ' visitas. ¡Enhorabuena!',
      null,'all'
    );
  end if;

  update public.monthly_attendance_winners
  set notification_id=v_notification_id
  where month_start=v_previous_start and notification_id is null;
end;
$function$;
revoke all on function private.publish_monthly_attendance_winner() from public, anon, authenticated;
grant execute on function private.publish_monthly_attendance_winner() to service_role;
