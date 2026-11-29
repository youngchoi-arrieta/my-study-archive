'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { KIND_META, STATUS_META, familyColor } from '@/lib/constants-armory'
import { STAGE_META, filePath, latestRev, stageOf, type Reactor, type Unit } from '@/lib/armory'
import { ReactorGlyph, StDefs, StStyle, litOf, nameLines, q, type Focus } from './skill-bits'

// 스킬트리 — 원형 보기 (무게중심 배치)
// -------------------------------------------------------------------
//   ⚛  안쪽 원      코어 리액터 — 많은 기체가 같이 쓰는 기반 물리모델 (자동 선정, 아래 isCore)
//   ⚛  큰 원 위     나머지 리액터. 같이 장착되는 일이 많은 리액터끼리 이웃하게 순서를 정한다
//   🦾  원 안       기체 = 자기가 장착한 리액터들 위치의 평균(무게중심)
//                   → 리액터 하나 전용이면 그 리액터 바로 안쪽, 여럿이 같이 쓰면 중심 쪽
//                   (원 위 점들의 평균은 늘 원 안에 있고, 흩어진 리액터를 많이 쓸수록 중심에 가깝다)
//   아래 띠         🎓 훈련장 · 리액터를 장착하지 않은 기체
//   ━━ 시안 선      장착        ──▶ 주황 곡선  계승
//   같은 데이터면 늘 같은 그림 (난수 없음). 겹치는 배지는 서로 밀어내되 제자리 쪽으로 당긴다.

const BW = 118, BH = 42          // 기체 배지
const RR = 22                    // 리액터 반지름
const MX = 130, MT = 74          // 좌우 여백(리액터 이름표), 위 여백
const BAND_GAP = 56, BAND_ROW = BH + 14, BAND_COL = BW + 14
const RRC = 30                   // 코어 리액터 반지름 (크게)

// 코어 리액터 고르기: 장착 기체가 3벌 이상이고, 가장 많이 쓰이는 리액터의 55% 이상. 최대 4개.
// 리액터가 5개 미만이면 두 겹으로 나누지 않는다.
function pickCore(rs: Reactor[]): Set<string> {
  if (rs.length < 5) return new Set()
  const max = Math.max(...rs.map(r => r.unitIds.length))
  return new Set([...rs].filter(r => r.unitIds.length >= 3 && r.unitIds.length >= 0.55 * max)
    .sort((a, b) => b.unitIds.length - a.unitIds.length).slice(0, 4).map(r => r.id))
}

// 같이 장착되는 일이 많은 리액터끼리 붙여 세운다
//   탐욕법: 사슬의 양 끝 중 어느 쪽에든, 남은 리액터 중 그 끝과 가장 많이 겹치는 것을 붙인다
function orderReactors(rs: Reactor[]): Reactor[] {
  if (rs.length < 3) return rs
  const co = (a: Reactor, b: Reactor) => a.unitIds.filter(id => b.unitIds.includes(id)).length
  const left = [...rs].sort((a, b) => b.unitIds.length - a.unitIds.length || (a.code ?? a.name).localeCompare(b.code ?? b.name))
  const out = [left.shift()!]
  while (left.length) {
    let best = { i: 0, front: false, v: -1 }
    left.forEach((r, i) => {
      const vb = co(out[out.length - 1], r), vf = co(out[0], r)
      if (vb > best.v) best = { i, front: false, v: vb }
      if (vf > best.v) best = { i, front: true, v: vf }
    })
    const r = left.splice(best.i, 1)[0]
    if (best.front) out.unshift(r); else out.push(r)
  }
  return out
}

