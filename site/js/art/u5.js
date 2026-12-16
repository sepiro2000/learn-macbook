// 유닛 5 전용 그림 (컴퓨터 속 세상). 이름은 모두 'u5-'로 시작해요. kit.js 부품으로 그려요 — 안내: docs/ART.md
//
//   u5-hw-sw          하드웨어 vs 소프트웨어 (scene: 'computer'·'piano', highlight: 'hw'·'sw')
//   u5-ipo            입력 → 처리 → 저장 → 출력 (example: null·'photo', highlight: 'input'·'process'·'storage'·'output'·'io')
//   u5-kitchen        컴퓨터 속 주방: 요리사=CPU, 조리대=메모리, 냉장고=저장장치
//                     (highlight: 'cpu'·'ram'·'ssd', power: 'on'·'off', flow: null·'save'·'open')
//   u5-os             앱 ↔ 운영체제 ↔ 하드웨어 (highlight: 'os'·'run'·'files'·'devices'·'users')
//   u5-os-family      운영체제 가족: macOS·iOS·Windows·Android
//   u5-apple-menu     Apple 메뉴 펼침 (highlight: 'about'·'settings'·'force-quit'·'restart'·'shutdown')
//   u5-about-mac      '이 Mac에 관하여' 창 모양 (칩·macOS 줄 강조. chip, memory, macos 글자 바꾸기)
//   u5-bulbs          비트 = 전구 (mode: 'byte'·'one', bits: '01000001', char: 'A')
//   u5-pixels         그림은 픽셀, 픽셀은 숫자 (돋보기)
//   u5-pixel-grid     0/1 숫자 격자 (pattern: ['0110', …], reveal: boolean, color)
//   u5-digital        글자·그림·소리가 숫자로
//   u5-size-ladder    B → KB → MB → GB → TB 사다리
//   u5-storage        시스템 설정 > 일반 > 저장 공간 (모양 견본)
//   u5-trouble        앱이 멈췄어요 (빙글빙글 무지개 동그라미)
//   u5-trouble-steps  문제 해결 6단계 (highlight: 번호 또는 번호 배열)
//   u5-force-quit     option + command + esc → 강제 종료 창
//   u5-sw-vers        터미널에서 sw_vers 친 모습 (ProductVersion 줄 강조, version 글자 바꾸기)
//   u5-boss           컴퓨터 박사 시험 (깜빡이 + 단원 그림들)

import {
  PALETTE as P, LEVEL_COLORS, R, uid, shade, alpha, textWidth, wrapText, text, textLines, svg, pill, arrow, icon,
  fileIcon, appIcon, driveIcon, macWindow, terminalWindow, keycap, comboKeys, wallpaper, menuBar, speechBubble, groundShadow, softShadow,
  numberBubble, sparkle, card, mascot,
} from './kit.js'

// 단계 색 (입력·처리·저장·출력 + 메모리). 같은 뜻 = 같은 색으로 단원 내내 써요.
const C = { input: '#2D9CDB', process: P.brand, storage: P.ok, output: '#FF7A45', memory: '#F5A623' }

const sc = (k) => R(k * 1000) / 1000

// ───────────────────────────── 작은 부품 ─────────────────────────────

/** CPU 칩(캐릭터). x,y = 몸통 가운데, size = 몸통 한 변. face=false면 사과 + 글자 */
function chip({ x = 0, y = 0, size = 100, label = 'CPU', face = true, sleep = false, hat = false, glow = false } = {}) {
  const k = size / 100
  let g = ''
  if (glow) g += `<rect x="-70" y="-70" width="140" height="140" rx="34" fill="${alpha(P.brand, 0.16)}"/>`
  let pins = ''
  for (let i = 0; i < 5; i++) {
    const t = -32 + i * 16
    pins += `M${t} -50V-61M${t} 50V61M-50 ${t}H-61M50 ${t}H61`
  }
  g += `<path d="${pins}" stroke="#D6A84A" stroke-width="6.5" stroke-linecap="round"/>`
  g += `<rect x="-50" y="-50" width="100" height="100" rx="18" fill="#30354A" stroke="#1D2130" stroke-width="3"/>`
  g += `<rect x="-40" y="-40" width="80" height="80" rx="12" fill="#434A62"/>`
  if (face) {
    if (sleep) {
      g += `<path d="M-27 -9Q-17 -1 -7 -9M7 -9Q17 -1 27 -9" fill="none" stroke="#fff" stroke-width="4.5" stroke-linecap="round"/>`
      g += `<path d="M-6 13H6" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`
    } else {
      g += `<ellipse cx="-16" cy="-10" rx="9.5" ry="11.5" fill="#fff"/><ellipse cx="16" cy="-10" rx="9.5" ry="11.5" fill="#fff"/>`
      g += `<circle cx="-14" cy="-8" r="5.2" fill="${P.ink}"/><circle cx="18" cy="-8" r="5.2" fill="${P.ink}"/>`
      g += `<circle cx="-12" cy="-11" r="1.9" fill="#fff"/><circle cx="20" cy="-11" r="1.9" fill="#fff"/>`
      g += `<path d="M-12 9Q0 20 12 9" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`
      g += `<ellipse cx="-28" cy="8" rx="6" ry="4" fill="#FF8FB1" opacity=".55"/><ellipse cx="28" cy="8" rx="6" ry="4" fill="#FF8FB1" opacity=".55"/>`
    }
    if (label && size >= 70) g += text(label, { x: 0, y: 30, size: 14, weight: 800, fill: '#A9B8FF', valign: 'middle', ls: 1 })
  } else {
    g += icon('apple', { x: 0, y: label ? -9 : 0, size: 34, color: '#fff' })
    if (label) g += text(label, { x: 0, y: 23, size: 19, weight: 800, fill: '#fff', valign: 'middle' })
  }
  if (hat) {
    g += `<g fill="#fff" stroke="${P.paperEdge}" stroke-width="2.5"><circle cx="-24" cy="-76" r="20"/><circle cx="24" cy="-76" r="20"/><circle cx="0" cy="-87" r="24"/><rect x="-32" y="-72" width="64" height="24" rx="5"/></g>`
    g += `<g fill="#fff"><circle cx="-24" cy="-76" r="18.7"/><circle cx="24" cy="-76" r="18.7"/><circle cx="0" cy="-87" r="22.7"/><rect x="-30.7" y="-70.7" width="61.4" height="21.4" rx="4"/></g>`
    g += `<path d="M-12 -70V-56M0 -72V-56M12 -70V-56" stroke="${P.paperLine}" stroke-width="2.5" stroke-linecap="round"/>`
  }
  return `<g transform="translate(${R(x)} ${R(y)}) scale(${sc(k)})">${g}</g>`
}

/** 전구. x,y = 전구 가운데쯤, size ≈ 전체 높이 */
function bulb({ x = 0, y = 0, size = 60, on = false } = {}) {
  const k = size / 104
  let g = ''
  if (on) {
    g += `<circle cx="0" cy="-12" r="54" fill="${alpha(P.sun, 0.3)}"/>`
    for (const a of [-160, -125, -90, -55, -20, 200]) {
      const rad = (a * Math.PI) / 180
      g += `<path d="M${R(Math.cos(rad) * 60)} ${R(-12 + Math.sin(rad) * 60)}L${R(Math.cos(rad) * 72)} ${R(-12 + Math.sin(rad) * 72)}" stroke="${P.warn}" stroke-width="6" stroke-linecap="round"/>`
    }
  }
  g += `<path d="M-21 26C-21 13 -34 5 -34 -12A34 34 0 1 1 34 -12C34 5 21 13 21 26Z" fill="${on ? '#FFE36E' : '#EEF1F6'}" stroke="${on ? '#E0A800' : '#B9C0CE'}" stroke-width="4" stroke-linejoin="round"/>`
  g += `<path d="M-22 -22A22 22 0 0 1 -6 -36" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".85"/>`
  g += `<path d="M-9 26V6L-4.5 -4L0 6L4.5 -4L9 6V26" fill="none" stroke="${on ? '#FF8A00' : '#A3A9B7'}" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round"/>`
  g += `<rect x="-21" y="26" width="42" height="21" rx="5" fill="#B4BAC6"/><path d="M-21 33H21M-21 40H21" stroke="#8E95A5" stroke-width="3"/>`
  g += `<path d="M-11 47H11L6 55H-6Z" fill="#5B6170"/>`
  return `<g transform="translate(${R(x)} ${R(y)}) scale(${sc(k)})">${g}</g>`
}

/** 앞에서 본 노트북. x = 가운데, y = 화면 위쪽, w = 화면 폭. screen(x, y, w, h) → 화면 속 그림 */
function laptop({ x = 0, y = 0, w = 160, screen = null } = {}) {
  const h = w * 0.63
  const left = x - w / 2
  const r = w * 0.05
  let s = `<rect x="${R(left)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" rx="${R(r)}" fill="${P.bezel}"/>`
  const ins = w * 0.045
  const sx = left + ins
  const sy = y + ins
  const sw = w - ins * 2
  const sh = h - ins * 2
  s += screen ? screen(sx, sy, sw, sh) : wallpaper({ x: sx, y: sy, w: sw, h: sh, r: 3 })
  s += `<rect x="${R(x - w * 0.06)}" y="${R(y)}" width="${R(w * 0.12)}" height="${R(ins * 1.1)}" rx="${R(ins * 0.4)}" fill="${P.bezel}"/>`
  const bw = w * 1.18
  const bh = w * 0.065
  s += `<path d="M${R(x - bw / 2)} ${R(y + h)}H${R(x + bw / 2)}Q${R(x + bw / 2)} ${R(y + h + bh)} ${R(x + bw / 2 - bh * 1.2)} ${R(y + h + bh)}H${R(x - bw / 2 + bh * 1.2)}Q${R(x - bw / 2)} ${R(y + h + bh)} ${R(x - bw / 2)} ${R(y + h)}Z" fill="${P.aluDark}" stroke="${P.aluEdge}" stroke-width="1.4"/>`
  s += `<path d="M${R(x - w * 0.11)} ${R(y + h + 1)}Q${R(x)} ${R(y + h + bh * 0.8)} ${R(x + w * 0.11)} ${R(y + h + 1)}" fill="${P.aluEdge}"/>`
  return s
}

/** 스마트폰(앞모습). x,y = 가운데, h = 높이 */
function phone({ x = 0, y = 0, h = 120, screen = null } = {}) {
  const w = h * 0.5
  const left = x - w / 2
  const top = y - h / 2
  let s = `<rect x="${R(left)}" y="${R(top)}" width="${R(w)}" height="${R(h)}" rx="${R(w * 0.18)}" fill="${P.bezel}"/>`
  const ins = w * 0.07
  const sx = left + ins
  const sy = top + ins
  const sw = w - ins * 2
  const sh = h - ins * 2
  const id = uid('ph')
  s += `<defs><clipPath id="${id}"><rect x="${R(sx)}" y="${R(sy)}" width="${R(sw)}" height="${R(sh)}" rx="${R(w * 0.13)}"/></clipPath></defs>`
  s += `<g clip-path="url(#${id})">${screen ? screen(sx, sy, sw, sh) : wallpaper({ x: sx, y: sy, w: sw, h: sh })}</g>`
  s += `<rect x="${R(x - w * 0.16)}" y="${R(sy + sh * 0.02)}" width="${R(w * 0.32)}" height="${R(w * 0.09)}" rx="${R(w * 0.045)}" fill="${P.bezel}"/>`
  return s
}

