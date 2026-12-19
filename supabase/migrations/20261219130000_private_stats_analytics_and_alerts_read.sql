do $$
declare t text;
begin
 foreach t in array array['prayer_records','quran_ayah_reads','quran_reading_sessions','tasbih_actions','tasbih_daily_activity','tasbih_records','adhkar_progress','client_error_reports'] loop
  if to_regclass('public.'||t) is not null then
   execute format('alter table public.%I enable row level security',t);
   execute format('drop policy if exists %I on public.%I','private stats readers '||t,t);
   execute format('create policy %I on public.%I for select to authenticated using (private.is_superadmin() or exists (select 1 from public.admin_panel_access a where a.user_id=(select auth.uid()) and a.enabled=true))','private stats readers '||t,t);
  end if;
 end loop;
end $$;
create index if not exists prayer_records_date_idx on public.prayer_records(prayer_date);
create index if not exists quran_sessions_recorded_idx on public.quran_reading_sessions(recorded_at);
create index if not exists tasbih_actions_date_idx on public.tasbih_actions(activity_date);
create index if not exists member_access_logs_created_idx on public.member_access_logs(created_at desc);
create index if not exists client_error_reports_created_idx on public.client_error_reports(created_at desc);