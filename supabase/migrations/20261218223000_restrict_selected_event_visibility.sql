-- Restrict selected events at the database layer, not only in the browser.
drop policy if exists "events readable to members" on public.events;
create policy "events readable to intended members"
  on public.events
  for select
  to authenticated
  using (
    audience = 'all'
    or (select auth.uid()) = any(target_user_ids)
    or (select private.is_admin())
  );
