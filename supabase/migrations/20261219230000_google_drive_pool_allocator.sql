-- Safe single-copy Google Drive pool mirroring with transactional quota reservations.
alter table public.external_storage_connections
  add column if not exists reserved_bytes bigint not null default 0
    check (reserved_bytes >= 0);
alter table public.storage_mirror_files
  add column if not exists reservation_expires_at timestamptz,
  add column if not exists google_web_view_link text;
alter table public.storage_mirror_files drop constraint if exists storage_mirror_files_google_status_check;
alter table public.storage_mirror_files add constraint storage_mirror_files_google_status_check
  check (google_status in ('pending','uploading','uploaded','failed','not_applicable'));
create index if not exists storage_mirror_files_google_queue_idx
  on public.storage_mirror_files(google_status, created_at)
  where google_status in ('pending','failed');

create or replace function public.reserve_google_drive_storage(
  p_source_bucket text,p_source_object_name text,p_file_name text,p_mime_type text,
  p_size_bytes bigint,p_sha256 text,p_created_by uuid
) returns jsonb language plpgsql security definer set search_path = '' as $function$
declare
  v_file public.storage_mirror_files%rowtype;
  v_account record;
  v_provider text;
  v_previous_provider text;
  v_previous_file_id text;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'Solo el servicio de almacenamiento puede reservar espacio.'; end if;
  if p_source_bucket not in ('avatars','badge-images','community-media','forum-media','reciter-media')
     or p_source_object_name is null or length(p_source_object_name)>1024
     or p_source_object_name like '%..%' or p_size_bytes is null or p_size_bytes<0
     or p_sha256 is null or length(p_sha256)<>64 then raise exception 'Metadatos del archivo no válidos.'; end if;
  insert into public.storage_mirror_files(file_name,mime_type,size_bytes,sha256,source_bucket,source_object_name,google_status,microsoft_status,created_by)
  values(left(coalesce(p_file_name,'archivo'),255),p_mime_type,p_size_bytes,p_sha256,p_source_bucket,p_source_object_name,'pending','not_applicable',p_created_by)
  on conflict(source_bucket,source_object_name) do nothing;
  select * into v_file from public.storage_mirror_files
  where source_bucket=p_source_bucket and source_object_name=p_source_object_name for update;
  if v_file.google_status='uploaded' and v_file.sha256=p_sha256 then
    return jsonb_build_object('status','already_uploaded','provider',v_file.assigned_provider,'file_id',v_file.google_file_id);
  end if;
  if v_file.google_status='uploading' and v_file.reservation_expires_at>now() then
    return jsonb_build_object('status','in_progress','provider',v_file.assigned_provider);
  end if;
  v_previous_provider:=v_file.assigned_provider;v_previous_file_id:=v_file.google_file_id;
  if v_file.google_status='uploading' and v_file.reservation_expires_at<=now() and v_previous_provider is not null then
    update public.external_storage_connections set reserved_bytes=greatest(0,reserved_bytes-v_file.size_bytes),updated_at=now()
    where provider=v_previous_provider;
  end if;
  v_provider:=null;
  for v_account in
    select c.provider,c.remaining_bytes,c.reserved_bytes
    from public.external_storage_connections c
    where c.status='connected'
      and c.provider in ('google_drive_1','google_drive_2','google_drive_3','google_drive_4')
      and lower(coalesce(c.connected_account,''))<>'mohaosam95@gmail.com'
      and c.remaining_bytes is not null
      and c.remaining_bytes-greatest(0,c.reserved_bytes)>=p_size_bytes+10485760
    order by (c.remaining_bytes-greatest(0,c.reserved_bytes)) desc,c.provider
    for update skip locked
  loop
    v_provider:=v_account.provider;
    update public.external_storage_connections set reserved_bytes=reserved_bytes+p_size_bytes,updated_at=now() where provider=v_provider;
    exit;
  end loop;
  if v_provider is null then
    update public.storage_mirror_files set google_status='failed',
      last_error='No hay ninguna cuenta de Google Drive conectada con espacio suficiente y cuota comprobada.',
      reservation_expires_at=null,updated_at=now() where id=v_file.id;
    return jsonb_build_object('status','no_capacity');
  end if;
  update public.storage_mirror_files set file_name=left(coalesce(p_file_name,'archivo'),255),mime_type=p_mime_type,
    size_bytes=p_size_bytes,sha256=p_sha256,assigned_provider=v_provider,google_status='uploading',
    last_error=null,reservation_expires_at=now()+interval '30 minutes',
    created_by=coalesce(p_created_by,created_by),updated_at=now() where id=v_file.id;
  return jsonb_build_object('status','reserved','provider',v_provider,'previous_provider',v_previous_provider,
    'previous_file_id',v_previous_file_id,'same_drive_file',v_previous_provider=v_provider and v_previous_file_id is not null);
end;$function$;

create or replace function public.finish_google_drive_storage(
  p_source_bucket text,p_source_object_name text,p_provider text,p_size_bytes bigint,p_sha256 text,
  p_success boolean,p_google_file_id text default null,p_web_view_link text default null,
  p_total_bytes bigint default null,p_used_bytes bigint default null,p_error text default null
) returns void language plpgsql security definer set search_path = '' as $function$
declare v_file public.storage_mirror_files%rowtype;
begin
  if coalesce(auth.role(),'') <> 'service_role' then raise exception 'Solo el servicio de almacenamiento puede finalizar una reserva.'; end if;
  select * into v_file from public.storage_mirror_files
  where source_bucket=p_source_bucket and source_object_name=p_source_object_name for update;
  if not found then return; end if;
  update public.external_storage_connections set reserved_bytes=greatest(0,reserved_bytes-greatest(0,coalesce(p_size_bytes,0))),
    total_bytes=coalesce(p_total_bytes,total_bytes),used_bytes=coalesce(p_used_bytes,used_bytes),
    remaining_bytes=case when p_total_bytes is not null and p_used_bytes is not null then greatest(0,p_total_bytes-p_used_bytes) else remaining_bytes end,
    quota_state=case when p_total_bytes is not null and p_used_bytes is not null then 'Cuota consultada' else quota_state end,
    last_sync_at=now(),last_error=case when p_success then null else left(coalesce(p_error,'Error al guardar en Google Drive.'),1000) end,
    updated_at=now() where provider=p_provider;
  update public.storage_mirror_files set google_status=case when p_success then 'uploaded' else 'failed' end,
    google_file_id=case when p_success then p_google_file_id else google_file_id end,
    google_web_view_link=case when p_success then p_web_view_link else google_web_view_link end,
    sha256=case when p_success then p_sha256 else sha256 end,
    last_error=case when p_success then null else left(coalesce(p_error,'Error al guardar en Google Drive.'),1000) end,
    last_synced_at=case when p_success then now() else last_synced_at end,
    reservation_expires_at=null,updated_at=now() where id=v_file.id;
end;$function$;

revoke all on function public.reserve_google_drive_storage(text,text,text,text,bigint,text,uuid) from public,anon,authenticated;
revoke all on function public.finish_google_drive_storage(text,text,text,bigint,text,boolean,text,text,bigint,bigint,text) from public,anon,authenticated;
grant execute on function public.reserve_google_drive_storage(text,text,text,text,bigint,text,uuid) to service_role;
grant execute on function public.finish_google_drive_storage(text,text,text,bigint,text,boolean,text,text,bigint,bigint,text) to service_role;