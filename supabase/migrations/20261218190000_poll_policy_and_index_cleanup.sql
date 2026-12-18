-- Avoid duplicate SELECT policies on poll options and index the user FK.
drop policy if exists "Admins manage poll options" on public.community_poll_options;
drop policy if exists "Admins insert poll options" on public.community_poll_options;
drop policy if exists "Admins update poll options" on public.community_poll_options;
drop policy if exists "Admins delete poll options" on public.community_poll_options;

create policy "Admins insert poll options"
  on public.community_poll_options for insert to authenticated
  with check (private.is_admin());
create policy "Admins update poll options"
  on public.community_poll_options for update to authenticated
  using (private.is_admin()) with check (private.is_admin());
create policy "Admins delete poll options"
  on public.community_poll_options for delete to authenticated
  using (private.is_admin());

drop index if exists public.community_poll_options_poll_idx;
drop index if exists public.community_poll_votes_poll_idx;
create index if not exists community_poll_votes_user_idx
  on public.community_poll_votes(user_id);
