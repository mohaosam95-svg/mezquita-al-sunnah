-- The GPS attendance panel offers a weekly period; support it in the ranking RPC.
create or replace function public.get_attendance_podium(p_period text default 'all')
returns table(
  rank_position bigint,
  user_id uuid,
  display_name text,
  avatar_url text,
  visit_count bigint
)
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_start timestamptz;
begin
  if auth.uid() is null then
    raise exception 'Debes iniciar sesión.';
  end if;

  if p_period not in ('today', 'week', 'month', 'all') then
    raise exception 'Periodo no válido.';
  end if;

  v_start := case
    when p_period = 'today' then
      date_trunc('day', now() at time zone 'Europe/Madrid') at time zone 'Europe/Madrid'
    when p_period = 'week' then
      date_trunc('week', now() at time zone 'Europe/Madrid') at time zone 'Europe/Madrid'
    when p_period = 'month' then
      date_trunc('month', now() at time zone 'Europe/Madrid') at time zone 'Europe/Madrid'
    else '-infinity'::timestamptz
  end;

  return query
  with counts as (
    select v.user_id, count(*)::bigint total
    from public.visits v
    where v.source = 'gps'
      and v.visited_at >= v_start
    group by v.user_id
  ),
  scored as (
    select
      p.id,
      coalesce(nullif(p.display_name, ''), nullif(p.first_name, ''), 'Miembro') nm,
      p.avatar_url,
      coalesce(c.total, 0)::bigint total
    from public.profiles p
    left join counts c on c.user_id = p.id
  )
  select
    row_number() over(order by s.total desc, s.nm asc)::bigint,
    s.id,
    s.nm,
    s.avatar_url,
    s.total
  from scored s
  order by s.total desc, s.nm asc
  limit 100;
end;
$function$;

revoke all on function public.get_attendance_podium(text) from public, anon;
grant execute on function public.get_attendance_podium(text) to authenticated, service_role;
