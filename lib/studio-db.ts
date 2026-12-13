// 셀프온보딩 스튜디오 — 기기 안 저장소 (IndexedDB)
// -------------------------------------------------------------------
// 원칙
//   1. 레슨 HTML 원문과 정리 상태(선반·순서·진도·메모)는 이 기기 브라우저에만 둔다.
//      Supabase로 보내는 코드는 여기에 없다. 서버에는 화면 코드만 올라간다.
//   2. 같은 제목(<title>)의 파일을 다시 가져오면 HTML만 새 판으로 바꾸고
//      선반·진도·메모는 그대로 둔다 (드라이브에서 고친 판을 덮어쓰기용).
//   3. 레슨이 자기 진도를 localStorage에 쓰는데, 같은 사이트 주소라 여기 쌓인다.
//      어떤 키를 썼는지 lsKeys에 기억해 두었다가 지울 때 같이 지운다.

export type Status = 'todo' | 'doing' | 'done' | 'hold'

export const STATUS_META: Record<Status, { label: string; cls: string }> = {
  todo:  { label: '안 봄',  cls: 'bg-gray-800 text-gray-300 border-gray-700' },
  doing: { label: '보는 중', cls: 'bg-amber-500/15 text-amber-300 border-amber-500/40' },
  done:  { label: '완료',   cls: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/40' },
  hold:  { label: '보류',   cls: 'bg-gray-800 text-gray-500 border-gray-700 line-through' },
}
export const STATUS_ORDER: Status[] = ['todo', 'doing', 'done', 'hold']

export interface Lesson {
  id: string
  title: string
  fileName: string
  shelf: string
  order: number
  status: Status
  memo: string
  size: number
  addedAt: number
  updatedAt: number
  openedAt?: number
  lsKeys?: string[]
}

const DB_NAME = 'selfonboard-studio'
const DB_VER = 1
const UNSORTED = '미분류'

function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB_NAME, DB_VER)
    r.onupgradeneeded = () => {
      const db = r.result
      if (!db.objectStoreNames.contains('lessons')) db.createObjectStore('lessons', { keyPath: 'id' })
      if (!db.objectStoreNames.contains('html')) db.createObjectStore('html')
      if (!db.objectStoreNames.contains('meta')) db.createObjectStore('meta')
    }
    r.onsuccess = () => res(r.result)
    r.onerror = () => rej(r.error)
  })
}

function req<T>(r: IDBRequest<T>): Promise<T> {
  return new Promise((res, rej) => { r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error) })
}

async function tx<T>(stores: string[], mode: IDBTransactionMode, fn: (t: IDBTransaction) => Promise<T> | T): Promise<T> {
  const db = await open()
  const t = db.transaction(stores, mode)
  const done = new Promise<void>((res, rej) => { t.oncomplete = () => res(); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error) })
  const out = await fn(t)
  await done
  db.close()
  return out
}

// ── 읽기 ────────────────────────────────────────────────
export async function loadAll(): Promise<{ lessons: Lesson[]; shelves: string[] }> {
  return tx(['lessons', 'meta'], 'readonly', async t => {
    const lessons = await req(t.objectStore('lessons').getAll()) as Lesson[]
    const saved = (await req(t.objectStore('meta').get('shelves')) as string[] | undefined) ?? []
    return { lessons, shelves: normalizeShelves(saved, lessons) }
  })
}

export async function getHtml(id: string): Promise<string | undefined> {
  return tx(['html'], 'readonly', t => req(t.objectStore('html').get(id)) as Promise<string | undefined>)
}

/** 저장된 선반 순서 + 레슨에만 있는 선반을 뒤에 붙인다. */
function normalizeShelves(saved: string[], lessons: Lesson[]): string[] {
  const out = [...saved]
  for (const l of lessons) if (!out.includes(l.shelf)) out.push(l.shelf)
  return out
}

// ── 쓰기 ────────────────────────────────────────────────
export async function saveLesson(l: Lesson) {
  await tx(['lessons'], 'readwrite', t => { t.objectStore('lessons').put(l) })
}

export async function saveLessons(ls: Lesson[]) {
  await tx(['lessons'], 'readwrite', t => { const s = t.objectStore('lessons'); for (const l of ls) s.put(l) })
}

export async function saveShelves(shelves: string[]) {
  await tx(['meta'], 'readwrite', t => { t.objectStore('meta').put(shelves, 'shelves') })
}

export async function deleteLesson(l: Lesson) {
  await tx(['lessons', 'html'], 'readwrite', t => {
    t.objectStore('lessons').delete(l.id)
    t.objectStore('html').delete(l.id)
  })
  for (const k of l.lsKeys ?? []) localStorage.removeItem(k)
}

/** 퇴사 정리용: 레슨·정리 상태·레슨 진도·오프라인 캐시·서비스워커까지 전부. */
export async function wipeEverything(lessons: Lesson[]) {
  for (const l of lessons) for (const k of l.lsKeys ?? []) localStorage.removeItem(k)
  await new Promise<void>((res) => {
    const r = indexedDB.deleteDatabase(DB_NAME)
    r.onsuccess = r.onerror = r.onblocked = () => res()
  })
  if ('caches' in window) for (const k of await caches.keys()) if (k.startsWith('studio-')) await caches.delete(k)
  if ('serviceWorker' in navigator) {
    for (const reg of await navigator.serviceWorker.getRegistrations()) {
      if (reg.scope.includes('/studio')) await reg.unregister()
    }
  }
}

// ── 가져오기 ─────────────────────────────────────────────
const SHELF_TOKEN = /^\d{8}_([^_\s]{1,10})_/   // 20261211_육군MG_... → 육군MG (공백 없는 짧은 말만)

