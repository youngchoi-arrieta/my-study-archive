-- 병기고 스킬트리 — 아크리액터 · 장착 · 매뉴얼
-- -------------------------------------------------------------------
-- 비유
--   ⚛ 아크리액터 = 물리모델 (PCS 1차 지연, 배터리 SOC·열, 위층 MPC …)
--   🦾 슈트      = 기체 (SIL/MIL 실행 HTML) — 기존 arm_units
--   📘 매뉴얼    = 제1원리 노트 · 설계도 (리비전의 📐 칸 + 서가 노트)
-- 리액터 하나를 여러 슈트가 같이 쓴다 → 스킬트리에서 선으로 이어진다.
--
-- 실행: Supabase SQL Editor 에 통째로 붙여 넣고 Run. 여러 번 돌려도 안전.
-- 앞선 조건: armory_migration.sql · notes_migration.sql 이 이미 돌아가 있어야 함.
-- 맨 아래 확인 쿼리가 0행이면 성공.

-- 1) 아크리액터 -----------------------------------------------------------
create table if not exists public.arm_reactors (
  id          uuid primary key default gen_random_uuid(),
  code        text,                                   -- 'R1' … (비워도 됨)
  name        text not null,                          -- 예: PCS 1차 지연 응답
  physics     text,                                   -- 무엇을 어떻게 모델링하나 (한 줄)
  equations   text,                                   -- 핵심 식 · 가정 (여러 줄, 자유 형식)
  sort_order  int not null default 0,
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);
alter table public.arm_reactors enable row level security;
drop policy if exists owner_all on public.arm_reactors;
create policy owner_all on public.arm_reactors for all to authenticated using (true) with check (true);

-- 2) 장착 (슈트 ↔ 리액터, 여러 대 여러) ------------------------------------
create table if not exists public.arm_unit_reactors (
  unit_id     uuid not null references public.arm_units(id)    on delete cascade,
  reactor_id  uuid not null references public.arm_reactors(id) on delete cascade,
  primary key (unit_id, reactor_id)
);
create index if not exists arm_unit_reactors_reactor_idx on public.arm_unit_reactors (reactor_id);
alter table public.arm_unit_reactors enable row level security;
drop policy if exists owner_all on public.arm_unit_reactors;
create policy owner_all on public.arm_unit_reactors for all to authenticated using (true) with check (true);

-- 3) 리액터 매뉴얼 (리액터 ↔ 서가 노트) -------------------------------------
create table if not exists public.arm_reactor_notes (
  reactor_id  uuid not null references public.arm_reactors(id) on delete cascade,
  note_id     uuid not null references public.notes(id)        on delete cascade,
  primary key (reactor_id, note_id)
);
alter table public.arm_reactor_notes enable row level security;
drop policy if exists owner_all on public.arm_reactor_notes;
create policy owner_all on public.arm_reactor_notes for all to authenticated using (true) with check (true);

-- 4) 확인 — 0행이면 성공 ---------------------------------------------------
select tablename from pg_tables
 where schemaname = 'public' and rowsecurity = false
   and tablename in ('arm_reactors', 'arm_unit_reactors', 'arm_reactor_notes');
