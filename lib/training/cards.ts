// ═══════════════════════════════════════════════════════════════
//  수련 문제 카드
//
//  문제 원문은 여기 옮겨 적지 않는다. 비공개 버킷의 기출 PDF에서
//  쪽(page)과 자를 자리(box)만 적어 두면 화면이 그 부분만 보여 준다.
//  해설은 HTML + $수식$ (KaTeX). 그림은 currentColor 로 그린 SVG.
//
//  check: official = 공식 해답과 대조함 / claude = Claude 풀이, 공식 해답 아님
// ═══════════════════════════════════════════════════════════════

export type Slot = 'warm' | 'main' | 'challenge'

export interface Source {
  slug: string                              // exam_files.slug
  file: string                              // exam_files.name
  page: number                              // PDF 쪽 (1부터)
  box: [number, number, number, number]     // 왼쪽·위·오른쪽·아래, CropBox(뷰어에 보이는 쪽) 크기를 1로 본 비율
  folder: string                            // 수련장 폴더 안 위치 (파일을 직접 올릴 때 안내용)
}
export interface Term { ja: string; yomi: string; ko: string }
export interface Choice { label: string; answer: number }   // 5지선다 — label 은 '' | (a) | (b)
export interface Part {
  id: string
  day: number                               // 같은 day 끼리 한 번의 수련에서 푼다
  origin: string | null                     // 원문 물음과 같으면 그 번호, 나눈 문항이면 null
  ask: string
  answer: string
  explain: string
}
export interface Card {
  id: string
  slot: Slot
  exam: string
  when: string
  no: string
  title: string
  source: Source
  terms: Term[]
  check: 'official' | 'claude'
  checkNote: string                         // 무엇으로 확인했는지
  choices?: Choice[]
  answer?: string
  explain?: string
  parts?: Part[]
}

const svg = (w: number, h: number, body: string) =>
  `<svg viewBox="0 0 ${w} ${h}" width="100%" style="max-width:${w}px;display:block;margin:12px auto" fill="none" stroke="currentColor" font-size="12">${body}</svg>`
const t = (x: number, y: number, s: string, anchor = 'middle', color = 'currentColor') =>
  `<text x="${x}" y="${y}" text-anchor="${anchor}" fill="${color}" stroke="none">${s}</text>`

// ── 해설 그림 ──────────────────────────────────────────────────
const FIG_PF = svg(420, 170, `
  <path d="M40 130H145V23Z" stroke="#60a5fa" stroke-width="1.5"/>
  <path d="M240 130H377V67Z" stroke="#34d399" stroke-width="1.5"/>
  ${t(92, 148, 'W₁ = 0.70 S')}${t(150, 80, '무효', 'start')}${t(78, 68, 'S', 'end', '#60a5fa')}
  ${t(308, 148, 'W₂ = 0.91 S')}${t(382, 102, '무효', 'start')}${t(298, 88, 'S', 'end', '#34d399')}
  ${t(210, 14, '빗변 S(전류)가 같으면 손실도 같다')}`)

const FIG_VRISE = svg(440, 150, `
  <path d="M40 70H110M190 70H330"/><rect x="110" y="58" width="80" height="24"/>
  <circle cx="26" cy="70" r="14"/><circle cx="346" cy="70" r="16"/>
  ${t(26, 74, '계통')}${t(150, 74, 'R + jX')}${t(346, 74, 'PV')}
  <path d="M310 40H220M228 35L220 40L228 45" stroke="#fbbf24"/>${t(265, 30, 'P 역조류 → 전압 올림', 'middle', '#fbbf24')}
  <path d="M220 104H310M302 99L310 104L302 109" stroke="#60a5fa"/>${t(265, 126, '지상 Q 흡수 → 전압 내림', 'middle', '#60a5fa')}`)

