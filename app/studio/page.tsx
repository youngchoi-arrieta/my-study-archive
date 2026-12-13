'use client'

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import Link from 'next/link'
import {
  deleteLesson, downloadJson, fmtSize, importFiles, loadAll, makeBackup, restoreBackup,
  saveLesson, saveLessons, saveShelves, STATUS_META, STATUS_ORDER, UNSORTED, wipeEverything,
  type Backup, type Lesson, type Status,
} from '@/lib/studio-db'
import Viewer from './_components/Viewer'
import LessonSheet from './_components/LessonSheet'

// 셀프온보딩 스튜디오 — /studio
// -------------------------------------------------------------------
// 태블릿에서 셀프온보딩 HTML을 선반별로 고르고(큐레이션) 보는 곳.
//
//   가져오기   드라이브에서 내려받은 HTML(또는 폴더)을 골라 이 기기 저장소에 넣는다
//   선반       공통 · 육군MG · 배전망ESS · AIDC … (폴더 이름 / 파일 이름에서 자동)
//   정리 모드  선반·레슨 순서 바꾸기, 선반 이름 바꾸기
//   보기       레슨을 화면 가득 — 이전·다음·완료 표시
//   오프라인   한 번 열어 두면 서비스워커가 화면 코드를 들고 있다 (public/studio-sw.js)
//
// 내용물은 서버로 가지 않는다 → lib/studio-db.ts 머리말 참고.

type Filter = 'all' | Status
const FILTERS: { key: Filter; label: string }[] = [
  { key: 'all', label: '전체' },
  ...STATUS_ORDER.map(s => ({ key: s as Filter, label: STATUS_META[s].label })),
]
const SW_CACHE = 'studio-v1'

// 브라우저 쪽 사실들 (서버 렌더 때는 기본값)
const subOnline = (f: () => void) => {
  window.addEventListener('online', f); window.addEventListener('offline', f)
  return () => { window.removeEventListener('online', f); window.removeEventListener('offline', f) }
}
const noSub = () => () => {}
const canPickDir = () => 'webkitdirectory' in document.createElement('input')

