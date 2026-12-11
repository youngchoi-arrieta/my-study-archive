-- =====================================================================
--  전기직 수련장 — /dashboard/suryeonjang
--  구드 「03_공부/전기직 수련장」의 catalog.csv 를 그대로 옮긴 자료 DB.
--
--  exam_files   파일 한 줄 = catalog.csv 한 줄. 구드 상대경로(path)가 키.
--               시험지·해답·분석 PDF는 storage 'exams'에 올리고 storage_path 를 채운다.
--               교재는 메타데이터만 (파일은 구드에 둔다).
--  storage 'exams' 비공개 버킷 — 로그인한 본인만, 서명 URL로 연다.
--
--  RLS: _new_table_template.sql 규칙대로 처음부터 켠다. 여러 번 실행해도 안전하다.
-- =====================================================================

create table if not exists public.exam_files (
  path          text primary key,               -- 수련장 기준 상대경로 (10_시험\JP_電験2種\1차_理論\…pdf)
  catalog_id    text,                           -- catalog.csv 의 id (F0001…) — 재생성되면 바뀔 수 있음
  section       text not null,                  -- 10_시험 | 20_원리 | 30_내 분석 | 90_보관
  exam          text,                           -- JP_電験2種, KR_5급기술고시 …
  slug          text,                           -- denken2, gosi … (앱 시험 slug와 맞춤)
  stage         text,                           -- 1차 | 2차 | 学科 …
  subject       text,                           -- 理論, 電力・管理, 전기자기학 …
  year          int,
  exam_date     text,                           -- YYYYMMDD (있을 때만)
  kind          text,                           -- 문제 | 해답 | 교재 | 분석 | 안내 | 자료 | 보관
  principles    text[] not null default '{}',   -- {P02,P03} — 과목 단위 매핑
  name          text not null,
  size_mb       numeric,
  note          text,
  storage_path  text,                           -- exams 버킷 경로 (올렸을 때만)
  uploaded_at   timestamptz,
  updated_at    timestamptz not null default now()
);
create index if not exists exam_files_exam_idx on public.exam_files (exam, subject, year);
create index if not exists exam_files_kind_idx on public.exam_files (kind);

alter table public.exam_files enable row level security;
drop policy if exists owner_all on public.exam_files;
create policy owner_all on public.exam_files for all to authenticated using (true) with check (true);

-- 비공개 버킷 'exams' — 파일 하나 최대 50MB
insert into storage.buckets (id, name, public, file_size_limit)
values ('exams', 'exams', false, 52428800)
on conflict (id) do update set public = false;

drop policy if exists owner_exams_objects on storage.objects;
create policy owner_exams_objects on storage.objects
  for all to authenticated
  using      (bucket_id = 'exams')
  with check (bucket_id = 'exams');

-- 확인 — 둘 다 0행이면 성공
select tablename from pg_tables
 where schemaname = 'public' and rowsecurity = false;
select id from storage.buckets where id = 'exams' and public = true;
