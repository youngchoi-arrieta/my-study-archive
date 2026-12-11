import { supabase } from '@/lib/supabase'
import { signPath } from '@/lib/storageSign'

// ═══════════════════════════════════════════════════════════════
//  전기직 수련장 — 시험지·교재 자료 DB
//
//  원본은 구드 「03_공부/전기직 수련장」. 거기 00_지도/catalog.csv 가
//  파일 한 줄 = 한 행으로 시험·과목·연도·종류·원리를 들고 있다.
//
//  앱에서 그 폴더를 통째로 고르면
//    1) catalog.csv → exam_files 테이블로 upsert
//    2) 시험지·해답·분석 PDF → 비공개 버킷 'exams'에 업로드
//  교재(약 5GB)는 올리지 않고 목록만 둔다 — 파일은 구드에서 연다.
// ═══════════════════════════════════════════════════════════════

export const EXAMS_BUCKET = 'exams'
export const CATALOG_REL = '00_지도\\catalog.csv'

export const PRINCIPLES: Record<string, string> = {
  P00: '개론·종합', P01: '수학·수치', P02: '장·전자기', P03: '회로·과도', P04: '회전기·변압기',
  P05: '대칭분·고장·보호', P06: '조류·계통·안정도', P07: '제어·자동화', P08: '전력변환·드라이브',
  P09: '전자·디지털·통신', P10: '설비·시공·계측·안전', P11: '법규·제도·시장', P12: 'IT·SW',
  P13: '열·에너지·기계', P99: '연구·기타',
}

export interface ExamFile {
  path: string
  catalog_id: string | null
  section: string
  exam: string | null
  slug: string | null
  stage: string | null
  subject: string | null
  year: number | null
  exam_date: string | null
  kind: string | null
  principles: string[]
  name: string
  size_mb: number | null
  note: string | null
  storage_path: string | null
  uploaded_at: string | null
}

/** 올릴 대상: 시험지·해답·분석·안내 PDF. 교재·편입·보관은 제외 */
export const shouldUpload = (f: Pick<ExamFile, 'section' | 'kind' | 'slug' | 'name'>) =>
  (f.section === '10_시험' || f.section === '30_내 분석') &&
  ['문제', '해답', '분석', '안내'].includes(f.kind ?? '') &&
  f.slug !== 'pyeonip' &&
  /\.pdf$/i.test(f.name)

// ── catalog.csv 파싱 (따옴표·쉼표·줄바꿈 포함 필드 처리) ─────────────
export function parseCsv(text: string): Record<string, string>[] {
  const s = text.replace(/^﻿/, '')
  const rows: string[][] = []
  let row: string[] = [], cell = '', q = false
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (q) {
      if (c === '"') { if (s[i + 1] === '"') { cell += '"'; i++ } else q = false }
      else cell += c
    } else if (c === '"') q = true
    else if (c === ',') { row.push(cell); cell = '' }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && s[i + 1] === '\n') i++
      row.push(cell); cell = ''
      if (row.some(x => x !== '')) rows.push(row)
      row = []
    } else cell += c
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row) }
  const [head, ...body] = rows
  return body.map(r => Object.fromEntries(head.map((h, i) => [h, r[i] ?? ''])))
}

/** catalog.csv 한 행 → exam_files 행 (storage_path·uploaded_at 은 건드리지 않음) */
export function catalogToRow(c: Record<string, string>) {
  return {
    path: c.path,
    catalog_id: c.id || null,
    section: c.section,
    exam: c.exam || null,
    slug: c.slug || null,
    stage: c.stage || null,
    subject: c.subject || null,
    year: c.year ? Number(c.year) : null,
    exam_date: c.date || null,
    kind: c.kind || null,
    principles: (c.principle || '').split(/\s+/).filter(Boolean),
    name: c.name,
    size_mb: c.mb ? Number(c.mb) : null,
    note: c.note || null,
    updated_at: new Date().toISOString(),
  }
}

export async function upsertCatalog(rows: ReturnType<typeof catalogToRow>[]): Promise<string | null> {
  for (let i = 0; i < rows.length; i += 400) {
    const { error } = await supabase.from('exam_files').upsert(rows.slice(i, i + 400), { onConflict: 'path' })
    if (error) return error.message
  }
  return null
}

/** 전체 로드 — PostgREST 기본 1000행 제한을 넘으므로 쪽 단위로 */
export async function loadExamFiles(): Promise<ExamFile[]> {
  const out: ExamFile[] = []
  for (let from = 0; ; from += 1000) {
    const { data, error } = await supabase.from('exam_files').select('*')
      .order('path').range(from, from + 999)
    if (error) { console.error(error); break }
    out.push(...((data ?? []) as ExamFile[]))
    if (!data || data.length < 1000) break
  }
  return out
}

/** 폴더 선택으로 받은 File 의 상대경로 → catalog path 형식 (맨 앞 '전기직 수련장/' 제거, \ 구분) */
export const relPathOf = (file: File) => {
  const rp = (file as File & { webkitRelativePath?: string }).webkitRelativePath || file.name
  return rp.split('/').slice(1).join('\\')
}

/** 버킷 키는 ASCII만 — 경로 해시로 만든다 (같은 파일 = 같은 키) */
export async function storageKeyOf(f: Pick<ExamFile, 'path' | 'slug' | 'section'>): Promise<string> {
  const buf = await crypto.subtle.digest('SHA-1', new TextEncoder().encode(f.path))
  const hex = Array.from(new Uint8Array(buf)).map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 20)
  const ext = (f.path.match(/\.[A-Za-z0-9]+$/)?.[0] ?? '').toLowerCase()
  const dir = f.slug || (f.section === '30_내 분석' ? 'analysis' : 'misc')
  return `${dir}/${hex}${ext}`
}

export async function uploadExamFile(f: ExamFile, file: File): Promise<string | null> {
  const key = await storageKeyOf(f)
  const up = await supabase.storage.from(EXAMS_BUCKET)
    .upload(key, file, { upsert: true, contentType: file.type || 'application/pdf' })
  if (up.error) return up.error.message
  const { error } = await supabase.from('exam_files')
    .update({ storage_path: key, uploaded_at: new Date().toISOString() }).eq('path', f.path)
  return error ? error.message : null
}

export const openExamFile = (f: ExamFile) =>
  f.storage_path ? signPath(EXAMS_BUCKET, f.storage_path, 60 * 60) : Promise.resolve(null)

/** 연도×과목 그리드에서 쓰는 열 이름 — 차수가 여럿인 시험은 차수를 붙인다 */
export const gridColumn = (f: ExamFile, multiStage: boolean) =>
  multiStage && f.stage ? `${f.stage} ${f.subject ?? ''}` : (f.subject ?? '')
