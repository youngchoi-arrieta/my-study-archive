-- =====================================================================
--  오늘의 수련 1시간 — /dashboard/training
--
--  training_sessions   수련 한 회. items 에 그날 나온 문제를 그대로 적어 둔다.
--  training_marks      자기 평가 ○ △ ×. 문제(도전은 소문항)마다 회차별 한 줄.
--  training_solutions  도전 문제에 붙이는 내 풀이 (LaTeX 원문, 풀이 PDF 경로)
--
--  문제 내용은 코드(lib/training/cards.ts)에, 원문 PDF는 비공개 버킷 'exams'에 있다.
--  버킷과 그 정책은 suryeonjang_migration.sql 에서 이미 만들었으므로 여기서는 안 건드린다.
--  RLS: _new_table_template.sql 규칙대로. 여러 번 실행해도 안전하다.
-- =====================================================================

create table if not exists public.training_sessions (
  id           uuid primary key default gen_random_uuid(),
  items        jsonb not null,                      -- [{slot, card, parts, again}]
  started_at   timestamptz not null default now(),
  finished_at  timestamptz                          -- 비어 있으면 이어서 하는 중
);
alter table public.training_sessions enable row level security;
drop policy if exists owner_all on public.training_sessions;
create policy owner_all on public.training_sessions for all to authenticated using (true) with check (true);

create table if not exists public.training_marks (
  session_id  uuid not null references public.training_sessions(id) on delete cascade,
  card_id     text not null,
  part_id     text not null default '',             -- 도전 소문항 번호. 나머지 문제는 ''
  mark        text not null check (mark in ('o', 'd', 'x')),   -- ○ △ ×
  marked_at   timestamptz not null default now(),
  primary key (session_id, card_id, part_id)
);
alter table public.training_marks enable row level security;
drop policy if exists owner_all on public.training_marks;
create policy owner_all on public.training_marks for all to authenticated using (true) with check (true);

create table if not exists public.training_solutions (
  card_id     text primary key,
  latex       text not null default '',
  pdf_path    text,                                 -- exams 버킷 경로
  updated_at  timestamptz not null default now()
);
alter table public.training_solutions enable row level security;
drop policy if exists owner_all on public.training_solutions;
create policy owner_all on public.training_solutions for all to authenticated using (true) with check (true);

-- 확인 — 3행이 나오고 rowsecurity 가 모두 true 면 성공
select tablename, rowsecurity from pg_tables
 where schemaname = 'public' and tablename like 'training\_%' order by tablename;
