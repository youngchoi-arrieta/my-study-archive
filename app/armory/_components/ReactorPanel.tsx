'use client'

import { useState } from 'react'
import Link from 'next/link'
import { SLOT_META, SLOTS, type Slot } from '@/lib/constants-armory'
import {
  clearReactorSlot, createReactor, deleteReactor, fmtSize, linkReactorNote, putReactorSlot, reactorLabel, setMount,
  signedArmoryUrl, signedDownloadUrl, unitLabel, updateReactor,
  type Reactor, type Unit,
} from '@/lib/armory'
import LabFrame from './LabFrame'
import NoteLinker from './NoteLinker'

// ⚛ 아크리액터 목록 — 스킬트리 아래
//   리액터 = 물리모델. 이름 · 무엇을 모델링하나 · 핵심 식, 장착한 슈트, 📘 매뉴얼(서가 노트).
//   실체 칸: ▶ 모델 시험대 HTML(그 모델 하나만 떼어 돌려 보는 단독 실행본) · 📦 소스 · 📐 노트

const errMsg = (e: unknown) => String((e as { message?: string })?.message ?? e)
const inp = 'mt-1 w-full bg-gray-950 border border-gray-800 rounded-lg px-2.5 py-1.5 text-sm text-white'

function ReactorForm({ r, onDone }: { r?: Reactor; onDone: () => void }) {
  const [f, setF] = useState({ code: r?.code ?? '', name: r?.name ?? '', physics: r?.physics ?? '', equations: r?.equations ?? '' })
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const save = async () => {
    setBusy(true); setErr('')
    try { if (r) await updateReactor(r.id, f); else await createReactor(f); onDone() }
    catch (e) { setErr(errMsg(e)) } finally { setBusy(false) }
  }
  return (
    <div className="bg-gray-900 rounded-2xl p-4 border border-cyan-500/30 grid grid-cols-4 gap-2">
      <label className="text-[11px] text-gray-500">번호<input className={inp} value={f.code} onChange={e => setF({ ...f, code: e.target.value })} placeholder="R1" /></label>
      <label className="text-[11px] text-gray-500 col-span-3">이름<input className={inp} value={f.name} onChange={e => setF({ ...f, name: e.target.value })} placeholder="PCS 1차 지연 응답" /></label>
      <label className="text-[11px] text-gray-500 col-span-4">무엇을 모델링하나 (한 줄)
        <input className={inp} value={f.physics} onChange={e => setF({ ...f, physics: e.target.value })} placeholder="지령 → 출력이 시정수 τ 로 따라가는 PCS, 출력 한도 포화" />
      </label>
      <label className="text-[11px] text-gray-500 col-span-4">핵심 식 · 가정
        <textarea rows={3} className={inp} value={f.equations} onChange={e => setF({ ...f, equations: e.target.value })} placeholder={'τ·dP/dt = P_ref − P\n|P| ≤ P_max'} />
      </label>
      {err && <p className="col-span-full text-xs text-red-400">{err}</p>}
      <div className="col-span-full flex justify-end gap-2">
        <button onClick={onDone} className="text-xs text-gray-400 hover:text-white px-3 py-1.5">취소</button>
        <button onClick={save} disabled={busy || !f.name.trim()} className="text-xs bg-cyan-600 hover:bg-cyan-500 disabled:opacity-40 rounded-lg px-3 py-1.5 font-semibold">저장</button>
      </div>
    </div>
  )
}

// ── 실체: 리액터 파일 세 칸 ─────────────────────────────────────────
const SLOT_LABEL: Record<Slot, string> = { html: '모델 시험대 HTML', zip: '소스 zip', note: '제1원리 노트' }
const rPath = (r: Reactor, s: Slot) => s === 'html' ? r.html_path : s === 'zip' ? r.zip_path : r.note_path
const rName = (r: Reactor, s: Slot) => s === 'html' ? r.html_name : s === 'zip' ? r.zip_name : r.note_name
const rSize = (r: Reactor, s: Slot) => s === 'html' ? r.html_size : s === 'zip' ? r.zip_size : null