/** 모니터(출력 화면). x,y = 화면 가운데 */
function monitor({ x = 0, y = 0, w = 96, screen = null } = {}) {
  const h = w * 0.64
  const left = x - w / 2
  const top = y - h / 2
  let s = `<path d="M${R(x - w * 0.08)} ${R(top + h)}L${R(x - w * 0.12)} ${R(top + h + w * 0.17)}H${R(x + w * 0.12)}L${R(x + w * 0.08)} ${R(top + h)}Z" fill="${P.aluDark}"/>`
  s += `<rect x="${R(x - w * 0.22)}" y="${R(top + h + w * 0.15)}" width="${R(w * 0.44)}" height="${R(w * 0.05)}" rx="${R(w * 0.025)}" fill="${P.aluEdge}"/>`
  s += `<rect x="${R(left)}" y="${R(top)}" width="${R(w)}" height="${R(h)}" rx="${R(w * 0.06)}" fill="${P.bezel}"/>`
  const ins = w * 0.05
  s += screen ? screen(left + ins, top + ins, w - ins * 2, h - ins * 2) : wallpaper({ x: left + ins, y: top + ins, w: w - ins * 2, h: h - ins * 2, r: 3, tone: 'ocean' })
  return s
}

/** 마이크. x,y = 가운데, size ≈ 높이 */
function mic({ x = 0, y = 0, size = 48, color = P.inkSoft } = {}) {
  const k = size / 48
  const g = `<rect x="-8" y="-22" width="16" height="26" rx="8" fill="${color}"/>` +
    `<path d="M-8 -14H-3M-8 -8H-3M3 -14H8M3 -8H8" stroke="#fff" stroke-width="1.6" opacity=".6"/>` +
    `<path d="M-14 -4A14 14 0 0 0 14 -4M0 10V20M-8 21H8" fill="none" stroke="${color}" stroke-width="3.4" stroke-linecap="round"/>`
  return `<g transform="translate(${R(x)} ${R(y)}) scale(${sc(k)})">${g}</g>`
}

/**
 * 픽셀 그림 (pattern: '0110' 줄들). x,y = 왼쪽 위.
 * numbers: 칸마다 0/1 숫자. numFill(lit) → 숫자 색 (기본: 칠한 칸은 흰색, 빈칸은 흐린 회색)
 */
function pixelArt({ x = 0, y = 0, cell = 12, pattern = [], on = P.bad, off = '#fff', grid = true, numbers = false, numSize, numFill } = {}) {
  let s = ''
  const nf = numFill ?? ((lit) => (lit ? '#fff' : P.inkFaint))
  pattern.forEach((row, r) => {
    ;[...row].forEach((ch, c) => {
      const lit = ch === '1'
      const cx = x + c * cell
      const cy = y + r * cell
      const fill = lit ? on : off
      const edge = lit && on !== off ? shade(on, -0.2) : P.paperLine
      s += `<rect x="${R(cx)}" y="${R(cy)}" width="${R(cell)}" height="${R(cell)}" fill="${fill}"${grid ? ` stroke="${edge}" stroke-width="${R(Math.max(0.8, cell * 0.04))}"` : ''}/>`
      if (numbers) s += text(ch, { x: cx + cell / 2, y: cy + cell / 2, size: numSize ?? cell * 0.5, weight: 800, fill: nf(lit), valign: 'middle', mono: true })
    })
  })
  return s
}

/** 빙글빙글 무지개 동그라미(기다림 표시). x,y = 가운데 */
function spinner({ x = 0, y = 0, r = 24 } = {}) {
  const cols = ['#FF3B30', '#FF9500', '#FFCC00', '#34C759', '#30B0C7', '#5E5CE6', '#AF52DE']
  let s = ''
  cols.forEach((c, i) => {
    const a0 = (i / cols.length) * Math.PI * 2 - Math.PI / 2
    const a1 = ((i + 1) / cols.length) * Math.PI * 2 - Math.PI / 2
    s += `<path d="M${R(x)} ${R(y)}L${R(x + Math.cos(a0) * r)} ${R(y + Math.sin(a0) * r)}A${R(r)} ${R(r)} 0 0 1 ${R(x + Math.cos(a1) * r)} ${R(y + Math.sin(a1) * r)}Z" fill="${c}"/>`
  })
  s += `<circle cx="${R(x)}" cy="${R(y)}" r="${R(r)}" fill="none" stroke="rgba(31,35,48,.25)" stroke-width="1.5"/>`
  s += `<circle cx="${R(x - r * 0.3)}" cy="${R(y - r * 0.35)}" r="${R(r * 0.28)}" fill="#fff" opacity=".35"/>`
  return s
}

/** 전원 기호. x,y = 가운데 */
function powerIcon({ x = 0, y = 0, size = 32, color = P.ink, sw = 2.6 } = {}) {
  const k = size / 24
  return `<g transform="translate(${R(x - size / 2)} ${R(y - size / 2)}) scale(${sc(k)})" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round"><path d="M7.4 7.2A7.5 7.5 0 1 0 16.6 7.2"/><path d="M12 3.5V12"/></g>`
}

/** 다시 해 보기(돌아가는 화살표). x,y = 가운데 */
function retryIcon({ x = 0, y = 0, size = 32, color = P.ink, sw = 2.6 } = {}) {
  const k = size / 24
  return `<g transform="translate(${R(x - size / 2)} ${R(y - size / 2)}) scale(${sc(k)})" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"><path d="M19 12A7 7 0 1 1 16.4 6.6"/><path d="M17.5 3V7.4H13.1"/></g>`
}

/** 둥근 화살표 단추(단계 사이). x,y = 가운데 */
function stepArrow({ x = 0, y = 0, dir = 'right', r = 15 } = {}) {
  return `<circle cx="${R(x)}" cy="${R(y + 2)}" r="${r}" fill="${P.shadow}"/><circle cx="${R(x)}" cy="${R(y)}" r="${r}" fill="#fff" stroke="${P.lineStrong}" stroke-width="2"/>` +
    icon(`arrow-${dir}`, { x, y, size: r * 1.25, color: P.inkSoft, sw: 3 })
}

/** 둥근 네모 아이콘 판(설정 사이드바 느낌). x,y = 가운데 */
function tile({ x = 0, y = 0, size = 24, color = P.macBlue, glyph = 'gear' } = {}) {
  return `<rect x="${R(x - size / 2)}" y="${R(y - size / 2)}" width="${R(size)}" height="${R(size)}" rx="${R(size * 0.24)}" fill="${color}"/>` +
    icon(glyph, { x, y, size: size * 0.72, color: '#fff', sw: 2.4 })
}

/** 작은 메모리(RAM) 막대. x,y = 가운데, w = 폭 */
function ramStick({ x = 0, y = 0, w = 64 } = {}) {
  const h = w * 0.36
  const left = x - w / 2
  const top = y - h / 2
  let s = `<rect x="${R(left)}" y="${R(top)}" width="${R(w)}" height="${R(h)}" rx="${R(h * 0.12)}" fill="#2E9E6B" stroke="#1E7A50" stroke-width="1.5"/>`
  for (let i = 0; i < 4; i++) s += `<rect x="${R(left + w * 0.08 + i * w * 0.22)}" y="${R(top + h * 0.16)}" width="${R(w * 0.16)}" height="${R(h * 0.46)}" rx="1.5" fill="#22252F"/>`
  for (let i = 0; i < 9; i++) s += `<rect x="${R(left + w * 0.06 + i * w * 0.1)}" y="${R(top + h * 0.74)}" width="${R(w * 0.06)}" height="${R(h * 0.26)}" fill="#E2B64C"/>`
  return s
}

const dimIf = (on, body, o = 0.35) => (on ? `<g opacity="${o}">${body}</g>` : body)

// ───────────────────────────── 그림들 ─────────────────────────────

const ART = {}

// 하드웨어 vs 소프트웨어 ────────────────────────────────
ART['u5-hw-sw'] = (o = {}) => {
  const piano = o.scene === 'piano'
  const hl = o.highlight ?? null
  const W = 640
  const H = 400
  const cw = 284
  const ch = 318
  const lx = 14
  const rx = W - 14 - cw
  const top = 14
  let left = ''
  let right = ''
  const cxL = lx + cw / 2
  const cxR = rx + cw / 2

  left += card({ x: lx, y: top, w: cw, h: ch, r: 22, fill: '#fff', stroke: hl === 'hw' ? P.brand : P.line, sw: hl === 'hw' ? 3.5 : 2 })
  right += card({ x: rx, y: top, w: cw, h: ch, r: 22, fill: '#fff', stroke: hl === 'sw' ? P.brand : P.line, sw: hl === 'sw' ? 3.5 : 2 })
  left += pill({ x: cxL, y: top + 34, text: piano ? '피아노 = 하드웨어' : '하드웨어', size: 21, fill: C.input, color: '#fff', lip: true })
  right += pill({ x: cxR, y: top + 34, text: piano ? '악보 = 소프트웨어' : '소프트웨어', size: 21, fill: P.brand, color: '#fff', lip: true })

  if (!piano) {
    // 왼쪽: 손으로 만질 수 있는 기계
    left += groundShadow({ x: cxL, y: 214, w: 210, h: 8 })
    left += laptop({ x: cxL, y: 84, w: 172 })
    left += `<circle cx="${R(cxL + 44)}" cy="158" r="12" fill="none" stroke="${C.input}" stroke-width="3" opacity=".7"/>`
    left += icon('pointer', { x: cxL + 52, y: 168, size: 30, color: P.ink })
    left += text('손으로 만질 수 있는 기계', { x: cxL, y: 258, size: 21, weight: 800, maxWidth: cw - 24 })
    left += text('화면 · 키보드 · 트랙패드', { x: cxL, y: 292, size: 18, weight: 700, fill: P.inkSoft, maxWidth: cw - 24 })
    // 오른쪽: 기계 안에서 일하는 프로그램
    const wx = cxR - 102
    right += macWindow({ x: wx, y: 72, w: 204, h: 156, title: '', body: ({ w }) =>
      appIcon({ x: w * 0.27, y: 33, size: 42, kind: 'safari' }) + appIcon({ x: w * 0.5, y: 33, size: 42, kind: 'notes' }) + appIcon({ x: w * 0.73, y: 33, size: 42, kind: 'calculator' }) +
      appIcon({ x: w * 0.38, y: 87, size: 42, kind: 'terminal' }) + appIcon({ x: w * 0.62, y: 87, size: 42, kind: 'photos' }) })
    right += sparkle({ x: wx - 6, y: 92, size: 18, color: P.sun }) + sparkle({ x: wx + 214, y: 212, size: 14, color: P.pink })
    right += text('기계 안에서 일하는 프로그램', { x: cxR, y: 258, size: 21, weight: 800, maxWidth: cw - 24 })
    right += text('macOS · Safari · 메모', { x: cxR, y: 292, size: 18, weight: 700, fill: P.inkSoft, maxWidth: cw - 24 })
  } else {
    // 왼쪽: 피아노 (소리를 낼 수 있는 기계)
    const px = cxL - 104
    left += groundShadow({ x: cxL, y: 228, w: 220, h: 8 })
    left += `<rect x="${R(px)}" y="96" width="208" height="80" rx="10" fill="#4A3426"/><rect x="${R(px + 8)}" y="104" width="192" height="28" rx="6" fill="#5E4332"/>`
    left += `<rect x="${R(px + 60)}" y="110" width="88" height="16" rx="3" fill="#F4ECDC"/>`
    left += `<rect x="${R(px - 6)}" y="166" width="220" height="16" rx="4" fill="#3B291E"/>`
    for (let i = 0; i < 12; i++) left += `<rect x="${R(px + 4 + i * 16.7)}" y="176" width="15.5" height="40" rx="2.5" fill="#fff" stroke="#C9CED8" stroke-width="1.2"/>`
    for (const i of [0, 1, 3, 4, 5, 7, 8, 10]) left += `<rect x="${R(px + 15 + i * 16.7)}" y="176" width="10" height="24" rx="2" fill="#262932"/>`
    left += `<rect x="${R(px + 8)}" y="216" width="10" height="10" fill="#3B291E"/><rect x="${R(px + 190)}" y="216" width="10" height="10" fill="#3B291E"/>`
    left += text('소리를 내는 악기', { x: cxL, y: 266, size: 21, weight: 800, maxWidth: cw - 24 })
    left += text('혼자서는 연주를 못 해요', { x: cxL, y: 298, size: 18, weight: 700, fill: P.inkSoft, maxWidth: cw - 24 })
    // 오른쪽: 악보 (무엇을 연주할지 알려 주는 정보)
    const sx = cxR - 82
    let sheet = `<rect x="${R(sx)}" y="74" width="164" height="156" rx="8" fill="#FFFDF7" stroke="${P.paperEdge}" stroke-width="2"/>`
    sheet += text('반짝반짝 작은 별', { x: cxR, y: 100, size: 15, weight: 800, fill: P.inkSoft })
    for (const base of [124, 180]) {
      for (let l = 0; l < 5; l++) sheet += `<path d="M${R(sx + 14)} ${base + l * 7}H${R(sx + 150)}" stroke="#9AA0AE" stroke-width="1.2"/>`
    }
    const note = (nx, ny) => `<ellipse cx="${R(nx)}" cy="${R(ny)}" rx="5.6" ry="4.2" fill="${P.ink}" transform="rotate(-20 ${R(nx)} ${R(ny)})"/><path d="M${R(nx + 5)} ${R(ny)}V${R(ny - 22)}" stroke="${P.ink}" stroke-width="1.8"/>`
    ;[24, 24, 10, 10, 3, 3, 10].forEach((dy, i) => { sheet += note(sx + 34 + i * 17, 124 + dy) })
    ;[7, 7, 14, 14, 21, 21, 28].forEach((dy, i) => { sheet += note(sx + 34 + i * 17, 180 + dy) })
    right += `<g transform="rotate(-3 ${R(cxR)} 150)">${sheet}</g>`
    right += icon('music', { x: sx + 176, y: 92, size: 26, color: P.brand })
    right += text('무엇을 칠지 알려 줘요', { x: cxR, y: 266, size: 21, weight: 800, maxWidth: cw - 24 })
    right += text('중요한 건 적힌 내용', { x: cxR, y: 298, size: 18, weight: 700, fill: P.inkSoft, maxWidth: cw - 24 })
  }
  let s = dimIf(hl === 'sw', left) + dimIf(hl === 'hw', right)
  // 가운데: 함께
  s += `<circle cx="320" cy="${top + ch / 2 + 2}" r="22" fill="${P.shadow}"/><circle cx="320" cy="${top + ch / 2}" r="22" fill="${P.pink}"/>` + icon('heart', { x: 320, y: top + ch / 2 + 1, size: 24, color: '#fff' })
  s += text(piano ? '둘이 만나야 음악이 나와요' : '둘이 함께여야 컴퓨터가 일해요', { x: 320, y: 376, size: 22, weight: 800, fill: P.ink })
  const title = piano
    ? '피아노(하드웨어)와 악보(소프트웨어): 둘이 만나야 음악이 나와요'
    : '하드웨어는 손으로 만질 수 있는 기계(노트북), 소프트웨어는 그 안에서 일하는 프로그램(앱)이에요'
  return svg({ w: W, h: H, title, body: s })
}

