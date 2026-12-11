'use client'

import { useCallback, useEffect, useMemo, useState } from 'react'
import Link from 'next/link'
import {
  ExamFile, PRINCIPLES, CATALOG_REL,
  loadExamFiles, parseCsv, catalogToRow, upsertCatalog, relPathOf,
  shouldUpload, uploadExamFile, openExamFile, gridColumn,
} from '@/lib/examFiles'
import { denkenSolveHref } from '@/lib/suryeonjangDenken'

// 전기직 수련장
// -------------------------------------------------------------------
// 구드 「03_공부/전기직 수련장」을 앱으로 옮긴 자료 DB.
// 실물은 시험 → 과목 폴더에 한 부씩, 연도별·원리별은 여기서 보기로 만든다.
// 시험지·해답은 비공개 버킷에서 서명 URL로 열고, 교재는 구드 경로만 보여준다.

type View = 'list' | 'grid' | 'prin'
const uniq = (a: (string | number | null | undefined)[]) =>
  Array.from(new Set(a.filter((x): x is string | number => x !== null && x !== undefined && x !== ''))).map(String).sort()

function Sel({ value, onChange, label, options }: {
  value: string; onChange: (v: string) => void; label: string; options: { v: string; t: string }[]
}) {
  return (
    <select value={value} onChange={e => onChange(e.target.value)}
      className="bg-gray-900 border border-gray-800 rounded-lg px-2 py-1.5 text-xs text-gray-200">
      <option value="">{label}</option>
      {options.map(o => <option key={o.v} value={o.v}>{o.t}</option>)}
    </select>
  )
}

const Chip = ({ p }: { p: string }) => (
  <span className="inline-block text-[10px] bg-blue-950 text-blue-300 rounded-full px-1.5 mr-1 mb-0.5 whitespace-nowrap">
    {p} {PRINCIPLES[p] ?? ''}
  </span>
)

