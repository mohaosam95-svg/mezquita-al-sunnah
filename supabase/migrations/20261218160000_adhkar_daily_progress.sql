-- Adhkar counters are daily; each user's progress is reset by the Madrid calendar day.
alter table public.adhkar_progress add column if not exists progress_date date not null default current_date;
create index if not exists adhkar_progress_user_date_idx on public.adhkar_progress(user_id,progress_date);
