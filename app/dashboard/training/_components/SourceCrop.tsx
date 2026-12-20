'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import type { Source } from '@/lib/training/cards'
import { sourceUrl, uploadSource } from '@/lib/training/store'

// 비공개 버킷의 기출 PDF에서 문제 한 개 자리만 잘라 그린다.
// 잘린 그림은 화면에만 있고 어디에도 저장하지 않는다.

type State = 'loading' | 'ready' | 'missing' | { error: string }

async function draw(url: string, s: Source, canvas: HTMLCanvasElement, alive: () => boolean) {
  const pdfjs = await import('pdfjs-dist')
  pdfjs.GlobalWorkerOptions.workerSrc =
    new URL('pdfjs-dist/build/pdf.worker.min.mjs', import.meta.url).toString()
  const doc = await pdfjs.getDocument({ url }).promise
  try {
    const cuts = [{ page: s.page, box: s.box }, ...(s.more ?? [])]
    // 여러 조각이면 같은 배율, 같은 왼쪽 줄에 맞춰 이어 붙인다
    const left = Math.min(...cuts.map(c => c.box[0]))
    const wide = Math.max(...cuts.map(c => c.box[2])) - left
    const drawn: HTMLCanvasElement[] = []
    for (const c of cuts) {
      const page = await doc.getPage(c.page)
      const base = page.getViewport({ scale: 1 })
      const scale = 1600 / (base.width * wide)         // 태블릿에서 확대해도 또렷하게
      const vp = page.getViewport({ scale, offsetX: -left * base.width * scale, offsetY: -c.box[1] * base.height * scale })
      const tmp = document.createElement('canvas')
      tmp.width = 1600
      tmp.height = Math.round(base.height * (c.box[3] - c.box[1]) * scale)
      await page.render({ canvasContext: tmp.getContext('2d')!, viewport: vp, background: 'white' }).promise
      if (!alive()) return
      drawn.push(tmp)
    }
    canvas.width = 1600
    canvas.height = drawn.reduce((h, d) => h + d.height, 0)
    const ctx = canvas.getContext('2d')!
    let y = 0
    for (const d of drawn) { ctx.drawImage(d, 0, y); y += d.height }
  } finally {
    doc.destroy()
  }
}

export default function SourceCrop({ source, label }: { source: Source; label: string }) {
  const ref = useRef<HTMLCanvasElement>(null)
  const [state, setState] = useState<State>('loading')
  const [url, setUrl] = useState<string | null>(null)
  const [turn, setTurn] = useState(0)

  useEffect(() => {
    let alive = true
    ;(async () => {
      try {
        const u = await sourceUrl(source)
        if (!alive) return
        if (!u) { setState('missing'); return }
        setUrl(u)
        await draw(u, source, ref.current!, () => alive)
        if (alive) setState('ready')
      } catch (e) {
        if (alive) setState({ error: e instanceof Error ? e.message : String(e) })
      }
    })()
    return () => { alive = false }
  }, [source, turn])

  const retry = useCallback(() => { setState('loading'); setTurn(n => n + 1) }, [])
  const pick = async (f: File | undefined) => {
    if (!f) return
    setState('loading')
    try { await uploadSource(source, f); retry() }
    catch (e) { setState({ error: e instanceof Error ? e.message : String(e) }) }
  }
  const fileInput = (
    <label className="inline-block cursor-pointer rounded-lg bg-blue-700 hover:bg-blue-600 px-3 py-2 text-sm text-white">
      원문 PDF 고르기
      <input type="file" accept="application/pdf" className="hidden" onChange={e => pick(e.target.files?.[0])} />
    </label>
  )

  return (
    <div>
      <div className="rounded-lg bg-white overflow-hidden" hidden={state !== 'ready'}>
        <canvas ref={ref} className="block w-full h-auto" role="img" aria-label={label} />
      </div>
      {state === 'loading' && <p className="py-16 text-center text-sm text-gray-500 bg-gray-900 rounded-lg">원문을 여는 중…</p>}
      {state === 'missing' && (
        <div className="p-5 text-sm text-gray-300 bg-gray-900 rounded-lg space-y-3">
          <p>이 문제의 원문 PDF가 아직 앱에 없어요. 한 번만 올리면 비공개 버킷에 보관돼요.</p>
          <p className="text-xs text-gray-400 break-all">전기직 수련장/{source.folder}/<span className="text-gray-200">{source.file}</span></p>
          {fileInput}
        </div>
      )}
      {typeof state === 'object' && (
        <div className="p-5 text-sm text-gray-300 bg-gray-900 rounded-lg space-y-3">
          <p>원문을 열지 못했어요: {state.error}</p>
          <div className="flex gap-2">
            <button onClick={retry} className="rounded-lg bg-gray-800 hover:bg-gray-700 px-3 py-2 text-sm">다시 열기</button>
            {fileInput}
          </div>
        </div>
      )}
      {url && state === 'ready' && (
        <a href={`${url}#page=${source.page}`} target="_blank" rel="noreferrer" className="mt-1 inline-block text-xs text-gray-400 hover:text-gray-200">
          PDF 전체 열기 ({[source.page, ...(source.more ?? []).map(m => m.page)].join('·')}쪽)
        </a>
      )}
    </div>
  )
}