export default function SkillRing({ units, reactors, selected, onPickReactor }: {
  units: Unit[]
  reactors: Reactor[]
  selected: string | null
  onPickReactor: (id: string | null) => void
}) {
  const router = useRouter()
  const [hover, setHover] = useState<Focus>(null)

  const layout = useMemo(() => {
    const coreIds = pickCore(reactors)
    const core = orderReactors(reactors.filter(r => coreIds.has(r.id)))
    const outer = orderReactors(reactors.filter(r => !coreIds.has(r.id)))
    const ring = [...core, ...outer]
    const n = outer.length
    const RG = Math.min(390, Math.max(250, 200 + 17 * n + (core.length ? 40 : 0)))    // 바깥 원 반지름
    const RC = core.length > 1 ? RG * 0.2 : 0                                          // 코어 원 반지름 (하나면 정중앙)
    const W = 2 * (RG + RR + MX)
    const cx = W / 2, cy = MT + RG
    const rpos = new Map<string, { x: number; y: number; a: number; core: boolean }>()
    outer.forEach((r, k) => {
      const a = -Math.PI / 2 + (2 * Math.PI * k) / n
      rpos.set(r.id, { x: cx + RG * Math.cos(a), y: cy + RG * Math.sin(a), a, core: false })
    })
    core.forEach((r, k) => {
      const a = -Math.PI / 2 + (2 * Math.PI * k) / core.length + (core.length === 2 ? Math.PI / 2 : 0)
      rpos.set(r.id, { x: cx + RC * Math.cos(a), y: cy + RC * Math.sin(a), a, core: true })
    })

    // 원 안: 리액터를 장착한 슈트. 아래 띠: 훈련장 · 미장착
    const mounts = new Map(units.map(u => [u.id, ring.filter(r => r.unitIds.includes(u.id))]))
    const inner = units.filter(u => u.kind !== 'trainer' && mounts.get(u.id)!.length > 0)
    const free = units.filter(u => u.kind !== 'trainer' && mounts.get(u.id)!.length === 0)
    const trainers = units.filter(u => u.kind === 'trainer')

    // 무게중심의 방향은 그대로, 거리 d(0 = 중심, 1 = 원 위)만 0.15 ~ 0.77 로 옮긴다.
    // d^0.6 으로 늘리는 건 가운데에 다 몰리지 않고 원 안을 고르게 쓰려고 (순서는 보존)
    const target = new Map<string, { x: number; y: number }>()
    for (const u of inner) {
      const ms = mounts.get(u.id)!
      const mx = ms.reduce((s, r) => s + rpos.get(r.id)!.x - cx, 0) / ms.length
      const my = ms.reduce((s, r) => s + rpos.get(r.id)!.y - cy, 0) / ms.length
      const d = Math.hypot(mx, my) / RG
      const k = d < 1e-6 ? 0 : (0.15 + 0.62 * Math.pow(d, 0.6)) / d
      target.set(u.id, { x: cx + k * mx, y: cy + k * my })
    }
    // 같은 자리에 겹치는 것은 처음부터 작은 원으로 벌려 놓는다
    const pos = new Map<string, { x: number; y: number }>()
    const groups = new Map<string, Unit[]>()
    for (const u of inner) {
      const t = target.get(u.id)!
      const key = `${Math.round(t.x / 8)},${Math.round(t.y / 8)}`
      groups.set(key, [...(groups.get(key) ?? []), u])
    }
    for (const g of groups.values()) g.forEach((u, i) => {
      const t = target.get(u.id)!
      const a = (2 * Math.PI * i) / g.length
      const d = g.length > 1 ? 34 : 0
      pos.set(u.id, { x: t.x + d * Math.cos(a), y: t.y + d * Math.sin(a) })
    })
    // 밀어내기 + 제자리로 당기기 + 원 안에 가두기 + 코어 리액터(이름표 포함) 비켜 가기
    const ids = inner.map(u => u.id)
    const LIM = RG - RR - 36
    const HX = BW / 2 + RRC + 8, HY = BH / 2 + RRC + 18
    const cores = core.map(r => rpos.get(r.id)!)
    const outerPos = outer.map(r => rpos.get(r.id)!)
    const CD = RC + RRC + 28                       // 코어 원판 반지름 (안내 원과 같은 값)
    for (let it = 0; it < 260; it++) {
      for (let i = 0; i < ids.length; i++) for (let j = i + 1; j < ids.length; j++) {
        const a = pos.get(ids[i])!, b = pos.get(ids[j])!
        const ox = BW + 8 - Math.abs(a.x - b.x), oy = BH + 8 - Math.abs(a.y - b.y)
        if (ox <= 0 || oy <= 0) continue
        if (ox * 0.55 < oy) { const s = (a.x <= b.x ? -1 : 1) * ox / 2; a.x += s; b.x -= s }
        else { const s = (a.y <= b.y ? -1 : 1) * oy / 2; a.y += s; b.y -= s }
      }
      for (const id of ids) {
        const p = pos.get(id)!, t = target.get(id)!
        p.x += (t.x - p.x) * 0.03; p.y += (t.y - p.y) * 0.03
        const dx = p.x - cx, dy = p.y - cy, d = Math.hypot(dx, dy)
        if (d > LIM) { p.x = cx + dx * LIM / d; p.y = cy + dy * LIM / d }
        // 코어 원판은 비워 둔다 — 기체는 원판 가장자리 밖으로 (코어가 한가운데 핵처럼 보이게)
        if (cores.length) {
          const ex = p.x - cx, ey = p.y - cy
          // 배지 상자를 원판 반지름 방향으로 잰 반폭 (가로로 길어서 방향에 따라 다르다)
          const L = Math.hypot(ex, ey) || 1
          const half = Math.abs(ex / L) * BW / 2 + Math.abs(ey / L) * BH / 2
          const need = CD + half
          if (L < need) { const ux = L > 1 ? ex / L : 0, uy = L > 1 ? ey / L : 1; p.x = cx + ux * need; p.y = cy + uy * need }
        }
        for (const c of [...cores, ...outerPos]) {   // 리액터 상자(아래로 이름표 몫만큼 길게) 밖으로
          const big = c.core, hx = big ? HX : BW / 2 + RR + 8, hy = big ? HY : BH / 2 + RR + 14
          const ccy = c.y + 10
          const ox = hx - Math.abs(p.x - c.x), oy = hy - Math.abs(p.y - ccy)
          if (ox <= 0 || oy <= 0) continue
          if (ox < oy) p.x += (p.x >= c.x ? 1 : -1) * ox
          else p.y += (p.y >= ccy ? 1 : -1) * oy
        }
      }
    }

    // 아래 띠
    const perRow = Math.max(3, Math.floor((W - 2 * 40) / BAND_COL))
    let y = cy + RG + RR + 44 + BAND_GAP
    const bands: { label: string; trainer: boolean; y: number; h: number }[] = []
    for (const [label, list, trainer] of [
      ['⚛ 리액터 미장착', free, false], [`${KIND_META.trainer.icon} 훈련장`, trainers, true],
    ] as [string, Unit[], boolean][]) {
      if (!list.length) continue
      const rows = Math.ceil(list.length / perRow)
      const top = y
      list.forEach((u, i) => {
        const c = i % perRow, r = Math.floor(i / perRow)
        const inRow = Math.min(perRow, list.length - r * perRow)
        const x0 = cx - (inRow * BAND_COL - 14) / 2
        pos.set(u.id, { x: x0 + c * BAND_COL + BW / 2, y: top + 30 + r * BAND_ROW + BH / 2 })
      })
      const h = 30 + rows * BAND_ROW + 4
      bands.push({ label, trainer, y: top, h })
      y = top + h + 14
    }
    const H = Math.max(y, cy + RG + RR + 50) + 10
    return { ring, rpos, pos, bands, W, H, cx, cy, RG, RC, CD, hasCore: core.length > 0 }
  }, [units, reactors])

  const lit = useMemo(() => litOf(hover ?? (selected ? { kind: 'reactor', id: selected } : null), units, reactors),
    [hover, selected, units, reactors])

  if (!units.length) return <p className="text-sm text-gray-500 py-10 text-center">아직 기체가 없어요.</p>
  const { ring, rpos, pos, bands, W, H, cx, cy, RG, RC, CD, hasCore } = layout

  return (
    <div className="space-y-2">
      <div className="rounded-2xl border border-cyan-900/40 bg-[radial-gradient(circle_at_50%_40%,_#07202a_0%,_#030712_60%)] overflow-hidden">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ maxWidth: W }} className="block mx-auto select-none h-auto"
          role="img" aria-label="병기고 스킬트리 — 원형 보기">
          <StDefs />
          <rect width={W} height={H} fill="url(#st-grid)" />

          {/* 안내 원: 바깥 = 전용, 안쪽 = 공유 · 코어 */}
          <circle cx={cx} cy={cy} r={RG} fill="none" stroke="#22d3ee" strokeOpacity={0.18} strokeWidth={1.2} />
          {hasCore ? (
            <g>
              <circle cx={cx} cy={cy} r={q(CD)} fill="url(#arc-core)" opacity={0.12} />
              <circle cx={cx} cy={cy} r={q(CD)} fill="none" stroke="#67e8f9" strokeOpacity={0.3} strokeDasharray="2 5" />
              {RC > 0 && <circle cx={cx} cy={cy} r={q(RC)} fill="none" stroke="#67e8f9" strokeOpacity={0.35} strokeWidth={1.4} />}
              <text x={cx} y={q(cy - CD + 13)} fontSize={9} fontWeight={700} textAnchor="middle" fill="#22d3ee" letterSpacing={4}>CORE</text>
            </g>
          ) : (
            <g>
              <circle cx={cx} cy={cy} r={RG * 0.42} fill="#22d3ee" fillOpacity={0.025} stroke="#22d3ee" strokeOpacity={0.12} strokeDasharray="3 6" />
              <text x={cx} y={q(cy - RG * 0.42 + 14)} fontSize={9.5} textAnchor="middle" fill="#155e75" letterSpacing={2}>공유 많음</text>
            </g>
          )}

          {/* 장착 선: 리액터 → 기체, 가운데 쪽으로 살짝 휜다 */}
          {ring.flatMap(r => r.unitIds.filter(id => pos.has(id)).map(id => {
            const a = rpos.get(r.id)!, b = pos.get(id)!
            const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2
            const kx = mx + (cx - mx) * 0.18, ky = my + (cy - my) * 0.18
            const on = lit ? lit.r.has(r.id) && lit.u.has(id) : false
            return (
              <path key={`${r.id}-${id}`} d={`M${q(a.x)},${q(a.y)} Q${q(kx)},${q(ky)} ${q(b.x)},${q(b.y)}`}
                fill="none" stroke="#22d3ee" strokeWidth={on ? 2.2 : 1.1}
                strokeOpacity={lit ? (on ? 0.95 : 0.05) : 0.3}
                strokeDasharray={on ? '6 5' : undefined} className={on ? 'st-flow' : undefined}
                filter={on ? 'url(#st-glow)' : undefined} />
            )
          }))}

          {/* 아래 띠 */}
          {bands.map(b => (
            <g key={b.label}>
              <rect x={30} y={b.y} width={W - 60} height={b.h} rx={b.trainer ? 24 : 12}
                fill={b.trainer ? KIND_META.trainer.color : '#6B7280'} fillOpacity={0.03}
                stroke={b.trainer ? KIND_META.trainer.color : '#6B7280'} strokeOpacity={0.25} strokeDasharray={b.trainer ? '2 5' : undefined} />
              <text x={44} y={b.y + 19} fontSize={11} fontWeight={700} letterSpacing={1} fill={b.trainer ? KIND_META.trainer.color : '#6B7280'}>
                {b.label}
                {b.trainer && <tspan fontWeight={400} fill="#6B7280" letterSpacing={0}>{`  ${KIND_META.trainer.hint}`}</tspan>}
              </text>
            </g>
          ))}

          {/* 계승 */}
          {units.filter(u => u.parent_id && pos.has(u.parent_id) && pos.has(u.id)).map(u => {
            const a = pos.get(u.parent_id!)!, b = pos.get(u.id)!
            // 배지 테두리에서 끝나게: 중심 사이 선분을 상자 경계에서 자른다
            const cut = (p: { x: number; y: number }, o: { x: number; y: number }) => {
              const dx = o.x - p.x, dy = o.y - p.y
              const t = Math.min(Math.abs((BW / 2 + 3) / (dx || 1e-6)), Math.abs((BH / 2 + 3) / (dy || 1e-6)), 1)
              return { x: p.x + dx * t, y: p.y + dy * t }
            }
            const s = cut(a, b), e = cut(b, a)
            const mx = (s.x + e.x) / 2 - (e.y - s.y) * 0.15, my = (s.y + e.y) / 2 + (e.x - s.x) * 0.15
            const off = lit && !(lit.u.has(u.id) && lit.u.has(u.parent_id!))
            return <path key={'e' + u.id} d={`M${q(s.x)},${q(s.y)} Q${q(mx)},${q(my)} ${q(e.x)},${q(e.y)}`}
              fill="none" stroke="#F0997B" strokeWidth={1.6} strokeOpacity={off ? 0.1 : lit ? 0.95 : 0.55} markerEnd="url(#st-arrow)" />
          })}

          {/* 아크리액터 — 이름표는 원 바깥쪽으로 */}
          {ring.map(r => {
            const p = rpos.get(r.id)!
            const sel = selected === r.id
            if (p.core) return (
              <ReactorGlyph key={r.id} r={r} cx={q(p.x)} cy={q(p.y)} rr={RRC} selected={sel}
                dim={!!lit && !lit.r.has(r.id)}
                onEnter={() => setHover({ kind: 'reactor', id: r.id })} onLeave={() => setHover(null)}
                onClick={() => onPickReactor(sel ? null : r.id)} />
            )
            const c = Math.cos(p.a), s = Math.sin(p.a)
            const lr = RR + 16
            const anchor = c > 0.35 ? 'start' : c < -0.35 ? 'end' : 'middle'
            const lx = p.x + c * lr
            const ly = anchor === 'middle' ? (s < 0 ? p.y - RR - 32 : p.y + RR + 14) : p.y + s * lr - 4
            return (
              <ReactorGlyph key={r.id} r={r} cx={q(p.x)} cy={q(p.y)} rr={RR} selected={sel}
                dim={!!lit && !lit.r.has(r.id)} lx={lx} ly={ly} anchor={anchor}
                onEnter={() => setHover({ kind: 'reactor', id: r.id })} onLeave={() => setHover(null)}
                onClick={() => onPickReactor(sel ? null : r.id)} />
            )
          })}

          {/* 기체 배지 */}
          {units.map(u => {
            const p = pos.get(u.id)
            if (!p) return null
            const rv = latestRev(u)
            const tr = u.kind === 'trainer'
            const c = u.status === 'retired' ? '#6B7280' : tr ? KIND_META.trainer.color : familyColor(u.family)
            const ix = tr ? 16 : 9
            const nm = nameLines(u.name, 8, 10)
            const st = rv ? STAGE_META[stageOf(rv)] : null
            const nMount = ring.filter(r => r.unitIds.includes(u.id)).length
            const base = u.status === 'concept' ? 0.6 : u.status === 'retired' ? 0.45 : 1
            const dim = lit && !lit.u.has(u.id)
            return (
              <g key={u.id} transform={`translate(${q(p.x - BW / 2)},${q(p.y - BH / 2)})`} className="cursor-pointer"
                opacity={dim ? 0.18 : base}
                onMouseEnter={() => setHover({ kind: 'unit', id: u.id })} onMouseLeave={() => setHover(null)}
                onClick={() => router.push(`/armory/${u.id}`)}>
                <title>{[
                  `${u.code ?? ''} ${u.name}`, u.summary ?? '', u.family ? `계열 ${u.family}` : '',
                  `장착 리액터 ${nMount}개 · ${STATUS_META[u.status].label} · ${rv ? rv.ver : '리비전 없음'}`,
                  `🦾 실행 HTML ${filePath(rv, 'html') ? '있음' : '없음'} · 📦 소스 ${filePath(rv, 'zip') ? '있음' : '없음'} · 📘 노트 ${filePath(rv, 'note') || u.noteIds.length ? '있음' : '없음'}`,
                  st ? `소화: ${st.label}` : '',
                ].filter(Boolean).join('\n')}</title>
                {u.status === 'active' && <rect x={-2} y={-2} width={BW + 4} height={BH + 4} rx={tr ? BH / 2 + 2 : 10} fill={c} opacity={0.2} filter="url(#st-glow)" />}
                <rect width={BW} height={BH} rx={tr ? BH / 2 : 8} fill={tr ? '#0f1419' : '#0b1220'} stroke={c} strokeWidth={1.5}
                  strokeDasharray={u.status === 'concept' ? '4 3' : undefined} />
                <text x={ix} y={17} fontSize={11.5} fontWeight={800} fill={c}>{nm.l1}</text>
                <circle cx={BW - ix + 2} cy={12} r={3} fill={STATUS_META[u.status].color} />
                <text x={ix} y={32} fontSize={10} fill={nm.sub ? '#94A3B8' : '#E5E7EB'}>{nm.l2}</text>
                {nMount > 1 && <text x={BW - ix + 4} y={32} fontSize={9} textAnchor="end" fill="#67e8f9">⚛{nMount}</text>}
                {st && <rect x={ix} y={BH - 4} width={BW - 2 * ix} height={2} rx={1} fill={st.color} opacity={0.8} />}
              </g>
            )
          })}
        </svg>
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-gray-500">
        <span><span className="text-cyan-300">━━</span> ⚛ 장착 — 기체는 장착한 리액터들의 무게중심에 놓여요 (바깥 = 전용, 안쪽 = 공유)</span>
        {hasCore && <span>CORE = 기체 3벌 이상이 쓰고, 가장 많이 쓰이는 리액터의 55% 이상 쓰이는 리액터 (최대 4개)</span>}
        <span><span className="text-[#F0997B]">──▶</span> 계승</span>
        <span>⚛2 = 리액터 2개 장착 · 점선 리액터 = 실체(모델 시험대 HTML) 없음</span>
        <span>● 상태: {(['concept', 'building', 'active', 'retired'] as const).map(s => (
          <span key={s} style={{ color: STATUS_META[s].color }}> {STATUS_META[s].label}</span>
        ))}</span>
        <span>점선 = 설계 · 빛나는 테두리 = 가동 · 알약 = 🎓 훈련장 · 맨 아래 선 = 소화 단계</span>
      </div>
      <StStyle />
    </div>
  )
}
