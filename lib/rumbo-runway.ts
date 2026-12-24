import type { Money } from './rumbo-store'

// 월급 없이 몇 달을 버티나 — 계산만. 단위는 만원, 시간은 「지금부터 몇 달 뒤」.
// 잔고는 「지금」 값이므로 지난달까지의 투자금은 이미 나간 것으로 보고 뺀다. 달을 안 정한 투자금은 지금 나가는 것으로 본다.
// 들어오는 돈은 계산에 넣지 않는다.

export interface Outlay { at: number; amount: number }
export type Point = [t: number, balance: number]

const now = () => { const d = new Date(); return d.getFullYear() * 12 + d.getMonth() }

/** 지금부터 몇 달 뒤에 나가나. 음수면 이미 나간 돈. */
export const monthsAhead = (year: number | null, month: number | null, base = now()) =>
  (year && month ? year * 12 + month - 1 - base : 0)

/** 잔고가 매달 spend씩, 투자금은 나가는 달에 한 번에 줄어드는 꺾은선. 0에 닿으면 멈춘다. */
export function path(savings: number, spend: number, outs: Outlay[], until: number): { points: Point[]; zeroAt: number | null } {
  const points: Point[] = [[0, savings]]
  let t = 0, bal = savings
  const spendTo = (to: number) => {
    if (spend > 0 && bal - spend * (to - t) < 0) { const z = t + bal / spend; points.push([z, 0]); return z }
    bal -= spend * (to - t); t = to; points.push([t, bal]); return null
  }
  for (const o of outs) {
    if (o.at > until) break
    const z = spendTo(o.at)
    if (z !== null) return { points, zeroAt: z }
    if (o.amount > bal) { points.push([t, 0]); return { points, zeroAt: t } }
    bal -= o.amount; points.push([t, bal])
  }
  return { points, zeroAt: spendTo(until) }
}

export function runway(money: Money, base = now()) {
  const { savings, target } = money
  const fixed = money.fixed ?? 0, living = money.living ?? 0, spend = fixed + living
  if (savings === null || !target || !spend) return null

  const outs: Outlay[] = money.invests
    .map(i => ({ at: monthsAhead(i.year, i.month, base), amount: i.amount ?? 0 }))
    .filter(o => o.at >= 0 && o.amount > 0)
    .sort((a, b) => a.at - b.at)
  const inGoal = outs.filter(o => o.at < target)
  const invested = inGoal.reduce((s, o) => s + o.amount, 0)

  // 한도: 투자금이 나가는 매 시점과 목표 시점에 잔고가 0 아래로 가지 않는 가장 큰 월 지출
  let cap = (savings - invested) / target, sum = 0
  for (const o of inGoal) { sum += o.amount; if (o.at > 0) cap = Math.min(cap, (savings - sum) / o.at) }
  cap = Math.max(0, Math.floor(cap))

  const short = invested > savings                       // 투자금만으로 이미 잔고를 넘는다
  const life = path(savings, spend, outs, 1200).zeroAt ?? 1200
  return { savings, target, fixed, living, spend, outs, inGoal, invested, cap, short, life, diff: cap - spend, ok: !short && cap >= spend }
}
export type Run = NonNullable<ReturnType<typeof runway>>