// 입력 → 처리 → 저장 → 출력 ────────────────────────────────
ART['u5-ipo'] = (o = {}) => {
  const photo = o.example === 'photo'
  const hl = o.highlight ?? null
  const on = (id) => !hl || hl === id || (hl === 'io' && (id === 'input' || id === 'output'))
  const W = 640
  const cw = 140
  const gap = 20
  const x0 = (W - (cw * 4 + gap * 3)) / 2
  const top = 14
  const ch = 300
  const stages = [
    { id: 'input', name: '입력', sub: '정보가 들어와요', color: C.input },
    { id: 'process', name: '처리', sub: '계산하고 바꿔요', color: C.process },
    { id: 'storage', name: '저장', sub: '넣어 두어요', color: C.storage },
    { id: 'output', name: '출력', sub: '밖으로 보여 줘요', color: C.output },
  ]
  const captions = photo
    ? { input: ['카메라가', '빛을', '받아들여요'], process: ['칩이 빛을', '픽셀 숫자로', '바꿔요'], storage: ['사진', '파일로', '보관해요'], output: ['나중에', '열면 화면에', '나와요'] }
    : { input: ['키보드', '트랙패드', '카메라 · 마이크'], process: ['CPU', '(칩 속에 있어요)'], storage: ['저장장치', '(SSD)'], output: ['화면', '스피커'] }
  let s = ''
  stages.forEach((st, i) => {
    const x = x0 + i * (cw + gap)
    const cx = x + cw / 2
    let g = card({ x, y: top, w: cw, h: ch, r: 20, fill: '#fff', stroke: hl && on(st.id) ? st.color : P.line, sw: hl && on(st.id) ? 3.5 : 2 })
    g += `<path d="M${R(x + 2)} ${top + 56}V${top + 20}Q${R(x + 2)} ${top + 2} ${R(x + 20)} ${top + 2}H${R(x + cw - 20)}Q${R(x + cw - 2)} ${top + 2} ${R(x + cw - 2)} ${top + 20}V${top + 56}Z" fill="${alpha(st.color, 0.12)}"/>`
    g += numberBubble({ x: x + 26, y: top + 30, n: i + 1, r: 13, color: st.color })
    g += text(st.name, { x: cx + 14, y: top + 31, size: 27, weight: 900, fill: shade(st.color, -0.15), valign: 'middle' })
    const iy = top + 126
    if (st.id === 'input') {
      if (photo) {
        g += icon('camera', { x: cx, y: iy - 4, size: 70, color: st.color, sw: 2 })
        g += sparkle({ x: cx + 36, y: iy - 40, size: 18, color: P.sun })
      } else {
        g += keycap({ x: cx - 52, y: iy - 46, w: 46, h: 44, label: 'A', theme: 'light' })
        g += `<rect x="${R(cx + 6)}" y="${R(iy - 44)}" width="48" height="38" rx="7" fill="${P.aluLight}" stroke="${P.aluEdge}" stroke-width="1.6"/>`
        g += icon('pointer', { x: cx + 34, y: iy - 22, size: 22, color: P.ink })
        g += icon('camera', { x: cx - 24, y: iy + 24, size: 36, color: st.color, sw: 2.2 })
        g += mic({ x: cx + 28, y: iy + 24, size: 40, color: st.color })
      }
    } else if (st.id === 'process') {
      g += chip({ x: cx, y: iy, size: 66, label: 'CPU', face: true })
      if (photo) {
        // 사진 조각 = 색 네모들 (하늘 · 해 · 풀)
        const cols = [['#CDEBFF', '#CDEBFF', P.sun], ['#CDEBFF', P.ok, '#CDEBFF'], [P.ok, P.ok, P.ok]]
        cols.forEach((row, r) => row.forEach((c, k) => { g += `<rect x="${R(cx + 30 + k * 9)}" y="${R(iy - 70 + r * 9)}" width="9" height="9" fill="${c}" stroke="#fff" stroke-width="1"/>` }))
      }
    } else if (st.id === 'storage') {
      g += driveIcon({ x: cx, y: iy + 6, size: 96 })
      if (photo) g += fileIcon({ x: cx + 36, y: iy - 34, size: 40, ext: 'jpg' })
    } else {
      g += monitor({ x: cx - (photo ? 0 : 16), y: iy - 8, w: photo ? 98 : 80, screen: photo ? (sx, sy, sw, sh) =>
        `<rect x="${R(sx)}" y="${R(sy)}" width="${R(sw)}" height="${R(sh)}" rx="2" fill="#CDEBFF"/><circle cx="${R(sx + sw * 0.75)}" cy="${R(sy + sh * 0.3)}" r="${R(sh * 0.13)}" fill="${P.sun}"/><path d="M${R(sx)} ${R(sy + sh)}L${R(sx + sw * 0.35)} ${R(sy + sh * 0.45)}L${R(sx + sw * 0.6)} ${R(sy + sh * 0.75)}L${R(sx + sw * 0.75)} ${R(sy + sh * 0.6)}L${R(sx + sw)} ${R(sy + sh)}Z" fill="${P.ok}"/>` : null })
      if (!photo) g += icon('speaker', { x: cx + 44, y: iy - 8, size: 34, color: st.color, sw: 2.3 })
    }
    const cap = captions[st.id]
    const lines = Array.isArray(cap) ? cap : wrapText(cap, cw - 18, 16, { weight: 700 })
    g += textLines(lines, { x: cx, y: top + 212, size: 19, weight: 800, fill: P.ink, lineHeight: 1.3 })
    s += dimIf(!on(st.id), g, 0.38)
    if (i < 3) s += stepArrow({ x: x + cw + gap / 2, y: top + 126, r: 15 })
  })
  const title = photo
    ? '사진 찍기로 보는 4단계: 카메라가 빛을 받아들이고(입력), 칩이 픽셀 숫자로 바꾸고(처리), 사진 파일로 보관하고(저장), 나중에 화면에 보여 줘요(출력)'
    : '컴퓨터가 일하는 4단계: 입력(키보드·트랙패드·카메라·마이크) → 처리(CPU) → 저장(SSD) → 출력(화면·스피커)'
  return svg({ w: W, h: top + ch + 16, title, body: s })
}

