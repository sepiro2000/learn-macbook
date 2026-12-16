// learn-macbook 일러스트 키트 — 모든 그림이 같은 그림 언어를 쓰도록 모아 둔 기본 부품.
//
// 규칙 (자세한 스타일 안내: docs/ART.md)
//   • 모든 함수는 SVG "문자열"을 돌려줘요. 외부 파일·<script>·이벤트 속성 없음 (CSP 안전).
//   • 좌표 약속:
//       상자 모양(svg, macWindow, finderWindow, terminalWindow, keycap, speechBubble, tree, house, room)
//         → x, y = 왼쪽 위 모서리, w, h = 크기
//       아이콘·캐릭터(folderIcon, fileIcon, appIcon, driveIcon, icon, numberBubble, hand)
//         → x, y = 가운데, size = 아이콘이 들어가는 정사각형 한 변
//       mascot → x = 가운데, y = 발바닥(땅) 위치
//       글자 상자(pill, callout 라벨) → x, y = 가운데
//   • 사용자 입력이 들어올 수 있는 글자는 키트가 알아서 escape 해요(esc).
//   • 그라디언트·클립 id는 uid()로 만들어서 한 화면에 그림이 여러 개여도 부딪히지 않아요.
//
// 빠른 예:
//   import { svg, folderIcon, fileIcon, arrow } from './kit.js'
//   const s = svg({ w: 640, h: 400, title: '폴더 안에 파일이 있어요',
//     body: folderIcon({ x: 200, y: 180, size: 120, label: '문서' })
//         + fileIcon({ x: 440, y: 180, size: 110, ext: 'txt', label: '숙제.txt' })
//         + arrow({ from: [470, 120], to: [240, 120], curve: -40, label: '넣기' }) })

import { mascotSvg } from '../ui/mascot.js'

// ───────────────────────────── 색 · 글꼴 · 치수 ─────────────────────────────

/**
 * 색 모음. 앞쪽은 css/base.css 토큰과 같고, 뒤쪽은 그림 전용 색이에요.
 * @example fill="${PALETTE.folder}"
 */
export const PALETTE = Object.freeze({
  // 사이트 토큰 (base.css)
  bg: '#F7F9FC', bgDeep: '#EDF1F8', surface: '#FFFFFF', surface2: '#F3F6FB',
  ink: '#14213E', inkSoft: '#53637B', inkFaint: '#60708A', line: '#E0E6EF', lineStrong: '#CBD4E1',
  brand: '#255FEA', brandDark: '#164DC9', brandSoft: '#EAF2FF', brandLight: '#85ADFF', brandInk: '#FFFFFF',
  pink: '#DC5A92', mint: '#14B99E',
  ok: '#109669', okDark: '#087551', okSoft: '#E4F8EF',
  warn: '#F3AE25', warnDark: '#955200', warnSoft: '#FFF6DE',
  bad: '#E04360', badDark: '#BD2948', badSoft: '#FFF0F3',
  info: '#2277CF', infoSoft: '#E9F4FF',
  // 터미널 (SPEC §3)
  termBg: '#141F33', termBar: '#28364D', termInk: '#E6E6F0', termUser: '#7FE0A8', termPath: '#8AB4FF',
  termErr: '#FF8FA3', termDim: '#9C9CB4', termHint: '#FFD58A',
  // 그림 전용
  // 폴더: 진짜 macOS(Big Sur 이후) Finder 폴더처럼 하늘색 (노란 폴더는 Windows 느낌이라 쓰지 않아요)
  folder: '#74BDF7', folderBack: '#55A3EA', folderEdge: '#3A86D2', folderGlyph: '#3C8BD6',
  paper: '#FFFFFF', paperLine: '#D9DDE7', paperEdge: '#C3C9D6',
  skin: '#F7CBA6', skinShade: '#EDB48A', skinLine: '#C98A62', nail: '#FCE6D6',
  sleeve: '#7C7CFF', sleeveDark: '#5B5BF7',
  alu: '#E4E7EC', aluLight: '#F4F5F8', aluDark: '#C3C8D1', aluEdge: '#A9AFBB',
  keyDark: '#262932', keyDarkLip: '#121419', keyDarkInk: '#EEF0F5',
  keyLight: '#FFFFFF', keyLightLip: '#D3D7E0', keyLightEdge: '#CDD2DC',
  bezel: '#16181F', screenDeep: '#1B2140',
  macBlue: '#2F7BF5', selectBlue: '#2E6FEA', sidebar: '#EEF0F5', windowBar: '#F4F4F7', windowEdge: '#D5D8E0',
  lightRed: '#FF5F57', lightYellow: '#FEBC2E', lightGreen: '#28C840', lightOff: '#D3D6DD',
  wood: '#D9A066', woodDark: '#B57D47', wall: '#FFF6E6', roof: '#F06A4E', roofDark: '#C9503A',
  sky: '#CDEBFF', grass: '#8FD18A', sun: '#FFD23F', water: '#6CC6F0', sand: '#F6DFA6',
  shadow: 'rgba(31,35,48,0.12)', shadowSoft: 'rgba(31,35,48,0.08)',
})

/** 유닛 색 (content/units/ 의 color와 맞춰요). UNIT_COLORS[3] → 경로 단원 초록 */
export const UNIT_COLORS = Object.freeze({
  1: '#336BFA', 2: '#E19415', 3: '#109B77', 4: '#6158E1', 5: '#8A52DB', 6: '#E26647', 7: '#188FB7', 8: '#148675', 9: '#A545AF',
})

/** 큰 곳 → 작은 곳(주소·경로 단계)에 쓰는 차례 색. 같은 순서 = 같은 색 */
export const LEVEL_COLORS = Object.freeze(['#5B5BF7', '#2D9CDB', '#13A8A0', '#1FB57A', '#F5A623', '#FF7A45', '#E8508A', '#9B51E0'])

/** 사이트와 같은 글꼴 (svg 루트에 넣으니 보통은 따로 쓸 일 없어요) */
export const FONT = "-apple-system, BlinkMacSystemFont, 'Apple SD Gothic Neo', Pretendard, 'Noto Sans KR', 'Noto Sans CJK KR', sans-serif"
export const MONO = "'SF Mono', ui-monospace, Menlo, Monaco, D2Coding, 'Noto Sans Mono CJK KR', monospace"

/** 선 굵기 약속 (viewBox 640 기준 단위) */
export const STROKE = Object.freeze({ hair: 1, fine: 1.5, base: 2, bold: 3, connector: 3, arrow: 3.5, highlight: 3 })
/** 모서리 둥글기 약속 */
export const RADIUS = Object.freeze({ xs: 4, sm: 8, md: 12, lg: 18, xl: 26 })
/** 글자 크기 약속 (viewBox 640 기준. 360px 화면에서도 읽히게) */
export const TYPE = Object.freeze({ title: 26, label: 20, body: 18, caption: 16, small: 14, tiny: 12 })

// ───────────────────────────── 작은 도구 ─────────────────────────────

/** 숫자를 소수 둘째 자리까지 (SVG 문자열을 짧게) */
export const R = (v) => (Number.isFinite(v) ? Math.round(v * 100) / 100 : 0)

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }
/** 글자를 SVG/HTML 안에 안전하게. @example esc('a<b') → 'a&lt;b' */
export function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, (c) => ESC[c])
}

let counter = 0
/**
 * 한 페이지 안에서 겹치지 않는 id. 그라디언트·clipPath·filter id에 써요.
 * 한 uid에서 id를 여러 개 만들 땐 `${id}-c`처럼 하이픈 + 글자를 붙여요(번호는 10진수라 '-글자'와 절대 안 겹쳐요).
 * @param {string} [prefix]
 * @example const id = uid('sky'); `<linearGradient id="${id}">…` + `fill="url(#${id})"`
 */
export function uid(prefix = 'a') {
  counter += 1
  return `lm-${String(prefix).replace(/[^a-zA-Z0-9_-]/g, '') || 'a'}-${counter}`
}

