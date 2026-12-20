'use client'

import { useState } from 'react'
import type { Slot } from '@/lib/training/cards'
import type { Item, Mark } from '@/lib/training/plan'
import { GROUPS, LINKS, PROBLEMS, Problem, TERRITORY, itemsFrom, picksOf, tally } from '@/lib/training/map'
import { signOf } from './MarkButtons'

// 커리큘럼 지도 · 영토 지도 · 골라서 수련 시작
// -------------------------------------------------------------------
// 지도에서 묶음(또는 영토 칸)을 누르면 아래에 그 문제들이 펼쳐지고,
// 고른 것은 묶음을 옮겨 다녀도 남는다. 한 번에 모아 한 회차로 시작한다.

type Last = Map<string, Mark>
const SLOT_NAME: Record<Slot, string> = { warm: '몸풀기', main: '본수련', challenge: '도전' }

/** 칸의 모양: 문제 없음 점선 · ○ 없음 테두리만 · ○ 가 늘수록 진하게 */
function tone(won: number, all: number) {
  if (!all) return { className: 'border-dashed border-gray-700 text-gray-400', style: undefined }
  return {
    className: won ? 'border-emerald-500 text-white' : 'border-gray-500 text-gray-200',
    style: won ? { backgroundColor: `rgb(4 120 87 / ${0.25 + 0.65 * (won / all)})` } : undefined,
  }
}

// ── 묶음 여섯 개와 화살표 ──────────────────────────────────────
const H = 84, GAP = 34, STEP = H + GAP, TALL = STEP * 2 + H
const X = [16.5, 50, 83.5]                                   // 세 열의 가운데 (%)

function Links() {
  const at = (no: number) => GROUPS.find(g => g.no === no)!
  return (
    <>
      <svg viewBox={`0 0 100 ${TALL}`} preserveAspectRatio="none" className="absolute inset-0 h-full w-full text-gray-500" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
        {LINKS.map(([a, b]) => {
          const f = at(a), g = at(b), end = g.row * STEP - 5
          // 같은 열이면 곧게, 아니면 옆으로 나와서 내려간다
          const d = f.col === g.col
            ? `M${X[f.col]} ${f.row * STEP + H}V${end}`
            : `M${X[f.col]} ${f.row * STEP + H / 2}H${X[g.col] + (f.col < g.col ? -6 : 6)}V${end}`
          return <path key={`${a}-${b}`} d={d} vectorEffect="non-scaling-stroke" />
        })}
      </svg>
      {LINKS.map(([a, b]) => {
        const f = at(a), g = at(b)
        const x = X[g.col] + (f.col === g.col ? 0 : f.col < g.col ? -6 : 6)
        return <span key={`${a}-${b}`} aria-hidden className="absolute h-0 w-0 -translate-x-1/2 border-x-4 border-t-[7px] border-x-transparent border-t-gray-500"
          style={{ left: `${x}%`, top: g.row * STEP - 8 }} />
      })}
    </>
  )
}

function GroupMap({ open, onOpen, last }: { open: string; onOpen: (id: string) => void; last: Last }) {
  return (
    <div className="relative" style={{ height: TALL }}>
      <Links />
      {GROUPS.map(g => {
        const { won, all } = tally(g.problems, last)
        const ready = g.problems.filter(p => p.card).length
        const c = tone(won, all)
        return (
          <button key={g.id} onClick={() => onOpen(g.id)} aria-pressed={open === g.id}
            className="absolute w-[31%] rounded-xl bg-gray-950 text-center" style={{ left: `${X[g.col] - 15.5}%`, top: g.row * STEP, height: H }}>
            <span className={`flex h-full flex-col items-center justify-center gap-1 rounded-xl border px-1.5 hover:bg-gray-800 ${c.className} ${open === g.id ? 'ring-2 ring-blue-400' : ''}`} style={c.style}>
              <span className="break-keep text-[13px] font-semibold leading-tight sm:text-sm">{g.no} {g.title}</span>
              <span className="text-xs text-gray-300">○ {won} / 문제 {all}</span>
              <span className="text-[11px] text-gray-400">풀이 카드 {ready}</span>
            </span>
          </button>
        )
      })}
    </div>
  )
}

