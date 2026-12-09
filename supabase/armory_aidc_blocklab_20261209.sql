-- 병기고 — AIDC 800 MW 블록실험실 v0.5 입고 (2026-12-09)
-- -------------------------------------------------------------------
-- 하는 일: ① 기체 한 벌 등록 (이미 있으면 건너뜀) ② 리액터 장착 ③ 확인 표
-- 파일(HTML · zip)은 SQL로 못 올린다 → Run 뒤 /armory 에서 이 기체를 열고 리비전 v0.5 에 두 파일을 올린다.
--   입고 폴더: 다운로드\_병기고입고_2026-12-09\1_병기고_AIDC_800MW_블록실험실_v0.5
--
-- 계승(parent): 'AIDC 부하 지연예산' 기체 — 이름이 정확히 한 벌에 걸릴 때만 붙인다.
-- 장착 근거 = HTML 엔진 코드에서 식을 직접 확인한 것 [확인] / 자리만 같고 식이 다른 것 [추정]
--   R1 배터리 에너지 장부   emsRun: E −= B·Δt, SoC 20~80 % 창                     [확인]
--   R4 PCS 응동            b += (cmd − b)·Δt/τ, r(f) = |1 − e^(−jωTd)/(1+jωτ)|     [확인]
--   R9 통신 채널           지령이 Td 만큼 늦게 감 (nd 샘플 지연)                    [확인]
--   R6 V·f 형성원          독립운전 Δf' = 60/(2H·S)·(G + B − L), 가스·BESS 드룹       [확인]
--   R8 순부하 확률과정      부하 자리는 같지만 식은 OU 가 아니라 실측 노드 파형 × 작업 박자 [추정]
-- 장착 안 함: R2(셀) · R3(열화) · R5(dq 전류) · R7(계통 축약 — 이 판의 계통은 무한 모선)
--
-- 실행: SQL Editor 에 통째로 붙여 넣고 Run 한 번. 여러 번 돌려도 안전.

-- 1) 기체 등록 -----------------------------------------------------------
insert into public.arm_units (name, kind, family, status, summary, origin_project, standards, refs, parent_id, sort_order)
select
  'AIDC 800 MW 블록실험실',
  'suit',
  '부하',
  'building',
  '스토리라인 v0.5의 숫자를 다섯 계단(부하 바닥부터 → 수 초 스윙 × PMS → 100 ms가 지우는 대역 → 24시간 기준선 → Kill Switch · 재연계)으로 다시 세어 쟁점 표로 모으는 MIL',
  'AI DC EMS 사업협력 스토리라인 v0.5 검토 (800 MW 계통연계 · 150 MW/300 MWh BESS · 486 MW 독립운전)',
  'ERCOT SB 6 (Kill Switch) · NOGRR 282 (VRT/FRT) · LLWG 초안 ≤ 10 MW/5 s · 램프 ≤ 20~30 MW/분 · NERC CLO-001~003',
  'Choukse 외, Microsoft 2025 (AI 학습 부하 전력 진동) · Ko · Shim · Zhu 2025 (대역 분할 · SoC 편향) · 북미 5대 ISO AIDC 계통연계 요구사항 비교보고서 2026',
  (select id from public.arm_units where name ilike '%AIDC 부하 지연예산%'
     and (select count(*) from public.arm_units where name ilike '%AIDC 부하 지연예산%') = 1),
  coalesce((select max(sort_order) from public.arm_units), 0) + 1
where not exists (select 1 from public.arm_units where name = 'AIDC 800 MW 블록실험실');

-- 2) 리액터 장착 -----------------------------------------------------------
with plan(rcode) as (values ('R1'), ('R4'), ('R9'), ('R6'), ('R8'))   -- R8 [추정] — 빼려면 이 줄과 3)에서 지운다
insert into public.arm_unit_reactors (unit_id, reactor_id)
select u.id, r.id
from plan p
join public.arm_units    u on u.name = 'AIDC 800 MW 블록실험실'
join public.arm_reactors r on r.code = p.rcode
on conflict do nothing;

-- 3) 확인 (Run 결과로 보이는 표) ------------------------------------------------
select u.name as 기체, u.status as 상태,
       (select name from public.arm_units x where x.id = u.parent_id) as 계승,
       string_agg(r.code || ' ' || r.name, ' · ' order by r.code) as 장착_리액터
from public.arm_units u
left join public.arm_unit_reactors ur on ur.unit_id = u.id
left join public.arm_reactors r on r.id = ur.reactor_id
where u.name = 'AIDC 800 MW 블록실험실'
group by u.id, u.name, u.status, u.parent_id;
