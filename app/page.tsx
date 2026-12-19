'use client'

import Link from 'next/link'
import ShelfBlock from './_components/ShelfBlock'

// 홈 = 중앙사령탑
// -------------------------------------------------------------------
// 2026-11-28 재편: 지금 실제로 쓰는 것 기준 4구역 + 보관함.
//
//   서가 · 일정 띠          → 매일 여는 것 (오늘 칸은 2026-12-19 에 뺐다)
//   🏢 일     병기고 · 회사생활 · 서가
//   🧭 해자   연구 · 찬란한 무용함 · 레퍼런스  (회사 밖 학회·논문 축 — 앞으로 커질 곳)
//   📝 시험   오늘의 수련 · 자격증(덴켄 · 교재 · JLPT) · 플래시카드  (최소 유지)
//   🌱 생활   Life Ops · Familia
//   🗄 보관함 끝났거나 멈춘 것 (/archive). 코드는 app/(archive)/ 로 옮겼지만 주소는 그대로.

interface Item { href: string; emoji: string; label: string; desc?: string; sub?: { href: string; label: string }[] }
interface Zone { key: string; emoji: string; title: string; desc: string; color: string; items: Item[] }

const ZONES: Zone[] = [
  {
    key: 'work', emoji: '🏢', title: '일', desc: '지금 가장 깊게 들어가 있는 곳', color: '#5DCAA5',
    items: [
      { href: '/armory', emoji: '🛡', label: '병기고', desc: 'MIL·SIL 기체 · 스킬트리 · 출고' },
      { href: '/studio', emoji: '🎓', label: '셀프온보딩 스튜디오', desc: '태블릿 · 기기 안 저장 · 오프라인' },
      { href: '/dashboard/company', emoji: '🏢', label: '회사생활', desc: '원칙 리마인더 · 위생 체크 · 저녁 삼분법' },
      { href: '/notes', emoji: '📚', label: '서가', desc: '클로드와 정리한 PDF 노트' },
    ],
  },
  {
    key: 'moat', emoji: '🧭', title: '해자', desc: '회사 밖에서도 남는 것 — 학회 · 논문 · 작품', color: '#F0997B',
    items: [
      { href: '/dashboard/research', emoji: '🔬', label: '심화 연구', desc: '연구 문제 트랙' },
      { href: '/portfolio', emoji: '🌀', label: '찬란한 무용함', desc: '호기심으로 만든 것들' },
      { href: '/library', emoji: '📖', label: '레퍼런스 라이브러리', desc: '주제별 PDF · 드라이브 자료' },
    ],
  },
  {
    key: 'exam', emoji: '📝', title: '시험', desc: '남은 것만 최소로', color: '#85B7EB',
    items: [
      { href: '/dashboard/training', emoji: '🥋', label: '오늘의 수련', desc: '몸풀기 · 본수련 · 도전, 1시간' },
      { href: '/dashboard/certs', emoji: '📚', label: '자격증', desc: '진행 · 예정 · 취득',
        sub: [
          { href: '/dashboard/denken', label: '電験三種' },
          { href: '/dashboard/textbook', label: '電験三種 N제 교재' },
          { href: '/dashboard/jlpt-n4', label: 'JLPT' },
        ] },
      { href: '/flashcard', emoji: '🗂', label: '플래시카드' },
    ],
  },
  {
    key: 'life', emoji: '🌱', title: '생활', desc: '축 밖, 그래도 매일', color: '#A78BFA',
    items: [
      { href: '/lifeops', emoji: '🌱', label: 'Life Ops' },
      { href: '/familia', emoji: '❤️', label: 'Familia Choi · Arrieta' },
    ],
  },
]

function ZoneCard({ z }: { z: Zone }) {
  return (
    <section className="bg-gray-900 rounded-2xl p-5 border-t-4 flex flex-col gap-3" style={{ borderTopColor: z.color }}>
      <div className="flex items-center gap-3">
        <span className="text-3xl">{z.emoji}</span>
        <div>
          <h2 className="text-lg font-bold leading-tight" style={{ color: z.color }}>{z.title}</h2>
          <p className="text-[11px] text-gray-500 leading-snug">{z.desc}</p>
        </div>
      </div>
      <ul className="space-y-1">
        {z.items.map(it => (
          <li key={it.href}>
            <Link href={it.href} className="flex items-center gap-2.5 rounded-xl px-3 py-2 hover:bg-gray-800 transition group">
              <span className="text-base shrink-0">{it.emoji}</span>
              <span className="min-w-0 flex-1">
                <span className="block text-sm text-gray-200 group-hover:text-white">{it.label}</span>
                {it.desc && <span className="block text-[11px] text-gray-500 truncate">{it.desc}</span>}
              </span>
              <span className="text-gray-700 group-hover:text-gray-400 text-sm">→</span>
            </Link>
            {it.sub && (
              <ul className="ml-5 border-l border-gray-800 pl-4">
                {it.sub.map(s => (
                  <li key={s.href}>
                    <Link href={s.href} className="block rounded-lg px-3 py-2 text-sm text-gray-400 hover:bg-gray-800 hover:text-white transition">{s.label}</Link>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}

export default function Home() {
  return (
    <main className="min-h-screen bg-gray-950 text-white p-6 md:p-8">
      <div className="max-w-5xl mx-auto">

        {/* 헤더 */}
        <div className="mb-8">
          <h1 className="text-4xl font-bold mb-1">⚡ 나의 전기공학 도장</h1>
          <p className="text-gray-500">중앙사령탑 — 일 · 해자 · 시험 · 생활</p>
        </div>

        {/* 서가 — 클로드와 정리한 PDF 노트 */}
        <ShelfBlock />

        {/* 상시 띠 — 마감 · 우선순위 (학회 마감도 여기에) */}
        <Link href="/dashboard/timeline"
          className="block mb-8 bg-amber-500/10 hover:bg-amber-500/20 border border-amber-500/20 rounded-2xl px-5 py-4 transition">
          <div className="flex items-center gap-3">
            <span className="text-2xl">🗓</span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-bold text-amber-300 leading-tight">주요 일정 &amp; 우선순위</p>
              <p className="text-[11px] text-amber-200/60 leading-snug">마감 타임라인(간트) · 3층 우선순위 보드 — 항상 체크</p>
            </div>
            <span className="text-amber-500/50 text-sm shrink-0">→</span>
          </div>
        </Link>

        {/* 4구역 */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
          {ZONES.map(z => <ZoneCard key={z.key} z={z} />)}
        </div>

        {/* 보관함 */}
        <Link href="/archive"
          className="flex items-center gap-3 bg-gray-900/50 hover:bg-gray-800 border border-dashed border-gray-800 rounded-2xl px-5 py-3 transition">
          <span className="text-xl">🗄</span>
          <span className="flex-1 text-sm text-gray-400">보관함 <span className="text-[11px] text-gray-600">— 끝났거나 멈춘 것 (채용 · 공기업 · 기술사 · 지난 시험 …)</span></span>
          <span className="text-gray-600 text-sm">→</span>
        </Link>

      </div>
    </main>
  )
}
