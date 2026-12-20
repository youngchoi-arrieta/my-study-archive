import { CARDS, Card, Slot } from './cards'
import type { Item, Mark } from './plan'

// ═══════════════════════════════════════════════════════════════
//  수련 커리큘럼 지도 — 묶음 6개와 덴켄 영토 25칸
//
//  문제 목록은 원문을 보고 고른 것이고, 카드(해설)가 있는 문제만 풀 수 있다.
//  cards.ts 에 카드를 더하고 여기 card 에 id 를 적으면 지도에서 열린다.
//  묶음 순서와 영토 25칸은 Claude가 나눈 것이다. 공식 구분이 아니다.
// ═══════════════════════════════════════════════════════════════

export interface Problem {
  key: string                 // 지도 안에서 겹치지 않는 이름
  slot: Slot
  area: string                // TERRITORY 의 칸 이름
  card?: Card
  title: string
  meta: string                // 시험·회차·번호
}
export interface Group { id: string; no: number; title: string; col: 0 | 1 | 2; row: 0 | 1 | 2; problems: Problem[] }

const has = (id: string, area: string): Problem => {
  const card = CARDS.find(c => c.id === id)
  if (!card) throw new Error(`지도에 적힌 카드가 없어요: ${id}`)
  return { key: id, slot: card.slot, area, card, title: card.title, meta: `${card.exam} ${card.when} ${card.no}` }
}
const yet = (slot: Slot, meta: string, title: string, area: string): Problem => ({ key: meta, slot, area, title, meta })

export const GROUPS: Group[] = [
  {
    id: 'load', no: 1, title: '부하와 역률', col: 0, row: 0,
    problems: [
      has('dk3-202508-hoki-13', '시설관리'),
      has('dk3-202508-denryoku-13', '배전'),
      yet('warm', '電験3種 2026년 3월 電力 問13', '콘덴서를 달면 부하를 얼마나 더 붙이나', '배전'),
      has('dk2-2026-kanri-6', '시설관리'),
      yet('main', '電験2種 2차 2022년 電力・管理 問6', '수용설비 셋의 최대전력과 종합 부하율', '시설관리'),
      yet('main', '電験2種 2차 2020년 電力・管理 問6', '수변전설비의 역률 개선과 전력 벡터도', '시설관리'),
      has('gosi-2022-machine-2', '동기기'),
    ],
  },
  {
    id: 'short', no: 2, title: '단선도와 단락전류', col: 2, row: 0,
    problems: [
      has('dk3-202603-denryoku-12', '변전·단락'),
      yet('warm', '電験3種 2024년 8월 電力 問16', '변압기 2차 쪽 차단기 정격과 변압기 증설', '변전·단락'),
      yet('warm', '電験3種 2024년 3월 電力 問16', '승압 변압기 뒤 단락과 변류기 2차 전류', '변전·단락'),
      yet('main', '電験2種 2차 2018년 電力・管理 問2', '변전소 모선 결선 방식 비교', '변전·단락'),
      has('dk2-2016-kanri-6', '변전·단락'),
      yet('main', '電験2種 2차 2017년 電力・管理 問3', '변압기 3대 변전소의 단락용량과 전압 변동', '변전·단락'),
      yet('main', '電験2種 2차 2021년 電力・管理 問3', '단위법으로 고장전류 검토하기', '변전·단락'),
      has('gosi-2023-system-1', '변전·단락'),
      yet('challenge', '5급기술고시 2024년 전력계통공학 제2문', '발전기 두 대와 긴 송전선 끝의 3상 단락', '변전·단락'),
    ],
  },
  {
    id: 'volt', no: 3, title: '전압과 분산전원', col: 1, row: 1,
    problems: [
      has('dk3-202508-denryoku-07', '분산전원'),
      yet('warm', '電験3種 2026년 3월 電力 問17', '부하 둘이 달린 배전선의 전류와 전압강하', '배전'),
      yet('warm', '電験3種 2024년 8월 法規 問11', '전용 배전선의 송전 전압과 역률', '배전'),
      has('dk2-2023-kanri-4', '배전'),
      yet('main', '電験2種 2차 2021년 電力・管理 問4', '역조류가 있을 때의 벡터도와 수용가 전압', '분산전원'),
      yet('main', '電験2種 2차 2026년 電力・管理 問4', '태양광이 있는 공장의 수전 전압', '분산전원'),
      yet('main', '電験1種 2차 2023년 電力・管理 問5', '무한대 모선에 붙은 분산전원의 전압 관리', '분산전원'),
      has('gosi-2019-system-4', '송전'),
    ],
  },
  {
    id: 'freq', no: 4, title: '주파수와 출력 배분', col: 0, row: 1,
    problems: [
      has('dk3-201509-denryoku-15', '계통운용'),
      yet('main', '電験2種 2차 2021년 電力・管理 問6', '발전기 두 대의 속도조정률과 부하 분담', '계통운용'),
      has('dk1-2025-kanri-6', '계통운용'),
      yet('main', '電験2種 2차 2025년 電力・管理 問6', '수급 계획과 수요반응', '계통운용'),
      has('gosi-2019-system-3', '계통운용'),
      yet('challenge', '5급기술고시 2015년 전력계통공학 제4문', '부하 특성까지 넣은 발전기 세 대의 주파수', '계통운용'),
      yet('challenge', '5급기술고시 2023년 전력계통공학 제4문', '출력 제약이 있는 경제급전', '계통운용'),
    ],
  },
  {
    id: 'ground', no: 5, title: '지락과 보호', col: 2, row: 1,
    problems: [
      has('dk3-202403-hoki-11', '지락·보호'),
      yet('warm', '電験3種 2024년 8월 法規 問7', '고압 연계에 필요한 보호계전기', '기술기준'),
      yet('warm', '電験3種 2026년 3월 法規 問10', '고압 수전설비 단선도의 계전기 자리', '지락·보호'),
      has('dk2-2025-kanri-2', '지락·보호'),
      has('gosi-2019-system-2', '지락·보호'),
    ],
  },
  {
    id: 'conv', no: 6, title: '전력변환기', col: 1, row: 2,
    problems: [
      has('dk1-2025-kikai-3', '전력전자'),
      has('gosi-2016-power-3', '전력전자'),
      yet('challenge', '5급기술고시 2022년 전력전자공학 제2문', '단상 PWM 컨버터의 전류와 전압', '전력전자'),
      yet('challenge', '5급기술고시 2020년 전력전자공학 제3문', '3상 인버터의 스위칭 함수와 전압 파형', '전력전자'),
    ],
  },
]

