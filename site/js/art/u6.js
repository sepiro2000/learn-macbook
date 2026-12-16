// 유닛 6 전용 그림 — '터미널로 만들고 정리하기' (term2). 모두 kit.js 부품으로 그려요. 안내: docs/ART.md
//
//   u6-mkdir          mkdir 게임 → 나무 그림에 새 폴더가 뿅 + 'mkdir = make directory'
//   u6-space-trap     mkdir 내 게임(폴더 2개!) vs mkdir "내 게임"(폴더 1개)
//   u6-file-tools     touch(빈 파일) · echo > (글 써서 담기) · cat(읽기)
//   u6-redirect       > 덮어쓰기 vs >> 이어 쓰기
//   u6-cp-mv          cp 복사 · mv 옮기기 · mv 이름 바꾸기
//   u6-rm-vs-trash    Finder 휴지통(되돌려 놓기 가능) vs rm(휴지통 없이 바로 사라짐)
//   u6-rm-habit       지우기 전 세 가지 약속: ls로 보기 → 이름과 내용 확인 → 이 사이트에서만 → rm
//   u6-same-world     터미널 ls ↔ Finder 창: 같은 폴더 (open .)
//   u6-drag-path      Finder 파일을 터미널로 끌어 놓으면 경로가 입력돼요
//   u6-hidden         ls vs ls -a (., .., 점으로 시작하는 숨은 파일)
//   u6-star           별표 * 조커: *.txt 에 맞는 파일만 골라요
//   u6-cookie-case    보스: 텅 빈 쿠키 통과 용의자 셋 (나비·콩이·윙윙), 돋보기 든 깜빡이
//   u6-cookie-solved  보스 끝: 사건 해결, 다 함께 쿠키 굽기
//   u6-wizard         유닛 끝: 터미널 마법사 깜빡이와 배운 명령들

import {
  PALETTE as P, MONO, R, shade, mix, alpha, textWidth, text, textLines, svg, pill, arrow, icon,
  folderIcon, fileIcon, appIcon, card, mascot, sparkle, groundShadow, terminalWindow, macWindow, speechBubble, numberBubble,
} from './kit.js'

const ART = {}
const UNIT = '#E8508A' // 유닛 6 색
const UNIT_SOFT = mix(UNIT, '#FFFFFF', 0.88)
const GOOD = P.ok
const BAD = P.bad

// ───────────────────────────── 도우미 ─────────────────────────────

/** 동그라미 안 ✓ 또는 ✕ 표시. x,y = 가운데 */
function mark(ok, x, y, r = 16) {
  const c = ok ? GOOD : BAD
  return `<circle cx="${R(x)}" cy="${R(y)}" r="${r}" fill="${c}" stroke="#fff" stroke-width="3"/>` +
    icon(ok ? 'check' : 'cross', { x, y, size: r * 1.25, color: '#fff', sw: 3.4 })
}

/** 어두운 터미널 조각(명령 한 줄)의 폭과 글자 크기 */
function chipMetrics(t, { size = 17, maxWidth = 600, prompt = true } = {}) {
  const shown = (prompt ? '% ' : '') + t
  let fs = size
  while (fs > 12 && textWidth(shown, fs, { mono: true }) + fs * 1.6 > maxWidth) fs -= 0.5
  return { fs, w: textWidth(shown, fs, { mono: true }) + fs * 1.6, left: fs * 0.8, pw: prompt ? textWidth('% ', fs, { mono: true }) : 0 }
}

/** 어두운 터미널 조각(명령 한 줄). x,y = 가운데. 글자 폭을 어림값에 맞춰 그려서 꺾쇠 표시를 정확히 붙일 수 있어요 */
function codeChip(t, x, y, o = {}) {
  const { prompt = true } = o
  const m = chipMetrics(t, o)
  const hh = m.fs * 2.1
  let s = `<rect x="${R(x - m.w / 2)}" y="${R(y - hh / 2 + 3)}" width="${R(m.w)}" height="${R(hh)}" rx="10" fill="${P.shadow}"/>`
  s += `<rect x="${R(x - m.w / 2)}" y="${R(y - hh / 2)}" width="${R(m.w)}" height="${R(hh)}" rx="10" fill="${P.termBg}"/>`
  const left = x - m.w / 2 + m.left
  if (prompt) s += text('%', { x: left, y, size: m.fs, weight: 700, fill: P.termUser, anchor: 'start', mono: true, valign: 'middle' })
  s += text(t, { x: left + m.pw, y, size: m.fs, weight: 700, fill: '#fff', anchor: 'start', mono: true, valign: 'middle', fit: textWidth(t, m.fs, { mono: true }) })
  return s
}

/** 작은 어두운 화면 (터미널 출력 몇 줄). x,y = 왼쪽 위. lines: [{ t, c? }] */
function miniTerm(x, y, w, h, lines, { size = 16 } = {}) {
  let s = `<rect x="${R(x)}" y="${R(y + 4)}" width="${R(w)}" height="${R(h)}" rx="12" fill="${P.shadow}"/>`
  s += `<rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" rx="12" fill="${P.termBg}"/>`
  s += [P.lightRed, P.lightYellow, P.lightGreen].map((c, i) => `<circle cx="${R(x + 14 + i * 13)}" cy="${R(y + 13)}" r="4.2" fill="${c}"/>`).join('')
  lines.forEach((ln, i) => {
    s += text(ln.t, { x: x + 14, y: y + 44 + i * size * 1.6, size, weight: 700, fill: ln.c ?? P.termInk, anchor: 'start', mono: true, maxWidth: w - 24 })
  })
  return s
}

/** 종이 한 장 (줄 글씨). x,y = 왼쪽 위. lines: [{ t, strike?, new? }] */
function paper(x, y, w, h, lines = [], { title = '', size = 17 } = {}) {
  let s = `<rect x="${R(x)}" y="${R(y + 4)}" width="${R(w)}" height="${R(h)}" rx="10" fill="${P.shadow}"/>`
  s += `<path d="M${R(x + 10)} ${R(y)}H${R(x + w - 22)}L${R(x + w)} ${R(y + 22)}V${R(y + h - 10)}Q${R(x + w)} ${R(y + h)} ${R(x + w - 10)} ${R(y + h)}H${R(x + 10)}Q${R(x)} ${R(y + h)} ${R(x)} ${R(y + h - 10)}V${R(y + 10)}Q${R(x)} ${R(y)} ${R(x + 10)} ${R(y)}Z" fill="#fff" stroke="${P.paperEdge}" stroke-width="2"/>`
  s += `<path d="M${R(x + w - 22)} ${R(y)}V${R(y + 14)}Q${R(x + w - 22)} ${R(y + 22)} ${R(x + w - 14)} ${R(y + 22)}H${R(x + w)}Z" fill="${P.aluLight}" stroke="${P.paperEdge}" stroke-width="2" stroke-linejoin="round"/>`
  if (title) {
    s += text(title, { x: x + 12, y: y + 24, size: 13.5, weight: 800, fill: P.inkSoft, anchor: 'start', maxWidth: w - 40 })
    s += `<path d="M${R(x + 10)} ${R(y + 34)}H${R(x + w - 10)}" stroke="${P.paperLine}" stroke-width="1.5"/>`
  }
  const top = y + (title ? 62 : 36)
  lines.forEach((ln, i) => {
    const yy = top + i * size * 1.75
    if (ln.new) s += `<rect x="${R(x + 7)}" y="${R(yy - size * 1.05)}" width="${R(w - 14)}" height="${R(size * 1.5)}" rx="6" fill="${alpha(GOOD, 0.18)}"/>`
    s += text(ln.t, { x: x + 14, y: yy, size, weight: 700, fill: P.ink, anchor: 'start', opacity: ln.strike ? 0.45 : 1 })
    if (ln.strike) {
      const tw = textWidth(ln.t, size)
      s += `<path d="M${R(x + 10)} ${R(yy - size * 0.32)}H${R(x + 18 + tw)}" stroke="${BAD}" stroke-width="3.2" stroke-linecap="round"/>`
    }
  })
  return s
}

