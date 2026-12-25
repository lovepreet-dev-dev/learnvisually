-- One row per user: chosen exam, daily goal, and the sets / tests that are not finished yet (so they can be continued on
-- another device). Finished work stays in practice_attempts; streaks and per-topic numbers are computed from it.
-- From now on each entry of practice_attempts.items also carries "a" (the answer given); items is jsonb, no change needed.

create table public.practice_profile (
  user_id     uuid        not null default auth.uid() primary key references auth.users (id) on delete cascade,
  exam        text        not null default 'gate' check (exam in ('gate', 'net', 'isro', 'bank')),
  daily_goal  integer     not null default 10 check (daily_goal between 1 and 200),
  settings_at timestamptz,
  resume      jsonb       not null default '{}'::jsonb check (jsonb_typeof(resume) = 'object' and octet_length(resume::text) <= 200000),
  updated_at  timestamptz not null default now()
);

alter table public.practice_profile enable row level security;

revoke all on public.practice_profile from anon, authenticated;
grant select, insert, update, delete on public.practice_profile to authenticated;

create policy "read own profile"   on public.practice_profile for select to authenticated using ((select auth.uid()) = user_id);
create policy "add own profile"    on public.practice_profile for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "change own profile" on public.practice_profile for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);
create policy "delete own profile" on public.practice_profile for delete to authenticated using ((select auth.uid()) = user_id);
