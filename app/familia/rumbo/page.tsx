'use client'

import { useRef, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import {
  bi, clearRumbo, fromFile, getRumbo, getServerRumbo, newId, PART_LABEL, setRumbo, subscribe, TAGS, toFile, when,
  type Bi, type Part, type Rumbo, type Tag,
} from '@/lib/rumbo-store'
import { monthsAhead } from '@/lib/rumbo-runway'
import Runway from './Runway'

// Rumbo — /familia/rumbo
// -------------------------------------------------------------------
// 부부가 같이 보며 이야기하는 한 장. 모든 글은 한국어·스페인어 병기.
//   타임라인 → 길(순서와 넘어가는 조건) → 열어만 두는 길 → 가진 것 → 확인할 것
// 내용은 이 기기에만 있다 → lib/rumbo-store.ts 머리말 참고.

const TAG: Record<Tag, { label: Bi; cls: string }> = {
  ok:      { label: bi('확인', 'confirmado'), cls: 'bg-emerald-500/15 text-emerald-300' },
  likely:  { label: bi('추정', 'probable'),   cls: 'bg-blue-500/15 text-blue-300' },
  assumed: { label: bi('가정', 'supuesto'),   cls: 'bg-amber-500/15 text-amber-300' },
  unknown: { label: bi('불명', 'no sabemos'), cls: 'bg-red-500/15 text-red-300' },
}

const inputCls = 'w-full min-w-0 bg-gray-950 border border-gray-700 focus:border-blue-500 rounded-lg px-3 py-2 text-base md:text-sm outline-none'
const btn = 'min-h-11 px-4 rounded-lg text-sm transition'
const ghost = `${btn} bg-gray-800 hover:bg-gray-700 text-gray-200`

/** 두 언어를 위아래로. 한쪽이 비면 있는 쪽만 보인다. */
function T({ v, className = 'text-sm', es = 'text-xs' }: { v: Bi; className?: string; es?: string }) {
  if (!v.ko && !v.es) return <span className="text-gray-500 text-sm">…</span>
  return (
    <span className="block min-w-0 break-words">
      {v.ko && <span className={`block ${className}`}>{v.ko}</span>}
      {v.es && <span lang="es" className={`block text-blue-300 ${v.ko ? es : className}`}>{v.es}</span>}
    </span>
  )
}

function E({ v, on, label }: { v: Bi; on: (v: Bi) => void; label: string }) {
  return (
    <div className="grid gap-1.5 flex-1 min-w-0">
      <input className={inputCls} value={v.ko} placeholder={label} aria-label={`${label} (한국어)`} onChange={e => on({ ...v, ko: e.target.value })} />
      <input className={inputCls} lang="es" value={v.es} placeholder="en español" aria-label={`${label} (español)`} onChange={e => on({ ...v, es: e.target.value })} />
    </div>
  )
}

function Tools({ up, del }: { up?: () => void; del: () => void }) {
  return (
    <div className="flex justify-end gap-2">
      {up && <button onClick={up} className={ghost} aria-label="위로 · subir">↑</button>}
      <button onClick={del} className={`${ghost} text-red-300`}>빼기 · quitar</button>
    </div>
  )
}

const Add = ({ on, children }: { on: () => void; children: React.ReactNode }) => (
  <button onClick={on} className="w-full min-h-11 border border-dashed border-gray-700 hover:border-gray-500 text-gray-300 rounded-xl text-sm transition">+ {children}</button>
)

// 목록 다루기
const patch = <X extends { id: string }>(l: X[], id: string, p: Partial<X>) => l.map(x => (x.id === id ? { ...x, ...p } : x))
const drop = <X extends { id: string }>(l: X[], id: string) => l.filter(x => x.id !== id)
const lift = <X,>(l: X[], i: number) => { const n = [...l]; [n[i - 1], n[i]] = [n[i], n[i - 1]]; return n }

const card = 'bg-gray-900 border border-gray-800 rounded-2xl p-4'
const INVEST_PRESETS = [bi('항공권', 'pasajes'), bi('학비', 'matrícula del curso'), bi('기타', 'otro')]
const nextMonth = () => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + 1); return { year: d.getFullYear(), month: d.getMonth() + 1 } }
const safeUrl = (s: string) => /^https?:\/\//i.test(s)
const parseNum = (s: string) => { const d = s.replace(/[^\d]/g, ''); return d ? Number(d) : null }

