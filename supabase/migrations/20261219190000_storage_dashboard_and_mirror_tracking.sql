-- Private storage dashboard and metadata for mirrored files.
create table if not exists public.external_storage_connections (
  provider text primary key check (provider in ('google_drive','microsoft_sharepoint')),
  status text not null default 'not_connected' check (status in ('not_connected','pending_authorization','connected','error','expired')),
  connected_account text,
  tenant_id text,
  site_id text,
  site_url text,
  drive_id text,
  total_bytes bigint check (total_bytes is null or total_bytes >= 0),
  used_bytes bigint check (used_bytes is null or used_bytes >= 0),
  remaining_bytes bigint check (remaining_bytes is null or remaining_bytes >= 0),
  quota_state text,
  last_sync_at timestamptz,
  last_error text,
  connected_at timestamptz,
  updated_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);
alter table public.external_storage_connections enable row level security;
grant select on public.external_storage_connections to authenticated;
drop policy if exists "private stats readers external storage connections" on public.external_storage_connections;
create policy "private stats readers external storage connections"
on public.external_storage_connections for select to authenticated
using (private.is_superadmin() or exists (
  select 1 from public.admin_panel_access a
  where a.user_id=(select auth.uid()) and a.enabled=true
));

create table if not exists public.storage_mirror_files (
  id uuid primary key default gen_random_uuid(),
  file_name text not null,
  mime_type text,
  size_bytes bigint not null default 0 check (size_bytes >= 0),
  sha256 text,
  source_bucket text,
  source_object_name text not null,
  google_file_id text,
  sharepoint_item_id text,
  google_status text not null default 'pending' check (google_status in ('pending','uploaded','failed','not_applicable')),
  microsoft_status text not null default 'pending' check (microsoft_status in ('pending','uploaded','failed','not_applicable')),
  last_error text,
  last_synced_at timestamptz,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(source_bucket,source_object_name)
);
create index if not exists storage_mirror_files_created_idx on public.storage_mirror_files(created_at desc);
create index if not exists storage_mirror_files_status_idx on public.storage_mirror_files(google_status,microsoft_status);
alter table public.storage_mirror_files enable row level security;
grant select on public.storage_mirror_files to authenticated;
drop policy if exists "private stats readers storage mirror files" on public.storage_mirror_files;
create policy "private stats readers storage mirror files"
on public.storage_mirror_files for select to authenticated
using (private.is_superadmin() or exists (
  select 1 from public.admin_panel_access a
  where a.user_id=(select auth.uid()) and a.enabled=true
));

create or replace function public.get_private_stats_storage_usage()
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $function$
declare
  v_database_bytes bigint;
  v_storage_bytes bigint;
  v_storage_objects bigint;
  v_buckets jsonb;
begin
  if auth.uid() is null or (
    not private.is_superadmin()
    and not exists (
      select 1 from public.admin_panel_access a
      where a.user_id=(select auth.uid()) and a.enabled=true
    )
  ) then
    raise exception 'No autorizado para consultar el almacenamiento.';
  end if;

  select pg_catalog.pg_database_size(current_database()) into v_database_bytes;
  select count(*)::bigint,
         coalesce(sum(case when o.metadata->>'size' ~ '^[0-9]+$'
                           then (o.metadata->>'size')::bigint else 0 end),0)::bigint
    into v_storage_objects,v_storage_bytes
  from storage.objects o
  where o.archived_at is null and coalesce(o.is_delete_marker,false)=false;

  select coalesce(jsonb_agg(jsonb_build_object(
    'bucket_id',b.id,
    'bucket_name',b.name,
    'object_count',x.object_count,
    'bytes',x.bytes
  ) order by b.name),'[]'::jsonb)
  into v_buckets
  from storage.buckets b
  left join lateral (
    select count(*)::bigint object_count,
           coalesce(sum(case when o.metadata->>'size' ~ '^[0-9]+$'
                             then (o.metadata->>'size')::bigint else 0 end),0)::bigint bytes
    from storage.objects o
    where o.bucket_id=b.id and o.archived_at is null
      and coalesce(o.is_delete_marker,false)=false
  ) x on true;

  return jsonb_build_object(
    'database_bytes',coalesce(v_database_bytes,0),
    'storage_bytes',coalesce(v_storage_bytes,0),
    'storage_object_count',coalesce(v_storage_objects,0),
    'buckets',v_buckets,
    'measured_at',now()
  );
end;
$function$;
revoke all on function public.get_private_stats_storage_usage() from public,anon;
grant execute on function public.get_private_stats_storage_usage() to authenticated;