/** 작은 Finder 창 (가운데 제목 + 아이콘들). x,y = 왼쪽 위. items: [{ name, kind?: 'folder', selected? }]
 *  kit finderWindow는 sidebar:false일 때 앞/뒤 단추와 제목이 신호등 단추 위에 겹쳐서, 좁은 창은 이걸로 그려요. */
function miniFinder(x, y, w, h, title, items, { iconSize = 46 } = {}) {
  const cols = Math.min(items.length, Math.max(1, Math.floor((w - 16) / (iconSize * 1.7))))
  const cellW = (w - 16) / cols
  const body = items.map((it, i) => {
    const ix = 8 + cellW * ((i % cols) + 0.5)
    const iy = 22 + iconSize * 0.5 + Math.floor(i / cols) * iconSize * 1.75
    const o = { x: ix, y: iy, size: iconSize, label: it.name, labelSize: 13.5, labelMax: cellW - 6, selected: it.selected }
    return it.kind === 'folder' ? folderIcon(o) : fileIcon({ ...o, ext: it.name })
  }).join('')
  return macWindow({ x, y, w, h, title, body, titleSize: 14.5 })
}

/** '뿅' 반짝이 묶음. x,y = 가운데 */
function poof(x, y, r = 40, color = P.sun) {
  return sparkle({ x: x - r, y: y - r * 0.6, size: 16, color }) + sparkle({ x: x + r, y: y - r * 0.8, size: 13, color }) +
    sparkle({ x: x + r * 0.9, y: y + r * 0.5, size: 11, color }) + sparkle({ x: x - r * 0.85, y: y + r * 0.6, size: 10, color })
}

/** 꺾쇠 밑줄(이 글자들이 한 묶음이에요). x0~x1, y = 위쪽 끝 */
function bracket(x0, x1, y, color) {
  return `<path d="M${R(x0)} ${R(y)}V${R(y + 8)}H${R(x1)}V${R(y)}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`
}

/** 돋보기. x,y = 렌즈 가운데 */
function magnifier(x, y, r = 20) {
  // 손잡이는 렌즈 왼쪽 아래로 (깜빡이 손 쪽)
  const k = Math.SQRT1_2
  const hx0 = x - r * k
  const hy0 = y + r * k
  const hx1 = x - r * 2.1
  const hy1 = y + r * 2.1
  return `<path d="M${R(hx0)} ${R(hy0)}L${R(hx1)} ${R(hy1)}" stroke="#8A5A3A" stroke-width="${R(r * 0.42)}" stroke-linecap="round"/>` +
    `<circle cx="${R(x)}" cy="${R(y)}" r="${R(r)}" fill="${alpha('#CDEBFF', 0.7)}" stroke="${P.ink}" stroke-width="${R(r * 0.22)}"/>` +
    `<path d="M${R(x - r * 0.45)} ${R(y - r * 0.2)}Q${R(x - r * 0.4)} ${R(y - r * 0.5)} ${R(x - r * 0.1)} ${R(y - r * 0.55)}" fill="none" stroke="#fff" stroke-width="${R(r * 0.16)}" stroke-linecap="round"/>`
}

/** 초코칩 쿠키. x,y = 가운데 */
function cookie(x, y, r = 16) {
  let c = `<circle cx="${R(x)}" cy="${R(y)}" r="${R(r)}" fill="#D9A066"/><circle cx="${R(x)}" cy="${R(y)}" r="${R(r * 0.84)}" fill="#E5B47A"/>`
  c += [[-0.4, -0.3], [0.3, -0.45], [0.1, 0.15], [-0.35, 0.38], [0.45, 0.28]].map(([a, b]) => `<ellipse cx="${R(x + a * r)}" cy="${R(y + b * r)}" rx="${R(r * 0.13)}" ry="${R(r * 0.11)}" fill="#6B4226"/>`).join('')
  return c
}

/** 유리 쿠키 통. x = 가운데, y = 바닥. full=false면 부스러기만 */
function cookieJar(x, y, { w = 120, h = 140, full = false } = {}) {
  const top = y - h
  let s = groundShadow({ x, y: y + 2, w: w * 1.05, h: 8 })
  s += `<rect x="${R(x - w / 2)}" y="${R(top + 22)}" width="${R(w)}" height="${R(h - 22)}" rx="${R(w * 0.2)}" fill="${alpha('#DFF1FF', 0.85)}" stroke="#A9C6DE" stroke-width="3"/>`
  if (full) {
    const r = w * 0.12
    for (let row = 0; row < 3; row++) for (let i = 0; i < 3; i++) s += cookie(x + (i - 1) * r * 2.3 + (row % 2 ? r * 0.35 : -r * 0.15), y - r * 1.5 - row * r * 1.9, r)
  } else {
    s += [[-0.25, 0.86, 4], [0.05, 0.9, 3], [0.2, 0.84, 3.5], [-0.05, 0.8, 2.5], [0.3, 0.9, 2.5]].map(([a, b, rr]) => `<circle cx="${R(x + a * w)}" cy="${R(top + b * h)}" r="${rr}" fill="#C98B5A"/>`).join('')
  }
  s += `<path d="M${R(x - w * 0.36)} ${R(top + 40)}Q${R(x - w * 0.4)} ${R(top + h * 0.55)} ${R(x - w * 0.34)} ${R(top + h * 0.75)}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".8"/>`
  s += `<rect x="${R(x - w * 0.42)}" y="${R(top + 8)}" width="${R(w * 0.84)}" height="20" rx="8" fill="${UNIT}" stroke="${shade(UNIT, -0.25)}" stroke-width="2.5"/>`
  s += `<rect x="${R(x - 14)}" y="${R(top - 4)}" width="28" height="16" rx="7" fill="${shade(UNIT, -0.1)}" stroke="${shade(UNIT, -0.3)}" stroke-width="2.5"/>`
  return s
}

const scaleG = (x, y, s, g) => `<g transform="translate(${R(x)} ${R(y)}) scale(${R((s / 100) * 1000) / 1000})">${g}</g>`