function parseHex(hex) {
  let h = String(hex).trim().replace('#', '')
  if (h.length === 3) h = h.split('').map((c) => c + c).join('')
  const n = parseInt(h.slice(0, 6), 16)
  if (!Number.isFinite(n)) return [128, 128, 128]
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
const toHex = (rgb) => '#' + rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('').toUpperCase()

/**
 * 색을 밝게(+) 또는 어둡게(−). amt는 −1~1.
 * @example shade('#FFC93C', -0.3) → 테두리용 진한 노랑
 */
export function shade(hex, amt = 0) {
  if (!/^#?[0-9a-f]{3,6}$/i.test(String(hex))) return hex
  const rgb = parseHex(hex)
  const t = Math.max(-1, Math.min(1, amt))
  return toHex(rgb.map((v) => (t >= 0 ? v + (255 - v) * t : v * (1 + t))))
}

/** 두 색 섞기. t=0 → a, t=1 → b */
export function mix(a, b, t = 0.5) {
  const x = parseHex(a)
  const y = parseHex(b)
  return toHex(x.map((v, i) => v + (y[i] - v) * t))
}

/** #RRGGBB + 투명도 → rgba() */
export function alpha(hex, a = 0.5) {
  if (String(hex).startsWith('rgba')) return hex
  const [r, g, b] = parseHex(hex)
  return `rgba(${r},${g},${b},${a})`
}

/** 속성 객체 → ' a="1" b="2"' (null/false는 빼요) */
export function attrs(obj = {}) {
  let s = ''
  for (const [k, v] of Object.entries(obj)) {
    if (v === null || v === undefined || v === false) continue
    s += ` ${k}="${typeof v === 'number' ? R(v) : esc(v)}"`
  }
  return s
}

// ───────────────────────────── 글자 ─────────────────────────────

function isWide(c) {
  return (c >= 0x1100 && c <= 0x11FF) || (c >= 0x2E80 && c <= 0x9FFF) || (c >= 0xA960 && c <= 0xA97F) ||
    (c >= 0xAC00 && c <= 0xD7AF) || (c >= 0xF900 && c <= 0xFAFF) || (c >= 0xFE30 && c <= 0xFE4F) || (c >= 0xFF00 && c <= 0xFF60)
}

/**
 * 글자 폭 어림값 (한글은 넓게, 영문은 좁게). 라벨 상자 크기를 정할 때 써요.
 * @param {string} str
 * @param {number} [size=16] 글자 크기
 * @param {{ mono?: boolean, weight?: number }} [opts]
 * @returns {number} viewBox 단위 폭
 * @example textWidth('문서 Documents', 18) ≈ 128
 */
export function textWidth(str, size = 16, { mono = false, weight = 700 } = {}) {
  let w = 0
  for (const ch of String(str ?? '')) {
    const c = ch.codePointAt(0)
    if (isWide(c)) w += mono ? 1.0 : 0.95
    else if (c >= 0x1F000 || (c >= 0x2600 && c <= 0x27BF)) w += 1.2
    else if (mono) w += 0.61
    else if (ch === ' ') w += 0.27
    else if ('il.,:;|!\'`ı'.includes(ch)) w += 0.27
    else if ('fjrt()[]{}/\\-"'.includes(ch)) w += 0.37
    else if ('mwMW@%'.includes(ch)) w += 0.88
    else if (ch >= 'A' && ch <= 'Z') w += 0.67
    else if (ch >= '0' && ch <= '9') w += 0.58
    else if (c >= 0x2190 && c <= 0x23FF) w += 0.9
    else w += 0.56
  }
  return w * size * (weight >= 600 && !mono ? 1.03 : 1)
}

/**
 * 폭에 맞게 글자 크기를 줄이고, 그래도 넘치면 … 으로 자르기.
 * @returns {{ text: string, size: number }}
 * @example fitText('아주아주 긴 파일 이름.txt', 90, 16) → { text: '아주아주 긴…', size: 13 }
 */
export function fitText(str, maxWidth, size = 16, { minSize = 11, mono = false, weight = 700 } = {}) {
  const s = String(str ?? '')
  let fs = size
  const o = { mono, weight }
  while (fs > minSize && textWidth(s, fs, o) > maxWidth) fs -= 0.5
  if (textWidth(s, fs, o) <= maxWidth) return { text: s, size: fs }
  const chars = [...s]
  while (chars.length > 1 && textWidth(chars.join('') + '…', fs, o) > maxWidth) chars.pop()
  return { text: chars.join('') + '…', size: fs }
}

/**
 * 폭에 맞춰 줄바꿈 (한국어 띄어쓰기 단위, 너무 긴 낱말은 글자 단위로).
 * @returns {string[]}
 * @example wrapText('파일은 이름 붙은 물건이에요', 160, 18) → ['파일은 이름 붙은', '물건이에요']
 */
export function wrapText(str, maxWidth, size = 16, opts = {}) {
  const out = []
  for (const para of String(str ?? '').split('\n')) {
    const words = para.split(/\s+/).filter(Boolean)
    let line = ''
    for (const word of words) {
      const cand = line ? `${line} ${word}` : word
      if (textWidth(cand, size, opts) <= maxWidth) { line = cand; continue }
      if (line) out.push(line)
      if (textWidth(word, size, opts) > maxWidth) {
        let chunk = ''
        for (const ch of word) {
          if (chunk && textWidth(chunk + ch, size, opts) > maxWidth) { out.push(chunk); chunk = ch } else chunk += ch
        }
        line = chunk
      } else line = word
    }
    out.push(line)
  }
  return out
}

/**
 * <text> 한 줄. maxWidth를 주면 넘칠 때 줄이거나 자르고, halo를 주면 글자 둘레에 테두리(배경 위 가독성).
 * @param {string} str
 * @param {{ x?: number, y?: number, size?: number, weight?: number, fill?: string, anchor?: 'start'|'middle'|'end',
 *   mono?: boolean, maxWidth?: number, minSize?: number, halo?: string, opacity?: number,
 *   valign?: 'baseline'|'middle'|'top', ls?: number, cls?: string, fit?: boolean|number }} [o]
 *   fit: true면 폭을 textWidth 어림값에 딱 맞춰요(textLength). 뒤에 다른 조각을 이어 붙일 때 글꼴마다 틈이 달라지지 않아요.
 * @example text('데스크탑', { x: 100, y: 40, size: 18, valign: 'middle' })
 */
export function text(str, o = {}) {
  const { x = 0, y = 0, size = TYPE.body, weight = 700, fill = PALETTE.ink, anchor = 'middle', mono = false,
    maxWidth = 0, minSize = 10, halo = null, opacity = 1, valign = 'baseline', ls = 0, cls = '', fit = false } = o
  let t = String(str ?? '')
  let fs = size
  if (maxWidth > 0) ({ text: t, size: fs } = fitText(t, maxWidth, size, { minSize, mono, weight }))
  const yy = valign === 'middle' ? y + fs * 0.35 : valign === 'top' ? y + fs * 0.86 : y
  // fit: 실제 글꼴과 상관없이 textWidth 어림값과 똑같은 폭으로 그려요(글자 사이만 조금 늘이거나 줄임).
  //      글자 바로 뒤에 다른 조각(›, 커서, 밑줄 …)을 이어 붙일 때 써요. 숫자를 주면 그 폭으로.
  const fitW = fit === true ? textWidth(t, fs, { mono, weight }) : Number(fit) > 0 ? Number(fit) : 0
  return `<text${attrs({
    x, y: yy, 'font-size': fs, 'font-weight': weight, fill, 'text-anchor': anchor,
    'font-family': mono ? MONO : null, opacity: opacity === 1 ? null : opacity, 'letter-spacing': ls || null, class: cls || null,
    textLength: fitW && [...t].length > 1 ? fitW : null, lengthAdjust: fitW && [...t].length > 1 ? 'spacing' : null,
    stroke: halo, 'stroke-width': halo ? fs * 0.24 : null, 'stroke-linejoin': halo ? 'round' : null, 'paint-order': halo ? 'stroke' : null,
  })}>${esc(t)}</text>`
}

/**
 * 여러 줄 글자 (<tspan>). lines는 배열 또는 줄바꿈 문자열.
 * @example textLines(wrapText(msg, 300, 18), { x: 20, y: 40, size: 18, anchor: 'start' })
 */
export function textLines(lines, o = {}) {
  const arr = Array.isArray(lines) ? lines : String(lines ?? '').split('\n')
  const { x = 0, y = 0, size = TYPE.body, lineHeight = 1.4, weight = 600, fill = PALETTE.ink, anchor = 'middle', mono = false, halo = null } = o
  const spans = arr.map((ln, i) => `<tspan x="${R(x)}" ${i ? `dy="${R(size * lineHeight)}"` : `y="${R(y)}"`}>${esc(ln)}</tspan>`).join('')
  return `<text${attrs({
    'font-size': size, 'font-weight': weight, fill, 'text-anchor': anchor, 'font-family': mono ? MONO : null,
    stroke: halo, 'stroke-width': halo ? size * 0.24 : null, 'stroke-linejoin': halo ? 'round' : null, 'paint-order': halo ? 'stroke' : null,
  })}>${spans}</text>`
}

// ───────────────────────────── 캔버스 ─────────────────────────────

/**
 * SVG 루트. width="100%", viewBox 기반, role="img", <title>(한국어 설명) 포함.
 * @param {{ w: number, h: number, title: string, body?: string, bg?: boolean|string, desc?: string, className?: string, defs?: string }} o
 *   bg: true → 부드러운 크림 판, 색 문자열 → 그 색 판 (기본은 투명: 카드 배경이 비쳐요)
 * @example svg({ w: 640, h: 400, title: '맥북 그림', body: '…' })
 */
export function svg({ w = 640, h = 400, title = '그림', body = '', bg = null, desc = '', className = '', defs = '' } = {}) {
  const id = uid('t')
  const plate = bg ? `<rect width="${R(w)}" height="${R(h)}" rx="${RADIUS.xl}" fill="${bg === true ? PALETTE.bgDeep : esc(bg)}"/>` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${R(w)} ${R(h)}" width="100%" role="img" aria-labelledby="${id}" class="art${className ? ' ' + esc(className) : ''}" font-family="${FONT}" style="display:block;height:auto;max-width:100%">` +
    `<title id="${id}">${esc(title)}</title>${desc ? `<desc>${esc(desc)}</desc>` : ''}${defs ? `<defs>${defs}</defs>` : ''}${plate}${body}</svg>`
}

/** 바닥 그림자(납작한 타원). x,y = 가운데 */
export function groundShadow({ x = 0, y = 0, w = 80, h = 0, opacity = 0.12 } = {}) {
  return `<ellipse cx="${R(x)}" cy="${R(y)}" rx="${R(w / 2)}" ry="${R(h || w * 0.09)}" fill="${PALETTE.ink}" opacity="${opacity}"/>`
}

/** 부드러운 그림자 filter 정의 (defs 안에 넣어요). 반환: { id, def } */
export function softShadow({ dy = 8, blur = 10, opacity = 0.16, color = PALETTE.ink } = {}) {
  const id = uid('sh')
  return {
    id,
    def: `<filter id="${id}" x="-20%" y="-20%" width="140%" height="160%"><feDropShadow dx="0" dy="${dy}" stdDeviation="${blur}" flood-color="${color}" flood-opacity="${opacity}"/></filter>`,
  }
}

/**
 * 도톰한 카드(사이트 카드처럼 아래로 6px 그림자). x,y = 왼쪽 위.
 * @example card({ x: 20, y: 20, w: 200, h: 120, fill: '#fff' })
 */
export function card({ x = 0, y = 0, w = 100, h = 60, r = RADIUS.lg, fill = PALETTE.surface, stroke = PALETTE.line, sw = 2, lip = 6, lipColor = PALETTE.shadow } = {}) {
  return (lip ? `<rect x="${R(x)}" y="${R(y + lip)}" width="${R(w)}" height="${R(h)}" rx="${R(r)}" fill="${lipColor}"/>` : '') +
    `<rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" rx="${R(r)}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}"` : ''}/>`
}

/** 반짝이 별(장식). x,y = 가운데 */
export function sparkle({ x = 0, y = 0, size = 16, color = PALETTE.sun } = {}) {
  const s = size / 16
  return `<path transform="translate(${R(x)} ${R(y)}) scale(${R(s)})" fill="${color}" d="M0 -8C1 -2 2 -1 8 0C2 1 1 2 0 8C-1 2 -2 1 -8 0C-2 -1 -1 -2 0 -8Z"/>`
}

// ───────────────────────────── 기호(글리프) ─────────────────────────────
// 24×24 격자에 그린 선 아이콘. 키보드 기호(⌘⇧⌥⌃…)도 글꼴에 기대지 않고 직접 그려서 어느 기기에서나 똑같아요.

const C = (cx, cy, r, extra = '') => `<circle cx="${cx}" cy="${cy}" r="${r}"${extra}/>`
const GLYPHS = {
  cmd: 'M9 6A3 3 0 1 0 6 9H18A3 3 0 1 0 15 6V18A3 3 0 1 0 18 15H6A3 3 0 1 0 9 18Z',
  shift: 'M12 3.5L20.5 12.2H16V20H8V12.2H3.5Z',
  capslock: 'M12 2.5L19.5 10.5H15.5V14.5H8.5V10.5H4.5Z M8.5 18H15.5V21H8.5Z', // ⇪ (짧은 화살표 + 아래 막대 — ⇧ shift와 구별)
  option: 'M3.5 6.5H9L15 17.5H20.5 M14 6.5H20.5',
  control: 'M5.5 15L12 8.5L18.5 15',
  delete: 'M8.5 5.5H20.5V18.5H8.5L3 12Z M11.5 9L16.5 15 M16.5 9L11.5 15',
  return: 'M19.5 5V13.5H5.5 M9.5 9.5L5.5 13.5L9.5 17.5',
  tab: 'M3.5 12H17.5 M13 7.5L17.5 12L13 16.5 M20.5 6V18',
  esc: 'M12 4A8 8 0 1 0 20 12 M14 4H20V10 M20 4L13 11',
  'arrow-left': 'M19 12H5 M11 6L5 12L11 18',
  'arrow-right': 'M5 12H19 M13 6L19 12L13 18',
  'arrow-up': 'M12 19V5 M6 11L12 5L18 11',
  'arrow-down': 'M12 5V19 M6 13L12 19L18 13',
  'tri-up': { fill: 'M12 6L19.5 17H4.5Z' },
  'tri-down': { fill: 'M12 18L19.5 7H4.5Z' },
  'tri-left': { fill: 'M6 12L17 4.5V19.5Z' },
  'tri-right': { fill: 'M18 12L7 4.5V19.5Z' },
  globe: `${C(12, 12, 8.5)}<ellipse cx="12" cy="12" rx="3.6" ry="8.5"/><path d="M3.5 12H20.5 M5.3 7.6H18.7 M5.3 16.4H18.7"/>`,
  apple: { fill: 'M16.4 12.7c0-2.3 1.9-3.4 2-3.5-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.1-2.8.9-3.5.9-.7 0-1.8-.8-3-.8-1.6 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.3.9-1.3 1.3-2.6 1.3-2.6-.1 0-2.5-1-2.5-3.8zM14.1 5.9c.6-.8 1.1-1.9 1-3-.9 0-2.1.6-2.7 1.4-.6.7-1.1 1.8-1 2.9 1 .1 2.1-.5 2.7-1.3z' },
  search: `${C(10.5, 10.5, 6)}<path d="M15 15L20 20"/>`,
  wifi: `<path d="M3.5 9.6A12 12 0 0 1 20.5 9.6 M6.7 12.9A7.4 7.4 0 0 1 17.3 12.9 M9.8 16.1A3.1 3.1 0 0 1 14.2 16.1"/>${C(12, 19, 1.3, ' fill="currentColor" stroke="none"')}`,
  battery: `<rect x="2.5" y="7" width="17" height="10" rx="2.6"/><rect x="4.6" y="9.1" width="10.5" height="5.8" rx="1.2" fill="currentColor" stroke="none"/><path d="M21.5 10.3V13.7"/>`,
  'control-center': `<rect x="3" y="4" width="18" height="7" rx="3.5"/>${C(16.5, 7.5, 1.9, ' fill="currentColor" stroke="none"')}<rect x="3" y="13" width="18" height="7" rx="3.5"/>${C(7.5, 16.5, 1.9, ' fill="currentColor" stroke="none"')}`,
  house: 'M4 11.2L12 4.2L20 11.2 M6.5 9.5V19.5H17.5V9.5 M10 19.5V14.5H14V19.5',
  desktop: `<rect x="3" y="4.5" width="18" height="12" rx="2"/><path d="M9 20H15 M12 16.5V20"/>`,
  doc: 'M7 3.5H14L18.5 8V20.5H7Z M14 3.5V8H18.5 M9.5 12H16 M9.5 15.5H16',
  download: `${C(12, 12, 8.5)}<path d="M12 7.5V16 M8.5 12.5L12 16L15.5 12.5"/>`,
  apps: 'M12 4L5.5 20 M12 4L18.5 20 M8.2 14H15.8',
  photo: `<rect x="3.5" y="5" width="17" height="14" rx="2.5"/>${C(9, 10, 1.8)}<path d="M5 17L10 12.5L13.5 15.5L16 13.5L20 17"/>`,
  music: { fill: 'M9.6 6.2L19 4V15.6A2.6 2.3 0 1 1 17.4 13.5V7.6L11.2 9V17.6A2.6 2.3 0 1 1 9.6 15.5Z' },
  film: `<rect x="3.5" y="5" width="17" height="14" rx="2"/><path d="M7.5 5V19 M16.5 5V19 M3.5 9.7H7.5 M3.5 14.3H7.5 M16.5 9.7H20.5 M16.5 14.3H20.5"/>`,
  cloud: 'M7 18.5H17.5A4 4 0 0 0 17.8 10.5A6 6 0 0 0 6.3 11.3A3.6 3.6 0 0 0 7 18.5Z',
  trash: 'M4.5 6.5H19.5 M9.5 6.5V4.5H14.5V6.5 M6.5 6.5L7.5 20H16.5L17.5 6.5 M10 10V16.5 M14 10V16.5',
  users: `${C(9, 8.5, 3.2)}<path d="M3.5 19C3.5 15.5 6 13.5 9 13.5S14.5 15.5 14.5 19"/>${C(16.6, 9.4, 2.5)}<path d="M15.8 13.6C18.6 13.5 20.5 15.5 20.5 18.6"/>`,
  user: `${C(12, 8.5, 3.6)}<path d="M5 20C5 16 8 14 12 14S19 16 19 20"/>`,
  clock: `${C(12, 12, 8.5)}<path d="M12 7V12L15.5 14"/>`,
  lock: `<rect x="5" y="10.5" width="14" height="10" rx="2.2"/><path d="M8 10.5V7.8A4 4 0 0 1 16 7.8V10.5"/>`,
  shield: 'M12 3L19.5 6V11.5C19.5 16 16.5 19.5 12 21C7.5 19.5 4.5 16 4.5 11.5V6Z',
  warning: `<path d="M12 3.8L21 19.5H3Z M12 9.5V14"/>${C(12, 16.9, 1.1, ' fill="currentColor" stroke="none"')}`,
  info: `${C(12, 12, 8.5)}<path d="M12 11V16.5"/>${C(12, 7.8, 1.1, ' fill="currentColor" stroke="none"')}`,
  question: `${C(12, 12, 8.5)}<path d="M9.4 9.6A2.7 2.7 0 1 1 13.2 12C12.4 12.5 12 13 12 14"/>${C(12, 16.9, 1.1, ' fill="currentColor" stroke="none"')}`,
  bulb: 'M9 17.5H15 M10 20.5H14 M12 3.5A5.6 5.6 0 0 0 8.6 13.6C9.3 14.3 9.5 15 9.5 16H14.5C14.5 15 14.7 14.3 15.4 13.6A5.6 5.6 0 0 0 12 3.5Z',
  star: { fill: 'M12 3.2L14.6 8.6L20.5 9.4L16.2 13.5L17.3 19.4L12 16.6L6.7 19.4L7.8 13.5L3.5 9.4L9.4 8.6Z' },
  heart: { fill: 'M12 20.3C6.2 16.3 3.2 13 3.2 9.4A4.4 4.4 0 0 1 12 7.3A4.4 4.4 0 0 1 20.8 9.4C20.8 13 17.8 16.3 12 20.3Z' },
  sparkle: { fill: 'M12 2.5C12.8 8 16 11.2 21.5 12C16 12.8 12.8 16 12 21.5C11.2 16 8 12.8 2.5 12C8 11.2 11.2 8 12 2.5Z' },
  check: 'M5 12.5L10 17.5L19.5 7',
  cross: 'M6 6L18 18 M18 6L6 18',
  plus: 'M12 5V19 M5 12H19',
  minus: 'M5 12H19',
  'chevron-left': 'M14.5 6L8.5 12L14.5 18',
  'chevron-right': 'M9.5 6L15.5 12L9.5 18',
  'chevron-up': 'M6 14.5L12 8.5L18 14.5',
  'chevron-down': 'M6 9.5L12 15.5L18 9.5',
  folder: 'M3.5 7A2 2 0 0 1 5.5 5H9.5L11.5 7H18.5A2 2 0 0 1 20.5 9V17A2 2 0 0 1 18.5 19H5.5A2 2 0 0 1 3.5 17Z',
  file: 'M7 3.5H14L18.5 8V20.5H7Z M14 3.5V8H18.5',
  hd: `<rect x="3" y="7" width="18" height="10" rx="2.5"/>${C(17, 12, 1.3, ' fill="currentColor" stroke="none"')}<path d="M6.5 12H12"/>`,
  books: 'M5 4.5H8.5V19.5H5Z M10 4.5H13.5V19.5H10Z M15 5.6L18.3 4.7L21 18.7L17.7 19.6Z',
  speaker: 'M4 9.5H8L12.5 5.5V18.5L8 14.5H4Z M16 9A4 4 0 0 1 16 15 M18.5 6.5A7.5 7.5 0 0 1 18.5 17.5',
  camera: `<rect x="3" y="7" width="18" height="12.5" rx="2.5"/><path d="M8.5 7L10 4.5H14L15.5 7"/>${C(12, 13, 3.4)}`,
  touchid: 'M7.6 18.8C6.1 17 5.2 14.8 5.2 12.4A6.8 6.8 0 0 1 18.8 12.4 M12 8.6A3.8 3.8 0 0 0 8.2 12.4C8.2 15.4 9.2 17.8 10.7 19.8 M12 12.2C12 15 12.9 17.5 14.6 19.5 M15.8 12.4C15.8 14.4 16.3 16.2 17.2 17.8 M8.6 4.8A8.6 8.6 0 0 1 17.2 6',
  gear: '',
  link: 'M10 14L14 10 M8.6 11.2L6.8 13A3.5 3.5 0 0 0 11.8 18L13.5 16.2 M10.5 7.8L12.2 6A3.5 3.5 0 0 1 17.2 11L15.4 12.8',
  eye: `<path d="M2.5 12C5 7.5 8.3 5.5 12 5.5S19 7.5 21.5 12C19 16.5 15.7 18.5 12 18.5S5 16.5 2.5 12Z"/>${C(12, 12, 3)}`,
  play: { fill: 'M8 5.5L19 12L8 18.5Z' },
  pointer: { fill: 'M5.5 3L18.5 13.6L12.6 14.3L16 21L13.4 22.2L10 15.4L5.5 19.5Z' },
}
GLYPHS.gear = (() => {
  // 톱니 12개짜리 바퀴를 계산으로 만들어요
  let d = ''
  const teeth = 10
  for (let i = 0; i < teeth * 2; i++) {
    const a0 = (Math.PI * 2 * i) / (teeth * 2)
    const a1 = (Math.PI * 2 * (i + 1)) / (teeth * 2)
    const r = i % 2 ? 7 : 9.3
    const p0 = [12 + Math.cos(a0) * r, 12 + Math.sin(a0) * r]
    const p1 = [12 + Math.cos(a1) * r, 12 + Math.sin(a1) * r]
    d += `${i ? 'L' : 'M'}${R(p0[0])} ${R(p0[1])}L${R(p1[0])} ${R(p1[1])}`
  }
  return `<path d="${d}Z"/>${C(12, 12, 3.2)}`
})()

/** 키보드 기호 문자 → 글리프 이름 */
export const KEY_GLYPH = Object.freeze({
  '⌘': 'cmd', '⇧': 'shift', '⇪': 'capslock', '⌥': 'option', '⌃': 'control', '⌫': 'delete', '⏎': 'return', '↩': 'return',
  '⇥': 'tab', '⎋': 'esc', '🌐': 'globe', '←': 'arrow-left', '→': 'arrow-right', '↑': 'arrow-up', '↓': 'arrow-down',
  '▲': 'tri-up', '▼': 'tri-down', '◀': 'tri-left', '▶': 'tri-right', '': 'apple',
})

/** 글리프 이름 목록 */
export const ICON_NAMES = Object.freeze(Object.keys(GLYPHS))

/**
 * 선 아이콘 하나 (24×24 격자). x,y = 가운데.
 * @param {string} name ICON_NAMES 중 하나 또는 키 기호('⌘' 등)
 * @param {{ x?: number, y?: number, size?: number, color?: string, sw?: number }} [o] sw는 24격자 기준 선 굵기
 * @example icon('cmd', { x: 40, y: 40, size: 28, color: '#fff' })
 */
export function icon(name, { x = 0, y = 0, size = 24, color = PALETTE.ink, sw = 2 } = {}) {
  const g = GLYPHS[name] ?? GLYPHS[KEY_GLYPH[name]]
  if (g === undefined) return ''
  const s = size / 24
  const head = `<g transform="translate(${R(x - size / 2)} ${R(y - size / 2)}) scale(${R(s * 1000) / 1000})" color="${color}"`
  if (typeof g === 'object') return `${head} fill="${color}"><path d="${g.fill}"/></g>`
  const inner = g.startsWith('<') ? g : `<path d="${g}"/>`
  return `${head} fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${inner}</g>`
}

// ───────────────────────────── 라벨 · 말풍선 · 화살표 ─────────────────────────────

/**
 * 알약 모양 라벨. x,y = 가운데.
 * @param {{ x?: number, y?: number, text: string, size?: number, fill?: string, color?: string, stroke?: string,
 *   sw?: number, padX?: number, h?: number, weight?: number, mono?: boolean, lip?: boolean, icon?: string, r?: number }} o
 * @example pill({ x: 320, y: 30, text: '메뉴 막대', fill: PALETTE.brand, color: '#fff' })
 */
export function pill(o = {}) {
  const { x = 0, y = 0, text: t = '', size = TYPE.caption, fill = PALETTE.surface, color = PALETTE.ink, stroke = null, sw = 2,
    weight = 700, mono = false, lip = false, icon: ic = null } = o
  const m = pill.measure(o)
  const left = x - m.w / 2
  const top = y - m.h / 2
  const r = o.r ?? m.h / 2
  let s = ''
  if (lip) s += `<rect x="${R(left)}" y="${R(top + 3)}" width="${R(m.w)}" height="${R(m.h)}" rx="${R(r)}" fill="${PALETTE.shadow}"/>`
  s += `<rect x="${R(left)}" y="${R(top)}" width="${R(m.w)}" height="${R(m.h)}" rx="${R(r)}" fill="${fill}"${stroke ? ` stroke="${stroke}" stroke-width="${sw}"` : ''}/>`
  const tx = ic ? x + (size * 1.4) / 2 : x
  if (ic) s += icon(ic, { x: left + m.padX + size * 0.5, y, size: size * 1.05, color, sw: 2.4 })
  s += text(t, { x: tx, y, size, weight, fill: color, mono, valign: 'middle' })
  return s
}
/** pill 크기 미리 재기 → { w, h, padX } */
pill.measure = ({ text: t = '', size = TYPE.caption, padX, h, weight = 700, mono = false, icon: ic = null } = {}) => {
  const ph = h ?? Math.round(size * 1.85)
  const px = padX ?? size * 0.75
  return { w: textWidth(t, size, { mono, weight }) + px * 2 + (ic ? size * 1.4 : 0), h: ph, padX: px }
}

/**
 * 숫자 동그라미(순서 표시). x,y = 가운데.
 * @example numberBubble({ x: 30, y: 30, n: 1 })
 */
export function numberBubble({ x = 0, y = 0, n = 1, r = 14, color = PALETTE.brand, ink = '#fff', ring = true } = {}) {
  return (ring ? `<circle cx="${R(x)}" cy="${R(y + 2)}" r="${R(r)}" fill="${shade(color, -0.3)}"/>` : '') +
    `<circle cx="${R(x)}" cy="${R(y)}" r="${R(r)}" fill="${color}"/>` +
    text(String(n), { x, y, size: r * 1.15, weight: 800, fill: ink, valign: 'middle' })
}

/** 배지(작은 알약, 진한 색 바탕 흰 글자). x,y = 가운데 */
export function badge({ x = 0, y = 0, text: t = '', color = PALETTE.brand, size = TYPE.small, ink = '#fff' } = {}) {
  return pill({ x, y, text: t, size, fill: color, color: ink, lip: false, weight: 800 })
}

function vec(a, b) { return [b[0] - a[0], b[1] - a[1]] }
function len(v) { return Math.hypot(v[0], v[1]) || 1 }
function norm(v) { const l = len(v); return [v[0] / l, v[1] / l] }

function arrowHead(tip, dir, size, color) {
  const [dx, dy] = norm(dir)
  const px = -dy
  const py = dx
  const back = [tip[0] - dx * size, tip[1] - dy * size]
  const p1 = [back[0] + px * size * 0.62, back[1] + py * size * 0.62]
  const p2 = [back[0] - px * size * 0.62, back[1] - py * size * 0.62]
  return `<path d="M${R(tip[0])} ${R(tip[1])}L${R(p1[0])} ${R(p1[1])}Q${R(back[0] + dx * size * 0.25)} ${R(back[1] + dy * size * 0.25)} ${R(p2[0])} ${R(p2[1])}Z" fill="${color}" stroke="${color}" stroke-width="1.5" stroke-linejoin="round"/>`
}

/**
 * 화살표 (직선 또는 휜 선, 끝에 머리). 라벨은 가운데에 알약으로.
 * @param {{ from: [number, number], to: [number, number], label?: string, curve?: number, dashed?: boolean,
 *   color?: string, width?: number, head?: 'end'|'both'|'none', labelSize?: number, labelFill?: string, labelColor?: string }} o
 *   curve: 휘는 정도(px). 양수면 진행 방향의 왼쪽으로 불룩.
 * @example arrow({ from: [100, 200], to: [300, 200], curve: -40, label: '이동' })
 */
export function arrow(o = {}) {
  const { from = [0, 0], to = [100, 0], label = '', curve = 0, dashed = false, color = PALETTE.inkSoft, width = STROKE.arrow,
    head = 'end', labelSize = TYPE.caption, labelFill = PALETTE.surface, labelColor = null } = o
  const d = vec(from, to)
  const [nx, ny] = norm(d)
  const mid = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2]
  const ctrl = [mid[0] + ny * curve, mid[1] - nx * curve]
  const hs = Math.max(9, width * 3.4)
  const endDir = curve ? vec(ctrl, to) : d
  const startDir = curve ? vec(ctrl, from) : [-d[0], -d[1]]
  const e = norm(endDir)
  const sd = norm(startDir)
  const end = head === 'none' ? to : [to[0] - e[0] * hs * 0.7, to[1] - e[1] * hs * 0.7]
  const start = head === 'both' ? [from[0] - sd[0] * hs * 0.7, from[1] - sd[1] * hs * 0.7] : from
  const path = curve
    ? `M${R(start[0])} ${R(start[1])}Q${R(ctrl[0])} ${R(ctrl[1])} ${R(end[0])} ${R(end[1])}`
    : `M${R(start[0])} ${R(start[1])}L${R(end[0])} ${R(end[1])}`
  let s = `<path d="${path}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round"${dashed ? ` stroke-dasharray="${R(width * 2.4)} ${R(width * 2.2)}"` : ''}/>`
  if (head !== 'none') s += arrowHead(to, endDir, hs, color)
  if (head === 'both') s += arrowHead(from, startDir, hs, color)
  if (label) {
    const lp = curve ? [0.25 * from[0] + 0.5 * ctrl[0] + 0.25 * to[0], 0.25 * from[1] + 0.5 * ctrl[1] + 0.25 * to[1]] : mid
    s += pill({ x: lp[0], y: lp[1], text: label, size: labelSize, fill: labelFill, color: labelColor ?? color, stroke: color, sw: 2 })
  }
  return s
}

/**
 * 이름표 + 가리키는 선. 라벨 가운데 (x,y), 선 끝 to에 작은 점.
 * @param {{ x: number, y: number, text: string, to: [number, number], color?: string, size?: number,
 *   active?: boolean, fill?: string, dot?: boolean }} o  active=true면 보라 강조
 * @example callout({ x: 90, y: 60, text: '카메라', to: [320, 52] })
 */
export function callout(o = {}) {
  const { x = 0, y = 0, text: t = '', to = null, size = TYPE.caption, active = false, dot = true } = o
  const color = o.color ?? (active ? PALETTE.brand : PALETTE.ink)
  const fill = o.fill ?? (active ? PALETTE.brand : PALETTE.surface)
  const ink = active ? '#fff' : PALETTE.ink
  const m = pill.measure({ text: t, size })
  let line = ''
  if (to) {
    // 라벨 상자 가장자리에서 출발
    const hw = m.w / 2
    const hh = m.h / 2
    const dx = to[0] - x
    const dy = to[1] - y
    const k = Math.min(Math.abs(dx) > 0.01 ? hw / Math.abs(dx) : Infinity, Math.abs(dy) > 0.01 ? hh / Math.abs(dy) : Infinity, 1)
    const sx = x + dx * k
    const sy = y + dy * k
    const lc = active ? PALETTE.brand : PALETTE.inkSoft
    line = `<path d="M${R(sx)} ${R(sy)}L${R(to[0])} ${R(to[1])}" stroke="${lc}" stroke-width="2.2" stroke-linecap="round"${active ? '' : ' stroke-dasharray="1 0"'}/>`
    if (dot) line += `<circle cx="${R(to[0])}" cy="${R(to[1])}" r="5.5" fill="#fff" stroke="${lc}" stroke-width="2.6"/><circle cx="${R(to[0])}" cy="${R(to[1])}" r="2" fill="${lc}"/>`
  }
  return `<g class="callout">${line}${pill({ x, y, text: t, size, fill, color: ink, stroke: active ? null : alpha(PALETTE.ink, 0.14), sw: 1.5, lip: true })}</g>`
}

function bubblePath(x, y, w, h, r, side, at, tl, tw) {
  // at: 꼬리 위치(해당 변 위의 좌표), tl: 꼬리 길이, tw: 꼬리 밑변 폭
  const P = (a, b) => `${R(a)} ${R(b)}`
  let d = `M${P(x + r, y)}`
  if (side === 'top') d += `H${R(at - tw / 2)}L${P(at, y - tl)}L${P(at + tw / 2, y)}`
  d += `H${R(x + w - r)}Q${P(x + w, y)} ${P(x + w, y + r)}`
  if (side === 'right') d += `V${R(at - tw / 2)}L${P(x + w + tl, at)}L${P(x + w, at + tw / 2)}`
  d += `V${R(y + h - r)}Q${P(x + w, y + h)} ${P(x + w - r, y + h)}`
  if (side === 'bottom') d += `H${R(at + tw / 2)}L${P(at, y + h + tl)}L${P(at - tw / 2, y + h)}`
  d += `H${R(x + r)}Q${P(x, y + h)} ${P(x, y + h - r)}`
  if (side === 'left') d += `V${R(at + tw / 2)}L${P(x - tl, at)}L${P(x, at - tw / 2)}`
  d += `V${R(y + r)}Q${P(x, y)} ${P(x + r, y)}Z`
  return d
}

/**
 * 말풍선 (글자 자동 줄바꿈, 높이 자동). x,y = 왼쪽 위.
 * @param {{ x?: number, y?: number, w?: number, text: string, tail?: 'left'|'right'|'top'|'bottom'|'bottom-left'|'bottom-right'|'none',
 *   tailAt?: number, size?: number, fill?: string, stroke?: string, color?: string, align?: 'start'|'middle' }} o
 *   tailAt: 꼬리 위치(그 변을 따라 0~1, 기본 0.5. bottom-left=0.2, bottom-right=0.8)
 * @example speechBubble({ x: 160, y: 20, w: 260, text: '여기가 집 폴더예요!', tail: 'left' })
 */
export function speechBubble(o = {}) {
  const { x = 0, y = 0, w = 240, text: t = '', size = TYPE.body, fill = PALETTE.surface, stroke = PALETTE.lineStrong, color = PALETTE.ink, align = 'middle', weight = 700 } = o
  let tail = o.tail ?? 'bottom'
  let tailAt = o.tailAt
  if (tail === 'bottom-left') { tail = 'bottom'; tailAt ??= 0.22 }
  if (tail === 'bottom-right') { tail = 'bottom'; tailAt ??= 0.78 }
  tailAt ??= 0.5
  const m = speechBubble.measure(o)
  const h = m.h
  const r = Math.min(18, h / 2)
  const along = tail === 'left' || tail === 'right' ? y + h * tailAt : x + w * tailAt
  const tl = size * 0.75
  const tw = size * 0.95
  const d = bubblePath(x, y, w, h, r, tail === 'none' ? '' : tail, along, tl, tw)
  const tx = align === 'start' ? x + m.padX : x + w / 2
  return `<path d="${d}" transform="translate(0 3)" fill="${PALETTE.shadow}"/>` +
    `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="2" stroke-linejoin="round"/>` +
    textLines(m.lines, { x: tx, y: y + m.padY + size * 0.86, size, weight, fill: color, anchor: align === 'start' ? 'start' : 'middle', lineHeight: 1.35 })
}
/** speechBubble 크기 미리 재기 → { h, lines, padX, padY } */
speechBubble.measure = ({ w = 240, text: t = '', size = TYPE.body, weight = 700 } = {}) => {
  const padX = size * 0.8
  const padY = size * 0.6
  const lines = wrapText(t, w - padX * 2, size, { weight })
  return { h: padY * 2 + size * (1 + (lines.length - 1) * 1.35) + size * 0.12, lines, padX, padY }
}

// ───────────────────────────── 깜빡이 ─────────────────────────────

/**
 * 깜빡이(마스코트)를 그림 안에 넣기. x = 가운데, y = 발 아래 땅.
 * @param {{ x?: number, y?: number, size?: number, mood?: 'happy'|'think'|'wow'|'oops'|'cheer'|'sleep' }} o size = 폭
 * @example mascot({ x: 560, y: 380, size: 90, mood: 'wow' })
 */
export function mascot({ x = 0, y = 0, size = 80, mood = 'happy' } = {}) {
  // 안쪽 <svg>가 아니라 <g>로 넣어요: 사이트 CSS(.story-art svg { width:100% })가 안쪽 svg까지 늘리지 않게.
  const raw = mascotSvg({ mood, size: 120 })
  const cls = (/class="([^"]*)"/.exec(raw)?.[1] ?? 'mascot').trim().replace(/\s+/g, ' ')
  const inner = raw.replace(/^<svg[^>]*>/, '').replace(/<\/svg>\s*$/, '')
  const k = size / 120
  const top = y - size * (131 / 120)
  return `<g class="${esc(cls)}" transform="translate(${R(x - size / 2)} ${R(top)}) scale(${R(k * 1000) / 1000})">${inner}</g>`
}

// ───────────────────────────── 폴더 · 파일 · 앱 아이콘 ─────────────────────────────

/** 표준 폴더 영어 이름 → Finder 한국어 이름 */
export const LOCALIZED = Object.freeze({
  Desktop: '데스크탑', Documents: '문서', Downloads: '다운로드', Pictures: '사진', Music: '음악', Movies: '동영상',
  Public: '공용', Library: '라이브러리', Applications: '응용 프로그램', Users: '사용자', System: '시스템',
})

const FOLDER_GLYPH = {
  Desktop: 'desktop', 데스크탑: 'desktop', Documents: 'doc', 문서: 'doc', Downloads: 'download', 다운로드: 'download',
  Pictures: 'photo', 사진: 'photo', Music: 'music', 음악: 'music', Movies: 'film', 동영상: 'film', Applications: 'apps',
  '응용 프로그램': 'apps', Users: 'users', 사용자: 'users', Public: 'users', 공용: 'users', Library: 'books', 라이브러리: 'books',
}
/** 폴더 이름에 어울리는 앞면 무늬(글리프) 이름. 없으면 null */
export function folderGlyphFor(name) {
  return FOLDER_GLYPH[String(name ?? '').replace(/\/$/, '')] ?? null
}

function labelBlockH({ label, sublabel, size, labelSize }) {
  const fs = labelSize ?? Math.max(12, Math.min(20, size * 0.24))
  return (label ? fs * 1.35 : 0) + (sublabel ? Math.max(11, fs * 0.78) * 1.25 : 0)
}

function iconLabel({ x, top, label, sublabel, size, labelSize, maxWidth, selected, color = PALETTE.ink, dim, halo = null }) {
  if (!label && !sublabel) return ''
  const fs = labelSize ?? Math.max(12, Math.min(20, size * 0.24))
  const mw = maxWidth ?? Math.max(size * 1.5, 60)
  let s = ''
  if (label) {
    const f = fitText(label, mw - (selected ? fs * 0.9 : 0), fs, { minSize: Math.min(fs, 11), weight: 700 })
    const y = top + f.size * 1.05
    if (selected) {
      const tw = textWidth(f.text, f.size) + f.size * 0.9
      s += `<rect x="${R(x - tw / 2)}" y="${R(y - f.size * 1.02)}" width="${R(tw)}" height="${R(f.size * 1.42)}" rx="${R(f.size * 0.4)}" fill="${PALETTE.selectBlue}"/>`
    }
    s += text(f.text, { x, y, size: f.size, weight: 700, fill: selected ? '#fff' : color, opacity: dim ? 0.6 : 1, halo: selected ? null : halo })
    top = y + f.size * 0.3
  }
  if (sublabel) {
    const ss = Math.max(11, fs * 0.78)
    s += text(sublabel, { x, y: top + ss * 1.1, size: ss, weight: 600, fill: PALETTE.inkFaint, maxWidth: mw, minSize: 10, mono: /^[\x20-\x7e]+$/.test(sublabel) })
  }
  return s
}

function highlightRing(x, y, w, h, color) {
  const c = color === true || !color ? PALETTE.brand : color
  return `<rect x="${R(x - w / 2)}" y="${R(y - h / 2)}" width="${R(w)}" height="${R(h)}" rx="${R(Math.min(w, h) * 0.22)}" fill="${alpha(c, 0.13)}" stroke="${c}" stroke-width="${STROKE.highlight}"/>`
}

/** 아이콘 + 라벨을 함께 감싸는 강조 테 (iconTop~라벨 아래까지) */
function itemRing(o, iconTop, labelTop) {
  const { x, size, label, sublabel, labelSize, labelMax, highlight } = o
  const lh = labelBlockH({ label, sublabel, size, labelSize })
  const fs = labelSize ?? Math.max(12, Math.min(20, size * 0.24))
  const lw = label ? Math.min(textWidth(label, fs), labelMax ?? Math.max(size * 1.5, 60)) + 14 : 0
  const w = Math.max(size * 1.25, lw)
  const top = iconTop - size * 0.12
  const bottom = (label || sublabel ? labelTop + lh : iconTop + size) + size * 0.1
  return highlightRing(x, (top + bottom) / 2, w, bottom - top, highlight)
}

function selectBox(x, y, size) {
  const b = size * 1.18
  return `<rect x="${R(x - b / 2)}" y="${R(y - b / 2)}" width="${R(b)}" height="${R(b)}" rx="${R(size * 0.16)}" fill="${alpha(PALETTE.ink, 0.1)}"/>`
}

/**
 * Finder 모양 폴더 (macOS 하늘색 폴더 = 방). x,y = 아이콘 가운데, 라벨은 아래에.
 * @param {{ x?: number, y?: number, size?: number, color?: string, label?: string, sublabel?: string, open?: boolean,
 *   highlight?: boolean|string, selected?: boolean, glyph?: string|null|'auto', dim?: boolean, labelSize?: number, labelMax?: number }} o
 *   glyph: 앞면 무늬(ICON_NAMES). 'auto'면 label/sublabel 이름(문서→doc 등)으로 골라요. selected = Finder 선택 모양(파란 이름표).
 * @example folderIcon({ x: 120, y: 100, size: 96, label: '문서', sublabel: 'Documents', glyph: 'auto' })
 */
export function folderIcon(o = {}) {
  const { x = 0, y = 0, size = 64, color = PALETTE.folder, label = '', sublabel = '', open = false, highlight = false,
    selected = false, dim = false, labelSize, labelMax, labelColor } = o
  let glyph = o.glyph ?? null
  if (glyph === 'auto') glyph = folderGlyphFor(sublabel) ?? folderGlyphFor(label)
  const k = size / 100
  const std = color === PALETTE.folder
  const back = std ? PALETTE.folderBack : shade(color, -0.1)
  const edge = std ? PALETTE.folderEdge : shade(color, -0.3)
  const light = shade(color, 0.45)
  const sw = R(Math.max(1.3, size * 0.022) / k)
  let g = `<path d="M-42 -39H-15Q-10 -39 -7 -35.5L-3.5 -31H42Q50 -31 50 -23V31Q50 39 42 39H-42Q-50 39 -50 31V-31Q-50 -39 -42 -39Z" fill="${back}" stroke="${edge}" stroke-width="${sw}" stroke-linejoin="round"/>`
  if (open) {
    g += `<rect x="-38" y="-30" width="70" height="44" rx="3" fill="#fff" stroke="${PALETTE.paperEdge}" stroke-width="${R(sw * 0.7)}" transform="rotate(-6)"/>`
    g += `<rect x="-30" y="-26" width="70" height="44" rx="3" fill="#fff" stroke="${PALETTE.paperEdge}" stroke-width="${R(sw * 0.7)}" transform="rotate(5)"/>`
    g += `<path d="M-55 -6H55Q60 -6 59 -1L52.5 33Q51.3 39 45 39H-45Q-51.3 39 -52.5 33L-59 -1Q-60 -6 -55 -6Z" fill="${color}" stroke="${edge}" stroke-width="${sw}" stroke-linejoin="round"/>`
    g += `<path d="M-52 -1.5H52" stroke="${light}" stroke-width="${R(sw * 1.3)}" stroke-linecap="round"/>`
  } else {
    // macOS 폴더처럼: 뒷면(탭) 위에 앞면이 살짝 아래로 겹쳐요(종이는 안 보여요)
    g += `<rect x="-50" y="-22" width="100" height="61" rx="8" fill="${color}" stroke="${edge}" stroke-width="${sw}"/>`
    g += `<path d="M-44 -17.5H44" stroke="${light}" stroke-width="${R(sw * 1.4)}" stroke-linecap="round"/>`
  }
  if (glyph) g += icon(glyph, { x: 0, y: open ? 17 : 10, size: 34, color: std ? PALETTE.folderGlyph : shade(color, -0.3), sw: 2.4 })
  let s = ''
  if (highlight) s += itemRing(o, y - size * 0.4, y + size * 0.42)
  if (selected) s += selectBox(x, y, size)
  s += `<g transform="translate(${R(x)} ${R(y)}) scale(${R(k * 1000) / 1000})"${dim ? ' opacity="0.5"' : ''}>${g}</g>`
  s += iconLabel({ x, top: y + size * 0.42, label, sublabel, size, labelSize, maxWidth: labelMax, selected, color: labelColor, dim, halo: o.labelHalo })
  return s
}

/**
 * 파일 종류(확장자)별 색·한국어 이름·분류. fileType('사진.JPG') 처럼 이름을 넣어도 돼요.
 * kind: text | doc | image | audio | video | code | archive | app | unknown
 */
export const FILE_TYPES = Object.freeze({
  txt: { color: '#64748B', kind: 'text', ko: '글 문서' },
  md: { color: '#334155', kind: 'text', ko: '마크다운 글' },
  rtf: { color: '#2D9CDB', kind: 'text', ko: '서식 있는 글' },
  pdf: { color: '#E5484D', kind: 'doc', ko: 'PDF 문서' },
  png: { color: '#1FB57A', kind: 'image', ko: '그림' },
  jpg: { color: '#0FA3A3', kind: 'image', ko: '사진' },
  jpeg: { color: '#0FA3A3', kind: 'image', ko: '사진' },
  gif: { color: '#A855F7', kind: 'image', ko: '움직이는 그림' },
  heic: { color: '#0FA3A3', kind: 'image', ko: '사진' },
  mp3: { color: '#FF4F8B', kind: 'audio', ko: '노래' },
  wav: { color: '#E8508A', kind: 'audio', ko: '소리' },
  m4a: { color: '#FF4F8B', kind: 'audio', ko: '소리' },
  mp4: { color: '#7C5CFF', kind: 'video', ko: '영상' },
  mov: { color: '#5B5BF7', kind: 'video', ko: '동영상' },
  html: { color: '#F2711C', kind: 'code', ko: '웹페이지' },
  css: { color: '#2D7FF9', kind: 'code', ko: '웹 꾸미기' },
  js: { color: '#E0A800', kind: 'code', ko: '자바스크립트' },
  py: { color: '#3B78C2', kind: 'code', ko: '파이썬' },
  zip: { color: '#9A6B4A', kind: 'archive', ko: '압축 파일' },
  app: { color: '#5B5BF7', kind: 'app', ko: '앱' },
  unknown: { color: '#9AA0AE', kind: 'unknown', ko: '알 수 없는 파일' },
})

/** 확장자나 파일 이름 → { ext, color, kind, ko } */
export function fileType(extOrName) {
  let e = String(extOrName ?? '').toLowerCase()
  if (e.includes('.')) e = e.slice(e.lastIndexOf('.') + 1)
  const t = FILE_TYPES[e]
  return { ext: t ? e : e || 'unknown', ...(t ?? FILE_TYPES.unknown) }
}

function fileGlyph(kind, ext, color) {
  switch (kind) {
    case 'text':
      if (ext === 'md') return `<text x="0" y="-6" font-size="30" font-weight="800" fill="${color}" text-anchor="middle" font-family="${MONO}">M↓</text>`
      return [-34, -25, -16, -7].map((yy, i) => `<path d="M-24 ${yy}H${[22, 16, 22, 8][i]}" stroke="${i === 0 && ext === 'rtf' ? color : PALETTE.paperLine}" stroke-width="4.5" stroke-linecap="round"/>`).join('')
    case 'doc':
      return `<rect x="-24" y="-38" width="30" height="14" rx="3" fill="${color}"/>` + [-16, -7].map((yy, i) => `<path d="M-24 ${yy}H${[22, 12][i]}" stroke="${PALETTE.paperLine}" stroke-width="4.5" stroke-linecap="round"/>`).join('')
    case 'image':
      return `<rect x="-25" y="-38" width="50" height="38" rx="5" fill="#CDEBFF"/>` +
        `<circle cx="12" cy="-27" r="5.5" fill="${PALETTE.sun}"/>` +
        `<path d="M-25 -6L-10 -22L1 -11L9 -18L25 -4V-5Q25 0 20 0H-20Q-25 0 -25 -5Z" fill="${color}"/>` +
        (ext === 'gif' ? `<path d="M-6 -24l8 5l-8 5Z" fill="#fff" opacity=".9"/>` : '')
    case 'audio':
      return `<g transform="translate(-19 -42) scale(1.6)" fill="${color}"><path d="${GLYPHS.music.fill}"/></g>`
    case 'video':
      return `<rect x="-24" y="-38" width="48" height="36" rx="6" fill="${color}"/><path d="M-5 -28L9 -20L-5 -12Z" fill="#fff"/>` +
        `<path d="M-24 -31H-18 M-24 -20H-18 M-24 -9H-18 M18 -31H24 M18 -20H24 M18 -9H24" stroke="#fff" stroke-width="2.6" opacity=".55"/>`
    case 'code': {
      const g = { html: '</>', css: '{ }', js: 'JS', py: 'Py' }[ext] ?? '</>'
      return `<text x="0" y="-9" font-size="${g.length > 2 ? 24 : 26}" font-weight="800" fill="${color}" text-anchor="middle" font-family="${MONO}">${esc(g)}</text>`
    }
    case 'archive':
      return [-40, -32, -24, -16, -8].map((yy, i) => `<rect x="${i % 2 ? -1 : -7}" y="${yy}" width="8" height="6" rx="1.5" fill="${color}"/>`).join('') +
        `<rect x="-7" y="-4" width="14" height="10" rx="3" fill="none" stroke="${color}" stroke-width="3"/>`
    default:
      return `<text x="0" y="-8" font-size="34" font-weight="800" fill="${color}" text-anchor="middle">?</text>`
  }
}

/**
 * 문서 모양 파일 아이콘 (오른쪽 위 접힌 모서리 + 확장자 색 띠). ext='app'이면 둥근 앱 아이콘.
 * @param {{ x?: number, y?: number, size?: number, ext?: string, label?: string, sublabel?: string, highlight?: boolean|string,
 *   selected?: boolean, dim?: boolean, app?: string, labelSize?: number, labelMax?: number, showExt?: boolean }} o
 *   app: ext가 'app'일 때 appIcon 종류(예: 'safari'). showExt=false면 아래 띠 글자를 숨겨요.
 * @example fileIcon({ x: 300, y: 120, size: 80, ext: 'png', label: '고양이.png' })
 */
export function fileIcon(o = {}) {
  const { x = 0, y = 0, size = 64, label = '', sublabel = '', highlight = false, selected = false, dim = false, labelSize, labelMax, showExt = true, labelColor } = o
  const ft = fileType(o.ext ?? label)
  if (ft.kind === 'app') {
    let s = ''
    if (highlight) s += itemRing(o, y - size * 0.43, y + size * 0.44)
    if (selected) s += selectBox(x, y, size)
    s += appIcon({ x, y, size: size * 0.86, kind: o.app ?? 'generic' })
    return s + iconLabel({ x, top: y + size * 0.44, label, sublabel, size, labelSize, maxWidth: labelMax, selected, color: labelColor, dim, halo: o.labelHalo })
  }
  const k = size / 100
  const sw = R(Math.max(1.3, size * 0.022) / k)
  const ext = ft.ext.length > 4 ? ft.ext.slice(0, 4) : ft.ext
  let g = `<path d="M-30 -48H13L37 -24V42Q37 48 31 48H-30Q-36 48 -36 42V-42Q-36 -48 -30 -48Z" fill="#fff" stroke="${PALETTE.paperEdge}" stroke-width="${sw}" stroke-linejoin="round"/>`
  g += `<path d="M13 -48V-30Q13 -24 19 -24H37Z" fill="${PALETTE.aluLight}" stroke="${PALETTE.paperEdge}" stroke-width="${sw}" stroke-linejoin="round"/>`
  g += `<g transform="translate(0 4)">${fileGlyph(ft.kind, ft.ext, ft.color)}</g>`
  if (showExt) {
    g += `<rect x="-41" y="13" width="82" height="24" rx="7" fill="${ft.color}"/>`
    g += `<text x="0" y="31" font-size="${ext.length > 3 ? 16 : 18}" font-weight="800" fill="#fff" text-anchor="middle" letter-spacing="1">${esc(ext.toUpperCase())}</text>`
  }
  let s = ''
  if (highlight) s += itemRing(o, y - size * 0.48, y + size * 0.5)
  if (selected) s += selectBox(x, y, size)
  s += `<g transform="translate(${R(x)} ${R(y)}) scale(${R(k * 1000) / 1000})"${dim ? ' opacity="0.5"' : ''}>${g}</g>`
  return s + iconLabel({ x, top: y + size * 0.5, label, sublabel, size, labelSize, maxWidth: labelMax, selected, color: labelColor, dim, halo: o.labelHalo })
}

/**
 * 디스크(Macintosh HD) 아이콘. 뿌리 폴더 '/'를 나타낼 때 써요. x,y = 가운데.
 * @example driveIcon({ x: 320, y: 60, size: 70, label: 'Macintosh HD' })
 */
export function driveIcon(o = {}) {
  const { x = 0, y = 0, size = 64, label = '', sublabel = '', highlight = false, selected = false, labelSize, labelMax } = o
  const k = size / 100
  let g = `<rect x="-48" y="-16" width="96" height="44" rx="10" fill="${PALETTE.aluDark}"/>`
  g += `<rect x="-48" y="-26" width="96" height="44" rx="10" fill="${PALETTE.aluLight}" stroke="${PALETTE.aluEdge}" stroke-width="2.4"/>`
  g += `<rect x="-36" y="-9" width="44" height="8" rx="4" fill="${PALETTE.aluDark}"/><circle cx="32" cy="-4" r="5" fill="${PALETTE.ok}"/>`
  let s = ''
  if (highlight) s += itemRing(o, y - size * 0.3, y + size * 0.3)
  if (selected) s += selectBox(x, y, size)
  s += `<g transform="translate(${R(x)} ${R(y)}) scale(${R(k * 1000) / 1000})">${g}</g>`
  return s + iconLabel({ x, top: y + size * 0.3, label, sublabel, size, labelSize, maxWidth: labelMax, selected, halo: o.labelHalo })
}

function squircle(r = 22.5) {
  return `M-50 ${-50 + r}Q-50 -50 ${-50 + r} -50H${50 - r}Q50 -50 50 ${-50 + r}V${50 - r}Q50 50 ${50 - r} 50H${-50 + r}Q-50 50 -50 ${50 - r}Z`
}

/** appIcon이 그릴 수 있는 종류 */
export const APP_KINDS = Object.freeze(['finder', 'safari', 'terminal', 'settings', 'notes', 'textedit', 'calculator', 'music', 'photos',
  'trash', 'generic', 'preview', 'mail', 'messages', 'calendar', 'apps', 'spotlight'])

/**
 * 맥 앱 아이콘 (둥근 사각형). x,y = 가운데. kind는 APP_KINDS 중 하나 (모르는 이름은 generic).
 * @param {{ x?: number, y?: number, size?: number, kind?: string, label?: string, highlight?: boolean|string, running?: boolean, full?: boolean }} o
 *   running=true면 아래에 실행 중 점, trash의 full=true면 휴지가 든 휴지통.
 * @example appIcon({ x: 60, y: 60, size: 64, kind: 'terminal', label: '터미널' })
 */
export function appIcon(o = {}) {
  const { x = 0, y = 0, size = 64, kind = 'generic', label = '', highlight = false, running = false, full = false, labelSize, labelMax } = o
  const id = uid('app')
  const k = size / 100
  const SQ = squircle()
  const grad = (c1, c2, dir = '0 0 0 1') => {
    const [x1, y1, x2, y2] = dir.split(' ')
    return `<linearGradient id="${id}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient>`
  }
  const base = (fill, stroke = 'rgba(0,0,0,.08)') => `<path d="${SQ}" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>`
  let g = ''
  let defs = ''
  switch (kind) {
    case 'finder':
      // 진짜 Finder 아이콘처럼 두 얼굴: 왼쪽 파랑 + 오른쪽 밝은 하늘색(옆얼굴 코 모양 경계), 눈 둘, 가로지르는 웃음
      defs = grad('#5CC2FF', '#1877EE') + `<linearGradient id="${id}-r" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F4F9FE"/><stop offset="1" stop-color="#CFE3F7"/></linearGradient>`
      g = base(`url(#${id})`) +
        `<path d="M6 -50H27.5Q50 -50 50 -27.5V27.5Q50 50 27.5 50H-2Q-6 30 -2 18Q-12 12 -9 4Q-4 4 -2 2Q-4 -10 -2 -22Q2 -38 6 -50Z" fill="url(#${id}-r)"/>` +
        `<path d="M-20 -24V-8 M22 -24V-8" stroke="#10306B" stroke-width="7" stroke-linecap="round"/>` +
        `<path d="M-30 16Q2 36 34 14" fill="none" stroke="#10306B" stroke-width="5.5" stroke-linecap="round"/>`
      break
    case 'safari':
      defs = grad('#5AC8FA', '#1A6FE8')
      g = base('#F7F8FA') + `<circle r="38" fill="url(#${id})"/>` +
        Array.from({ length: 24 }, (_, i) => { const a = (i * Math.PI) / 12; return `<path d="M${R(Math.cos(a) * 31)} ${R(Math.sin(a) * 31)}L${R(Math.cos(a) * (i % 6 ? 35 : 36.5))} ${R(Math.sin(a) * (i % 6 ? 35 : 36.5))}" stroke="#fff" stroke-width="${i % 6 ? 1.4 : 2.4}" opacity=".85"/>` }).join('') +
        `<g transform="rotate(45)"><path d="M0 -30L6 0H-6Z" fill="#FF3B30"/><path d="M0 30L6 0H-6Z" fill="#fff"/></g><circle r="3.4" fill="#fff"/>`
      break
    case 'terminal':
      defs = grad('#3B3F4F', '#16181F')
      g = base(`url(#${id})`, '#0B0C10') + `<rect x="-42" y="-42" width="84" height="84" rx="16" fill="none" stroke="#5A6075" stroke-width="2"/>` +
        `<path d="M-28 -16L-12 -2L-28 12" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>` +
        `<path d="M-4 14H22" stroke="${PALETTE.termUser}" stroke-width="7" stroke-linecap="round"/>`
      break
    case 'settings':
      defs = grad('#C9CDD6', '#8D93A1')
      g = base(`url(#${id})`) + `<g transform="translate(-42 -42) scale(3.5)" fill="#5D6372" stroke="#5D6372" stroke-width="1.4" stroke-linejoin="round">${GLYPHS.gear.replace('<circle', '<circle fill="#C2C6CF"')}</g>`
      break
    case 'notes':
      g = base('#FFFFFF') + `<path d="M-50 -27.5Q-50 -50 -27.5 -50H27.5Q50 -50 50 -27.5V-22H-50Z" fill="#FFCE3D"/>` +
        [-4, 12, 28].map((yy) => `<path d="M-36 ${yy}H36" stroke="#D6D9E0" stroke-width="3" stroke-linecap="round"/>`).join('') +
        `<path d="M-36 -22H36" stroke="#E5B526" stroke-width="2"/>`
      break
    case 'textedit':
      g = base('#F7F8FA') + `<rect x="-30" y="-38" width="54" height="72" rx="4" fill="#fff" stroke="#C9CED8" stroke-width="2"/>` +
        [-24, -12, 0, 12].map((yy, i) => `<path d="M-20 ${yy}H${[12, 8, 14, 0][i]}" stroke="#9BA3B4" stroke-width="3.5" stroke-linecap="round"/>`).join('') +
        `<g transform="translate(16 14) rotate(40)"><rect x="-6" y="-32" width="12" height="46" rx="3" fill="#F5A623"/><path d="M-6 14L0 26L6 14Z" fill="#F4D9B0"/><path d="M-2 22L0 26L2 22Z" fill="#333"/><rect x="-6" y="-32" width="12" height="8" rx="2" fill="#E5484D"/></g>`
      break
    case 'calculator':
      g = base('#2C2D31') + [0, 1, 2, 3].map((r) => [0, 1, 2, 3].map((c) => `<circle cx="${-27 + c * 18}" cy="${-27 + r * 18}" r="7.5" fill="${c === 3 ? '#FF9F0A' : r === 0 ? '#A5A5AA' : '#505055'}"/>`).join('')).join('')
      break
    case 'music':
      defs = grad('#FF6A80', '#F7234A')
      g = base(`url(#${id})`) + `<g transform="translate(-30 -32) scale(2.6)" fill="#fff"><path d="${GLYPHS.music.fill}"/></g>`
      break
    case 'photos':
      g = base('#FFFFFF') + ['#FF9500', '#FFCC00', '#8BD448', '#34C759', '#30B0C7', '#5E5CE6', '#AF52DE', '#FF2D55'].map((c, i) =>
        `<ellipse cx="0" cy="-17" rx="10" ry="17" fill="${c}" opacity=".85" transform="rotate(${i * 45})"/>`).join('')
      break
    case 'preview':
      g = base('#F2F4F7') + `<rect x="-34" y="-30" width="50" height="40" rx="4" fill="#fff" stroke="#C9CED8" stroke-width="2" transform="rotate(-8)"/>` +
        `<rect x="-20" y="-18" width="50" height="40" rx="4" fill="#CDEBFF" stroke="#C9CED8" stroke-width="2"/><path d="M-20 16L-4 0L8 10L16 4L30 16V18Q30 22 26 22H-16Q-20 22 -20 18Z" fill="#1FB57A"/>` +
        `<circle cx="22" cy="24" r="13" fill="rgba(255,255,255,.6)" stroke="#5B6170" stroke-width="4"/><path d="M31 33L40 42" stroke="#5B6170" stroke-width="6" stroke-linecap="round"/>`
      break
    case 'mail':
      defs = grad('#6CC4FF', '#1C7CF4')
      g = base(`url(#${id})`) + `<rect x="-32" y="-22" width="64" height="44" rx="6" fill="#fff"/><path d="M-30 -18L0 6L30 -18" fill="none" stroke="#1C7CF4" stroke-width="4" stroke-linejoin="round"/>`
      break
    case 'messages':
      defs = grad('#6EF07A', '#1DB83A')
      g = base(`url(#${id})`) + `<path d="M0 -30C21 -30 36 -17 36 -1S21 28 0 28C-5 28 -9 27 -13 26L-27 33L-24 20C-31 14 -36 7 -36 -1C-36 -17 -21 -30 0 -30Z" fill="#fff"/>`
      break
    case 'calendar':
      g = base('#FFFFFF') + `<text x="0" y="-18" font-size="19" font-weight="800" fill="#FF3B30" text-anchor="middle">일요일</text>` +
        `<text x="0" y="32" font-size="50" font-weight="500" fill="#1F2330" text-anchor="middle">13</text>`
      break
    case 'apps':
      defs = grad('#F4F5F8', '#D9DCE3')
      g = base(`url(#${id})`) + ['#FF5F57', '#FEBC2E', '#28C840', '#2F7BF5', '#AF52DE', '#FF2D55', '#30B0C7', '#5E5CE6', '#FF9500'].map((c, i) =>
        `<rect x="${-30 + (i % 3) * 22}" y="${-30 + Math.floor(i / 3) * 22}" width="16" height="16" rx="5" fill="${c}"/>`).join('')
      break
    case 'spotlight':
      defs = grad('#9BA3B4', '#5B6170')
      g = base(`url(#${id})`) + `<g transform="translate(-36 -36) scale(3)" fill="none" stroke="#fff" stroke-width="2.6" stroke-linecap="round">${GLYPHS.search}</g>`
      break
    case 'trash': {
      const body = `<path d="M-32 -26L-26 44Q-25 50 -18 50H18Q25 50 26 44L32 -26Z" fill="rgba(214,219,228,.75)" stroke="#9EA5B4" stroke-width="2.4"/>`
      const grooves = [-16, -5, 5, 16].map((xx) => `<path d="M${xx} -16L${xx * 1.05} 40" stroke="#A9B0BD" stroke-width="2.4" stroke-linecap="round"/>`).join('')
      const paper = full ? `<path d="M-24 -28Q-28 -44 -12 -46Q-4 -58 8 -48Q24 -50 22 -32Z" fill="#fff" stroke="#C3C9D6" stroke-width="2"/><path d="M-14 -40Q-6 -36 4 -42" fill="none" stroke="#C3C9D6" stroke-width="2"/>` : ''
      g = paper + body + grooves + `<rect x="-36" y="-32" width="72" height="9" rx="4.5" fill="#C8CDD7" stroke="#9EA5B4" stroke-width="2"/>`
      break
    }
    default:
      defs = grad(PALETTE.brandLight, PALETTE.brandDark)
      g = base(`url(#${id})`) + [0, 1, 2, 3].map((i) => `<rect x="${i % 2 ? 4 : -26}" y="${i > 1 ? 4 : -26}" width="22" height="22" rx="7" fill="#fff" opacity="${[1, 0.75, 0.75, 0.5][i]}"/>`).join('')
  }
  let s = ''
  if (highlight) s += itemRing(o, y - size * 0.5, y + size * (running ? 0.66 : 0.54))
  const lip = kind === 'trash' ? '' : `<path d="${SQ}" transform="translate(0 3)" fill="rgba(31,35,48,.14)"/>`
  s += `<g transform="translate(${R(x)} ${R(y)}) scale(${R(k * 1000) / 1000})">${defs ? `<defs>${defs}</defs>` : ''}${lip}${g}</g>`
  if (running) s += `<circle cx="${R(x)}" cy="${R(y + size * 0.62)}" r="${R(Math.max(2, size * 0.045))}" fill="${PALETTE.inkSoft}"/>`
  return s + iconLabel({ x, top: y + size * (running ? 0.66 : 0.54), label, size, labelSize, maxWidth: labelMax, halo: o.labelHalo, color: o.labelColor })
}