function ReactorFiles({ r, running, onRun }: { r: Reactor; running: boolean; onRun: () => void }) {
  const [busy, setBusy] = useState<Slot | null>(null)
  const [err, setErr] = useState('')
  const put = async (s: Slot, f: File | undefined) => {
    if (!f) return
    setBusy(s); setErr('')
    try { await putReactorSlot(r, s, f) } catch (e) { setErr(errMsg(e)) } finally { setBusy(null) }
  }
  const open = async (s: Slot) => {
    const path = rPath(r, s)
    if (!path) return
    if (s === 'html') return onRun()
    const url = s === 'zip' ? await signedDownloadUrl(path, rName(r, s) ?? 'source.zip') : await signedArmoryUrl(path)
    if (url) window.open(url, '_blank', 'noopener')
  }
  return (
    <div className="bg-gray-900 rounded-2xl p-4 border border-gray-800">
      <p className="text-sm font-bold mb-1">⚙ 실체</p>
      <p className="text-[11px] text-gray-500 mb-2">이 물리모델 하나만 떼어 돌려 보는 단독 실행본과 그 소스. 비어 있으면 아직 각 슈트 안에만 들어 있다는 뜻이에요.</p>
      <ul className="space-y-1.5">
        {SLOTS.map(s => {
          const has = !!rPath(r, s)
          return (
            <li key={s} className="flex items-center gap-2 text-xs">
              <span className={has ? '' : 'opacity-30'}>{SLOT_META[s].icon}</span>
              <span className="w-28 shrink-0 text-gray-400">{SLOT_LABEL[s]}</span>
              {has ? (
                <>
                  <button onClick={() => open(s)} className="truncate text-cyan-200 hover:text-white text-left min-w-0">
                    {s === 'html' ? (running ? '▼ 닫기' : '▶ 실행') : '열기'} · {rName(r, s)} <span className="text-gray-600">{fmtSize(rSize(r, s))}</span>
                  </button>
                  <button title="지우기" onClick={() => { if (confirm(`${SLOT_LABEL[s]} 파일을 지울까요?`)) clearReactorSlot(r, s).catch(e => setErr(errMsg(e))) }}
                    className="ml-auto text-gray-600 hover:text-red-400 px-1">✕</button>
                </>
              ) : <span className="text-gray-600">없음</span>}
              <label className={`${has ? '' : 'ml-auto'} text-[11px] text-cyan-300 hover:text-cyan-200 cursor-pointer shrink-0`}>
                {busy === s ? '올리는 중…' : has ? '바꾸기' : '+ 올리기'}
                <input type="file" accept={SLOT_META[s].accept} className="hidden" disabled={!!busy}
                  onChange={e => { put(s, e.target.files?.[0]); e.target.value = '' }} />
              </label>
            </li>
          )
        })}
      </ul>
      {err && <p className="text-xs text-red-400 mt-2">{err}</p>}
    </div>
  )
}

