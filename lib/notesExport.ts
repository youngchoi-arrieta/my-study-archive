import { supabase } from './supabase'
import { NOTES_BUCKET, sortTags, type Note, type NoteTag } from './notes'
import { makeZip, type ZipEntry } from './zip'

// 서가 내보내기 — 노트 PDF(와 위젯 HTML)를 폴더 구조 zip 하나로 받는다.
// -------------------------------------------------------------------
//   서가_YYYY-MM-DD/
//     INDEX.md · index.csv            전체 목록 (제목 · 날짜 · 태그 · 시리즈 · 요지 · zip 안 경로)
//     개인/<성격 태그>/<날짜>_<제목>.pdf
//     회사/<성격 태그>/...            「회사 노트 포함」을 켰을 때만
// 성격 태그(grp = 'type')는 노트마다 하나라서 폴더 기준으로 쓴다. 주제 태그는 목록에만 적는다.

export interface ExportOptions {
  includeCompany: boolean
  onProgress?: (done: number, total: number) => void
}

export interface ExportResult {
  blob: Blob
  fileName: string
  count: number
  skipped: { title: string; why: string }[]
}

const SCOPE_DIR = { personal: '개인', company: '회사' } as const

// 윈도우·macOS 둘 다에서 못 쓰는 글자를 바꾸고 길이를 줄인다
export function safeName(s: string, max = 80): string {
  const t = s.replace(/[\\/:*?"<>|\u0000-\u001f]/g, '_').replace(/\s+/g, ' ').trim().replace(/[. ]+$/, '')
  return (t || '제목 없음').slice(0, max)
}

const today = () => {
  const d = new Date()
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}

const csvCell = (s: string) => `"${s.replace(/"/g, '""')}"`
const mdCell = (s: string) => s.replace(/\|/g, '\\|').replace(/\r?\n/g, ' ')

async function download(path: string): Promise<Uint8Array | null> {
  const { data, error } = await supabase.storage.from(NOTES_BUCKET).download(path)
  if (error || !data) return null
  return new Uint8Array(await data.arrayBuffer())
}

export async function exportShelf(notes: Note[], tags: NoteTag[], opt: ExportOptions): Promise<ExportResult> {
  const tagMap = new Map(tags.map(t => [t.id, t]))
  const ordered = sortTags(tags)
  const rank = new Map(ordered.map((t, i) => [t.id, i]))
  const list = notes
    .filter(n => opt.includeCompany || n.scope !== 'company')
    .sort((a, b) => a.made_on.localeCompare(b.made_on) || a.title.localeCompare(b.title, 'ko'))

  const root = `서가_${today()}`
  const used = new Set<string>()
  const unique = (p: string) => {
    if (!used.has(p)) { used.add(p); return p }
    const dot = p.lastIndexOf('.')
    for (let i = 2; ; i++) {
      const q = `${p.slice(0, dot)} (${i})${p.slice(dot)}`
      if (!used.has(q)) { used.add(q); return q }
    }
  }

  const entries: ZipEntry[] = []
  const rows: { n: Note; type: string; topics: string; pdf: string; widget: string }[] = []
  const skipped: ExportResult['skipped'] = []
  let done = 0
  opt.onProgress?.(0, list.length)

  for (const n of list) {
    const myTags = n.tagIds.map(id => tagMap.get(id)).filter((t): t is NoteTag => !!t)
      .sort((a, b) => (rank.get(a.id) ?? 0) - (rank.get(b.id) ?? 0))
    const type = myTags.find(t => t.grp === 'type')?.label ?? '성격 없음'
    const topics = myTags.filter(t => t.grp !== 'type').map(t => t.label).join(', ')
    const dir = `${root}/${SCOPE_DIR[n.scope] ?? '개인'}/${safeName(type, 40)}`
    const base = `${n.made_on}_${safeName(n.title)}${n.ver > 1 ? ` v${n.ver}` : ''}`

    let pdf = '', widget = ''
    if (n.pdf_path) {
      const d = await download(n.pdf_path)
      if (d) { pdf = unique(`${dir}/${base}.pdf`); entries.push({ name: pdf, data: d }) }
      else skipped.push({ title: n.title, why: 'PDF를 받지 못함' })
    }
    if (n.widget_path) {
      const d = await download(n.widget_path)
      if (d) { widget = unique(`${dir}/${base}_위젯.html`); entries.push({ name: widget, data: d }) }
      else skipped.push({ title: n.title, why: '위젯 HTML을 받지 못함' })
    }
    rows.push({ n, type, topics, pdf: pdf.slice(root.length + 1), widget: widget.slice(root.length + 1) })
    opt.onProgress?.(++done, list.length)
  }

  const md = [
    `# 서가 목록 (${today()} 내보냄)`,
    '',
    `노트 ${rows.length}권${opt.includeCompany ? ' · 회사 노트 포함' : ' · 개인 노트만'}${skipped.length ? ` · 받지 못한 파일 ${skipped.length}개` : ''}`,
    '',
    '| 날짜 | 제목 | 버전 | 성격 | 주제 | 시리즈 | 범위 | 파일 | 요지 |',
    '|---|---|---|---|---|---|---|---|---|',
    ...rows.map(({ n, type, topics, pdf, widget }) =>
      `| ${n.made_on} | ${mdCell(n.title)} | ${n.ver} | ${mdCell(type)} | ${mdCell(topics)} | ${mdCell(n.series ?? '')} | ${SCOPE_DIR[n.scope] ?? ''} | ${[pdf, widget].filter(Boolean).map(p => `[${p.endsWith('.html') ? '위젯' : 'PDF'}](${encodeURI(p)})`).join(' · ')} | ${mdCell(n.summary ?? '')} |`),
    ...(skipped.length ? ['', '## 받지 못한 파일', '', ...skipped.map(s => `- ${s.title} — ${s.why}`)] : []),
    '',
  ].join('\n')
  const csv = '﻿' + [
    ['날짜', '제목', '버전', '성격', '주제', '시리즈', '범위', 'PDF', '위젯', '쪽수', '요지'].map(csvCell).join(','),
    ...rows.map(({ n, type, topics, pdf, widget }) =>
      [n.made_on, n.title, String(n.ver), type, topics, n.series ?? '', SCOPE_DIR[n.scope] ?? '', pdf, widget, n.pages == null ? '' : String(n.pages), n.summary ?? '']
        .map(csvCell).join(',')),
  ].join('\r\n')

  const enc = new TextEncoder()
  entries.unshift({ name: `${root}/INDEX.md`, data: enc.encode(md) }, { name: `${root}/index.csv`, data: enc.encode(csv) })
  return { blob: makeZip(entries), fileName: `${root}.zip`, count: rows.length, skipped }
}