// 시각 1시간 = 16px, 100 kW = 20px, 바닥 y=150
const FIG_PV = svg(440, 190, `
  <path d="M142 130L190 70V130Z" fill="#fbbf24" fill-opacity=".35" stroke="none"/>
  <path d="M190 70L222 30L270 90H190Z" fill="#fbbf24" fill-opacity=".35" stroke="none"/>
  <path d="M30 150H414"/>
  <path d="M126 150L222 30L318 150" stroke="#fbbf24" stroke-width="1.5"/>
  <path d="M30 130H190V90H302V70H366V130H414" stroke="#60a5fa" stroke-width="1.5" stroke-dasharray="5 3"/>
  ${t(126, 166, '6')}${t(142, 180, '7')}${t(190, 166, '10')}${t(222, 166, '12')}${t(270, 166, '15')}${t(318, 166, '18')}${t(366, 166, '21')}
  ${t(236, 26, '발전 600', 'start', '#fbbf24')}${t(372, 66, '소비 400', 'start', '#60a5fa')}
  ${t(172, 118, '①')}${t(208, 78, '②')}${t(240, 78, '③')}
  <path d="M222 30V90" stroke-opacity=".5" stroke-dasharray="2 3"/>`)

const FIG_LOAD = svg(480, 190, `
  <path d="M40 160H412M40 160V20"/>
  <path d="M40 125H160V58H220V68H235V58H385V125H400V160H40Z" fill="#60a5fa" fill-opacity=".18" stroke="#60a5fa" stroke-width="1.5"/>
  <path d="M40 84H400" stroke="#fbbf24" stroke-dasharray="5 3"/>
  ${t(100, 118, '620 × 8 h')}${t(190, 50, '1800 × 4 h')}${t(228, 102, '1620 × 1 h')}${t(310, 50, '1800 × 10 h')}${t(406, 118, '620 × 1 h', 'start')}
  ${t(44, 78, '평균 1350 kW', 'start', '#fbbf24')}
  ${t(40, 176, '0')}${t(160, 176, '8')}${t(217, 176, '12')}${t(238, 176, '13')}${t(385, 176, '23')}${t(402, 176, '24')}`)

const FIG_DIVERSITY = svg(440, 150, `
  <rect x="30" y="34" width="180" height="26" stroke="#60a5fa"/><rect x="210" y="34" width="120" height="26" stroke="#34d399"/><rect x="330" y="34" width="60" height="26" stroke="#fbbf24"/>
  ${t(120, 52, 'A 1800')}${t(270, 52, 'B 1200')}${t(360, 52, 'C ?')}
  ${t(30, 24, '각자의 최대를 더하면 3600 kW', 'start')}
  <rect x="30" y="90" width="288" height="26"/>${t(174, 108, '실제로 동시에 나온 최대 2880 kW')}
  ${t(30, 138, '3600 ÷ 2880 = 1.25 (부등률)', 'start')}`)

const FIG_LAMBDA = svg(440, 200, `
  <path d="M40 170H200M40 170V20M240 170H420M240 170V20"/>
  <path d="M40 158L180 48" stroke="#60a5fa" stroke-width="1.5"/><path d="M240 134L410 50" stroke="#34d399" stroke-width="1.5"/>
  <path d="M40 80H420" stroke="#fbbf24" stroke-dasharray="5 3"/>${t(222, 74, 'λ', 'middle', '#fbbf24')}
  <path d="M139 80V170M349 80V170" stroke-dasharray="2 3"/>
  ${t(139, 186, 'P₁')}${t(349, 186, 'P₂')}
  ${t(60, 16, '발전기 1: 증분비용 ÷ 1.041', 'start', '#60a5fa')}${t(250, 16, '발전기 2: 증분비용 ÷ 0.947', 'start', '#34d399')}`)

const FIG_BALANCE = svg(440, 120, `
  <rect x="20" y="40" width="80" height="40" stroke="#60a5fa"/><rect x="120" y="40" width="80" height="40" stroke="#34d399"/>
  <rect x="250" y="40" width="80" height="40"/><rect x="350" y="40" width="70" height="40" stroke="#fbbf24"/>
  ${t(60, 64, 'P₁')}${t(160, 64, 'P₂')}${t(290, 64, '부하 700')}${t(385, 64, '손실')}
  ${t(110, 64, '+')}${t(225, 64, '=')}${t(340, 64, '+')}
  ${t(110, 102, '만든 것')}${t(335, 102, '쓰인 것')}`)

const D3 = { exam: '電験3種', when: '2025년 8월 (令和7年度 上期)', slug: 'denken3' }

