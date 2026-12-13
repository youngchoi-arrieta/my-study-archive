'use client'

import { useState } from 'react'
import { fmtSize, STATUS_META, STATUS_ORDER, type Lesson, type Status } from '@/lib/studio-db'

// 레슨 하나 손보기 — 아래에서 올라오는 판. 선반 옮기기 · 상태 · 메모 · 삭제.

export default function LessonSheet({
  lesson, shelves, onSave, onDelete, onClose,
}: {
  lesson: Lesson
  shelves: string[]
  onSave: (patch: Partial<Lesson>) => void
  onDelete: () => void
  onClose: () => void
}) {
  const [memo, setMemo] = useState(lesson.memo)
  const [shelf, setShelf] = useState(lesson.shelf)
  const [status, setStatus] = useState<Status>(lesson.status)

  const save = () => { onSave({ memo: memo.trim(), shelf, status }); onClose() }

  return (
    <div className="fixed inset-0 z-[55] flex items-end justify-center bg-black/60 sm:items-center" onClick={onClose}>
      <div className="w-full max-w-xl rounded-t-2xl border border-gray-800 bg-gray-900 p-5 sm:rounded-2xl" onClick={e => e.stopPropagation()}>
        <div className="mb-1 text-lg font-bold text-gray-100">{lesson.title}</div>
        <div className="mb-4 text-xs text-gray-500">{lesson.fileName} · {fmtSize(lesson.size)} · 가져온 날 {new Date(lesson.updatedAt).toLocaleDateString('ko-KR')}</div>

        <div className="mb-1 text-sm font-semibold text-gray-400">상태</div>
        <div className="mb-4 grid grid-cols-4 gap-2">
          {STATUS_ORDER.map(s => (
            <button key={s} onClick={() => setStatus(s)}
              className={`h-11 rounded-xl border text-sm font-semibold ${status === s ? STATUS_META[s].cls + ' ring-2 ring-blue-500/60' : 'border-gray-800 bg-gray-950 text-gray-400'}`}>
              {STATUS_META[s].label}
            </button>
          ))}
        </div>

        <div className="mb-1 text-sm font-semibold text-gray-400">선반</div>
        <select value={shelf} onChange={e => setShelf(e.target.value)}
          className="mb-4 h-11 w-full rounded-xl border border-gray-700 bg-gray-950 px-3 text-gray-100">
          {shelves.map(s => <option key={s} value={s}>{s}</option>)}
        </select>

        <div className="mb-1 text-sm font-semibold text-gray-400">메모</div>
        <textarea value={memo} onChange={e => setMemo(e.target.value)} rows={3} placeholder="한 줄이면 충분 — 어디서 막혔는지, 다음에 볼 곳"
          className="mb-5 w-full rounded-xl border border-gray-700 bg-gray-950 p-3 text-gray-100 placeholder:text-gray-600" />

        <div className="flex items-center gap-2">
          <button onClick={() => { if (confirm(`'${lesson.title}'을(를) 이 기기에서 지울까? 진도도 같이 지워져.`)) { onDelete(); onClose() } }}
            className="h-11 rounded-xl px-4 text-sm font-semibold text-red-400 hover:bg-red-500/10">삭제</button>
          <div className="flex-1" />
          <button onClick={onClose} className="h-11 rounded-xl px-4 text-sm text-gray-400 hover:bg-gray-800">취소</button>
          <button onClick={save} className="h-11 rounded-xl bg-blue-600 px-5 text-sm font-bold text-white hover:bg-blue-500">저장</button>
        </div>
      </div>
    </div>
  )
}
