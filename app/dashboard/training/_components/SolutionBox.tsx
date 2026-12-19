'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { previewLatex } from '@/lib/training/math'
import { Solution, openSolutionPdf, saveLatex, uploadSolutionPdf } from '@/lib/training/store'

// 도전 문제에 붙이는 내 풀이 — LaTeX 원문 또는 Overleaf 에서 만든 PDF

export default function SolutionBox({ cardId, solution, onChange }: {
  cardId: string; solution: Solution | undefined; onChange: (patch: Partial<Solution>) => void   // 바뀐 칸만 — 저장과 PDF 올리기가 겹쳐도 서로 안 지운다
}) {
  const [latex, setLatex] = useState(solution?.latex ?? '')
  const [preview, setPreview] = useState(false)
  const [msg, setMsg] = useState('')
  const saved = solution?.latex ?? ''
  const pdf = solution?.pdf_path ?? null
  const html = useMemo(() => (preview ? previewLatex(latex) : ''), [preview, latex])

  const run = async (label: string, job: () => Promise<void>) => {
    setMsg(`${label} 중…`)
    try { await job(); setMsg(`${label} 완료`) }
    catch (e) { setMsg(`${label} 실패: ${e instanceof Error ? e.message : String(e)}`) }
  }
  const save = () => {
    if (latex !== saved) run('저장', async () => { await saveLatex(cardId, latex); onChange({ latex }) })
  }
  // 손을 멈추면 1초 뒤 저장하고, 다른 문제로 넘어갈 때 남은 것도 저장한다
  const keep = useRef({ save, dirty: false })
  useEffect(() => { keep.current = { save, dirty: latex !== saved } })
  useEffect(() => {
    if (latex === saved) return
    const t = setTimeout(() => keep.current.save(), 1000)
    return () => clearTimeout(t)
  }, [latex, saved])
  useEffect(() => () => { if (keep.current.dirty) keep.current.save() }, [])
  const upload = (f: File | undefined) => {
    if (!f) return
    run('PDF 올리기', async () => {
      const path = await uploadSolutionPdf(cardId, f)
      onChange({ pdf_path: path })
    })
  }
  const open = () => run('PDF 열기', async () => {
    const u = pdf && await openSolutionPdf(pdf)
    if (!u) throw new Error('파일을 찾을 수 없어요')
    window.open(u, '_blank', 'noopener')
  })

  return (
    <section className="rounded-xl border border-gray-800 p-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-gray-200">내 풀이</h3>
        <div className="flex gap-2 text-sm">
          <button onClick={() => setPreview(v => !v)} className="rounded-lg bg-gray-800 hover:bg-gray-700 px-3 py-1.5">
            {preview ? '원문 보기' : '수식 미리보기'}
          </button>
          <button onClick={save} disabled={latex === saved} className="rounded-lg bg-blue-700 hover:bg-blue-600 disabled:bg-gray-800 disabled:text-gray-500 px-3 py-1.5">저장</button>
        </div>
      </div>
      {preview
        ? <div className="min-h-40 whitespace-pre-wrap break-words overflow-x-auto rounded-lg bg-gray-900 p-3 text-sm leading-7" dangerouslySetInnerHTML={{ __html: html }} />
        : <textarea value={latex} onChange={e => setLatex(e.target.value)} spellCheck={false} aria-label="풀이 LaTeX 원문"
            placeholder={'LaTeX 원문을 여기에 붙여 넣기. 예: $P_1 + P_2 = 700$'}
            className="w-full min-h-40 rounded-lg bg-gray-900 border border-gray-800 p-3 font-mono text-sm text-gray-200" />}
      <div className="flex flex-wrap items-center gap-2 text-sm">
        {pdf && <button onClick={open} className="rounded-lg bg-gray-800 hover:bg-gray-700 px-3 py-1.5">올린 풀이 PDF 열기</button>}
        <label className="cursor-pointer rounded-lg bg-gray-800 hover:bg-gray-700 px-3 py-1.5">
          {pdf ? 'PDF 바꾸기' : '풀이 PDF 올리기'}
          <input type="file" accept="application/pdf" className="hidden" onChange={e => { upload(e.target.files?.[0]); e.target.value = '' }} />
        </label>
        <span className="text-xs text-gray-400" aria-live="polite">{msg}</span>
      </div>
    </section>
  )
}
