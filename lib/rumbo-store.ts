// Rumbo — 기기 안 저장소 (localStorage)
// -------------------------------------------------------------------
// 원칙
//   1. 내용(계획·재정·확인할 것)은 이 기기 브라우저에만 둔다. 서버로 보내는 코드는 여기에 없다.
//   2. 이 저장소는 공개다. 계획 문구나 숫자를 기본값으로 코드에 넣지 말 것 — 빈 틀만 둔다.
//   3. 다른 기기로는 파일(JSON)로 옮긴다. 기본 내보내기는 재정 숫자를 뺀다.

export interface Bi { ko: string; es: string }
export type Part = '' | 'early' | 'mid' | 'late' | 'about'
export type Tag = 'ok' | 'likely' | 'assumed' | 'unknown'

export interface Moment { id: string; year: number | null; month: number | null; part: Part; what: Bi; talk: boolean }
export interface Step { id: string; text: Bi; gate: Bi }          // gate: 다음 단계로 넘어가는 조건 (없으면 빈칸)
export interface Track { id: string; title: Bi; steps: Step[]; parked: boolean }   // parked: 열어만 두는 길
export interface Check { id: string; q: Bi; tag: Tag; who: Bi; due: string; source: string }
export interface Base { id: string; name: Bi; state: Bi }
export interface Invest { id: string; name: Bi; amount: number | null; year: number | null; month: number | null }   // 한 번에 나가는 큰돈
// 만원. fixed = 고정지출(한 달), living = 나머지 생활비(한 달), target = 월급 없이 버티려는 개월 수
export interface Money { savings: number | null; fixed: number | null; living: number | null; target: number | null; invests: Invest[] }

export interface Rumbo {
  title: Bi
  moments: Moment[]
  tracks: Track[]
  bases: Base[]
  checks: Check[]
  money: Money
  updatedAt: string | null
}

const KEY = 'rumbo.v1'
const KIND = 'rumbo'

export const newId = () => Math.random().toString(36).slice(2, 10)
export const bi = (ko = '', es = ''): Bi => ({ ko, es })
export const EMPTY: Rumbo = {
  title: bi(), moments: [], tracks: [], bases: [], checks: [],
  money: { savings: null, fixed: null, living: null, target: null, invests: [] }, updatedAt: null,
}

// ── 읽어 들인 값 다듬기 (파일이 이상해도 화면이 깨지지 않게) ─────────
type Obj = Record<string, unknown>
const obj = (v: unknown): Obj => (v && typeof v === 'object' && !Array.isArray(v) ? v as Obj : {})
const str = (v: unknown) => (typeof v === 'string' ? v : '')
const arr = (v: unknown) => (Array.isArray(v) ? v.map(obj) : [])
const num = (v: unknown) => (typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null)
const toBi = (v: unknown): Bi => bi(str(obj(v).ko), str(obj(v).es))
const oneOf = <T extends string>(v: unknown, all: readonly T[], d: T): T => (all.includes(v as T) ? v as T : d)
const toMonth = (v: unknown) => { const m = num(v); return m && m >= 1 && m <= 12 ? Math.floor(m) : null }
const PARTS: readonly Part[] = ['', 'early', 'mid', 'late', 'about']
export const TAGS: readonly Tag[] = ['ok', 'likely', 'assumed', 'unknown']

