'use client'

import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { FAMILIES, KIND_META, STATUS_META, familyColor } from '@/lib/constants-armory'
import {
  STAGE_META, digestState, filePath, latestRev, reactorLabel, stageOf,
  type Reactor, type Unit,
} from '@/lib/armory'

// 스킬트리 — 아크리액터 → 슈트 → 계승
// -------------------------------------------------------------------
//   ⚛  왼쪽 기둥   아크리액터 (물리모델). 선 = 그 리액터를 장착한 슈트
//   🦾  계열 레인   슈트(기체). 왼→오 = 계승 단계 (계승한 마크가 없으면 1단)
//   ──▶ 주황 화살표 계승 (이전 마크를 고쳐 만든 슈트)
//   🎓 맨 아래 구역 훈련장(교재). 계열 레인에 넣지 않고 번호순, 알약 모양 카드
//   카드 아래칸     🦾 실행 HTML · 📦 부품(소스 zip) · 📘 매뉴얼(제1원리 노트)
//   카드 맨 아래 띠 소화 체크 진행 (색 = 최신 리비전 단계)
//   마우스를 올리면 이어진 것만 밝게.
//   리액터를 누르면 필터: 그 리액터를 장착한 기체(+ 계승 앞 마크는 흐리게)만 남기고 나머지 레인은 접는다.

const NW = 172, NH = 66, GX = 46, GY = 12
const LANE_TOP = 26, LANE_BOT = 12, LANE_GAP = 10
const RCX = 74, RR = 24, RSP = 76          // 리액터 기둥: 중심 x, 반지름, 최소 간격
const PAD = 12

type Focus = { kind: 'unit' | 'reactor'; id: string } | null
const TRAINER_LANE = '#trainer'   // 계열 이름과 겹치지 않는 레인 키
const laneOf = (u: Unit) => u.kind === 'trainer' ? TRAINER_LANE : (u.family ?? '')