/** 앞 묶음 → 뒤 묶음. 권하는 순서일 뿐 잠그지 않는다 */
export const LINKS: [number, number][] = [[1, 3], [1, 4], [2, 3], [2, 5], [3, 6]]

export const TERRITORY: { name: string; areas: string[] }[] = [
  { name: '理論 이론', areas: ['전자기', '전기회로', '전자회로', '전기계측'] },
  { name: '電力 전력', areas: ['변전·단락', '배전', '분산전원', '계통운용', '지락·보호', '송전', '수력', '화력·원자력', '전기재료'] },
  { name: '機械 기계', areas: ['전력전자', '동기기', '유도기', '변압기', '직류기', '자동제어', '조명·전열', '전기화학', '정보'] },
  { name: '法規 법규', areas: ['시설관리', '기술기준', '전기사업법'] },
]

export const PROBLEMS = GROUPS.flatMap(g => g.problems)

const partIds = (c: Card) => (c.parts?.length ? c.parts.map(p => p.id) : [''])
/** 혼자 풀었다(○)로 남은 문제인가 — 도전은 소문항이 모두 ○ 여야 한다 */
export const isWon = (p: Problem, last: Map<string, Mark>) =>
  !!p.card && partIds(p.card).every(id => last.get(`${p.card!.id}/${id}`) === 'o')
export const tally = (ps: Problem[], last: Map<string, Mark>) => ({ won: ps.filter(p => isWon(p, last)).length, all: ps.length })

// ── 고르기 ─────────────────────────────────────────────────────
/** 한 번에 고르는 단위. 도전 문제는 소문항 묶음(day)마다 따로 고른다 */
export interface Pick { key: string; parts: string[] }
export function picksOf(c: Card): Pick[] {
  if (!c.parts?.length) return [{ key: c.id, parts: [] }]
  const days = [...new Set(c.parts.map(p => p.day))]
  return days.map(d => ({ key: `${c.id}#${d}`, parts: c.parts!.filter(p => p.day === d).map(p => p.id) }))
}

/** 고른 것 → 회차에 담을 문제. 몸풀기 → 본수련 → 도전, 같은 갈래 안에서는 지도 순서 */
export function itemsFrom(picked: Set<string>, last: Map<string, Mark>): Item[] {
  const out: Item[] = []
  for (const slot of ['warm', 'main', 'challenge'] as const) {
    for (const { card } of PROBLEMS.filter(p => p.slot === slot)) {
      if (!card) continue
      const on = picksOf(card).filter(k => picked.has(k.key))
      if (!on.length) continue
      const parts = on.flatMap(k => k.parts)
      const again = (parts.length ? parts : ['']).some(id => ['d', 'x'].includes(last.get(`${card.id}/${id}`) ?? ''))
      out.push({ slot, card: card.id, parts, again })
    }
  }
  return out
}