// ───────────────────────────── 창 ─────────────────────────────

/**
 * 빨강·노랑·초록 창 버튼. x,y = 첫(빨간) 버튼 가운데.
 * @param {{ x?: number, y?: number, r?: number, gap?: number, active?: boolean, glyphs?: boolean }} o glyphs=true면 ×, −, 확대 표시
 */
export function trafficLights({ x = 0, y = 0, r = 6.5, gap, active = true, glyphs = false } = {}) {
  const g = gap ?? r * 3
  const cols = active ? [PALETTE.lightRed, PALETTE.lightYellow, PALETTE.lightGreen] : [PALETTE.lightOff, PALETTE.lightOff, PALETTE.lightOff]
  const edges = active ? ['#E0443E', '#DEA123', '#1AAB29'] : ['#C2C5CC', '#C2C5CC', '#C2C5CC']
  return cols.map((c, i) => {
    const cx = x + i * g
    let s = `<circle cx="${R(cx)}" cy="${R(y)}" r="${R(r)}" fill="${c}" stroke="${edges[i]}" stroke-width="${R(Math.max(0.8, r * 0.1))}"/>`
    if (glyphs) {
      const q = r * 0.42
      const st = `stroke="${shade(c, -0.55)}" stroke-width="${R(r * 0.2)}" stroke-linecap="round"`
      if (i === 0) s += `<path d="M${R(cx - q)} ${R(y - q)}L${R(cx + q)} ${R(y + q)}M${R(cx + q)} ${R(y - q)}L${R(cx - q)} ${R(y + q)}" ${st}/>`
      if (i === 1) s += `<path d="M${R(cx - q * 1.2)} ${R(y)}H${R(cx + q * 1.2)}" ${st}/>`
      // 초록: 진짜 macOS처럼 왼쪽 위·오른쪽 아래 두 세모(바깥으로 벌어지는 모양)
      if (i === 2) s += `<path d="M${R(cx - q)} ${R(y - q)}H${R(cx + q * 0.3)}L${R(cx - q)} ${R(y + q * 0.3)}Z M${R(cx + q)} ${R(y + q)}H${R(cx - q * 0.3)}L${R(cx + q)} ${R(y - q * 0.3)}Z" fill="${shade(c, -0.55)}" stroke="${shade(c, -0.55)}" stroke-width="${R(r * 0.05)}" stroke-linejoin="round"/>`
    }
    return s
  }).join('')
}