function normalize(raw: unknown): Rumbo {
  const r = obj(raw)
  const money = obj(r.money)
  // id는 화면에서 key로 쓰므로 겹치지 않게 항상 새로 붙인다
  return {
    title: toBi(r.title),
    moments: arr(r.moments).map(m => ({
      id: newId(), year: num(m.year), month: toMonth(m.month),
      part: oneOf(m.part, PARTS, ''), what: toBi(m.what), talk: m.talk === true,
    })),
    tracks: arr(r.tracks).map(t => ({
      id: newId(), title: toBi(t.title), parked: t.parked === true,
      steps: arr(t.steps).map(s => ({ id: newId(), text: toBi(s.text), gate: toBi(s.gate) })),
    })),
    bases: arr(r.bases).map(b => ({ id: newId(), name: toBi(b.name), state: toBi(b.state) })),
    checks: arr(r.checks).map(c => ({
      id: newId(), q: toBi(c.q), tag: oneOf(c.tag, TAGS, 'unknown'), who: toBi(c.who), due: str(c.due), source: str(c.source),
    })),
    money: {
      savings: num(money.savings), fixed: num(money.fixed),
      living: num(money.living) ?? num(money.monthly),   // monthly: 첫 버전의 「한 달 지출」
      target: num(money.target),
      invests: arr(money.invests).map(i => ({ id: newId(), name: toBi(i.name), amount: num(i.amount), year: num(i.year), month: toMonth(i.month) })),
    },
    updatedAt: str(r.updatedAt) || null,
  }
}

// ── 저장소 (useSyncExternalStore 용) ─────────────────────────────
let cache: Rumbo | null = null
const listeners = new Set<() => void>()

export function getRumbo(): Rumbo {
  if (!cache) {
    try { cache = normalize(JSON.parse(localStorage.getItem(KEY) ?? '{}')) } catch { cache = EMPTY }
  }
  return cache
}
export const getServerRumbo = (): Rumbo | null => null

export function subscribe(f: () => void) {
  const onStorage = (e: StorageEvent) => { if (e.key === KEY || e.key === null) { cache = null; f() } }
  listeners.add(f)
  window.addEventListener('storage', onStorage)
  return () => { listeners.delete(f); window.removeEventListener('storage', onStorage) }
}

/** 저장에 실패하면(저장 공간·비공개 모드) false. 화면 값은 그대로 바뀐다. */
export function setRumbo(next: Rumbo): boolean {
  cache = { ...next, updatedAt: new Date().toISOString() }
  let ok = true
  try { localStorage.setItem(KEY, JSON.stringify(cache)) } catch { ok = false }
  listeners.forEach(f => f())
  return ok
}

export function clearRumbo() {
  localStorage.removeItem(KEY)
  cache = EMPTY
  listeners.forEach(f => f())
}

// ── 파일로 주고받기 ─────────────────────────────────────────────
export function toFile(r: Rumbo, withMoney: boolean): string {
  const { money, ...rest } = r
  return JSON.stringify({ kind: KIND, version: 1, ...rest, ...(withMoney ? { money } : {}) }, null, 2)
}

/** 파일에 재정이 없으면 이 기기에 있던 재정 숫자를 지킨다. */
export function fromFile(text: string, current: Rumbo): Rumbo {
  const raw = obj(JSON.parse(text))
  if (raw.kind !== KIND) throw new Error('not a rumbo file')
  const next = normalize(raw)
  return raw.money ? next : { ...next, money: current.money }
}

// ── 날짜를 두 언어로 ───────────────────────────────────────────
// 계절 이름은 남반구와 반대라 쓰지 않는다. 항상 달로 적는다.
const MES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre']
export const PART_LABEL: Record<Part, Bi> = {
  '': bi('—', '—'), early: bi('초', 'principios'), mid: bi('중순', 'mediados'), late: bi('말', 'finales'), about: bi('쯤', 'hacia'),
}
export function when(m: Pick<Moment, 'year' | 'month' | 'part'>): Bi {
  if (!m.year) return bi('날짜 미정', 'fecha por decidir')
  if (!m.month) return bi(`${m.year}년`, `${m.year}`)
  const es = `${MES[m.month - 1]} de ${m.year}`
  const pre = m.part === '' ? '' : m.part === 'about' ? 'hacia ' : `${PART_LABEL[m.part].es} de `
  const post = m.part === '' ? '' : m.part === 'about' ? '쯤' : ` ${PART_LABEL[m.part].ko}`
  return bi(`${m.year}년 ${m.month}월${post}`, pre + es)
}