// 컴퓨터 속 주방 ────────────────────────────────
function kitchenFridge({ x, y, w, h, off = false }) {
  let s = groundShadow({ x: x + w / 2, y: y + h + 2, w: w * 1.05, h: 7 })
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="18" fill="#E7F2FA" stroke="#93BCD8" stroke-width="3"/>`
  // 위 칸(냉동실) + 아래 칸(유리문 너머로 보이는 선반)
  s += `<rect x="${x + 12}" y="${y + 12}" width="${w - 24}" height="46" rx="10" fill="#D6EAF7" stroke="#A9CBE3" stroke-width="2"/>`
  s += icon('sparkle', { x: x + w / 2, y: y + 35, size: 24, color: '#9CC8E8' })
  const ix = x + 12
  const iy = y + 68
  const iw = w - 24
  const ih = h - 82
  s += `<rect x="${ix}" y="${iy}" width="${iw}" height="${ih}" rx="10" fill="#FFFFFF" stroke="#A9CBE3" stroke-width="2"/>`
  const rows = [['jpg', 'mp3'], ['txt', 'png'], ['mp4', 'pdf']]
  const rh = ih / 3
  rows.forEach((row, r) => {
    const sy = iy + rh * (r + 1) - 6
    s += `<rect x="${ix + 4}" y="${R(sy)}" width="${iw - 8}" height="5" rx="2.5" fill="#BBD7EA"/>`
    row.forEach((ext, c) => {
      s += fileIcon({ x: ix + iw * (c === 0 ? 0.3 : 0.7), y: sy - rh * 0.42, size: Math.min(46, rh * 0.7), ext })
    })
  })
  s += `<rect x="${x + w - 9}" y="${iy + 16}" width="6" height="${R(ih * 0.4)}" rx="3" fill="#93BCD8"/>`
  // 유리문 반짝임
  s += `<path d="M${ix + 10} ${iy + ih - 12}L${R(ix + iw * 0.45)} ${iy + 12}" stroke="#fff" stroke-width="6" opacity=".55" stroke-linecap="round"/>`
  if (off) s += pill({ x: x + w / 2, y: y + h - 12, text: '그대로 있어요!', size: 19, fill: P.ok, color: '#fff', lip: true })
  return s
}

function kitchenCounter({ x, y, w, h, off = false }) {
  let s = `<rect x="${x}" y="${y + 16}" width="${w}" height="${h - 16}" rx="6" fill="#F2BC86" stroke="#C98B5A" stroke-width="2.5"/>`
  const dw = (w - 30) / 3
  for (let i = 0; i < 3; i++) {
    const dx = x + 10 + i * (dw + 5)
    s += `<rect x="${R(dx)}" y="${y + 28}" width="${R(dw)}" height="${h - 40}" rx="6" fill="#F6CA9C" stroke="#D59A66" stroke-width="2"/>`
    s += `<rect x="${R(dx + dw / 2 - 14)}" y="${y + 40}" width="28" height="6" rx="3" fill="#A9703F"/>`
  }
  s += `<rect x="${x - 6}" y="${y}" width="${w + 12}" height="20" rx="6" fill="#D9A066" stroke="#B57D47" stroke-width="2.5"/>`
  // 도마
  const bx = x + 26
  s += `<rect x="${bx}" y="${y - 10}" width="150" height="12" rx="6" fill="${off ? '#E8D2B4' : '#F0D9B5'}" stroke="#C9A77A" stroke-width="2"/>`
  if (off) {
    s += `<rect x="${bx + 20}" y="${y - 58}" width="42" height="48" rx="6" fill="none" stroke="${P.inkFaint}" stroke-width="2" stroke-dasharray="5 5"/>`
    s += `<rect x="${bx + 86}" y="${y - 58}" width="42" height="48" rx="6" fill="none" stroke="${P.inkFaint}" stroke-width="2" stroke-dasharray="5 5"/>`
  } else {
    s += fileIcon({ x: bx + 42, y: y - 36, size: 48, ext: 'txt' })
    s += fileIcon({ x: bx + 106, y: y - 36, size: 48, ext: 'jpg' })
    s += sparkle({ x: bx + 140, y: y - 64, size: 14, color: P.sun })
  }
  // 냄비 (요리 중!)
  const px = x + w - 74
  s += `<rect x="${px}" y="${y - 34}" width="58" height="36" rx="8" fill="#9AA3BB" stroke="#6F7890" stroke-width="2.5"/><rect x="${px - 8}" y="${y - 38}" width="74" height="9" rx="4.5" fill="#7E879E"/>`
  if (!off) s += `<path d="M${px + 14} ${y - 46}Q${px + 20} ${y - 58} ${px + 14} ${y - 70}M${px + 30} ${y - 46}Q${px + 36} ${y - 58} ${px + 30} ${y - 70}M${px + 46} ${y - 46}Q${px + 52} ${y - 58} ${px + 46} ${y - 70}" fill="none" stroke="#B9C0CE" stroke-width="4" stroke-linecap="round"/>`
  return s
}

ART['u5-kitchen'] = (o = {}) => {
  const hl = o.highlight ?? null
  const off = o.power === 'off'
  const flow = o.flow ?? null
  const W = 640
  const H = 430
  const floorY = 368
  let s = `<rect x="0" y="0" width="${W}" height="${H}" rx="26" fill="#FDF1DF"/>`
  s += `<path d="M0 ${floorY}H${W}V${H - 26}Q${W} ${H} ${W - 26} ${H}H26Q0 ${H} 0 ${H - 26}Z" fill="#EBD3B0"/>`
  // 벽 타일
  for (let i = 0; i < 12; i++) for (let j = 0; j < 2; j++) s += `<rect x="${218 + i * 34}" y="${178 + j * 34}" width="32" height="32" rx="4" fill="${(i + j) % 2 ? '#FFFFFF' : '#E6F3FC'}"/>`
  // 창문
  s += `<rect x="232" y="64" width="96" height="70" rx="10" fill="#BDE5FF" stroke="#fff" stroke-width="6"/><path d="M280 64V134M232 99H328" stroke="#fff" stroke-width="4"/>`

  const fridge = { x: 24, y: 68, w: 168, h: floorY - 68 }
  const counter = { x: 222, y: 262, w: 396, h: floorY - 262 }
  const chef = { x: 482, y: 192 }

  // 요리사 = CPU (조리대 뒤에 서 있어요)
  let g = ''
  const arm = (x1, y1, x2, y2) => `<path d="M${x1} ${y1}Q${(x1 + x2) / 2} ${Math.max(y1, y2) + 10} ${x2} ${y2}" fill="none" stroke="#30354A" stroke-width="10" stroke-linecap="round"/><circle cx="${x2}" cy="${y2}" r="9" fill="#434A62" stroke="#1D2130" stroke-width="2"/>`
  if (!off) {
    g += arm(chef.x - 52, chef.y + 14, chef.x - 92, chef.y + 52)
    g += `<path d="M${chef.x + 62} ${chef.y + 6}L${chef.x + 96} ${chef.y + 54}" stroke="#B57D47" stroke-width="6" stroke-linecap="round"/><ellipse cx="${chef.x + 98}" cy="${chef.y + 58}" rx="8" ry="5" fill="#B57D47"/>`
    g += arm(chef.x + 52, chef.y + 14, chef.x + 66, chef.y + 10)
  }
  g += chip({ x: chef.x, y: chef.y, size: 104, label: 'CPU', face: true, hat: true, sleep: off })
  if (off) g += text('z', { x: chef.x + 66, y: chef.y - 50, size: 26, weight: 800, fill: P.inkSoft }) + text('z', { x: chef.x + 84, y: chef.y - 72, size: 20, weight: 800, fill: P.inkFaint })

  const fridgeSvg = kitchenFridge({ ...fridge, off })
  const counterSvg = kitchenCounter({ ...counter, off })
  const dim = (id) => Boolean(hl) && hl !== id
  s += dimIf(dim('cpu'), g, 0.3)
  s += dimIf(dim('ram'), counterSvg, 0.3)
  if (off) s += `<rect x="0" y="0" width="${W}" height="${H}" rx="26" fill="rgba(31,35,48,.3)"/>`
  s += dimIf(dim('ssd'), fridgeSvg, 0.3)
  if (off) s += pill({ x: counter.x + 101, y: counter.y - 84, text: '텅 비었어요', size: 20, fill: P.bad, color: '#fff', lip: true })

  // 강조 테
  const ring = (x, y, w, h, color) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="22" fill="none" stroke="${color}" stroke-width="4" stroke-dasharray="10 7"/>`
  if (hl === 'cpu') s += ring(chef.x - 82, chef.y - 126, 164, 200, C.process)
  if (hl === 'ram') s += ring(counter.x - 14, counter.y - 74, counter.w + 28, 98, C.memory)
  if (hl === 'ssd') s += ring(fridge.x - 10, fridge.y - 10, fridge.w + 20, fridge.h + 20, C.storage)

  // 이름표
  const tag = (x, y, t, color, id) => pill({ x, y, text: t, size: hl === id ? 22 : 20, fill: !hl || hl === id ? color : '#fff', color: !hl || hl === id ? '#fff' : P.inkSoft, stroke: !hl || hl === id ? null : P.lineStrong, lip: true })
  s += tag(chef.x, 36, '요리사 = CPU', C.process, 'cpu')
  s += tag(fridge.x + fridge.w / 2, 36, '냉장고 = 저장장치', C.storage, 'ssd')
  s += tag(counter.x + counter.w / 2, floorY + 31, '조리대 = 메모리 (RAM)', C.memory, 'ram')

  if (off) {
    s += `<rect x="226" y="14" width="168" height="44" rx="22" fill="${P.ink}"/>` + powerIcon({ x: 252, y: 36, size: 24, color: '#fff', sw: 3 })
    s += text('전원 꺼짐', { x: 324, y: 36, size: 19, weight: 800, fill: '#fff', valign: 'middle' })
  }
  if (flow === 'save' || flow === 'open') {
    const save = flow === 'save'
    const a = [counter.x + 100, counter.y - 66]
    const b = [fridge.x + fridge.w - 40, fridge.y + 96]
    s += arrow({ from: save ? a : b, to: save ? b : a, curve: save ? -70 : 70, color: save ? C.storage : C.input, width: 6, label: save ? '⌘S 저장' : '열기', labelSize: 20, labelFill: '#fff' })
  }
  const title = off
    ? '전원을 끄면 조리대(메모리)는 텅 비지만, 냉장고(저장장치) 속 파일은 그대로 남아요'
    : flow === 'save'
      ? '⌘S로 저장하면 조리대(메모리)에서 작업하던 파일이 냉장고(저장장치)에 들어가요'
      : flow === 'open'
        ? '파일을 열면 냉장고(저장장치)에서 조리대(메모리)로 나와요'
        : `컴퓨터 속 주방: 요리사는 CPU, 조리대는 메모리, 냉장고는 저장장치예요${hl ? ` — ${{ cpu: 'CPU(요리사)', ram: '메모리(조리대)', ssd: '저장장치(냉장고)' }[hl] ?? ''} 강조` : ''}`
  return svg({ w: W, h: H, title, body: s })
}

// 운영체제 ────────────────────────────────
// 레슨 카드는 높이 최대 260~340px라 세로가 길면 글자가 아주 작아져요. 640×400 안에 세 층을 넣어요.
ART['u5-os'] = (o = {}) => {
  const hl = o.highlight ?? null
  const W = 640
  let s = ''
  // 앱 줄
  const ay = 18
  const ah = 92
  s += card({ x: 16, y: ay, w: 608, h: ah, r: 20, fill: '#fff', stroke: P.line })
  s += pill({ x: 100, y: ay, text: '앱 (소프트웨어)', size: 17, fill: P.pink, color: '#fff' })
  const apps = [['safari', 'Safari'], ['notes', '메모'], ['calculator', '계산기'], ['terminal', '터미널'], ['photos', '사진']]
  apps.forEach(([k, l], i) => { s += appIcon({ x: 128 + i * 96, y: ay + 40, size: 40, kind: k, label: l, labelSize: 17 }) })
  // 운영체제 띠
  const oy = 150
  const oh = 110
  if (hl === 'os') s += `<rect x="10" y="${oy - 6}" width="620" height="${oh + 12}" rx="28" fill="none" stroke="${P.sun}" stroke-width="5"/>`
  s += `<rect x="16" y="${oy + 5}" width="608" height="${oh}" rx="24" fill="${P.brandDark}"/><rect x="16" y="${oy}" width="608" height="${oh}" rx="24" fill="${P.brand}"/>`
  s += text('운영체제 = macOS (관리자)', { x: 320, y: oy + 32, size: 27, weight: 900, fill: '#fff', valign: 'middle' })
  const jobs = [['run', '앱 실행', 'play'], ['files', '파일 관리', 'folder'], ['devices', '장치 관리', 'speaker'], ['users', '사용자 관리', 'user']]
  let js = 19
  const widths = (sz) => jobs.map(([, t]) => pill.measure({ text: t, size: sz, icon: 'x' }).w)
  while (js > 15 && widths(js).reduce((a, b) => a + b, 0) + 10 * 3 > 588) js -= 1
  const jw = widths(js)
  const total = jw.reduce((a, b) => a + b, 0) + 10 * 3
  let jx = 320 - total / 2
  jobs.forEach(([id, t, ic], i) => {
    const active = hl === id
    s += pill({ x: jx + jw[i] / 2, y: oy + 76, text: t, size: js, icon: ic, fill: active ? P.sun : '#fff', color: active ? P.ink : P.brandDark, lip: true })
    jx += jw[i] + 10
  })
  // 위아래 화살표 (앱 ↔ OS ↔ 하드웨어)
  const hy = oy + oh + 40
  for (const ax of [196, 444]) {
    s += arrow({ from: [ax, ay + ah + 6], to: [ax, oy - 6], head: 'both', color: P.inkFaint, width: 4 })
    s += arrow({ from: [ax, oy + oh + 10], to: [ax, hy - 4], head: 'both', color: P.inkFaint, width: 4 })
  }
  s += text('앱이 부탁해요', { x: 320, y: (ay + ah + oy) / 2, size: 18, weight: 800, fill: P.inkSoft, valign: 'middle' })
  s += text('하드웨어에게 일을 시켜요', { x: 320, y: (oy + oh + 5 + hy) / 2, size: 18, weight: 800, fill: P.inkSoft, valign: 'middle' })
  // 하드웨어 줄
  const hh = 96
  s += card({ x: 16, y: hy, w: 608, h: hh, r: 20, fill: '#fff', stroke: P.line })
  s += pill({ x: 76, y: hy, text: '하드웨어', size: 17, fill: C.input, color: '#fff' })
  const hx = (i) => 86 + i * 94
  const hlab = (i, t) => text(t, { x: hx(i), y: hy + 78, size: 17, weight: 800, fill: P.ink, valign: 'middle' })
  const iy = hy + 38
  s += chip({ x: hx(0), y: iy, size: 36, face: false, label: '' }) + hlab(0, 'CPU')
  s += ramStick({ x: hx(1), y: iy, w: 58 }) + hlab(1, '메모리')
  s += driveIcon({ x: hx(2), y: iy, size: 54 }) + hlab(2, '저장장치')
  s += monitor({ x: hx(3), y: iy - 6, w: 52 }) + hlab(3, '화면')
  s += keycap({ x: hx(4) - 18, y: iy - 18, w: 36, h: 34, label: 'A' }) + hlab(4, '키보드')
  s += icon('speaker', { x: hx(5), y: iy, size: 34, color: P.inkSoft, sw: 2.3 }) + hlab(5, '스피커')
  return svg({ w: W, h: hy + hh + 12, title: '운영체제(macOS)는 앱과 하드웨어 사이에서 앱 실행, 파일 관리, 장치 관리, 사용자 관리를 해요', body: s })
}

