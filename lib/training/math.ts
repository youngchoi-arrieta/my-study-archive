import katex from 'katex'

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
const tex = (src: string, displayMode: boolean) => katex.renderToString(src, { displayMode, throwOnError: false })

/**
 * 영이 쓴 LaTeX 풀이 미리보기. 글자는 모두 이스케이프하고 수식만 KaTeX 로 바꾼다.
 * $…$, $$…$$, \(…\), \[…\], align·equation 류 환경을 읽는다. (전체 조판은 Overleaf PDF로)
 */
export function previewLatex(src: string): string {
  const body = /\\begin\{document\}([\s\S]*?)(\\end\{document\}|$)/.exec(src)?.[1] ?? src
  const re = /\$\$([\s\S]+?)\$\$|\\\[([\s\S]+?)\\\]|\\begin\{(align|equation|gather)(\*?)\}([\s\S]+?)\\end\{\3\4\}|\\\(([\s\S]+?)\\\)|\$([^$\n]+?)\$/g
  let out = '', at = 0
  for (let m = re.exec(body); m; m = re.exec(body)) {
    out += esc(body.slice(at, m.index))
    if (m[3]) {
      const env = m[3] === 'align' ? 'aligned' : m[3] === 'gather' ? 'gathered' : ''
      out += tex(env ? `\\begin{${env}}${m[5]}\\end{${env}}` : m[5], true)
    } else {
      const display = m[1] ?? m[2]
      out += display !== undefined ? tex(display, true) : tex(m[6] ?? m[7], false)
    }
    at = m.index + m[0].length
  }
  return out + esc(body.slice(at))
}