export default function SkillTree({ units, reactors, reactorReady, selected, onPickReactor }: {
  units: Unit[]
  reactors: Reactor[]
  reactorReady: boolean
  selected: string | null
  onPickReactor: (id: string | null) => void
}) {
  const router = useRouter()
  const [hover, setHover] = useState<Focus>(null)
  const showReactors = reactorReady && reactors.length > 0
  const X0 = showReactors ? RCX + RR + 96 : PAD + 8

  // 리액터 필터 — 고른 리액터를 장착한 기체 + 그 계승 앞 마크(맥락)만 남긴다
  const filterR = selected ? reactors.find(r => r.id === selected) ?? null : null
  const { units: shownUnits, reactors: shownReactors, context } = useMemo(() => {
    if (!filterR) return { units, reactors, context: new Set<string>() }
    const byId = new Map(units.map(u => [u.id, u]))
    const keep = new Set(filterR.unitIds.filter(id => byId.has(id)))
    const ctx = new Set<string>()
    for (const id of keep) {
      let p = byId.get(id)?.parent_id
      for (let k = 0; p && k < 20; k++) { if (!keep.has(p)) ctx.add(p); p = byId.get(p)?.parent_id }
    }
    return { units: units.filter(u => keep.has(u.id) || ctx.has(u.id)), reactors: [filterR], context: ctx }
  }, [units, reactors, filterR])

  const layout = useMemo(() => {
    const units = shownUnits, reactors = shownReactors
    const known = FAMILIES.map(f => f.label)
    const extra = [...new Set(units.filter(u => u.kind !== 'trainer').map(u => u.family ?? '').filter(f => f && !known.includes(f)))]
    const lanes = [...known, ...extra, '', TRAINER_LANE].filter(l => units.some(u => laneOf(u) === l))

    // 레인 안 배치: 계승 사슬 하나 = 블록 하나 (뿌리 → 오른쪽으로 다음 마크).
    // 블록들을 한 줄에 MAXC 칸까지 왼→오로 채우고, 넘치면 다음 줄로 접는다.
    // (계승이 하나도 없으면 카드가 바둑판처럼 펼쳐진다)
    const MAXC = showReactors ? 4 : 5
    const pos = new Map<string, { x: number; y: number }>()
    const bands: { family: string; y: number; h: number }[] = []
    let y = PAD
    let maxCol = 1
    for (const l of lanes) {
      const row = units.filter(u => laneOf(u) === l)
      const inLane = new Set(row.map(u => u.id))
      const roots = row.filter(u => !u.parent_id || !inLane.has(u.parent_id) || u.parent_id === u.id)
      const placed = new Set<string>()
      const blocks: { cols: Unit[][] }[] = []
      const grow = (start: Unit) => {
        const cols: Unit[][] = [[start]]
        placed.add(start.id)
        for (let t = 0; t < cols.length && t < 12; t++) {
          const next = row.filter(u => !placed.has(u.id) && cols[t].some(p => p.id === u.parent_id))
          next.forEach(u => placed.add(u.id))
          if (next.length) cols.push(next)
        }
        blocks.push({ cols })
      }
      roots.forEach(grow)
      row.filter(u => !placed.has(u.id)).forEach(grow)   // 순환 계승 등 남은 것

      let col = 0, rowY = y + LANE_TOP, rowH = 0
      for (const b of blocks) {
        const w = b.cols.length
        const h = Math.max(...b.cols.map(c => c.length)) * (NH + GY) - GY
        if (col > 0 && col + w > MAXC) { rowY += rowH + GY; col = 0; rowH = 0 }
        b.cols.forEach((c, t) => c.forEach((u, i) => pos.set(u.id, { x: X0 + (col + t) * (NW + GX), y: rowY + i * (NH + GY) })))
        col += w
        maxCol = Math.max(maxCol, col)
        rowH = Math.max(rowH, h)
      }
      const laneH = rowY + rowH - y + LANE_BOT
      bands.push({ family: l, y, h: laneH })
      y += laneH + LANE_GAP
    }
    const lanesBottom = y - LANE_GAP

    // 리액터: 장착한 슈트들의 가운데 높이에 맞추고, 겹치지 않게 아래로 민다
    const rpos = new Map<string, number>()
    if (showReactors) {
      const want = reactors.map((r, i) => {
        const ys = r.unitIds.map(id => pos.get(id)).filter(Boolean).map(p => p!.y + NH / 2)
        return { r, t: ys.length ? ys.reduce((a, b) => a + b, 0) / ys.length : PAD + RR + 20 + i * RSP }
      }).sort((a, b) => a.t - b.t)
      let last = -Infinity
      for (const w of want) { const cy = Math.max(w.t, last + RSP, PAD + RR + 4); rpos.set(w.r.id, cy); last = cy }
    }
    const rBottom = rpos.size ? Math.max(...rpos.values()) + RR + 34 : 0
    const W = X0 + maxCol * (NW + GX) - GX + PAD + 8
    const H = Math.max(lanesBottom, rBottom) + PAD
    return { pos, bands, rpos, W, H }
  }, [shownUnits, shownReactors, showReactors, X0])

  // 마우스를 올린 것과 이어진 것들
  const lit = useMemo(() => {
    const f: Focus = hover ?? (selected ? { kind: 'reactor', id: selected } : null)
    if (!f) return null
    const u = new Set<string>(), r = new Set<string>()
    if (f.kind === 'reactor') {
      r.add(f.id)
      reactors.find(x => x.id === f.id)?.unitIds.forEach(id => u.add(id))
    } else {
      const byId = new Map(units.map(x => [x.id, x]))
      u.add(f.id)
      let p = byId.get(f.id)?.parent_id
      for (let k = 0; p && k < 20; k++) { u.add(p); p = byId.get(p)?.parent_id }
      const down = [f.id]
      while (down.length) { const id = down.pop()!; units.filter(x => x.parent_id === id && !u.has(x.id)).forEach(x => { u.add(x.id); down.push(x.id) }) }
      reactors.filter(x => x.unitIds.includes(f.id)).forEach(x => r.add(x.id))
    }
    return { u, r }
  }, [hover, selected, units, reactors])
  const dimU = (id: string) => lit && !lit.u.has(id)
  const dimR = (id: string) => lit && !lit.r.has(id)

  if (!units.length) return <p className="text-sm text-gray-500 py-10 text-center">아직 기체가 없어요.</p>
  const { pos, bands, rpos, W, H } = layout

  return (
    <div className="space-y-2">
      {filterR && (
        <div className="flex flex-wrap items-center gap-2 text-xs bg-cyan-500/10 border border-cyan-500/30 rounded-xl px-3 py-2">
          <span className="text-cyan-200">⚛ {reactorLabel(filterR)}</span>
          <span className="text-gray-400">장착 기체 {filterR.unitIds.length}벌만 보는 중{context.size ? ` · 흐린 카드 = 계승 앞 마크 ${context.size}벌` : ''}</span>
          <button onClick={() => onPickReactor(null)} className="ml-auto text-cyan-300 hover:text-cyan-100 underline-offset-2 hover:underline">전체 보기</button>
        </div>
      )}
      <div className="overflow-x-auto rounded-2xl border border-cyan-900/40 bg-[radial-gradient(ellipse_at_left,_#07202a_0%,_#030712_55%)]">
        <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H} className="block select-none" role="img" aria-label="병기고 스킬트리">
          <defs>
            <radialGradient id="arc-core">
              <stop offset="0%" stopColor="#ecfeff" />
              <stop offset="35%" stopColor="#67e8f9" />
              <stop offset="75%" stopColor="#0891b2" stopOpacity={0.5} />
              <stop offset="100%" stopColor="#0891b2" stopOpacity={0} />
            </radialGradient>
            <filter id="st-glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="4" result="b" />
              <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
            </filter>
            <marker id="st-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
              <path d="M0,0 L10,5 L0,10 z" fill="#F0997B" />
            </marker>
            <pattern id="st-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path d="M24 0 L0 0 0 24" fill="none" stroke="#0e7490" strokeOpacity={0.08} />
            </pattern>
          </defs>
          <rect width={W} height={H} fill="url(#st-grid)" />

          {/* 계열 레인 */}
          {bands.map(b => {
            const tr = b.family === TRAINER_LANE
            const c = tr ? KIND_META.trainer.color : b.family ? familyColor(b.family) : '#6B7280'
            return (
              <g key={b.family || '_none'}>
                <rect x={X0 - 14} y={b.y} width={W - X0 + 6} height={b.h} rx={tr ? 22 : 12}
                  fill={c} fillOpacity={tr ? 0.03 : 0.045} stroke={c} strokeOpacity={tr ? 0.3 : 0.15}
                  strokeDasharray={tr ? '2 5' : undefined} />
                <text x={X0 - 4} y={b.y + 17} fontSize={11} fontWeight={700} letterSpacing={1} fill={c}>
                  {tr ? `${KIND_META.trainer.icon} 훈련장` : b.family || '계열 없음'}
                  {tr && <tspan fontWeight={400} fill="#6B7280" letterSpacing={0}>{`  ${KIND_META.trainer.hint}`}</tspan>}
                </text>
              </g>
            )
          })}

          {/* 리액터 → 슈트 에너지선 */}
          {showReactors && shownReactors.flatMap(r => r.unitIds.filter(id => pos.has(id) && rpos.has(r.id)).map(id => {
            const p = pos.get(id)!, cy = rpos.get(r.id)!
            const x1 = RCX + RR, x2 = p.x, y2 = p.y + NH / 2
            const on = lit ? lit.r.has(r.id) && lit.u.has(id) : false
            return (
              <path key={`${r.id}-${id}`} d={`M${x1},${cy} C${x1 + 70},${cy} ${x2 - 70},${y2} ${x2},${y2}`}
                fill="none" stroke="#22d3ee" strokeWidth={on ? 2.4 : 1.3}
                strokeOpacity={lit ? (on ? 0.95 : 0.06) : 0.35}
                strokeDasharray={on ? '6 5' : undefined} className={on ? 'st-flow' : undefined}
                filter={on ? 'url(#st-glow)' : undefined} />
            )
          }))}

          {/* 계승 화살표 */}
          {shownUnits.filter(u => u.parent_id && pos.has(u.parent_id) && pos.has(u.id)).map(u => {
            const a = pos.get(u.parent_id!)!, b = pos.get(u.id)!
            const forward = b.x > a.x
            const d = forward
              ? `M${a.x + NW},${a.y + NH / 2} C${a.x + NW + GX / 2},${a.y + NH / 2} ${b.x - GX / 2},${b.y + NH / 2} ${b.x - 2},${b.y + NH / 2}`
              : `M${a.x + NW / 2},${a.y + NH} C${a.x + NW / 2},${a.y + NH + 30} ${b.x + NW / 2},${b.y - 30} ${b.x + NW / 2},${b.y - 2}`
            const off = lit && !(lit.u.has(u.id) && lit.u.has(u.parent_id!))
            return <path key={'e' + u.id} d={d} fill="none" stroke="#F0997B" strokeWidth={1.8}
              strokeOpacity={off ? 0.12 : 0.9} markerEnd="url(#st-arrow)" />
          })}

          {/* 아크리액터 */}
          {showReactors && shownReactors.filter(r => rpos.has(r.id)).map(r => {
            const cy = rpos.get(r.id)!
            const sel = selected === r.id
            const nm = r.name.length > 11 ? r.name.slice(0, 10) + '…' : r.name
            return (
              <g key={r.id} className="cursor-pointer" opacity={dimR(r.id) ? 0.25 : 1}
                onMouseEnter={() => setHover({ kind: 'reactor', id: r.id })} onMouseLeave={() => setHover(null)}
                onClick={() => onPickReactor(sel ? null : r.id)}>
                <title>{`${reactorLabel(r)}\n${r.physics ?? ''}\n장착 슈트 ${r.unitIds.length}벌`}</title>
                <circle cx={RCX} cy={cy} r={RR + 10} fill="url(#arc-core)" opacity={r.unitIds.length ? 0.9 : 0.35} className="st-pulse" />
                <circle cx={RCX} cy={cy} r={RR} fill="#04131a" stroke="#67e8f9" strokeWidth={sel ? 3 : 1.6} />
                {Array.from({ length: 10 }).map((_, k) => {
                  // 서버·브라우저 소수점 끝자리 차이로 hydration 경고가 나지 않게 반올림
                  const a = (k / 10) * Math.PI * 2, q = (v: number) => Math.round(v * 100) / 100
                  return <line key={k} x1={q(RCX + Math.cos(a) * (RR - 8))} y1={q(cy + Math.sin(a) * (RR - 8))}
                    x2={q(RCX + Math.cos(a) * (RR - 3))} y2={q(cy + Math.sin(a) * (RR - 3))} stroke="#a5f3fc" strokeWidth={2} strokeOpacity={0.8} />
                })}
                <circle cx={RCX} cy={cy} r={7} fill="#ecfeff" filter="url(#st-glow)" />
                <text x={RCX} y={cy + RR + 14} fontSize={10.5} fontWeight={700} textAnchor="middle" fill="#a5f3fc">{r.code ?? '⚛'}</text>
                <text x={RCX} y={cy + RR + 27} fontSize={10} textAnchor="middle" fill="#cbd5e1">{nm}</text>
              </g>
            )
          })}

          {/* 슈트 */}
          {shownUnits.map(u => {
            const p = pos.get(u.id)
            if (!p) return null
            const r = latestRev(u)
            const tr = u.kind === 'trainer'
            const ix = tr ? 18 : 10                       // 알약 모양은 모서리가 둥글어서 글자를 안쪽으로
            const c = u.status === 'retired' ? '#6B7280' : tr ? KIND_META.trainer.color : familyColor(u.family)
            const st = r ? STAGE_META[stageOf(r)] : null
            const dg = r ? digestState(r) : null
            const nm = u.name.length > (tr ? 12 : 13) ? u.name.slice(0, tr ? 11 : 12) + '…' : u.name
            const pips: [string, boolean, string][] = [
              ['🦾', !!filePath(r, 'html'), '슈트 (실행 HTML)'],
              ['📦', !!filePath(r, 'zip'), '부품 (소스 zip)'],
              ['📘', !!filePath(r, 'note') || u.noteIds.length > 0, '매뉴얼 (제1원리 노트 · 서가 노트)'],
            ]
            const base = context.has(u.id) ? 0.35 : u.status === 'concept' ? 0.6 : u.status === 'retired' ? 0.45 : 1
            return (
              <g key={u.id} transform={`translate(${p.x},${p.y})`} className="cursor-pointer"
                opacity={dimU(u.id) ? 0.2 : base}
                onMouseEnter={() => setHover({ kind: 'unit', id: u.id })} onMouseLeave={() => setHover(null)}
                onClick={() => router.push(`/armory/${u.id}`)}>
                <title>{`${u.code ?? ''} ${u.name}\n${u.summary ?? ''}\n${pips.map(([i, on, l]) => `${i} ${l}: ${on ? '있음' : '없음'}`).join('\n')}`}</title>
                {u.status === 'active' && <rect x={-2} y={-2} width={NW + 4} height={NH + 4} rx={tr ? NH / 2 + 2 : 12} fill={c} opacity={0.18} filter="url(#st-glow)" />}
                <rect width={NW} height={NH} rx={tr ? NH / 2 : 10} fill={tr ? '#0f1419' : '#0b1220'} stroke={c} strokeWidth={1.6}
                  strokeDasharray={u.status === 'concept' ? '5 4' : undefined} />
                <text x={ix} y={19} fontSize={14} fontWeight={900} fill={c}>{tr && !u.code ? '🎓' : u.code ?? '—'}</text>
                <text x={NW - ix} y={18} fontSize={9.5} textAnchor="end" fill={STATUS_META[u.status].color}>
                  {u.status === 'concept' ? '🔒 ' : ''}{STATUS_META[u.status].label}
                </text>
                <text x={ix} y={36} fontSize={11.5} fill="#E5E7EB">{nm}</text>
                {pips.map(([icon, on], k) => (
                  <text key={k} x={ix + k * 19} y={54} fontSize={11} opacity={on ? 1 : 0.18}>{icon}</text>
                ))}
                <text x={NW - ix} y={54} fontSize={9.5} textAnchor="end" fill="#94A3B8">{r ? r.ver : '리비전 없음'}</text>
                {dg && st && (
                  <g>
                    <rect x={ix - 4} y={NH - 5} width={NW - 2 * (ix - 4)} height={3} rx={1.5} fill="#1f2937" />
                    <rect x={ix - 4} y={NH - 5} width={(NW - 2 * (ix - 4)) * (stageOf(r!) === 'released' || stageOf(r!) === 'ready' ? 1 : dg.done / dg.total)}
                      height={3} rx={1.5} fill={st.color} />
                  </g>
                )}
              </g>
            )
          })}
        </svg>
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-gray-500">
        {showReactors && <span><span className="text-cyan-300">━━</span> ⚛ 리액터 장착</span>}
        <span><span className="text-[#F0997B]">──▶</span> 계승 (왼→오 = 다음 마크)</span>
        <span>🦾 슈트 · 📦 부품 · 📘 매뉴얼 (흐리면 없음)</span>
        <span>⬭ 알약 모양 = 🎓 훈련장(교재)</span>
        {showReactors && <span>⚛ 리액터를 누르면 그 장착 기체만 보기</span>}
        <span>🔒 점선 = 설계 단계 · 빛나는 테두리 = 가동</span>
        <span>맨 아래 띠 = 소화 진행:</span>
        {(['stock', 'digesting', 'ready', 'released'] as const).map(s => (
          <span key={s} style={{ color: STAGE_META[s].color }}>■ {STAGE_META[s].label}</span>
        ))}
      </div>
      <style>{`
        .st-flow { animation: st-flow 1.1s linear infinite; }
        @keyframes st-flow { to { stroke-dashoffset: -22; } }
        .st-pulse { animation: st-pulse 2.6s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
        @keyframes st-pulse { 0%,100% { opacity: .55; transform: scale(.94); } 50% { opacity: 1; transform: scale(1.05); } }
        @media (prefers-reduced-motion: reduce) { .st-flow, .st-pulse { animation: none; } }
      `}</style>
    </div>
  )
}