// 운영체제 가족 ────────────────────────────────
ART['u5-os-family'] = () => {
  const W = 640
  let s = ''
  const osScreen = (name, c1, c2, small = false) => (x, y, w, h) => {
    const id = uid('os')
    let g = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${c1}"/><stop offset="1" stop-color="${c2}"/></linearGradient></defs>` +
      `<rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" rx="3" fill="url(#${id})"/>`
    if (small) {
      // 휴대폰: 앱 아이콘 칸 (글자는 아래 이름표로)
      for (let r = 0; r < 4; r++) for (let c = 0; c < 3; c++) g += `<rect x="${R(x + w * 0.14 + c * w * 0.27)}" y="${R(y + h * 0.16 + r * h * 0.17)}" width="${R(w * 0.18)}" height="${R(w * 0.18)}" rx="${R(w * 0.05)}" fill="#fff" opacity=".75"/>`
    } else g += text(name, { x: x + w / 2, y: y + h / 2, size: 20, weight: 900, fill: '#fff', valign: 'middle', maxWidth: w - 8 })
    return g
  }
  // 묶음 표시
  const group = (x1, x2, label, color) => `<path d="M${x1} 52V42Q${x1} 34 ${x1 + 8} 34H${x2 - 8}Q${x2} 34 ${x2} 42V52" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round"/>` + pill({ x: (x1 + x2) / 2, y: 34, text: label, size: 15, fill: color, color: '#fff' })
  s += group(30, 300, 'Apple이 만들어요', P.ink)
  s += group(340, 610, '다른 회사가 만들어요', P.inkSoft)
  const items = [
    { x: 102, kind: 'laptop', os: 'macOS', dev: '맥북', c: ['#7B8CFF', '#B28BFF'] },
    { x: 244, kind: 'phone', os: 'iOS', dev: '아이폰', c: ['#5BC0F8', '#5B7BF7'] },
    { x: 412, kind: 'laptop', os: 'Windows', dev: '많은 노트북', c: ['#2F7BF5', '#5BC0F8'] },
    { x: 554, kind: 'phone', os: 'Android', dev: '많은 스마트폰', c: ['#1FB57A', '#3DD9B3'] },
  ]
  for (const it of items) {
    if (it.kind === 'laptop') {
      s += groundShadow({ x: it.x, y: 186, w: 170, h: 7 })
      s += laptop({ x: it.x, y: 80, w: 150, screen: osScreen(it.os, ...it.c) })
    } else {
      s += groundShadow({ x: it.x, y: 186, w: 70, h: 6 })
      s += phone({ x: it.x, y: 128, h: 112, screen: osScreen(it.os, ...it.c, true) })
    }
    s += text(it.os, { x: it.x, y: 218, size: 20, weight: 900, fill: P.ink })
    s += text(it.dev, { x: it.x, y: 244, size: 15, weight: 700, fill: P.inkSoft })
  }
  return svg({ w: W, h: 262, title: '운영체제 가족: 맥북은 macOS, 아이폰은 iOS(Apple), 많은 노트북은 Windows, 많은 스마트폰은 Android', body: s })
}

// Apple 메뉴 ────────────────────────────────
const APPLE_MENU = [
  { id: 'about', t: '이 Mac에 관하여' }, '-',
  { id: 'settings', t: '시스템 설정…' }, { t: 'App Store' }, '-',
  { t: '최근 사용 항목', more: true }, '-',
  { id: 'force-quit', t: '강제 종료…', keys: ['option', 'cmd', 'esc'] }, '-',
  { t: '잠자기' }, { id: 'restart', t: '재시동…' }, { id: 'shutdown', t: '시스템 종료…' }, '-',
  { t: '잠금 화면' }, { t: '지우 로그아웃…' },
]
const APPLE_MENU_NOTE = {
  about: ['내 맥의 칩·메모리·', 'macOS 버전을 보여 줘요'],
  settings: ['시스템 설정을 열어요'],
  'force-quit': ['멈춘 앱을', '끝낼 수 있어요'],
  restart: ['맥을 껐다가', '다시 켜요'],
  shutdown: ['맥을 꺼요'],
}

ART['u5-apple-menu'] = (o = {}) => {
  const hl = o.highlight ?? 'about'
  const W = 640
  const H = 400
  let s = wallpaper({ x: 0, y: 0, w: W, h: H, r: 22, tone: 'ocean' })
  s += `<rect x="0" y="0" width="${W}" height="${H}" rx="22" fill="rgba(255,255,255,.18)"/>`
  const mbH = 30
  const mbo = { x: 0, y: 0, w: W, h: mbH, app: 'Finder', clock: '오후 3:30', status: ['wifi', 'control-center'] }
  s += menuBar(mbo)
  const pos = menuBar.positions(mbo)
  s += `<rect x="${R(pos.apple - 15)}" y="3" width="30" height="24" rx="6" fill="rgba(31,35,48,.16)"/>`
  // 펼친 메뉴
  const mx = 10
  const my = mbH + 4
  const mw = 268
  const rowH = 23
  const sepH = 10
  const mh = APPLE_MENU.reduce((a, it) => a + (it === '-' ? sepH : rowH), 12)
  const sh = softShadow({ dy: 8, blur: 12, opacity: 0.22 })
  s += `<defs>${sh.def}</defs><rect x="${mx}" y="${my}" width="${mw}" height="${mh}" rx="12" fill="rgba(250,250,252,.97)" stroke="rgba(31,35,48,.12)" filter="url(#${sh.id})"/>`
  let yy = my + 6
  let hlY = null
  for (const it of APPLE_MENU) {
    if (it === '-') { s += `<path d="M${mx + 12} ${R(yy + sepH / 2)}H${mx + mw - 12}" stroke="rgba(31,35,48,.12)" stroke-width="1.5"/>`; yy += sepH; continue }
    const on = it.id && it.id === hl
    if (on) { s += `<rect x="${mx + 6}" y="${yy}" width="${mw - 12}" height="${rowH}" rx="6" fill="${P.selectBlue}"/>`; hlY = yy + rowH / 2 }
    s += text(it.t, { x: mx + 18, y: yy + rowH / 2, size: 15, weight: on ? 700 : 500, fill: on ? '#fff' : P.ink, anchor: 'start', valign: 'middle' })
    if (it.more) s += icon('chevron-right', { x: mx + mw - 20, y: yy + rowH / 2, size: 14, color: P.inkSoft, sw: 2.6 })
    if (it.keys) it.keys.forEach((k, i) => { s += icon(k, { x: mx + mw - 58 + i * 18, y: yy + rowH / 2, size: 14, color: on ? '#fff' : P.inkSoft, sw: 2.2 }) })
    yy += rowH
  }
  // 설명 카드 + 깜빡이
  const note = APPLE_MENU_NOTE[hl]
  if (note && hlY !== null) {
    const bw = 248
    const bx = 342
    const bh = 26 + note.length * 27
    const by = Math.max(54, Math.min(H - 190, hlY - bh / 2))
    s += `<path d="M${bx} ${R(by + 16)}L${mx + mw + 6} ${R(hlY)}L${bx} ${R(by + bh - 16)}Z" fill="${P.brand}" opacity=".2"/>`
    s += card({ x: bx, y: by, w: bw, h: bh, r: 18, fill: '#fff', stroke: P.brand, sw: 3, lip: 5 })
    s += textLines(note, { x: bx + bw / 2, y: by + 36, size: 19, weight: 800, fill: P.ink, lineHeight: 1.4 })
    s += icon('pointer', { x: mx + 168, y: hlY + 12, size: 28, color: P.ink })
  }
  s += mascot({ x: 572, y: H - 12, size: 70, mood: 'happy' })
  s += pill({ x: 418, y: H - 34, text: '맨 왼쪽 위 사과 = Apple 메뉴', size: 15, fill: 'rgba(255,255,255,.94)', color: P.ink, lip: true })
  s += pill({ x: mx + mw / 2, y: my + mh + 26, text: 'macOS 버전마다 모양이 조금 달라요', size: 14, fill: 'rgba(255,255,255,.85)', color: P.inkSoft })
  const names = { about: '이 Mac에 관하여', settings: '시스템 설정', 'force-quit': '강제 종료', restart: '재시동', shutdown: '시스템 종료' }
  return svg({ w: W, h: H, title: `Apple 메뉴를 펼친 모습 — '${names[hl] ?? '이 Mac에 관하여'}'를 골라요`, body: s })
}

// 이 Mac에 관하여 ────────────────────────────────
ART['u5-about-mac'] = (o = {}) => {
  const chipName = o.chip ?? 'Apple M2'
  const mem = o.memory ?? '8GB'
  const ver = o.macos ?? 'Golden Gate 27.2.1'
  const W = 440
  const H = 392
  let s = ''
  s += macWindow({ x: 14, y: 12, w: W - 28, h: 342, title: '', body: ({ w }) => {
    let b = laptop({ x: w / 2, y: 14, w: 100 })
    b += text('MacBook Air', { x: w / 2, y: 112, size: 26, weight: 900 })
    const rows = [['칩', chipName, 1], ['메모리', mem, 0], ['macOS', ver, 2]]
    rows.forEach(([k, v, n], i) => {
      const ry = 152 + i * 44
      if (n) {
        b += `<rect x="20" y="${ry - 21}" width="${w - 40}" height="42" rx="12" fill="${alpha(P.brand, 0.1)}" stroke="${P.brand}" stroke-width="3"/>`
        b += numberBubble({ x: 20, y: ry, n, r: 13, color: P.brand })
      }
      b += text(k, { x: w * 0.42, y: ry, size: 18, weight: 700, fill: P.inkSoft, anchor: 'end', valign: 'middle' })
      b += text(v, { x: w * 0.42 + 16, y: ry, size: 18, weight: 800, fill: P.ink, anchor: 'start', valign: 'middle', maxWidth: w * 0.58 - 40 })
    })
    b += `<rect x="${w / 2 - 56}" y="272" width="112" height="28" rx="8" fill="#fff" stroke="${P.windowEdge}" stroke-width="1.5"/>`
    b += text('추가 정보…', { x: w / 2, y: 286, size: 14, weight: 600, fill: P.inkSoft, valign: 'middle' })
    return b
  } })
  s += text('맥마다 적힌 글자가 조금씩 달라요', { x: W / 2, y: 380, size: 16, weight: 700, fill: P.inkSoft })
  return svg({ w: W, h: H, title: `'이 Mac에 관하여' 창 모양: ① 칩(${chipName}) ② macOS 이름과 버전(${ver})을 찾아요. 맥마다 글자가 달라요`, body: s })
}