/**
 * 맥 창 (제목 막대 + 창 버튼 + 내용). x,y = 왼쪽 위.
 * body는 "내용 영역 기준 좌표"(0,0 = 제목 막대 바로 아래 왼쪽)로 그려요. 함수면 ({ w, h }) => 문자열.
 * @param {{ x?: number, y?: number, w?: number, h?: number, title?: string, body?: string|Function, active?: boolean,
 *   bar?: number, fill?: string, dark?: boolean, shadow?: boolean, radius?: number, titleSize?: number }} o
 * @example macWindow({ x: 40, y: 40, w: 360, h: 220, title: '메모', body: text('안녕!', { x: 180, y: 90 }) })
 */
export function macWindow(o = {}) {
  const { x = 0, y = 0, w = 400, h = 260, title = '', active = true, bar = 34, dark = false, shadow = true, radius = 12, titleSize = 15 } = o
  const fill = o.fill ?? (dark ? PALETTE.termBg : '#FFFFFF')
  const barFill = o.barFill ?? (dark ? PALETTE.termBar : PALETTE.windowBar)
  const edge = dark ? '#0E0F16' : PALETTE.windowEdge
  const id = uid('win')
  const sh = shadow ? softShadow({ dy: 10, blur: 12, opacity: dark ? 0.28 : 0.16 }) : null
  const body = typeof o.body === 'function' ? o.body({ w, h: h - bar }) : (o.body ?? '')
  let s = `<g class="mac-window"><defs><clipPath id="${id}"><rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" rx="${radius}"/></clipPath>${sh ? sh.def : ''}</defs>`
  s += `<rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" rx="${radius}" fill="${fill}"${sh ? ` filter="url(#${sh.id})"` : ''}/>`
  s += `<g clip-path="url(#${id})"><rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(bar)}" fill="${barFill}"/>`
  s += `<path d="M${R(x)} ${R(y + bar)}H${R(x + w)}" stroke="${dark ? '#14151E' : PALETTE.windowEdge}" stroke-width="1"/>`
  s += `<g transform="translate(${R(x)} ${R(y + bar)})">${body}</g></g>`
  s += `<rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" rx="${radius}" fill="none" stroke="${edge}" stroke-width="1.2"/>`
  s += trafficLights({ x: x + 18, y: y + bar / 2, r: Math.min(6.5, bar * 0.2), active })
  if (title) s += text(title, { x: x + w / 2, y: y + bar / 2, size: titleSize, weight: 700, fill: dark ? '#C9CAD8' : (active ? PALETTE.inkSoft : PALETTE.inkFaint), valign: 'middle', maxWidth: w - 150 })
  return s + '</g>'
}

