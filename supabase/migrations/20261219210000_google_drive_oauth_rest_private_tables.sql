create table if not exists public.google_drive_oauth_states (
 state text primary key,
 user_id uuid not null references auth.users(id) on delete cascade,
 provider text not null check(provider in ('google_drive_1','google_drive_2','google_drive_3','google_drive_4')),
 expires_at timestamptz not null,
 consumed_at timestamptz,
 created_at timestamptz not null default now()
);
create table if not exists public.google_drive_credentials (
 provider text primary key check(provider in ('google_drive_1','google_drive_2','google_drive_3','google_drive_4')),
 refresh_token_ciphertext text not null,
 refresh_token_iv text not null,
 scopes text[] not null default '{}',
 token_updated_at timestamptz not null default now()
);
alter table public.google_drive_oauth_states enable row level security;
alter table public.google_drive_credentials enable row level security;
revoke all on public.google_drive_oauth_states, public.google_drive_credentials from public, anon, authenticated;
grant all on public.google_drive_oauth_states, public.google_drive_credentials to service_role;
alter table public.external_storage_connections add column if not exists token_expires_at timestamptz;