// 비트 = 전구 ────────────────────────────────
ART['u5-bulbs'] = (o = {}) => {
  const W = 640
  if (o.mode === 'one') {
    let s = ''
    s += pill({ x: 320, y: 32, text: '비트 하나 = 전구 하나', size: 20, fill: P.brand, color: '#fff', lip: true })
    for (const [x, lit] of [[190, false], [450, true]]) {
      s += card({ x: x - 110, y: 66, w: 220, h: 228, r: 22, fill: lit ? '#FFFBEA' : '#fff', stroke: lit ? P.warn : P.line, sw: lit ? 3 : 2 })
      s += bulb({ x, y: 156, size: 112, on: lit })
      s += text(lit ? '1' : '0', { x: x - 34, y: 260, size: 48, weight: 900, fill: lit ? P.warnDark : P.inkFaint, mono: true, valign: 'middle' })
      s += text(lit ? '켜짐' : '꺼짐', { x: x + 26, y: 260, size: 24, weight: 800, fill: lit ? P.ink : P.inkSoft, valign: 'middle' })
    }
    s += text('또는', { x: 320, y: 180, size: 18, weight: 800, fill: P.inkSoft, valign: 'middle' })
    return svg({ w: W, h: 312, title: '비트 하나는 전구 하나: 꺼지면 0, 켜지면 1', body: s })
  }
  const bits = String(o.bits ?? '01000001').replace(/[^01]/g, '').slice(0, 8).padEnd(8, '0')
  const ch = o.char ?? 'A'
  let s = ''
  const sx = 46
  const gap = 58
  ;[...bits].forEach((b, i) => {
    const x = sx + i * gap
    const lit = b === '1'
    s += bulb({ x, y: 92, size: 72, on: lit })
    s += `<rect x="${x - 21}" y="150" width="42" height="46" rx="10" fill="${lit ? '#FFF3D6' : '#F3F4F7'}" stroke="${lit ? P.warn : P.line}" stroke-width="2"/>`
    s += text(b, { x, y: 174, size: 28, weight: 900, fill: lit ? P.warnDark : P.inkFaint, mono: true, valign: 'middle' })
  })
  const x1 = sx - 24
  const x2 = sx + 7 * gap + 24
  s += `<path d="M${x1} 208V218Q${x1} 224 ${x1 + 6} 224H${x2 - 6}Q${x2} 224 ${x2} 218V208" fill="none" stroke="${P.brand}" stroke-width="3.5" stroke-linecap="round"/>`
  s += pill({ x: (x1 + x2) / 2, y: 248, text: '8비트 = 1바이트', size: 20, fill: P.brand, color: '#fff', lip: true })
  // 글자 하나
  s += arrow({ from: [x2 + 8, 150], to: [x2 + 44, 150], color: P.inkSoft, width: 4 })
  s += card({ x: 546, y: 96, w: 82, h: 108, r: 18, fill: '#fff', stroke: P.brand, sw: 3, lip: 5 })
  s += text(ch, { x: 587, y: 146, size: 58, weight: 900, fill: P.brandDark, valign: 'middle' })
  s += text('글자 하나', { x: 587, y: 190, size: 14, weight: 800, fill: P.inkSoft, valign: 'middle' })
  s += text('켜짐 = 1, 꺼짐 = 0', { x: 320, y: 296, size: 17, weight: 700, fill: P.inkSoft })
  return svg({ w: W, h: 312, title: `전구 8개(8비트)가 모이면 1바이트: ${bits}는 글자 ${ch}예요`, body: s })
}

// 픽셀 ────────────────────────────────
const HEART = ['011000110', '111101111', '111111111', '111111111', '011111110', '001111100', '000111000', '000010000']

ART['u5-pixels'] = () => {
  const W = 640
  let s = ''
  // 왼쪽: 멀리서 본 그림
  s += text('멀리서 보면', { x: 150, y: 30, size: 19, weight: 800, fill: P.inkSoft })
  s += card({ x: 30, y: 48, w: 240, h: 222, r: 20, fill: '#fff', stroke: P.line })
  const cell = 22
  const px = 150 - (9 * cell) / 2
  const py = 70
  s += pixelArt({ x: px, y: py, cell, pattern: HEART, on: P.bad, off: '#fff', grid: true })
  // 돋보기 (왼쪽 위 4×4)
  const lx = px + cell * 2
  const ly = py + cell * 2
  s += `<circle cx="${lx}" cy="${ly}" r="${R(cell * 2.5)}" fill="${alpha('#fff', 0.15)}" stroke="${P.ink}" stroke-width="5"/>`
  s += `<path d="M${R(lx - cell * 1.8)} ${R(ly + cell * 1.8)}L${R(lx - cell * 3.1)} ${R(ly + cell * 3.1)}" stroke="${P.ink}" stroke-width="9" stroke-linecap="round"/>`
  // 오른쪽: 가까이 본 4×4
  s += text('가까이 보면', { x: 488, y: 30, size: 19, weight: 800, fill: P.inkSoft })
  const zc = 50
  const zx = 488 - zc * 2
  const zy = 58
  s += card({ x: zx - 20, y: 48, w: zc * 4 + 40, h: 222, r: 20, fill: '#fff', stroke: P.brand, sw: 3 })
  const crop = HEART.slice(0, 4).map((r) => r.slice(0, 4))
  s += pixelArt({ x: zx, y: zy + 2, cell: zc, pattern: crop, on: P.bad, off: '#fff', grid: true, numbers: true, numSize: 24 })
  s += arrow({ from: [276, 148], to: [356, 148], color: P.brand, width: 4.5, curve: -20 })
  // 범례
  s += pill({ x: 250, y: 300, text: '0 = 흰색', size: 17, fill: '#fff', color: P.ink, stroke: P.lineStrong })
  s += pill({ x: 390, y: 300, text: '1 = 빨강', size: 17, fill: P.bad, color: '#fff' })
  return svg({ w: W, h: 322, title: '그림은 작은 네모(픽셀)가 모인 것이고, 컴퓨터는 픽셀마다 색을 숫자로 기억해요: 0은 흰색, 1은 빨강', body: s })
}

ART['u5-pixel-grid'] = (o = {}) => {
  const pattern = Array.isArray(o.pattern) && o.pattern.length ? o.pattern.map(String) : ['0001000', '0011100', '0111110', '1111111', '0111110', '0110110', '0110110']
  const reveal = Boolean(o.reveal)
  const color = o.color ?? P.brand
  const cols = Math.max(...pattern.map((r) => r.length))
  const rows = pattern.length
  // 퀴즈 칸(가로 460)에 맞춰 낮고 넓게: 왼쪽에 약속, 오른쪽에 숫자 격자
  const cell = Math.min(36, Math.floor(290 / cols), Math.floor(240 / rows))
  const gw = cols * cell
  const gh = rows * cell
  const W = 460
  const H = gh + 28
  const gx = W - gw - 14
  const gy = 14
  let s = ''
  const lx = (gx - 10) / 2
  s += text('약속', { x: lx, y: H / 2 - 52, size: 18, weight: 800, fill: P.inkSoft, valign: 'middle' })
  s += pill({ x: lx, y: H / 2 - 12, text: '1 = 칠하기', size: 18, fill: color, color: '#fff' })
  s += pill({ x: lx, y: H / 2 + 34, text: '0 = 비우기', size: 18, fill: '#fff', color: P.ink, stroke: P.lineStrong })
  s += `<rect x="${R(gx - 10)}" y="${gy - 10}" width="${R(gw + 20)}" height="${R(gh + 20)}" rx="16" fill="#fff" stroke="${P.line}" stroke-width="2"/>`
  s += pixelArt({
    x: gx, y: gy, cell, pattern, on: reveal ? color : '#fff', off: '#fff', grid: true, numbers: !reveal, numSize: cell * 0.55,
    numFill: (lit) => (lit ? P.ink : P.inkFaint),
  })
  return svg({ w: W, h: R(H), title: reveal ? '숫자대로 칠한 픽셀 그림' : `1은 칠하고 0은 비우는 숫자 격자 (${cols}×${rows})`, body: s })
}

// 글자·그림·소리 = 숫자 ────────────────────────────────
// 소리 물결: t(0~80)에서의 높이(가운데 기준, 위가 +). 그림의 점과 숫자가 같은 값을 쓰도록 한 곳에서 계산해요.
const soundWave = (t) => Math.sin(t / 9) * 24 * (1 - t / 140)
const SOUND_T = [4, 16, 28, 40, 52, 64, 76]
const SOUND_NUMS = SOUND_T.map((t) => Math.max(0, Math.min(9, Math.round(5 + soundWave(t) / 5)))).join(' ')

ART['u5-digital'] = () => {
  const W = 640
  const rowH = 96
  const rows = [
    { kind: '글자', color: C.input, nums: '01000001', note: '글자 A' },
    { kind: '그림', color: P.bad, nums: '011000110', note: '하트 맨 윗줄 픽셀' },
    { kind: '소리', color: P.ok, nums: SOUND_NUMS, note: '점마다 잰 떨림의 크기' },
  ]
  let s = ''
  rows.forEach((r, i) => {
    const y = 12 + i * (rowH + 12)
    const cy = y + rowH / 2
    s += card({ x: 12, y, w: 616, h: rowH, r: 20, fill: '#fff', stroke: P.line, lip: 4 })
    s += pill({ x: 62, y: cy, text: r.kind, size: 19, fill: r.color, color: '#fff' })
    const ix = 172
    if (r.kind === '글자') {
      s += keycap({ x: ix - 30, y: cy - 30, w: 60, h: 58, label: 'A', size: 30 })
    } else if (r.kind === '그림') {
      s += pixelArt({ x: ix - 36, y: cy - 32, cell: 8, pattern: HEART, on: P.bad })
      s += `<rect x="${ix - 39}" y="${cy - 35}" width="78" height="14" rx="3" fill="none" stroke="${P.brand}" stroke-width="2.5"/>`
    } else {
      const wave = (t) => cy - soundWave(t)
      let d = ''
      for (let t = 0; t <= 80; t += 2) d += `${t ? 'L' : 'M'}${R(ix - 40 + t)} ${R(wave(t))}`
      s += `<path d="${d}" fill="none" stroke="${P.ok}" stroke-width="3.5" stroke-linecap="round"/>`
      for (const t of SOUND_T) {
        s += `<path d="M${R(ix - 40 + t)} ${cy}V${R(wave(t))}" stroke="${alpha(P.ok, 0.5)}" stroke-width="2"/><circle cx="${R(ix - 40 + t)}" cy="${R(wave(t))}" r="3.5" fill="${P.okDark}"/>`
      }
    }
    s += arrow({ from: [238, cy], to: [288, cy], color: P.inkSoft, width: 4 })
    s += `<rect x="304" y="${cy - 34}" width="308" height="68" rx="14" fill="${P.termBg}"/>`
    s += text(r.nums, { x: 458, y: cy - 6, size: 28, weight: 800, fill: P.termUser, mono: true, valign: 'middle', maxWidth: 286, ls: r.nums.includes(' ') ? 0 : 2 })
    s += text(r.note, { x: 458, y: cy + 21, size: 16, weight: 700, fill: P.termDim, valign: 'middle' })
  })
  return svg({ w: W, h: 12 + 3 * (rowH + 12) + 4, title: '글자도, 그림도, 소리도 컴퓨터 안에서는 모두 숫자예요: 글자 A는 01000001, 그림은 픽셀 색 숫자, 소리는 떨림의 크기 숫자', body: s })
}

