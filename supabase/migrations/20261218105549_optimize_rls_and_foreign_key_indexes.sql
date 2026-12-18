-- Optimize own-row RLS policies and add indexes for foreign-key joins/cascades.
drop policy if exists "Users read own Adhkar preferences" on public.adhkar_preferences;
drop policy if exists "Users insert own Adhkar preferences" on public.adhkar_preferences;
drop policy if exists "Users update own Adhkar preferences" on public.adhkar_preferences;
create policy "Users read own Adhkar preferences" on public.adhkar_preferences for select to authenticated using ((select auth.uid())=user_id);
create policy "Users insert own Adhkar preferences" on public.adhkar_preferences for insert to authenticated with check ((select auth.uid())=user_id);
create policy "Users update own Adhkar preferences" on public.adhkar_preferences for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);

drop policy if exists "Users read own prayer notification settings" on public.prayer_notification_settings;
drop policy if exists "Users insert own prayer notification settings" on public.prayer_notification_settings;
drop policy if exists "Users update own prayer notification settings" on public.prayer_notification_settings;
create policy "Users read own prayer notification settings" on public.prayer_notification_settings for select to authenticated using ((select auth.uid())=user_id);
create policy "Users insert own prayer notification settings" on public.prayer_notification_settings for insert to authenticated with check ((select auth.uid())=user_id);
create policy "Users update own prayer notification settings" on public.prayer_notification_settings for update to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);

create index if not exists admin_logs_actor_id_idx on public.admin_logs(actor_id);
create index if not exists admin_notifications_created_by_idx on public.admin_notifications(created_by);
create index if not exists announcements_created_by_idx on public.announcements(created_by);
create index if not exists events_created_by_idx on public.events(created_by);
create index if not exists forum_posts_author_id_idx on public.forum_posts(author_id);
create index if not exists member_badges_assigned_by_idx on public.member_badges(assigned_by);
create index if not exists reciter_media_created_by_idx on public.reciter_media(created_by);
create index if not exists tasbih_actions_user_id_idx on public.tasbih_actions(user_id);
create index if not exists visits_recorded_by_idx on public.visits(recorded_by);
