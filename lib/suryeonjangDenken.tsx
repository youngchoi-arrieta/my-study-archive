import { useEffect, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { ExamFile, openExamFile } from '@/lib/examFiles'

// ═══════════════════════════════════════════════════════════════
//  수련장 ↔ 電験 화면 대응표
//
//  같은 회차를 두 쪽이 다르게 부른다.
//    수련장 exam_files : slug denken1|denken2|denken3, year(실시 연도), exam_date YYYYMMDD,
//                        subject 理論…/電力・管理…, stage 1차|2차, kind 문제|해답
//    1·2종 화면        : exam_id dk1_2024 | dk2_2024 (年度 = 1차 8월·2차 11월의 실시 연도)
//    3종 화면          : exam_id dk_2025_2 (_1 = 3월, _2 = 8월, _0 = 연 1회 시절)
//
//  여기서만 변환하고, 화면은 「문제지·해답 서명 URL」만 받아 쓴다.
// ═══════════════════════════════════════════════════════════════

const NIJI = ['電力・管理', '機械・制御']

type Key = { slug: string; year: number; months: ((m: number) => boolean); stage: string | null }

/** 화면의 (exam_id, 과목) → 수련장 조회 키. 모르는 형식이면 null */
export function denkenKeyOf(examId: string, subject: string): Key | null {
  const m12 = /^dk([12])_(\d{4})$/.exec(examId)
  if (m12) {
    return {
      slug: m12[1] === '1' ? 'denken1' : 'denken2',
      year: Number(m12[2]),
      months: () => true,
      stage: NIJI.includes(subject) ? '2차' : '1차',
    }
  }
  const m3 = /^dk_(\d{4})_(\d)$/.exec(examId)
  if (m3) {
    const n = Number(m3[2])
    return {
      slug: 'denken3',
      year: Number(m3[1]),
      months: n === 1 ? (m => m <= 6) : n === 2 ? (m => m >= 7) : () => true,
      stage: null,
    }
  }
  return null
}

const monthOf = (f: ExamFile) => (f.exam_date ? Number(f.exam_date.slice(4, 6)) : NaN)

export async function findDenkenFiles(examId: string, subject: string): Promise<{ question: ExamFile | null; answer: ExamFile | null }> {
  const k = denkenKeyOf(examId, subject)
  if (!k) return { question: null, answer: null }
  const { data, error } = await supabase.from('exam_files').select('*')
    .eq('slug', k.slug).eq('year', k.year).in('kind', ['문제', '해답'])
  if (error || !data) return { question: null, answer: null }
  const rows = (data as ExamFile[]).filter(f => f.storage_path && k.months(monthOf(f)) && (!k.stage || f.stage === k.stage))
  return {
    question: rows.find(f => f.kind === '문제' && f.subject === subject) ?? null,
    answer: rows.find(f => f.kind === '해답') ?? null,
  }
}

/** 풀이 화면용 — 수동 URL이 없을 때 쓸 수련장 PDF 서명 URL */
export function useSuryeonjangPdfs(examId: string, subject: string) {
  const [urls, setUrls] = useState<{ question: string | null; answer: string | null }>({ question: null, answer: null })
  useEffect(() => {
    let alive = true
    ;(async () => {
      const { question, answer } = await findDenkenFiles(examId, subject)
      const [q, a] = await Promise.all([
        question ? openExamFile(question) : null,
        answer ? openExamFile(answer) : null,
      ])
      if (alive) setUrls({ question: q, answer: a })
    })()
    return () => { alive = false }
  }, [examId, subject])
  return urls
}

/** 수련장 파일 → 그 회차·과목의 풀이 화면 경로 (電験 문제지만) */
export function denkenSolveHref(f: Pick<ExamFile, 'slug' | 'year' | 'exam_date' | 'subject' | 'kind'>): string | null {
  if (f.kind !== '문제' || !f.year || !f.subject) return null
  const sub = encodeURIComponent(f.subject)
  if (f.slug === 'denken1' || f.slug === 'denken2') {
    return `/dashboard/denken12/dk${f.slug === 'denken1' ? 1 : 2}_${f.year}/${sub}`
  }
  if (f.slug === 'denken3') {
    const m = f.exam_date ? Number(f.exam_date.slice(4, 6)) : 0
    const id = f.year >= 2023 ? `dk_${f.year}_${m <= 6 ? 1 : 2}` : `dk_${f.year}_0`
    return f.subject === '機械' ? `/dashboard/denken/kikai/${id}` : `/dashboard/denken/${sub}/${id}`
  }
  return null
}

/** PDF 영역 오른쪽 위 — 지금 보이는 게 수련장 파일이라는 표시 */
export function SuryeonjangBadge({ show }: { show: boolean }) {
  if (!show) return null
  return (
    <span className="absolute top-2 right-4 z-10 text-[10px] px-2 py-0.5 rounded bg-blue-950/90 text-blue-300 ring-1 ring-blue-600/40 pointer-events-none">
      ⚡ 수련장 PDF
    </span>
  )
}
