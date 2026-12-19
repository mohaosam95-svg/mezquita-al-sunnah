-- Model four personal Google Drive accounts as a logical storage pool.
alter table public.external_storage_connections
  drop constraint if exists external_storage_connections_provider_check;
update public.external_storage_connections
set provider='google_drive_1'
where provider in ('google_drive','google_drive_primary');
update public.external_storage_connections
set provider='google_drive_2'
where provider='google_drive_secondary';
delete from public.external_storage_connections
where provider='microsoft_sharepoint';
alter table public.external_storage_connections
  add constraint external_storage_connections_provider_check
  check (provider in ('google_drive_1','google_drive_2','google_drive_3','google_drive_4'));

alter table public.storage_mirror_files
  add column if not exists assigned_provider text,
  add column if not exists google_file_id text;
alter table public.storage_mirror_files
  drop constraint if exists storage_mirror_files_assigned_provider_check;
alter table public.storage_mirror_files
  add constraint storage_mirror_files_assigned_provider_check
  check (assigned_provider is null or assigned_provider in ('google_drive_1','google_drive_2','google_drive_3','google_drive_4'));

update public.storage_mirror_files
set assigned_provider=case
      when google_primary_status='uploaded' or google_status='uploaded' then 'google_drive_1'
      when google_secondary_status='uploaded' then 'google_drive_2'
      else assigned_provider
    end,
    google_status=case
      when google_primary_status='uploaded' or google_status='uploaded' or google_secondary_status='uploaded' then 'uploaded'
      when google_primary_status='failed' or google_status='failed' or google_secondary_status='failed' then 'failed'
      else 'pending'
    end
where assigned_provider is null;

create index if not exists storage_mirror_files_assigned_provider_idx
on public.storage_mirror_files(assigned_provider,created_at desc);