const SIDEBAR_ICON = {
  '최근 항목': 'clock', 최근: 'clock', 데스크탑: 'desktop', 문서: 'doc', 다운로드: 'download', '응용 프로그램': 'apps', 사진: 'photo', 음악: 'music', 동영상: 'film',
  'iCloud Drive': 'cloud', 휴지통: 'trash', 공용: 'users', 홈: 'house', AirDrop: 'wifi', 'Macintosh HD': 'hd',
}

function itemKind(it) {
  if (it.kind) return it.kind
  const n = String(it.name ?? '')
  if (/\.app$/i.test(n)) return 'app'
  if (n.endsWith('/')) return 'folder'
  if (it.ext || /\.[a-z0-9]{1,5}$/i.test(n)) return 'file'
  return 'folder'
}

/**
 * 한 칸짜리 항목(폴더/파일/앱)을 알아서 그리기. Finder·트리·방 그림에서 써요. x,y = 아이콘 가운데.
 * @param {{ name: string, kind?: 'folder'|'file'|'app'|'drive', ext?: string, label?: string, app?: string, glyph?: string }} it
 * @example itemIcon({ name: '숙제.txt' }, { x: 100, y: 100, size: 56 })
 */
export function itemIcon(it, o = {}) {
  const kind = itemKind(it)
  const name = String(it.name ?? '').replace(/\/$/, '')
  const label = it.label ?? name
  const common = { label, sublabel: it.sublabel, highlight: it.highlight, selected: it.selected, dim: it.dim ?? name.startsWith('.'), ...o }
  if (kind === 'drive') return driveIcon(common)
  if (kind === 'app') return appIcon({ ...common, kind: it.app ?? appKindFor(name), label: label.replace(/\.app$/i, '') })
  if (kind === 'file') return fileIcon({ ...common, ext: it.ext ?? name })
  return folderIcon({ ...common, color: it.color, glyph: it.glyph ?? folderGlyphFor(name) ?? folderGlyphFor(it.sublabel), open: it.open })
}

/** 앱 이름(Safari.app, 계산기 등) → appIcon 종류 */
export function appKindFor(name) {
  const n = String(name ?? '').replace(/\.app$/i, '').toLowerCase()
  const map = { finder: 'finder', safari: 'safari', terminal: 'terminal', 터미널: 'terminal', '시스템 설정': 'settings', settings: 'settings',
    'system settings': 'settings', 메모: 'notes', notes: 'notes', textedit: 'textedit', '텍스트 편집기': 'textedit', 계산기: 'calculator',
    calculator: 'calculator', 음악: 'music', music: 'music', 사진: 'photos', photos: 'photos', 휴지통: 'trash', trash: 'trash', 미리보기: 'preview',
    preview: 'preview', mail: 'mail', 메일: 'mail', 메시지: 'messages', messages: 'messages', 캘린더: 'calendar', calendar: 'calendar' }
  return map[n] ?? 'generic'
}

/**
 * Finder 창 (사이드바 + 아이콘 보기 + 경로 막대). x,y = 왼쪽 위.
 * @param {{ x?: number, y?: number, w?: number, h?: number, title?: string, sidebar?: string[]|false, current?: string,
 *   items?: Array<{ name: string, kind?: 'folder'|'file'|'app', ext?: string, label?: string, highlight?: boolean, selected?: boolean }>,
 *   pathbar?: string[]|false, iconSize?: number, active?: boolean }} o
 *   sidebar: 사이드바 항목(한국어 이름). current: 사이드바에서 선택된 항목(기본 title). pathbar: 경로 막대 조각.
 * @example finderWindow({ x: 20, y: 20, w: 600, h: 360, title: '문서', items: [{ name: '숙제.txt' }, { name: '사진' }],
 *   pathbar: ['Macintosh HD', '사용자', 'me', '문서'] })
 */
export function finderWindow(o = {}) {
  const { x = 0, y = 0, w = 600, h = 380, title = '문서', active = true } = o
  const items = o.items ?? []
  const sidebar = o.sidebar === false ? null : (o.sidebar ?? ['최근 항목', '응용 프로그램', '데스크탑', '문서', '다운로드'])
  const current = o.current ?? title
  const pathbar = o.pathbar === false ? null : o.pathbar
  const sbW = sidebar ? Math.max(118, Math.min(168, w * 0.27)) : 0
  const topH = 46
  const pbH = pathbar ? 30 : 0
  const id = uid('fw')
  const sh = softShadow({ dy: 10, blur: 12, opacity: 0.16 })
  let s = `<g class="finder-window"><defs><clipPath id="${id}"><rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" rx="12"/></clipPath>${sh.def}</defs>`
  s += `<rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" rx="12" fill="#fff" filter="url(#${sh.id})"/>`
  s += `<g clip-path="url(#${id})">`
  // 사이드바
  if (sidebar) {
    s += `<rect x="${R(x)}" y="${R(y)}" width="${R(sbW)}" height="${R(h)}" fill="${PALETTE.sidebar}"/>`
    s += `<path d="M${R(x + sbW)} ${R(y)}V${R(y + h)}" stroke="${PALETTE.windowEdge}" stroke-width="1"/>`
    s += text('즐겨찾기', { x: x + 14, y: y + topH + 14, size: 12, weight: 700, fill: PALETTE.inkFaint, anchor: 'start' })
    const rowH = 29
    sidebar.forEach((name, i) => {
      const ry = y + topH + 30 + i * rowH
      if (ry + rowH > y + h - pbH - 4) return
      const sel = name === current
      if (sel) s += `<rect x="${R(x + 8)}" y="${R(ry - rowH / 2 + 1)}" width="${R(sbW - 16)}" height="${R(rowH - 2)}" rx="7" fill="${alpha(PALETTE.ink, 0.09)}"/>`
      s += icon(SIDEBAR_ICON[name] ?? 'folder', { x: x + 25, y: ry, size: 17, color: PALETTE.macBlue, sw: 2 })
      s += text(name, { x: x + 40, y: ry, size: 14, weight: sel ? 700 : 500, fill: PALETTE.ink, anchor: 'start', valign: 'middle', maxWidth: sbW - 50 })
    })
  }
  // 도구 막대 (사이드바가 없으면 창 버튼 ● ● ● 오른쪽부터 시작해요)
  const tx = x + sbW
  const lightsW = sidebar ? 0 : 66
  s += `<rect x="${R(tx)}" y="${R(y)}" width="${R(w - sbW)}" height="${topH}" fill="#fff"/>`
  s += `<path d="M${R(tx)} ${R(y + topH)}H${R(x + w)}" stroke="${PALETTE.windowEdge}" stroke-width="1"/>`
  s += icon('chevron-left', { x: tx + lightsW + 20, y: y + topH / 2, size: 18, color: PALETTE.inkSoft, sw: 2.6 })
  s += icon('chevron-right', { x: tx + lightsW + 42, y: y + topH / 2, size: 18, color: PALETTE.inkFaint, sw: 2.6 })
  s += text(title, { x: tx + lightsW + 60, y: y + topH / 2, size: 16, weight: 800, fill: PALETTE.ink, anchor: 'start', valign: 'middle', maxWidth: Math.max(40, w - sbW - lightsW - 80) })
  // 아이콘 보기
  const cx0 = tx + 10
  const cw = w - sbW - 20
  const ch = h - topH - pbH
  const isz = o.iconSize ?? Math.max(40, Math.min(58, cw / 6))
  const cellW = Math.max(isz * 1.75, 84)
  const cols = Math.max(1, Math.floor(cw / cellW))
  const cellW2 = cw / cols
  const cellH = isz * 1.75
  items.forEach((it, i) => {
    const c = i % cols
    const r = Math.floor(i / cols)
    const ix = cx0 + cellW2 * (c + 0.5)
    const iy = y + topH + 14 + cellH * r + isz * 0.5
    if (iy + isz * 0.5 > y + topH + ch) return
    s += itemIcon(it, { x: ix, y: iy, size: isz, labelSize: 13.5, labelMax: cellW2 - 6 })
  })
  // 경로 막대
  if (pathbar) {
    const py = y + h - pbH
    s += `<rect x="${R(tx)}" y="${R(py)}" width="${R(w - sbW)}" height="${pbH}" fill="${PALETTE.aluLight}"/>`
    s += `<path d="M${R(tx)} ${R(py)}H${R(x + w)}" stroke="${PALETTE.windowEdge}" stroke-width="1"/>`
    s += pathBarChips({ x: tx + 10, y: py + pbH / 2, parts: pathbar, maxWidth: w - sbW - 20 })
  }
  s += '</g>'
  s += `<rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" rx="12" fill="none" stroke="${PALETTE.windowEdge}" stroke-width="1.2"/>`
  s += trafficLights({ x: x + 18, y: y + 20, r: 6.5, active })
  return s + '</g>'
}

/** finderWindow에 항목이 다 들어가는 높이 → { h, cols, iconSize } */
finderWindow.measure = ({ w = 600, items = [], sidebar, pathbar, iconSize } = {}) => {
  const sb = sidebar === false ? null : (sidebar ?? ['최근 항목', '응용 프로그램', '데스크탑', '문서', '다운로드'])
  const sbW = sb ? Math.max(118, Math.min(168, w * 0.27)) : 0
  const cw = w - sbW - 20
  const isz = iconSize ?? Math.max(40, Math.min(58, cw / 6))
  const cols = Math.max(1, Math.floor(cw / Math.max(isz * 1.75, 84)))
  const rows = Math.max(1, Math.ceil(items.length / cols))
  const pbH = pathbar ? 30 : 0
  const need = 46 + 14 + rows * isz * 1.75 + pbH + 4
  const sideNeed = sb ? 46 + 30 + sb.length * 29 + pbH : 0
  return { h: Math.ceil(Math.max(need, sideNeed, 200)), cols, iconSize: isz }
}

/** Finder 경로 막대 조각들 (작은 아이콘 + 이름 › …). x = 왼쪽, y = 가운데 */
export function pathBarChips({ x = 0, y = 0, parts = [], maxWidth = 400, size = 13 } = {}) {
  const pieces = parts.map((p, i) => {
    const name = String(p)
    const prev = i > 0 ? String(parts[i - 1]) : ''
    // 진짜 Finder 경로 막대처럼: 디스크 → 디스크 아이콘, 사용자 다음(홈 폴더) → 집 아이콘, 나머지는 파란 폴더
    const ic = i === 0 && /macintosh|hd/i.test(name) ? 'hd' : /^(사용자|Users)$/.test(prev) || name === '~' ? 'house'
      : (SIDEBAR_ICON[name] && name !== '문서' ? SIDEBAR_ICON[name] : (i === parts.length - 1 && /\.[a-z0-9]+$/i.test(name) ? 'file' : 'folder'))
    return { name, ic, w: textWidth(name, size, { weight: 600 }) + size * 1.6 }
  })
  const sep = size * 1.2
  let total = pieces.reduce((a, p) => a + p.w, 0) + sep * (pieces.length - 1)
  let start = 0
  while (total > maxWidth && start < pieces.length - 1) { total -= pieces[start].w + sep; start++ }
  let cx = x
  let s = ''
  if (start > 0) { s += text('…', { x: cx + 6, y, size, fill: PALETTE.inkFaint, valign: 'middle' }); cx += 18 }
  pieces.slice(start).forEach((p, i, arr) => {
    const color = p.ic === 'folder' || p.ic === 'house' ? PALETTE.folderEdge : PALETTE.inkSoft
    s += icon(p.ic, { x: cx + size * 0.6, y, size: size * 1.15, color, sw: 2.2 })
    s += text(p.name, { x: cx + size * 1.4, y, size, weight: 600, fill: PALETTE.inkSoft, anchor: 'start', valign: 'middle', fit: true })
    cx += p.w
    if (i < arr.length - 1) { s += icon('chevron-right', { x: cx + sep / 2, y, size: size * 0.9, color: PALETTE.inkFaint, sw: 2.4 }); cx += sep }
  })
  return s
}

/**
 * 터미널 프롬프트 조각 (사용자@컴퓨터 위치 %) — 색: 사용자 초록, 경로 파랑. 반환: { svg(tspan들), text(글자) }
 * @example promptSpans({ user: 'me', path: '~' }).text → 'me@MacBook-Air ~ %'
 */
export function promptSpans({ user = 'me', host = 'MacBook-Air', path = '~' } = {}) {
  const u = `${user}@${host}`
  return {
    svg: `<tspan fill="${PALETTE.termUser}" font-weight="700">${esc(u)}</tspan><tspan fill="${PALETTE.termPath}" font-weight="700"> ${esc(path)}</tspan><tspan fill="${PALETTE.termInk}"> %</tspan>`,
    text: `${u} ${path} %`,
  }
}

const TERM_COLORS = { out: PALETTE.termInk, cmd: '#FFFFFF', err: PALETTE.termErr, hint: PALETTE.termHint, dim: PALETTE.termDim, ok: PALETTE.termUser, path: PALETTE.termPath }

function termRows(lines, maxChars, user, host) {
  const rows = []
  for (const raw of lines) {
    const ln = typeof raw === 'string' ? { text: raw, cls: 'out' } : raw
    const cls = ln.cls ?? (ln.prompt ? 'cmd' : 'out')
    let promptText = ''
    let promptSvg = ''
    if (ln.prompt) {
      const pp = typeof ln.prompt === 'object' ? ln.prompt : { path: ln.prompt === true ? '~' : String(ln.prompt) }
      const p = promptSpans({ user: pp.user ?? user, host: pp.host ?? host, path: pp.path ?? '~' })
      promptText = p.text + ' '
      promptSvg = p.svg + '<tspan> </tspan>'
    }
    const body = String(ln.text ?? '')
    // 줄바꿈: 프롬프트 포함 글자 폭(한글 2칸) 기준
    const cells = (str) => [...str].reduce((a, ch) => a + (isWide(ch.codePointAt(0)) ? 2 : 1), 0)
    let first = true
    let rest = body
    let room = maxChars - cells(promptText)
    do {
      let take = ''
      let used = 0
      for (const ch of rest) {
        const c = isWide(ch.codePointAt(0)) ? 2 : 1
        if (used + c > room) break
        take += ch
        used += c
      }
      if (!take && rest) take = [...rest][0]
      rows.push({ promptSvg: first ? promptSvg : '', text: take, cls, prompt: first && Boolean(ln.prompt), cells: (first ? cells(promptText) : 0) + used })
      rest = rest.slice(take.length)
      first = false
      room = maxChars
    } while (rest.length)
  }
  return rows
}

/**
 * 터미널 창 (어두운 테마, 초록 사용자 + 파란 경로). x,y = 왼쪽 위. h를 안 주면 줄 수에 맞춰요.
 * @param {{ x?: number, y?: number, w?: number, h?: number, lines?: Array<string|{ prompt?: boolean|string|{user?,host?,path?}, text?: string,
 *   cls?: 'out'|'cmd'|'err'|'hint'|'dim'|'ok' }>, title?: string, user?: string, host?: string, fontSize?: number, cursor?: boolean }} o
 *   prompt: true → 'me@MacBook-Air ~ %', '문서' → 'me@MacBook-Air 문서 %'. cursor: 마지막 줄 끝에 깜빡이 커서(블록).
 * @example terminalWindow({ x: 20, y: 20, w: 600, lines: [{ prompt: true, text: 'pwd' }, '/Users/me'] })
 */
export function terminalWindow(o = {}) {
  const { x = 0, y = 0, w = 560, user = 'me', host = 'MacBook-Air', fontSize = 16, cursor = true } = o
  const lines = o.lines ?? [{ prompt: true, text: '' }]
  const title = o.title ?? `${user} — -zsh — 80×24`
  const m = terminalWindow.measure(o)
  const h = o.h ?? m.h
  const lh = fontSize * 1.55
  const bar = 34
  const pad = 16
  const maxRows = Math.max(1, Math.floor((h - bar - pad * 1.4) / lh))
  const rows = termRows(lines, m.maxChars, user, host)
  const shown = rows.slice(-maxRows)
  const body = shown.map((r, i) => {
    const yy = pad + fontSize * 0.95 + i * lh
    // 커서는 같은 <text> 안의 '█' 조각이라 어떤 글꼴에서도 글자 바로 뒤에 붙어요
    const last = i === shown.length - 1
    const cur = cursor && last ? `<tspan class="term-cursor" fill="${PALETTE.termInk}" opacity=".8">█</tspan>` : ''
    return `<text x="${pad}" y="${R(yy)}" font-size="${fontSize}" font-family="${MONO}" xml:space="preserve" style="white-space:pre" fill="${TERM_COLORS[r.cls] ?? PALETTE.termInk}"${r.cls === 'cmd' ? ' font-weight="600"' : ''}>${r.promptSvg}${esc(r.text)}${cur}</text>`
  }).join('')
  return macWindow({ x, y, w, h, title, body, dark: true, bar, titleSize: 13.5 })
}
/** terminalWindow 크기 미리 재기 → { h, maxChars } */
terminalWindow.measure = ({ w = 560, lines = [{ prompt: true, text: '' }], fontSize = 16, user = 'me', host = 'MacBook-Air' } = {}) => {
  const maxChars = Math.max(10, Math.floor((w - 32) / (fontSize * 0.61)))
  const n = termRows(lines, maxChars, user, host).length
  return { h: 34 + 16 * 1.6 + n * fontSize * 1.55, maxChars }
}

// ───────────────────────────── 키보드 ─────────────────────────────

