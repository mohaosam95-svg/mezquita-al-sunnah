-- Keep the Google Drive refresh-token encryption key in Supabase Vault.
-- The random key is generated inside PostgreSQL and is never returned by this migration.
do $block$
begin
  if not exists (select 1 from vault.decrypted_secrets where name='google_drive_token_encryption_key') then
    perform vault.create_secret(
      encode(gen_random_bytes(32),'base64'),
      'google_drive_token_encryption_key',
      'AES-256-GCM key for encrypting Google Drive refresh tokens used by the Masjid Al-Sunnah storage pool.'
    );
  end if;
end
$block$;

create or replace function public.get_google_drive_encryption_key()
returns text language plpgsql security definer set search_path = '' as $function$
declare v_secret text;
begin
  if coalesce(auth.role(),'') <> 'service_role' then
    raise exception 'Solo el servicio de almacenamiento puede leer la clave de cifrado.';
  end if;
  select decrypted_secret into v_secret
  from vault.decrypted_secrets
  where name='google_drive_token_encryption_key'
  order by created_at desc limit 1;
  if v_secret is null or length(v_secret)=0 then
    raise exception 'No está disponible la clave de cifrado de Google Drive en Vault.';
  end if;
  return v_secret;
end;
$function$;
revoke all on function public.get_google_drive_encryption_key() from public,anon,authenticated;
grant execute on function public.get_google_drive_encryption_key() to service_role;