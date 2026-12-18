-- Keep event read access governed by the recipient-aware SELECT policy.
-- Split administrator write permissions so the SELECT policy is not duplicated.
drop policy if exists "admins manage events" on public.events;

create policy "admins insert events"
  on public.events for insert to authenticated
  with check ((select private.is_admin()));

create policy "admins update events"
  on public.events for update to authenticated
  using ((select private.is_admin()))
  with check ((select private.is_admin()));

create policy "admins delete events"
  on public.events for delete to authenticated
  using ((select private.is_admin()));
