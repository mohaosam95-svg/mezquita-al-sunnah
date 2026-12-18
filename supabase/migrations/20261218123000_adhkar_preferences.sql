-- Per-account display preferences for the Adhkar reader.
create table public.adhkar_preferences (
  user_id uuid primary key references auth.users(id) on delete cascade,
  show_arabic boolean not null default true,
  show_transliteration boolean not null default true,
  show_translation boolean not null default true,
  show_benefit boolean not null default true,
  show_references boolean not null default true,
  arabic_size smallint not null default 30 check (arabic_size between 24 and 44),
  updated_at timestamptz not null default now()
);

alter table public.adhkar_preferences enable row level security;

create policy "Users read own Adhkar preferences"
on public.adhkar_preferences for select to authenticated
using (auth.uid() = user_id);

create policy "Users insert own Adhkar preferences"
on public.adhkar_preferences for insert to authenticated
with check (auth.uid() = user_id);

create policy "Users update own Adhkar preferences"
on public.adhkar_preferences for update to authenticated
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

revoke all on public.adhkar_preferences from public, anon;
grant select, insert, update on public.adhkar_preferences to authenticated;
grant all on public.adhkar_preferences to service_role;