/** 고양이 얼굴(나비). x,y = 가운데, s = 크기 */
function catFace(x, y, s = 60, { happy = false } = {}) {
  let g = `<path d="M-38 -18L-44 -58L-12 -36Z M38 -18L44 -58L12 -36Z" fill="#F5A04A" stroke="#E07F2C" stroke-width="4" stroke-linejoin="round"/><path d="M-36 -26L-39 -48L-20 -36Z M36 -26L39 -48L20 -36Z" fill="#FFB3C1"/>`
  g += `<ellipse cx="0" cy="0" rx="48" ry="42" fill="#F5A04A" stroke="#E07F2C" stroke-width="3"/>`
  g += `<path d="M-10 -36Q0 -30 10 -36 M-14 -27Q0 -20 14 -27" fill="none" stroke="#E07F2C" stroke-width="4" stroke-linecap="round"/>`
  g += happy
    ? `<path d="M-24 -2Q-17 -10 -10 -2 M10 -2Q17 -10 24 -2" fill="none" stroke="#2B2B36" stroke-width="4.5" stroke-linecap="round"/>`
    : `<ellipse cx="-17" cy="-2" rx="6.5" ry="8.5" fill="#2B2B36"/><ellipse cx="17" cy="-2" rx="6.5" ry="8.5" fill="#2B2B36"/><circle cx="-15" cy="-5" r="2.4" fill="#fff"/><circle cx="19" cy="-5" r="2.4" fill="#fff"/>`
  g += `<path d="M-5 10H5L0 15Z" fill="#FF7A95"/><path d="M0 15Q-4 22 -10 19 M0 15Q4 22 10 19" fill="none" stroke="#2B2B36" stroke-width="2.6" stroke-linecap="round"/>`
  g += `<path d="M-30 12H-52 M-30 18L-50 24 M30 12H52 M30 18L50 24" stroke="#fff" stroke-width="2.6" stroke-linecap="round"/>`
  return scaleG(x, y, s, g)
}

/** 강아지 얼굴(콩이). x,y = 가운데 */
function dogFace(x, y, s = 60, { happy = false } = {}) {
  let g = `<path d="M-40 -30Q-62 -30 -58 4Q-54 26 -40 18Z M40 -30Q62 -30 58 4Q54 26 40 18Z" fill="#B97A45" stroke="#94602F" stroke-width="3" stroke-linejoin="round"/>`
  g += `<ellipse cx="0" cy="0" rx="44" ry="42" fill="#E9A25F" stroke="#C98142" stroke-width="3"/>`
  g += `<path d="M0 -6Q-26 6 -26 22Q-14 38 0 38Q14 38 26 22Q26 6 0 -6Z" fill="#FFF4E8"/>`
  g += happy
    ? `<path d="M-24 -10Q-17 -18 -10 -10 M10 -10Q17 -18 24 -10" fill="none" stroke="#2B2B36" stroke-width="4.5" stroke-linecap="round"/>`
    : `<ellipse cx="-17" cy="-10" rx="6" ry="7.5" fill="#2B2B36"/><ellipse cx="17" cy="-10" rx="6" ry="7.5" fill="#2B2B36"/><circle cx="-15" cy="-13" r="2.2" fill="#fff"/><circle cx="19" cy="-13" r="2.2" fill="#fff"/>`
  g += `<ellipse cx="0" cy="8" rx="10" ry="7" fill="#2B2B36"/><path d="M0 15V21 M0 21Q-6 27 -12 23 M0 21Q6 27 12 23" fill="none" stroke="#2B2B36" stroke-width="2.6" stroke-linecap="round"/>`
  if (happy) g += `<path d="M-5 25Q0 38 5 25Z" fill="#FF7A95"/>`
  return scaleG(x, y, s, g)
}

/** 로봇청소기(윙윙). x,y = 가운데 */
function robotVac(x, y, s = 60, { happy = false } = {}) {
  let g = `<ellipse cx="0" cy="10" rx="50" ry="22" fill="#5B6170"/>`
  g += `<ellipse cx="0" cy="0" rx="50" ry="22" fill="#B9C3D9" stroke="#8C96AE" stroke-width="3"/>`
  g += `<ellipse cx="0" cy="-4" rx="30" ry="12" fill="#2B2F45"/>`
  g += happy
    ? `<path d="M-14 -3Q-10 -9 -6 -3 M6 -3Q10 -9 14 -3" fill="none" stroke="#5BE3FF" stroke-width="3" stroke-linecap="round"/>`
    : `<circle cx="-10" cy="-4" r="4" fill="#5BE3FF"/><circle cx="10" cy="-4" r="4" fill="#5BE3FF"/>`
  g += `<path d="M-48 14L-60 22 M48 14L60 22" stroke="#9AA3BB" stroke-width="4" stroke-linecap="round"/><path d="M0 -21V-15" stroke="#8C96AE" stroke-width="3"/><circle cx="0" cy="-26" r="5" fill="${P.ok}"/>`
  return scaleG(x, y, s, g)
}

/** 마법사 모자. x = 가운데, y = 모자 아래쪽 */
function wizardHat(x, y, w = 90) {
  const h = w * 1.05
  let s = `<path d="M${R(x - w * 0.36)} ${R(y)}Q${R(x - w * 0.1)} ${R(y - h * 0.5)} ${R(x + w * 0.12)} ${R(y - h)}Q${R(x + w * 0.2)} ${R(y - h * 0.5)} ${R(x + w * 0.36)} ${R(y)}Z" fill="${P.brand}" stroke="${P.brandDark}" stroke-width="3" stroke-linejoin="round"/>`
  s += `<ellipse cx="${R(x)}" cy="${R(y)}" rx="${R(w * 0.55)}" ry="${R(w * 0.12)}" fill="${P.brandDark}"/>`
  s += `<path d="M${R(x - w * 0.33)} ${R(y - w * 0.12)}Q${R(x)} ${R(y - w * 0.2)} ${R(x + w * 0.34)} ${R(y - w * 0.12)}" fill="none" stroke="${P.sun}" stroke-width="${R(w * 0.08)}"/>`
  s += sparkle({ x: x + w * 0.02, y: y - h * 0.45, size: w * 0.16, color: P.sun }) + sparkle({ x: x - w * 0.14, y: y - h * 0.22, size: w * 0.1, color: '#fff' })
  return s
}

/** 단원 색 알약 제목. x,y = 가운데 */
function headPill(t, x, y, { color = UNIT, size = 16, mono = false } = {}) {
  return pill({ x, y, text: t, size, fill: color, color: '#fff', weight: 800, mono })
}

// ───────────────────────────── u6-mkdir ─────────────────────────────

