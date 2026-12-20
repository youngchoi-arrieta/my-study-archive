import type { Card } from './cards'
import { BLUE, GREEN, YELLOW, arrow, box, svg, t } from './figure'

// ═══════════════════════════════════════════════════════════════
//  커리큘럼 지도(map.ts)의 빈 묶음을 채우는 카드 13개
//
//  String.raw 로 써서 LaTeX 백슬래시를 한 번만 적는다.
//  값은 모두 다시 계산했고, 무엇으로 확인했는지는 checkNote 에 있다.
// ═══════════════════════════════════════════════════════════════

const r = String.raw
const DENRYOKU = '10_시험/JP_電験3種/電力'
const KANRI2 = '10_시험/JP_電験2種/2차_電力・管理'
const GOSI = '10_시험/KR_5급기술고시/전기직'
const NO_KEY = '공식 해답이 공개되지 않은 시험'

// ── 해설 그림 ──────────────────────────────────────────────────
const FIG_ZSUM = svg(440, 110, `
  <circle cx="30" cy="50" r="14"/><path d="M44 50H80M180 50H210M320 50H400"/>
  ${box(80, 36, 100, '전원 1.1 %', BLUE)}${box(210, 36, 110, '변압기 10.6 %', GREEN)}
  <path d="M346 44L358 56M358 44L346 56"/>${t(352, 34, '차단기')}
  ${arrow(400, 50, 400, 84, YELLOW)}${t(392, 78, '단락', 'end', YELLOW)}
  ${t(200, 98, '합 11.7 % (둘 다 20 MVA 기준이라 그냥 더한다)')}`)

// 가로 출력, 세로 주파수 — 속도조정률 직선
const FIG_DROOP3 = svg(440, 190, `
  <path d="M40 160H200M40 160V20M250 160H420M250 160V20"/>
  <path d="M50 40L195 92" stroke="${BLUE}" stroke-width="1.5"/><path d="M260 40L410 128" stroke="${GREEN}" stroke-width="1.5"/>
  <path d="M40 58H420M40 79H420" stroke="${YELLOW}" stroke-dasharray="5 3"/>
  ${t(36, 62, '60', 'end')}${t(36, 83, '59.7', 'end', YELLOW)}
  <path d="M100 58V160M159 79V160M291 58V160M327 79V160" stroke-dasharray="2 3"/>
  ${t(100, 176, '800')}${t(159, 176, '900')}${t(291, 176, '180')}${t(327, 176, '230')}
  ${t(120, 16, '화력 1000 MW, 5 %', 'middle', BLUE)}${t(335, 16, '수력 300 MW, 3 %', 'middle', GREEN)}`)

const FIG_GROUND_C = svg(440, 150, `
  <circle cx="60" cy="80" r="18"/>${t(60, 84, 'V/√3')}
  <path d="M60 62V30H360V66M240 30V66M60 98V126H360V76M240 126V76"/>
  <path d="M226 66H254M226 76H254M346 66H374M346 76H374"/>
  ${t(262, 75, '3C₁ 선로 쪽', 'start')}${t(382, 75, '3C₂', 'start')}
  ${arrow(120, 30, 160, 30, YELLOW)}${t(140, 20, 'Ig', 'middle', YELLOW)}${arrow(280, 30, 320, 30, BLUE)}${t(300, 20, '영상변류기가 보는 몫', 'middle', BLUE)}
  ${t(150, 144, '지락점에서 들여다본 한 상짜리 등가회로')}`)

const FIG_CB3 = svg(440, 150, `
  ${box(30, 30, 110, '상위+송전선 6 %', BLUE)}${box(30, 90, 70, '발전기 12 %', GREEN)}${box(110, 90, 90, '변압기 x %', GREEN)}
  <path d="M100 104H110M140 44H260V104H200M260 74H300"/>
  ${arrow(150, 44, 200, 44, BLUE)}${arrow(210, 104, 250, 104, GREEN)}${arrow(300, 74, 350, 74, YELLOW)}
  ${t(200, 34, '14.58 kA', 'middle', BLUE)}${t(230, 124, '5.42 kA', 'middle', GREEN)}${t(358, 78, '20 kA', 'start', YELLOW)}
  ${t(300, 98, 'CB3 바로 뒤 단락', 'start')}`)

// 막대 길이: 1 V = 2.4 px, 가운데 x=220 이 0
const FIG_RPXQ = svg(440, 170, `
  <path d="M220 14V146" stroke-dasharray="3 3"/>${t(220, 162, '전압강하 0')}
  <rect x="220" y="22" width="87" height="18" fill="${BLUE}" fill-opacity=".35" stroke="${BLUE}"/><rect x="93" y="44" width="127" height="18" fill="${GREEN}" fill-opacity=".35" stroke="${GREEN}"/>
  ${t(313, 36, 'RP/V = +36.4 V', 'start')}${t(88, 58, 'XQ/V = −52.8', 'end')}${t(8, 22, '(1)', 'start')}
  <rect x="162" y="92" width="58" height="18" fill="${BLUE}" fill-opacity=".35" stroke="${BLUE}"/><rect x="220" y="114" width="58" height="18" fill="${GREEN}" fill-opacity=".35" stroke="${GREEN}"/>
  ${t(156, 106, 'RP/V = −24.2', 'end')}${t(284, 128, 'XQ/V = +24.2', 'start')}${t(8, 92, '(2)', 'start')}`)

const FIG_DROOP1 = svg(440, 190, `
  <path d="M40 160H200M40 160V20M250 160H420M250 160V20"/>
  <path d="M50 35L195 93" stroke="${BLUE}" stroke-width="1.5"/><path d="M260 40L410 115" stroke="${GREEN}" stroke-width="1.5"/>
  <path d="M40 65H420M40 85H420" stroke="${YELLOW}" stroke-dasharray="5 3"/>
  ${t(36, 69, '50', 'end')}${t(36, 89, '49.75', 'end', YELLOW)}
  <path d="M125 65V160M175 85V160M310 65V160M350 85V160" stroke-dasharray="2 3"/>
  ${t(122, 176, '160')}${t(178, 176, '185')}${t(308, 176, '100')}${t(352, 176, '120')}
  ${t(120, 16, 'A: 4 % → 100 MW/Hz', 'middle', BLUE)}${t(335, 16, 'B: 5 % → 80 MW/Hz', 'middle', GREEN)}`)

const FIG_SEQ_R = svg(440, 130, `
  <circle cx="34" cy="60" r="16"/>${t(34, 64, 'Ea')}
  <path d="M34 44V24H70M170 24H195M295 24H320M410 24H424V100H34V76"/>
  ${box(70, 10, 100, 'Z₁ ≈ j0.22', BLUE)}${box(195, 10, 100, 'Z₂ ≈ j0.22', BLUE)}${box(320, 10, 90, 'Z₀ ≈ 45', YELLOW)}
  ${arrow(230, 100, 180, 100)}${t(205, 92, 'I₀')}
  ${t(225, 122, '셋이 직렬. 45가 나머지를 압도한다')}`)