const KEY_DEFS = {
  cmd: { glyph: 'cmd', name: 'command', ko: '커맨드', w: 1.25 },
  shift: { glyph: 'shift', name: 'shift', ko: '시프트', w: 1.4 },
  option: { glyph: 'option', name: 'option', ko: '옵션', w: 1.2 },
  control: { glyph: 'control', name: 'control', ko: '컨트롤', w: 1.25 },
  fn: { glyph: 'globe', name: 'fn', ko: '지구본', w: 1.0 },
  caps: { glyph: 'capslock', name: 'caps lock', ko: '캡스 록', w: 1.6 },
  return: { glyph: 'return', name: 'return', ko: '리턴', w: 1.5 },
  delete: { glyph: 'delete', name: 'delete', ko: '삭제', w: 1.4 },
  tab: { glyph: 'tab', name: 'tab', ko: '탭', w: 1.3 },
  esc: { glyph: null, name: 'esc', ko: '이스케이프', w: 1.1 },
  space: { glyph: null, name: '스페이스 바', ko: '스페이스 바', w: 2.8 },
  left: { glyph: 'tri-left', name: '', ko: '왼쪽 화살표', w: 1 },
  right: { glyph: 'tri-right', name: '', ko: '오른쪽 화살표', w: 1 },
  up: { glyph: 'tri-up', name: '', ko: '위쪽 화살표', w: 1 },
  down: { glyph: 'tri-down', name: '', ko: '아래쪽 화살표', w: 1 },
  touchid: { glyph: 'touchid', name: '', ko: 'Touch ID', w: 1 },
}
const KEY_ALIAS = {
  '⌘': 'cmd', command: 'cmd', meta: 'cmd', cmd: 'cmd', '⇧': 'shift', shift: 'shift', '⌥': 'option', option: 'option', alt: 'option', opt: 'option',
  '⌃': 'control', control: 'control', ctrl: 'control', '🌐': 'fn', fn: 'fn', globe: 'fn', '⇪': 'caps', caps: 'caps', capslock: 'caps', 'caps lock': 'caps',
  '⏎': 'return', '↩': 'return', return: 'return', enter: 'return', '⌫': 'delete', delete: 'delete', backspace: 'delete', esc: 'esc', escape: 'esc', '⎋': 'esc',
  '⇥': 'tab', tab: 'tab', ' ': 'space', space: 'space', spacebar: 'space', 스페이스: 'space', '스페이스 바': 'space', '←': 'left', arrowleft: 'left', left: 'left',
  '→': 'right', arrowright: 'right', right: 'right', '↑': 'up', arrowup: 'up', up: 'up', '↓': 'down', arrowdown: 'down', down: 'down', touchid: 'touchid', power: 'touchid',
}

/**
 * 키 이름/기호 정규화 → { id, glyph, name, ko, label, w } (w = 콤보 그림에서의 상대 폭)
 * @example keyInfo('⌘') → { id: 'cmd', glyph: 'cmd', name: 'command', … }; keyInfo('c') → { id: 'c', label: 'C', w: 1 }
 */
export function keyInfo(k) {
  const raw = String(k ?? '')
  const id = KEY_ALIAS[raw] ?? KEY_ALIAS[raw.toLowerCase()]
  if (id) return { id, ...KEY_DEFS[id], label: KEY_DEFS[id].name }
  const lower = raw.length === 1 ? raw.toLowerCase() : raw.toLowerCase()
  return { id: lower, glyph: null, name: raw, ko: raw, label: raw.length === 1 ? raw.toUpperCase() : raw, w: raw.length > 2 ? Math.max(1, textWidth(raw, 20) / 40) : 1 }
}

/**
 * 키캡 하나. x,y = 왼쪽 위. 밝은 키(사이트 kbd 느낌) 또는 dark(실제 맥북 검은 키).
 * @param {{ x?: number, y?: number, w?: number, h?: number, label?: string, sub?: string, symbol?: string, pressed?: boolean,
 *   color?: string, theme?: 'light'|'dark', layout?: 'auto'|'center'|'letter'|'mod'|'fn', size?: number, dim?: boolean }} o
 *   label: 큰 글자(또는 아래 작은 이름), symbol: '⌘' 같은 기호(그려서 표시), sub: 한글 자모(오른쪽 아래). pressed=true → 눌려서 빛나요.
 * @example keycap({ x: 10, y: 10, w: 64, h: 60, symbol: '⌘', label: 'command', pressed: true })
 */
export function keycap(o = {}) {
  const { x = 0, y = 0, w = 56, h = 56, label = '', sub = '', symbol = '', pressed = false, theme = 'light', dim = false } = o
  const color = o.color ?? PALETTE.brand
  const dark = theme === 'dark'
  const lipH = Math.max(2, h * 0.07)
  const r = Math.min(h * 0.16, 10)
  const top = pressed ? y + lipH * 0.6 : y
  const face = pressed ? color : dark ? PALETTE.keyDark : PALETTE.keyLight
  const lip = pressed ? shade(color, -0.32) : dark ? PALETTE.keyDarkLip : PALETTE.keyLightLip
  const ink = pressed ? '#fff' : dark ? PALETTE.keyDarkInk : PALETTE.ink
  const soft = pressed ? 'rgba(255,255,255,.85)' : dark ? '#A9AEBD' : PALETTE.inkSoft
  let s = ''
  if (pressed) s += `<rect x="${R(x - 5)}" y="${R(y - 5)}" width="${R(w + 10)}" height="${R(h + 10)}" rx="${R(r + 5)}" fill="${alpha(color, 0.22)}"/>`
  s += `<rect x="${R(x)}" y="${R(y + lipH)}" width="${R(w)}" height="${R(h - lipH)}" rx="${R(r)}" fill="${lip}"/>`
  s += `<rect x="${R(x)}" y="${R(top)}" width="${R(w)}" height="${R(h - lipH)}" rx="${R(r)}" fill="${face}"${!dark && !pressed ? ` stroke="${PALETTE.keyLightEdge}" stroke-width="1.4"` : ''}/>`
  const fh = h - lipH
  let layout = o.layout ?? 'auto'
  const glyphName = symbol ? (KEY_GLYPH[symbol] ?? (GLYPHS[symbol] !== undefined ? symbol : null)) : null
  if (layout === 'auto') layout = symbol && label ? 'mod' : sub ? 'letter' : 'center'
  const sym = (cx, cy, sz) => glyphName ? icon(glyphName, { x: cx, y: cy, size: sz, color: ink, sw: 2.1 }) : text(symbol, { x: cx, y: cy, size: sz * 0.85, weight: 600, fill: ink, valign: 'middle' })
  if (layout === 'mod') {
    const symSize = o.size ?? fh * 0.36
    s += sym(x + w / 2, top + fh * 0.36, symSize)
    s += text(label, { x: x + w / 2, y: top + fh * 0.82, size: Math.max(8, fh * 0.2), weight: 600, fill: soft, maxWidth: w - 6, minSize: 6 })
  } else if (layout === 'fn') {
    s += text(label || 'fn', { x: x + w * 0.24, y: top + fh * 0.36, size: fh * 0.22, weight: 600, fill: ink, anchor: 'start', valign: 'middle' })
    s += icon('globe', { x: x + w * 0.3, y: top + fh * 0.72, size: fh * 0.28, color: soft, sw: 2 })
  } else if (layout === 'letter') {
    const ls = o.size ?? fh * 0.36
    s += text(label, { x: x + w * 0.3, y: top + fh * 0.42, size: ls, weight: 600, fill: ink, valign: 'middle' })
    s += text(sub, { x: x + w * 0.7, y: top + fh * 0.74, size: ls * 0.78, weight: 600, fill: pressed ? '#fff' : (dark ? '#C3C7D3' : PALETTE.inkSoft), valign: 'middle' })
  } else if (glyphName && !label) {
    s += sym(x + w / 2, top + fh / 2, o.size ?? fh * 0.42)
  } else {
    const single = [...String(label)].length <= 2
    const fs = o.size ?? (single ? fh * 0.42 : fh * 0.24)
    s += text(label, { x: x + w / 2, y: top + fh / 2, size: fs, weight: single ? 700 : 600, fill: ink, valign: 'middle', maxWidth: w - 8, minSize: 6 })
  }
  return dim ? `<g opacity=".45">${s}</g>` : s
}

/**
 * 키 한 줄. keys의 w는 "칸" 단위. x,y = 왼쪽 위. 반환: 문자열 (keyRow.layout으로 위치만 받을 수도 있어요).
 * @param {{ x?: number, y?: number, unit?: number, h?: number, gap?: number, theme?: string, keys: Array<{ w?: number } & object> }} o
 * @example keyRow({ x: 10, y: 10, unit: 44, keys: [{ label: 'Q', sub: 'ㅂ' }, { label: 'W', sub: 'ㅈ' }] })
 */
export function keyRow(o = {}) {
  return keyRow.layout(o).map((k) => keycap({ theme: o.theme, ...k })).join('')
}
keyRow.layout = ({ x = 0, y = 0, unit = 44, h, gap = 5, keys = [] } = {}) => {
  let cx = x
  const hh = h ?? unit
  return keys.map((k) => {
    const kw = (k.w ?? 1) * unit + ((k.w ?? 1) - 1) * gap
    const out = { ...k, x: cx, y, w: kw, h: k.h ?? hh }
    cx += kw + gap
    return out
  })
}

/**
 * 단축키 콤보 그림: [⌘] + [C]. x = 가운데(anchor 'middle') 또는 왼쪽, y = 키 위쪽.
 * @param {string[]} keys 예: ['⌘','C'], ['cmd','shift','4'], ['control','space']
 * @param {{ x?: number, y?: number, h?: number, gap?: number, anchor?: 'middle'|'start', pressed?: boolean, theme?: string, color?: string, showKo?: boolean }} [o]
 * @example comboKeys(['⌘', 'C'], { x: 320, y: 40, h: 84 })
 */
export function comboKeys(keys = [], o = {}) {
  const { x = 0, y = 0, h = 72, anchor = 'middle', pressed = true, theme = 'light', color } = o
  const m = comboKeys.measure(keys, o)
  let cx = anchor === 'middle' ? x - m.w / 2 : x
  const plusW = h * 0.55
  let s = ''
  m.keys.forEach((k, i) => {
    if (i) {
      s += icon('plus', { x: cx + plusW / 2, y: y + h * 0.46, size: h * 0.36, color: PALETTE.inkSoft, sw: 3 })
      cx += plusW
    }
    const glyph = k.glyph
    if (ARROW_NAME[k.id]) {
      // 화살표 키: 큰 화살표 + 아래 작은 이름(왼쪽/오른쪽/위/아래) — 세모 하나만 있으면 무슨 키인지 알기 어려워요
      s += keycap({ x: cx, y, w: k.pw, h, label: ARROW_NAME[k.id], symbol: `arrow-${k.id}`, pressed, theme, color, layout: 'mod', size: h * 0.36 })
    } else {
      s += keycap({ x: cx, y, w: k.pw, h, label: glyph ? k.name : k.label, symbol: glyph ? glyphChar(glyph) : '', pressed, theme, color, layout: glyph ? (k.name ? 'mod' : 'center') : 'center', size: glyph ? h * (k.name ? 0.32 : 0.4) : (k.label.length <= 2 ? h * 0.42 : h * 0.22) })
    }
    cx += k.pw
  })
  return s
}
comboKeys.measure = (keys = [], { h = 72 } = {}) => {
  const ks = keys.map((k) => {
    const info = keyInfo(k)
    const pw = Math.max(h * 1.0, info.glyph ? h * Math.max(1.12, (info.w ?? 1) * 0.95) : (info.label.length > 2 ? textWidth(info.label, h * 0.22) + h * 0.5 : h))
    return { ...info, pw }
  })
  const plusW = h * 0.55
  return { keys: ks, w: ks.reduce((a, k) => a + k.pw, 0) + plusW * Math.max(0, ks.length - 1), h }
}
const ARROW_NAME = { left: '왼쪽', right: '오른쪽', up: '위', down: '아래' }
function glyphChar(glyph) {
  return Object.keys(KEY_GLYPH).find((c) => KEY_GLYPH[c] === glyph) ?? glyph
}

// ───────────────────────────── 손 (트랙패드 제스처) ─────────────────────────────

const FINGER = [
  { id: 'index', bx: -25, by: 60, tx: -31, ty: 2, w: 17 },
  { id: 'middle', bx: -7, by: 56, tx: -9, ty: -8, w: 17.5 },
  { id: 'ring', bx: 11, by: 58, tx: 13, ty: -1, w: 16.5 },
  { id: 'pinky', bx: 28, by: 66, tx: 34, ty: 18, w: 14 },
]

/**
 * 위에서 본 오른손 + 움직임 표시. x,y = 닿는 손가락 끝들의 가운데(트랙패드에 닿는 곳).
 * @param {{ x?: number, y?: number, fingers?: 1|2|3|4, motion?: 'none'|'tap'|'click'|'up'|'down'|'left'|'right'|'pinch-in'|'pinch-out',
 *   scale?: number, color?: string, sleeve?: string }} o  color = 움직임 표시 색
 * @example hand({ x: 260, y: 150, fingers: 2, motion: 'up' })
 */
export function hand(o = {}) {
  const { x = 0, y = 0, fingers = 1, motion = 'none', scale = 1 } = o
  const color = o.color ?? PALETTE.brand
  const sleeve = o.sleeve ?? PALETTE.sleeve
  const pinch = motion === 'pinch-in' || motion === 'pinch-out'
  const n = pinch ? 1 : Math.max(1, Math.min(4, fingers))
  const ext = FINGER.map((f, i) => i < n)
  // 엄지
  const thumbBase = [-34, 102]
  const thumbTip = pinch ? (motion === 'pinch-out' ? [-66, 52] : [-50, 30]) : [-56, 66]
  const indexTip = pinch && motion === 'pinch-in' ? [-30, 4] : null
  const tips = []
  const L = PALETTE.skinLine
  const S = PALETTE.skin
  const cap = (a, b, w, col) => `<path d="M${R(a[0])} ${R(a[1])}L${R(b[0])} ${R(b[1])}" stroke="${col}" stroke-width="${R(w)}" stroke-linecap="round"/>`
  const palm = 'M-37 60Q-6 46 38 62Q43 80 41 100Q40 128 27 148H-24Q-40 126 -40 100Q-41 78 -37 60Z'
  const fingerSegs = FINGER.map((f, i) => {
    if (ext[i]) {
      const tip = i === 0 && indexTip ? indexTip : [f.tx, f.ty]
      tips.push(tip)
      return { a: [f.bx, f.by], b: tip, w: f.w, ext: true }
    }
    return { a: [f.bx, f.by + 4], b: [f.bx + (f.tx - f.bx) * 0.1, f.by - 14], w: f.w, ext: false }
  })
  if (pinch) tips.push(thumbTip)
  // 1) 테두리
  let back = `<rect x="-29" y="138" width="60" height="70" fill="${L}"/>`
  back += fingerSegs.map((f) => cap(f.a, f.b, f.w + 3.4, L)).join('')
  back += cap(thumbBase, thumbTip, 21.4, L)
  back += `<path d="${palm}" fill="${L}" stroke="${L}" stroke-width="3.4" stroke-linejoin="round"/>`
  // 2) 살색
  let fill = `<rect x="-27.3" y="138" width="56.6" height="70" fill="${S}"/>`
  fill += fingerSegs.map((f) => cap(f.a, f.b, f.w, S)).join('')
  fill += cap(thumbBase, thumbTip, 18, S)
  fill += `<path d="${palm}" fill="${S}"/>`
  // 3) 손톱·주름
  let det = ''
  fingerSegs.forEach((f) => {
    if (f.ext) {
      const d = norm(vec(f.a, f.b))
      const nx = f.b[0] - d[0] * 7.5
      const ny = f.b[1] - d[1] * 7.5
      const ang = (Math.atan2(d[1], d[0]) * 180) / Math.PI + 90
      det += `<ellipse cx="${R(nx)}" cy="${R(ny)}" rx="${R(f.w * 0.28)}" ry="5.2" fill="${PALETTE.nail}" transform="rotate(${R(ang)} ${R(nx)} ${R(ny)})"/>`
      const kx = f.a[0] + (f.b[0] - f.a[0]) * 0.45
      const ky = f.a[1] + (f.b[1] - f.a[1]) * 0.45
      det += `<path d="M${R(kx - f.w * 0.22)} ${R(ky)}h${R(f.w * 0.44)}" stroke="${PALETTE.skinShade}" stroke-width="1.6" stroke-linecap="round"/>`
    } else {
      det += `<path d="M${R(f.b[0] - f.w * 0.3)} ${R(f.b[1] + 6)}q${R(f.w * 0.3)} 3 ${R(f.w * 0.6)} 0" stroke="${PALETTE.skinShade}" fill="none" stroke-width="1.8" stroke-linecap="round"/>`
    }
  })
  {
    const d = norm(vec(thumbBase, thumbTip))
    const nx = thumbTip[0] - d[0] * 7
    const ny = thumbTip[1] - d[1] * 7
    const ang = (Math.atan2(d[1], d[0]) * 180) / Math.PI + 90
    det += `<ellipse cx="${R(nx)}" cy="${R(ny)}" rx="5" ry="5.6" fill="${PALETTE.nail}" transform="rotate(${R(ang)} ${R(nx)} ${R(ny)})"/>`
  }
  det += `<path d="M-14 92q12 6 26 0" stroke="${PALETTE.skinShade}" fill="none" stroke-width="2" stroke-linecap="round" opacity=".7"/>`
  // 소매
  det += `<rect x="-38" y="168" width="78" height="48" rx="12" fill="${sleeve}"/><rect x="-38" y="168" width="78" height="11" rx="5.5" fill="${shade(sleeve, -0.18)}"/>`
  // 닿는 곳 가운데로 옮기기
  const cxL = tips.reduce((a, t) => a + t[0], 0) / tips.length
  const cyL = tips.reduce((a, t) => a + t[1], 0) / tips.length
  // 움직임 표시
  let under = ''
  let over = ''
  const arrowL = (a, b, w = 5) => arrow({ from: a, to: b, color, width: w })
  if (motion === 'tap' || motion === 'click') {
    tips.forEach((t) => {
      under += `<circle cx="${R(t[0])}" cy="${R(t[1] - 2)}" r="16" fill="${alpha(color, 0.18)}" stroke="${color}" stroke-width="2.5"/>`
      under += `<circle cx="${R(t[0])}" cy="${R(t[1] - 2)}" r="27" fill="none" stroke="${color}" stroke-width="2" opacity=".45"/>`
    })
    if (motion === 'click') {
      const t = tips[0]
      over += [-1, 0, 1].map((i) => `<path d="M${R(t[0] + i * 13)} ${R(t[1] - 36 + Math.abs(i) * 5)}l${R(i * 3)} 8" stroke="${color}" stroke-width="4" stroke-linecap="round"/>`).join('')
    }
  } else if (motion === 'up' || motion === 'down') {
    tips.forEach((t) => {
      const a = [t[0], t[1] - 14]
      const b = [t[0], t[1] - 58]
      over += motion === 'up' ? arrowL(a, b) : arrowL(b, a)
      under += `<circle cx="${R(t[0])}" cy="${R(t[1] - 2)}" r="12" fill="${alpha(color, 0.18)}"/>`
    })
  } else if (motion === 'left' || motion === 'right') {
    const xs = tips.map((t) => t[0])
    const ymid = Math.min(...tips.map((t) => t[1])) + 4
    tips.forEach((t) => { under += `<circle cx="${R(t[0])}" cy="${R(t[1] - 2)}" r="12" fill="${alpha(color, 0.18)}"/>` })
    if (motion === 'left') over += arrowL([Math.min(...xs) - 18, ymid], [Math.min(...xs) - 74, ymid], 5.5)
    else over += arrowL([Math.max(...xs) + 18, ymid], [Math.max(...xs) + 74, ymid], 5.5)
  } else if (pinch) {
    const [a, b] = [tips[0], tips[1]]
    const d = norm(vec(b, a))
    tips.forEach((t) => { under += `<circle cx="${R(t[0])}" cy="${R(t[1] - 2)}" r="12" fill="${alpha(color, 0.18)}"/>` })
    if (motion === 'pinch-out') {
      over += arrowL([a[0] + d[0] * 14, a[1] + d[1] * 14], [a[0] + d[0] * 52, a[1] + d[1] * 52])
      over += arrowL([b[0] - d[0] * 14, b[1] - d[1] * 14], [b[0] - d[0] * 52, b[1] - d[1] * 52])
    } else {
      over += arrowL([a[0] + d[0] * 50, a[1] + d[1] * 50], [a[0] + d[0] * 16, a[1] + d[1] * 16])
      over += arrowL([b[0] - d[0] * 50, b[1] - d[1] * 50], [b[0] - d[0] * 16, b[1] - d[1] * 16])
    }
  }
  return `<g class="hand" transform="translate(${R(x)} ${R(y)}) scale(${R(scale)}) translate(${R(-cxL)} ${R(-cyL)})">${under}${back}${fill}${det}${over}</g>`
}

