-- Practice progress for learnvisually.fun (project "learnvisually", Mumbai).
-- One row per finished set/test and one row per bookmark. Per-question results are NOT stored separately:
-- they are recomputed from the attempts (LVPCore.questionsFrom), so the two can never disagree.
-- Row Level Security is what protects this data: the key in practice/assets/cloud.js is public by design.

create table public.practice_attempts (
  user_id     uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  id          text        not null check (char_length(id) between 1 and 64),
  key         text        not null check (char_length(key) <= 200),
  title       text        not null check (char_length(title) <= 300),
  mode        text        check (char_length(mode) <= 40),
  started     timestamptz,
  finished    timestamptz not null,
  total       numeric     not null,
  max_marks   numeric     not null,
  right_n     integer     not null check (right_n >= 0),
  wrong_n     integer     not null check (wrong_n >= 0),
  skipped_n   integer     not null check (skipped_n >= 0),
  time_used   integer     not null default 0 check (time_used >= 0),
  peeked      integer     check (peeked >= 0),
  items       jsonb       not null check (jsonb_typeof(items) = 'array' and octet_length(items::text) <= 1000000),
  created_at  timestamptz not null default now(),
  primary key (user_id, id)
);

create table public.practice_bookmarks (
  user_id     uuid        not null default auth.uid() references auth.users (id) on delete cascade,
  question_id text        not null check (char_length(question_id) between 1 and 200),
  subject     text        not null check (char_length(subject) <= 60),
  topic       text        not null check (char_length(topic) <= 120),
  created_at  timestamptz not null default now(),
  primary key (user_id, question_id)
);

alter table public.practice_attempts  enable row level security;
alter table public.practice_bookmarks enable row level security;

-- Signed-out visitors get nothing; signed-in users can read, add and delete, never update.
revoke all on public.practice_attempts, public.practice_bookmarks from anon, authenticated;
grant select, insert, delete on public.practice_attempts, public.practice_bookmarks to authenticated;

create policy "read own attempts"   on public.practice_attempts  for select to authenticated using ((select auth.uid()) = user_id);
create policy "add own attempts"    on public.practice_attempts  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "delete own attempts" on public.practice_attempts  for delete to authenticated using ((select auth.uid()) = user_id);

create policy "read own bookmarks"   on public.practice_bookmarks for select to authenticated using ((select auth.uid()) = user_id);
create policy "add own bookmarks"    on public.practice_bookmarks for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "delete own bookmarks" on public.practice_bookmarks for delete to authenticated using ((select auth.uid()) = user_id);
