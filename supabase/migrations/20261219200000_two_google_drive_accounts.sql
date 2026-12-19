-- Replace the former Microsoft destination with two independent personal Google Drive accounts.
alter table public.external_storage_connections
  drop constraint if exists external_storage_connections_provider_check;
update public.external_storage_connections
set provider='google_drive_primary'
where provider='google_drive';
delete from public.external_storage_connections
where provider='microsoft_sharepoint';
alter table public.external_storage_connections
  add constraint external_storage_connections_provider_check
  check (provider in ('google_drive_primary','google_drive_secondary'));

alter table public.storage_mirror_files
  add column if not exists google_primary_file_id text,
  add column if not exists google_secondary_file_id text,
  add column if not exists google_primary_status text not null default 'pending'
    check (google_primary_status in ('pending','uploaded','failed','not_applicable')),
  add column if not exists google_secondary_status text not null default 'pending'
    check (google_secondary_status in ('pending','uploaded','failed','not_applicable'));

update public.storage_mirror_files
set google_primary_file_id=google_file_id,
    google_primary_status=google_status
where google_file_id is not null or google_status <> 'pending';

create index if not exists storage_mirror_files_google_dual_status_idx
on public.storage_mirror_files(google_primary_status,google_secondary_status);
