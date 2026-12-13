'use client'

import { useEffect, useRef, useState } from 'react'
import { getHtml, STATUS_META, type Lesson, type Status } from '@/lib/studio-db'

// 레슨 보기 — 화면 전체를 레슨에 준다. 위에는 얇은 띠 하나만.
// 레슨 HTML은 blob 주소로 띄운다 → 같은 사이트 주소라 레슨이 자기 진도를 그대로 기억한다.
// 띄우는 동안 새로 생긴 localStorage 키를 모아 onKeys로 넘긴다 (지울 때 같이 지우려고).
// 레슨 안의 파일 링크(예: 검도장 형01 → 형02.html)는 같은 파일 이름의 레슨으로 바꿔 연다.

type Loaded = { id: string; src?: string; missing?: boolean }

export default function Viewer({
  lesson, prev, next, onClose, onGo, onStatus, onKeys, resolveFile, onNotice,
}: {
  lesson: Lesson
  prev?: Lesson
  next?: Lesson
  onClose: () => void
  onGo: (id: string) => void
  onStatus: (s: Status) => void
  onKeys: (lessonId: string, keys: string[]) => void
  resolveFile: (fileName: string) => string | undefined
  onNotice: (msg: string) => void
}) {
  const [loaded, setLoaded] = useState<Loaded>({ id: '' })
  const cb = useRef({ onKeys, onGo, resolveFile, onNotice })
  useEffect(() => { cb.current = { onKeys, onGo, resolveFile, onNotice } }, [onKeys, onGo, resolveFile, onNotice])

  useEffect(() => {
    let url: string | undefined
    let alive = true
    const id = lesson.id
    const before = new Set(Object.keys(localStorage))
    getHtml(id).then(html => {
      if (!alive) return
      if (!html) { setLoaded({ id, missing: true }); return }
      url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }))
      setLoaded({ id, src: url })
    })
    return () => {
      alive = false
      const fresh = Object.keys(localStorage).filter(k => !before.has(k))
      if (fresh.length) cb.current.onKeys(id, fresh)
      if (url) URL.revokeObjectURL(url)
    }
  }, [lesson.id])

  // 레슨 안 링크 가로채기 (blob 문서라 상대 주소 파일 링크는 그대로면 깨진다)
  const hookLinks = (frame: HTMLIFrameElement) => {
    const doc = frame.contentDocument
    if (!doc) return
    doc.addEventListener('click', e => {
      const a = (e.target as Element | null)?.closest?.('a[href]') as HTMLAnchorElement | null
      if (!a) return
      const raw = a.getAttribute('href') ?? ''
      if (!raw || raw.startsWith('#') || raw.startsWith('javascript:')) return
      if (/^(https?:|mailto:|tel:)/i.test(raw)) { e.preventDefault(); window.open(raw, '_blank', 'noopener'); return }
      e.preventDefault()
      const name = decodeURIComponent(raw.split(/[?#]/)[0].split('/').pop() ?? '')
      const target = cb.current.resolveFile(name)
      if (target) cb.current.onGo(target)
      else cb.current.onNotice(`'${name}'은(는) 아직 스튜디오에 안 가져왔어`)
    }, true)
  }

  const cur = loaded.id === lesson.id ? loaded : undefined
  const done = lesson.status === 'done'

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-gray-950">
      <div className="flex h-12 shrink-0 items-center gap-2 border-b border-gray-800 px-2 text-sm">
        <button onClick={onClose} className="h-10 rounded-lg px-3 text-gray-300 hover:bg-gray-800">← 스튜디오</button>
        <div className="min-w-0 flex-1 truncate font-semibold text-gray-100">{lesson.title}</div>
        <span className={`hidden rounded-full border px-2 py-0.5 text-xs sm:inline ${STATUS_META[lesson.status].cls}`}>
          {STATUS_META[lesson.status].label}
        </span>
        <button
          onClick={() => onStatus(done ? 'doing' : 'done')}
          className={`h-10 rounded-lg px-3 font-semibold ${done ? 'bg-emerald-600/20 text-emerald-300' : 'bg-gray-800 text-gray-200 hover:bg-gray-700'}`}
        >{done ? '✓ 완료됨' : '완료로 표시'}</button>
        <button disabled={!prev} onClick={() => prev && onGo(prev.id)} title={prev?.title} aria-label="이전 레슨"
          className="h-10 w-10 rounded-lg text-xl text-gray-300 hover:bg-gray-800 disabled:opacity-30">‹</button>
        <button disabled={!next} onClick={() => next && onGo(next.id)} title={next?.title} aria-label="다음 레슨"
          className="h-10 w-10 rounded-lg text-xl text-gray-300 hover:bg-gray-800 disabled:opacity-30">›</button>
      </div>
      {cur?.missing ? (
        <div className="p-6 text-gray-400">이 레슨의 파일이 저장소에 없어. 스튜디오에서 같은 파일을 다시 가져와 줘.</div>
      ) : cur?.src ? (
        <iframe key={cur.src} src={cur.src} title={lesson.title} className="w-full flex-1 border-0 bg-white"
          onLoad={e => hookLinks(e.currentTarget)} />
      ) : (
        <div className="p-6 text-gray-500">여는 중…</div>
      )}
    </div>
  )
}
