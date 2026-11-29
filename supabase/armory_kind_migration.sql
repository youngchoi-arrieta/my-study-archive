-- 병기고 — 기체 종류 (슈트 / 훈련장)
-- -------------------------------------------------------------------
--   suit    = 슈트 (테스트베드) — 시나리오·판정 기준이 있어 무언가를 시험하거나 운전한다.  번호 Mk·X
--   trainer = 훈련장 (교재)    — 개념을 손으로 돌려 보며 이해하는 게 목적.               번호 T
-- Drive 02_실험실 의 10_기체 / 20_훈련장 구분과 같다.
-- 기존 기체는 전부 suit 로 시작한다. 훈련장으로 바꿀 기체는 앱의 기체 화면 → 제원 고치기 → 종류에서 고른다.
--
-- 실행: Supabase SQL Editor 에 통째로 붙여 넣고 Run. 여러 번 돌려도 안전.
-- 앞선 조건: armory_migration.sql 이 이미 돌아가 있어야 함.

alter table public.arm_units add column if not exists kind text not null default 'suit';

alter table public.arm_units drop constraint if exists arm_units_kind_chk;
alter table public.arm_units add constraint arm_units_kind_chk check (kind in ('suit', 'trainer'));

-- 확인: 종류별 기체 수
select kind, count(*) from public.arm_units group by kind order by kind;