export default function RumboPage() {
  const data = useSyncExternalStore<Rumbo | null>(subscribe, getRumbo, getServerRumbo)
  const [edit, setEdit] = useState(false)
  const [msg, setMsg] = useState('')
  const fileRef = useRef<HTMLInputElement>(null)

  if (!data) return <main className="min-h-screen bg-gray-950" aria-busy="true" />
  const r = data

  const save = (p: Partial<Rumbo>) => {
    setMsg(setRumbo({ ...r, ...p }) ? '' : '이 기기에 저장하지 못했어 · No se pudo guardar')
  }

  const download = (withMoney: boolean) => {
    const a = document.createElement('a')
    a.href = URL.createObjectURL(new Blob([toFile(r, withMoney)], { type: 'application/json' }))
    a.download = withMoney ? 'rumbo-con-finanzas.json' : 'rumbo.json'
    document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(a.href), 5000)
  }

  const pick = async (f: File | undefined) => {
    if (!f) return
    try {
      const next = fromFile(await f.text(), r)
      if (r.updatedAt && !confirm('이 기기의 내용을 파일로 바꿀까?\n¿Reemplazar lo de este dispositivo con el archivo?')) return
      if (setRumbo(next)) { navigator.storage?.persist?.().catch(() => {}); setMsg('불러왔어 · Listo') }
      else setMsg('이 기기에 저장하지 못했어 · No se pudo guardar')
    } catch { setMsg('Rumbo 파일이 아니야 · No es un archivo de Rumbo') }
  }

  const empty = !r.title.ko && !r.title.es && !r.moments.length && !r.tracks.length && !r.bases.length && !r.checks.length
    && !r.money.invests.length && [r.money.savings, r.money.fixed, r.money.living, r.money.target].every(v => v === null)

  return (
    <main className="min-h-screen bg-gray-950 text-white px-4 py-5 md:p-8">
      <div className="max-w-3xl mx-auto space-y-4">
        <div className="flex items-center justify-between gap-3">
          <Link href="/familia" className="text-gray-400 hover:text-white text-sm py-3">← Familia</Link>
          <button onClick={() => setEdit(v => !v)} aria-pressed={edit}
            className={edit ? `${btn} bg-blue-600 hover:bg-blue-500` : ghost}>
            {edit ? '다 고쳤어 · listo' : '고치기 · editar'}
          </button>
        </div>

        <header>
          {edit
            ? <E v={r.title} on={title => save({ title })} label="제목" />
            : <h1><T v={r.title.ko || r.title.es ? r.title : bi('우리의 방향', 'Nuestro rumbo')} className="text-2xl font-bold" es="text-base mt-1" /></h1>}
        </header>

        <p aria-live="polite" className={msg ? 'text-sm text-amber-300' : 'sr-only'}>{msg}</p>

        {empty && !edit && (
          <div className={card}>
            <T v={bi('아직 비어 있어. 파일을 불러오거나 직접 적어 봐.', 'Todavía está vacío. Abre un archivo o escribe aquí.')} />
            <div className="flex flex-wrap gap-2 mt-4">
              <button onClick={() => fileRef.current?.click()} className={`${btn} bg-blue-600 hover:bg-blue-500`}>파일 불러오기 · abrir archivo</button>
              <button onClick={() => setEdit(true)} className={ghost}>직접 적기 · escribir</button>
            </div>
          </div>
        )}

        {/* 타임라인 */}
        {(edit || r.moments.length > 0) && (
          <section className={card} aria-label="타임라인 · línea de tiempo">
            {edit ? (
              <div className="space-y-4">
                <h2><T v={bi('타임라인', 'Línea de tiempo')} className="font-bold" /></h2>
                {r.moments.map((m, i) => {
                  const up = (p: Partial<typeof m>) => save({ moments: patch(r.moments, m.id, p) })
                  return (
                    <div key={m.id} className="border-t border-gray-800 pt-4 space-y-2">
                      <div className="grid grid-cols-3 gap-2">
                        <input className={inputCls} inputMode="numeric" maxLength={4} placeholder="년 · año" aria-label="년 · año"
                          value={m.year ?? ''} onChange={e => up({ year: parseNum(e.target.value) })} />
                        <select className={inputCls} aria-label="월 · mes" value={m.month ?? ''} onChange={e => up({ month: e.target.value ? Number(e.target.value) : null })}>
                          <option value="">월 · mes</option>
                          {Array.from({ length: 12 }, (_, k) => <option key={k} value={k + 1}>{k + 1}</option>)}
                        </select>
                        <select className={inputCls} aria-label="무렵 · parte del mes" value={m.part} onChange={e => up({ part: e.target.value as Part })}>
                          {(Object.keys(PART_LABEL) as Part[]).map(p => <option key={p} value={p}>{p ? `${PART_LABEL[p].ko} · ${PART_LABEL[p].es}` : '—'}</option>)}
                        </select>
                      </div>
                      <E v={m.what} on={what => up({ what })} label="무슨 일" />
                      <label className="flex items-center gap-2 text-sm min-h-11">
                        <input type="checkbox" className="w-5 h-5" checked={m.talk} onChange={e => up({ talk: e.target.checked })} />
                        둘이 이야기하는 때 · momento para hablar
                      </label>
                      <Tools up={i ? () => save({ moments: lift(r.moments, i) }) : undefined} del={() => save({ moments: drop(r.moments, m.id) })} />
                    </div>
                  )
                })}
                <Add on={() => save({ moments: [...r.moments, { id: newId(), year: null, month: null, part: '', what: bi(), talk: false }] })}>날짜 · fecha</Add>
              </div>
            ) : (
              <ol>
                {r.moments.map((m, i) => (
                  <li key={m.id} className="grid grid-cols-[7.5rem_0.75rem_minmax(0,1fr)] md:grid-cols-[13rem_0.75rem_minmax(0,1fr)] gap-3">
                    <div className={i < r.moments.length - 1 ? 'pb-5' : ''}><T v={when(m)} /></div>
                    <span className="relative" aria-hidden="true">
                      {i < r.moments.length - 1 && <span className="absolute left-[5px] top-3 -bottom-1 w-0.5 bg-gray-700" />}
                      <span className={`absolute left-0 top-1 w-3 h-3 rounded-full ${m.talk ? 'bg-amber-500' : 'bg-blue-600'}`} />
                    </span>
                    <div className={i < r.moments.length - 1 ? 'pb-5' : ''}><T v={m.what} /></div>
                  </li>
                ))}
              </ol>
            )}
          </section>
        )}

        {/* 길 — 순서와 넘어가는 조건 */}
        {(edit || r.tracks.length > 0) && (
          <div className="grid md:grid-cols-2 gap-4 items-start">
            {r.tracks.map((t, i) => {
              const up = (p: Partial<typeof t>) => save({ tracks: patch(r.tracks, t.id, p) })
              return (
                <section key={t.id} className={`${card} ${t.parked ? 'border-dashed !border-gray-600 md:col-span-2' : ''}`}>
                  {edit ? (
                    <div className="space-y-3">
                      <E v={t.title} on={title => up({ title })} label="길 이름" />
                      {t.steps.map((s, k) => {
                        const us = (p: Partial<typeof s>) => up({ steps: patch(t.steps, s.id, p) })
                        return (
                          <div key={s.id} className="border-t border-gray-800 pt-3 space-y-2">
                            <E v={s.text} on={text => us({ text })} label={`${k + 1}. 할 일`} />
                            {k < t.steps.length - 1 && <div className="border-l-2 border-amber-500 pl-3"><E v={s.gate} on={gate => us({ gate })} label="다음으로 넘어가는 조건 (없으면 비워 두기)" /></div>}
                            <Tools up={k ? () => up({ steps: lift(t.steps, k) }) : undefined} del={() => up({ steps: drop(t.steps, s.id) })} />
                          </div>
                        )
                      })}
                      <Add on={() => up({ steps: [...t.steps, { id: newId(), text: bi(), gate: bi() }] })}>할 일 · paso</Add>
                      <label className="flex items-center gap-2 text-sm min-h-11">
                        <input type="checkbox" className="w-5 h-5" checked={t.parked} onChange={e => up({ parked: e.target.checked })} />
                        열어만 두는 길 · solo mantener abierta
                      </label>
                      <Tools up={i ? () => save({ tracks: lift(r.tracks, i) }) : undefined}
                        del={() => { if (confirm('이 길을 통째로 뺄까?\n¿Quitar todo este camino?')) save({ tracks: drop(r.tracks, t.id) }) }} />
                    </div>
                  ) : (
                    <>
                      <h2><T v={t.title} className="font-bold" /></h2>
                      {t.steps.length > 0 && (
                        <ol className="mt-3 space-y-3">
                          {t.steps.map((s, k) => {
                            const gate = k < t.steps.length - 1 && (s.gate.ko || s.gate.es)
                            return (
                              <li key={s.id}>
                                <T v={s.text} />
                                {gate && <div className="border-l-2 border-amber-500 pl-3 mt-3 text-amber-300"><T v={s.gate} /></div>}
                              </li>
                            )
                          })}
                        </ol>
                      )}
                    </>
                  )}
                </section>
              )
            })}
            {edit && <div className="md:col-span-2"><Add on={() => save({ tracks: [...r.tracks, { id: newId(), title: bi(), steps: [], parked: false }] })}>길 · camino</Add></div>}
          </div>
        )}

        {/* 가진 것 — 접혀 있다. 재정 숫자가 옆 사람 눈에 바로 띄지 않게 */}
        {!(empty && !edit) && (
          <details className={card}>
            <summary className="cursor-pointer min-h-11 flex items-center"><T v={bi('가진 것 ▾', 'Lo que tenemos')} className="font-bold" /></summary>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mt-3">
              {([
                ['savings', bi('지금 잔고 (만원)', 'Ahorros (×10.000 KRW)')],
                ['target', bi('버틸 목표 (개월)', 'Meta (meses)')],
                ['fixed', bi('한 달 고정지출 (만원)', 'Gastos fijos al mes (×10.000 KRW)')],
                ['living', bi('한 달 나머지 생활비 (만원)', 'Resto de gastos al mes (×10.000 KRW)')],
              ] as const).map(([k, label]) => (
                <label key={k} className="flex flex-col justify-between gap-1.5">
                  <T v={label} />
                  <input className={inputCls} inputMode="numeric" autoComplete="off" value={r.money[k]?.toLocaleString('ko-KR') ?? ''}
                    onChange={e => save({ money: { ...r.money, [k]: parseNum(e.target.value) } })} />
                </label>
              ))}
            </div>
            <div className="mt-5">
              <T v={bi('투자금: 한 번에 나갈 큰돈', 'Inversión: pagos grandes de una vez')} />
              <ul className="mt-2 space-y-3">
                {r.money.invests.map(v => {
                  const up = (p: Partial<typeof v>) => save({ money: { ...r.money, invests: patch(r.money.invests, v.id, p) } })
                  const paid = monthsAhead(v.year, v.month) < 0
                  return (
                    <li key={v.id} className="border-t border-gray-800 pt-3 space-y-2">
                      {edit ? <E v={v.name} on={name => up({ name })} label="이름" />
                        : <div className="flex justify-between gap-3"><T v={v.name} />{paid && <T v={bi('이미 나감', 'ya pagado')} />}</div>}
                      <div className="grid grid-cols-3 gap-2">
                        <input className={inputCls} inputMode="numeric" autoComplete="off" placeholder="만원" aria-label="금액 (만원) · monto (×10.000 KRW)"
                          value={v.amount?.toLocaleString('ko-KR') ?? ''} onChange={e => up({ amount: parseNum(e.target.value) })} />
                        <input className={inputCls} inputMode="numeric" maxLength={4} placeholder="년 · año" aria-label="나가는 해 · año"
                          value={v.year ?? ''} onChange={e => up({ year: parseNum(e.target.value) })} />
                        <select className={inputCls} aria-label="나가는 달 · mes" value={v.month ?? ''} onChange={e => up({ month: e.target.value ? Number(e.target.value) : null })}>
                          <option value="">월 · mes</option>
                          {Array.from({ length: 12 }, (_, k) => <option key={k} value={k + 1}>{k + 1}</option>)}
                        </select>
                      </div>
                      {edit && <Tools del={() => save({ money: { ...r.money, invests: drop(r.money.invests, v.id) } })} />}
                    </li>
                  )
                })}
              </ul>
              <div className="flex flex-wrap gap-2 mt-3">
                {INVEST_PRESETS.map(name => (
                  <button key={name.ko} className={ghost}
                    onClick={() => save({ money: { ...r.money, invests: [...r.money.invests, { id: newId(), name, amount: null, ...nextMonth() }] } })}>
                    + {name.ko} · {name.es}
                  </button>
                ))}
              </div>
            </div>
            <Runway money={r.money} />
            <ul className="mt-4 space-y-3">
              {r.bases.map(b => (
                <li key={b.id} className="border-t border-gray-800 pt-3">
                  {edit ? (
                    <div className="space-y-2">
                      <E v={b.name} on={name => save({ bases: patch(r.bases, b.id, { name }) })} label="집 · 자격 · 비자" />
                      <E v={b.state} on={state => save({ bases: patch(r.bases, b.id, { state }) })} label="지금 상태" />
                      <Tools del={() => save({ bases: drop(r.bases, b.id) })} />
                    </div>
                  ) : <div className="grid grid-cols-2 gap-3"><T v={b.name} /><T v={b.state} /></div>}
                </li>
              ))}
            </ul>
            {edit && <div className="mt-3"><Add on={() => save({ bases: [...r.bases, { id: newId(), name: bi(), state: bi() }] })}>집 · 자격 · 비자 (vivienda, títulos, visas)</Add></div>}
          </details>
        )}

        {/* 확인할 것 */}
        {(edit || r.checks.length > 0) && (
          <details className={card}>
            <summary className="cursor-pointer min-h-11 flex items-center">
              <T v={bi(`확인할 것 ${r.checks.filter(c => c.tag !== 'ok').length} ▾`, 'Lo que falta averiguar')} className="font-bold" />
            </summary>
            <ul className="mt-3 space-y-3">
              {r.checks.map((c, i) => {
                const up = (p: Partial<typeof c>) => save({ checks: patch(r.checks, c.id, p) })
                return (
                  <li key={c.id} className="border-t border-gray-800 pt-3">
                    {edit ? (
                      <div className="space-y-2">
                        <E v={c.q} on={q => up({ q })} label="무엇을" />
                        <select className={inputCls} aria-label="꼬리표 · estado" value={c.tag} onChange={e => up({ tag: e.target.value as Tag })}>
                          {TAGS.map(t => <option key={t} value={t}>{TAG[t].label.ko} · {TAG[t].label.es}</option>)}
                        </select>
                        <E v={c.who} on={who => up({ who })} label="누가" />
                        <label className="block text-sm">언제까지 · para cuándo
                          <input type="date" className={`${inputCls} mt-1`} value={c.due} onChange={e => up({ due: e.target.value })} />
                        </label>
                        <input className={inputCls} type="url" placeholder="공식 출처 주소 · enlace oficial" aria-label="공식 출처 주소 · enlace oficial" value={c.source} onChange={e => up({ source: e.target.value })} />
                        <Tools up={i ? () => save({ checks: lift(r.checks, i) }) : undefined} del={() => save({ checks: drop(r.checks, c.id) })} />
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <span className={`inline-block text-xs rounded-lg px-2 py-0.5 ${TAG[c.tag].cls}`}>{TAG[c.tag].label.ko} · {TAG[c.tag].label.es}</span>
                        <T v={c.q} />
                        <p className="text-xs text-gray-400">
                          {[c.who.ko, c.who.es].filter(Boolean).join(' · ') || '누가: 미정 · quién: por decidir'}
                          {' / '}{c.due || '언제: 미정 · cuándo: por decidir'}
                          {safeUrl(c.source) && <> / <a href={c.source} target="_blank" rel="noopener noreferrer" className="text-blue-400 underline inline-block py-1">출처 · fuente</a></>}
                        </p>
                      </div>
                    )}
                  </li>
                )
              })}
            </ul>
            {edit && <div className="mt-3"><Add on={() => save({ checks: [...r.checks, { id: newId(), q: bi(), tag: 'unknown', who: bi(), due: '', source: '' }] })}>확인할 것 · pregunta</Add></div>}
          </details>
        )}

        {/* 파일 */}
        <footer className="pt-2 space-y-3">
          <T v={bi('내용은 이 기기에만 있어. 다른 폰에는 파일로 옮겨.', 'Todo queda solo en este dispositivo. Para otro teléfono, usa el archivo.')} className="text-xs text-gray-400" es="text-xs" />
          <input ref={fileRef} type="file" accept=".json,application/json" className="hidden" aria-label="Rumbo 파일"
            onChange={e => { pick(e.target.files?.[0]); e.target.value = '' }} />
          <div className="flex flex-wrap gap-2">
            {!empty && <button onClick={() => download(false)} className={ghost}>파일로 저장 (재정 빼고) · guardar sin finanzas</button>}
            {!empty && <button onClick={() => fileRef.current?.click()} className={ghost}>파일 불러오기 · abrir archivo</button>}
            {edit && r.updatedAt && <button onClick={() => download(true)} className={ghost}>전부 백업 (재정 포함) · copia completa</button>}
            {edit && r.updatedAt && (
              <button className={`${ghost} text-red-300`}
                onClick={() => { if (confirm('이 기기의 내용을 모두 지울까? 되돌릴 수 없어.\n¿Borrar todo en este dispositivo? No se puede deshacer.')) { clearRumbo(); setEdit(false); setMsg('') } }}>
                모두 지우기 · borrar todo
              </button>
            )}
          </div>
        </footer>
      </div>
    </main>
  )
}