/** 트랙패드(위에서 본 모습). x,y = 왼쪽 위 */
export function trackpad({ x = 0, y = 0, w = 360, h = 230, highlight = false } = {}) {
  return `<rect x="${R(x)}" y="${R(y + 5)}" width="${R(w)}" height="${R(h)}" rx="18" fill="${PALETTE.aluDark}"/>` +
    `<rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" rx="18" fill="${PALETTE.aluLight}" stroke="${highlight ? PALETTE.brand : PALETTE.aluEdge}" stroke-width="${highlight ? 3 : 1.6}"/>` +
    `<rect x="${R(x + 8)}" y="${R(y + 8)}" width="${R(w - 16)}" height="${R(h - 16)}" rx="13" fill="none" stroke="#fff" stroke-width="2" opacity=".8"/>`
}

// ───────────────────────────── 화면 꾸밈 ─────────────────────────────

/**
 * macOS 느낌의 배경 화면(부드러운 물결). x,y = 왼쪽 위.
 * @example wallpaper({ x: 0, y: 0, w: 640, h: 400, r: 12 })
 */
export function wallpaper({ x = 0, y = 0, w = 640, h = 400, r = 0, tone = 'violet' } = {}) {
  const id = uid('wp')
  const tones = {
    violet: ['#7B8CFF', '#B28BFF', '#FF9EC7', '#5A6BEF', '#FFC4A8'],
    ocean: ['#5BC0F8', '#5B7BF7', '#7FE3D0', '#3F5BD0', '#C4F1FF'],
    sunset: ['#FF9E7A', '#FF6FA8', '#FFD27A', '#E8508A', '#FFE7B8'],
  }[tone] ?? ['#7B8CFF', '#B28BFF', '#FF9EC7', '#5A6BEF', '#FFC4A8']
  const P = (fx, fy) => `${R(x + w * fx)} ${R(y + h * fy)}`
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${tones[0]}"/><stop offset=".55" stop-color="${tones[1]}"/><stop offset="1" stop-color="${tones[2]}"/></linearGradient>` +
    `<clipPath id="${id}-c"><rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" rx="${R(r)}"/></clipPath></defs>` +
    `<g clip-path="url(#${id}-c)"><rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" fill="url(#${id})"/>` +
    `<path d="M${P(0, 0.62)}C${P(0.25, 0.45)} ${P(0.5, 0.85)} ${P(1, 0.55)}V${R(y + h)}H${R(x)}Z" fill="${tones[3]}" opacity=".45"/>` +
    `<path d="M${P(0, 0.8)}C${P(0.3, 0.68)} ${P(0.65, 1)} ${P(1, 0.74)}V${R(y + h)}H${R(x)}Z" fill="${tones[4]}" opacity=".5"/>` +
    `<circle cx="${R(x + w * 0.82)}" cy="${R(y + h * 0.22)}" r="${R(Math.min(w, h) * 0.16)}" fill="#fff" opacity=".18"/></g>`
}

/**
 * 메뉴 막대.  · 앱 이름 · 메뉴들 … 오른쪽에 입력 소스·배터리·Wi-Fi·Spotlight·제어 센터·시계 (맥북 에어 기본 순서). x,y = 왼쪽 위.
 * @param {{ x?: number, y?: number, w?: number, h?: number, app?: string, menus?: string[], input?: string, clock?: string,
 *   fontSize?: number, status?: string[] }} o
 *   status: 오른쪽 아이콘(왼→오) 기본 ['input','battery','wifi','spotlight','control-center']. 좁으면 앞에서부터 빼요.
 */
export function menuBar(o = {}) {
  const L = menuBar.layout(o)
  const { x = 0, y = 0, w = 640, h = 26 } = o
  const cy = y + h / 2
  const fs = L.fs
  let s = `<rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" fill="rgba(255,255,255,.55)"/>`
  s += icon('apple', { x: L.apple, y: cy - 0.5, size: h * 0.62, color: PALETTE.ink })
  s += text(L.appName, { x: L.appX, y: cy, size: fs, weight: 800, anchor: 'start', valign: 'middle', fit: true })
  for (const m of L.menus) s += text(m.text, { x: m.x, y: cy, size: fs, weight: 500, anchor: 'start', valign: 'middle', fit: true })
  s += text(L.clock, { x: x + w - h * 0.4, y: cy, size: fs * 0.95, weight: 600, anchor: 'end', valign: 'middle', fit: true })
  for (const it of L.status) {
    if (it.id === 'input') {
      s += `<rect x="${R(it.x - h * 0.36)}" y="${R(cy - h * 0.32)}" width="${R(h * 0.72)}" height="${R(h * 0.64)}" rx="${R(h * 0.14)}" fill="${PALETTE.ink}"/>`
      s += text(L.input, { x: it.x, y: cy, size: h * 0.42, weight: 800, fill: '#fff', valign: 'middle' })
    } else if (it.id === 'battery') s += icon('battery', { x: it.x, y: cy, size: h * 0.78, color: PALETTE.ink, sw: 1.7 })
    else if (it.id === 'wifi') s += icon('wifi', { x: it.x, y: cy, size: h * 0.66, color: PALETTE.ink, sw: 2.2 })
    else if (it.id === 'spotlight') s += icon('search', { x: it.x, y: cy, size: h * 0.6, color: PALETTE.ink, sw: 2.4 })
    else if (it.id === 'control-center') s += icon('control-center', { x: it.x, y: cy, size: h * 0.62, color: PALETTE.ink, sw: 2 })
  }
  return s
}
/** menuBar 배치 계산 (menuBar와 positions가 같이 써요) */
menuBar.layout = (o = {}) => {
  const { x = 0, w = 640, h = 26, app = 'Finder', input = '한', clock = '12월 13일 (일) 오후 3:30', fontSize } = o
  const menusIn = o.menus ?? ['파일', '편집', '보기', '이동', '윈도우', '도움말']
  const fs = fontSize ?? h * 0.5
  const clockW = textWidth(clock, fs * 0.95, { weight: 600 })
  let rx = x + w - clockW - h * 0.4 - h * 0.55 // 시계 왼쪽 첫 아이콘 가운데
  const want = o.status ?? ['input', 'battery', 'wifi', 'spotlight', 'control-center']
  const step = { input: h * 1.05, battery: h * 1.2, wifi: h * 1.0, spotlight: h * 0.95, 'control-center': h * 1.0 }
  // 오른쪽부터 자리 잡기
  const status = []
  for (let i = want.length - 1; i >= 0; i--) {
    status.unshift({ id: want[i], x: rx })
    rx -= step[want[i - 1]] ?? h
  }
  const appX = x + h * 1.45
  let cx = appX + textWidth(app, fs, { weight: 800 }) + fs * 1.1
  const rightLimit = (status[0]?.x ?? x + w - clockW) - h * 0.9
  const menus = []
  for (const m of menusIn) {
    const mw = textWidth(m, fs, { weight: 500 })
    if (cx + mw > rightLimit) break
    menus.push({ text: m, x: cx, w: mw })
    cx += mw + fs * 1.0
  }
  const at = Object.fromEntries(status.map((it) => [it.id, it.x]))
  return { fs, apple: x + h * 0.75, appX, appName: app, input, clock, clockW, menus, menusEnd: cx - fs, status, at }
}
/** menuBar 아이콘들의 x 위치 (설명선 붙일 때): { apple, app, menusEnd, menuGap, input, battery, wifi, spotlight, controlCenter, clock } */
menuBar.positions = (o = {}) => {
  const L = menuBar.layout(o)
  const { x = 0, w = 640, h = 26 } = o
  return {
    apple: L.apple, app: L.appX + textWidth(L.appName, L.fs, { weight: 800 }) / 2, menusEnd: L.menusEnd,
    // 가운데쯤 두 메뉴 사이 빈틈 (설명선 점 자리)
    menuGap: L.menus.length > 1 ? (() => { const i = Math.floor((L.menus.length - 1) / 2); return (L.menus[i].x + L.menus[i].w + L.menus[i + 1].x) / 2 })() : L.menusEnd + 8,
    clock: x + w - h * 0.4 - L.clockW / 2, controlCenter: L.at['control-center'], spotlight: L.at.spotlight, wifi: L.at.wifi,
    battery: L.at.battery, input: L.at.input,
  }
}

/**
 * Dock (앱 아이콘 줄 + 실행 중 점). cx = 가운데, y = Dock 위쪽.
 * @param {{ cx?: number, y?: number, size?: number, apps?: string[], running?: string[], highlight?: boolean }} o
 *   apps에 '|' 를 넣으면 구분선(휴지통 앞 등).
 */
export function dock(o = {}) {
  const { cx = 320, y = 0, size = 40, highlight = false } = o
  const apps = o.apps ?? ['finder', 'apps', 'safari', 'messages', 'mail', 'photos', 'notes', 'music', 'calculator', 'terminal', 'settings', '|', 'trash']
  const running = new Set(o.running ?? ['finder', 'safari', 'terminal'])
  const gap = size * 0.2
  const sepW = size * 0.45
  const w = apps.reduce((a, k) => a + (k === '|' ? sepW : size + gap), gap)
  const h = size + size * 0.42
  const left = cx - w / 2
  let s = `<rect x="${R(left)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" rx="${R(size * 0.36)}" fill="rgba(255,255,255,.42)" stroke="${highlight ? PALETTE.brand : 'rgba(255,255,255,.75)'}" stroke-width="${highlight ? 3 : 1.4}"/>`
  let ix = left + gap
  for (const k of apps) {
    if (k === '|') { s += `<path d="M${R(ix + sepW / 2 - gap / 2)} ${R(y + size * 0.22)}V${R(y + h - size * 0.22)}" stroke="rgba(31,35,48,.25)" stroke-width="1.5"/>`; ix += sepW; continue }
    s += appIcon({ x: ix + size / 2, y: y + size * 0.15 + size / 2, size, kind: k })
    if (running.has(k)) s += `<circle cx="${R(ix + size / 2)}" cy="${R(y + h - size * 0.12)}" r="${R(size * 0.06)}" fill="${PALETTE.ink}" opacity=".7"/>`
    ix += size + gap
  }
  return s
}
dock.measure = (o = {}) => {
  const { size = 40 } = o
  const apps = o.apps ?? ['finder', 'apps', 'safari', 'messages', 'mail', 'photos', 'notes', 'music', 'calculator', 'terminal', 'settings', '|', 'trash']
  const gap = size * 0.2
  const sepW = size * 0.45
  return { w: apps.reduce((a, k) => a + (k === '|' ? sepW : size + gap), gap), h: size * 1.42 }
}

// ───────────────────────────── 나무(파일 시스템) ─────────────────────────────

function nodeName(n) { return String(n?.name ?? '') }
function isDirNode(n) {
  if (n.kind) return n.kind === 'dir' || n.kind === 'folder' || n.kind === 'drive' || n.kind === 'home'
  return Array.isArray(n.children) || nodeName(n).endsWith('/') || nodeName(n) === '~'
}
function cleanName(n) {
  const s = nodeName(n)
  return s === '/' ? '/' : s.replace(/\/$/, '')
}
function joinPath(parent, name) {
  if (parent === null) return name
  if (parent === '/') return '/' + name
  return parent + '/' + name
}

/**
 * 거꾸로 선 나무 (파일 시스템 그림). 뿌리가 맨 위, 자식은 아래로. x,y = 영역 왼쪽 위.
 * 노드 스펙: { name, children?, label?, sublabel?, kind?: 'dir'|'file'|'app'|'drive'|'home', ext?, dim? }
 *   이름이 '/'로 끝나거나 children이 있으면 폴더. 뿌리 '/'는 디스크 아이콘, '~'·home은 집 표시 폴더.
 * @param {{ x?: number, y?: number, w?: number, h?: number, nodes: object, highlight?: string|string[], here?: string,
 *   localize?: boolean, maxIcon?: number, hereMood?: string, hereLabel?: string, color?: string, compact?: boolean }} o
 *   highlight: '/Users/me/Documents' 같은 경로(뿌리~그 노드까지 길을 칠해요), 이름 배열, 또는 노드 이름 하나.
 *   here: 깜빡이가 서 있을 노드(같은 방식). localize: 표준 폴더를 한국어로 보여 주고 영어는 작게.
 * @example tree({ x: 0, y: 0, w: 640, h: 360, nodes: { name: '/', children: [{ name: 'Users', children: [{ name: 'me', children: [] }] }] }, here: '/Users/me' })
 */
export function tree(o = {}) {
  const { x = 0, y = 0, w = 640, h = 360, localize = false, maxIcon = 64, hereMood = 'happy', hereLabel = '' } = o
  const hc = o.color ?? PALETTE.brand
  const root = o.nodes ?? { name: '/', children: [] }
  // 1) 펼치기
  const all = []
  let leaves = 0
  let maxDepth = 0
  const walk = (n, depth, parentPath, parent) => {
    const name = cleanName(n)
    const node = { spec: n, name, depth, path: joinPath(parentPath, name), parent, kids: [] }
    all.push(node)
    maxDepth = Math.max(maxDepth, depth)
    const kids = Array.isArray(n.children) ? n.children : []
    if (!kids.length) node.slot = leaves++
    else {
      node.kids = kids.map((c) => walk(c, depth + 1, node.path, node))
      node.slot = (node.kids[0].slot + node.kids[node.kids.length - 1].slot) / 2
    }
    return node
  }
  const top = walk(root, 0, null, null)
  // 2) 찾기
  const find = (q) => {
    if (q === undefined || q === null || q === '') return null
    if (Array.isArray(q)) {
      let cur = top
      const parts = q.map(String)
      if (cleanName({ name: parts[0] }) !== top.name) return null
      for (const p of parts.slice(1)) { cur = cur.kids.find((k) => k.name === cleanName({ name: p })); if (!cur) return null }
      return cur
    }
    const s = String(q)
    return all.find((n) => n.path === s) ?? all.find((n) => n.path === s.replace(/\/$/, '')) ?? all.find((n) => n.name === s) ?? null
  }
  const hiNode = find(o.highlight)
  const hereNode = find(o.here)
  const onPath = new Set()
  for (let n = hiNode; n; n = n.parent) onPath.add(n)
  // 3) 크기
  const slotW = w / Math.max(1, leaves)
  // 층 사이에 선(줄기 → 가로선 → 내림)이 들어갈 틈 GAP을 꼭 남겨요. 마지막 층 아래는 틈이 필요 없어요.
  const GAP = 25
  const levelH = (h + GAP) / (maxDepth + 1)
  let isz = Math.max(22, Math.min(maxIcon, slotW * 0.6, levelH * 0.56))
  const fs = o.labelSize ?? Math.max(12, Math.min(18, isz * 0.34))
  const labelH = fs * 1.3 + (localize ? Math.max(11, fs * 0.78) * 1.2 : 0)
  isz = Math.max(20, Math.min(isz, levelH - labelH - GAP))
  for (const n of all) {
    n.x = x + (n.slot + 0.5) * slotW
    n.y = y + n.depth * levelH + isz * 0.5
  }
  // 4) 선
  const lineCol = '#CDBDA4'
  let lines = ''
  let hiLines = ''
  const subOf = (n) => n.spec.sublabel ?? (localize && LOCALIZED[n.name] ? n.name : '')
  for (const n of all) {
    if (!n.kids.length) continue
    const y0 = n.y + isz * 0.42 + labelBlockH({ label: 'x', sublabel: subOf(n), size: isz, labelSize: fs }) + 5
    const childTop = n.kids[0].y - isz * 0.42 - 5
    const busY = y0 + (childTop - y0) * 0.42
    const rr = Math.min(8, (childTop - busY) * 0.6)
    lines += `<path d="M${R(n.x)} ${R(y0)}V${R(busY)}" stroke="${lineCol}" stroke-width="${STROKE.connector}" stroke-linecap="round" fill="none"/>`
    for (const k of n.kids) {
      const dx = k.x - n.x
      const p = Math.abs(dx) < 1
        ? `M${R(n.x)} ${R(busY)}V${R(childTop)}`
        : `M${R(n.x)} ${R(busY)}H${R(k.x - Math.sign(dx) * rr)}Q${R(k.x)} ${R(busY)} ${R(k.x)} ${R(busY + rr)}V${R(childTop)}`
      const hot = onPath.has(k) && onPath.has(n)
      const seg = `<path d="${p}" stroke="${hot ? hc : lineCol}" stroke-width="${hot ? 4.5 : STROKE.connector}" stroke-linecap="round" stroke-linejoin="round" fill="none"/>`
      if (hot) hiLines += `<path d="M${R(n.x)} ${R(y0)}V${R(busY)}" stroke="${hc}" stroke-width="4.5" stroke-linecap="round"/>` + seg
      else lines += seg
    }
  }
  // 5) 노드
  let nodes = ''
  for (const n of all) {
    const sp = n.spec
    const label0 = sp.label ?? (localize && LOCALIZED[n.name] ? LOCALIZED[n.name] : n.name)
    const sub = subOf(n)
    const hot = onPath.has(n)
    const common = { x: n.x, y: n.y, size: isz, label: label0, sublabel: sub, labelSize: fs, labelMax: slotW - 4, highlight: n === hiNode ? hc : false, dim: sp.dim ?? n.name.startsWith('.'), labelColor: hot ? shade(hc, -0.25) : PALETTE.ink }
    const kind = sp.kind ?? (n.depth === 0 && (n.name === '/' || /macintosh/i.test(n.name)) ? 'drive' : null)
    if (kind === 'drive') nodes += driveIcon(common)
    else if (kind === 'app' || /\.app$/i.test(n.name)) nodes += appIcon({ ...common, kind: sp.app ?? appKindFor(n.name), size: isz * 0.86, highlight: common.highlight })
    else if (isDirNode(sp) || kind === 'home') {
      const home = kind === 'home' || n.name === '~' || sp.home
      nodes += folderIcon({ ...common, glyph: sp.glyph ?? (home ? 'house' : folderGlyphFor(n.name)), color: sp.color })
    } else nodes += fileIcon({ ...common, ext: sp.ext ?? n.name })
  }
  // 6) 깜빡이
  let me = ''
  if (hereNode) {
    // 옆 노드와 겹치지 않으면 오른쪽 옆에 서고, 자리가 좁으면 아이콘 오른쪽 위에 걸터앉아요
    let ms = Math.max(30, isz * 0.85)
    const same = all.filter((n) => n.depth === hereNode.depth && n !== hereNode)
    const rightN = same.filter((n) => n.x > hereNode.x).sort((a, b) => a.x - b.x)[0]
    const leftN = same.filter((n) => n.x < hereNode.x).sort((a, b) => b.x - a.x)[0]
    const freeR = (rightN ? rightN.x - isz * 0.5 : x + w) - (hereNode.x + isz * 0.5)
    const freeL = (hereNode.x - isz * 0.5) - (leftN ? leftN.x + isz * 0.5 : x)
    let mx
    let my = hereNode.y + isz * 0.42
    if (freeR >= ms * 0.95) mx = hereNode.x + isz * 0.5 + ms * 0.5
    else if (freeL >= ms * 0.95) mx = hereNode.x - isz * 0.5 - ms * 0.5
    else { ms = Math.max(30, isz * 0.72); mx = hereNode.x + isz * 0.42; my = hereNode.y + isz * 0.1 }
    me = mascot({ x: mx, y: my, size: ms, mood: hereMood })
    if (hereLabel) {
      const ps = Math.max(12, fs * 0.85)
      const pw = pill.measure({ text: hereLabel, size: ps }).w
      const side = mx > hereNode.x ? 1 : -1
      const px = mx + side * (ms * 0.42 + pw / 2)
      const fits = side > 0 ? px + pw / 2 <= x + w && (!rightN || px + pw / 2 < rightN.x - isz * 0.5) : px - pw / 2 >= x && (!leftN || px - pw / 2 > leftN.x + isz * 0.5)
      me += fits ? pill({ x: px, y: my - ms * 0.75, text: hereLabel, size: ps, fill: PALETTE.brand, color: '#fff' })
        : pill({ x: mx, y: my - ms * 1.2 - 4, text: hereLabel, size: ps, fill: PALETTE.brand, color: '#fff' })
    }
  }
  return `<g class="tree">${lines}${hiLines}${nodes}${me}</g>`
}

