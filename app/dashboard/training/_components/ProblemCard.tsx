'use client'

import { useState } from 'react'
import type { Card, Part } from '@/lib/training/cards'
import type { Item, Mark } from '@/lib/training/plan'
import type { Solution } from '@/lib/training/store'
import { renderLatexHtml } from '@/lib/latex'
import SourceCrop from './SourceCrop'
import MarkButtons, { signOf } from './MarkButtons'
import SolutionBox from './SolutionBox'

const PROSE = 'text-sm leading-7 text-gray-200 overflow-x-auto overflow-y-hidden [&_p]:my-2 [&_td]:border [&_td]:border-gray-700 [&_td]:px-3 [&_td]:py-2 [&_table]:my-2'
const Html = ({ html, className = PROSE }: { html: string; className?: string }) =>
  <div className={className} dangerouslySetInnerHTML={{ __html: renderLatexHtml(html) }} />

function CheckBadge({ card }: { card: Card }) {
  const ok = card.check === 'official'
  return (
    <p className="text-xs text-gray-400">
      <span className={`mr-2 inline-block rounded px-2 py-0.5 ${ok ? 'bg-emerald-950 text-emerald-300' : 'bg-amber-950 text-amber-300'}`}>
        {ok ? '공식 해답과 대조' : 'Claude 풀이, 공식 해답 아님'}
      </span>
      {card.checkNote}
    </p>
  )
}

function Reveal({ card, answer, explain }: { card: Card; answer: string; explain: string }) {
  return (
    <details className="rounded-xl border border-gray-800 bg-gray-900/50">
      <summary className="cursor-pointer select-none px-4 py-3 text-sm text-gray-300 hover:text-white">답·해설 열기</summary>
      <div className="border-t border-gray-800 px-4 py-4 space-y-3">
        <Html html={answer} className="text-base font-semibold text-white overflow-x-auto overflow-y-hidden py-1" />
        <CheckBadge card={card} />
        <Html html={explain} />
      </div>
    </details>
  )
}

function Choices({ label, answer }: { label: string; answer: number }) {
  const [pick, setPick] = useState<number | null>(null)
  const [shown, setShown] = useState(false)
  return (
    <div className="flex flex-wrap items-center gap-2" role="group" aria-label={`${label} 내 답`}>
      <span className="text-sm text-gray-400 min-w-12">{label} 내 답</span>
      {[1, 2, 3, 4, 5].map(n => (
        <button key={n} onClick={() => { setPick(n); setShown(false) }} aria-pressed={pick === n}
          className={`h-10 w-10 rounded-lg border text-sm ${pick === n ? 'border-blue-400 bg-blue-900 text-white' : 'border-gray-700 text-gray-300 hover:bg-gray-800'}`}>{n}</button>
      ))}
      {pick !== null && !shown && <button onClick={() => setShown(true)} className="px-2 text-sm text-blue-300 hover:text-blue-200">맞혀 보기</button>}
      {pick !== null && shown && <span className={`text-sm ${pick === answer ? 'text-emerald-400' : 'text-amber-400'}`}>{pick === answer ? '맞았어요' : '다른 번호예요'}</span>}
    </div>
  )
}

function PartBlock({ card, part, mark, onMark }: { card: Card; part: Part; mark: Mark | undefined; onMark: (m: Mark) => Promise<void> }) {
  return (
    <section className="rounded-xl border border-gray-800 p-4 space-y-3">
      <div className="flex items-center gap-2">
        <h3 className="text-base font-semibold text-white">({part.id})</h3>
        <span className={`rounded px-2 py-0.5 text-xs ${part.origin ? 'bg-sky-950 text-sky-300' : 'bg-gray-800 text-gray-300'}`}>
          {part.origin ? `${part.origin}에 해당` : '원문에 없음 · Claude가 나눈 문항'}
        </span>
      </div>
      <Html html={part.ask} />
      <Reveal card={card} answer={part.answer} explain={part.explain} />
      <MarkButtons value={mark} onMark={onMark} />
    </section>
  )
}

export default function ProblemCard({ card, item, markOf, lastOf, onMark, solution, onSolution }: {
  card: Card
  item: Item
  markOf: (part: string) => Mark | undefined        // 이번 회차 평가
  lastOf: (part: string) => Mark | undefined        // 지금까지 가장 최근 평가
  onMark: (part: string, m: Mark) => Promise<void>
  solution: Solution | undefined
  onSolution: (patch: Partial<Solution>) => void
}) {
  const parts = card.parts ?? []
  const today = parts.filter(p => item.parts.includes(p.id))
  return (
    <article className="space-y-4">
      <header>
        <p className="text-sm text-gray-400">{card.exam} · {card.when} · {card.no}{item.again && <span className="ml-2 text-amber-400">다시 보기</span>}</p>
        <h2 className="mt-1 text-xl font-bold text-white">{card.title}</h2>
      </header>

      <SourceCrop source={card.source} label={`${card.exam} ${card.when} ${card.no} 원문`} />

      {card.terms.length > 0 && (
        <details open className="rounded-xl border border-gray-800 px-4 py-3">
          <summary className="cursor-pointer select-none text-sm text-gray-300">일본어 용어</summary>
          <ul className="mt-3 grid gap-x-6 gap-y-2 sm:grid-cols-2 text-sm">
            {card.terms.map(w => (
              <li key={w.ja} className="flex flex-wrap items-baseline gap-x-2">
                <span lang="ja" className="text-white">{w.ja}</span>
                <span lang="ja" className="text-xs text-gray-400">{w.yomi}</span>
                <span className="text-gray-300">{w.ko}</span>
              </li>
            ))}
          </ul>
        </details>
      )}

      {card.choices?.map(c => <Choices key={c.label} label={c.label} answer={c.answer} />)}
      {card.answer && card.explain && <Reveal card={card} answer={card.answer} explain={card.explain} />}
      {parts.length === 0 && <MarkButtons value={markOf('')} onMark={m => onMark('', m)} />}

      {parts.length > 0 && (
        <>
          <ol className="flex flex-wrap gap-2 text-xs" aria-label="소문항 진행">
            {parts.map(p => (
              <li key={p.id} className={`rounded-lg border px-2.5 py-1 ${item.parts.includes(p.id) ? 'border-blue-500 text-white' : 'border-gray-800 text-gray-400'}`}>
                ({p.id}) {signOf(lastOf(p.id))}
              </li>
            ))}
          </ol>
          {today.map(p => <PartBlock key={p.id} card={card} part={p} mark={markOf(p.id)} onMark={m => onMark(p.id, m)} />)}
          <SolutionBox cardId={card.id} solution={solution} onChange={onSolution} />
        </>
      )}
    </article>
  )
}