// 한 주기 = 160 px, 켜짐 80 · 꺼져 흐름 40 · 끊김 40
const FIG_DCM = svg(440, 270, `
  <path d="M60 20V80H420M60 100V170M60 130H420M60 190V250H420"/>
  <path d="M60 30H140V80H180V55H220V30H300V80H340V55H380V30H400" stroke="${BLUE}" stroke-width="2"/>
  <path d="M60 110H140V160H180V130H220V110H300V160H340V130H380V110H400" stroke="${GREEN}" stroke-width="2"/>
  <path d="M60 250L140 205L180 250H220L300 205L340 250H380L400 239" stroke="${YELLOW}" stroke-width="2"/>
  <path d="M140 20V250M180 20V250M220 20V250M300 20V250M340 20V250M380 20V250" stroke-opacity=".35" stroke-dasharray="3 3"/>
  ${t(54, 34, 'Eo', 'end', BLUE)}${t(54, 59, 'Eo−E', 'end', BLUE)}${t(20, 84, 'eD', 'middle', BLUE)}
  ${t(54, 114, 'E', 'end', GREEN)}${t(54, 134, '0', 'end')}${t(54, 164, 'E−Eo', 'end', GREEN)}
  ${t(54, 215, 'iL', 'end', YELLOW)}${t(140, 266, 'dT')}${t(220, 266, 'T')}${t(380, 266, '2T')}${t(200, 180, '끊김')}${t(360, 180, '끊김')}`)

// 1.1 px = 1 kW(kvar), 원점 (40,150)
const FIG_PQ = svg(440, 180, `
  <path d="M40 150H300" /><path d="M40 150V20"/>${t(306, 154, 'P', 'start')}${t(40, 14, 'Q (지상)')}
  ${arrow(40, 150, 150, 62, BLUE)}${arrow(150, 62, 205, 28, GREEN)}${arrow(150, 62, 205, 150, YELLOW)}
  <path d="M40 150L205 28" stroke-dasharray="4 3"/>
  ${t(84, 94, '유도기', 'end', BLUE)}${t(212, 32, '동기기 지상 0.85 → 전체 186.7 kVA', 'start', GREEN)}
  ${t(212, 110, '동기기가 80.2 kvar를 대 주면', 'start', YELLOW)}${t(212, 128, '전체는 150 kVA, 역률 1', 'start', YELLOW)}${t(205, 166, '150 kW')}`)

const FIG_PARALLEL = svg(440, 130, `
  ${box(30, 51, 100, '1차 계통 4 %', BLUE)}<path d="M130 65H170M170 35V95M170 35H190M170 95H190M290 35H310V95H290M310 65H350"/>
  ${box(190, 21, 100, '변압기 9.23 %', GREEN)}${box(190, 81, 100, '변압기 9.23 %', GREEN)}
  ${arrow(350, 65, 390, 65, YELLOW)}${t(396, 69, '단락', 'start', YELLOW)}
  ${t(240, 70, '둘이 합쳐 4.62 %')}`)

// 1.3 px = 1 kV(상전압), 원점 (30,80)
const FIG_PHASOR = svg(440, 150, `
  ${arrow(30, 80, 289, 80, BLUE)}${arrow(30, 80, 308, 41, YELLOW)}${arrow(289, 80, 308, 41, GREEN)}${arrow(30, 80, 138, 132)}
  ${t(180, 96, '수전단 199.2 kV', 'middle', BLUE)}${t(170, 46, '송전단 215.7 kV', 'middle', YELLOW)}${t(314, 64, 'jX·I = 33.1 kV', 'start', GREEN)}
  ${t(146, 138, 'I = 743.8 A, 25.8° 늦음', 'start')}${t(150, 14, '상전압, 345 kV 쪽으로 옮겨서')}`)

const FIG_SLG = svg(440, 130, `
  <circle cx="30" cy="60" r="16"/>${t(30, 64, '1.0')}
  <path d="M30 44V24H54M134 24H150M230 24H246M326 24H342M422 24H430V100H30V76"/>
  ${box(54, 10, 80, 'Z₁ j0.14', BLUE)}${box(150, 10, 80, 'Z₂ j0.15', GREEN)}${box(246, 10, 80, 'Z₀ j0.25')}${box(342, 10, 80, '3ZF j0.15', YELLOW)}
  ${t(230, 120, '직렬이라 I₁ = I₂ = I₀')}`)

const FIG_DLG = svg(440, 160, `
  <circle cx="34" cy="80" r="16"/>${t(34, 84, '1.0')}
  <path d="M34 64V34H60M160 34H400M240 34V66M240 94V130M350 34V66M350 94V130M34 96V130H400"/>
  ${box(60, 20, 100, 'Z₁ j0.14', BLUE)}${box(195, 66, 90, 'Z₂ j0.15', GREEN)}${box(300, 66, 110, 'Z₀+3ZF j0.40', YELLOW)}
  ${arrow(172, 34, 200, 34)}${t(186, 24, 'I₁')}${arrow(240, 98, 240, 122)}${t(250, 116, '−I₂', 'start')}${arrow(350, 98, 350, 122)}${t(360, 116, '−I₀', 'start')}
  ${t(220, 150, 'I₁이 들어가 둘로 갈라진다')}`)

// 한 주기 = 160 px, iL: 8 px = 1 A
const FIG_BOOST = svg(440, 230, `
  <path d="M60 20V100M60 60H420M60 120V210H420"/>
  <path d="M60 30H140V90H220V30H300V90H380V30H400" stroke="${GREEN}" stroke-width="2"/>
  <path d="M60 180L140 140L220 180L300 140L380 180L400 170" stroke="${YELLOW}" stroke-width="2"/>
  <path d="M60 160H400" stroke="${BLUE}" stroke-dasharray="5 3"/>
  ${t(54, 34, '+100', 'end')}${t(54, 94, '−100', 'end')}${t(24, 64, 'vL [V]')}
  ${t(54, 144, '12.5', 'end')}${t(54, 164, '10', 'end', BLUE)}${t(54, 184, '7.5', 'end')}${t(24, 206, 'iL [A]')}
  ${t(140, 226, '10 μs')}${t(220, 226, '20 μs')}${t(404, 164, '평균', 'start', BLUE)}`)

