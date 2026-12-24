import type { Money } from '@/lib/rumbo-store'
import { path, runway, type Point, type Run } from '@/lib/rumbo-runway'

const won = (n: number) => `${Math.round(n).toLocaleString('ko-KR')}만원`
const wonEs = (n: number) => `${(Math.round(n) * 10000).toLocaleString('es-CO')} KRW`
const mes = (n: number) => (n === 1 ? 'mes' : 'meses')

export default function Runway({ money }: { money: Money }) {
  const r = runway(money)
  if (!r) {
    return (
      <p className="text-sm text-gray-400 mt-4">
        잔고, 한 달 지출, 목표 개월 수를 넣으면 그림이 나와
        <span lang="es" className="block text-xs text-blue-300">Completa ahorros, gastos y meta para ver el gráfico</span>
      </p>
    )
  }
  const full = Math.floor(r.life)
  return (
    <div className="mt-5 space-y-6">
      <div>
        <p className="text-sm">한 달에 여기까지 쓸 수 있어</p>
        <p lang="es" className="text-xs text-blue-300">Podemos gastar hasta esto al mes</p>
        <p className="text-3xl font-bold mt-1">{won(r.cap)}</p>
        <p lang="es" className="text-xs text-blue-300">{wonEs(r.cap)}</p>
        <div aria-live="polite" className={`mt-2 text-sm font-medium ${r.ok ? 'text-emerald-300' : 'text-red-300'}`}>
          <p>{r.short ? '투자금이 잔고보다 많아'
            : r.ok ? `${r.target}개월 가능. 한 달에 ${won(r.diff)} 여유`
            : `한 달에 ${won(-r.diff)} 모자람. ${full}개월까지 가능`}</p>
          <p lang="es" className="text-xs">{r.short ? 'Las inversiones superan los ahorros'
            : r.ok ? `Alcanza para ${r.target} ${mes(r.target)}. Sobran ${wonEs(r.diff)} al mes`
            : `Faltan ${wonEs(-r.diff)} al mes. Alcanza para ${full} ${mes(full)}`}</p>
        </div>
      </div>
      <Bar r={r} />
      <Chart r={r} full={full} />
    </div>
  )
}

/** 목표 기간 동안 돈이 가는 곳 */
function Bar({ r }: { r: Run }) {
  const parts = [
    { ko: '투자금', es: 'inversión', v: r.invested, c: '#a78bfa' },
    { ko: '고정지출', es: 'gastos fijos', v: r.fixed * r.target, c: '#60a5fa' },
    { ko: '나머지 생활비', es: 'resto de gastos', v: r.living * r.target, c: '#2dd4bf' },
  ].filter(p => p.v > 0)
  const need = parts.reduce((s, p) => s + p.v, 0)
  const whole = Math.max(need, r.savings)
  const left = r.savings - need
  return (
    <div className="max-w-md">
      <p className="text-sm">{r.target}개월 동안 돈이 가는 곳</p>
      <p lang="es" className="text-xs text-blue-300">A dónde va el dinero en {r.target} {mes(r.target)}</p>
      <div className="relative mt-2">
        <div className="flex h-7 rounded-lg overflow-hidden bg-gray-700" aria-hidden="true">
          {parts.map(p => <div key={p.ko} style={{ width: `${(p.v / whole) * 100}%`, backgroundColor: p.c }} className="border-r-2 border-gray-900" />)}
        </div>
        {left < 0 && <div className="absolute -top-1 -bottom-1 w-0.5 bg-red-400" style={{ left: `${(r.savings / whole) * 100}%` }} aria-hidden="true" />}
      </div>
      <ul className="mt-2 space-y-1 text-xs">
        {parts.map(p => (
          <li key={p.ko} className="flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: p.c }} aria-hidden="true" />
            <span className="flex-1">{p.ko} · <span lang="es">{p.es}</span></span><span>{won(p.v)}</span>
          </li>
        ))}
        <li className={`flex items-center gap-2 ${left < 0 ? 'text-red-300' : ''}`}>
          <span className={`shrink-0 ${left < 0 ? 'w-0.5 h-3 mx-1 bg-red-400' : 'w-2.5 h-2.5 rounded-sm bg-gray-700'}`} aria-hidden="true" />
          <span className="flex-1">{left < 0 ? '모자란 돈 (빨간 선이 잔고)' : '남는 돈'} · <span lang="es">{left < 0 ? 'falta (línea roja: ahorros)' : 'queda'}</span></span>
          <span>{won(Math.abs(left))}</span>
        </li>
      </ul>
    </div>
  )
}

/** 잔고 선. 투자금이 나가는 달에는 계단처럼 떨어진다 */
function Chart({ r, full }: { r: Run; full: number }) {
  // 목표선이 항상 보이도록 목표의 두 배까지만 그린다
  const span = Math.max(r.target, Math.min(Math.ceil(r.life), r.target * 2)) + 1
  const x = (t: number) => 12 + (t / span) * 296
  const y = (v: number) => (r.savings ? 140 - (v / r.savings) * 112 : 140)
  const d = (ps: Point[]) => ps.map(([t, v], i) => `${i ? 'L' : 'M'}${x(t).toFixed(1)} ${y(v).toFixed(1)}`).join('')
  const real = path(r.savings, r.spend, r.outs, span)
  const limit = path(r.savings, r.cap, r.inGoal, r.target)
  return (
    <figure className="max-w-md">
      <figcaption className="text-sm">잔고가 줄어드는 모습 <span lang="es" className="block text-xs text-blue-300">Cómo baja el ahorro</span></figcaption>
      <svg viewBox="0 0 320 162" className="w-full mt-1" role="img" aria-label={`지금 지출로 ${full}개월, 목표는 ${r.target}개월`}>
        <line x1={12} y1={140} x2={308} y2={140} stroke="#4b5563" />
        <line x1={x(r.target)} y1={20} x2={x(r.target)} y2={140} stroke="#9ca3af" strokeDasharray="3 4" />
        <text x={Math.max(50, Math.min(x(r.target), 262))} y={13} textAnchor="middle" fontSize={12} fill="#d1d5db">목표 · meta {r.target}</text>
        {!r.short && <path d={d(limit.points)} stroke="#f59e0b" strokeWidth={2} strokeDasharray="6 5" fill="none" />}
        <path d={d(real.points)} stroke="#60a5fa" strokeWidth={3} strokeLinejoin="round" fill="none" />
        {real.zeroAt !== null && <circle cx={x(real.zeroAt)} cy={140} r={4.5} fill="#60a5fa" />}
        <text x={12} y={157} fontSize={12} fill="#d1d5db">지금 · hoy</text>
        <text x={308} y={157} textAnchor="end" fontSize={12} fill="#d1d5db">{span}개월 · meses</text>
      </svg>
      <p className="text-xs text-gray-300"><span className="text-blue-400" aria-hidden="true">━</span> 지금 지출대로 · con los gastos actuales</p>
      {!r.short && <p className="text-xs text-gray-300"><span className="text-amber-500" aria-hidden="true">┅</span> 한도까지 쓸 때 · gastando hasta el límite</p>}
      {r.inGoal.length > 0 && <p className="text-xs text-gray-300">뚝 떨어지는 곳이 투자금 · cada escalón es una inversión</p>}
    </figure>
  )
}
