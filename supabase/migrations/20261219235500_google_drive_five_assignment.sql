alter table public.storage_mirror_files drop constraint if exists storage_mirror_files_assigned_provider_check;
alter table public.storage_mirror_files add constraint storage_mirror_files_assigned_provider_check
check (assigned_provider is null or assigned_provider in ('google_drive_1','google_drive_2','google_drive_3','google_drive_4','google_drive_5'));