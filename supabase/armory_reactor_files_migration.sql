-- 병기고 — 아크리액터에 파일 칸 (실체)
-- -------------------------------------------------------------------
-- 지금까지 리액터는 이름·식·노트 연결뿐이라, 실제 코드는 각 슈트 HTML 안에 따로 들어 있었다.
-- 리액터마다 세 칸을 둔다:
--   ▶ 모델 시험대 HTML  — 그 물리모델 하나만 떼어 돌려 보는 단독 실행본 (예: R1 충방전 지령 → SOC·한계)
--   📦 소스             — 공통 모듈 소스 zip
--   📐 노트             — 제1원리 노트 PDF
-- 파일은 기존 'armory' 버킷의 reactors/<리액터 id>/ 아래에 둔다 (버킷 정책은 armory_migration.sql 그대로).
--
-- 실행: Supabase SQL Editor 에 통째로 붙여 넣고 Run. 여러 번 돌려도 안전.
-- 앞선 조건: armory_reactor_migration.sql 이 이미 돌아가 있어야 함.

alter table public.arm_reactors
  add column if not exists html_path text, add column if not exists html_name text, add column if not exists html_size bigint,
  add column if not exists zip_path  text, add column if not exists zip_name  text, add column if not exists zip_size  bigint,
  add column if not exists note_path text, add column if not exists note_name text;

-- 확인: 리액터별 실체 유무 (처음엔 전부 비어 있음)
select code, name, html_name is not null as 시험대, zip_name is not null as 소스, note_name is not null as 노트
from public.arm_reactors order by code;
