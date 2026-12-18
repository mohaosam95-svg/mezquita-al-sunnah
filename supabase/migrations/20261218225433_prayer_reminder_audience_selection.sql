create table if not exists public.prayer_reminder_audience (
  id smallint primary key default 1 check (id = 1),
  audience text not null default 'all' check (audience in ('all','selected')),
  target_user_ids uuid[] not null default '{}'::uuid[],
  updated_by uuid references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  constraint prayer_reminder_audience_selected_has_members
    check (audience <> 'selected' or cardinality(target_user_ids) > 0)
);

alter table public.prayer_reminder_audience enable row level security;

grant select, insert, update on public.prayer_reminder_audience to authenticated;

drop policy if exists "Admins read prayer reminder audience" on public.prayer_reminder_audience;
create policy "Admins read prayer reminder audience"
on public.prayer_reminder_audience for select to authenticated
using (private.is_admin());

drop policy if exists "Admins insert prayer reminder audience" on public.prayer_reminder_audience;
create policy "Admins insert prayer reminder audience"
on public.prayer_reminder_audience for insert to authenticated
with check (private.is_admin());

drop policy if exists "Admins update prayer reminder audience" on public.prayer_reminder_audience;
create policy "Admins update prayer reminder audience"
on public.prayer_reminder_audience for update to authenticated
using (private.is_admin())
with check (private.is_admin());

insert into public.prayer_reminder_audience (id, audience, target_user_ids)
values (1, 'all', '{}'::uuid[])
on conflict (id) do nothing;
