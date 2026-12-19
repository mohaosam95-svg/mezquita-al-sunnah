-- The private statistics panel reads Quran reading sessions for the root administrator
-- and explicitly allowlisted panel readers. RLS remains the source of row-level access.
grant select on table public.quran_reading_sessions to authenticated;