ART['u6-mkdir'] = () => {
  let s = ''
  // 왼쪽: 터미널
  s += terminalWindow({ x: 16, y: 18, w: 360, h: 150, fontSize: 14, lines: [{ prompt: 'practice', text: 'mkdir 게임' }, { prompt: 'practice', text: '' }] })
  s += text('성공하면 조용해요', { x: 196, y: 196, size: 14, weight: 800, fill: P.inkSoft })
  // 오른쪽: 나무 그림 practice → 게임 (새로 생김)
  const px = 516
  s += card({ x: 404, y: 14, w: 222, h: 236, r: 22, fill: '#fff', stroke: P.line, lip: 5 })
  s += text('나무 그림', { x: px, y: 38, size: 14, weight: 800, fill: P.inkSoft })
  s += folderIcon({ x: px, y: 80, size: 58, label: 'practice', labelSize: 15 })
  s += `<path d="M${px} 128V150" stroke="${UNIT}" stroke-width="3.5" stroke-linecap="round" stroke-dasharray="2 6"/>`
  s += folderIcon({ x: px, y: 184, size: 60, label: '게임', labelSize: 16, highlight: UNIT })
  s += poof(px, 184, 46, P.sun)
  s += pill({ x: px + 66, y: 140, text: '뿅!', size: 14, fill: P.sun, color: P.ink, weight: 800 })
  s += arrow({ from: [300, 96], to: [468, 178], curve: -30, color: UNIT, width: 3.5 })
  // 아래: 이름 풀이
  s += card({ x: 16, y: 270, w: 610, h: 84, r: 20, fill: UNIT_SOFT, stroke: mix(UNIT, '#fff', 0.6), lip: 5 })
  // 한 <text> 안의 두 조각이라 어떤 글꼴에서도 붙어 보여요
  s += `<text x="92" y="323" font-size="32" font-weight="800" text-anchor="middle" font-family="${MONO}"><tspan fill="${shade(UNIT, -0.15)}">mk</tspan><tspan fill="${shade(P.brand, -0.1)}">dir</tspan></text>`
  s += text('=', { x: 160, y: 322, size: 26, weight: 800, fill: P.inkSoft })
  s += text('make', { x: 222, y: 304, size: 20, weight: 800, fill: shade(UNIT, -0.2), mono: true })
  s += text('만들기', { x: 222, y: 336, size: 15, weight: 700, fill: P.inkSoft })
  s += text('+', { x: 276, y: 314, size: 22, weight: 800, fill: P.inkFaint })
  s += text('directory', { x: 360, y: 304, size: 20, weight: 800, fill: shade(P.brand, -0.1), mono: true })
  s += text('디렉터리 = 폴더', { x: 360, y: 336, size: 15, weight: 700, fill: P.inkSoft })
  s += mascot({ x: 560, y: 350, size: 60, mood: 'cheer' })
  return svg({ w: 640, h: 362, title: '터미널에 mkdir 게임을 치면 나무 그림의 practice 폴더 아래에 게임 폴더가 새로 생겨요. mkdir은 make directory, 폴더 만들기예요', body: s })
}

// ───────────────────────────── u6-space-trap ─────────────────────────────

ART['u6-space-trap'] = () => {
  let s = ''
  const FS = 20
  const cmdX = 186
  /** 명령 조각 안에서 낱말 위치 찾기 (어림 폭으로 그렸으니 어림 폭으로 재요) */
  const spanOf = (cmd, word) => {
    const m = chipMetrics(cmd, { size: FS })
    const start = cmdX - m.w / 2 + m.left + m.pw
    const before = cmd.slice(0, cmd.indexOf(word))
    const x0 = start + textWidth(before, m.fs, { mono: true })
    return [x0, x0 + textWidth(word, m.fs, { mono: true })]
  }
  // 위: 따옴표 없음 → 폴더 2개
  s += card({ x: 16, y: 14, w: 608, h: 150, r: 22, fill: '#fff', stroke: mix(BAD, '#fff', 0.5), sw: 2.5, lip: 5 })
  s += mark(false, 44, 44, 16)
  const c1 = 'mkdir 내 게임'
  s += codeChip(c1, cmdX, 62, { size: FS })
  const [a0, a1] = spanOf(c1, '내')
  const [b0, b1] = spanOf(c1, '게임')
  s += bracket(a0, a1, 86, BAD) + bracket(b0, b1, 86, BAD)
  s += text('이름 1', { x: (a0 + a1) / 2 - 6, y: 114, size: 14, weight: 800, fill: BAD })
  s += text('이름 2', { x: (b0 + b1) / 2 + 8, y: 114, size: 14, weight: 800, fill: BAD })
  s += text('띄어쓰기 = 이름 나누기', { x: cmdX, y: 146, size: 15, weight: 700, fill: P.inkSoft })
  s += arrow({ from: [340, 72], to: [396, 72], color: BAD, width: 3.2 })
  s += folderIcon({ x: 452, y: 66, size: 56, label: '내', labelSize: 16 })
  s += folderIcon({ x: 552, y: 66, size: 56, label: '게임', labelSize: 16 })
  s += pill({ x: 502, y: 140, text: '폴더 2개!', size: 15, fill: BAD, color: '#fff', weight: 800 })
  // 아래: 따옴표 → 폴더 1개
  s += card({ x: 16, y: 184, w: 608, h: 150, r: 22, fill: '#fff', stroke: mix(GOOD, '#fff', 0.5), sw: 2.5, lip: 5 })
  s += mark(true, 44, 214, 16)
  const c2 = 'mkdir "내 게임"'
  s += codeChip(c2, cmdX, 232, { size: FS })
  const [q0, q1] = spanOf(c2, '"내 게임"')
  s += bracket(q0, q1, 256, GOOD)
  s += text('따옴표로 묶어서 이름 하나', { x: (q0 + q1) / 2, y: 286, size: 14, weight: 800, fill: shade(GOOD, -0.25) })
  s += arrow({ from: [340, 242], to: [396, 242], color: GOOD, width: 3.2 })
  s += folderIcon({ x: 502, y: 236, size: 60, label: '내 게임', labelSize: 16, highlight: GOOD })
  s += pill({ x: 502, y: 312, text: '폴더 1개', size: 15, fill: GOOD, color: '#fff', weight: 800 })
  return svg({ w: 640, h: 344, title: 'mkdir 내 게임은 띄어쓰기 때문에 내, 게임 폴더 2개를 만들고, mkdir "내 게임"은 따옴표로 묶어서 내 게임 폴더 1개를 만들어요', body: s })
}

// ───────────────────────────── u6-file-tools ─────────────────────────────

ART['u6-file-tools'] = () => {
  let s = ''
  const cw = 196
  const pencil = (x) => `<g transform="rotate(35 ${x + 46} 116)"><rect x="${x + 40}" y="80" width="12" height="58" rx="3" fill="${P.sun}" stroke="#C98A00" stroke-width="2"/><path d="M${x + 40} 138L${x + 46} 152L${x + 52} 138Z" fill="${P.skin}" stroke="#C98A00" stroke-width="2" stroke-linejoin="round"/></g>`
  const cards = [
    {
      cmd: 'touch', code: 'touch 메모.txt', what: '빈 파일 만들기',
      draw: (x) => fileIcon({ x, y: 132, size: 84, ext: 'txt', label: '메모.txt', labelSize: 15 }) + poof(x, 132, 50, P.sun),
    },
    {
      cmd: 'echo >', code: 'echo 안녕 > 인사.txt', what: '글을 써서 파일에 담기',
      draw: (x) => paper(x - 52, 82, 104, 110, [{ t: '안녕' }], { title: '인사.txt', size: 20 }) + pencil(x),
    },
    {
      cmd: 'cat', code: 'cat 인사.txt', what: '파일 읽어서 보여 주기',
      draw: (x) => miniTerm(x - 80, 84, 160, 108, [{ t: '% cat 인사.txt', c: '#fff' }, { t: '안녕', c: P.termUser }], { size: 15 }) +
        icon('eye', { x: x + 62, y: 74, size: 30, color: UNIT, sw: 2.6 }),
    },
  ]
  cards.forEach((c, i) => {
    const x0 = 16 + i * (cw + 10)
    const cx = x0 + cw / 2
    s += card({ x: x0, y: 14, w: cw, h: 300, r: 22, fill: '#fff', stroke: P.line, lip: 5 })
    s += headPill(c.cmd, cx, 46, { mono: true, size: 18 })
    s += c.draw(cx)
    s += codeChip(c.code, cx, 246, { size: 14.5, maxWidth: cw - 14, prompt: false })
    s += text(c.what, { x: cx, y: 290, size: 15, weight: 800, fill: P.ink, maxWidth: cw - 16 })
  })
  return svg({ w: 640, h: 322, title: '파일 도구 세 가지: touch는 빈 파일을 만들고, echo와 꺾쇠(>)는 글을 써서 파일에 담고, cat은 파일 내용을 화면에 읽어 줘요', body: s })
}