export const MAP_CARDS: Card[] = [
  // ══ 몸풀기 ══════════════════════════════════════════════════════
  {
    id: 'dk3-202603-denryoku-12', slot: 'warm', exam: '電験3種', when: '2026년 3월 (令和7年度 下期)', no: '電力 問12',
    title: '변압기 2차 쪽 차단기는 몇 kA를 끊어야 하나',
    source: { slug: 'denken3', file: '20260322_ch_third_q02.pdf', page: 15, box: [.13, .108, .874, .345], folder: DENRYOKU },
    terms: [
      { ja: '定格容量', yomi: 'ていかくようりょう', ko: '정격용량' },
      { ja: '百分率インピーダンス', yomi: 'ひゃくぶんりつインピーダンス', ko: '퍼센트 임피던스 (%Z)' },
      { ja: '基準容量', yomi: 'きじゅんようりょう', ko: '기준용량' },
      { ja: '抵抗分', yomi: 'ていこうぶん', ko: '저항분' },
      { ja: '遮断器', yomi: 'しゃだんき', ko: '차단기' },
      { ja: '定格遮断電流', yomi: 'ていかくしゃだんでんりゅう', ko: '정격차단전류' },
    ],
    check: 'official', checkNote: '공식 해답 (3)과 일치',
    choices: [{ label: '', answer: 3 }],
    answer: '(3) 20.0 kA — 계산값 14.95 kA를 끊을 수 있는 가장 작은 값',
    explain: r`<p>%Z는 「정격전류를 흘릴 때 전압을 몇 % 먹는가」다. 단락이면 전압 100 %를 전부 이 임피던스가 먹으니, 전류는 정격의 $100/\%Z$배가 된다.</p>
${FIG_ZSUM}
$$I_n=\frac{20\times10^6}{\sqrt3\times6600}=1749.5\ \mathrm{A}$$
$$I_s=1749.5\times\frac{100}{10.6+1.1}=14\,953\ \mathrm{A}\approx15\ \mathrm{kA}$$
<p>차단기는 이 전류를 끊어야 하므로 정격이 15 kA보다 커야 한다. 6.0 kA는 모자라고, 260 kA는 터무니없이 크다. 남는 것은 20.0 kA.</p>`,
  },
  {
    id: 'dk3-201509-denryoku-15', slot: 'warm', exam: '電験3種', when: '2015년 9월 (平成27年度)', no: '電力 問15',
    title: '화력과 수력이 부하 변화를 나눠 맡는 법',
    source: {
      slug: 'denken3', file: '20150906_ch_third_q02.pdf', page: 18, box: [.124, .104, .866, .623],
      more: [{ page: 19, box: [.148, .104, .866, .377] }], folder: DENRYOKU,
    },
    terms: [
      { ja: '速度調定率', yomi: 'そくどちょうていりつ', ko: '속도조정률' },
      { ja: 'タービン発電機', yomi: 'タービンはつでんき', ko: '터빈 발전기 (여기서는 화력)' },
      { ja: '水車発電機', yomi: 'すいしゃはつでんき', ko: '수차 발전기' },
      { ja: 'ガバナフリー運転', yomi: 'ガバナフリーうんてん', ko: '조속기 자유 운전' },
      { ja: '負荷が急変', yomi: 'ふかがきゅうへん', ko: '부하가 갑자기 변함' },
      { ja: '定格周波数', yomi: 'ていかくしゅうはすう', ko: '정격 주파수' },
    ],
    check: 'official', checkNote: '공식 해답 (a) 2, (b) 5와 일치',
    choices: [{ label: '(a)', answer: 2 }, { label: '(b)', answer: 5 }],
    answer: '(a) (2) 59.7 Hz　(b) (5) 230 MW',
    explain: r`<p>속도조정률 5 %는 「출력을 정격만큼 다 올리면 속도가 5 % 떨어진다」는 뜻이다. 두 발전기는 같은 계통에 물려 있어 <b>주파수가 같다</b>. 그래서 주파수를 먼저 구하면 나머지가 풀린다.</p>
${FIG_DROOP3}
<p><b>(a)</b> 화력은 800 → 900 MW, 정격의 10 %를 올렸다.</p>
$$\frac{\Delta f}{60}=0.05\times\frac{100}{1000}=0.005\ \Rightarrow\ f=60\times(1-0.005)=59.7\ \mathrm{Hz}$$
<p><b>(b)</b> 수력도 똑같이 0.5 % 떨어진 속도에서 돈다.</p>
$$\Delta P=300\times\frac{0.005}{0.03}=50\ \mathrm{MW}\ \Rightarrow\ 180+50=230\ \mathrm{MW}$$
<p>수력은 정격이 화력의 3할뿐인데, 화력이 더 낸 100 MW의 절반인 50 MW를 더 냈다. 조정률이 작을수록 같은 주파수 변화에 더 세게 반응한다.</p>`,
  },
  {
    id: 'dk3-202403-hoki-11', slot: 'warm', exam: '電験3種', when: '2024년 3월 (令和5年度 下期)', no: '法規 問11',
    title: '비접지 배전선의 지락전류와 엉뚱한 동작',
    source: {
      slug: 'denken3', file: '20240324_ch_third_q04.pdf', page: 16, box: [.13, .184, .874, .893],
      more: [{ page: 17, box: [.152, .105, .874, .372] }], folder: '10_시험/JP_電験3種/法規',
    },
    terms: [
      { ja: '中性点非接地方式', yomi: 'ちゅうせいてんひせっちほうしき', ko: '중성점 비접지 방식' },
      { ja: '対地静電容量', yomi: 'たいちせいでんようりょう', ko: '대지 정전용량' },
      { ja: '一線完全地絡事故', yomi: 'いっせんかんぜんちらくじこ', ko: '1선 완전 지락사고' },
      { ja: '零相変流器', yomi: 'れいそうへんりゅうき', ko: '영상변류기 (ZCT)' },
      { ja: '地絡継電器', yomi: 'ちらくけいでんき', ko: '지락계전기' },
      { ja: '需要設備', yomi: 'じゅようせつび', ko: '수용 설비' },
      { ja: '不必要に動作', yomi: 'ふひつようにどうさ', ko: '필요 없이 동작 (오동작)' },
    ],
    check: 'official', checkNote: '공식 해답 (a) 4, (b) 2와 일치',
    choices: [{ label: '(a)', answer: 4 }, { label: '(b)', answer: 2 }],
    answer: '(a) (4) 2√3πfV(C₁+C₂)　(b) (2) 86 mA',
    explain: r`<p>중성점을 접지하지 않았으니 전류가 돌아올 길은 전선과 땅 사이의 정전용량뿐이다. 지락점에서 계통을 들여다보면 상전압 $V/\sqrt3$ 뒤에 세 상의 정전용량이 모두 나란히 붙어 있다.</p>
${FIG_GROUND_C}
<p><b>(a)</b></p>
$$I_g=2\pi f\cdot3(C_1+C_2)\cdot\frac{V}{\sqrt3}=2\sqrt3\,\pi fV(C_1+C_2)$$
<p><b>(b)</b> 그중 $C_2$를 지나는 몫이 수용가의 영상변류기에 잡힌다.</p>
$$2\sqrt3\,\pi\times60\times6600\times0.02\times10^{-6}=0.0862\ \mathrm{A}\approx86\ \mathrm{mA}$$
<p>전체 $I_g$는 약 10.0 A다. 사고는 바깥에서 났는데 우리 쪽 계전기에도 전류가 흐른다. 구내 케이블이 길어 $C_2$가 커질수록 이 전류도 커져서 엉뚱하게 동작하기 쉽다.</p>`,
  },

  // ══ 본수련 ══════════════════════════════════════════════════════
  {
    id: 'dk2-2016-kanri-6', slot: 'main', exam: '電験2種 2차', when: '2016년 11월', no: '電力・管理 問6',
    title: '발전기를 더 붙이면 차단기가 버티나',
    source: {
      slug: 'denken2', file: '20161120_ch_second_q01.pdf', page: 9, box: [.131, .099, .873, .402],
      more: [{ page: 10, box: [.142, .195, .876, .76] }], folder: KANRI2,
    },
    terms: [
      { ja: '背後インピーダンス', yomi: 'はいごインピーダンス', ko: '배후 임피던스 (그 점에서 전원 쪽으로 본 값)' },
      { ja: '三相短絡電流', yomi: 'さんそうたんらくでんりゅう', ko: '3상 단락전류' },
      { ja: '母線', yomi: 'ぼせん', ko: '모선' },
      { ja: '配電線', yomi: 'はいでんせん', ko: '배전선' },
      { ja: '自己容量基準', yomi: 'じこようりょうきじゅん', ko: '자기용량 기준' },
      { ja: '初期過渡リアクタンス', yomi: 'しょきかとリアクタンス', ko: '초기 과도 리액턴스' },
      { ja: '下限値', yomi: 'かげんち', ko: '하한값' },
    ],
    check: 'claude', checkNote: '수련장에 이 해의 標準解答이 없음 · (4)는 구한 4.14 %를 다시 넣어 고장전류가 20.0 kA로 돌아오는 것을 확인',
    answer: '(1) 2.61 Ω　(2) 14.6 kA　(3) 6.73 kA　(4) 4.14 %',
    explain: r`<p>기준용량을 100 MVA 하나로 맞추면 모두 더하기와 나란히 놓기로 끝난다.</p>
<table><tbody>
<tr><td>상위 계통 $Z_0$</td><td>$j2.5\ \%$</td><td>이미 100 MVA 기준</td></tr>
<tr><td>송전선 $Z_1$</td><td>$j3.5\ \%$</td><td>이미 100 MVA 기준</td></tr>
<tr><td>변압기 $Z_2$</td><td>$j8.8\times\frac{100}{20}=j44\ \%$</td><td>20 MVA 기준에서 옮김</td></tr>
<tr><td>배전선 $Z_3$</td><td>$(5+j7)\times\frac{100}{10}=50+j70\ \%$</td><td>10 MVA 기준에서 옮김</td></tr>
</tbody></table>
<p><b>(1)</b> CB3에서 전원 쪽은 $2.5+3.5=6\ \%$. 옴으로 바꾸면</p>
$$0.06\times\frac{66^2}{100}=2.61\ \Omega$$
<p><b>(2)</b> 66 kV의 기준전류는 $\dfrac{100\times10^3}{\sqrt3\times66}=874.8$ A.</p>
$$I=\frac{874.8}{0.06}=14\,580\ \mathrm{A}\approx14.6\ \mathrm{kA}$$
<p><b>(3)</b> CB6까지 합치면 $50+j(6+44+70)=50+j120$, 크기 130 %. 6.6 kV의 기준전류는 8748 A.</p>
$$I=\frac{8748}{1.30}=6729\ \mathrm{A}\approx6.73\ \mathrm{kA}$$
<p><b>(4)</b> CB3 바로 뒤가 단락되면 상위 계통과 새 발전기가 함께 밀어 넣는다. CB2와 CB7은 둘 중 한쪽 전류만 지나므로 CB3이 가장 빡빡하다.</p>
${FIG_CB3}
<p>20 kA가 되는 합성 임피던스는 $\dfrac{874.8}{20\,000}=4.374\ \%$. 6 %와 나란히 놓아 4.374 %가 되는 발전기 가지를 찾으면</p>
$$\frac1{4.374}-\frac16=\frac1{12+x}\ \Rightarrow\ 12+x=16.14\ \Rightarrow\ x\approx4.14\ \%$$
<p>변압기 임피던스가 이보다 작으면 고장전류가 20 kA를 넘는다. 변압기의 %Z가 커서 좋은 점이 바로 이것이다.</p>`,
  },
  {
    id: 'dk2-2023-kanri-4', slot: 'main', exam: '電験2種 2차', when: '2023년 11월', no: '電力・管理 問4',
    title: '콘덴서와 분산전원이 배전선 전압을 미는 방향',
    source: { slug: 'denken2', file: '20231112_ch_second_q01.pdf', page: 7, box: [.131, .108, .876, .869], folder: KANRI2 },
    terms: [
      { ja: '高圧配電線', yomi: 'こうあつはいでんせん', ko: '고압 배전선' },
      { ja: '需要家端', yomi: 'じゅようかたん', ko: '수용가 쪽 끝 (수전단)' },
      { ja: '送電端', yomi: 'そうでんたん', ko: '송전단' },
      { ja: '線間電圧', yomi: 'せんかんでんあつ', ko: '선간전압' },
      { ja: '力率改善用コンデンサ', yomi: 'りきりつかいぜんようコンデンサ', ko: '역률 개선용 콘덴서' },
      { ja: '近似式', yomi: 'きんじしき', ko: '근사식' },
      { ja: 'こう長', yomi: 'こうちょう', ko: '선로 길이 (긍장)' },
    ],
    check: 'official', checkNote: '標準解答 (1) 6580 V, (2) 212 kvar와 일치 · 근사식 없이 풀어도 (1) 6585 V, (2) 6600.5 V로 거의 같음',
    answer: '(1) 6580 V　(2) 212 kvar',
    explain: r`<p>선로는 4 km라서 $R=0.8\ \Omega$, $X=2.4\ \Omega$. 두 물음 모두 이 식 하나다. $P$는 부하가 받는 쪽, $Q$는 지상이 양수다.</p>
$$V_s-V_r\approx\frac{RP+XQ}{V_r}$$
${FIG_RPXQ}
<p><b>(1)</b> 역률이 진상 0.9라서 $Q=-300\times\dfrac{\sqrt{1-0.9^2}}{0.9}=-145.3$ kvar.</p>
$$V_s-V_r=\frac{0.8\times300\times10^3-2.4\times145.3\times10^3}{6600}=-16.5\ \mathrm V$$
$$V_s=6600-16.5=6583.5\approx6580\ \mathrm V$$
<p>보내는 쪽보다 받는 쪽 전압이 더 높다. 콘덴서가 과해서 생기는 페란티 현상과 같은 방향이다.</p>
<p><b>(2)</b> 500 kW를 만들고 300 kW를 쓰니 $P=300-500=-200$ kW로 거꾸로 흐른다. 전압차가 0이려면 $RP+XQ=0$.</p>
$$Q=\frac{0.8\times200}{2.4}=66.7\ \mathrm{kvar}\ (\text{지상})$$
<p>그런데 지금은 콘덴서 때문에 $-145.3$ kvar다. 리액터가 그것부터 지우고 66.7을 더 만들어야 한다.</p>
$$Q_1=66.7+145.3=212\ \mathrm{kvar}$$`,
  },
  {
    id: 'dk1-2025-kanri-6', slot: 'main', exam: '電験1種 2차', when: '2025년 11월', no: '電力・管理 問6',
    title: '급전지령 업무와 두 발전기의 부하 분담',
    source: { slug: 'denken1', file: '20251116_ch_first_q01.pdf', page: 8, box: [.131, .108, .874, .503], folder: '10_시험/JP_電験1種/2차_電力・管理' },
    terms: [
      { ja: '給電指令', yomi: 'きゅうでんしれい', ko: '급전지령' },
      { ja: '並行運転', yomi: 'へいこううんてん', ko: '병행(병렬) 운전' },
      { ja: 'ベースロード運転', yomi: 'ベースロードうんてん', ko: '기저부하 운전 (출력 일정)' },
      { ja: '調速機', yomi: 'ちょうそくき', ko: '조속기 (거버너)' },
      { ja: '系統周波数', yomi: 'けいとうしゅうはすう', ko: '계통 주파수' },
      { ja: '有効数字', yomi: 'ゆうこうすうじ', ko: '유효숫자' },
      { ja: '小数点第2位', yomi: 'しょうすうてんだいにい', ko: '소수점 둘째 자리' },
    ],
    check: 'official', checkNote: '標準解答의 계산값 49.6 Hz, 185 MW, 120 MW, 49.75 Hz와 일치 · (1)은 서술형이라 요지만 대조',
    answer: '(2)(a) 49.6 Hz　(b) A 185 MW, B 120 MW, 49.75 Hz',
    explain: r`<p><b>(1)</b> 아래에서 세 가지를 고르면 된다.</p>
<p>· 수급을 맞추고 주파수를 조정한다<br>· 계통전압을 조정한다 (무효전력 배분)<br>· 조류를 조정하고 연계선을 감시한다<br>· 계통 구성 변경을 지시한다<br>· 작업 정전을 조정한다<br>· 사고가 났을 때 복구를 지시한다</p>
<p><b>(2)</b> 속도조정률을 「1 Hz 떨어지면 몇 MW를 더 내는가」로 바꿔 두면 편하다.</p>
$$K_A=\frac{200}{0.04\times50}=100\ \mathrm{MW/Hz},\qquad K_B=\frac{200}{0.05\times50}=80\ \mathrm{MW/Hz}$$
<p><b>(a)</b> B는 출력이 고정이라 40 MW를 A 혼자 맡는다.</p>
$$\Delta f=\frac{40}{100}=0.4\ \Rightarrow\ 49.6\ \mathrm{Hz}$$
<p><b>(b)</b> 둘이 함께 맡으면 세기가 더해진다.</p>
${FIG_DROOP1}
$$\Delta f=\frac{45}{100+80}=0.25\ \Rightarrow\ 49.75\ \mathrm{Hz}$$
$$P_A=160+100\times0.25=185\ \mathrm{MW},\qquad P_B=100+80\times0.25=120\ \mathrm{MW}$$
<p>부하가 (a)보다 5 MW 더 늘었는데도 주파수는 덜 떨어졌다. 받쳐 주는 발전기가 많을수록 계통이 단단해진다.</p>`,
  },
  {
    id: 'dk2-2025-kanri-2', slot: 'main', exam: '電験2種 2차', when: '2025년 11월', no: '電力・管理 問2',
    title: '저항접지 송전선의 1선 지락전류',
    source: {
      slug: 'denken2', file: '20251116_ch_second_q01.pdf', page: 5, box: [.131, .108, .874, .651],
      more: [{ page: 6, box: [.164, .112, .845, .267] }], folder: KANRI2,
    },
    terms: [
      { ja: '1線地絡故障', yomi: 'いっせんちらくこしょう', ko: '1선 지락 고장' },
      { ja: '中性点', yomi: 'ちゅうせいてん', ko: '중성점' },
      { ja: '抵抗接地', yomi: 'ていこうせっち', ko: '저항접지' },
      { ja: '正相・逆相・零相', yomi: 'せいそう・ぎゃくそう・れいそう', ko: '정상·역상·영상' },
      { ja: '漏れリアクタンス', yomi: 'もれリアクタンス', ko: '누설 리액턴스' },
      { ja: '単位法', yomi: 'たんいほう', ko: '단위법 (p.u.)' },
      { ja: '零相分', yomi: 'れいそうぶん', ko: '영상분' },
    ],
    check: 'official', checkNote: '標準解答 (3) 263 A와 일치',
    answer: '(1) Z₁ = Z₂ = 0.005 + j0.22, Z₀ = 45 + j0.3 p.u.　(2) 0.0701 p.u.　(3) 263 A',
    explain: r`<p><b>(1)</b> F는 선로 한가운데라 선로 값은 절반만 쓴다. 부하 쪽은 정상·역상이 무한대이고 중성점도 접지하지 않아서, 세 회로 모두 전원 쪽만 남는다.</p>
$$Z_1=Z_2=j0.2+\frac{0.01+j0.04}{2}=0.005+j0.22$$
<p>영상전류는 세 상에 같은 방향으로 흘러 중성점에서 세 배로 합쳐진다. 그래서 중성점 저항은 <b>3배</b>로 들어간다.</p>
$$Z_0=3\times15+j0.2+\frac{j0.2}{2}=45+j0.3$$
<p><b>(2)</b> 고장 전 전압은 $\dfrac{162}{154}=1.052$ p.u.</p>
${FIG_SEQ_R}
$$I_0=\frac{1.052}{45.01+j0.74}\ \Rightarrow\ |I_0|=0.0234,\qquad |I_a|=3|I_0|=0.0701\ \mathrm{p.u.}$$
<p><b>(3)</b> 기준전류는 $\dfrac{1000\times10^3}{\sqrt3\times154}=3749$ A.</p>
$$|I_a|=0.0701\times3749\approx263\ \mathrm{A}$$
<p>리액턴스를 모두 지우고 저항 45만 남겨 풀어도 0.0701로 같다. 저항접지 계통에서는 중성점 저항 하나가 지락전류를 정한다고 봐도 된다.</p>`,
  },
  {
    id: 'dk1-2025-kikai-3', slot: 'main', exam: '電験1種 2차', when: '2025년 11월', no: '機械・制御 問3',
    title: '승압 초퍼: 전류가 이어질 때와 끊길 때',
    source: {
      slug: 'denken1', file: '20251116_ch_first_q02.pdf', page: 5, box: [.131, .108, .876, .738],
      more: [{ page: 6, box: [.108, .141, .906, .816] }], folder: '10_시험/JP_電験1種/2차_機械・制御',
    },
    terms: [
      { ja: '昇圧チョッパ', yomi: 'しょうあつチョッパ', ko: '승압 초퍼 (부스트 컨버터)' },
      { ja: '電流連続動作モード', yomi: 'でんりゅうれんぞくどうさモード', ko: '전류 연속 동작 모드 (CCM)' },
      { ja: '電流断続動作モード', yomi: 'でんりゅうだんぞくどうさモード', ko: '전류 불연속 동작 모드 (DCM)' },
      { ja: '臨界モード', yomi: 'りんかいモード', ko: '임계 모드 (둘의 경계)' },
      { ja: '傾き', yomi: 'かたむき', ko: '기울기' },
      { ja: '平均値', yomi: 'へいきんち', ko: '평균값' },
      { ja: '概形を描け', yomi: 'がいけいをえがけ', ko: '대략의 모양을 그리시오' },
    ],
    check: 'official', checkNote: '標準解答의 (1)~(4) 식, (5) 파형과 일치',
    answer: r`(1) $\dfrac{E}{L},\ \dfrac{E-E_o}{L}$　(2) $E_o=\dfrac{E}{1-d}$　(3) $I_L=\dfrac{EdT}{2L}$　(4) $R=\dfrac{2L}{d(1-d)^2T}$　(5) 해설 그림`,
    explain: r`<p><b>(1)</b> 리액터 전압이 곧 전류의 기울기다($v_L=L\,di_L/dt$). 켜면 $v_L=E$, 끄면 $v_L=E-E_o$.</p>
<p><b>(2)</b> 정상 상태라면 한 주기 뒤 전류가 제자리로 돌아온다. 오른 만큼 내려왔으니</p>
$$E\,dT+(E-E_o)(1-d)T=0\ \Rightarrow\ E_o=\frac{E}{1-d}$$
<p><b>(3)</b> 임계 모드에서는 전류가 0에서 출발해 최댓값 $2I_L$까지 오른다.</p>
$$2I_L=\frac{E}{L}dT\ \Rightarrow\ I_L=\frac{EdT}{2L}$$
<p><b>(4)</b> 들어간 전력과 쓴 전력이 같다.</p>
$$E\,I_L=\frac{E_o^2}{R}\ \Rightarrow\ \frac{E^2dT}{2L}=\frac{E^2}{(1-d)^2R}\ \Rightarrow\ R=\frac{2L}{d(1-d)^2T}$$
<p>저항이 이 값보다 크면, 곧 부하가 가벼우면 전류가 끊긴다.</p>
<p><b>(5)</b> 전류가 0이 되어 머무는 동안이 새로 생긴다. 전류가 변하지 않으니 $v_L=0$이고, 스위치 양단에는 $E$가 그대로 걸린다. 그래서 다이오드의 역전압은 $E_o-E$가 된다.</p>
${FIG_DCM}`,
  },

  // ══ 도전 ════════════════════════════════════════════════════════
  {
    id: 'gosi-2022-machine-2', slot: 'challenge', exam: '5급기술고시 전기직', when: '2022년 2차', no: '전기기기 제2문',
    title: '동기전동기로 공장 전류를 가장 작게',
    source: { slug: 'gosi', file: '2022_5급_전기기기.pdf', page: 1, box: [.512, .069, .957, .348], folder: `${GOSI}/전기기기` },
    terms: [],
    check: 'claude', checkNote: `${NO_KEY} · 동기기의 무효전력을 0.01 kvar 간격으로 훑어 전류가 가장 작은 점과 일치함을 확인`,
    parts: [
      {
        id: '1', day: 1, origin: null,
        ask: `<p>유도전동기의 무효전력과, 역률을 지상 0.85로 맞춘 동기전동기의 무효전력을 각각 구하라.</p>`,
        answer: r`유도기 $80.2$ kvar, 동기기 $31.0$ kvar (둘 다 지상)`,
        explain: r`<p>유효전력과 역률을 알면 무효전력은 $Q=P\tan\theta$다.</p>
$$Q_{IM}=100\tan(\cos^{-1}0.78)=80.23,\qquad Q_{SM}=50\tan(\cos^{-1}0.85)=30.99\ \mathrm{kvar}$$`,
      },
      {
        id: '2', day: 1, origin: '원문 1)',
        ask: `<p>이때 공장으로 들어오는 전류를 구하라.</p>`,
        answer: r`$I\approx224.6\ \mathrm A$`,
        explain: r`<p>피상전력은 크기만 더하면 안 된다. 두 전동기의 역률각이 다르기 때문이다. $P$끼리, $Q$끼리 더한 뒤 합친다.</p>
$$S=\sqrt{150^2+111.2^2}=186.7\ \mathrm{kVA},\qquad I=\frac{186.7\times10^3}{\sqrt3\times480}=224.6\ \mathrm A$$
<p>합성 역률은 $150/186.7=0.803$ 지상.</p>`,
      },
      {
        id: '3', day: 2, origin: null,
        ask: `<p>두 전동기의 유효전력이 그대로일 때, 공장 전류가 가장 작아지는 조건을 무효전력으로 말하라. 동기전동기의 무엇을 만져서 그 조건을 맞추는가?</p>`,
        answer: r`합성 무효전력 $=0$. 동기전동기의 계자전류(여자)를 올린다.`,
        explain: r`$$I=\frac{\sqrt{P^2+Q^2}}{\sqrt3\,V}$$
<p>$P=150$ kW와 $V$가 고정이니 움직일 수 있는 것은 $Q$뿐이고, $Q=0$일 때 가장 작다.</p>
${FIG_PQ}
<p>동기전동기는 여자를 세게 하면 진상 전류를 먹는다. 바깥에서 보면 콘덴서와 같다.</p>`,
      },
      {
        id: '4', day: 2, origin: '원문 2)',
        ask: `<p>그 최소 전류와, 이때 동기전동기의 역률을 구하라.</p>`,
        answer: r`$I_{min}\approx180.4\ \mathrm A$, 동기전동기 역률 $0.529$ 진상`,
        explain: r`$$I_{min}=\frac{150\times10^3}{\sqrt3\times480}=180.4\ \mathrm A$$
<p>동기전동기는 50 kW를 먹으면서 유도기가 원하는 80.23 kvar를 대신 대 준다.</p>
$$S_{SM}=\sqrt{50^2+80.23^2}=94.5\ \mathrm{kVA},\qquad \cos\theta=\frac{50}{94.5}=0.529\ (\text{진상})$$
<p>전체 전류는 줄었지만 동기전동기 자신은 58.8 kVA에서 94.5 kVA로 더 무거워졌다. 실제로는 이 용량을 낼 수 있는 기계인지 봐야 한다.</p>`,
      },
      {
        id: '5', day: 2, origin: null,
        ask: `<p>여자를 더 올려 동기전동기가 120 kvar를 대 주면 공장 전류는 어떻게 되는가?</p>`,
        answer: r`약 $186.7\ \mathrm A$로 다시 늘고, 공장 역률은 진상이 된다.`,
        explain: r`$$Q=80.2-120=-39.8\ \mathrm{kvar},\quad S=\sqrt{150^2+39.8^2}=155.2\ \mathrm{kVA},\quad I=186.7\ \mathrm A$$
<p>여자를 가로축, 전류를 세로축에 놓으면 바닥이 있는 곡선이 된다. 동기전동기의 V곡선과 같은 모양이고, 여기서는 바닥이 「공장 전체 역률 1」 자리로 옮겨 간 것이다.</p>`,
      },
    ],
  },
  {
    id: 'gosi-2023-system-1', slot: 'challenge', exam: '5급기술고시 전기직', when: '2023년 2차', no: '전력계통공학 제1문',
    title: '변압기 두 대가 나란한 변전소의 단락용량',
    source: { slug: 'gosi', file: '2023_5급_전력계통공학.pdf', page: 1, box: [.042, .29, .488, .757], folder: `${GOSI}/전력계통공학` },
    terms: [],
    check: 'claude', checkNote: `${NO_KEY} · 기준용량을 6,500 kVA로 바꿔 다시 풀어도 같은 값이 나오는 것을 확인`,
    parts: [
      {
        id: '1', day: 1, origin: null,
        ask: `<p>변압기 한 대의 %임피던스를 10,000 kVA 기준으로 옮겨라.</p>`,
        answer: r`$9.23\ \%$`,
        explain: r`$$6\times\frac{10\,000}{6\,500}=9.231\ \%$$
<p>%Z는 「기준전류를 흘릴 때의 전압강하」라서, 기준을 크게 잡으면 그만큼 커진다. 변압기 자체는 그대로다.</p>`,
      },
      {
        id: '2', day: 1, origin: null,
        ask: `<p>고장점 S에서 전원 쪽을 본 합성 %임피던스를 구하라.</p>`,
        answer: r`$8.615\ \%$ (10,000 kVA 기준)`,
        explain: `${FIG_PARALLEL}` + r`
$$\frac{9.231}{2}+4=8.615\ \%$$
<p>저항과 리액턴스의 비가 모두 같다고 했으니 각도를 신경 쓰지 않고 크기끼리 더해도 된다.</p>`,
      },
      {
        id: '3', day: 1, origin: '원문 물음',
        ask: `<p>2차측 단락용량 $P_S$ [kVA]를 구하라.</p>`,
        answer: r`$P_S\approx116\,071\ \mathrm{kVA}$ (약 116 MVA)`,
        explain: r`$$P_S=10\,000\times\frac{100}{8.615}=116\,071\ \mathrm{kVA}$$
<p>중간값을 8.62로 반올림하면 116,009쯤 나온다.</p>`,
      },
      {
        id: '4', day: 1, origin: null,
        ask: `<p>변압기 한 대를 떼어 놓으면 단락용량은 얼마가 되는가? 절반이 아닌 이유는?</p>`,
        answer: r`약 $75\,580\ \mathrm{kVA}$. 1차 계통의 4 %는 그대로 남아 있어서 절반까지 줄지 않는다.`,
        explain: r`$$10\,000\times\frac{100}{9.231+4}=75\,581\ \mathrm{kVA}$$
<p>단락용량이 크면 전압이 잘 버티지만 차단기가 끊어야 할 전류도 커진다. 병렬 운전은 이 둘을 맞바꾸는 일이다.</p>`,
      },
    ],
  },
  {
    id: 'gosi-2019-system-4', slot: 'challenge', exam: '5급기술고시 전기직', when: '2019년 2차', no: '전력계통공학 제4문',
    title: '변압기와 송전선을 지나 거꾸로 구하는 송전단',
    source: { slug: 'gosi', file: '2019_5급_전력계통공학.pdf', page: 2, box: [.512, .089, .958, .448], folder: `${GOSI}/전력계통공학` },
    terms: [],
    check: 'claude', checkNote: `${NO_KEY} · 송전단의 3EI*로 되짚어 유효전력 400 MW와, 무효전력 = 부하 + 선로 소비가 맞는 것을 확인`,
    parts: [
      {
        id: '1', day: 1, origin: null,
        ask: `<p>변압기와 선로의 리액턴스를 345 kV 쪽에서 본 옴값으로 바꾸어라. 기준용량이 서로 다른 점에 주의하라.</p>`,
        answer: r`$X_{tr}=15.87\ \Omega,\quad X_{line}=28.57\ \Omega$, 합 $44.44\ \Omega$`,
        explain: r`<p>옴값은 $X_{pu}\times V^2/S$. 각자의 기준을 쓰면 된다.</p>
$$X_{tr}=0.08\times\frac{345^2}{600}=15.87,\qquad X_{line}=0.12\times\frac{345^2}{500}=28.57$$
<p>옴으로 바꾸고 나면 기준용량이 달랐던 사실은 사라진다. 그래서 그냥 더할 수 있다.</p>`,
      },
      {
        id: '2', day: 1, origin: null,
        ask: `<p>부하로 흐르는 선전류의 크기와 위상을 구하라. 수전단 상전압을 0°로 둔다.</p>`,
        answer: r`$I=743.8\angle-25.84^\circ\ \mathrm A$`,
        explain: r`$$I=\frac{400\times10^6}{\sqrt3\times345\times10^3\times0.9}=743.8\ \mathrm A$$
<p>지상 역률 0.9이니 전압보다 $\cos^{-1}0.9=25.84^\circ$ 늦다.</p>`,
      },
      {
        id: '3', day: 1, origin: '원문 1)',
        ask: `<p>송전단(B지점) 선간전압 [kV]을 구하라.</p>`,
        answer: r`$37.35\ \mathrm{kV}$ (345 kV 쪽으로 옮긴 값은 373.5 kV)`,
        explain: r`<p>상전압으로 계산한다. $345/\sqrt3=199.2$ kV.</p>
$$E=199\,186+j44.44\times743.8\angle-25.84^\circ=213\,590+j29\,750$$
$$|E|=215.7\ \mathrm{kV}\ \Rightarrow\ \sqrt3\times215.7=373.5\ \mathrm{kV}$$
${FIG_PHASOR}
<p>B지점은 변압기의 34.5 kV 쪽이다. 권수비 10으로 나누면 37.35 kV.</p>`,
      },
      {
        id: '4', day: 2, origin: '원문 2)',
        ask: `<p>송전단(B지점)의 역률을 구하라.</p>`,
        answer: r`$0.831$ 지상`,
        explain: r`<p>송전단 전압은 수전단보다 $\tan^{-1}\dfrac{29\,750}{213\,590}=7.93^\circ$ 앞선다. 전류는 25.84° 늦으니 둘 사이는 33.77°.</p>
$$\cos33.77^\circ=0.831$$`,
      },
      {
        id: '5', day: 2, origin: '원문 3)',
        ask: `<p>송전단(B지점)의 유효전력을 구하라.</p>`,
        answer: r`$400\ \mathrm{MW}$`,
        explain: r`<p>변압기와 선로에 저항이 없으니 중간에 사라지는 유효전력도 없다. 계산으로 확인해도 같다.</p>
$$\sqrt3\times373.5\times0.7438\times0.831\approx400\ \mathrm{MW}$$`,
      },
      {
        id: '6', day: 2, origin: null,
        ask: `<p>송전단이 보내는 무효전력은 부하가 쓰는 무효전력보다 얼마나 많은가? 그 차이는 어디로 갔는가?</p>`,
        answer: r`송전단 $267.5$, 부하 $193.7$ Mvar. 차이 약 $73.8$ Mvar는 변압기와 선로의 리액턴스가 쓴다.`,
        explain: r`$$3I^2X=3\times743.8^2\times44.44=73.8\ \mathrm{Mvar}$$
<p>유효전력은 손실 없이 건너갔지만 무효전력은 도중에 이만큼 줄었다. 무효전력을 멀리 보내지 않고 쓰는 곳 가까이에서 만드는 이유다.</p>`,
      },
    ],
  },
  {
    id: 'gosi-2019-system-2', slot: 'challenge', exam: '5급기술고시 전기직', when: '2019년 2차', no: '전력계통공학 제2문',
    title: '대칭분으로 푸는 1선 지락과 2선 지락',
    source: { slug: 'gosi', file: '2019_5급_전력계통공학.pdf', page: 1, box: [.512, .089, .958, .468], folder: `${GOSI}/전력계통공학` },
    terms: [],
    check: 'claude', checkNote: `${NO_KEY} · 대칭분을 쓰지 않고 a·b·c 세 상의 행렬로 따로 풀어 같은 전류가 나오는 것을 확인`,
    parts: [
      {
        id: '1', day: 1, origin: null,
        ask: `<p>a상 1선 지락에서 세 대칭분 회로는 어떻게 이어지는가? 고장 임피던스 $Z_F$까지 넣어 $I_0$를 구하라.</p>`,
        answer: r`모두 직렬, $Z_F$는 3배. $I_0=I_1=I_2=-j1.449$ p.u.`,
        explain: r`<p>b, c상 전류가 0이라는 조건을 대칭분으로 옮기면 $I_0=I_1=I_2$가 된다. 전류가 같다는 것은 직렬이라는 말이다.</p>
${FIG_SLG}
$$I_0=\frac{1}{j(0.14+0.15+0.25+0.15)}=\frac1{j0.69}=-j1.449$$
<p>$Z_F$에는 $I_a=3I_0$가 흐른다. 회로에는 $I_0$만 흐르므로 $Z_F$ 쪽을 3배로 해 전압을 맞춘다.</p>`,
      },
      {
        id: '2', day: 1, origin: '원문 1)',
        ask: `<p>1선 지락에서 a, b, c상 고장전류의 크기를 구하라.</p>`,
        answer: r`$|I_{Fa}|=4.348$ p.u., $|I_{Fb}|=|I_{Fc}|=0$`,
        explain: r`$$|I_{Fa}|=3|I_0|=\frac3{0.69}=4.348\ \mathrm{p.u.}$$
<p>b, c상은 고장점에 닿지 않았으니 고장전류가 없다.</p>`,
      },
      {
        id: '3', day: 2, origin: null,
        ask: `<p>b·c상 2선 지락을 풀기 위해 대칭분 회로를 그리고 $I_1$을 구하라. 원문에 $Z_F$의 자리가 그려져 있지 않으므로, <b>b상과 c상이 직접 붙고 그 점이 $Z_F$를 거쳐 땅에 닿는다</b>고 보자.</p>`,
        answer: r`$I_1=-j4.015$ p.u.`,
        explain: r`<p>이번에는 b상과 c상의 전압이 같다. 대칭분으로 옮기면 정상과 역상 회로의 전압이 같다는 뜻이라 나란히 붙는다. 영상 회로도 $3Z_F$를 거쳐 나란히 붙는다.</p>
${FIG_DLG}
$$Z=j0.14+\frac{j0.15\times j0.40}{j0.15+j0.40}=j0.2491,\qquad I_1=\frac1{j0.2491}=-j4.015$$
<p>$Z_F$가 상마다 따로 달려 있다고 보면 회로가 달라지고 답도 달라진다. 그 가정은 여기서 풀지 않았다.</p>`,
      },
      {
        id: '4', day: 2, origin: null,
        ask: `<p>$I_2$와 $I_0$를 구하라.</p>`,
        answer: r`$I_2=j2.920,\quad I_0=j1.095$ p.u.`,
        explain: r`<p>전류 분배다. 임피던스가 작은 역상 쪽으로 더 많이 간다.</p>
$$I_2=j4.015\times\frac{0.40}{0.55}=j2.920,\qquad I_0=j4.015\times\frac{0.15}{0.55}=j1.095$$
<p>$I_0+I_1+I_2=0$. a상은 고장나지 않았으니 전류가 0이어야 하고, 그대로 맞는다.</p>`,
      },
      {
        id: '5', day: 2, origin: '원문 2)',
        ask: `<p>2선 지락에서 a, b, c상 고장전류의 크기를 구하라. 땅으로 들어가는 전류도 함께 구하라.</p>`,
        answer: r`$|I_{Fa}|=0,\ |I_{Fb}|=|I_{Fc}|=6.226$ p.u. 땅으로는 $3.285$ p.u.`,
        explain: r`$$I_{Fb}=I_0+a^2I_1+aI_2=-6.006+j1.642,\qquad |I_{Fb}|=6.226$$
<p>$a=1\angle120^\circ$다. c상은 실수부의 부호만 반대라 크기가 같다.</p>
<p>땅으로 가는 전류는 $3I_0=3.285$. b상과 c상 전류의 대부분은 땅이 아니라 서로에게 돌아간다. 실수부 6.006이 그 몫이다.</p>`,
      },
    ],
  },
  {
    id: 'gosi-2016-power-3', slot: 'challenge', exam: '5급기술고시 전기직', when: '2016년 2차', no: '전력전자공학 제3문',
    title: '부스트 컨버터의 도통비와 인덕터 전류',
    source: { slug: 'gosi', file: '2016_5급_전력전자공학.pdf', page: 2, box: [.042, .123, .488, .675], folder: `${GOSI}/전력전자공학` },
    terms: [],
    check: 'claude', checkNote: `${NO_KEY} · 회로를 0.01 μs 간격으로 시간 계산해 전류가 7.5~12.5 A, 평균 10 A로 도는 것을 확인`,
    parts: [
      {
        id: '1', day: 1, origin: '원문 1)',
        ask: `<p>스위치의 도통비 $D$를 구하라.</p>`,
        answer: r`$D=0.5$`,
        explain: r`<p>정상 상태에서는 인덕터 전압의 한 주기 평균이 0이다.</p>
$$V_sD+(V_s-V_o)(1-D)=0\ \Rightarrow\ \frac{V_o}{V_s}=\frac1{1-D}=2\ \Rightarrow\ D=0.5$$`,
      },
      {
        id: '2', day: 1, origin: '원문 2) 앞부분',
        ask: `<p>인덕터 평균전류 $I_L$을 구하라.</p>`,
        answer: r`$I_L=10\ \mathrm A$`,
        explain: r`<p>소자가 이상적이라 들어간 전력이 그대로 나온다. 출력은 $200^2/40=1000$ W.</p>
$$I_L=\frac{1000}{100}=10\ \mathrm A$$
<p>출력전류 5 A와 헷갈리기 쉽다. 전압을 2배로 올렸으니 입력 쪽 전류가 2배다.</p>`,
      },
      {
        id: '3', day: 2, origin: '원문 2) 뒷부분',
        ask: `<p>인덕터 전류의 리플 $\\Delta i_L$(최대에서 최소까지)을 구하라.</p>`,
        answer: r`$\Delta i_L=5\ \mathrm A$`,
        explain: r`<p>켜져 있는 동안 인덕터에는 100 V가 걸리고, 그 시간은 $DT=0.5\times20=10\ \mu\mathrm s$.</p>
$$\Delta i_L=\frac{V_s}{L}DT=\frac{100}{200\times10^{-6}}\times10\times10^{-6}=5\ \mathrm A$$`,
      },
      {
        id: '4', day: 2, origin: '원문 2) 파형',
        ask: `<p>인덕터 전류의 파형을 최솟값, 최댓값, 시간까지 넣어 그려라.</p>`,
        answer: r`$7.5\ \mathrm A\to12.5\ \mathrm A\to7.5\ \mathrm A$, 10 μs씩 오르고 내림`,
        explain: `${FIG_BOOST}` + r`
<p>평균 10 A를 가운데 두고 리플의 절반인 2.5 A씩 위아래로 벌어진다. 끄면 $100-200=-100$ V가 걸려 같은 기울기로 내려온다. $D=0.5$라서 오르내림이 대칭이다.</p>`,
      },
      {
        id: '5', day: 2, origin: null,
        ask: `<p>부하저항을 키우면 어느 순간 전류가 끊기기 시작한다. 그 경계의 $R$을 구하라.</p>`,
        answer: r`$R=160\ \Omega$`,
        explain: r`<p>경계에서는 최솟값이 0이니 평균이 리플의 절반, 2.5 A다. 리플은 $R$과 상관없이 5 A로 그대로다.</p>
$$\frac{200^2}{R}=100\times2.5\ \Rightarrow\ R=160\ \Omega$$
<p>電験1種 2025년 문제의 식 $R=\dfrac{2L}{d(1-d)^2T}$에 넣어도 $\dfrac{400\times10^{-6}}{0.125\times20\times10^{-6}}=160\ \Omega$로 같다. 원문의 40 Ω은 전류가 이어지는 쪽에 넉넉히 들어와 있다.</p>`,
      },
    ],
  },
]
