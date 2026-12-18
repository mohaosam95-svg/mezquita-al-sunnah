alter table public.community_polls
  add column if not exists linked_item_type text,
  add column if not exists linked_item_id uuid;

alter table public.community_polls
  drop constraint if exists community_polls_target_section_check,
  add constraint community_polls_target_section_check
    check (target_section in ('forum','announcements','events','both'));

alter table public.community_polls
  drop constraint if exists community_polls_linked_item_type_check,
  add constraint community_polls_linked_item_type_check
    check (linked_item_type is null or linked_item_type in ('forum','announcements','events')),
  drop constraint if exists community_polls_linked_item_pair_check,
  add constraint community_polls_linked_item_pair_check
    check ((linked_item_type is null and linked_item_id is null) or
           (linked_item_type is not null and linked_item_id is not null));

create unique index if not exists community_polls_one_attachment_per_item_idx
  on public.community_polls(linked_item_type,linked_item_id)
  where linked_item_id is not null;

create index if not exists community_polls_attachment_lookup_idx
  on public.community_polls(linked_item_type,linked_item_id,published)
  where linked_item_id is not null;