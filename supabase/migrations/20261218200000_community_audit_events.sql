-- Automatic audit trail for successful database mutations.
-- Only column names and operation metadata are recorded; no message bodies,
-- profile values, tokens, emails, or other user content are copied to the log.

create or replace function public.capture_community_audit_event()
returns trigger
language plpgsql
security definer
set search_path = ''
as $function$
declare
  v_row jsonb;
  v_actor uuid;
  v_target uuid;
  v_changed jsonb := '[]'::jsonb;
begin
  if tg_op = 'DELETE' then
    v_row := to_jsonb(old);
  else
    v_row := to_jsonb(new);
  end if;

  v_actor := auth.uid();
  v_target := coalesce(
    nullif(v_row ->> 'id', ''),
    nullif(v_row ->> 'user_id', ''),
    nullif(v_row ->> 'poll_id', ''),
    nullif(v_row ->> 'event_id', ''),
    nullif(v_row ->> 'session_id', '')
  )::uuid;

  if tg_op = 'UPDATE' then
    select coalesce(jsonb_agg(n.key order by n.key), '[]'::jsonb)
      into v_changed
      from jsonb_each(v_row) as n
      join jsonb_each(to_jsonb(old)) as o on o.key = n.key
     where n.value is distinct from o.value;
  end if;

  insert into public.admin_logs(actor_id, action, target_type, target_id, details)
  values (
    v_actor,
    'db_' || lower(tg_op),
    tg_table_name,
    v_target,
    jsonb_build_object(
      'status', 'success',
      'operation', lower(tg_op),
      'table', tg_table_name,
      'changed_fields', v_changed,
      'source', 'database_trigger'
    )
  );

  if tg_op = 'DELETE' then return old; end if;
  return new;
end;
$function$;

revoke all on function public.capture_community_audit_event() from public, anon, authenticated;

do $block$
declare
  v_table text;
  v_tables text[] := array[
    'profiles',
    'visits',
    'prayer_records',
    'tasbih_records',
    'announcements',
    'events',
    'admin_notifications',
    'admin_notification_deliveries',
    'forum_posts',
    'community_roles',
    'community_badges',
    'member_badges',
    'member_private_preferences',
    'adhkar_progress',
    'notification_preferences',
    'prayer_notification_settings',
    'prayer_reminder_deliveries',
    'push_devices',
    'quran_ayah_reads',
    'quran_reading_sessions',
    'reciter_media',
    'tasbih_actions',
    'tasbih_daily_activity',
    'community_polls',
    'community_poll_options',
    'community_poll_votes'
  ];
begin
  foreach v_table in array v_tables loop
    execute format('drop trigger if exists als_audit_change on public.%I', v_table);
    execute format(
      'create trigger als_audit_change after insert or update or delete on public.%I for each row execute function public.capture_community_audit_event()',
      v_table
    );
  end loop;
end;
$block$;
