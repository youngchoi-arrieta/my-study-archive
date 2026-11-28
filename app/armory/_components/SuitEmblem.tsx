// 병기고 문장 — 직접 그린 강화 슈트 (헬멧 + 가슴 리액터)
//   특정 캐릭터 디자인이 아니라 병기고 비유(⚛ 리액터 · 🦾 슈트)를 위한 오리지널 그림.

export default function SuitEmblem({ size = 64, className = '' }: { size?: number; className?: string }) {
  return (
    <svg viewBox="0 0 120 140" width={size} height={size * 140 / 120} className={className} role="img" aria-label="병기고 슈트 문장">
      <defs>
        <linearGradient id="se-plate" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#64748b" />
          <stop offset="100%" stopColor="#1e293b" />
        </linearGradient>
        <radialGradient id="se-core">
          <stop offset="0%" stopColor="#ecfeff" />
          <stop offset="45%" stopColor="#67e8f9" />
          <stop offset="100%" stopColor="#0891b2" stopOpacity={0} />
        </radialGradient>
        <filter id="se-glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="2.5" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      {/* 어깨 · 몸통 */}
      <path d="M14 132 L22 96 L44 84 L76 84 L98 96 L106 132 Z" fill="url(#se-plate)" stroke="#94a3b8" strokeWidth={1.5} />
      <path d="M44 84 L60 92 L76 84" fill="none" stroke="#94a3b8" strokeWidth={1.2} />
      {/* 가슴 리액터 (육각) */}
      <circle cx={60} cy={110} r={17} fill="url(#se-core)" opacity={0.85} />
      <polygon points="60,99 69.5,104.5 69.5,115.5 60,121 50.5,115.5 50.5,104.5" fill="#04131a" stroke="#67e8f9" strokeWidth={1.8} />
      <circle cx={60} cy={110} r={4.5} fill="#ecfeff" filter="url(#se-glow)" />
      {/* 헬멧 — 각진 투구, 가로 한 줄 바이저 */}
      <path d="M60 8 L86 20 L92 48 L84 70 L70 80 L50 80 L36 70 L28 48 L34 20 Z" fill="url(#se-plate)" stroke="#cbd5e1" strokeWidth={1.6} />
      <path d="M60 8 L60 30" stroke="#94a3b8" strokeWidth={1.2} />
      <path d="M40 22 L60 30 L80 22" fill="none" stroke="#94a3b8" strokeWidth={1.2} />
      <path d="M34 44 L86 44 L82 54 L38 54 Z" fill="#0e7490" stroke="#22d3ee" strokeWidth={1.4} />
      <rect x={40} y={47} width={40} height={3.5} rx={1.75} fill="#a5f3fc" filter="url(#se-glow)" />
      <path d="M46 66 L74 66 M50 72 L70 72" stroke="#94a3b8" strokeWidth={1.4} strokeLinecap="round" />
    </svg>
  )
}
