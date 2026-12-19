create or replace function public.can_mirror_storage_object(p_source_bucket text,p_source_object_name text,p_owner_id uuid)
returns boolean language sql stable security definer set search_path = '' as $function$
  select exists(select 1 from storage.objects o where o.bucket_id=p_source_bucket and o.name=p_source_object_name
    and coalesce(o.owner_id,o.owner::text)=p_owner_id::text and o.archived_at is null and coalesce(o.is_delete_marker,false)=false);
$function$;
create or replace function public.list_google_drive_pool_queue(p_limit integer default 20)
returns table(source_bucket text,source_object_name text,file_name text,mime_type text,size_bytes bigint,created_by uuid)
language sql stable security definer set search_path = '' as $function$
  select o.bucket_id,o.name,coalesce(o.metadata->>'name',nullif(regexp_replace(o.name,'^.*/',''),''),'archivo'),
    coalesce(o.metadata->>'mimetype','application/octet-stream'),
    case when o.metadata->>'size' ~ '^[0-9]+$' then (o.metadata->>'size')::bigint else 0 end,
    case when coalesce(o.owner_id,o.owner::text) ~* '^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$'
      then coalesce(o.owner_id,o.owner::text)::uuid else null end
  from storage.objects o left join public.storage_mirror_files m on m.source_bucket=o.bucket_id and m.source_object_name=o.name
  where o.bucket_id in ('avatars','badge-images','community-media','forum-media','reciter-media')
    and o.archived_at is null and coalesce(o.is_delete_marker,false)=false
    and (m.id is null or m.google_status in ('pending','failed') or (m.google_status='uploading' and m.reservation_expires_at<=now()))
  order by o.created_at asc limit greatest(1,least(coalesce(p_limit,20),100));
$function$;
revoke all on function public.can_mirror_storage_object(text,text,uuid) from public,anon,authenticated;
revoke all on function public.list_google_drive_pool_queue(integer) from public,anon,authenticated;
grant execute on function public.can_mirror_storage_object(text,text,uuid) to service_role;
grant execute on function public.list_google_drive_pool_queue(integer) to service_role;