// ───────────────────────────── u6-redirect ─────────────────────────────

ART['u6-redirect'] = () => {
  let s = ''
  const half = (x0, sym, title, cmd, after, good, note) => {
    const color = good ? GOOD : UNIT
    let r = card({ x: x0, y: 14, w: 300, h: 318, r: 22, fill: '#fff', stroke: mix(color, '#fff', 0.55), sw: 2.5, lip: 5 })
    r += headPill(sym, x0 + 46, 46, { mono: true, size: 22, color })
    r += text(title, { x: x0 + 84, y: 46, size: 19, weight: 800, anchor: 'start', valign: 'middle' })
    r += codeChip(cmd, x0 + 150, 92, { size: 14.5, maxWidth: 280 })
    r += paper(x0 + 18, 124, 116, 140, [{ t: '사과' }], { title: '과일.txt', size: 18 })
    r += arrow({ from: [x0 + 138, 194], to: [x0 + 164, 194], color: P.inkSoft, width: 3 })
    r += paper(x0 + 168, 124, 116, 140, after, { title: '과일.txt', size: 18 })
    r += text(note, { x: x0 + 150, y: 304, size: 16, weight: 800, fill: shade(color, -0.25) })
    return r
  }
  s += half(16, '>', '덮어쓰기', 'echo 바나나 > 과일.txt', [{ t: '사과', strike: true }, { t: '바나나', new: true }], false, '원래 글이 지워져요')
  s += half(324, '>>', '이어 쓰기', 'echo 바나나 >> 과일.txt', [{ t: '사과' }, { t: '바나나', new: true }], true, '끝에 한 줄 덧붙여요')
  return svg({ w: 640, h: 340, title: '꺾쇠 하나(>)는 파일을 지우고 새로 써서 사과가 사라지고 바나나만 남아요. 꺾쇠 두 개(>>)는 사과 아래에 바나나를 덧붙여요', body: s })
}

// ───────────────────────────── u6-cp-mv ─────────────────────────────

ART['u6-cp-mv'] = () => {
  let s = ''
  const rows = [
    { cmd: 'cp', label: '복사', code: 'cp 일기.txt 일기-복사.txt', color: P.info },
    { cmd: 'mv', label: '옮기기', code: 'mv 고양이.jpg 사진', color: UNIT },
    { cmd: 'mv', label: '이름 바꾸기', code: 'mv 낙서.txt 낙서장.txt', color: P.brand },
  ]
  // 좁은 화면(그림 높이 260px)에서도 글자가 작아지지 않게 줄 높이를 줄이고 글자는 키웠어요
  rows.forEach((rw, i) => {
    const y = 10 + i * 106
    s += card({ x: 16, y, w: 608, h: 96, r: 20, fill: '#fff', stroke: P.line, lip: 5 })
    s += headPill(rw.cmd, 50, y + 26, { mono: true, size: 19, color: rw.color })
    s += text(rw.label, { x: 82, y: y + 26, size: 19, weight: 800, anchor: 'start', valign: 'middle' })
    s += codeChip(rw.code, 170, y + 66, { size: 16, maxWidth: 304 })
    const vx = 330
    if (i === 0) {
      s += fileIcon({ x: vx + 30, y: y + 36, size: 46, ext: 'txt', label: '일기.txt', labelSize: 14.5 })
      s += arrow({ from: [vx + 62, y + 36], to: [vx + 104, y + 36], color: rw.color, width: 3.2 })
      s += fileIcon({ x: vx + 140, y: y + 36, size: 46, ext: 'txt', label: '일기.txt', labelSize: 14.5 })
      s += fileIcon({ x: vx + 238, y: y + 36, size: 46, ext: 'txt', label: '일기-복사.txt', labelSize: 14.5, labelMax: 104, highlight: rw.color })
    } else if (i === 1) {
      s += `<rect x="${vx + 16}" y="${y + 12}" width="40" height="48" rx="8" fill="none" stroke="${P.aluEdge}" stroke-width="2.5" stroke-dasharray="6 5"/>`
      s += text('빈자리', { x: vx + 36, y: y + 80, size: 14.5, weight: 700, fill: P.inkFaint })
      s += arrow({ from: [vx + 66, y + 46], to: [vx + 190, y + 46], curve: 14, color: rw.color, width: 3.2 })
      s += fileIcon({ x: vx + 128, y: y + 30, size: 36, ext: 'jpg', showExt: true })
      s += text('고양이.jpg', { x: vx + 128, y: y + 80, size: 14.5, weight: 700, fill: P.inkSoft })
      s += folderIcon({ x: vx + 238, y: y + 38, size: 58, label: '사진', labelSize: 15, open: true, highlight: rw.color })
    } else {
      s += fileIcon({ x: vx + 36, y: y + 32, size: 42, ext: 'txt' })
      s += pill({ x: vx + 36, y: y + 76, text: '낙서.txt', size: 14.5, fill: P.bg, color: P.inkSoft, stroke: P.lineStrong, sw: 1.5 })
      s += arrow({ from: [vx + 88, y + 76], to: [vx + 166, y + 76], color: rw.color, width: 3.2 })
      s += fileIcon({ x: vx + 238, y: y + 32, size: 42, ext: 'txt' })
      s += pill({ x: vx + 238, y: y + 76, text: '낙서장.txt', size: 14.5, fill: rw.color, color: '#fff' })
      s += text('이름표만 바뀌어요', { x: vx + 136, y: y + 38, size: 14.5, weight: 700, fill: P.inkSoft })
    }
  })
  return svg({ w: 640, h: 330, title: 'cp는 복사해서 일기.txt와 일기-복사.txt 두 개가 되고, mv는 고양이.jpg를 사진 폴더로 옮기거나, 같은 자리에서 낙서.txt의 이름을 낙서장.txt로 바꿔요', body: s })
}

// ───────────────────────────── u6-rm-vs-trash ─────────────────────────────

