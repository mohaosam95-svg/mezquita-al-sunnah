-- Reconocimientos pendientes de insignias: persistentes entre dispositivos y visibles solo para su destinatario.
create table if not exists public.member_badge_celebrations (
  id uuid primary key default gen_random_uuid(),
  member_id uuid not null references public.profiles(id) on delete cascade,
  badge_id uuid not null references public.community_badges(id) on delete cascade,
  assigned_by uuid not null references auth.users(id),
  message text not null default '',
  created_at timestamptz not null default now(),
  seen_at timestamptz
);

create index if not exists member_badge_celebrations_pending_idx
  on public.member_badge_celebrations(member_id, created_at)
  where seen_at is null;

alter table public.member_badge_celebrations enable row level security;
revoke all on public.member_badge_celebrations from anon;
grant select, insert, update on public.member_badge_celebrations to authenticated;

drop policy if exists "Members read own badge celebrations" on public.member_badge_celebrations;
create policy "Members read own badge celebrations"
  on public.member_badge_celebrations for select to authenticated
  using ((select auth.uid()) = member_id);

drop policy if exists "Admins create badge celebrations" on public.member_badge_celebrations;
create policy "Admins create badge celebrations"
  on public.member_badge_celebrations for insert to authenticated
  with check (private.is_admin() and (select auth.uid()) = assigned_by);

drop policy if exists "Members acknowledge own badge celebrations" on public.member_badge_celebrations;
create policy "Members acknowledge own badge celebrations"
  on public.member_badge_celebrations for update to authenticated
  using ((select auth.uid()) = member_id and seen_at is null)
  with check ((select auth.uid()) = member_id and seen_at is not null);

create or replace function private.guard_member_badge_celebration_update()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if old.seen_at is not null
     or new.seen_at is null
     or new.id is distinct from old.id
     or new.member_id is distinct from old.member_id
     or new.badge_id is distinct from old.badge_id
     or new.assigned_by is distinct from old.assigned_by
     or new.message is distinct from old.message
     or new.created_at is distinct from old.created_at then
    raise exception 'Solo se permite confirmar una vez el reconocimiento propio.';
  end if;
  return new;
end;
$$;

drop trigger if exists guard_member_badge_celebration_update on public.member_badge_celebrations;
create trigger guard_member_badge_celebration_update
  before update on public.member_badge_celebrations
  for each row execute function private.guard_member_badge_celebration_update();