// 크기 사다리 ────────────────────────────────
ART['u5-size-ladder'] = () => {
  const W = 640
  const H = 400
  const base = 386
  const steps = [
    { u: 'B', name: '바이트', ex: '글자 하나', draw: (x, y) => keycap({ x: x - 24, y: y - 24, w: 48, h: 46, label: 'A', size: 24 }) },
    { u: 'KB', name: '킬로바이트', ex: '글 한 쪽', draw: (x, y) => fileIcon({ x, y, size: 58, ext: 'txt' }) },
    { u: 'MB', name: '메가바이트', ex: '사진 한 장', draw: (x, y) => fileIcon({ x, y, size: 58, ext: 'jpg' }) },
    { u: 'GB', name: '기가바이트', ex: '영화 한 편', draw: (x, y) => fileIcon({ x, y, size: 58, ext: 'mp4' }) },
    { u: 'TB', name: '테라바이트', ex: '영화 수백 편', draw: (x, y) => driveIcon({ x, y: y + 4, size: 76 }) },
  ]
  const colors = [LEVEL_COLORS[1], LEVEL_COLORS[2], LEVEL_COLORS[3], LEVEL_COLORS[4], LEVEL_COLORS[5]]
  const bw = 118
  const x0 = (W - bw * 5 - 4 * 4) / 2
  let s = ''
  s += groundShadow({ x: 320, y: base + 4, w: 620, h: 6 })
  steps.forEach((st, i) => {
    const x = x0 + i * (bw + 4)
    const h = 92 + i * 52
    const top = base - h
    s += `<rect x="${R(x)}" y="${R(top + 5)}" width="${bw}" height="${h}" rx="14" fill="${shade(colors[i], -0.28)}"/>`
    s += `<rect x="${R(x)}" y="${R(top)}" width="${bw}" height="${h}" rx="14" fill="${colors[i]}"/>`
    s += text(st.u, { x: x + bw / 2, y: top + 28, size: 34, weight: 900, fill: '#fff', valign: 'middle' })
    s += text(st.name, { x: x + bw / 2, y: top + 55, size: 15, weight: 700, fill: 'rgba(255,255,255,.92)', valign: 'middle', maxWidth: bw - 10 })
    s += text(st.ex, { x: x + bw / 2, y: top + 77, size: 18, weight: 800, fill: '#fff', valign: 'middle', maxWidth: bw - 8 })
    s += st.draw(x + bw / 2, top - 40)
    // ×1000 표시는 계단 모서리(이번 칸 왼쪽 위) 바깥에 둬서 단위 글자(KB·MB…)를 가리지 않게 해요.
    if (i > 0) s += pill({ x: x - 2, y: top - 6, text: '×1000', size: 14, fill: '#fff', color: P.ink, stroke: P.lineStrong })
  })
  s += mascot({ x: 66, y: 178, size: 64, mood: 'wow' })
  s += speechBubble({ x: 112, y: 30, w: 250, text: '한 칸 오르면 약 1000배!', tail: 'left', tailAt: 0.7, size: 19 })
  return svg({ w: W, h: H, title: '크기 사다리: B(글자 하나) → KB(글 한 쪽) → MB(사진 한 장) → GB(영화 한 편) → TB(영화 수백 편), 한 칸마다 약 1000배', body: s })
}

// 저장 공간 ────────────────────────────────
const STORAGE_SEGS = [['응용 프로그램', '#FF5F57', 0.2], ['문서', '#FEBC2E', 0.12], ['사진', '#28C840', 0.16], ['macOS', '#8E8E93', 0.1], ['남은 공간', '#E6E8EE', 0.42]]

function storageBar({ x, y, w, h = 26 }) {
  const id = uid('bar')
  let b = `<defs><clipPath id="${id}"><rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${h}" rx="7"/></clipPath></defs><g clip-path="url(#${id})">`
  let cx = x
  STORAGE_SEGS.forEach(([, c, f]) => { b += `<rect x="${R(cx)}" y="${R(y)}" width="${R(w * f + 0.5)}" height="${h}" fill="${c}"/>`; cx += w * f })
  return b + '</g>'
}

/** 실습 칸(좁은 열)에 맞춘 작은 판: 길 안내 + Macintosh HD 막대만 */
function storageCompact() {
  const W = 440
  const H = 416
  let s = ''
  // 길 안내: 시스템 설정 > 일반 > 저장 공간
  const crumbs = [['시스템 설정', P.inkSoft, '#fff'], ['일반', P.ink, P.warnSoft], ['저장 공간', P.ink, P.warnSoft]]
  const widths = crumbs.map(([t]) => pill.measure({ text: t, size: 17 }).w)
  const total = widths.reduce((a, b) => a + b, 0) + 2 * 26
  let x = W / 2 - total / 2
  crumbs.forEach(([t, ink, fill], i) => {
    s += pill({ x: x + widths[i] / 2, y: 30, text: t, size: 17, fill, color: ink, stroke: i ? P.warn : P.lineStrong, lip: true })
    if (i) s += numberBubble({ x: x + 4, y: 12, n: i, r: 11, color: P.warn, ink: P.ink })
    x += widths[i]
    if (i < 2) { s += icon('chevron-right', { x: x + 13, y: 30, size: 16, color: P.inkFaint, sw: 3 }); x += 26 }
  })
  s += macWindow({ x: 14, y: 66, w: W - 28, h: 296, title: '', bar: 30, body: ({ w }) => {
    let b = icon('chevron-left', { x: 22, y: 24, size: 20, color: P.inkSoft, sw: 2.8 })
    b += text('저장 공간', { x: 38, y: 24, size: 20, weight: 800, anchor: 'start', valign: 'middle' })
    b += `<rect x="16" y="50" width="${w - 32}" height="202" rx="12" fill="#fff" stroke="${P.windowEdge}" stroke-width="1.5"/>`
    b += driveIcon({ x: 52, y: 84, size: 44 })
    b += text('Macintosh HD', { x: 84, y: 84, size: 19, weight: 800, anchor: 'start', valign: 'middle' })
    b += storageBar({ x: 34, y: 112, w: w - 68, h: 28 })
    STORAGE_SEGS.forEach(([t, c], i) => {
      const lx = 38 + (i % 2) * ((w - 68) / 2)
      const ly = 166 + Math.floor(i / 2) * 28
      b += `<circle cx="${R(lx + 7)}" cy="${ly}" r="7.5" fill="${c}"${c === '#E6E8EE' ? ` stroke="${P.inkFaint}" stroke-width="1"` : ''}/>`
      b += text(t, { x: lx + 22, y: ly, size: 16, weight: 600, fill: P.ink, anchor: 'start', valign: 'middle' })
    })
    return b
  } })
  s += text('쓴 공간 · 남은 공간이 GB나 TB로 나와요', { x: W / 2, y: 386, size: 16, weight: 700, fill: P.inkSoft })
  s += text('macOS 버전마다 모양이 조금 달라요', { x: W / 2, y: 409, size: 14, weight: 700, fill: P.inkFaint })
  return svg({ w: W, h: H, title: '시스템 설정 > 일반 > 저장 공간: Macintosh HD 막대에서 쓴 공간과 남은 공간을 봐요', body: s })
}

ART['u5-storage'] = (o = {}) => {
  if (o.compact) return storageCompact()
  const W = 640
  const H = 394
  let s = ''
  s += macWindow({ x: 12, y: 10, w: W - 24, h: 352, title: '', bar: 30, body: ({ w, h }) => {
    const sbw = 176
    let b = `<rect x="0" y="-30" width="${sbw}" height="${h + 30}" fill="${P.sidebar}"/>`
    b += `<path d="M${sbw} -30V${h}" stroke="${P.windowEdge}" stroke-width="1"/>`
    b += `<rect x="12" y="8" width="${sbw - 24}" height="26" rx="8" fill="#E2E5EC"/>` + icon('search', { x: 28, y: 21, size: 15, color: P.inkFaint, sw: 2.6 })
    b += text('검색', { x: 42, y: 21, size: 13, weight: 500, fill: P.inkFaint, anchor: 'start', valign: 'middle' })
    const items = [['wifi', 'Wi-Fi', P.macBlue], ['link', 'Bluetooth', P.macBlue], ['globe', '네트워크', P.macBlue], ['gear', '일반', '#8E8E93', true], ['eye', '화면 모드', '#1F2330'], ['user', '손쉬운 사용', P.macBlue]]
    items.forEach(([g, t, c, sel], i) => {
      const yy = 56 + i * 34
      if (sel) b += `<rect x="8" y="${yy - 15}" width="${sbw - 16}" height="30" rx="7" fill="${P.selectBlue}"/>`
      b += tile({ x: 28, y: yy, size: 21, color: c, glyph: g })
      b += text(t, { x: 46, y: yy, size: 14, weight: sel ? 700 : 500, fill: sel ? '#fff' : P.ink, anchor: 'start', valign: 'middle' })
      if (sel) b += numberBubble({ x: sbw - 24, y: yy, n: 1, r: 11, color: P.warn, ink: P.ink })
    })
    // 오른쪽 내용
    const rx = sbw + 22
    const rw = w - sbw - 44
    b += icon('chevron-left', { x: rx + 6, y: 20, size: 18, color: P.inkSoft, sw: 2.8 })
    b += text('저장 공간', { x: rx + 22, y: 20, size: 18, weight: 800, anchor: 'start', valign: 'middle' })
    b += numberBubble({ x: rx + 22 + textWidth('저장 공간', 18) + 18, y: 20, n: 2, r: 11, color: P.warn, ink: P.ink })
    b += `<rect x="${rx}" y="46" width="${rw}" height="206" rx="12" fill="#fff" stroke="${P.windowEdge}" stroke-width="1.5"/>`
    b += driveIcon({ x: rx + 34, y: 82, size: 40 })
    b += text('Macintosh HD', { x: rx + 62, y: 82, size: 17, weight: 800, anchor: 'start', valign: 'middle' })
    const bx = rx + 18
    const bwid = rw - 36
    b += storageBar({ x: bx, y: 112, w: bwid })
    STORAGE_SEGS.forEach(([t, c], i) => {
      const lx = bx + (i % 3) * (bwid / 3)
      const ly = 166 + Math.floor(i / 3) * 30
      b += `<circle cx="${R(lx + 7)}" cy="${ly}" r="7" fill="${c}"${c === '#E6E8EE' ? ` stroke="${P.inkFaint}" stroke-width="1"` : ''}/>`
      b += text(t, { x: lx + 20, y: ly, size: 16, weight: 600, fill: P.ink, anchor: 'start', valign: 'middle', maxWidth: bwid / 3 - 22 })
    })
    b += text('쓴 공간·남은 공간이 GB나 TB로 나와요', { x: rx + rw / 2, y: 234, size: 15, weight: 700, fill: P.inkSoft, valign: 'middle', maxWidth: rw - 20 })
    return b
  } })
  s += text('시스템 설정 > ① 일반 > ② 저장 공간  (macOS 버전마다 모양이 조금 달라요)', { x: W / 2, y: 386, size: 16, weight: 700, fill: P.inkSoft, maxWidth: W - 20 })
  return svg({ w: W, h: H, title: '시스템 설정의 일반 > 저장 공간 화면 모양: Macintosh HD 막대가 응용 프로그램, 문서, 사진, macOS, 남은 공간으로 나뉘어 보여요', body: s })
}