ART['u6-rm-vs-trash'] = () => {
  let s = ''
  // 왼쪽: Finder
  s += card({ x: 16, y: 14, w: 296, h: 318, r: 22, fill: '#fff', stroke: mix(GOOD, '#fff', 0.5), sw: 2.5, lip: 5 })
  s += appIcon({ x: 46, y: 46, size: 34, kind: 'finder' })
  s += text('Finder에서 지우기', { x: 72, y: 46, size: 17, weight: 800, anchor: 'start', valign: 'middle' })
  s += fileIcon({ x: 80, y: 150, size: 66, ext: 'txt', label: '낙서.txt', labelSize: 14 })
  s += appIcon({ x: 240, y: 150, size: 80, kind: 'trash', full: true })
  s += text('휴지통', { x: 240, y: 206, size: 14, weight: 800 })
  s += arrow({ from: [116, 118], to: [204, 116], curve: 22, color: P.inkSoft, width: 3 })
  s += arrow({ from: [204, 192], to: [118, 200], curve: 22, color: GOOD, width: 3.2 })
  s += pill({ x: 162, y: 90, text: '버리기', size: 13, fill: '#fff', color: P.inkSoft, stroke: P.inkSoft, sw: 2 })
  s += pill({ x: 162, y: 226, text: '되돌려 놓기', size: 13, fill: '#fff', color: shade(GOOD, -0.2), stroke: GOOD, sw: 2 })
  s += mark(true, 50, 290, 17)
  s += textLines(['휴지통에서', '되돌릴 수 있어요'], { x: 76, y: 284, size: 16, weight: 800, fill: shade(GOOD, -0.25), anchor: 'start', lineHeight: 1.3 })
  // 오른쪽: rm
  s += card({ x: 328, y: 14, w: 296, h: 318, r: 22, fill: '#fff', stroke: mix(BAD, '#fff', 0.45), sw: 2.5, lip: 5 })
  s += appIcon({ x: 358, y: 46, size: 34, kind: 'terminal' })
  s += text('터미널에서 rm', { x: 384, y: 46, size: 17, weight: 800, anchor: 'start', valign: 'middle' })
  s += codeChip('rm 낙서.txt', 476, 94, { size: 17 })
  s += `<g opacity=".3">${fileIcon({ x: 410, y: 170, size: 62, ext: 'txt' })}</g>`
  s += `<rect x="378" y="134" width="64" height="74" rx="10" fill="none" stroke="${BAD}" stroke-width="2.5" stroke-dasharray="7 6"/>`
  s += poof(410, 170, 44, P.inkFaint)
  s += arrow({ from: [456, 170], to: [508, 170], color: BAD, width: 3, dashed: true })
  s += `<g opacity=".4">${appIcon({ x: 566, y: 166, size: 60, kind: 'trash' })}</g>`
  s += `<path d="M538 138L594 194M594 138L538 194" stroke="${BAD}" stroke-width="5" stroke-linecap="round"/>`
  s += text('휴지통도 안 거쳐요', { x: 566, y: 222, size: 13, weight: 800, fill: BAD })
  s += mark(false, 362, 290, 17)
  s += textLines(['바로 사라져요', '되돌리기가 없어요'], { x: 388, y: 284, size: 16, weight: 800, fill: shade(BAD, -0.2), anchor: 'start', lineHeight: 1.3 })
  return svg({ w: 640, h: 340, title: 'Finder에서 지운 파일은 휴지통으로 가서 되돌려 놓을 수 있지만, 터미널의 rm으로 지운 파일은 휴지통을 거치지 않고 바로 사라져서 되돌릴 수 없어요', body: s })
}

// ───────────────────────────── u6-rm-habit ─────────────────────────────

ART['u6-rm-habit'] = () => {
  let s = ''
  const steps = [
    { n: 1, title: 'ls로 보기', draw: (x, y) => codeChip('ls', x - 8, y, { size: 20 }) + icon('eye', { x: x + 40, y: y - 26, size: 26, color: P.info, sw: 2.6 }) },
    { n: 2, title: '이름과 내용 확인', draw: (x, y) => pill({ x, y: y - 14, text: '낙서.txt', size: 16, fill: P.bg, color: P.ink, stroke: P.lineStrong, sw: 1.5 }) + mark(true, x - 20, y + 24, 12) + mark(true, x + 20, y + 24, 12) },
    { n: 3, title: '이 사이트에서만', draw: (x, y) => folderIcon({ x, y: y - 10, size: 58, label: 'practice', labelSize: 14 }) },
  ]
  const cw = 136
  const gap = 22
  steps.forEach((st, i) => {
    const x0 = 16 + i * (cw + gap)
    const cx = x0 + cw / 2
    s += card({ x: x0, y: 18, w: cw, h: 196, r: 20, fill: '#fff', stroke: P.line, lip: 5 })
    s += numberBubble({ x: x0 + 24, y: 42, n: st.n, r: 14, color: P.info })
    s += st.draw(cx, 108)
    s += text(st.title, { x: cx, y: 192, size: 15, weight: 800, maxWidth: cw - 12 })
    s += icon('chevron-right', { x: x0 + cw + gap / 2, y: 116, size: 20, color: P.inkFaint, sw: 3 })
  })
  // 마지막: rm
  const rx = 16 + 3 * (cw + gap)
  const rw = 624 - rx
  s += card({ x: rx, y: 18, w: rw, h: 196, r: 20, fill: UNIT_SOFT, stroke: mix(UNIT, '#fff', 0.5), lip: 5 })
  s += text('그다음에', { x: rx + rw / 2, y: 52, size: 15, weight: 800, fill: shade(UNIT, -0.25) })
  s += codeChip('rm', rx + rw / 2, 108, { size: 20 })
  s += text('지우기', { x: rx + rw / 2, y: 192, size: 15, weight: 800 })
  // 아래 한마디
  s += mascot({ x: 60, y: 318, size: 62, mood: 'think' })
  s += speechBubble({ x: 108, y: 244, w: 516, text: '확신할 수 없으면 그대로 남겨 두세요.', tail: 'left', tailAt: 0.55, size: 18 })
  return svg({ w: 640, h: 324, title: '지우기 전 세 가지 약속: 1 ls로 보기, 2 이름과 내용 확인, 3 이 사이트에서만. 그다음에 rm으로 지워요', body: s })
}

// ───────────────────────────── u6-same-world ─────────────────────────────

ART['u6-same-world'] = () => {
  let s = ''
  s += terminalWindow({ x: 14, y: 20, w: 300, h: 176, fontSize: 13.5, title: '터미널', cursor: false, lines: [{ prompt: 'practice', text: 'ls' }, '보물      사진      일기.txt', { prompt: 'practice', text: 'open .' }] })
  s += miniFinder(350, 20, 276, 176, 'practice', [{ name: '보물', kind: 'folder' }, { name: '사진', kind: 'folder' }, { name: '일기.txt' }], { iconSize: 48 })
  s += arrow({ from: [150, 156], to: [362, 176], curve: -24, color: UNIT, width: 3.5 })
  s += pill({ x: 268, y: 214, text: 'open .', size: 15, fill: '#fff', color: UNIT, stroke: UNIT, sw: 2, mono: true })
  // 같은 폴더 표시
  s += card({ x: 110, y: 240, w: 420, h: 74, r: 20, fill: '#fff', stroke: P.line, lip: 5 })
  s += folderIcon({ x: 160, y: 276, size: 46 })
  s += textLines(['같은 폴더를', '다른 창문으로 봐요'], { x: 196, y: 270, size: 17, weight: 800, anchor: 'start', lineHeight: 1.3 })
  s += mascot({ x: 476, y: 310, size: 52, mood: 'happy' })
  return svg({ w: 640, h: 326, title: '터미널의 ls와 Finder 창이 같은 practice 폴더(보물, 사진, 일기.txt)를 보여 줘요. open .을 치면 지금 폴더가 Finder로 열려요', body: s })
}

