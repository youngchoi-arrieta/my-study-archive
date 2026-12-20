// 해설 그림 도우미 — currentColor 로 그려서 어두운 바탕에서도 보인다
export const svg = (w: number, h: number, body: string) =>
  `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${w}px;display:block;margin:12px auto" fill="none" stroke="currentColor" font-size="12">${body}</svg>`
export const t = (x: number, y: number, s: string, anchor = 'middle', color = 'currentColor') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}" stroke="none">${s}</text>`

export const BLUE = '#60a5fa', GREEN = '#34d399', YELLOW = '#fbbf24'

/** 가운데에 글자가 있는 상자 */
export const box = (x: number, y: number, w: number, s: string, color = 'currentColor') =>
  `<rect x="${x}" y="${y}" width="${w}" height="28" stroke="${color}"/>${t(x + w / 2, y + 18, s)}`
/** 화살표 — 가로나 세로 */
export const arrow = (x1: number, y1: number, x2: number, y2: number, color = 'currentColor') => {
  const a = Math.atan2(y2 - y1, x2 - x1)
  const p = (d: number) => `${(x2 - 8 * Math.cos(a + d)).toFixed(1)} ${(y2 - 8 * Math.sin(a + d)).toFixed(1)}`
  return `<path d="M${x1} ${y1}L${x2} ${y2}M${p(0.5)}L${x2} ${y2}L${p(-0.5)}" stroke="${color}" stroke-width="1.5"/>`
}
