import { supabase } from '@/lib/supabase'
import { signPath } from '@/lib/storageSign'
import { EXAMS_BUCKET } from '@/lib/examFiles'
import type { Source } from './cards'
import type { Item, Mark, MarkRow } from './plan'

export interface Session { id: string; items: Item[]; started_at: string; finished_at: string | null }
export interface Solution { card_id: string; latex: string; pdf_path: string | null }

/** 테이블이 아직 없을 때(SQL 적용 전) PostgREST 가 주는 코드 */
const MISSING = ['PGRST205', '42P01']
export class NeedsSql extends Error {}
function check(error: { code?: string; message: string } | null) {
  if (!error) return
  if (MISSING.includes(error.code ?? '')) throw new NeedsSql(error.message)
  throw new Error(error.message)
}

// ── 회차·평가 ──────────────────────────────────────────────────
export async function loadAll(): Promise<{ sessions: Session[]; marks: MarkRow[]; solutions: Solution[] }> {
  const [s, m, v] = await Promise.all([
    supabase.from('training_sessions').select('*').order('started_at', { ascending: false }).limit(1000),
    supabase.from('training_marks').select('*').order('marked_at', { ascending: false }).limit(1000),
    supabase.from('training_solutions').select('*'),
  ])
  check(s.error); check(m.error); check(v.error)
  return {
    sessions: (s.data ?? []) as Session[],
    marks: (m.data ?? []) as MarkRow[],
    solutions: (v.data ?? []) as Solution[],
  }
}

export async function startSession(items: Item[]): Promise<Session> {
  const { data, error } = await supabase.from('training_sessions').insert({ items }).select().single()
  check(error)
  return data as Session
}

export async function finishSession(id: string): Promise<string> {
  const finished_at = new Date().toISOString()
  const { error } = await supabase.from('training_sessions').update({ finished_at }).eq('id', id)
  check(error)
  return finished_at
}

export async function saveMark(session_id: string, card_id: string, part_id: string, mark: Mark): Promise<MarkRow> {
  const row: MarkRow = { session_id, card_id, part_id, mark, marked_at: new Date().toISOString() }
  const { error } = await supabase.from('training_marks').upsert(row, { onConflict: 'session_id,card_id,part_id' })
  check(error)
  return row
}

// ── 내 풀이 ────────────────────────────────────────────────────
export async function saveLatex(card_id: string, latex: string) {
  const { error } = await supabase.from('training_solutions')
    .upsert({ card_id, latex, updated_at: new Date().toISOString() }, { onConflict: 'card_id' })
  check(error)
}

export async function uploadSolutionPdf(card_id: string, file: File): Promise<string> {
  const pdf_path = `training/solutions/${card_id}.pdf`
  await putPdf(pdf_path, file)
  const { error } = await supabase.from('training_solutions')
    .upsert({ card_id, pdf_path, updated_at: new Date().toISOString() }, { onConflict: 'card_id' })
  check(error)
  return pdf_path
}

export const openSolutionPdf = (path: string) => signPath(EXAMS_BUCKET, path)

async function putPdf(key: string, file: File) {
  const { error } = await supabase.storage.from(EXAMS_BUCKET)
    .upload(key, file, { upsert: true, contentType: 'application/pdf' })
  if (error) throw new Error(error.message)
}

// ── 원문 PDF ───────────────────────────────────────────────────
// 1) 수련장에서 이미 올린 것(exam_files) → 2) 여기서 따로 올린 것(training/src/파일명)
const ownKey = (s: Source) => `training/src/${s.file}`

export async function sourceUrl(s: Source): Promise<string | null> {
  const { data, error } = await supabase.from('exam_files').select('storage_path')
    .eq('slug', s.slug).eq('name', s.file).not('storage_path', 'is', null).limit(1)
  if (error) throw new Error(error.message)
  const path = data?.[0]?.storage_path as string | undefined
  if (path) return signPath(EXAMS_BUCKET, path)
  const own = await supabase.storage.from(EXAMS_BUCKET).createSignedUrl(ownKey(s), 60 * 60)
  return own.data?.signedUrl ?? null      // 아직 안 올렸으면 null
}

export async function uploadSource(s: Source, file: File) {
  if (file.name !== s.file) throw new Error(`파일 이름이 달라요. ${s.file} 을 골라 주세요.`)
  await putPdf(ownKey(s), file)
}
