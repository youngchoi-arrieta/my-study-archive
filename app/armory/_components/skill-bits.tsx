// 스킬트리 두 보기(원형 · 목록)가 같이 쓰는 조각
// -------------------------------------------------------------------
//   litOf       마우스를 올린(또는 고른) 것과 이어진 기체·리액터
//   StDefs      SVG 공용 정의 (리액터 빛, 번짐, 계승 화살촉, 격자)
//   ReactorGlyph 아크리액터 그림 하나
//   StStyle     흐름·맥동 애니메이션
import { reactorLabel, type Reactor, type Unit } from '@/lib/armory'

export type Focus = { kind: 'unit' | 'reactor'; id: string } | null

export function litOf(f: Focus, units: Unit[], reactors: Reactor[]) {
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
}

export function StDefs() {
  return (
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
  )
}

// 서버·브라우저 소수점 끝자리 차이로 hydration 경고가 나지 않게 반올림
export const q = (v: number) => Math.round(v * 100) / 100

// 아크리액터 하나. 이름표는 (lx, ly) 에 — 원형 보기에서는 바깥쪽으로 민다
export function ReactorGlyph({ r, cx, cy, rr, selected, dim, lx = cx, ly, anchor = 'middle', onEnter, onLeave, onClick }: {
  r: Reactor; cx: number; cy: number; rr: number; selected: boolean; dim: boolean
  lx?: number; ly?: number; anchor?: 'start' | 'middle' | 'end'
  onEnter: () => void; onLeave: () => void; onClick: () => void
}) {
  const nm = r.name.length > 11 ? r.name.slice(0, 10) + '…' : r.name
  const real = !!r.html_path      // 실체(모델 시험대 HTML)가 있나
  const ty = ly ?? cy + rr + 14
  return (
    <g className="cursor-pointer" opacity={dim ? 0.25 : 1} onMouseEnter={onEnter} onMouseLeave={onLeave} onClick={onClick}>
      <title>{`${reactorLabel(r)}\n${r.physics ?? ''}\n장착 기체 ${r.unitIds.length}벌\n${real ? '▶ 모델 시험대 HTML 있음' : '실체 없음 — 아직 각 슈트 안에만 있어요'}`}</title>
      <circle cx={cx} cy={cy} r={rr + 10} fill="url(#arc-core)" opacity={!r.unitIds.length ? 0.35 : real ? 0.9 : 0.45} className="st-pulse" />
      <circle cx={cx} cy={cy} r={rr} fill="#04131a" stroke="#67e8f9" strokeWidth={selected ? 3 : 1.6}
        strokeOpacity={real ? 1 : 0.6} strokeDasharray={real ? undefined : '4 3'} />
      {Array.from({ length: 10 }).map((_, k) => {
        const a = (k / 10) * Math.PI * 2
        return <line key={k} x1={q(cx + Math.cos(a) * (rr - 8))} y1={q(cy + Math.sin(a) * (rr - 8))}
          x2={q(cx + Math.cos(a) * (rr - 3))} y2={q(cy + Math.sin(a) * (rr - 3))} stroke="#a5f3fc" strokeWidth={2} strokeOpacity={0.8} />
      })}
      <circle cx={cx} cy={cy} r={7} fill="#ecfeff" filter="url(#st-glow)" />
      <text x={q(lx)} y={q(ty)} fontSize={10.5} fontWeight={700} textAnchor={anchor} fill="#a5f3fc">{r.code ?? '⚛'}</text>
      <text x={q(lx)} y={q(ty + 13)} fontSize={10} textAnchor={anchor} fill="#cbd5e1">{nm}</text>
    </g>
  )
}

// 배지용 이름 두 줄 — 번호 대신 이름이 주인공
//   본이름 = ' · ' 또는 ' — ' 앞부분. 본이름이 첫 줄에 안 들어가면 낱말 단위로 둘째 줄로 넘기고,
//   본이름이 짧으면 둘째 줄에 덧붙인 설명(· 뒷부분)을 흐리게 쓴다.
export function nameLines(name: string, a: number, b: number): { l1: string; l2: string; sub: boolean } {
  const cut = (t: string, n: number) => t.length > n ? t.slice(0, n - 1) + '…' : t
  const parts = name.split(/\s+[·—]\s+/)
  const main = parts[0].trim(), rest = parts.slice(1).join(' · ')
  if (main.length <= a) return { l1: main, l2: cut(rest, b), sub: true }
  const words = main.split(/\s+/)
  let l1 = ''
  while (words.length && (l1 ? l1 + ' ' + words[0] : words[0]).length <= a) l1 = l1 ? l1 + ' ' + words.shift() : words.shift()!
  if (!l1) return { l1: cut(main, a), l2: cut(main.slice(a - 1), b), sub: false }
  return { l1, l2: cut(words.join(' '), b), sub: false }
}

export function StStyle() {
  return (
    <style>{`
      .st-flow { animation: st-flow 1.1s linear infinite; }
      @keyframes st-flow { to { stroke-dashoffset: -22; } }
      .st-pulse { animation: st-pulse 2.6s ease-in-out infinite; transform-box: fill-box; transform-origin: center; }
      @keyframes st-pulse { 0%,100% { opacity: .55; transform: scale(.94); } 50% { opacity: 1; transform: scale(1.05); } }
      @media (prefers-reduced-motion: reduce) { .st-flow, .st-pulse { animation: none; } }
    `}</style>
  )
}
