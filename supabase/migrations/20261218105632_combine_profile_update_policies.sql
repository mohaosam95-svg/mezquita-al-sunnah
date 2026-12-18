-- Keep one UPDATE policy for self-service and authorized admin profile edits.
drop policy if exists "admins manage permitted profiles" on public.profiles;
drop policy if exists "members update safe own profile" on public.profiles;
create policy "profiles update own or permitted admin targets"
on public.profiles for update to authenticated
using (
  (select auth.uid()) = id
  or (
    private.is_admin()
    and not private.is_superadmin_profile(id)
    and (private.is_superadmin() or not private.is_admin_profile(id))
  )
)
with check (
  (select auth.uid()) = id
  or (
    private.is_admin()
    and not private.is_superadmin_profile(id)
    and (private.is_superadmin() or not private.is_admin_profile(id))
  )
);
