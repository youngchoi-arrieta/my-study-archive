'use client'

import { useState } from 'react'
import type { Mark } from '@/lib/training/plan'

export const MARKS: { v: Mark; sign: string; text: string; on: string }[] = [
  { v: 'o', sign: '○', text: '혼자 풀었다', on: 'bg-emerald-800 border-emerald-500 text-white' },
  { v: 'd', sign: '△', text: '보고 이해했다', on: 'bg-amber-800 border-amber-500 text-white' },
  { v: 'x', sign: '×', text: '다시 볼래', on: 'bg-rose-900 border-rose-500 text-white' },
]
export const signOf = (m: Mark | undefined) => MARKS.find(x => x.v === m)?.sign ?? '·'

export default function MarkButtons({ value, onMark }: { value: Mark | undefined; onMark: (m: Mark) => Promise<void> }) {
  const [err, setErr] = useState('')
  const click = async (m: Mark) => {
    setErr('')
    try { await onMark(m) } catch (e) { setErr(e instanceof Error ? e.message : String(e)) }
  }
  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="자기 평가">
        {MARKS.map(m => (
          <button key={m.v} onClick={() => click(m.v)} aria-pressed={value === m.v}
            className={`rounded-lg border px-4 py-2 text-sm transition ${value === m.v ? m.on : 'border-gray-700 text-gray-300 hover:bg-gray-800'}`}>
            <span className="mr-1.5 text-base">{m.sign}</span>{m.text}
          </button>
        ))}
      </div>
      {err && <p className="mt-2 text-sm text-rose-400">저장하지 못했어요: {err}</p>}
    </div>
  )
}