// ───────────────────────────── u6-drag-path ─────────────────────────────

ART['u6-drag-path'] = () => {
  let s = ''
  s += miniFinder(14, 20, 250, 196, 'practice', [{ name: '일기.txt', selected: true }, { name: '사진', kind: 'folder' }], { iconSize: 50 })
  // 터미널이 창 폭에서 줄을 넘기는 자리(/ 뒤)를 미리 나눠 둬요
  s += terminalWindow({ x: 330, y: 20, w: 296, h: 196, fontSize: 13.5, title: '터미널', lines: [{ prompt: true, text: 'open /Users/' }, { text: 'me/practice/일기.txt ', cls: 'cmd' }] })
  // 끌고 가는 파일 + 포인터
  s += arrow({ from: [86, 150], to: [300, 158], curve: -34, color: UNIT, width: 3.2, dashed: true })
  s += `<g opacity=".9">${fileIcon({ x: 318, y: 150, size: 44, ext: 'txt' })}</g>`
  s += icon('pointer', { x: 336, y: 172, size: 30, color: P.ink, sw: 2.2 })
  s += pill({ x: 190, y: 206, text: '끌어다 놓기', size: 14, fill: '#fff', color: UNIT, stroke: UNIT, sw: 2 })
  // 아래 한 줄
  s += card({ x: 30, y: 246, w: 580, h: 64, r: 20, fill: UNIT_SOFT, stroke: mix(UNIT, '#fff', 0.55), lip: 5 })
  s += icon('bulb', { x: 64, y: 278, size: 30, color: shade(UNIT, -0.1), sw: 2.4 })
  s += text('파일의 전체 경로가 글자로 쏙 들어가요', { x: 90, y: 278, size: 18, weight: 800, anchor: 'start', valign: 'middle', maxWidth: 500 })
  return svg({ w: 640, h: 318, title: 'Finder의 일기.txt를 터미널 창으로 끌어다 놓으면 /Users/me/practice/일기.txt 같은 전체 경로가 입력돼요', body: s })
}

// ───────────────────────────── u6-hidden ─────────────────────────────

ART['u6-hidden'] = () => {
  let s = ''
  const base = (x0, step, y) =>
    fileIcon({ x: x0, y, size: 44, ext: 'txt', label: '메모.txt', labelSize: 13 }) +
    folderIcon({ x: x0 + step, y, size: 44, label: '사진', labelSize: 13 }) +
    fileIcon({ x: x0 + step * 2, y, size: 44, ext: 'txt', label: '일기.txt', labelSize: 13 })
  // ls
  s += card({ x: 16, y: 14, w: 608, h: 112, r: 20, fill: '#fff', stroke: P.line, lip: 5 })
  s += codeChip('ls', 70, 58, { size: 18 })
  s += base(196, 86, 58)
  s += text('숨김 파일은', { x: 534, y: 54, size: 14, weight: 800, fill: P.inkFaint })
  s += text('안 보여요', { x: 534, y: 74, size: 14, weight: 800, fill: P.inkFaint })
  // ls -a
  s += card({ x: 16, y: 142, w: 608, h: 170, r: 20, fill: '#fff', stroke: mix(UNIT, '#fff', 0.5), sw: 2.5, lip: 5 })
  s += codeChip('ls -a', 78, 180, { size: 18 })
  s += text('a = all (모두)', { x: 78, y: 222, size: 14, weight: 800, fill: shade(UNIT, -0.2) })
  const dot = (x, name, sub) => pill({ x, y: 184, text: name, size: 22, fill: P.bg, color: P.inkSoft, stroke: P.lineStrong, sw: 2, mono: true }) +
    text(sub, { x, y: 226, size: 13, weight: 800, fill: P.inkSoft })
  s += dot(184, '.', '지금 폴더')
  s += dot(258, '..', '부모 폴더')
  s += fileIcon({ x: 346, y: 186, size: 44, ext: 'txt', label: '.숨은쪽지', labelSize: 13, highlight: UNIT })
  s += base(432, 64, 186)
  s += pill({ x: 346, y: 284, text: '점(.)으로 시작 = 숨김 파일', size: 14, fill: UNIT, color: '#fff', weight: 800 })
  return svg({ w: 640, h: 320, title: 'ls는 메모.txt, 사진, 일기.txt만 보여 주고, ls -a는 지금 폴더(.), 부모 폴더(..), 점으로 시작하는 숨김 파일 .숨은쪽지까지 모두 보여 줘요', body: s })
}

// ───────────────────────────── u6-star ─────────────────────────────

ART['u6-star'] = () => {
  let s = ''
  // 조커 카드
  s += `<g transform="rotate(-8 82 108)">${card({ x: 30, y: 30, w: 104, h: 150, r: 16, fill: '#fff', stroke: UNIT, sw: 3, lip: 5 })}` +
    text('JOKER', { x: 82, y: 58, size: 14, weight: 800, fill: shade(UNIT, -0.2) }) +
    text('*', { x: 82, y: 150, size: 92, weight: 800, fill: UNIT, mono: true }) + '</g>'
  s += textLines(['아무 글자나,', '몇 글자든!'], { x: 82, y: 222, size: 16, weight: 800, fill: P.ink, lineHeight: 1.3 })
  s += codeChip('ls *.txt', 396, 36, { size: 20 })
  const files = ['고양이.jpg', '메모.txt', '바다.jpg', '일기.txt', '강아지.png', '숙제.txt']
  files.forEach((f, i) => {
    const x = 192 + i * 80
    const hit = f.endsWith('.txt')
    s += fileIcon({ x, y: 118, size: 50, ext: f, label: f, labelSize: 13, dim: !hit, highlight: hit ? UNIT : false })
    if (hit) s += mark(true, x + 24, 88, 11)
  })
  // 맞추기 풀이
  s += card({ x: 172, y: 196, w: 452, h: 96, r: 20, fill: UNIT_SOFT, stroke: mix(UNIT, '#fff', 0.55), lip: 5 })
  const fs = 26
  const wStar = textWidth('*', fs, { mono: true })
  const wExt = textWidth('.txt', fs, { mono: true })
  const x0 = 236
  s += text('*', { x: x0, y: 240, size: fs, weight: 800, fill: shade(UNIT, -0.1), anchor: 'start', mono: true })
  s += text('.txt', { x: x0 + wStar, y: 240, size: fs, weight: 800, fill: shade(P.brand, -0.1), anchor: 'start', mono: true, fit: wExt })
  s += arrow({ from: [x0 + wStar / 2, 250], to: [x0 + 104, 270], curve: 10, color: UNIT, width: 2.6 })
  s += text('메모 · 일기 · 숙제 (아무 이름)', { x: x0 + 112, y: 276, size: 14, weight: 800, fill: shade(UNIT, -0.25), anchor: 'start' })
  s += arrow({ from: [x0 + wStar + wExt + 8, 232], to: [x0 + wStar + wExt + 56, 232], color: P.brand, width: 2.6 })
  s += text('끝이 똑같이 .txt', { x: x0 + wStar + wExt + 64, y: 232, size: 14, weight: 800, fill: shade(P.brand, -0.2), anchor: 'start', valign: 'middle' })
  return svg({ w: 640, h: 304, title: '별표(*)는 조커 카드처럼 아무 글자나 몇 글자든 대신해요. ls *.txt는 메모.txt, 일기.txt, 숙제.txt처럼 .txt로 끝나는 파일만 골라요', body: s })
}

