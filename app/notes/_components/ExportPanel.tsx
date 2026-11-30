'use client'

import { useState } from 'react'
import type { Note, NoteTag } from '@/lib/notes'
import { exportShelf } from '@/lib/notesExport'

// 서가 내보내기 — 지금 로그인한 상태 그대로 저장소에서 받아 zip 하나로 묶는다 (키 필요 없음)
export default function ExportPanel({ all, visible, filtered, tags, onClose }: {
  all: Note[]
  visible: Note[]
  filtered: boolean          // 검색·태그 필터가 걸려 있나
  tags: NoteTag[]
  onClose: () => void
}) {
  const [includeCompany, setIncludeCompany] = useState(false)
  const [onlyVisible, setOnlyVisible] = useState(false)
  const [prog, setProg] = useState<[number, number] | null>(null)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')

  const base = onlyVisible && filtered ? visible : all
  const company = base.filter(n => n.scope === 'company').length
  const count = includeCompany ? base.length : base.length - company

  const run = async () => {
    setErr(''); setMsg('')
    try {
      const r = await exportShelf(base, tags, { includeCompany, onProgress: (d, t) => setProg([d, t]) })
      const url = URL.createObjectURL(r.blob)
      const a = document.createElement('a')
      a.href = url; a.download = r.fileName
      document.body.appendChild(a); a.click(); a.remove()
      setTimeout(() => URL.revokeObjectURL(url), 60_000)
      setMsg(`${r.count}권을 ${r.fileName}(${(r.blob.size / 1048576).toFixed(1)} MB)로 받았어요.` +
        (r.skipped.length ? ` 받지 못한 파일 ${r.skipped.length}개는 zip 안 INDEX.md 맨 아래에 적어 뒀어요.` : ''))
    } catch (e) {
      setErr(String((e as { message?: string })?.message ?? e))
    } finally {
      setProg(null)
    }
  }

  const busy = prog !== null
  return (
    <div className="mb-5 rounded-xl border border-gray-800 bg-gray-900/60 p-4 text-sm">
      <div className="flex items-start justify-between gap-3 mb-2">
        <div>
          <p className="font-semibold">⬇ 서가 내보내기</p>
          <p className="text-[11px] text-gray-500 mt-0.5">
            PDF와 위젯 HTML을 <b className="text-gray-400">범위 / 성격 태그 / 날짜_제목</b> 폴더로 묶은 zip 하나 + 전체 목록(INDEX.md · index.csv)
          </p>
        </div>
        <button onClick={onClose} disabled={busy} className="text-xs text-gray-500 hover:text-gray-300 disabled:opacity-40">닫기</button>
      </div>

      <div className="flex flex-col gap-1.5 my-3">
        <label className="flex items-center gap-2 text-xs text-gray-300">
          <input type="checkbox" checked={includeCompany} disabled={busy} onChange={e => setIncludeCompany(e.target.checked)} />
          회사 노트도 넣기 <span className="text-gray-600">({company}권 · 기본은 뺌. 넣으면 「회사」 폴더로 따로 감)</span>
        </label>
        {filtered && (
          <label className="flex items-center gap-2 text-xs text-gray-300">
            <input type="checkbox" checked={onlyVisible} disabled={busy} onChange={e => setOnlyVisible(e.target.checked)} />
            지금 검색·태그 필터에 걸린 노트만 <span className="text-gray-600">({visible.length}권)</span>
          </label>
        )}
      </div>

      <div className="flex items-center gap-3">
        <button onClick={run} disabled={busy || !count}
          className="text-xs font-semibold rounded-lg px-3 py-1.5 bg-blue-600 hover:bg-blue-500 disabled:opacity-40">
          {busy ? `받는 중 ${prog![0]} / ${prog![1]}` : `${count}권 내보내기`}
        </button>
        {busy && <span className="text-[11px] text-gray-500">창을 닫지 마세요 — 파일을 하나씩 받아 묶는 중</span>}
      </div>
      {msg && <p className="text-xs text-emerald-400 mt-2">{msg}</p>}
      {err && <p className="text-xs text-red-400 mt-2">내보내지 못했어요: {err}</p>}
    </div>
  )
}
