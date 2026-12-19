import type { Card, Slot } from './cards'

// ═══════════════════════════════════════════════════════════════
//  오늘 몫 고르기 — 날짜는 안 보고 ○ △ × 만 본다
//
//    몸풀기 3 · 본수련 1 : △× 로 남은 문제 먼저 → 빈자리를 새 문제로
//    도전              : △× 로 남은 소문항 + 아직 안 푼 다음 묶음
//
//  자리 수가 정해져 있어서 △× 가 쌓여도 1시간 분량을 넘지 않는다.
// ═══════════════════════════════════════════════════════════════

export type Mark = 'o' | 'd' | 'x'
export interface MarkRow { session_id: string; card_id: string; part_id: string; mark: Mark; marked_at: string }
export interface Item { slot: Slot; card: string; parts: string[]; again: boolean }

const ROOM: Record<'warm' | 'main', number> = { warm: 3, main: 1 }

/** 문제·소문항마다 가장 최근 평가 */
export function latestMarks(marks: MarkRow[]): Map<string, Mark> {
  const sorted = [...marks].sort((a, b) => a.marked_at.localeCompare(b.marked_at))
  return new Map(sorted.map(m => [`${m.card_id}/${m.part_id}`, m.mark]))
}

export function planSession(cards: Card[], marks: MarkRow[]): Item[] {
  const last = latestMarks(marks)
  const out: Item[] = []

  for (const slot of ['warm', 'main'] as const) {
    const pool = cards.filter(c => c.slot === slot)
    const again = pool.filter(c => ['d', 'x'].includes(last.get(`${c.id}/`) ?? ''))
    const fresh = pool.filter(c => !last.has(`${c.id}/`))
    const pick = [...again.map(c => ({ c, again: true })), ...fresh.map(c => ({ c, again: false }))]
    out.push(...pick.slice(0, ROOM[slot]).map(p => ({ slot, card: p.c.id, parts: [], again: p.again })))
  }

  for (const c of cards.filter(x => x.slot === 'challenge')) {
    const parts = c.parts ?? []
    const of = (id: string) => last.get(`${c.id}/${id}`)
    const again = parts.filter(p => of(p.id) === 'd' || of(p.id) === 'x').map(p => p.id)
    const day = parts.find(p => !of(p.id))?.day
    const next = parts.filter(p => p.day === day && !of(p.id)).map(p => p.id)
    if (again.length || next.length) {
      // 한 번에 한 문제만 — 이 문제가 끝나야 다음 도전 문제로 넘어간다
      out.push({ slot: 'challenge', card: c.id, parts: [...again, ...next], again: again.length > 0 })
      break
    }
  }
  return out
}