function Territory({ open, onOpen, last }: { open: string; onOpen: (id: string) => void; last: Last }) {
  return (
    <div className="space-y-4">
      {TERRITORY.map(t => (
        <section key={t.name}>
          <h3 className="mb-1.5 text-xs text-gray-400">{t.name}</h3>
          <ul className="grid grid-cols-3 gap-1.5 sm:grid-cols-5">
            {t.areas.map(a => {
              const { won, all } = tally(PROBLEMS.filter(p => p.area === a), last)
              const c = tone(won, all)
              const cls = `flex h-14 w-full flex-col items-center justify-center rounded-lg border px-1 ${c.className}`
              const body = <><span className="text-[13px] leading-tight">{a}</span>{all > 0 && <span className="text-[11px] text-gray-300">○ {won} / 문제 {all}</span>}</>
              return (
                <li key={a}>
                  {all
                    ? <button onClick={() => onOpen(a)} aria-pressed={open === a} style={c.style} className={`${cls} hover:bg-gray-800 ${open === a ? 'ring-2 ring-blue-400' : ''}`}>{body}</button>
                    : <div className={cls}>{body}</div>}
                </li>
              )
            })}
          </ul>
        </section>
      ))}
      <ul className="flex flex-wrap gap-x-5 gap-y-1.5 text-xs text-gray-400">
        <li className="flex items-center gap-2"><span className="h-3.5 w-5 rounded border border-dashed border-gray-600" />지도에 문제가 없는 땅</li>
        <li className="flex items-center gap-2"><span className="h-3.5 w-5 rounded border border-gray-500" />문제는 있고 ○ 가 아직 없는 땅</li>
        <li className="flex items-center gap-2"><span className="h-3.5 w-5 rounded border border-emerald-500 bg-emerald-700" />○ 가 늘수록 진해지는 땅</li>
      </ul>
      <p className="text-xs leading-5 text-gray-400">
        25칸은 덴켄 1·2·3종 출제 범위를 Claude가 나눈 것이에요. 칸이 다 차도 그 분야를 전부 덮은 건 아니에요.
        덴켄 기출은 어림잡아 1,850문이고, 이 지도에 있는 덴켄 문제는 {PROBLEMS.filter(p => p.slot !== 'challenge').length}문이에요.
      </p>
    </div>
  )
}

// ── 고른 묶음(칸)의 문제 목록 ─────────────────────────────────
function ProblemList({ problems, last, picked, onToggle }: {
  problems: Problem[]; last: Last; picked: Set<string>; onToggle: (keys: string[], on: boolean) => void
}) {
  return (
    <div className="space-y-4">
      {(['warm', 'main', 'challenge'] as Slot[]).map(slot => {
        const rows = problems.filter(p => p.slot === slot)
        if (!rows.length) return null
        return (
          <section key={slot}>
            <h4 className="mb-1.5 text-xs text-gray-400">{SLOT_NAME[slot]}</h4>
            <ul className="divide-y divide-gray-800 rounded-xl border border-gray-800">
              {rows.map(p => {
                const c = p.card
                const head = <>
                  <span className={`block text-sm ${c ? 'text-white' : 'text-gray-400'}`}>{p.title}</span>
                  <span className="block text-xs text-gray-400">{p.meta}</span>
                </>
                if (!c) return <li key={p.key} className="flex items-center justify-between gap-4 py-3 pl-12 pr-4"><span className="min-w-0">{head}</span><span className="shrink-0 text-xs text-gray-400">아직 카드 없음</span></li>
                const picks = picksOf(c)
                const row = 'flex cursor-pointer items-center gap-3 px-4 py-3 hover:bg-gray-900'
                const check = (key: string, label: string) => (
                  <input type="checkbox" checked={picked.has(key)} onChange={e => onToggle([key], e.target.checked)} aria-label={label} className="h-5 w-5 shrink-0 accent-blue-600" />
                )
                if (!c.parts?.length) return (
                  <li key={p.key}>
                    <label className={row}>
                      {check(c.id, `${p.title} 고르기`)}
                      <span className="min-w-0 flex-1">{head}</span>
                      <span className="shrink-0 text-base text-gray-200">{signOf(last.get(`${c.id}/`))}</span>
                    </label>
                  </li>
                )
                return (
                  <li key={p.key} className="pb-1.5">
                    <div className="pb-1 pl-12 pr-4 pt-3">{head}</div>
                    {picks.map(k => (
                      <label key={k.key} className="flex cursor-pointer items-center gap-3 px-4 py-2 hover:bg-gray-900">
                        {check(k.key, `${p.title} 소문항 ${k.parts.join(', ')} 고르기`)}
                        <span className="flex-1 text-sm text-gray-200">소문항 {k.parts.map(x => `(${x})`).join(' ')}</span>
                        <span className="shrink-0 text-base text-gray-200">{k.parts.map(x => signOf(last.get(`${c.id}/${x}`))).join(' ')}</span>
                      </label>
                    ))}
                  </li>
                )
              })}
            </ul>
          </section>
        )
      })}
    </div>
  )
}

