'use client'

import 'katex/dist/katex.min.css'
import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import { CARDS, Slot, cardById } from '@/lib/training/cards'
import { Item, Mark, MarkRow, latestMarks, planSession } from '@/lib/training/plan'
import { NeedsSql, Session, Solution, finishSession, loadAll, saveMark, startSession } from '@/lib/training/store'
import CurriculumMap from './_components/CurriculumMap'
import ProblemCard from './_components/ProblemCard'
import { signOf } from './_components/MarkButtons'

// 오늘의 수련 1시간
// -------------------------------------------------------------------
// 몸풀기(電験3種 3문제) → 본수련(1·2種 2차 1문제) → 도전(기술고시 소문항)
// 시간은 안내일 뿐 재지 않는다. 다음 몫은 ○△× 만 보고 고른다 (lib/training/plan.ts)
// 지도에서 직접 고른 수련도 같은 회차로 남는다 (lib/training/map.ts)

const SLOT: Record<Slot, { name: string; time: string }> = {
  warm: { name: '몸풀기', time: '약 10분' },
  main: { name: '본수련', time: '약 30분' },
  challenge: { name: '도전', time: '약 20분' },
}
const DONE = 'done'
const day = (iso: string) => new Date(iso).toLocaleDateString('ko-KR', { year: 'numeric', month: 'long', day: 'numeric' })
const partsOf = (i: Item) => (i.parts.length ? i.parts : [''])