export const CARDS: Card[] = [
  // ── 몸풀기 ────────────────────────────────────────────────────
  {
    id: 'dk3-202508-denryoku-13', slot: 'warm', exam: D3.exam, when: D3.when, no: '電力 問13',
    title: '역률이 좋아지면 같은 손실로 얼마나 더 보내나',
    source: { slug: D3.slug, file: '20250831_ch_third_q02.pdf', page: 16, box: [.124, .106, .888, .258], folder: '10_시험/JP_電験3種/電力' },
    terms: [
      { ja: '三相3線式', yomi: 'さんそうさんせんしき', ko: '3상 3선식' },
      { ja: '遅れ力率', yomi: 'おくれりきりつ', ko: '지상(늦은) 역률' },
      { ja: '線路損失', yomi: 'せんろそんしつ', ko: '선로손실' },
      { ja: '端子電圧', yomi: 'たんしでんあつ', ko: '단자전압' },
      { ja: '何倍か', yomi: 'なんばいか', ko: '몇 배인가' },
    ],
    check: 'official', checkNote: '공식 해답 (2)와 일치',
    choices: [{ label: '', answer: 2 }],
    answer: '(2) 1.3배',
    explain: `<p>손실은 전류만 본다: $P_{loss}=3I^2R$. 손실이 그대로라는 말은 <b>전류가 그대로</b>라는 말이다.</p>
$$I=\\frac{W}{\\sqrt3\\,V\\cos\\theta}$$
<p>전압 $V$도 그대로니까 $W$는 역률에 비례한다.</p>
${FIG_PF}
$$\\frac{W_2}{W_1}=\\frac{\\cos\\theta_2}{\\cos\\theta_1}=\\frac{0.91}{0.70}=1.3$$`,
  },
  {
    id: 'dk3-202508-denryoku-07', slot: 'warm', exam: D3.exam, when: D3.when, no: '電力 問7',
    title: '분산형 전원을 배전계통에 이을 때',
    source: { slug: D3.slug, file: '20250831_ch_third_q02.pdf', page: 10, box: [.124, .106, .888, .517], folder: '10_시험/JP_電験3種/電力' },
    terms: [
      { ja: '分散型電源', yomi: 'ぶんさんがたでんげん', ko: '분산형 전원' },
      { ja: '系統連系', yomi: 'けいとうれんけい', ko: '계통연계' },
      { ja: '逆潮流', yomi: 'ぎゃくちょうりゅう', ko: '역조류 (수용가 → 계통)' },
      { ja: '受電点', yomi: 'じゅでんてん', ko: '수전점' },
      { ja: '進み力率', yomi: 'すすみりきりつ', ko: '진상(앞선) 역률' },
      { ja: '誤っているもの', yomi: 'あやまっているもの', ko: '틀린 것' },
    ],
    check: 'official', checkNote: '공식 해답 (3)과 일치',
    choices: [{ label: '', answer: 3 }],
    answer: '(3) — 進み가 아니라 遅れ(지상)이어야 한다',
    explain: `<p>배전선에서 전압이 얼마나 오르는지는 대략 이 식이 정한다.</p>
$$\\Delta V\\approx\\frac{RP+XQ}{V}$$
<p>태양광이 유효전력 $P$를 거꾸로 밀면 전압이 올라간다. 이걸 누르려면 수전점에서 <b>지상 무효전력을 흡수</b>해 $XQ$ 항의 부호를 반대로 만들어야 한다. 계통 쪽에서 보면 코일 같은 부하, 즉 遅れ力率(지상 역률)이다.</p>
${FIG_VRISE}
<p>進み力率(진상)이면 콘덴서를 단 것과 같아서 전압이 더 올라간다.</p>`,
  },
  {
    id: 'dk3-202508-hoki-13', slot: 'warm', exam: D3.exam, when: D3.when, no: '法規 問13',
    title: '쇼핑센터 태양광: 남은 전기와 자급 비율',
    source: { slug: D3.slug, file: '20250831_ch_third_q04.pdf', page: 18, box: [.124, .106, .888, .894], folder: '10_시험/JP_電験3種/法規' },
    terms: [
      { ja: '太陽電池発電所', yomi: 'たいようでんちはつでんしょ', ko: '태양광 발전소' },
      { ja: '自家消費', yomi: 'じかしょうひ', ko: '자가소비' },
      { ja: '余剰', yomi: 'よじょう', ko: '잉여 (남는 것)' },
      { ja: '送電', yomi: 'そうでん', ko: '송전' },
      { ja: '自給した比率', yomi: 'じきゅうしたひりつ', ko: '자급한 비율' },
    ],
    check: 'official', checkNote: '공식 해답 (a) 2, (b) 3과 일치 · 그래프를 수치 적분해 다시 확인',
    choices: [{ label: '(a)', answer: 2 }, { label: '(b)', answer: 3 }],
    answer: '(a) (2) 1300 kWh　(b) (3) 46 %',
    explain: `<p>발전은 6시 0 kW → 12시 600 kW, 1시간에 100 kW씩 오르고 내린다. 발전이 소비를 넘는 노란 부분만 계통으로 나간다.</p>
${FIG_PV}
<p><b>(a)</b> 넘는 시각은 7시(100 kW와 만남)부터 15시(300 kW와 만남)까지.</p>
<p>① 7~10시 삼각형: $\\tfrac12\\times3\\times300=450$<br>② 10~12시 사다리꼴: $\\tfrac12(100+300)\\times2=400$<br>③ 12~15시 삼각형: $\\tfrac12\\times3\\times300=450$</p>
$$450+400+450=1300\\ \\mathrm{kWh}$$
<p><b>(b)</b> 전체 발전 $\\tfrac12\\times12\\times600=3600$, 그중 스스로 쓴 것 $3600-1300=2300$.<br>
전체 소비 $100\\times10+300\\times7+400\\times4+100\\times3=5000$.</p>
$$\\frac{2300}{5000}=0.46=46\\ \\%$$`,
  },

  // ── 본수련 ────────────────────────────────────────────────────
  {
    id: 'dk2-2026-kanri-6', slot: 'main', exam: '電験2種 2차', when: '2026년 11월', no: '電力・管理 問6',
    title: '수용가의 부하 곡선에서 수용률·부하율·부등률 읽기',
    source: { slug: 'denken2', file: '20261115_ch_second_q01.pdf', page: 9, box: [.123, .107, .895, .842], folder: '10_시험/JP_電験2種/2차_電力・管理' },
    terms: [
      { ja: '需要家', yomi: 'じゅようか', ko: '수용가' },
      { ja: '設備容量', yomi: 'せつびようりょう', ko: '설비용량' },
      { ja: '負荷曲線', yomi: 'ふかきょくせん', ko: '부하곡선' },
      { ja: '需要率', yomi: 'じゅようりつ', ko: '수용률' },
      { ja: '負荷率', yomi: 'ふかりつ', ko: '부하율' },
      { ja: '不等率', yomi: 'ふとうりつ', ko: '부등률' },
      { ja: '合成最大電力', yomi: 'ごうせいさいだいでんりょく', ko: '합성최대전력' },
      { ja: '求めよ', yomi: 'もとめよ', ko: '구하시오' },
    ],
    check: 'claude', checkNote: '수련장에 2026년 標準解答이 없음 · 원문 그래프를 읽고 다시 계산해 확인',
    answer: '(1) 수용률 0.9, 부하율 0.75　(2) 720 kW　(3) 600 kW　(4) 0.875',
    explain: `<p>세 비율은 분모만 조심하면 된다.</p>
<table><tbody>
<tr><td>수용률 需要率</td><td>$\\dfrac{\\text{최대전력}}{\\text{설비용량}}$</td><td>설비를 얼마나 동시에 쓰나</td></tr>
<tr><td>부하율 負荷率</td><td>$\\dfrac{\\text{평균전력}}{\\text{최대전력}}$</td><td>하루가 얼마나 평평한가</td></tr>
<tr><td>부등률 不等率</td><td>$\\dfrac{\\text{각 최대전력의 합}}{\\text{합성최대전력}}$</td><td>최대가 나오는 시각이 얼마나 흩어졌나</td></tr>
</tbody></table>
<p><b>(1)</b> 역률이 1이라 2000 kVA는 2000 kW로 본다. 그래프 넓이가 하루 전력량이다.</p>
${FIG_LOAD}
$$620\\times9+1800\\times14+1620\\times1=32400\\ \\mathrm{kWh}$$
$$\\text{평균}=\\frac{32400}{24}=1350\\ \\mathrm{kW},\\quad \\text{수용률}=\\frac{1800}{2000}=0.9,\\quad \\text{부하율}=\\frac{1350}{1800}=0.75$$
<p><b>(2)</b> 최대 $1500\\times0.8=1200$ kW, 평균 $1200\\times0.6=720$ kW.</p>
<p><b>(3)</b> 부등률 식을 거꾸로 쓴다.</p>
${FIG_DIVERSITY}
$$P_C=2880\\times1.25-(1800+1200)=600\\ \\mathrm{kW}$$
<p><b>(4)</b> 평균은 시각이 어긋나도 그냥 더해진다. C의 평균은 $600\\times0.75=450$ kW.</p>
$$\\frac{1350+720+450}{2880}=\\frac{2520}{2880}=0.875$$
<p>각자의 부하율(0.75, 0.6, 0.75)보다 전체가 높다. 최대가 서로 다른 시각에 나와서 전체 곡선이 평평해졌기 때문이다.</p>`,
  },

  // ── 도전 ──────────────────────────────────────────────────────
  {
    id: 'gosi-2019-system-3', slot: 'challenge', exam: '5급기술고시 전기직', when: '2019년 2차', no: '전력계통공학 제3문',
    title: '송전손실을 고려한 경제급전',
    source: { slug: 'gosi', file: '2019_5급_전력계통공학.pdf', page: 2, box: [.045, .085, .49, .745], folder: '10_시험/KR_5급기술고시/전기직/전력계통공학' },
    terms: [],
    check: 'claude', checkNote: '공식 해답이 공개되지 않은 시험 · 수급식을 만족하는 출력 조합을 0.01 MW 간격으로 모두 훑어 비용이 가장 작은 점과 일치함을 확인',
    parts: [
      {
        id: '1', day: 1, origin: null,
        ask: `<p>출력을 1 MW 더 올릴 때 비용이 얼마나 더 드는지를 <b>증분비용</b>이라 한다. 두 발전기의 증분비용 $\\dfrac{df_1}{dP_1}$, $\\dfrac{df_2}{dP_2}$를 구하라.</p>`,
        answer: `$\\dfrac{df_1}{dP_1}=1+0.04P_1,\\quad \\dfrac{df_2}{dP_2}=3+0.02P_2$`,
        explain: `<p>비용함수를 그대로 미분한다. 상수 300, 400은 사라진다. 이미 켜 둔 발전기의 고정비라서, 출력을 어떻게 나눌지에는 영향을 안 준다.</p>
<p>G₁은 1에서 시작해 빨리 비싸지고, G₂는 3에서 시작해 천천히 비싸진다.</p>`,
      },
      {
        id: '2', day: 1, origin: null,
        ask: `<p>각 발전기가 출력을 1 MW 올리면 송전손실은 얼마나 변하는가? $\\dfrac{\\partial P_{Loss}}{\\partial P_1}$, $\\dfrac{\\partial P_{Loss}}{\\partial P_2}$를 구하고, 1 MW 중 실제로 부하에 닿는 양을 각각 말하라.</p>`,
        answer: `$-0.041,\\ +0.053$ → 부하에 닿는 양은 G₁ 1.041 MW, G₂ 0.947 MW`,
        explain: `<p>1 MW를 만들고 손실 변화분을 빼면 부하에 닿는 양이다.</p>
$$1-\\frac{\\partial P_{Loss}}{\\partial P_1}=1.041,\\qquad 1-\\frac{\\partial P_{Loss}}{\\partial P_2}=0.947$$
<p>G₁이 1보다 큰 건 이상한 게 아니다. G₁이 출력을 올리면 선로 흐름이 줄어 손실도 같이 준다는 뜻이다.</p>
<p>실제 손실은 출력의 제곱에 가깝게 변한다. 이 문제는 손으로 풀 수 있게 1차식으로 줄여 준 것이다.</p>`,
      },
      {
        id: '3', day: 1, origin: null,
        ask: `<p>그림의 부하를 모두 더하고, 손실까지 넣은 <b>수급 균형식</b>을 $P_1$, $P_2$로 정리하라.</p>`,
        answer: `$1.041P_1+0.947P_2=700$`,
        explain: `${FIG_BALANCE}
$$P_1+P_2=(150+100+450)+0.053P_2-0.041P_1$$
<p>손실 항을 왼쪽으로 옮기면 (2)에서 구한 계수가 그대로 나온다. 식의 뜻은 「부하에 닿는 양의 합 = 700 MW」.</p>`,
      },
      {
        id: '4', day: 2, origin: null,
        ask: `<p>수급 균형식을 지키면서 $f_1+f_2$를 가장 작게 하는 조건을 세워라. 라그랑주 승수를 $\\lambda$로 두고, $P_1$, $P_2$를 $\\lambda$의 식으로 나타내라.</p>`,
        answer: `$\\dfrac{1+0.04P_1}{1.041}=\\dfrac{3+0.02P_2}{0.947}=\\lambda$`,
        explain: `$$\\mathcal L=f_1+f_2+\\lambda\\,(700-1.041P_1-0.947P_2)$$
<p>$P_1$, $P_2$로 각각 미분해 0으로 두면 위 조건이 된다. 뜻은 「부하에 1 MW를 <b>더 닿게 하는</b> 비용이 두 발전기에서 같다」. 다르면 싼 쪽으로 조금 옮겨서 비용을 더 줄일 수 있다.</p>
${FIG_LAMBDA}
$$P_1=\\frac{1.041\\lambda-1}{0.04},\\qquad P_2=\\frac{0.947\\lambda-3}{0.02}$$`,
      },
      {
        id: '5', day: 2, origin: '원문 1)',
        ask: `<p>(3)과 (4)를 합쳐 발전기 증분운전비용 $\\lambda$를 구하라.</p>`,
        answer: `$\\lambda\\approx12.07$`,
        explain: `$$1.041\\cdot\\frac{1.041\\lambda-1}{0.04}+0.947\\cdot\\frac{0.947\\lambda-3}{0.02}=700$$
$$(27.092+44.840)\\,\\lambda=700+26.025+142.05$$
$$\\lambda=\\frac{868.075}{71.932}\\approx12.07$$
<p>원문에 비용의 단위가 없어서 여기서도 붙이지 않았다.</p>`,
      },
      {
        id: '6', day: 3, origin: '원문 2)',
        ask: `<p>각 발전기의 출력 $P_1$, $P_2$를 구하고, 손실까지 넣어 수급이 맞는지 확인하라.</p>`,
        answer: `$P_1\\approx289.1\\ \\mathrm{MW},\\quad P_2\\approx421.4\\ \\mathrm{MW}$`,
        explain: `$$P_1=\\frac{1.041\\times12.068-1}{0.04}\\approx289.1,\\qquad P_2=\\frac{0.947\\times12.068-3}{0.02}\\approx421.4$$
<p>손실은 $0.053\\times421.4-0.041\\times289.1\\approx10.5$ MW. 발전 합계 $710.5$ = 부하 $700$ + 손실 $10.5$로 맞는다.</p>
<p>중간에 $\\lambda$를 12.07로 반올림해 넣으면 $P_2$가 421.5쯤으로 조금 달라진다.</p>`,
      },
      {
        id: '7', day: 3, origin: null,
        ask: `<p>손실을 아예 무시하고 다시 풀어라. 출력 배분이 어느 쪽으로 움직이는가? 이유를 한 줄로 말하라.</p>`,
        answer: `무시하면 $P_1\\approx266.7,\\ P_2\\approx433.3$ MW, $\\lambda\\approx11.67$. 손실을 넣으면 G₁ 쪽으로 22 MW쯤 옮겨 간다.`,
        explain: `$$1+0.04P_1=3+0.02P_2,\\quad P_1+P_2=700\\ \\Rightarrow\\ P_1=\\frac{16}{0.06}\\approx266.7$$
<p>G₁은 출력을 올릴수록 손실을 줄여 주고 G₂는 늘린다. 그래서 손실을 넣으면 G₁이 더 맡는다.</p>
<p>무시한 답대로 운전하면 손실 약 12 MW만큼 발전이 모자란다.</p>`,
      },
    ],
  },
]

export const cardById = (id: string) => CARDS.find(c => c.id === id) ?? null
