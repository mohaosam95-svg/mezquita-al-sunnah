-- Allow women to remove an existing avatar, but never upload or replace one.
create or replace function private.prevent_female_avatar_change()
returns trigger language plpgsql security definer set search_path=''
as $function$
begin
  if new.avatar_url is distinct from old.avatar_url
     and new.avatar_url is not null
     and exists (
       select 1 from public.member_private_preferences pref
       where pref.user_id = new.id and pref.gender = 'female'
     ) then
    raise exception 'Los perfiles femeninos no pueden subir ni cambiar la fotografía.';
  end if;
  return new;
end;
$function$;
revoke all on function private.prevent_female_avatar_change() from public, anon, authenticated;

drop policy if exists "Members delete their own avatar" on storage.objects;
create policy "Members delete their own avatar"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'avatars'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