export default function CurriculumMap({ last, busy, onStart }: { last: Last; busy: boolean; onStart: (items: Item[]) => void }) {
  const [view, setView] = useState<'map' | 'land'>('map')
  const [group, setGroup] = useState('')
  const [area, setArea] = useState('')
  const [picked, setPicked] = useState<Set<string>>(new Set())

  const g = GROUPS.find(x => x.id === group)
  const shown = view === 'map'
    ? g && { title: `${g.no} ${g.title}`, problems: g.problems }
    : area ? { title: area, problems: PROBLEMS.filter(p => p.area === area) } : undefined
  const keys = shown?.problems.flatMap(p => (p.card ? picksOf(p.card).map(k => k.key) : [])) ?? []
  const allOn = keys.length > 0 && keys.every(k => picked.has(k))
  const items = itemsFrom(picked, last)
  const toggle = (ks: string[], on: boolean) => setPicked(prev => {
    const next = new Set(prev)
    for (const k of ks) { if (on) next.add(k); else next.delete(k) }
    return next
  })

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-lg font-bold text-white">골라서 수련하기</h2>
        <div className="flex rounded-lg border border-gray-800 p-0.5 text-sm" role="group" aria-label="지도 종류">
          {([['map', '커리큘럼'], ['land', '내 영토']] as const).map(([v, name]) => (
            <button key={v} onClick={() => setView(v)} aria-pressed={view === v}
              className={`rounded-md px-3 py-1.5 ${view === v ? 'bg-gray-800 text-white' : 'text-gray-400 hover:text-white'}`}>{name}</button>
          ))}
        </div>
      </div>

      {view === 'map'
        ? <GroupMap open={group} onOpen={id => setGroup(group === id ? '' : id)} last={last} />
        : <Territory open={area} onOpen={a => setArea(area === a ? '' : a)} last={last} />}

      {shown ? (
        <div className="space-y-3">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-sm font-semibold text-white">{shown.title}</h3>
            {keys.length > 0 && (
              <button onClick={() => toggle(keys, !allOn)} className="text-sm text-blue-300 hover:text-blue-200">{allOn ? '모두 빼기' : '카드 있는 문제 모두 고르기'}</button>
            )}
          </div>
          <ProblemList problems={shown.problems} last={last} picked={picked} onToggle={toggle} />
        </div>
      ) : (
        <p className="text-sm text-gray-400">{view === 'map' ? '묶음을 누르면 문제가 펼쳐져요. 화살표는 이어지는 순서일 뿐, 어디서 시작해도 돼요.' : '문제가 있는 칸을 누르면 그 분야 문제가 펼쳐져요.'}</p>
      )}

      {items.length > 0 && (
        <div className="sticky bottom-20 flex flex-wrap items-center justify-between gap-3 lg:bottom-3 rounded-xl border border-gray-700 bg-gray-900 px-4 py-3">
          <p className="text-sm text-gray-200">
            {(['warm', 'main', 'challenge'] as Slot[]).map(s => [SLOT_NAME[s], items.filter(i => i.slot === s).length] as const)
              .filter(([, n]) => n).map(([name, n]) => `${name} ${n}`).join(' · ')}
            <button onClick={() => setPicked(new Set())} className="ml-3 text-gray-400 hover:text-white">비우기</button>
          </p>
          <button onClick={() => onStart(items)} disabled={busy} className="rounded-xl bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-600 disabled:opacity-50">고른 문제로 수련 시작</button>
        </div>
      )}
    </section>
  )
}
