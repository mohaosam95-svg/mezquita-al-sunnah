create or replace function public.get_private_stats_service_health()
returns table(job_name text, is_active boolean, last_run_at timestamptz, last_status text, last_message text)
language plpgsql security definer set search_path = ''
as $$
begin
 if auth.uid() is null or (
   not private.is_superadmin()
   and not exists(select 1 from public.admin_panel_access a where a.user_id=auth.uid() and a.enabled=true)
 ) then raise exception 'No autorizado para consultar el estado de servicios.'; end if;
 return query
 select j.jobname::text,j.active,d.start_time,d.status::text,left(coalesce(d.return_message,''),1200)
 from cron.job j
 left join lateral (select r.start_time,r.status,r.return_message from cron.job_run_details r where r.jobid=j.jobid order by r.start_time desc limit 1) d on true
 where j.jobname in ('alsunnah-push-every-minute','alsunnah-prayer-reminders-every-minute')
 order by j.jobname;
end $$;
revoke all on function public.get_private_stats_service_health() from public,anon;
grant execute on function public.get_private_stats_service_health() to authenticated;