export default function TrainingPage() {
  const [sessions, setSessions] = useState<Session[]>([])
  const [marks, setMarks] = useState<MarkRow[]>([])
  const [solutions, setSolutions] = useState<Solution[]>([])
  const [state, setState] = useState<'loading' | 'ready' | 'sql' | { error: string }>('loading')
  const [openId, setOpenId] = useState<string | null>(null)       // 지금 화면에 펼친 회차
  const [step, setStep] = useState<number | typeof DONE>(0)
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')

  useEffect(() => {
    let alive = true
    loadAll().then(d => {
      if (!alive) return
      setSessions(d.sessions); setMarks(d.marks); setSolutions(d.solutions); setState('ready')
    }).catch(e => { if (alive) setState(e instanceof NeedsSql ? 'sql' : { error: e instanceof Error ? e.message : String(e) }) })
    return () => { alive = false }
  }, [])

  const last = useMemo(() => latestMarks(marks), [marks])
  const next = useMemo(() => planSession(CARDS, marks), [marks])
  const session = sessions.find(s => s.id === openId) ?? null
  const [unfinished, ...others] = sessions.filter(s => !s.finished_at)   // 최근 것부터
  const markIn = useCallback((sid: string, card: string, part: string) =>
    marks.find(m => m.session_id === sid && m.card_id === card && m.part_id === part)?.mark, [marks])
  const isDone = (s: Session, i: Item) => partsOf(i).every(p => markIn(s.id, i.card, p))

  const go = (n: number | typeof DONE) => { setStep(n); window.scrollTo({ top: 0 }) }
  const guard = async (job: () => Promise<void>) => {
    setBusy(true); setErr('')
    try { await job() } catch (e) { setErr(e instanceof Error ? e.message : String(e)) }
    setBusy(false)
  }
  const begin = (items: Item[]) => guard(async () => {
    const s = await startSession(items)
    setSessions(prev => [s, ...prev]); setOpenId(s.id); go(0)
  })
  const resume = (s: Session) => {
    const i = s.items.findIndex(it => !isDone(s, it))
    setOpenId(s.id); go(i < 0 ? DONE : i)
  }
  const finish = () => guard(async () => {
    if (!session) return
    const at = await finishSession(session.id)
    setSessions(prev => prev.map(s => (s.id === session.id ? { ...s, finished_at: at } : s)))
    setOpenId(null); go(0)
  })
  const mark = async (card: string, part: string, m: Mark) => {
    if (!session) return
    const row = await saveMark(session.id, card, part, m)
    setMarks(prev => [...prev.filter(x => !(x.session_id === row.session_id && x.card_id === card && x.part_id === part)), row])
  }

  // ── 문제 목록 (시작 화면·마침 화면 공용). today 면 오늘 몫이라 빈 갈래도 보여 준다 ──
  const list = (items: Item[], s: Session | null, today = false) => (
    <div className="space-y-5">
      {(['warm', 'main', 'challenge'] as Slot[]).map(slot => {
        const rows = items.map((it, i) => ({ it, i })).filter(r => r.it.slot === slot)
        if (!rows.length && !today) return null
        return (
          <section key={slot}>
            <h2 className="mb-2 text-sm font-semibold text-gray-200">{SLOT[slot].name}{today && <span className="ml-2 font-normal text-gray-400">{SLOT[slot].time}</span>}</h2>
            {rows.length === 0 && <p className="text-sm text-gray-500">준비된 문제를 다 풀었어요.</p>}
            <ul className="divide-y divide-gray-800 rounded-xl border border-gray-800">
              {rows.map(({ it, i }) => {
                const c = cardById(it.card)
                if (!c) return null
                const signs = s ? partsOf(it).map(p => signOf(markIn(s.id, it.card, p))).join(' ') : ''
                const body = (
                  <>
                    <span className="min-w-0">
                      <span className="block text-sm text-white">{c.title}</span>
                      <span className="block text-xs text-gray-400">
                        {c.exam} {c.when} {c.no}{it.parts.length > 0 && ` · 소문항 ${it.parts.map(p => `(${p})`).join(' ')}`}
                        {it.again && <span className="ml-2 text-amber-400">다시 보기</span>}
                      </span>
                    </span>
                    <span className="shrink-0 text-base text-gray-200">{signs}</span>
                  </>
                )
                const cls = 'flex w-full items-center justify-between gap-4 px-4 py-3 text-left'
                return <li key={i}>{s ? <button onClick={() => go(i)} className={`${cls} hover:bg-gray-900`}>{body}</button> : <div className={cls}>{body}</div>}</li>
              })}
            </ul>
          </section>
        )
      })}
    </div>
  )

  const primary = 'rounded-xl bg-blue-700 hover:bg-blue-600 disabled:opacity-50 px-5 py-3 text-sm font-semibold text-white'
  const plain = 'rounded-xl bg-gray-800 hover:bg-gray-700 px-5 py-3 text-sm text-gray-200'
  const item = session && typeof step === 'number' ? session.items[step] : null
  const card = item ? cardById(item.card) : null

  return (
    <main className="min-h-screen bg-gray-950 text-gray-200">
      <div className="mx-auto max-w-3xl px-4 py-8 pb-24">
        <nav className="mb-6 flex items-center justify-between text-sm text-gray-400">
          {session
            ? <button onClick={() => { setOpenId(null); go(0) }} className="hover:text-white">← 수련 첫 화면</button>
            : <Link href="/" className="hover:text-white">← 홈</Link>}
          <Link href="/dashboard/suryeonjang" className="hover:text-white">수련장 자료</Link>
        </nav>

        {state === 'loading' && <p className="py-20 text-center text-sm text-gray-500">불러오는 중…</p>}
        {state === 'sql' && (
          <div className="rounded-xl border border-amber-800 p-5 text-sm leading-7">
            <p className="text-white">기록을 담을 테이블이 아직 없어요.</p>
            <p>Supabase SQL Editor에서 <code className="text-amber-300">supabase/training_20261219.sql</code> 을 실행한 뒤 새로고침해 주세요.</p>
          </div>
        )}
        {typeof state === 'object' && <p className="text-sm text-rose-400">불러오지 못했어요: {state.error}</p>}
        {err && <p className="mb-4 text-sm text-rose-400">저장하지 못했어요: {err}</p>}

        {state === 'ready' && !session && (
          <div className="space-y-8">
            <h1 className="text-2xl font-bold text-white">오늘의 수련</h1>
            {unfinished ? (
              <>
                {list(unfinished.items, null)}
                <button onClick={() => resume(unfinished)} className={primary}>이어서 하기</button>
              </>
            ) : next.length > 0 ? (
              <>
                {list(next, null, true)}
                <button onClick={() => begin(next)} disabled={busy} className={primary}>수련 시작</button>
              </>
            ) : <p className="text-sm text-gray-400">준비된 문제를 모두 ○ 로 마쳤어요.</p>}

            {others.length > 0 && (
              <section>
                <h2 className="mb-2 text-sm font-semibold text-gray-200">하다 만 다른 수련</h2>
                <ul className="space-y-1 text-sm">
                  {others.map(s => (
                    <li key={s.id}>
                      <button onClick={() => resume(s)} className="flex w-full items-center justify-between gap-4 rounded-lg px-3 py-2 text-left hover:bg-gray-900">
                        <span className="min-w-0">
                          <span className="block">{day(s.started_at)}</span>
                          <span className="block truncate text-xs text-gray-400">{s.items.map(i => cardById(i.card)?.title).filter(Boolean).join(', ')}</span>
                        </span>
                        <span className="shrink-0 text-blue-300">이어서 하기</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}

            <CurriculumMap last={last} busy={busy} onStart={begin} />

            {sessions.some(s => s.finished_at) && (
              <section>
                <h2 className="mb-2 text-sm font-semibold text-gray-200">지난 수련</h2>
                <ul className="space-y-1 text-sm">
                  {sessions.filter(s => s.finished_at).map(s => (
                    <li key={s.id}>
                      <button onClick={() => { setOpenId(s.id); go(DONE) }} className="flex w-full justify-between rounded-lg px-3 py-2 hover:bg-gray-900">
                        <span>{day(s.started_at)}</span>
                        <span>{s.items.flatMap(i => partsOf(i).map(p => signOf(markIn(s.id, i.card, p)))).join(' ')}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
          </div>
        )}

        {state === 'ready' && session && (
          <>
            <ol className="mb-6 flex flex-wrap gap-1.5" aria-label="수련 순서">
              {session.items.map((it, i) => (
                <li key={i} className="min-w-14 flex-1">
                  <button onClick={() => go(i)} aria-current={step === i ? 'step' : undefined}
                    className={`w-full border-t-2 pt-1.5 text-left text-xs ${step === i ? 'border-blue-400 text-white' : isDone(session, it) ? 'border-emerald-700 text-gray-400' : 'border-gray-700 text-gray-400'}`}>
                    {SLOT[it.slot].name}
                  </button>
                </li>
              ))}
              <li>
                <button onClick={() => go(DONE)} aria-current={step === DONE ? 'step' : undefined}
                  className={`border-t-2 px-1 pt-1.5 text-xs ${step === DONE ? 'border-blue-400 text-white' : 'border-gray-700 text-gray-400'}`}>마침</button>
              </li>
            </ol>

            {item && card && (
              <>
                <ProblemCard key={`${session.id}/${card.id}`} card={card} item={item}
                  markOf={p => markIn(session.id, card.id, p)}
                  lastOf={p => last.get(`${card.id}/${p}`)}
                  onMark={(p, m) => mark(card.id, p, m)}
                  solution={solutions.find(s => s.card_id === card.id)}
                  onSolution={patch => setSolutions(prev => [
                    ...prev.filter(x => x.card_id !== card.id),
                    { ...(prev.find(x => x.card_id === card.id) ?? { card_id: card.id, latex: '', pdf_path: null }), ...patch },
                  ])} />
                <div className="mt-8 flex justify-between">
                  {(step as number) > 0 ? <button onClick={() => go((step as number) - 1)} className={plain}>이전</button> : <span />}
                  <button onClick={() => go((step as number) + 1 < session.items.length ? (step as number) + 1 : DONE)} className={primary}>다음</button>
                </div>
              </>
            )}

            {step === DONE && (
              <div className="space-y-6">
                <h1 className="text-2xl font-bold text-white">{session.finished_at ? `${day(session.started_at)} 수련` : '수련 마침'}</h1>
                {list(session.items, session)}
                <p className="text-sm text-gray-400">△ × 는 다음 수련에 먼저 나오고, 평가하지 않은 문제는 새 문제로 다시 나와요.</p>
                {!session.finished_at && <button onClick={finish} disabled={busy} className={primary}>여기까지 마치기</button>}
              </div>
            )}
          </>
        )}
      </div>
    </main>
  )
}
