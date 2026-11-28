import Link from 'next/link'

// 보관함 — /archive
// -------------------------------------------------------------------
// 끝났거나 멈춘 것. 코드는 app/(archive)/ 아래로 옮겼지만 (괄호 폴더 = 주소에 안 나타남)
// 주소 · 데이터는 그대로라 여기서 언제든 열고, 다시 쓰고 싶으면 폴더만 밖으로 빼면 된다.

const ITEMS: { href: string; emoji: string; label: string; note: string }[] = [
  { href: '/jobs', emoji: '💼', label: '진로 대시보드', note: '채용 칸반 · 마감 타임라인 · 전기직 지도' },
  { href: '/interview', emoji: '🎤', label: '면접 대비', note: '' },
  { href: '/dashboard/koreapub', emoji: '🏛', label: '한국 공기업 전기직', note: 'NCS · 전공 · 논술' },
  { href: '/dashboard/career', emoji: '🪜', label: '경력 마일스톤', note: '' },
  { href: '/dashboard/gisulsa', emoji: '📐', label: '한국 기술사', note: '' },
  { href: '/dashboard/denken12', emoji: '⚡', label: '電験一種・二種', note: '' },
  { href: '/dashboard/denkoshi', emoji: '🔧', label: '第二種電気工事士', note: '합격' },
  { href: '/dashboard/practical', emoji: '🏋', label: '실기 트레이너', note: '' },
  { href: '/dashboard/engineer', emoji: '📝', label: '기출문제 모음', note: '' },
  { href: '/diagram', emoji: '✏️', label: '오답노트', note: '' },
  { href: '/cards', emoji: '📚', label: '증명형 문제', note: '' },
  { href: '/dashboard/achievements', emoji: '🏅', label: '해낸 것들', note: '' },
]

export default function ArchivePage() {
  return (
    <main className="min-h-screen bg-gray-950 text-white p-6 md:p-8">
      <div className="max-w-3xl mx-auto">
        <Link href="/" className="text-xs text-gray-500 hover:text-gray-300">← 홈</Link>
        <h1 className="text-3xl font-bold mt-2">🗄 보관함</h1>
        <p className="text-sm text-gray-500 mb-6">끝났거나 멈춘 것. 데이터는 그대로 살아 있어요.</p>
        <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {ITEMS.map(it => (
            <li key={it.href}>
              <Link href={it.href} className="flex items-center gap-3 bg-gray-900 hover:bg-gray-800 rounded-xl px-4 py-3 transition">
                <span className="text-xl shrink-0">{it.emoji}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-sm text-gray-200">{it.label}</span>
                  {it.note && <span className="block text-[11px] text-gray-500 truncate">{it.note}</span>}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </main>
  )
}