// ───────────────────────────── 집 · 방 · 주소 (경로 = 주소 비유) ─────────────────────────────

/**
 * 방 하나 (폴더 = 방). 벽지 색, 나무 바닥, 문, 문패(이름). 안의 물건(파일)은 바닥 위에 서 있어요. x,y = 왼쪽 위.
 * @param {{ x?: number, y?: number, w?: number, h?: number, label?: string, color?: string, items?: Array<string|object>,
 *   door?: 'left'|'right'|false, highlight?: boolean, iconSize?: number, sublabel?: string }} o
 *   items: '숙제.txt' 같은 이름 또는 itemIcon 스펙. 폴더 항목은 '서랍'(작은 폴더)으로 보여요.
 * @example room({ x: 20, y: 40, w: 280, h: 160, label: '문서', items: ['숙제.txt', '일기.txt'] })
 */
export function room(o = {}) {
  const { x = 0, y = 0, w = 260, h = 150, label = '', sublabel = '', color = PALETTE.info, door = 'right', highlight = false } = o
  const items = (o.items ?? []).map((it) => (typeof it === 'string' ? { name: it } : it))
  const floorH = Math.max(12, h * 0.12)
  let s = `<rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" fill="${mix(color, '#FFFFFF', 0.82)}"/>`
  // 벽지 줄무늬
  for (let i = 1; i < w / 26; i++) s += `<path d="M${R(x + i * 26)} ${R(y)}V${R(y + h - floorH)}" stroke="${mix(color, '#FFFFFF', 0.7)}" stroke-width="2"/>`
  s += `<rect x="${R(x)}" y="${R(y + h - floorH)}" width="${R(w)}" height="${R(floorH)}" fill="${PALETTE.wood}"/>`
  s += `<path d="M${R(x)} ${R(y + h - floorH)}H${R(x + w)}" stroke="${PALETTE.woodDark}" stroke-width="3"/>`
  if (door) {
    const dw = Math.min(42, w * 0.16)
    const dh = Math.min(h * 0.55, 82)
    const dx = door === 'left' ? x + 12 : x + w - dw - 12
    const dy = y + h - floorH - dh
    s += `<rect x="${R(dx)}" y="${R(dy)}" width="${R(dw)}" height="${R(dh)}" rx="5" fill="${shade(color, -0.05)}" stroke="${shade(color, -0.35)}" stroke-width="2"/>`
    s += `<circle cx="${R(door === 'left' ? dx + dw - 8 : dx + 8)}" cy="${R(dy + dh * 0.55)}" r="3" fill="${PALETTE.sun}"/>`
  }
  // 문패
  if (label) {
    const m = pill.measure({ text: label, size: 15, icon: 'folder' })
    s += pill({ x: x + 12 + m.w / 2, y: y + 20, text: label, size: 15, fill: '#fff', color: shade(color, -0.35), stroke: shade(color, -0.1), sw: 2, icon: 'folder' })
    if (sublabel) s += text(sublabel, { x: x + 14 + m.w + 6, y: y + 20, size: 12, weight: 600, fill: PALETTE.inkSoft, anchor: 'start', valign: 'middle', mono: true })
  }
  // 물건
  const isz = o.iconSize ?? Math.min(56, (h - floorH - 46) * 0.8, (w - 70) / Math.max(1, items.length) * 0.62)
  const avail = w - (door ? Math.min(42, w * 0.16) + 30 : 20)
  const startX = door === 'left' ? x + w - avail - 4 : x + 10
  const lfs = Math.max(12, Math.min(15, isz * 0.32))
  items.forEach((it, i) => {
    const ix = startX + (avail / items.length) * (i + 0.5)
    const iy = y + h - floorH - 4 - lfs * 1.3 - isz * 0.5
    s += itemIcon(it, { x: ix, y: iy, size: isz, labelSize: lfs, labelMax: avail / items.length - 4 })
  })
  s += `<rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" fill="none" stroke="${highlight ? PALETTE.brand : PALETTE.wall}" stroke-width="${highlight ? 4 : 0}"/>`
  return s
}

/**
 * 단면을 잘라 본 집 (집 = 홈 폴더, 방 = 폴더, 물건 = 파일). x,y = 왼쪽 위 (지붕 꼭대기 포함).
 * @param {{ x?: number, y?: number, w?: number, h?: number, label?: string, rooms?: Array<object>, cols?: number, highlight?: string }} o
 *   rooms: room()에 넘길 { label, color, items } 들. highlight: 강조할 방 label.
 * @example house({ x: 40, y: 20, w: 560, h: 360, label: 'me (홈 폴더)', rooms: [{ label: '문서', items: ['숙제.txt'] }] })
 */
export function house(o = {}) {
  const { x = 0, y = 0, w = 560, h = 360, label = '', cols = 2 } = o
  const rooms = o.rooms ?? []
  const roofH = h * 0.24
  const wall = 10
  const bx = x + 14
  const bw = w - 28
  const by = y + roofH
  const bh = h - roofH
  let s = groundShadow({ x: x + w / 2, y: y + h + 4, w: w * 0.96, h: 9 })
  // 굴뚝 + 지붕
  s += `<rect x="${R(x + w * 0.72)}" y="${R(y + roofH * 0.12)}" width="${R(w * 0.06)}" height="${R(roofH * 0.6)}" fill="${PALETTE.roofDark}"/>`
  s += `<path d="M${R(x)} ${R(by + 4)}L${R(x + w / 2)} ${R(y)}L${R(x + w)} ${R(by + 4)}Z" fill="${PALETTE.roof}" stroke="${PALETTE.roofDark}" stroke-width="4" stroke-linejoin="round"/>`
  if (label) {
    const m = pill.measure({ text: label, size: 17, icon: 'house' })
    s += pill({ x: x + w / 2, y: y + roofH * 0.62, text: label, size: 17, fill: '#fff', color: PALETTE.roofDark, icon: 'house', h: Math.min(m.h, roofH * 0.42) })
  }
  s += `<rect x="${R(bx)}" y="${R(by)}" width="${R(bw)}" height="${R(bh)}" fill="${PALETTE.wall}" stroke="${PALETTE.lineStrong}" stroke-width="3"/>`
  const rows = Math.max(1, Math.ceil(rooms.length / cols))
  const rw = (bw - wall * (cols + 1)) / cols
  const rh = (bh - wall * (rows + 1)) / rows
  rooms.forEach((rm, i) => {
    const c = i % cols
    const r = Math.floor(i / cols)
    s += room({ door: c === 0 ? 'left' : 'right', ...rm, x: bx + wall + c * (rw + wall), y: by + wall + r * (rh + wall), w: rw, h: rh, color: rm.color ?? LEVEL_COLORS[(i + 1) % LEVEL_COLORS.length], highlight: rm.highlight ?? (o.highlight && rm.label === o.highlight) })
  })
  return s
}

/**
 * 색 조각 줄 (주소·경로를 조각으로 보여 줄 때). x = 가운데(anchor 'middle') 또는 왼쪽, y = 가운데.
 * @param {{ x?: number, y?: number, parts: string[], colors?: string[], size?: number, sep?: string, mono?: boolean,
 *   anchor?: 'middle'|'start', gap?: number, solid?: boolean }} o
 *   sep: 조각 사이 글자('/', '›', '' 등). colors 기본은 LEVEL_COLORS (큰 곳 → 작은 곳 같은 순서 = 같은 색).
 * @example chipRow({ x: 320, y: 100, parts: ['Users', 'me', 'Documents'], sep: '/', mono: true })
 */
export function chipRow(o = {}) {
  const { x = 0, y = 0, size = 18, sep = '', mono = false, anchor = 'middle', solid = false } = o
  const m = chipRow.measure(o)
  const colors = o.colors ?? LEVEL_COLORS
  let cx = anchor === 'middle' ? x - m.w / 2 : x
  let s = ''
  m.chips.forEach((c, i) => {
    const col = colors[i % colors.length]
    s += pill({ x: cx + c.w / 2, y, text: c.text, size, mono, fill: solid ? col : mix(col, '#FFFFFF', 0.85), color: solid ? '#fff' : shade(col, -0.3), stroke: solid ? null : col, sw: 2, lip: true })
    cx += c.w
    if (i < m.chips.length - 1) {
      if (sep) s += text(sep, { x: cx + m.sepW / 2, y, size: size * 1.15, weight: 800, fill: PALETTE.inkSoft, valign: 'middle', mono: sep === '/' })
      cx += m.sepW
    }
  })
  return s
}
chipRow.measure = ({ parts = [], size = 18, sep = '', mono = false, gap } = {}) => {
  const chips = parts.map((p) => ({ text: String(p), w: pill.measure({ text: String(p), size, mono }).w }))
  const sepW = gap ?? (sep ? size * 1.3 : size * 0.5)
  return { chips, sepW, w: chips.reduce((a, c) => a + c.w, 0) + sepW * Math.max(0, chips.length - 1), h: size * 1.85 }
}

/**
 * 편지 봉투 아이콘 (주소 비유용). x,y = 가운데.
 */
export function envelope({ x = 0, y = 0, size = 60, color = PALETTE.warn } = {}) {
  const k = size / 100
  const g = `<rect x="-48" y="-32" width="96" height="64" rx="8" fill="#fff" stroke="${PALETTE.lineStrong}" stroke-width="3"/>` +
    `<path d="M-46 -28L0 6L46 -28" fill="none" stroke="${PALETTE.lineStrong}" stroke-width="3" stroke-linejoin="round"/>` +
    `<rect x="22" y="-24" width="18" height="20" rx="2" fill="${color}"/><path d="M-36 14H-4 M-36 22H8" stroke="${PALETTE.inkFaint}" stroke-width="3" stroke-linecap="round"/>`
  return `<g transform="translate(${R(x)} ${R(y)}) scale(${R(k * 1000) / 1000})">${g}</g>`
}

// ───────────────────────────── 맥북 에어 키보드 ─────────────────────────────

const JAMO = { q: 'ㅂ', w: 'ㅈ', e: 'ㄷ', r: 'ㄱ', t: 'ㅅ', y: 'ㅛ', u: 'ㅕ', i: 'ㅑ', o: 'ㅐ', p: 'ㅔ', a: 'ㅁ', s: 'ㄴ', d: 'ㅇ', f: 'ㄹ', g: 'ㅎ', h: 'ㅗ', j: 'ㅓ', k: 'ㅏ', l: 'ㅣ', z: 'ㅋ', x: 'ㅌ', c: 'ㅊ', v: 'ㅍ', b: 'ㅠ', n: 'ㅜ', m: 'ㅡ' }
/** 영문 → 두벌식 자모 (키보드 그림 legend) */
export const HANGUL_JAMO = Object.freeze({ ...JAMO })

/**
 * 맥북 에어(한국어 배열) 키 줄 데이터. 각 줄 { h(줄 높이 배수), keys:[{ id, label, sub?, symbol?, w?, layout? }] }.
 * 한 줄의 w 합은 언제나 14.5칸이에요. id 예: 'esc','f1','touchid','1','q','caps','shift-left','fn','control','option-left','cmd-left','space','left','up'…
 */
export function macKeyboardRows() {
  const L = (ch) => ({ id: ch, label: ch.toUpperCase(), sub: JAMO[ch] })
  return [
    { h: 0.55, keys: [{ id: 'esc', label: 'esc', w: 1.5 }, ...Array.from({ length: 12 }, (_, i) => ({ id: `f${i + 1}`, label: `F${i + 1}`, small: true })), { id: 'touchid', kind: 'touchid', label: '' }] },
    { keys: [{ id: 'backtick', label: '`', sub: '₩' }, ...'1234567890'.split('').map((d) => ({ id: d, label: d })), { id: 'minus', label: '-' }, { id: 'equal', label: '=' }, { id: 'delete', label: 'delete', w: 1.5 }] },
    { keys: [{ id: 'tab', label: 'tab', w: 1.5 }, ...'qwertyuiop'.split('').map(L), { id: 'bracketleft', label: '[' }, { id: 'bracketright', label: ']' }, { id: 'backslash', label: '\\', sub: '₩' }] },
    { keys: [{ id: 'caps', label: 'caps lock', w: 1.8, dot: true }, ...'asdfghjkl'.split('').map(L), { id: 'semicolon', label: ';' }, { id: 'quote', label: "'" }, { id: 'return', label: 'return', w: 1.7 }] },
    { keys: [{ id: 'shift-left', label: 'shift', symbol: '⇧', w: 2.35 }, ...'zxcvbnm'.split('').map(L), { id: 'comma', label: ',' }, { id: 'period', label: '.' }, { id: 'slash', label: '/' }, { id: 'shift-right', label: 'shift', symbol: '⇧', w: 2.15 }] },
    { keys: [{ id: 'fn', label: 'fn', layout: 'fn' }, { id: 'control', label: 'control', symbol: '⌃' }, { id: 'option-left', label: 'option', symbol: '⌥' }, { id: 'cmd-left', label: 'command', symbol: '⌘', w: 1.25 }, { id: 'space', label: '', w: 5 }, { id: 'cmd-right', label: 'command', symbol: '⌘', w: 1.25 }, { id: 'option-right', label: 'option', symbol: '⌥' }, { id: 'arrows', w: 3 }] },
  ]
}

/** 'cmd','⌘','c','shift' 같은 요청 → 키보드 그림의 key id 목록과 맞는지 */
function keyMatches(id, wanted) {
  for (const raw of wanted) {
    const info = keyInfo(raw)
    const w = info.id
    if (id === w || id === String(raw).toLowerCase() || id.startsWith(w + '-')) return true
    if (w === 'touchid' && id === 'touchid') return true
  }
  return false
}

/**
 * 맥북 에어 키보드 (한국어 배열: 영문 + 두벌식 자모, fn/🌐 control option command). x,y = 왼쪽 위.
 * @param {{ x?: number, y?: number, w?: number, theme?: 'dark'|'light', highlight?: string[], rows?: 'all'|'compact'|number[],
 *   deck?: boolean, legends?: boolean, color?: string, dimOthers?: boolean, capsOn?: boolean }} o
 *   capsOn: caps lock 불빛(LED)을 켜요(기본은 꺼진 어두운 점).
 *   highlight: ['cmd','c'] 처럼 (기호 '⌘'도 돼요. 'cmd'는 양쪽 command 모두, 'cmd-left'는 한쪽만). rows 'compact' = 아래 세 줄.
 * @example macKeyboard({ x: 20, y: 20, w: 600, highlight: ['cmd', 'c'] })
 */
export function macKeyboard(o = {}) {
  const m = macKeyboard.measure(o)
  const { theme = 'dark', deck = true, legends = true, dimOthers = false } = o
  const color = o.color ?? PALETTE.brand
  const hl = o.highlight ?? []
  let s = ''
  if (deck) {
    s += `<rect x="${R(m.x)}" y="${R(m.y + 5)}" width="${R(m.w)}" height="${R(m.h)}" rx="${R(m.unit * 0.5)}" fill="${PALETTE.aluDark}"/>`
    s += `<rect x="${R(m.x)}" y="${R(m.y)}" width="${R(m.w)}" height="${R(m.h)}" rx="${R(m.unit * 0.5)}" fill="${theme === 'dark' ? PALETTE.alu : '#F1F2F5'}" stroke="${PALETTE.aluEdge}" stroke-width="1.5"/>`
  }
  for (const k of m.keys) {
    const on = hl.length && keyMatches(k.id, hl)
    const common = { x: k.x, y: k.y, w: k.w, h: k.h, theme, pressed: on, color, dim: dimOthers && hl.length && !on }
    if (!legends) { s += keycap({ ...common, label: '' }); continue }
    if (k.kind === 'touchid') {
      s += keycap({ ...common, label: '' })
      s += `<circle cx="${R(k.x + k.w / 2)}" cy="${R(k.y + k.h * 0.45)}" r="${R(Math.min(k.w, k.h) * 0.34)}" fill="none" stroke="${on ? '#fff' : '#7A8092'}" stroke-width="1.6"/>`
      continue
    }
    if (k.arrowPart) { s += keycap({ ...common, symbol: k.symbol, label: '', size: k.h * 0.5 }); continue }
    if (k.small || k.id === 'esc') { s += keycap({ ...common, label: k.label, size: k.h * (k.id === 'esc' ? 0.4 : 0.36) }); continue }
    if (k.dot) {
      // caps lock 키 왼쪽 위의 작은 불빛(LED). 진짜 맥처럼 평소엔 꺼져 있고(어두운 점), capsOn이면 초록으로 켜져요.
      s += keycap({ ...common, label: k.label, layout: 'center', size: k.h * 0.21 })
      const led = o.capsOn ? PALETTE.lightGreen : on ? 'rgba(255,255,255,.45)' : theme === 'dark' ? '#4A4F5C' : '#C9CDD6'
      s += `<circle cx="${R(k.x + k.h * 0.2)}" cy="${R(k.y + k.h * 0.22)}" r="${R(k.h * 0.06)}" fill="${led}"/>`
      continue
    }
    if (k.layout === 'fn') { s += keycap({ ...common, label: 'fn', layout: 'fn' }); continue }
    if (k.symbol) { s += keycap({ ...common, label: k.label, symbol: k.symbol, layout: 'mod', size: k.h * 0.3 }); continue }
    if (k.sub) { s += keycap({ ...common, label: k.label, sub: k.sub, layout: 'letter', size: k.h * 0.38 }); continue }
    s += keycap({ ...common, label: k.label, size: k.label.length > 1 ? k.h * 0.23 : k.h * 0.4 })
  }
  return s
}
/** macKeyboard 배치 미리 재기 → { x, y, w, h, unit, keys:[{ id, x, y, w, h, … }] } (설명선 위치 잡을 때) */
macKeyboard.measure = ({ x = 0, y = 0, w = 600, rows = 'all', deck = true } = {}) => {
  const all = macKeyboardRows()
  const pick = rows === 'compact' ? [3, 4, 5] : Array.isArray(rows) ? rows : [0, 1, 2, 3, 4, 5]
  const pad = deck ? w * 0.025 : 0
  const gap = Math.max(2, w * 0.0075)
  const pitch = (w - pad * 2 + gap) / 14.5
  const unit = pitch - gap
  const keys = []
  let cy = y + pad
  for (const ri of pick) {
    const row = all[ri]
    const rh = unit * (row.h ?? 1)
    let cx = x + pad
    for (const k of row.keys) {
      const kw = (k.w ?? 1) * pitch - gap
      if (k.id === 'arrows') {
        const aw = (kw - gap * 2) / 3
        const half = (rh - gap) / 2
        keys.push({ id: 'left', symbol: '◀', arrowPart: true, x: cx, y: cy + half + gap, w: aw, h: half })
        keys.push({ id: 'up', symbol: '▲', arrowPart: true, x: cx + aw + gap, y: cy, w: aw, h: half })
        keys.push({ id: 'down', symbol: '▼', arrowPart: true, x: cx + aw + gap, y: cy + half + gap, w: aw, h: half })
        keys.push({ id: 'right', symbol: '▶', arrowPart: true, x: cx + (aw + gap) * 2, y: cy + half + gap, w: aw, h: half })
      } else keys.push({ ...k, x: cx, y: cy, w: kw, h: rh })
      cx += kw + gap
    }
    cy += rh + gap
  }
  return { x, y, w, h: cy - gap + pad - y, unit, gap, keys }
}