function ReactorCard({ r, units, open, onToggle }: { r: Reactor; units: Unit[]; open: boolean; onToggle: () => void }) {
  const [edit, setEdit] = useState(false)
  const [mounting, setMounting] = useState(false)
  const [err, setErr] = useState('')
  const [running, setRunning] = useState(false)
  const mounted = units.filter(u => r.unitIds.includes(u.id))
  if (edit) return <ReactorForm r={r} onDone={() => setEdit(false)} />
  return (
    <div id={`reactor-${r.id}`} className={`rounded-2xl border transition ${open ? 'border-cyan-400/60 bg-cyan-950/20' : 'border-gray-800 bg-gray-900'}`}>
      <button onClick={onToggle} className="w-full text-left px-4 py-3 flex items-start gap-3">
        <span className="text-2xl leading-none drop-shadow-[0_0_6px_#22d3ee]">⚛</span>
        <div className="min-w-0 flex-1">
          <p className="text-sm font-bold text-cyan-100">{reactorLabel(r)}</p>
          {r.physics && <p className="text-[11px] text-gray-400 leading-snug">{r.physics}</p>}
        </div>
        <span className="text-[11px] text-gray-500 shrink-0">
          <span className={r.html_path ? 'text-cyan-300' : 'text-gray-600'}>{r.html_path ? '▶ 시험대' : '실체 없음'}</span> · 🦾 {mounted.length}벌 · 📘 {r.noteIds.length}
        </span>
      </button>
      {open && (
        <div className="px-4 pb-4 grid md:grid-cols-2 gap-3">
          <div className="space-y-3">
            {r.equations && (
              <pre className="text-[12px] text-cyan-100/90 bg-gray-950 border border-gray-800 rounded-xl p-3 whitespace-pre-wrap font-mono">{r.equations}</pre>
            )}
            <ReactorFiles r={r} running={running} onRun={() => setRunning(v => !v)} />
            <div className="bg-gray-900 rounded-2xl p-4 border border-gray-800">
              <div className="flex items-center gap-2 mb-2">
                <p className="text-sm font-bold flex-1">🦾 장착한 슈트</p>
                <button onClick={() => setMounting(v => !v)} className="text-[11px] text-cyan-300 hover:text-cyan-200">{mounting ? '닫기' : '+ 장착'}</button>
              </div>
              {mounted.length === 0 ? <p className="text-[11px] text-gray-600">아직 이 리액터를 쓰는 슈트가 없어요.</p> : (
                <ul className="flex flex-wrap gap-1.5">
                  {mounted.map(u => (
                    <li key={u.id} className="flex items-center gap-1 text-xs bg-gray-950 border border-gray-800 rounded-lg pl-2 pr-1 py-1">
                      <Link href={`/armory/${u.id}`} className="text-gray-200 hover:text-white">{unitLabel(u)}</Link>
                      <button title="떼기" onClick={() => setMount(u.id, r.id, false).catch(e => setErr(errMsg(e)))}
                        className="text-gray-600 hover:text-red-400 px-1">✕</button>
                    </li>
                  ))}
                </ul>
              )}
              {mounting && (
                <div className="mt-3 pt-3 border-t border-gray-800 flex flex-wrap gap-1.5">
                  {units.filter(u => !r.unitIds.includes(u.id)).map(u => (
                    <button key={u.id} onClick={() => setMount(u.id, r.id, true).catch(e => setErr(errMsg(e)))}
                      className="text-xs text-gray-400 hover:text-white bg-gray-950 border border-gray-800 hover:border-cyan-500/50 rounded-lg px-2 py-1">
                      + {unitLabel(u)}
                    </button>
                  ))}
                </div>
              )}
            </div>
            <div className="flex gap-3 text-[11px]">
              <button onClick={() => setEdit(true)} className="text-gray-400 hover:text-white">✎ 고치기</button>
              <button onClick={() => {
                if (!confirm(`'${reactorLabel(r)}' 리액터를 지울까요?\n슈트에서 떼어지고 매뉴얼 연결도 끊겨요. 슈트와 노트 자체는 남아요.`)) return
                deleteReactor(r.id).catch(e => setErr(errMsg(e)))
              }} className="text-gray-600 hover:text-red-400">🗑 지우기</button>
            </div>
            {err && <p className="text-xs text-red-400">{err}</p>}
          </div>
          <NoteLinker noteIds={r.noteIds} title="📘 매뉴얼 (제1원리 노트 · 설계도)" empty="서가 노트를 매뉴얼로 이어 두세요."
            onToggle={(noteId, on) => linkReactorNote(r.id, noteId, on)} />
          {running && r.html_path && (
            <div className="md:col-span-2"><LabFrame path={r.html_path} title={`${reactorLabel(r)} — 모델 시험대`} /></div>
          )}
        </div>
      )}
    </div>
  )
}

export default function ReactorPanel({ reactors, units, ready, error, selected, onSelect }: {
  reactors: Reactor[]
  units: Unit[]
  ready: boolean
  error: string
  selected: string | null
  onSelect: (id: string | null) => void
}) {
  const [adding, setAdding] = useState(false)
  if (!ready) {
    return (
      <div className="bg-cyan-500/5 border border-cyan-500/30 rounded-xl p-4 text-sm text-cyan-200">
        ⚛ 아크리액터(물리모델)를 쓰려면 Supabase SQL Editor 에서 <code className="text-cyan-100">supabase/armory_reactor_migration.sql</code> 을 한 번 실행해 주세요.
        그 전에도 슈트와 계승은 위 스킬트리에 그대로 보여요.
        {error && <p className="text-[11px] text-cyan-400/60 mt-1">{error}</p>}
      </div>
    )
  }
  return (
    <section className="space-y-2.5">
      <div className="flex items-center gap-2">
        <h2 className="text-sm font-bold flex-1">⚛ 아크리액터 <span className="text-gray-500 font-normal">— 물리모델. 여러 슈트가 같이 장착해요</span></h2>
        <button onClick={() => setAdding(v => !v)} className="text-xs bg-cyan-700 hover:bg-cyan-600 rounded-lg px-3 py-1.5 font-semibold">
          {adding ? '닫기' : '+ 리액터'}
        </button>
      </div>
      {adding && <ReactorForm onDone={() => setAdding(false)} />}
      {reactors.length === 0 && !adding && (
        <p className="text-[12px] text-gray-500">아직 리액터가 없어요. 여러 랩이 같이 쓰는 물리모델(예: PCS 1차 지연, 배터리 SOC·열, 위층 MPC)을 하나씩 만들고 슈트에 장착해 보세요.</p>
      )}
      <div className="grid gap-2">
        {reactors.map(r => (
          <ReactorCard key={r.id} r={r} units={units} open={selected === r.id}
            onToggle={() => onSelect(selected === r.id ? null : r.id)} />
        ))}
      </div>
    </section>
  )
}