export default function SuryeonjangPage() {
  const [files, setFiles] = useState<ExamFile[]>([])
  const [loading, setLoading] = useState(true)
  const [view, setView] = useState<View>('list')
  const [fSec, setFSec] = useState('10_시험')
  const [fExam, setFExam] = useState('')
  const [fSubj, setFSubj] = useState('')
  const [fYear, setFYear] = useState('')
  const [fKind, setFKind] = useState('')
  const [fPrin, setFPrin] = useState('')
  const [q, setQ] = useState('')
  const [limit, setLimit] = useState(300)
  const [syncOpen, setSyncOpen] = useState(false)
  const [sync, setSync] = useState<{ phase: string; done: number; total: number; errors: string[] } | null>(null)

  const reload = useCallback(async () => {
    setLoading(true)
    setFiles(await loadExamFiles())
    setLoading(false)
  }, [])
  useEffect(() => { reload() }, [reload])

  // ── 필터 ──────────────────────────────────────────────────────────
  const base = useMemo(() => files.filter(f =>
    (!fSec || f.section === fSec) && (!fExam || f.exam === fExam)), [files, fSec, fExam])
  const rows = useMemo(() => {
    const k = q.trim().toLowerCase()
    return base.filter(f =>
      (!fSubj || f.subject === fSubj) &&
      (!fYear || String(f.year) === fYear) &&
      (!fKind || f.kind === fKind) &&
      (!fPrin || f.principles.includes(fPrin)) &&
      (!k || (f.name + ' ' + f.path).toLowerCase().includes(k)))
  }, [base, fSubj, fYear, fKind, fPrin, q])

  const examOpts = uniq(files.filter(f => !fSec || f.section === fSec).map(f => f.exam)).map(v => ({ v, t: v }))
  const uploaded = files.filter(f => f.storage_path).length
  const target = files.filter(shouldUpload).length

  // ── 열기: 팝업 차단을 피하려고 창을 먼저 연 뒤 서명 URL을 넣는다 ─────
  const open = async (f: ExamFile) => {
    if (!f.storage_path) return
    const w = window.open('', '_blank')
    const url = await openExamFile(f)
    if (url && w) w.location.href = url
    else { w?.close(); alert('열 수 없음 — 서명 URL을 못 받았어') }
  }

  // ── 동기화: 수련장 폴더를 통째로 고르면 catalog upsert + PDF 업로드 ──
  const onPick = async (list: FileList | null) => {
    if (!list?.length) return
    const all = Array.from(list)
    const byRel = new Map(all.map(f => [relPathOf(f), f]))
    const cat = byRel.get(CATALOG_REL)
    if (!cat) { alert(`폴더 안에 ${CATALOG_REL} 이 없어. 「전기직 수련장」 폴더 자체를 골라줘.`); return }
    const errors: string[] = []

    setSync({ phase: '카탈로그 반영', done: 0, total: 1, errors })
    const catRows = parseCsv(await cat.text()).map(catalogToRow)
    const err = await upsertCatalog(catRows)
    if (err) { setSync({ phase: '카탈로그 실패', done: 0, total: 1, errors: [err] }); return }
    const fresh = await loadExamFiles()
    setFiles(fresh)

    const todo = fresh.filter(f => shouldUpload(f) && !f.storage_path && byRel.has(f.path))
    let done = 0
    setSync({ phase: 'PDF 업로드', done, total: todo.length, errors })
    const queue = [...todo]
    const worker = async () => {
      for (let f = queue.shift(); f; f = queue.shift()) {
        let e = await uploadExamFile(f, byRel.get(f.path)!)
        if (e) e = await uploadExamFile(f, byRel.get(f.path)!) // 한 번 재시도
        if (e) errors.push(`${f.name}: ${e}`)
        done++
        setSync({ phase: 'PDF 업로드', done, total: todo.length, errors: [...errors] })
      }
    }
    await Promise.all([worker(), worker(), worker()])
    setSync({ phase: errors.length ? '끝 (일부 실패)' : '끝', done, total: todo.length, errors })
    reload()
  }

  // ── 렌더 ──────────────────────────────────────────────────────────
  const nameCell = (f: ExamFile) => {
    const solve = denkenSolveHref(f)
    return (
      <>
        {f.storage_path
          ? <button onClick={() => open(f)} className="text-blue-400 hover:underline text-left">{f.name}</button>
          : <span className="text-gray-400" title={`구드: 03_공부\\전기직 수련장\\${f.path}`}>{f.name} <span className="text-[10px] text-gray-600">구드</span></span>}
        {solve && <Link href={solve} className="ml-2 text-[10px] text-emerald-400 hover:text-white whitespace-nowrap">풀기 →</Link>}
      </>
    )
  }

  const listView = (
    <>
      <div className="overflow-x-auto">
        <table className="w-full text-xs">
          <thead className="text-gray-500">
            <tr className="border-b border-gray-800">
              {['시험', '구분', '과목', '연도', '종류', '원리', '파일', 'MB'].map(h =>
                <th key={h} className="text-left font-medium py-2 pr-3">{h}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, limit).map(f => (
              <tr key={f.path} className="border-b border-gray-900 align-top">
                <td className="py-1.5 pr-3 text-gray-300 whitespace-nowrap">{f.exam || f.section}</td>
                <td className="py-1.5 pr-3 text-gray-500">{f.stage}</td>
                <td className="py-1.5 pr-3">{f.subject}</td>
                <td className="py-1.5 pr-3 tabular-nums">{f.year}</td>
                <td className="py-1.5 pr-3 text-gray-400">{f.kind}</td>
                <td className="py-1.5 pr-3">{f.principles.map(p => <Chip key={p} p={p} />)}</td>
                <td className="py-1.5 pr-3 break-all">{nameCell(f)}</td>
                <td className="py-1.5 text-right tabular-nums text-gray-500">{f.size_mb}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > limit &&
        <button onClick={() => setLimit(l => l + 300)} className="mt-3 text-xs text-gray-400 hover:text-white">
          더 보기 ({rows.length - limit}개 남음)
        </button>}
    </>
  )

  const gridView = (() => {
    const exams = uniq(rows.filter(f => f.year && (f.kind === '문제' || f.kind === '해답')).map(f => f.exam))
    if (!exams.length) return <p className="text-sm text-gray-500">연도가 붙은 문제지가 없어. 시험을 하나 골라 봐.</p>
    return exams.map(ex => {
      const E = rows.filter(f => f.exam === ex && f.year)
      const multi = new Set(E.filter(f => f.kind === '문제').map(f => f.stage)).size > 1
      const cols = uniq(E.filter(f => f.kind === '문제').map(f => gridColumn(f, multi)))
      const years = uniq(E.map(f => f.year)).reverse()
      return (
        <div key={ex} className="mb-8">
          <h3 className="text-sm font-bold mb-2">{ex}</h3>
          <div className="overflow-x-auto">
            <table className="text-xs">
              <thead className="text-gray-500">
                <tr>
                  <th className="text-left font-medium py-1.5 pr-4">연도</th>
                  {cols.map(c => <th key={c} className="font-medium py-1.5 px-2 whitespace-nowrap">{c}</th>)}
                  <th className="font-medium py-1.5 px-2">해답</th>
                </tr>
              </thead>
              <tbody>
                {years.map(y => (
                  <tr key={y} className="border-t border-gray-900">
                    <td className="py-1.5 pr-4 font-semibold tabular-nums">{y}</td>
                    {cols.map(c => {
                      const fs = E.filter(f => String(f.year) === y && f.kind === '문제' && gridColumn(f, multi) === c)
                      return (
                        <td key={c} className="text-center px-2">
                          {fs.length ? fs.map((f, i) => (
                            <button key={f.path} onClick={() => open(f)} title={f.name}
                              disabled={!f.storage_path}
                              className={`mx-0.5 ${f.storage_path ? 'text-blue-400 hover:text-white' : 'text-gray-600 cursor-default'}`}>
                              {fs.length > 1 ? i + 1 : '●'}
                            </button>
                          )) : <span className="text-gray-800">·</span>}
                        </td>
                      )
                    })}
                    <td className="text-center px-2">
                      {E.filter(f => String(f.year) === y && f.kind === '해답').map(f => (
                        <button key={f.path} onClick={() => open(f)} title={f.name} disabled={!f.storage_path}
                          className="mx-0.5 text-gray-400 hover:text-white">해</button>
                      ))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )
    })
  })()

  const prinView = (
    <div className="grid md:grid-cols-2 gap-3">
      {Object.keys(PRINCIPLES).map(p => {
        const P = files.filter(f => f.principles.includes(p) && (!fExam || f.exam === fExam || f.kind === '교재'))
        if (!P.length) return null
        const byEx = new Map<string, number>()
        P.filter(f => f.kind === '문제').forEach(f => {
          const k = `${f.exam}${f.subject ? ' · ' + f.subject : ''}`
          byEx.set(k, (byEx.get(k) ?? 0) + 1)
        })
        const books = P.filter(f => f.kind === '교재')
        return (
          <div key={p} className="bg-gray-900 rounded-xl p-4">
            <h3 className="text-sm font-bold mb-2">{p} {PRINCIPLES[p]}</h3>
            <p className="text-[11px] text-gray-400 mb-2">
              <span className="text-gray-600">기출 </span>
              {Array.from(byEx).sort().map(([k, n]) => `${k} (${n})`).join(' · ') || '—'}
            </p>
            <p className="text-[11px] text-gray-500">
              <span className="text-gray-600">교재 {books.length}권 </span>
              {books.slice(0, 8).map(b => b.name.replace(/\.[^.]+$/, '').slice(0, 40)).join(' · ')}
              {books.length > 8 ? ' …' : ''}
            </p>
            <button onClick={() => { setFSec(''); setFExam(''); setFPrin(p); setView('list') }}
              className="mt-2 text-[11px] text-blue-400 hover:text-white">목록으로 보기 →</button>
          </div>
        )
      })}
    </div>
  )

  return (
    <main className="min-h-screen bg-gray-950 text-white p-6 md:p-8">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <Link href="/dashboard/certs" className="text-xs text-gray-600 hover:text-gray-400 transition">← 자격증</Link>
        </div>

        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold mb-1">⚡ 전기직 수련장</h1>
            <p className="text-gray-500 text-sm">
              시험 → 과목에 한 부씩 · 연도별·원리별은 보기로 · 파일 {files.length}개 중 시험지 {uploaded}/{target} 업로드됨
            </p>
          </div>
          <button onClick={() => setSyncOpen(o => !o)}
            className="shrink-0 px-3 py-1.5 rounded-lg text-xs font-bold bg-gray-900 text-gray-400 hover:text-white transition">
            ⟳ 구드와 동기화
          </button>
        </div>

        {syncOpen && (
          <div className="bg-gray-900 rounded-xl p-4 mb-6 text-xs text-gray-300">
            <p className="mb-2">
              구드의 <b>「03_공부 › 전기직 수련장」 폴더 자체</b>를 골라줘. <code>00_지도/catalog.csv</code>로 목록을 갱신하고,
              아직 안 올라간 시험지·해답·분석 PDF만 비공개 버킷에 올려(교재·편입·보관은 안 올림).
              브라우저가 &quot;파일 N개를 업로드할까요?&quot;라고 물으면 허용하면 돼 — 실제로 보내는 건 시험지뿐이야.
            </p>
            <input type="file" multiple onChange={e => onPick(e.target.files)}
              {...{ webkitdirectory: '', directory: '' }}
              className="text-xs file:mr-3 file:rounded-lg file:border-0 file:bg-blue-600 file:px-3 file:py-1.5 file:text-white" />
            {sync && (
              <div className="mt-3">
                <p>{sync.phase} — {sync.done}/{sync.total}</p>
                <div className="h-1.5 bg-gray-800 rounded mt-1">
                  <div className="h-1.5 bg-blue-600 rounded" style={{ width: `${sync.total ? (100 * sync.done) / sync.total : 0}%` }} />
                </div>
                {sync.errors.length > 0 && (
                  <ul className="mt-2 text-red-400 max-h-32 overflow-auto">{sync.errors.map(e => <li key={e}>{e}</li>)}</ul>
                )}
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-center gap-2 mb-4">
          {(['list', 'grid', 'prin'] as View[]).map(v => (
            <button key={v} onClick={() => setView(v)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition ${view === v ? 'bg-blue-600 text-white' : 'bg-gray-900 text-gray-400 hover:text-white'}`}>
              {v === 'list' ? '목록' : v === 'grid' ? '연도×과목' : '원리'}
            </button>
          ))}
          <span className="w-2" />
          <Sel value={fSec} onChange={v => { setFSec(v); setFExam('') }} label="구역 전체"
            options={['10_시험', '20_원리', '30_내 분석', '90_보관'].map(v => ({ v, t: v }))} />
          <Sel value={fExam} onChange={setFExam} label="시험 전체" options={examOpts} />
          <Sel value={fSubj} onChange={setFSubj} label="과목 전체" options={uniq(base.map(f => f.subject)).map(v => ({ v, t: v }))} />
          <Sel value={fYear} onChange={setFYear} label="연도 전체" options={uniq(base.map(f => f.year)).reverse().map(v => ({ v, t: v }))} />
          <Sel value={fKind} onChange={setFKind} label="종류 전체" options={uniq(base.map(f => f.kind)).map(v => ({ v, t: v }))} />
          <Sel value={fPrin} onChange={setFPrin} label="원리 전체"
            options={Object.entries(PRINCIPLES).map(([v, t]) => ({ v, t: `${v} ${t}` }))} />
          <input value={q} onChange={e => setQ(e.target.value)} placeholder="파일명·경로 검색"
            className="bg-gray-900 border border-gray-800 rounded-lg px-2 py-1.5 text-xs min-w-[180px]" />
          <span className="ml-auto text-xs text-gray-600">{rows.length}개</span>
        </div>

        {loading ? <p className="text-sm text-gray-500">불러오는 중…</p>
          : files.length === 0
            ? <p className="text-sm text-gray-500">아직 비어 있어. 오른쪽 위 「구드와 동기화」로 수련장 폴더를 골라줘.</p>
            : view === 'list' ? listView : view === 'grid' ? gridView : prinView}
      </div>
    </main>
  )
}