// ───────────────────────────── u6-cookie-case ─────────────────────────────

ART['u6-cookie-case'] = () => {
  let s = `<rect x="0" y="0" width="640" height="376" rx="24" fill="#FFF4E0"/>`
  s += `<path d="M0 24Q0 0 24 0H616Q640 0 640 24V170H0Z" fill="#FFE7C2"/>`
  // 창문
  s += `<rect x="40" y="26" width="120" height="84" rx="10" fill="${P.sky}" stroke="#fff" stroke-width="6"/><path d="M100 26V110M40 68H160" stroke="#fff" stroke-width="5"/>`
  // 식탁 + 빈 쿠키 통
  s += `<rect x="196" y="190" width="248" height="16" rx="7" fill="${P.wood}"/><rect x="212" y="206" width="12" height="58" rx="5" fill="${P.woodDark}"/><rect x="416" y="206" width="12" height="58" rx="5" fill="${P.woodDark}"/>`
  s += cookieJar(320, 190, { w: 100, h: 124, full: false })
  s += pill({ x: 320, y: 36, text: '쿠키 통이 텅 비었어요!', size: 16, fill: BAD, color: '#fff', weight: 800 })
  // 부스러기 자국
  s += [[452, 252], [470, 258], [490, 254], [512, 260]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="3" fill="#C98B5A"/>`).join('')
  // 용의자 카드
  const sus = [
    { name: '나비', sub: '고양이', draw: (x, y) => catFace(x, y + 4, 60) },
    { name: '콩이', sub: '강아지', draw: (x, y) => dogFace(x, y + 2, 60) },
    { name: '윙윙', sub: '로봇청소기', draw: (x, y) => robotVac(x - 4, y + 6, 54) },
  ]
  sus.forEach((u, i) => {
    const x0 = 22 + i * 148
    s += card({ x: x0, y: 282, w: 138, h: 82, r: 16, fill: '#fff', stroke: P.lineStrong, lip: 4 })
    s += u.draw(x0 + 40, 320)
    s += text(u.name, { x: x0 + 98, y: 316, size: 18, weight: 800 })
    s += text(u.sub, { x: x0 + 98, y: 340, size: 12.5, weight: 700, fill: P.inkSoft })
    s += text('?', { x: x0 + 126, y: 304, size: 18, weight: 900, fill: UNIT })
  })
  // 탐정 깜빡이
  s += mascot({ x: 548, y: 262, size: 90, mood: 'think' })
  s += magnifier(604, 180, 18)
  s += pill({ x: 548, y: 302, text: '탐정 깜빡이', size: 14, fill: P.brand, color: '#fff', weight: 800 })
  return svg({ w: 640, h: 376, title: '사라진 쿠키 사건: 부엌 식탁 위 쿠키 통이 텅 비었어요. 용의자는 고양이 나비, 강아지 콩이, 로봇청소기 윙윙이고, 돋보기를 든 탐정 깜빡이가 조사해요', body: s })
}

// ───────────────────────────── u6-cookie-solved ─────────────────────────────

ART['u6-cookie-solved'] = () => {
  let s = `<rect x="0" y="0" width="640" height="344" rx="24" fill="#FFF4E0"/>`
  s += pill({ x: 320, y: 34, text: '사건 해결!', size: 22, fill: GOOD, color: '#fff', weight: 900, lip: true })
  s += sparkle({ x: 238, y: 30, size: 18, color: P.sun }) + sparkle({ x: 404, y: 26, size: 14, color: P.sun })
  // 쪽지
  s += `<g transform="rotate(-5 96 128)">${card({ x: 24, y: 70, w: 148, h: 116, r: 10, fill: '#FFF7B0', stroke: '#E9D86A', lip: 3 })}` +
    textLines(['미안해요!', '내일 같이', '쿠키 구워요', '- 하늘'], { x: 40, y: 98, size: 15, weight: 800, fill: P.ink, anchor: 'start', lineHeight: 1.32 }) + '</g>'
  // 구운 쿠키 판
  s += `<rect x="196" y="164" width="252" height="40" rx="8" fill="#C9CEDA"/><rect x="186" y="200" width="272" height="16" rx="7" fill="#9AA3BB"/>`
  for (let i = 0; i < 5; i++) s += cookie(222 + i * 50, 184, 18)
  s += [246, 322, 398].map((x) => `<path d="M${x} 154q7 -7 0 -14q-7 -7 0 -14" fill="none" stroke="#E9B98A" stroke-width="4.5" stroke-linecap="round" opacity=".85"/>`).join('')
  // 꽉 찬 쿠키 통
  s += cookieJar(554, 230, { w: 96, h: 124, full: true })
  // 누명 벗은 친구들
  s += catFace(80, 282, 62, { happy: true })
  s += dogFace(184, 284, 62, { happy: true })
  s += robotVac(292, 292, 66, { happy: true })
  s += text('누명 벗었어요!', { x: 186, y: 334, size: 14, weight: 800, fill: shade(GOOD, -0.25) })
  s += mascot({ x: 432, y: 330, size: 70, mood: 'cheer' })
  return svg({ w: 640, h: 344, title: '사건 해결! 하늘의 사과 쪽지, 갓 구운 쿠키, 꽉 찬 쿠키 통, 누명을 벗은 나비와 콩이와 윙윙, 신난 깜빡이', body: s })
}

// ───────────────────────────── u6-wizard ─────────────────────────────

ART['u6-wizard'] = () => {
  let s = ''
  const cx = 320
  s += `<circle cx="${cx}" cy="172" r="126" fill="${UNIT_SOFT}"/><circle cx="${cx}" cy="172" r="94" fill="${mix(UNIT, '#fff', 0.78)}"/>`
  s += mascot({ x: cx, y: 262, size: 116, mood: 'cheer' })
  s += wizardHat(cx + 4, 134, 100)
  const cmds = ['mkdir', 'touch', 'echo >', 'cat', 'cp', 'mv', 'rm', 'ls -a', '*', 'open .']
  const pos = [[112, 70], [528, 70], [80, 132], [560, 132], [78, 194], [562, 194], [112, 256], [528, 256], [206, 28], [434, 28]]
  cmds.forEach((c, i) => {
    const [x, y] = pos[i]
    s += pill({ x, y, text: c, size: 17, fill: P.termBg, color: i % 2 ? P.termUser : P.termPath, mono: true, weight: 800, lip: true })
  })
  s += sparkle({ x: 196, y: 110, size: 16, color: P.sun }) + sparkle({ x: 452, y: 98, size: 13, color: P.sun }) + sparkle({ x: 452, y: 236, size: 11, color: UNIT })
  s += pill({ x: cx, y: 300, text: '터미널 마법사', size: 20, fill: UNIT, color: '#fff', weight: 900, lip: true, icon: 'star' })
  return svg({ w: 640, h: 326, title: '마법사 모자를 쓴 깜빡이 둘레에 배운 명령 mkdir, touch, echo, cat, cp, mv, rm, ls -a, 별표, open이 떠 있어요. 터미널 마법사!', body: s })
}

export default ART