// 날짜_선반_ 꼴이 아닌 시리즈는 여기에 이름 규칙으로 등록한다.
const SHELF_RULES: { test: RegExp; shelf: string }[] = [
  { test: /^형\d+_/, shelf: '제1원리 검도장' },   // 03_공부/제1원리 검도장/형01_고유값과 모드 분해.html
]

function titleOf(html: string, fileName: string): string {
  const m = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)
  const t = m?.[1]?.replace(/\s+/g, ' ').trim()
  if (t) return decodeEntities(t)
  return fileName.replace(/\.html?$/i, '').replace(/^\d{8}_/, '')
}

function decodeEntities(s: string) {
  const el = document.createElement('textarea'); el.innerHTML = s; return el.value
}

/** 폴더째 골랐으면 그 폴더 이름, 아니면 파일 이름의 날짜_선반_ 토큰, 둘 다 없으면 미분류. */
function shelfOf(file: File): string {
  const rel = (file as File & { webkitRelativePath?: string }).webkitRelativePath ?? ''
  const parts = rel.split('/').filter(Boolean)
  if (parts.length >= 3) return parts[parts.length - 2]          // 최상위/선반/파일
  const m = file.name.match(SHELF_TOKEN)
  if (m) return m[1]
  const rule = SHELF_RULES.find(r => r.test.test(file.name))
  if (rule) return rule.shelf
  if (parts.length === 2) return parts[0]
  return UNSORTED
}

export interface ImportReport { added: string[]; updated: string[]; skipped: string[] }

export async function importFiles(files: File[], existing: Lesson[]): Promise<ImportReport> {
  const rep: ImportReport = { added: [], updated: [], skipped: [] }
  const byTitle = new Map(existing.map(l => [l.title, l]))
  const maxOrder = new Map<string, number>()
  for (const l of existing) maxOrder.set(l.shelf, Math.max(maxOrder.get(l.shelf) ?? 0, l.order))
  const now = Date.now()
  const htmlFiles = files
    .filter(f => /\.html?$/i.test(f.name))
    .sort((a, b) => a.name.localeCompare(b.name, 'ko'))
  for (const f of files) if (!/\.html?$/i.test(f.name)) rep.skipped.push(f.name)

  const puts: { l: Lesson; html: string }[] = []
  for (const f of htmlFiles) {
    const html = await f.text()
    const title = titleOf(html, f.name)
    const old = byTitle.get(title)
    if (old) {
      puts.push({ l: { ...old, fileName: f.name, size: f.size, updatedAt: now }, html })
      rep.updated.push(title)
    } else {
      const shelf = shelfOf(f)
      const order = (maxOrder.get(shelf) ?? 0) + 1
      maxOrder.set(shelf, order)
      const l: Lesson = {
        id: crypto.randomUUID(), title, fileName: f.name, shelf, order,
        status: 'todo', memo: '', size: f.size, addedAt: now, updatedAt: now,
      }
      byTitle.set(title, l)
      puts.push({ l, html })
      rep.added.push(title)
    }
  }
  await tx(['lessons', 'html'], 'readwrite', t => {
    for (const { l, html } of puts) {
      t.objectStore('lessons').put(l)
      t.objectStore('html').put(html, l.id)
    }
  })
  return rep
}

// ── 백업 ────────────────────────────────────────────────
export interface Backup {
  kind: 'selfonboard-studio'
  version: 1
  savedAt: string
  shelves: string[]
  lessons: Lesson[]
  html?: Record<string, string>      // withHtml일 때만
}

export async function makeBackup(withHtml: boolean): Promise<Backup> {
  const { lessons, shelves } = await loadAll()
  const b: Backup = { kind: 'selfonboard-studio', version: 1, savedAt: new Date().toISOString(), shelves, lessons }
  if (withHtml) {
    b.html = {}
    for (const l of lessons) { const h = await getHtml(l.id); if (h) b.html[l.id] = h }
  }
  return b
}

/** 제목 기준으로 합친다. 파일이 들어 있는 백업이면 새 레슨도 만든다. */
export async function restoreBackup(b: Backup, existing: Lesson[]): Promise<{ merged: number; created: number }> {
  if (b?.kind !== 'selfonboard-studio') throw new Error('스튜디오 백업 파일이 아니야')
  const byTitle = new Map(existing.map(l => [l.title, l]))
  let merged = 0, created = 0
  await tx(['lessons', 'html', 'meta'], 'readwrite', t => {
    for (const src of b.lessons) {
      const cur = byTitle.get(src.title)
      if (cur) {
        t.objectStore('lessons').put({ ...cur, shelf: src.shelf, order: src.order, status: src.status, memo: src.memo, openedAt: src.openedAt, lsKeys: src.lsKeys })
        if (b.html?.[src.id]) t.objectStore('html').put(b.html[src.id], cur.id)
        merged++
      } else if (b.html?.[src.id]) {
        t.objectStore('lessons').put(src)
        t.objectStore('html').put(b.html[src.id], src.id)
        created++
      }
    }
    t.objectStore('meta').put(b.shelves, 'shelves')
  })
  return { merged, created }
}

export function downloadJson(obj: unknown, name: string) {
  const blob = new Blob([JSON.stringify(obj)], { type: 'application/json' })
  const a = document.createElement('a')
  a.href = URL.createObjectURL(blob); a.download = name
  document.body.appendChild(a); a.click(); a.remove()
  setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}

export const fmtSize = (n: number) =>
  n >= 1e6 ? `${(n / 1e6).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1e3))} KB`

export { UNSORTED }