// 앱이 멈췄어요 ────────────────────────────────
ART['u5-trouble'] = () => {
  const W = 640
  const H = 340
  let s = ''
  s += macWindow({ x: 24, y: 40, w: 368, h: 250, title: '메모', body: ({ w, h }) => {
    let b = ''
    ;[0.9, 0.7, 0.82, 0.5, 0.76].forEach((f, i) => { b += `<rect x="24" y="${22 + i * 26}" width="${R((w - 48) * f)}" height="10" rx="5" fill="${P.paperLine}"/>` })
    b += `<rect x="0" y="0" width="${w}" height="${h}" fill="rgba(31,35,48,.06)"/>`
    return b
  } })
  s += spinner({ x: 214, y: 178, r: 26 })
  s += `<path d="M168 148A56 56 0 0 1 244 128" fill="none" stroke="${P.inkFaint}" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 8"/>`
  s += `<path d="M262 208A56 56 0 0 1 186 228" fill="none" stroke="${P.inkFaint}" stroke-width="3" stroke-linecap="round" stroke-dasharray="2 8"/>`
  s += speechBubble({ x: 404, y: 40, w: 214, text: '앗, 앱이 꽁꽁 얼었어요!', tail: 'bottom', tailAt: 0.62, size: 18 })
  s += mascot({ x: 536, y: 314, size: 112, mood: 'oops' })
  s += text('?', { x: 470, y: 190, size: 34, weight: 900, fill: P.warn })
  s += text('?', { x: 610, y: 176, size: 26, weight: 900, fill: P.warn })
  return svg({ w: W, h: H, title: '앱이 멈춰서 무지개색 동그라미만 빙글빙글 돌고 있어요. 깜빡이가 놀랐어요', body: s })
}

// 문제 해결 6단계 ────────────────────────────────
const TROUBLE = [
  { t: '메시지 읽기', draw: (x, y, c) => icon('eye', { x, y, size: 34, color: c, sw: 2.4 }) },
  { t: '다시 해 보기', draw: (x, y, c) => retryIcon({ x, y, size: 34, color: c }) },
  { t: '앱 끝내기·강제 종료', draw: (x, y, c) => icon('cross', { x, y, size: 30, color: c, sw: 3.2 }) },
  { t: '재시동', draw: (x, y, c) => powerIcon({ x, y, size: 34, color: c }) },
  { t: '업데이트 확인', tag: '보호자와 함께', draw: (x, y, c) => icon('download', { x, y, size: 34, color: c, sw: 2.4 }) },
  { t: '보호자에게 묻기', draw: (x, y, c) => icon('users', { x, y, size: 34, color: c, sw: 2.4 }) },
]
const TROUBLE_COLORS = [C.input, P.brand, P.bad, C.memory, P.ok, P.pink]

ART['u5-trouble-steps'] = (o = {}) => {
  const hl = o.highlight === undefined || o.highlight === null ? null : [].concat(o.highlight).map(Number)
  const W = 640
  const cw = 192
  const ch = 124
  const gx = (W - cw * 3) / 4
  const y1 = 14
  const y2 = y1 + ch + 40
  let s = ''
  const pos = [[0, y1], [1, y1], [2, y1], [2, y2], [1, y2], [0, y2]]
  TROUBLE.forEach((st, i) => {
    const [col, y] = pos[i]
    const x = gx + col * (cw + gx)
    const c = TROUBLE_COLORS[i]
    const active = !hl || hl.includes(i + 1)
    let g = card({ x, y, w: cw, h: ch, r: 20, fill: '#fff', stroke: hl && active ? c : P.line, sw: hl && active ? 3.5 : 2, lip: 5 })
    g += numberBubble({ x: x + 24, y: y + 24, n: i + 1, r: 14, color: c })
    g += `<circle cx="${x + cw / 2}" cy="${y + 46}" r="28" fill="${alpha(c, 0.13)}"/>`
    g += st.draw(x + cw / 2, y + 46, shade(c, -0.1))
    g += text(st.t, { x: x + cw / 2, y: y + 94, size: 17, weight: 800, maxWidth: cw - 16 })
    if (st.tag) g += pill({ x: x + cw / 2, y: y + ch - 4, text: st.tag, size: 13, fill: P.ok, color: '#fff' })
    s += dimIf(!active, g, 0.35)
  })
  // 연결 화살표 (카드 위에 겹쳐요)
  s += stepArrow({ x: gx + cw + gx / 2, y: y1 + ch / 2, r: 13 })
  s += stepArrow({ x: gx * 2 + cw * 2 + gx / 2, y: y1 + ch / 2, r: 13 })
  s += stepArrow({ x: gx * 3 + cw * 2 + cw / 2, y: y1 + ch + 22, dir: 'down', r: 13 })
  s += stepArrow({ x: gx * 2 + cw * 2 + gx / 2, y: y2 + ch / 2, dir: 'left', r: 13 })
  s += stepArrow({ x: gx + cw + gx / 2, y: y2 + ch / 2, dir: 'left', r: 13 })
  return svg({ w: W, h: y2 + ch + 18, title: '컴퓨터가 이상할 때 차근차근: ① 메시지 읽기 ② 다시 해 보기 ③ 앱 끝내기·강제 종료 ④ 재시동 ⑤ 업데이트 확인(보호자와 함께) ⑥ 보호자에게 묻기', body: s })
}

// 강제 종료 ────────────────────────────────
ART['u5-force-quit'] = (o = {}) => {
  const compact = Boolean(o.compact)
  const W = compact ? 440 : 640
  const H = 404
  const mid = W / 2
  let s = ''
  s += comboKeys(['⌥', '⌘', 'esc'], { x: mid, y: 12, h: 60 })
  s += arrow({ from: [mid, 84], to: [mid, 108], color: P.inkFaint, width: 4 })
  s += macWindow({ x: mid - 210, y: 114, w: 420, h: 262, title: '응용 프로그램 강제 종료', titleSize: 16, body: ({ w }) => {
    let b = `<rect x="18" y="14" width="${w - 36}" height="150" rx="6" fill="#fff" stroke="${P.windowEdge}" stroke-width="1.5"/>`
    const apps = [['finder', 'Finder'], ['safari', 'Safari'], ['calculator', '계산기', true], ['notes', '메모']]
    apps.forEach(([k, t, sel], i) => {
      const yy = 20 + i * 35
      if (sel) b += `<rect x="22" y="${yy}" width="${w - 44}" height="33" rx="5" fill="${P.selectBlue}"/>`
      b += appIcon({ x: 44, y: yy + 16.5, size: 24, kind: k })
      b += text(t, { x: 66, y: yy + 16.5, size: 16, weight: sel ? 700 : 500, fill: sel ? '#fff' : P.ink, anchor: 'start', valign: 'middle' })
    })
    b += numberBubble({ x: w - 44, y: 20 + 2 * 35 + 16.5, n: 1, r: 12, color: P.warn, ink: P.ink })
    b += `<rect x="${w - 128}" y="182" width="110" height="32" rx="8" fill="${P.selectBlue}"/>`
    b += text('강제 종료', { x: w - 73, y: 198, size: 16, weight: 700, fill: '#fff', valign: 'middle' })
    b += numberBubble({ x: w - 146, y: 198, n: 2, r: 12, color: P.warn, ink: P.ink })
    b += icon('pointer', { x: w - 34, y: 222, size: 28, color: P.ink })
    return b
  } })
  s += text('macOS 버전마다 모양이 조금 달라요', { x: mid, y: H - 6, size: 14, weight: 700, fill: P.inkFaint })
  return svg({ w: W, h: H, title: 'option + command + esc를 누르면 강제 종료 창이 떠요. ① 멈춘 앱을 고르고 ② 강제 종료 버튼을 눌러요', body: s })
}

// sw_vers ────────────────────────────────
ART['u5-sw-vers'] = (o = {}) => {
  const ver = o.version ?? '27.2.1'
  const W = 440
  const fs = 16
  const lh = fs * 1.55
  // 진짜 출력은 '이름:' 뒤에 탭 두 개라서 값이 모두 24번째 칸에서 시작해요.
  const tab2 = (k) => k + ' '.repeat(24 - k.length)
  const lines = [
    { prompt: true, text: 'sw_vers' },
    `${tab2('ProductName:')}macOS`,
    `${tab2('ProductVersion:')}${ver}`,
    tab2('BuildVersion:'),
    { prompt: true, text: '' },
  ]
  const wx = 12
  const wy = 10
  const ww = W - 24
  const wh = 34 + 16 * 1.6 + lines.length * lh
  let s = terminalWindow({ x: wx, y: wy, w: ww, h: wh, lines, fontSize: fs })
  const rowY = (i) => wy + 34 + 16 + fs * 0.95 + i * lh
  // 빌드 번호는 맥마다 달라서 회색 막대로 가려요
  const cw = fs * 0.6
  s += `<rect x="${R(wx + 16 + cw * 24)}" y="${R(rowY(3) - fs * 0.8)}" width="${R(cw * 6)}" height="${R(fs * 0.9)}" rx="4" fill="#4A4A62"/>`
  // ProductVersion 줄 강조
  s += `<rect x="${wx + 8}" y="${R(rowY(2) - fs * 1.08)}" width="${ww - 16}" height="${R(fs * 1.55)}" rx="7" fill="none" stroke="${P.sun}" stroke-width="3"/>`
  const by = wy + wh + 30
  s += pill({ x: W / 2, y: by, text: '이 줄을 복사해서 붙여 넣어요', size: 17, fill: P.sun, color: P.ink, lip: true })
  s += text('숫자는 맥마다 달라요', { x: W / 2, y: by + 38, size: 15, weight: 700, fill: P.inkFaint })
  return svg({ w: W, h: R(by + 50), title: `터미널에서 sw_vers를 치면 ProductName, ProductVersion(${ver} 같은 숫자), BuildVersion 세 줄이 나와요. ProductVersion 줄을 복사해요`, body: s })
}

// 보스 ────────────────────────────────
ART['u5-boss'] = () => {
  const W = 640
  const H = 360
  let s = `<circle cx="320" cy="200" r="150" fill="${alpha(C.input, 0.1)}"/><circle cx="320" cy="200" r="104" fill="${alpha(C.input, 0.12)}"/>`
  const orbit = [
    [118, 106, (x, y) => chip({ x, y, size: 50, face: true, label: '' })],
    [522, 106, (x, y) => bulb({ x, y: y + 4, size: 62, on: true })],
    [86, 232, (x, y) => driveIcon({ x, y, size: 70 })],
    [554, 232, (x, y) => pixelArt({ x: x - 27, y: y - 24, cell: 6, pattern: HEART, on: P.bad })],
    [178, 318, (x, y) => appIcon({ x, y, size: 46, kind: 'settings' })],
    [462, 318, (x, y) => fileIcon({ x, y, size: 50, ext: 'jpg' })],
  ]
  for (const [x, y, d] of orbit) s += `<circle cx="${x}" cy="${y + 3}" r="40" fill="${P.shadow}"/><circle cx="${x}" cy="${y}" r="40" fill="#fff" stroke="${P.line}" stroke-width="2"/>` + d(x, y)
  s += mascot({ x: 320, y: 318, size: 130, mood: 'cheer' })
  s += pill({ x: 320, y: 36, text: '컴퓨터 박사 시험', size: 24, fill: C.input, color: '#fff', lip: true })
  s += sparkle({ x: 232, y: 112, size: 20, color: P.sun }) + sparkle({ x: 412, y: 128, size: 16, color: P.pink })
  return svg({ w: W, h: H, title: '컴퓨터 박사 시험: 깜빡이 둘레에 칩, 전구, 저장장치, 픽셀 그림, 시스템 설정, 사진 파일이 모여 있어요', body: s })
}

export default ART