export default function StudioPage() {
  const [lessons, setLessons] = useState<Lesson[]>([])
  const [shelves, setShelves] = useState<string[]>([])
  const [ready, setReady] = useState(false)
  const [filter, setFilter] = useState<Filter>('all')
  const [arrange, setArrange] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  const [sheetId, setSheetId] = useState<string | null>(null)
  const [menu, setMenu] = useState(false)
  const [toast, setToast] = useState<string | null>(null)
  const online = useSyncExternalStore(subOnline, () => navigator.onLine, () => true)
  const supportsDir = useSyncExternalStore(noSub, canPickDir, () => false)
  const [store, setStore] = useState<{ persisted: boolean; usage?: number; quota?: number }>({ persisted: false })
  const [offlineReady, setOfflineReady] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const dirRef = useRef<HTMLInputElement>(null)
  const backupRef = useRef<HTMLInputElement>(null)

  const say = useCallback((m: string) => { setToast(m); setTimeout(() => setToast(t => (t === m ? null : t)), 3500) }, [])

  const reload = useCallback(async () => {
    const { lessons, shelves } = await loadAll()
    setLessons(lessons); setShelves(shelves); setReady(true)
  }, [])

  const refreshStore = useCallback(async () => {
    if (!navigator.storage) return
    const persisted = (await navigator.storage.persisted?.()) ?? false
    const est = await navigator.storage.estimate?.()
    setStore({ persisted, usage: est?.usage, quota: est?.quota })
  }, [])

  // 처음 열 때: 저장소 읽기 · 오프라인 준비
  useEffect(() => {
    loadAll().then(({ lessons, shelves }) => { setLessons(lessons); setShelves(shelves); setReady(true) })
    Promise.resolve().then(refreshStore)
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/studio-sw.js', { scope: '/studio' }).then(async () => {
        // 이 화면을 그리는 데 이미 받아 둔 파일들을 오프라인 캐시에 담는다
        // (서비스워커가 깔리기 전에 받은 것들이라 직접 넣어 준다)
        const urls = performance.getEntriesByType('resource')
          .map(e => e.name)
          .filter(u => { try { const x = new URL(u); return x.origin === location.origin && x.pathname.startsWith('/_next/static/') } catch { return false } })
        const c = await caches.open(SW_CACHE)
        await Promise.allSettled([c.add('/studio'), ...urls.map(u => c.add(u))])
        setOfflineReady(true)
      }).catch(() => setOfflineReady(false))
    }
  }, [refreshStore])

  // 안드로이드 뒤로 버튼 = 보기 닫기
  useEffect(() => {
    const pop = () => setOpenId(null)
    window.addEventListener('popstate', pop)
    return () => window.removeEventListener('popstate', pop)
  }, [])

  const byShelf = useMemo(() => {
    const m = new Map<string, Lesson[]>()
    for (const s of shelves) m.set(s, [])
    for (const l of lessons) { if (!m.has(l.shelf)) m.set(l.shelf, []); m.get(l.shelf)!.push(l) }
    for (const arr of m.values()) arr.sort((a, b) => a.order - b.order)
    return m
  }, [lessons, shelves])

  const flat = useMemo(() => [...byShelf.values()].flat(), [byShelf])
  const resume = useMemo(
    () => lessons.filter(l => l.openedAt && l.status !== 'done' && l.status !== 'hold').sort((a, b) => (b.openedAt ?? 0) - (a.openedAt ?? 0))[0],
    [lessons],
  )
  const counts = useMemo(() => {
    const c: Record<Status, number> = { todo: 0, doing: 0, done: 0, hold: 0 }
    for (const l of lessons) c[l.status]++
    return c
  }, [lessons])

  // ── 레슨 수정 ──────────────────────────────────────
  // 최신 목록은 ref로 읽는다 (보기 창 정리 함수처럼 늦게 불리는 곳에서도 덮어쓰지 않게)
  const lessonsRef = useRef(lessons)
  useEffect(() => { lessonsRef.current = lessons }, [lessons])
  const patchSync = useCallback((id: string, p: Partial<Lesson> | ((cur: Lesson) => Partial<Lesson>)) => {
    const cur = lessonsRef.current.find(l => l.id === id)
    if (!cur) return
    const next = { ...cur, ...(typeof p === 'function' ? p(cur) : p) }
    lessonsRef.current = lessonsRef.current.map(l => (l.id === id ? next : l))
    setLessons(lessonsRef.current)
    saveLesson(next)
  }, [])

  const cycleStatus = (l: Lesson) => {
    const i = STATUS_ORDER.indexOf(l.status)
    patchSync(l.id, { status: STATUS_ORDER[(i + 1) % STATUS_ORDER.length] })
  }

  const moveLesson = async (l: Lesson, dir: -1 | 1) => {
    const arr = byShelf.get(l.shelf) ?? []
    const i = arr.findIndex(x => x.id === l.id), j = i + dir
    if (j < 0 || j >= arr.length) return
    const re = [...arr]; [re[i], re[j]] = [re[j], re[i]]
    const changed = re.map((x, k) => ({ ...x, order: k + 1 }))
    setLessons(ls => ls.map(x => changed.find(c => c.id === x.id) ?? x))
    await saveLessons(changed)
  }

  const moveShelf = async (s: string, dir: -1 | 1) => {
    const i = shelves.indexOf(s), j = i + dir
    if (j < 0 || j >= shelves.length) return
    const re = [...shelves]; [re[i], re[j]] = [re[j], re[i]]
    setShelves(re); await saveShelves(re)
  }

  const renameShelf = async (s: string) => {
    const name = prompt('선반 새 이름', s)?.trim()
    if (!name || name === s) return
    if (shelves.includes(name)) { say('같은 이름의 선반이 이미 있어'); return }
    const re = shelves.map(x => (x === s ? name : x))
    const changed = lessons.filter(l => l.shelf === s).map(l => ({ ...l, shelf: name }))
    setShelves(re); setLessons(ls => ls.map(x => changed.find(c => c.id === x.id) ?? x))
    await saveShelves(re); await saveLessons(changed)
  }

  const addShelf = async () => {
    const name = prompt('새 선반 이름 (예: 이번 주에 볼 것)')?.trim()
    if (!name) return
    if (shelves.includes(name)) { say('같은 이름의 선반이 이미 있어'); return }
    const re = [...shelves, name]; setShelves(re); await saveShelves(re)
  }

  const removeShelf = async (s: string) => {
    if ((byShelf.get(s) ?? []).length) { say('레슨이 남아 있는 선반은 못 지워 — 먼저 옮겨 줘'); return }
    const re = shelves.filter(x => x !== s); setShelves(re); await saveShelves(re)
  }

  // 레슨을 다른 선반으로 옮기면 그 선반 맨 뒤로
  const saveFromSheet = async (l: Lesson, p: Partial<Lesson>) => {
    const moved = p.shelf && p.shelf !== l.shelf
    const order = moved ? Math.max(0, ...(byShelf.get(p.shelf!) ?? []).map(x => x.order)) + 1 : l.order
    patchSync(l.id, { ...p, order })
  }

  // ── 가져오기 · 백업 ─────────────────────────────────
  const onPick = async (list: FileList | null) => {
    if (!list?.length) return
    const rep = await importFiles([...list], lessons)
    if (navigator.storage?.persist && !store.persisted) await navigator.storage.persist()
    await reload(); await refreshStore()
    const parts = []
    if (rep.added.length) parts.push(`새로 ${rep.added.length}개`)
    if (rep.updated.length) parts.push(`새 판으로 교체 ${rep.updated.length}개`)
    if (rep.skipped.length) parts.push(`HTML 아님 ${rep.skipped.length}개 건너뜀`)
    say(parts.join(' · ') || '가져온 게 없어')
  }

  const onBackupPick = async (list: FileList | null) => {
    const f = list?.[0]; if (!f) return
    try {
      const b = JSON.parse(await f.text()) as Backup
      const r = await restoreBackup(b, lessons)
      await reload(); await refreshStore()
      say(`백업 들여옴 — 맞춘 레슨 ${r.merged}개, 새로 만든 레슨 ${r.created}개`)
    } catch (e) { say(e instanceof Error ? e.message : '백업을 못 읽었어') }
  }

  const backup = async (withHtml: boolean) => {
    const b = await makeBackup(withHtml)
    const d = new Date().toISOString().slice(0, 10).replace(/-/g, '')
    downloadJson(b, `studio_${withHtml ? '전체' : '정리상태'}_${d}.json`)
    setMenu(false)
  }

  const wipe = async () => {
    setMenu(false)
    if (!confirm('이 기기의 스튜디오를 전부 지울까?\n레슨 파일 · 선반 · 진도 · 메모 · 오프라인 캐시가 사라지고 되돌릴 수 없어.')) return
    if (prompt('정말 지우려면  지우기  라고 입력') !== '지우기') return
    await wipeEverything(lessons)
    setLessons([]); setShelves([]); await refreshStore()
    say('다 지웠어')
  }

  // ── 보기 ───────────────────────────────────────────
  const open = (l: Lesson) => {
    history.pushState({ studio: l.id }, '')
    setOpenId(l.id)
    patchSync(l.id, { openedAt: Date.now(), ...(l.status === 'todo' ? { status: 'doing' as Status } : {}) })
  }
  const go = (id: string) => {
    const l = lessons.find(x => x.id === id); if (!l) return
    history.replaceState({ studio: id }, '')
    setOpenId(id)
    patchSync(id, { openedAt: Date.now(), ...(l.status === 'todo' ? { status: 'doing' as Status } : {}) })
  }
  const close = () => { if (history.state?.studio) history.back(); else setOpenId(null) }

  const opened = lessons.find(l => l.id === openId)
  const openedIdx = opened ? flat.findIndex(l => l.id === opened.id) : -1
  const sheet = lessons.find(l => l.id === sheetId)

  // 레슨 안 파일 링크 → 레슨. 내려받을 때 붙는 ' (1)' 꼬리와 대소문자는 무시
  const resolveFile = useCallback((name: string) => {
    const norm = (n: string) => n.normalize('NFC').replace(/\s*\(\d+\)(?=\.html?$)/i, '').toLowerCase()
    const want = norm(name)
    return lessonsRef.current.find(l => norm(l.fileName) === want)?.id
  }, [])

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <div className="mx-auto max-w-6xl px-4 pb-24 pt-4 sm:px-6">
        {/* 머리 */}
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/" className="rounded-lg px-2 py-2 text-sm text-gray-500 hover:bg-gray-900 hover:text-gray-300">← 홈</Link>
          <h1 className="text-2xl font-bold">🎓 셀프온보딩 스튜디오</h1>
          <span className={`rounded-full px-2.5 py-0.5 text-xs ${online ? 'bg-gray-800 text-gray-400' : 'bg-amber-500/20 text-amber-300'}`}>
            {online ? '온라인' : '오프라인'}{offlineReady ? ' · 오프라인 준비됨' : ''}
          </span>
          <div className="flex-1" />
          <button onClick={() => fileRef.current?.click()} className="h-11 rounded-xl bg-blue-600 px-4 text-sm font-bold text-white hover:bg-blue-500">＋ 파일 가져오기</button>
          {supportsDir && (
            <button onClick={() => dirRef.current?.click()} className="h-11 rounded-xl border border-gray-700 px-4 text-sm font-semibold text-gray-200 hover:bg-gray-900">폴더째</button>
          )}
          <button onClick={() => setArrange(a => !a)}
            className={`h-11 rounded-xl border px-4 text-sm font-semibold ${arrange ? 'border-blue-500 bg-blue-600/20 text-blue-200' : 'border-gray-700 text-gray-200 hover:bg-gray-900'}`}>
            {arrange ? '정리 끝' : '정리 모드'}
          </button>
          <div className="relative">
            <button onClick={() => setMenu(m => !m)} className="h-11 w-11 rounded-xl border border-gray-700 text-lg text-gray-300 hover:bg-gray-900" aria-label="메뉴">⋯</button>
            {menu && (
              <div className="absolute right-0 top-12 z-40 w-64 overflow-hidden rounded-xl border border-gray-800 bg-gray-900 text-sm shadow-xl">
                <MenuItem onClick={() => backup(false)}>정리 상태 내보내기 (가벼움)</MenuItem>
                <MenuItem onClick={() => backup(true)}>전체 백업 (레슨 파일 포함)</MenuItem>
                <MenuItem onClick={() => { setMenu(false); backupRef.current?.click() }}>백업 들여오기</MenuItem>
                <MenuItem onClick={() => { setMenu(false); addShelf() }}>새 선반 만들기</MenuItem>
                <div className="border-t border-gray-800" />
                <MenuItem danger onClick={wipe}>이 기기에서 전부 지우기 (퇴사 정리)</MenuItem>
              </div>
            )}
          </div>
          <input ref={fileRef} type="file" accept=".html,.htm,text/html" multiple hidden onChange={e => { onPick(e.target.files); e.target.value = '' }} />
          <input ref={dirRef} type="file" multiple hidden onChange={e => { onPick(e.target.files); e.target.value = '' }}
            {...({ webkitdirectory: '' } as Record<string, string>)} />
          <input ref={backupRef} type="file" accept=".json,application/json" hidden onChange={e => { onBackupPick(e.target.files); e.target.value = '' }} />
        </div>

        {/* 진도 한 줄 */}
        {lessons.length > 0 && (
          <div className="mt-4">
            <div className="flex h-2 overflow-hidden rounded-full bg-gray-800">
              <i className="block bg-emerald-500" style={{ width: `${(counts.done / lessons.length) * 100}%` }} />
              <i className="block bg-amber-500/70" style={{ width: `${(counts.doing / lessons.length) * 100}%` }} />
            </div>
            <div className="mt-1.5 flex flex-wrap gap-x-4 text-xs text-gray-500">
              <span>레슨 {lessons.length}개</span>
              <span className="text-emerald-400">완료 {counts.done}</span>
              <span className="text-amber-300">보는 중 {counts.doing}</span>
              <span>안 봄 {counts.todo}</span>
              {counts.hold > 0 && <span>보류 {counts.hold}</span>}
              {store.usage !== undefined && <span>기기 저장 {fmtSize(store.usage)}{store.persisted ? ' · 보관 고정' : ''}</span>}
            </div>
          </div>
        )}

        {/* 이어서 보기 */}
        {resume && !arrange && (
          <button onClick={() => open(resume)}
            className="mt-5 flex w-full items-center gap-4 rounded-2xl border border-amber-500/30 bg-amber-500/10 px-5 py-4 text-left hover:bg-amber-500/15">
            <span className="text-2xl">▶</span>
            <span className="min-w-0 flex-1">
              <span className="block text-xs font-semibold text-amber-300">이어서 보기 · {resume.shelf}</span>
              <span className="block truncate text-lg font-bold">{resume.title}</span>
              {resume.memo && <span className="block truncate text-sm text-gray-400">{resume.memo}</span>}
            </span>
          </button>
        )}

        {/* 거르기 */}
        {lessons.length > 0 && !arrange && (
          <div className="mt-5 flex flex-wrap gap-2">
            {FILTERS.map(f => (
              <button key={f.key} onClick={() => setFilter(f.key)}
                className={`h-10 rounded-full border px-4 text-sm ${filter === f.key ? 'border-gray-300 bg-gray-100 font-bold text-gray-900' : 'border-gray-700 text-gray-400 hover:bg-gray-900'}`}>
                {f.label}
              </button>
            ))}
          </div>
        )}

        {/* 비었을 때 */}
        {ready && lessons.length === 0 && <EmptyGuide />}

        {/* 선반 */}
        {[...byShelf.entries()].map(([shelf, items], si) => {
          const shown = arrange || filter === 'all' ? items : items.filter(l => l.status === filter)
          if (!arrange && !shown.length) return null
          const done = items.filter(l => l.status === 'done').length
          return (
            <section key={shelf} className="mt-7">
              <div className="mb-3 flex items-center gap-2">
                <h2 className="text-lg font-bold">{shelf}</h2>
                <span className="text-sm text-gray-500">{done}/{items.length}</span>
                {arrange && (
                  <div className="ml-auto flex gap-1">
                    <SmallBtn onClick={() => moveShelf(shelf, -1)} disabled={si === 0}>▲</SmallBtn>
                    <SmallBtn onClick={() => moveShelf(shelf, 1)} disabled={si === byShelf.size - 1}>▼</SmallBtn>
                    <SmallBtn onClick={() => renameShelf(shelf)}>이름</SmallBtn>
                    {items.length === 0 && <SmallBtn onClick={() => removeShelf(shelf)}>삭제</SmallBtn>}
                  </div>
                )}
              </div>
              {items.length === 0 && arrange && (
                <div className="rounded-xl border border-dashed border-gray-800 px-4 py-6 text-center text-sm text-gray-600">
                  빈 선반 — 레슨의 ✎에서 이 선반으로 옮길 수 있어
                </div>
              )}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {shown.map((l, i) => (
                  <div key={l.id} className={`flex flex-col rounded-2xl border bg-gray-900 ${l.status === 'hold' ? 'border-gray-800 opacity-60' : 'border-gray-800'}`}>
                    <button onClick={() => (arrange ? setSheetId(l.id) : open(l))} className="flex-1 px-4 pb-2 pt-4 text-left">
                      <div className="text-base font-bold leading-snug text-gray-100">{l.title}</div>
                      {l.memo && <div className="mt-1.5 line-clamp-2 text-sm text-gray-400">📝 {l.memo}</div>}
                    </button>
                    <div className="flex items-center gap-1.5 px-3 pb-3">
                      <button onClick={() => cycleStatus(l)} title="눌러서 상태 바꾸기"
                        className={`h-9 rounded-full border px-3 text-xs font-semibold ${STATUS_META[l.status].cls}`}>
                        {STATUS_META[l.status].label}
                      </button>
                      <div className="flex-1" />
                      {arrange ? (
                        <>
                          <SmallBtn onClick={() => moveLesson(l, -1)} disabled={i === 0}>◀</SmallBtn>
                          <SmallBtn onClick={() => moveLesson(l, 1)} disabled={i === items.length - 1}>▶</SmallBtn>
                        </>
                      ) : null}
                      <SmallBtn onClick={() => setSheetId(l.id)} label="손보기">✎</SmallBtn>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )
        })}

        {arrange && lessons.length > 0 && (
          <button onClick={addShelf} className="mt-7 h-12 w-full rounded-2xl border border-dashed border-gray-700 text-sm text-gray-400 hover:bg-gray-900">＋ 새 선반</button>
        )}
      </div>

      {toast && (
        <div className="fixed bottom-6 left-1/2 z-[70] -translate-x-1/2 rounded-xl bg-gray-100 px-4 py-2.5 text-sm font-semibold text-gray-900 shadow-lg">{toast}</div>
      )}

      {sheet && (
        <LessonSheet lesson={sheet} shelves={shelves.length ? shelves : [UNSORTED]}
          onSave={p => saveFromSheet(sheet, p)}
          onDelete={async () => { await deleteLesson(sheet); await reload(); await refreshStore() }}
          onClose={() => setSheetId(null)} />
      )}

      {opened && (
        <Viewer lesson={opened}
          prev={openedIdx > 0 ? flat[openedIdx - 1] : undefined}
          next={openedIdx >= 0 && openedIdx < flat.length - 1 ? flat[openedIdx + 1] : undefined}
          onClose={close} onGo={go}
          onStatus={s => patchSync(opened.id, { status: s })}
          resolveFile={resolveFile} onNotice={say}
          onKeys={(id, keys) => patchSync(id, cur => ({ lsKeys: [...new Set([...(cur.lsKeys ?? []), ...keys])] }))} />
      )}
    </div>
  )
}

function MenuItem({ children, onClick, danger }: { children: React.ReactNode; onClick: () => void; danger?: boolean }) {
  return (
    <button onClick={onClick} className={`block w-full px-4 py-3 text-left hover:bg-gray-800 ${danger ? 'text-red-400' : 'text-gray-200'}`}>{children}</button>
  )
}

function SmallBtn({ children, onClick, disabled, label }: { children: React.ReactNode; onClick: () => void; disabled?: boolean; label?: string }) {
  return (
    <button onClick={onClick} disabled={disabled} aria-label={label} title={label}
      className="h-9 min-w-9 rounded-lg border border-gray-700 px-2 text-sm text-gray-300 hover:bg-gray-800 disabled:opacity-30">{children}</button>
  )
}

function EmptyGuide() {
  return (
    <div className="mt-10 rounded-2xl border border-gray-800 bg-gray-900 p-6 text-sm leading-7 text-gray-300">
      <div className="mb-2 text-lg font-bold text-gray-100">처음 쓰는 순서</div>
      <ol className="list-decimal space-y-1 pl-5">
        <li>탭의 구글 드라이브 앱에서 <b>T07_셀프온보딩</b> 폴더의 HTML을 <b>다운로드</b> (내 파일 › 다운로드에 저장됨)</li>
        <li>여기서 <b>＋ 파일 가져오기</b> → 다운로드 폴더에서 HTML 여러 개를 한 번에 선택</li>
        <li>선반은 파일 이름의 <code className="rounded bg-gray-800 px-1">날짜_공통_…</code> 같은 부분에서 자동으로 나뉘어. 안 맞으면 ✎로 옮기기</li>
        <li>크롬 메뉴 › <b>홈 화면에 추가</b> 하면 앱처럼 열리고, 한 번 열어 둔 뒤엔 비행기 모드에서도 열려</li>
      </ol>
      <div className="mt-3 text-gray-500">레슨 파일과 진도는 이 기기 브라우저에만 저장되고 서버로 가지 않아. 같은 파일을 다시 가져오면 내용만 새 판으로 바뀌고 진도·메모는 남아.</div>
    </div>
  )
}
