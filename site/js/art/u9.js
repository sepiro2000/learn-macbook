// 유닛 9 전용 그림 (생각하는 법: 알고리즘). 이름은 모두 'u9-'로 시작해요. kit.js 부품으로 그려요 — 안내: docs/ART.md
//
//   u9-board        로봇 판 (grid, robot: {x,y,dir}|false, trail: Program, labels: [[x,y,'A']], legend, bubble, mood, at: 'start'|'end')
//   u9-blocks       블록 프로그램 그림 (program, bug: n, highlight: n, title, compare: [{ label, program }, { label, program }])
//   u9-puzzle       판 + 프로그램 나란히 (grid, program, labels, trail, bug, goal: false) — "어디에 도착할까?" 퀴즈용
//   u9-turns        제자리에서 돌기 (dir: 로봇이 처음 보는 쪽 'N'·'E'·'S'·'W')
//   u9-recipe       라면 끓이기 알고리즘 카드 (wrong: true → 순서가 바뀐 버전)
//   u9-literal      컴퓨터는 시킨 그대로: "잼을 빵에 올려요" → 잼 병째 올린 로봇
//   u9-if           만약 ~라면 갈림길 그림 (scene: 'rain'·'robot')
//   u9-bug          프로그램 속 버그 찾기 (program, bug)
//   u9-debug-steps  디버깅 3단계: 실행 → 따라가기 → 하나만 고치기 (highlight: 1~3)
//   u9-detective    알고리즘 탐정 깜빡이 (보스 미션)
//
// 판·로봇·블록 부품(boardSvg, robotBody, blockGlyph …)은 ui/steps/robot.js 의 움직이는 판도 함께 써요.

import {
  PALETTE as P, R, uid, shade, alpha, textWidth, fitText, wrapText, text, textLines, svg, pill, arrow, icon, speechBubble,
  numberBubble, sparkle, card, mascot, callout, groundShadow,
} from './kit.js'
import { simulate, normalizeGrid, blockType, BLOCK_META, DIR_DEG, turnLeft, turnRight, DIR_KO } from '../widgets/robot.js'

const sc = (k) => R(k * 1000) / 1000
const UNIT = '#9B51E0'

// ───────────────────────────── 판 ─────────────────────────────

/** 한 칸 크기와 판 테두리 (판 좌표계 단위) */
export const CELL = 100
export const BOARD_PAD = 16
const LIP = 7

export const BOARD_COLORS = Object.freeze({
  frame: '#E7E0FA', frameEdge: '#CDBFF3', tileA: '#FFFDF8', tileB: '#F4EFFF',
  goal: '#DDF5EA', goalEdge: '#1FB57A', brick: '#E07B53', brickTop: '#EA916C', brickLip: '#B6532F', mortar: '#F7C2A6',
  star: '#FFD23F', starEdge: '#E0A100', trail: '#8E8EFF', label: UNIT,
})
const BC = BOARD_COLORS

/** 판 전체 크기 (판 좌표계) */
export function boardSize(grid) {
  return { W: grid.w * CELL + BOARD_PAD * 2, H: grid.h * CELL + BOARD_PAD * 2 + LIP }
}

/** 칸 가운데 좌표 (판 좌표계) */
export function cellCenter(x, y) {
  return [BOARD_PAD + x * CELL + CELL / 2, BOARD_PAD + y * CELL + CELL / 2]
}

function brick(cx, cy) {
  const s = CELL - 10
  const x = cx - s / 2
  const y = cy - s / 2
  let g = `<rect x="${R(x)}" y="${R(y + 6)}" width="${s}" height="${s - 6}" rx="14" fill="${BC.brickLip}"/>`
  g += `<rect x="${R(x)}" y="${R(y)}" width="${s}" height="${s - 6}" rx="14" fill="${BC.brick}"/>`
  // 벽돌 줄눈
  const rows = [y + 26, y + 52]
  let d = rows.map((ry) => `M${R(x + 8)} ${R(ry)}H${R(x + s - 8)}`).join('')
  d += `M${R(cx)} ${R(y + 6)}V${R(rows[0])}M${R(cx - 22)} ${R(rows[0])}V${R(rows[1])}M${R(cx + 22)} ${R(rows[0])}V${R(rows[1])}M${R(cx)} ${R(rows[1])}V${R(y + s - 12)}`
  g += `<path d="${d}" stroke="${BC.mortar}" stroke-width="3.5" stroke-linecap="round" fill="none"/>`
  g += `<rect x="${R(x + 8)}" y="${R(y + 6)}" width="20" height="8" rx="4" fill="#fff" opacity=".22"/>`
  return g
}

/** 깃발 (칸 가운데 cx,cy) */
export function flag(cx, cy, { k = 1, wave = false } = {}) {
  let g = `<ellipse cx="0" cy="34" rx="22" ry="6.5" fill="${P.ink}" opacity=".13"/>`
  g += `<rect x="-17" y="-36" width="6" height="71" rx="3" fill="#5B6170"/>`
  g += `<g class="${wave ? 'rb-flag-cloth' : ''}"><path d="M-12 -35Q4 -42 24 -31Q12 -24 26 -12Q6 -19 -12 -10Z" fill="${P.ok}" stroke="${P.okDark}" stroke-width="2.5" stroke-linejoin="round"/>`
  g += `<path d="M2 -29L4.6 -23.6L10.4 -23L6 -19L7.3 -13.3L2 -16.2L-3.3 -13.3L-2 -19L-6.4 -23L-0.6 -23.6Z" fill="#fff" opacity=".9"/></g>`
  g += `<circle cx="-14" cy="-38" r="5" fill="${P.sun}" stroke="#E0A100" stroke-width="2"/>`
  return `<g transform="translate(${R(cx)} ${R(cy)})${k !== 1 ? ` scale(${sc(k)})` : ''}">${g}</g>`
}

/** 5각 별 (가운데 cx,cy, 반지름 r) */
export function starShape(cx, cy, r = 25, { fill = BC.star, edge = BC.starEdge } = {}) {
  const pts = []
  for (let i = 0; i < 10; i++) {
    const a = (-90 + i * 36) * (Math.PI / 180)
    const rr = i % 2 ? r * 0.47 : r
    pts.push(`${R(cx + Math.cos(a) * rr)} ${R(cy + Math.sin(a) * rr)}`)
  }
  return `<path d="M${pts.join('L')}Z" fill="${fill}" stroke="${edge}" stroke-width="3" stroke-linejoin="round"/>` +
    `<path d="M${R(cx - r * 0.28)} ${R(cy - r * 0.18)}L${R(cx - r * 0.1)} ${R(cy - r * 0.42)}" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".75"/>`
}

/**
 * 판 바닥: 테두리 + 칸 + 벽 + 깃발 (+ 이름표 글자). 별은 따로(boardStars) 그려요(움직이는 판에서 하나씩 없애려고).
 * @param {object} grid
 * @param {{ labels?: Array<[number, number, string]>, highlight?: Array<[number, number]>, wave?: boolean, goal?: boolean }} o
 *   goal: false면 깃발을 안 그려요(“어디에 멈출까?” 퀴즈에서 헷갈리지 않게)
 */
export function boardBase(grid, o = {}) {
  const g = normalizeGrid(grid)
  const { W } = boardSize(g)
  const inner = g.h * CELL + BOARD_PAD * 2
  let s = `<rect x="0" y="${LIP}" width="${W}" height="${inner}" rx="26" fill="${alpha(P.ink, 0.1)}"/>`
  s += `<rect x="0" y="0" width="${W}" height="${inner}" rx="26" fill="${BC.frame}" stroke="${BC.frameEdge}" stroke-width="3"/>`
  const hi = new Set((o.highlight ?? []).map(([x, y]) => `${x},${y}`))
  for (let y = 0; y < g.h; y++) {
    for (let x = 0; x < g.w; x++) {
      const px = BOARD_PAD + x * CELL
      const py = BOARD_PAD + y * CELL
      const isGoal = o.goal !== false && x === g.goal.x && y === g.goal.y
      if (g.walls.has(`${x},${y}`)) {
        s += `<rect x="${px + 4}" y="${py + 4}" width="${CELL - 8}" height="${CELL - 8}" rx="14" fill="${(x + y) % 2 ? BC.tileB : BC.tileA}" opacity=".55"/>`
        continue
      }
      const fill = isGoal ? BC.goal : (x + y) % 2 ? BC.tileB : BC.tileA
      const stroke = isGoal ? ` stroke="${BC.goalEdge}" stroke-width="3" stroke-dasharray="8 7"` : hi.has(`${x},${y}`) ? ` stroke="${P.warn}" stroke-width="5"` : ''
      s += `<rect x="${px + 4}" y="${py + 4}" width="${CELL - 8}" height="${CELL - 8}" rx="14" fill="${fill}"${stroke}/>`
    }
  }
  for (const k of g.walls) {
    const [x, y] = k.split(',').map(Number)
    s += brick(...cellCenter(x, y))
  }
  if (o.goal !== false) s += flag(...cellCenter(g.goal.x, g.goal.y), { wave: o.wave })
  for (const [x, y, label] of o.labels ?? []) {
    const [cx, cy] = cellCenter(x, y)
    s += `<circle cx="${cx}" cy="${cy + 3}" r="27" fill="${shade(BC.label, -0.3)}"/><circle cx="${cx}" cy="${cy}" r="27" fill="${BC.label}"/>`
    s += text(label, { x: cx, y: cy, size: 32, weight: 900, fill: '#fff', valign: 'middle' })
  }
  return s
}

/** 별들. 움직이는 판에서 찾으려고 data-star="x,y"를 붙여요 */
export function boardStars(grid) {
  return (grid.stars ?? []).map(([x, y]) => `<g class="rb-star" data-star="${x},${y}">${starShape(...cellCenter(x, y), 26)}</g>`).join('')
}

/** 지나간 길(점선). program을 실제로 실행해서 그려요 */
export function trailPath(grid, program, { color = BC.trail, width = 7 } = {}) {
  const r = simulate(grid, program)
  const pts = r.path.filter((p) => p.act === 'start' || p.act === 'forward').map((p) => cellCenter(p.x, p.y))
  if (pts.length < 2) return ''
  const d = pts.map(([x, y], i) => `${i ? 'L' : 'M'}${R(x)} ${R(y)}`).join('')
  return `<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round" stroke-dasharray="2 14" opacity=".9"/>`
}

// ───────────────────────────── 로봇 (깜빡봇) ─────────────────────────────

/**
 * 위에서 내려다본 로봇. (0,0)이 가운데, 위쪽(N)을 봐요. 한 칸(100) 안에 쏙 들어가요.
 * 앞쪽에 얼굴 화면과 노란 꺾쇠(보는 쪽)가 있어서 돌면 방향이 바로 보여요.
 * @param {{ mood?: 'happy'|'oops'|'cheer', all?: boolean }} o all=true면 표정 3개를 모두 넣고 CSS로 하나만 보여 줘요(움직이는 판)
 */
export function robotBody({ mood = 'happy', all = false } = {}) {
  const id = uid('bot')
  const eye = '#74F0FF'
  let s = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0.4" y2="1"><stop offset="0" stop-color="#9090FF"/><stop offset="1" stop-color="#5252E6"/></linearGradient></defs>`
  // 바퀴
  for (const wx of [-44, 31]) {
    s += `<rect x="${wx}" y="-27" width="13" height="54" rx="6.5" fill="#2E3245"/>`
    s += `<path d="M${wx + 2.5} -17H${wx + 10.5}M${wx + 2.5} -6H${wx + 10.5}M${wx + 2.5} 5H${wx + 10.5}M${wx + 2.5} 16H${wx + 10.5}" stroke="#555B75" stroke-width="2.6" stroke-linecap="round"/>`
  }
  // 보는 쪽 꺾쇠
  s += `<path class="rb-nose" d="M-12 -43L0 -54L12 -43" fill="none" stroke="${P.warn}" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>`
  // 몸통
  s += `<rect x="-34" y="-37" width="68" height="70" rx="22" fill="#3D3DC8"/>`
  s += `<rect x="-31" y="-34" width="62" height="64" rx="19" fill="url(#${id})"/>`
  s += `<rect x="-26" y="-30" width="15" height="21" rx="7.5" fill="#fff" opacity=".2"/>`
  // 얼굴 화면
  s += `<rect x="-24" y="-30" width="48" height="31" rx="11" fill="#1E2142"/>`
  const faces = {
    happy: `<g class="rb-eyes"><ellipse cx="-10" cy="-16" rx="5.6" ry="7.2" fill="${eye}"/><ellipse cx="10" cy="-16" rx="5.6" ry="7.2" fill="${eye}"/>` +
      `<circle cx="-8" cy="-19" r="1.9" fill="#fff"/><circle cx="12" cy="-19" r="1.9" fill="#fff"/></g>` +
      `<path d="M-6 -6.5Q0 -2 6 -6.5" fill="none" stroke="${eye}" stroke-width="2.6" stroke-linecap="round"/>`,
    oops: `<path d="M-15 -21L-6 -16L-15 -11M15 -21L6 -16L15 -11" fill="none" stroke="${eye}" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>` +
      `<path d="M-7 -5Q-3.5 -8 0 -5Q3.5 -2 7 -5" fill="none" stroke="${eye}" stroke-width="2.6" stroke-linecap="round"/>`,
    cheer: `<path d="M-15 -13Q-10 -22 -5 -13M5 -13Q10 -22 15 -13" fill="none" stroke="${eye}" stroke-width="3.2" stroke-linecap="round"/>` +
      `<path d="M-7 -8Q0 0 7 -8Z" fill="${eye}"/>`,
  }
  if (all) {
    for (const [k, v] of Object.entries(faces)) s += `<g class="rb-face rb-face-${k}">${v}</g>`
  } else s += faces[mood] ?? faces.happy
  s += `<ellipse cx="-17" cy="-5" rx="4" ry="2.6" fill="#FF8FB8" opacity=".55"/><ellipse cx="17" cy="-5" rx="4" ry="2.6" fill="#FF8FB8" opacity=".55"/>`
  // 위에서 본 안테나 불빛 + 뒤쪽 통풍구
  s += `<circle cx="0" cy="15" r="11" fill="${P.pink}" opacity=".25" class="rb-led-glow"/>`
  s += `<circle cx="0" cy="15" r="6.5" fill="${P.pink}" stroke="#D94A85" stroke-width="2"/><circle cx="-2" cy="13" r="2" fill="#fff" opacity=".8"/>`
  s += `<path d="M-13 25H-5M5 25H13" stroke="#3D3DC8" stroke-width="3.2" stroke-linecap="round" opacity=".7"/>`
  return s
}

/** 판 위 한 칸에 로봇 놓기 (그림용) */
export function robotAt(x, y, dir = 'E', { mood = 'happy', k = 1 } = {}) {
  const [cx, cy] = cellCenter(x, y)
  return `<g transform="translate(${R(cx)} ${R(cy)})${k !== 1 ? ` scale(${sc(k)})` : ''}">${robotShadow()}<g transform="rotate(${DIR_DEG[dir] ?? 90})">${robotBody({ mood })}</g></g>`
}

/** 로봇 그림자 (돌지 않는 화면 기준). (0,0) = 칸 가운데 */
export function robotShadow() {
  return `<ellipse cx="0" cy="10" rx="35" ry="33" fill="${P.ink}" opacity=".13"/>`
}

/**
 * 앞에서 본 깜빡봇 (이야기 장면용). x = 가운데, y = 바퀴 아래 땅, size = 높이.
 */
export function robotFront({ x = 0, y = 0, size = 150, mood = 'happy', wave = false } = {}) {
  const k = size / 150
  const id = uid('botf')
  const eye = '#74F0FF'
  let g = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0.35" y2="1"><stop offset="0" stop-color="#9090FF"/><stop offset="1" stop-color="#5050E4"/></linearGradient></defs>`
  g += groundShadow({ x: 0, y: -2, w: 104, opacity: 0.14 })
  // 바퀴
  g += `<rect x="-50" y="-30" width="26" height="30" rx="10" fill="#2E3245"/><rect x="24" y="-30" width="26" height="30" rx="10" fill="#2E3245"/>`
  g += `<circle cx="-37" cy="-15" r="5" fill="#6A7090"/><circle cx="37" cy="-15" r="5" fill="#6A7090"/>`
  // 안테나
  g += `<path d="M0 -128V-146" stroke="#8C90A0" stroke-width="5" stroke-linecap="round"/><circle cx="0" cy="-150" r="8" fill="${P.pink}" stroke="#D94A85" stroke-width="2"/>`
  // 팔
  const armR = wave ? `<path d="M46 -78Q72 -92 70 -118" fill="none" stroke="#4646DC" stroke-width="11" stroke-linecap="round"/><circle cx="70" cy="-121" r="9" fill="#B9C3D9"/>`
    : `<path d="M46 -70Q66 -62 66 -44" fill="none" stroke="#4646DC" stroke-width="11" stroke-linecap="round"/><circle cx="66" cy="-41" r="9" fill="#B9C3D9"/>`
  g += `<path d="M-46 -70Q-66 -62 -66 -44" fill="none" stroke="#4646DC" stroke-width="11" stroke-linecap="round"/><circle cx="-66" cy="-41" r="9" fill="#B9C3D9"/>${armR}`
  // 몸
  g += `<rect x="-50" y="-128" width="100" height="104" rx="30" fill="#3D3DC8"/>`
  g += `<rect x="-50" y="-132" width="100" height="104" rx="30" fill="url(#${id})"/>`
  g += `<rect x="-42" y="-124" width="22" height="34" rx="11" fill="#fff" opacity=".18"/>`
  g += `<rect x="-36" y="-118" width="72" height="48" rx="15" fill="#1E2142"/>`
  if (mood === 'oops') {
    g += `<path d="M-22 -103L-10 -96L-22 -89M22 -103L10 -96L22 -89" fill="none" stroke="${eye}" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"/>`
    g += `<path d="M-9 -80Q-4.5 -84 0 -80Q4.5 -76 9 -80" fill="none" stroke="${eye}" stroke-width="3.4" stroke-linecap="round"/>`
  } else if (mood === 'cheer') {
    g += `<path d="M-22 -92Q-15 -104 -8 -92M8 -92Q15 -104 22 -92" fill="none" stroke="${eye}" stroke-width="4" stroke-linecap="round"/>`
    g += `<path d="M-10 -85Q0 -74 10 -85Z" fill="${eye}"/>`
  } else {
    g += `<ellipse cx="-14" cy="-96" rx="7.5" ry="9.5" fill="${eye}"/><ellipse cx="14" cy="-96" rx="7.5" ry="9.5" fill="${eye}"/>`
    g += `<circle cx="-11" cy="-100" r="2.6" fill="#fff"/><circle cx="17" cy="-100" r="2.6" fill="#fff"/>`
    g += `<path d="M-8 -81Q0 -75 8 -81" fill="none" stroke="${eye}" stroke-width="3.4" stroke-linecap="round"/>`
  }
  g += `<ellipse cx="-30" cy="-60" rx="6" ry="4" fill="#FF8FB8" opacity=".55"/><ellipse cx="30" cy="-60" rx="6" ry="4" fill="#FF8FB8" opacity=".55"/>`
  // 배의 프롬프트 무늬 (깜빡이와 한 식구)
  g += `<path d="M-12 -56L-4 -50L-12 -44M2 -44H14" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round" stroke-linejoin="round" opacity=".6"/>`
  return `<g transform="translate(${R(x)} ${R(y)}) scale(${sc(k)})">${g}</g>`
}

// ───────────────────────────── 블록 ─────────────────────────────

/** 블록 기호 (24×24 격자 선 그림) */
export const BLOCK_GLYPHS = Object.freeze({
  forward: 'M12 19.5V5 M6 10.5L12 4.5L18 10.5',
  left: 'M16.5 20V12.5A5 5 0 0 0 11.5 7.5H5.5 M9.5 3.5L5.5 7.5L9.5 11.5',
  right: 'M7.5 20V12.5A5 5 0 0 1 12.5 7.5H18.5 M14.5 3.5L18.5 7.5L14.5 11.5',
  repeat: 'M4.5 11.5A7.5 7.5 0 0 1 17.6 7 M18.5 3V7.5H14 M19.5 12.5A7.5 7.5 0 0 1 6.4 17 M5.5 21V16.5H10',
  'if-wall': 'M12 2.8L21.2 12L12 21.2L2.8 12Z M9.7 10A2.4 2.4 0 1 1 13.3 12.1C12.5 12.6 12 13.1 12 14 M12 16.9V17',
})

/** 블록 기호 그리기. x,y = 가운데 */
export function blockGlyph(type, { x = 0, y = 0, size = 24, color = '#fff', sw = 2.6 } = {}) {
  const d = BLOCK_GLYPHS[type]
  if (!d) return ''
  const s = size / 24
  return `<g transform="translate(${R(x - size / 2)} ${R(y - size / 2)}) scale(${sc(s)})" fill="none" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></g>`
}

const BH = 48 // 블록 높이
const SPINE = 22 // 반복·조건 블록 왼쪽 기둥
const FOOT = 18 // 아래 마감
const MID = 40 // '아니면' 줄
const GAP = 8 // 블록 사이

function blockBar({ x, y, w, h = BH, type, label, n, mark, num = null, numCircle = true }) {
  const m = BLOCK_META[type]
  let s = `<rect x="${R(x)}" y="${R(y + 4)}" width="${R(w)}" height="${h}" rx="13" fill="${m.edge}"/>`
  s += `<rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${h}" rx="13" fill="${m.color}"/>`
  let cx = x + 16
  if (num !== null && numCircle) {
    s += `<circle cx="${R(cx + 4)}" cy="${R(y + h / 2)}" r="12.5" fill="#fff" opacity=".95"/>`
    s += text(String(num), { x: cx + 4, y: y + h / 2, size: 15, weight: 900, fill: m.edge, valign: 'middle' })
    cx += 26
  }
  s += blockGlyph(type, { x: cx + 12, y: y + h / 2, size: 24 })
  cx += 30
  if (type === 'repeat') {
    const box = 34
    s += `<rect x="${R(cx)}" y="${R(y + (h - 30) / 2)}" width="${box}" height="30" rx="9" fill="#fff"/>`
    s += text(String(n ?? '?'), { x: cx + box / 2, y: y + h / 2, size: 19, weight: 900, fill: m.edge, valign: 'middle' })
    cx += box + 7
  }
  const avail = x + w - cx - (mark ? 40 : 12)
  s += text(label, { x: cx, y: y + h / 2, size: 19, weight: 800, fill: '#fff', anchor: 'start', valign: 'middle', maxWidth: avail, minSize: 13 })
  return s
}

function ladybug(cx, cy, k = 1) {
  let g = `<ellipse cx="0" cy="2" rx="15" ry="14" fill="${P.ink}" opacity=".15"/>`
  g += `<circle cx="0" cy="-11" r="7" fill="${P.ink}"/>`
  g += `<path d="M-4 -16L-8 -23M4 -16L8 -23" stroke="${P.ink}" stroke-width="2" stroke-linecap="round"/>`
  g += `<ellipse cx="0" cy="0" rx="13" ry="13.5" fill="#F0506E" stroke="${P.ink}" stroke-width="2"/>`
  g += `<path d="M0 -13V13" stroke="${P.ink}" stroke-width="2"/>`
  g += `<circle cx="-6" cy="-4" r="2.8" fill="${P.ink}"/><circle cx="6" cy="-4" r="2.8" fill="${P.ink}"/><circle cx="-5" cy="6" r="2.4" fill="${P.ink}"/><circle cx="5" cy="6" r="2.4" fill="${P.ink}"/>`
  g += `<circle cx="-2.5" cy="-12.5" r="1.6" fill="#fff"/><circle cx="2.5" cy="-12.5" r="1.6" fill="#fff"/>`
  return `<g transform="translate(${R(cx)} ${R(cy)}) scale(${sc(k)})">${g}</g>`
}

/** 블록 줄 높이 재기 */
function stackHeight(list) {
  let h = 0
  for (const node of list ?? []) {
    h += nodeHeight(node) + GAP
  }
  return h ? h - GAP : 0
}
function nodeHeight(node) {
  const t = blockType(node)
  if (t === 'repeat') return BH + GAP + Math.max(stackHeight(node.body), 24) + GAP + FOOT
  if (t === 'if-wall') return BH + GAP + Math.max(stackHeight(node.ifWall), 24) + GAP + MID + GAP + Math.max(stackHeight(node.else), 24) + GAP + FOOT
  return BH
}

/**
 * 블록 프로그램 그리기 (위에서 아래로). 번호는 위에서부터 1, 2, 3 … (반복·조건 머리도 하나로 세요).
 * @returns {{ svg: string, h: number }}
 */
export function drawStack(program, { x = 0, y = 0, w = 300, numbered = true, bug = null, highlight = null } = {}) {
  let counter = 0
  const marks = []
  function draw(list, x0, y0, w0) {
    let s = ''
    let yy = y0
    for (const node of list ?? []) {
      const t = blockType(node)
      counter += 1
      const num = numbered ? counter : null
      const mine = counter
      const m = BLOCK_META[t]
      if (!m) continue
      if (t === 'repeat' || t === 'if-wall') {
        const h = nodeHeight(node)
        // C 모양: 기둥 + 아래 마감 (그림자 먼저)
        s += `<rect x="${R(x0)}" y="${R(yy + 4)}" width="${SPINE + 8}" height="${R(h - 4)}" rx="12" fill="${m.edge}"/>`
        s += `<rect x="${R(x0)}" y="${R(yy + h - FOOT + 4)}" width="${R(Math.min(w0, 150))}" height="${FOOT}" rx="9" fill="${m.edge}"/>`
        s += `<rect x="${R(x0)}" y="${R(yy)}" width="${SPINE + 8}" height="${R(h - 4)}" rx="12" fill="${m.color}"/>`
        s += `<rect x="${R(x0)}" y="${R(yy + h - FOOT)}" width="${R(Math.min(w0, 150))}" height="${FOOT}" rx="9" fill="${m.color}"/>`
        s += blockBar({ x: x0, y: yy, w: w0, type: t, label: t === 'repeat' ? m.label : m.label, n: node.repeat, num, mark: bug === mine })
        const ix = x0 + SPINE + 8
        const iw = w0 - SPINE - 8
        let iy = yy + BH + GAP
        const first = t === 'repeat' ? node.body : node.ifWall
        const fh = Math.max(stackHeight(first), 24)
        if (!(first ?? []).length) s += `<rect x="${R(ix + 4)}" y="${R(iy)}" width="${R(iw - 8)}" height="24" rx="8" fill="none" stroke="${m.color}" stroke-width="2" stroke-dasharray="5 5" opacity=".6"/>`
        s += draw(first, ix, iy, iw)
        iy += fh + GAP
        if (t === 'if-wall') {
          // '아니면' 줄
          s += `<rect x="${R(x0)}" y="${R(iy + 4)}" width="${R(Math.min(w0, 170))}" height="${MID}" rx="11" fill="${m.edge}"/>`
          s += `<rect x="${R(x0)}" y="${R(iy)}" width="${R(Math.min(w0, 170))}" height="${MID}" rx="11" fill="${m.color}"/>`
          s += text(m.elseLabel, { x: x0 + 18, y: iy + MID / 2, size: 18, weight: 800, fill: '#fff', anchor: 'start', valign: 'middle' })
          iy += MID + GAP
          const eh = Math.max(stackHeight(node.else), 24)
          if (!(node.else ?? []).length) s += `<rect x="${R(ix + 4)}" y="${R(iy)}" width="${R(iw - 8)}" height="24" rx="8" fill="none" stroke="${m.color}" stroke-width="2" stroke-dasharray="5 5" opacity=".6"/>`
          s += draw(node.else, ix, iy, iw)
          iy += eh + GAP
        }
        if (bug === mine || highlight === mine) marks.push({ x: x0, y: yy, w: w0, h: BH, kind: bug === mine ? 'bug' : 'hi' })
        yy += h + GAP
      } else {
        s += blockBar({ x: x0, y: yy, w: w0, type: t, label: m.label, num, mark: bug === mine })
        if (bug === mine || highlight === mine) marks.push({ x: x0, y: yy, w: w0, h: BH, kind: bug === mine ? 'bug' : 'hi' })
        yy += BH + GAP
      }
    }
    return s
  }
  let s = draw(program, x, y, w)
  for (const mk of marks) {
    const c = mk.kind === 'bug' ? P.bad : P.warn
    s += `<rect x="${R(mk.x - 5)}" y="${R(mk.y - 5)}" width="${R(mk.w + 10)}" height="${R(mk.h + 14)}" rx="16" fill="none" stroke="${c}" stroke-width="4"${mk.kind === 'bug' ? ' stroke-dasharray="9 6"' : ''}/>`
    if (mk.kind === 'bug') s += ladybug(mk.x + mk.w - 20, mk.y + mk.h / 2, 1.05)
  }
  return { svg: s, h: stackHeight(program) + 4 }
}

// ───────────────────────────── 이름 붙은 그림 ─────────────────────────────

const DEMO_GRID = { w: 5, h: 3, walls: [[2, 0], [2, 1]], start: { x: 0, y: 1, dir: 'E' }, goal: { x: 4, y: 0 }, stars: [[1, 2]] }

/** 판 그림을 (x,y)에 폭 maxW·높이 maxH 안으로 맞춰 넣기 → { svg, w, h, k, ox, oy } */
function placeBoard(grid, { x = 0, y = 0, maxW = 600, maxH = 360, robot, trail, labels, highlight, goal, mood = 'happy', at = 'start' } = {}) {
  const g = normalizeGrid(grid)
  const { W, H } = boardSize(g)
  const k = Math.min(maxW / W, maxH / H)
  let inner = boardBase(grid, { labels, highlight, goal })
  if (trail) inner += trailPath(grid, trail)
  if (at === 'end' && trail) {
    // 끝난 모습: 지나가며 주운 별은 빼고 그려요
    const got = new Set(simulate(grid, trail).path.filter((p) => p.star).map((p) => `${p.x},${p.y}`))
    inner += boardStars({ ...grid, stars: (grid.stars ?? []).filter(([sx, sy]) => !got.has(`${sx},${sy}`)) })
  } else inner += boardStars(grid)
  if (robot !== false) {
    let pos = robot ?? g.start
    if (at === 'end' && trail) pos = simulate(grid, trail).end
    inner += robotAt(pos.x, pos.y, pos.dir ?? 'E', { mood })
  }
  const w = W * k
  const h = H * k
  return { svg: `<g transform="translate(${R(x)} ${R(y)}) scale(${sc(k)})">${inner}</g>`, w, h, k, ox: x, oy: y }
}

const ART = {}

/** 판 옆 그림 설명(범례): 로봇·깃발·벽·별을 작은 그림 + 큰 글자로 */
function boardLegend(g, { x, y, w, h }) {
  const rows = [
    { ico: (cx, cy) => `<g transform="translate(${R(cx)} ${R(cy)}) scale(.46)">${robotShadow()}<g transform="rotate(90)">${robotBody()}</g></g>`, t: '깜빡봇 (로봇)' },
    { ico: (cx, cy) => flag(cx + 3, cy + 2, { k: 0.56 }), t: '깃발: 도착할 곳' },
  ]
  if (g.walls.size) rows.push({ ico: (cx, cy) => `<g transform="translate(${R(cx)} ${R(cy)}) scale(.46)">${brick(0, 0)}</g>`, t: '벽: 못 지나가요' })
  if (g.stars.length) rows.push({ ico: (cx, cy) => starShape(cx, cy, 19), t: '별: 모두 주워요' })
  let s = card({ x, y, w, h, r: 20, fill: '#fff', stroke: BC.frameEdge, lip: 4 })
  const gap = h / rows.length
  rows.forEach((r, i) => {
    const cy = y + gap * (i + 0.5)
    s += r.ico(x + 36, cy)
    s += text(r.t, { x: x + 68, y: cy, size: 20, weight: 800, anchor: 'start', valign: 'middle', maxWidth: w - 78, minSize: 15 })
    if (i < rows.length - 1) s += `<path d="M${R(x + 14)} ${R(y + gap * (i + 1))}H${R(x + w - 14)}" stroke="${P.line}" stroke-width="2" stroke-dasharray="3 6"/>`
  })
  return s
}

ART['u9-board'] = (o = {}) => {
  const grid = o.grid ?? DEMO_GRID
  const legend = o.legend ?? !o.grid
  const g = normalizeGrid(grid)
  const { W, H } = boardSize(g)
  if (legend && !o.bubble) {
    // 판은 왼쪽, 설명은 오른쪽 (가로로 넓은 그림이라 좁은 화면에서도 글자가 커요)
    const LW = 218
    const k = Math.min((640 - LW - 36) / W, 266 / H)
    const bw = W * k
    const bh = H * k
    const ch = Math.max(bh, 236)
    const board = placeBoard(grid, { x: 12, y: 12 + (ch - bh) / 2, maxW: bw, maxH: bh, robot: o.robot, trail: o.trail, labels: o.labels, highlight: o.highlight, goal: o.goal, mood: o.mood, at: o.at })
    const b = board.svg + boardLegend(g, { x: 640 - LW - 10, y: 12 + (ch - 236) / 2, w: LW, h: 236 })
    const pos = o.robot && o.robot !== false ? o.robot : g.start
    const title = o.title ?? `로봇 판: 로봇 깜빡봇이 ${DIR_KO[pos.dir ?? 'E']}을 보고 있어요. 깃발은 도착할 곳, 벽은 못 지나가는 칸, 별은 지나가면 줍는 것이에요`
    return svg({ w: 640, h: R(ch + 30), title, body: b })
  }
  const top = o.bubble ? 96 : legend ? 64 : 12
  const side = legend ? 20 : 12
  const maxW = 640 - side * 2
  const k = Math.min(maxW / W, (o.maxH ?? 340) / H)
  const bw = W * k
  const bh = H * k
  const bx = (640 - bw) / 2
  const by = top
  const board = placeBoard(grid, { x: bx, y: by, maxW: bw, maxH: bh, robot: o.robot, trail: o.trail, labels: o.labels, highlight: o.highlight, goal: o.goal, mood: o.mood, at: o.at })
  let b = board.svg
  const cell = (x, y) => {
    const [cx, cy] = cellCenter(x, y)
    return [bx + cx * k, by + cy * k]
  }
  const pos = o.robot && o.robot !== false ? o.robot : g.start
  if (legend) {
    const [rx, ry] = cell(pos.x, pos.y)
    b += callout({ x: Math.max(70, rx - 10), y: 26, text: '로봇 깜빡봇', to: [rx, ry - 44 * k] })
    const [gx, gy] = cell(g.goal.x, g.goal.y)
    b += callout({ x: Math.min(570, gx), y: 26, text: '깃발 (도착)', to: [gx, gy - 40 * k], active: true })
    const wall = [...g.walls][0]
    if (wall) {
      const [wx, wy] = cell(...wall.split(',').map(Number))
      b += callout({ x: wx, y: by + bh + 26, text: '벽', to: [wx, wy + 36 * k] })
    }
    if (g.stars.length) {
      const [sx, sy] = cell(...g.stars[0])
      b += callout({ x: sx - 70, y: by + bh + 26, text: '별', to: [sx - 20 * k, sy + 22 * k] })
    }
  }
  if (o.bubble) {
    const [rx, ry] = cell(pos.x, pos.y)
    const bwid = Math.min(360, textWidth(o.bubble, 18) + 44)
    const left = Math.max(10, Math.min(630 - bwid, rx - bwid * 0.25))
    b += speechBubble({ x: left, y: 12, w: bwid, text: o.bubble, tail: 'bottom', tailAt: Math.max(0.1, Math.min(0.9, (rx - left) / bwid)), size: 18 })
    void ry
  }
  const h = by + bh + (legend ? 56 : 12)
  const title = o.title ?? `로봇 판: 로봇이 ${DIR_KO[pos.dir ?? 'E']}을 보고 있고, 깃발까지 길을 찾아야 해요`
  return svg({ w: 640, h: R(h), title, body: b })
}

ART['u9-blocks'] = (o = {}) => {
  if (Array.isArray(o.compare) && o.compare.length === 2) {
    let b = ''
    const colW = 280
    let maxH = 0
    const parts = o.compare.map((c, i) => {
      const x = i ? 340 : 20
      const st = drawStack(c.program ?? [], { x, y: 66, w: colW, numbered: c.numbered ?? false })
      maxH = Math.max(maxH, st.h)
      return { ...c, x, st }
    })
    for (const [i, p] of parts.entries()) {
      b += pill({ x: p.x + colW / 2, y: 28, text: p.label ?? '', size: 18, fill: i ? P.okSoft : P.bgDeep, color: i ? P.okDark : P.ink, stroke: i ? P.ok : P.lineStrong })
      b += p.st.svg
    }
    b += `<path d="M320 60V${R(66 + maxH)}" stroke="${P.lineStrong}" stroke-width="3" stroke-dasharray="4 8" stroke-linecap="round"/>`
    const title = o.title ?? `두 프로그램 비교: ${o.compare.map((c) => c.label).join(' / ')}`
    return svg({ w: 640, h: R(66 + maxH + 22), title, body: b })
  }
  const program = o.program ?? ['forward', { repeat: 3, body: ['forward', 'right'] }, 'forward']
  const w = o.w ?? 400
  const top = o.label ? 58 : 16
  const st = drawStack(program, { x: (640 - w) / 2, y: top, w, bug: o.bug ?? null, highlight: o.highlight ?? null, numbered: o.numbered ?? true })
  let b = ''
  if (o.label) b += pill({ x: 320, y: 26, text: o.label, size: 18, fill: P.brandSoft, color: P.brandDark })
  b += st.svg
  const title = o.title ?? `블록 프로그램: ${program.length}줄`
  return svg({ w: 640, h: R(top + st.h + 20), title, body: b })
}

ART['u9-puzzle'] = (o = {}) => {
  const grid = o.grid ?? DEMO_GRID
  const program = o.program ?? ['forward', 'left', 'forward']
  const stH = drawStack(program, { w: 268 }).h
  const H = Math.max(300, stH + 40)
  const { W, H: BHt } = boardSize(normalizeGrid(grid))
  const k = Math.min(320 / W, (H - 20) / BHt)
  const board = placeBoard(grid, { x: 16 + (320 - W * k) / 2, y: (H - BHt * k) / 2, maxW: 320, maxH: H - 20, robot: o.robot, trail: o.trail, labels: o.labels, highlight: o.highlight, goal: o.goal, mood: o.mood })
  const st = drawStack(program, { x: 356, y: Math.max(20, (H - stH) / 2), w: 268, bug: o.bug ?? null, highlight: o.blockHighlight ?? null })
  const title = o.title ?? '로봇 판과 블록 프로그램'
  return svg({ w: 640, h: R(H), title, body: board.svg + st.svg })
}

ART['u9-turns'] = (o = {}) => {
  const dir = ['N', 'E', 'S', 'W'].includes(o.dir) ? o.dir : 'N'
  const rows = [
    { y: 26, type: 'left', to: turnLeft(dir) },
    { y: 214, type: 'right', to: turnRight(dir) },
  ]
  let b = ''
  const tile = (cx, cy, d, ghost = false) => {
    let s = `<rect x="${R(cx - 66)}" y="${R(cy - 62)}" width="132" height="132" rx="22" fill="${alpha(P.ink, 0.08)}"/>`
    s += `<rect x="${R(cx - 66)}" y="${R(cy - 66)}" width="132" height="132" rx="22" fill="${BC.tileB}" stroke="${BC.frameEdge}" stroke-width="3"/>`
    s += `<g transform="translate(${R(cx)} ${R(cy)})"${ghost ? ' opacity=".5"' : ''}>${robotShadow()}<g transform="rotate(${DIR_DEG[d]})">${robotBody()}</g></g>`
    return s
  }
  for (const r of rows) {
    const cy = r.y + 80
    const m = BLOCK_META[r.type]
    b += tile(90, cy, dir)
    b += tile(410, cy, r.to)
    // 블록 이름표 화살표
    b += arrow({ from: [172, cy], to: [328, cy], color: m.color, width: 4 })
    const lw = textWidth(m.label, 17) + 58
    b += `<rect x="${R(250 - lw / 2)}" y="${R(cy - 60)}" width="${R(lw)}" height="40" rx="12" fill="${m.edge}"/><rect x="${R(250 - lw / 2)}" y="${R(cy - 64)}" width="${R(lw)}" height="40" rx="12" fill="${m.color}"/>`
    b += blockGlyph(r.type, { x: 250 - lw / 2 + 22, y: cy - 44, size: 22 })
    b += text(m.label, { x: 250 - lw / 2 + 40, y: cy - 44, size: 17, weight: 800, fill: '#fff', anchor: 'start', valign: 'middle' })
    // 결과 설명
    const note = `${DIR_KO[r.to]}을 봐요`
    b += text('이제 화면의', { x: 568, y: cy - 14, size: 16, weight: 700, fill: P.inkSoft })
    b += text(note, { x: 568, y: cy + 12, size: 19, weight: 900, fill: m.edge, maxWidth: 136 })
  }
  b += text('처음', { x: 90, y: 22, size: 15, weight: 800, fill: P.inkSoft })
  b += text('돈 다음', { x: 410, y: 22, size: 15, weight: 800, fill: P.inkSoft })
  b += pill({ x: 320, y: 404, text: '제자리에서 몸만 돌아요. 칸은 그대로!', size: 17, fill: P.warnSoft, color: '#8A5A00', stroke: '#FFE1A0' })
  const title = `로봇이 ${DIR_KO[dir]}을 보고 있을 때: 왼쪽으로 돌면 ${DIR_KO[turnLeft(dir)]}, 오른쪽으로 돌면 ${DIR_KO[turnRight(dir)]}을 봐요`
  return svg({ w: 640, h: 432, title, body: b })
}

/** 라면 냄비 (x = 가운데, y = 냄비 바닥) */
function pot({ x = 0, y = 0, hot = true, mood = 'happy' } = {}) {
  let g = ''
  // 가스레인지
  g += `<rect x="-92" y="0" width="184" height="22" rx="8" fill="#5B6170"/><rect x="-92" y="-4" width="184" height="12" rx="6" fill="#7A8094"/>`
  if (hot) g += `<path d="M-40 -2Q-34 -18 -28 -2M-14 -2Q-6 -22 2 -2M16 -2Q22 -16 28 -2" fill="${P.info}" opacity=".85"/>`
  // 냄비
  g += `<rect x="-96" y="-98" width="22" height="12" rx="6" fill="#B5442A"/><rect x="74" y="-98" width="22" height="12" rx="6" fill="#B5442A"/>`
  g += `<path d="M-76 -104H76V-24Q76 -6 58 -6H-58Q-76 -6 -76 -24Z" fill="#F0644A"/>`
  g += `<path d="M-76 -104H76V-92H-76Z" fill="#C94E36"/>`
  g += `<rect x="-62" y="-84" width="18" height="50" rx="9" fill="#fff" opacity=".18"/>`
  // 면
  g += `<path d="M-60 -104Q-50 -120 -40 -104Q-30 -120 -20 -104Q-10 -120 0 -104Q10 -120 20 -104Q30 -120 40 -104Q50 -120 60 -104" fill="none" stroke="${P.sun}" stroke-width="7" stroke-linecap="round"/>`
  if (hot) {
    g += `<path d="M-36 -128Q-46 -144 -36 -160Q-26 -176 -36 -190M0 -132Q-10 -150 0 -166Q10 -182 0 -198M36 -128Q26 -144 36 -160Q46 -176 36 -190" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" opacity=".95"/>`
    g += `<path d="M-36 -128Q-46 -144 -36 -160Q-26 -176 -36 -190M0 -132Q-10 -150 0 -166Q10 -182 0 -198M36 -128Q26 -144 36 -160Q46 -176 36 -190" fill="none" stroke="${P.paperEdge}" stroke-width="2" stroke-linecap="round" opacity=".5"/>`
  }
  // 얼굴
  g += `<circle cx="-20" cy="-58" r="5" fill="${P.ink}"/><circle cx="20" cy="-58" r="5" fill="${P.ink}"/>`
  g += mood === 'sad'
    ? `<path d="M-12 -36Q0 -46 12 -36" fill="none" stroke="${P.ink}" stroke-width="4" stroke-linecap="round"/>`
    : `<path d="M-12 -44Q0 -32 12 -44" fill="none" stroke="${P.ink}" stroke-width="4" stroke-linecap="round"/>`
  g += `<ellipse cx="-36" cy="-48" rx="7" ry="4.5" fill="#FF8FB1" opacity=".6"/><ellipse cx="36" cy="-48" rx="7" ry="4.5" fill="#FF8FB1" opacity=".6"/>`
  return `<g transform="translate(${R(x)} ${R(y)})">${g}</g>`
}

ART['u9-recipe'] = (o = {}) => {
  const wrong = Boolean(o.wrong)
  const steps = o.steps ?? ['물을 냄비에 붓고 끓여요', '면과 스프를 넣어요', '4분쯤 더 끓여요', '불을 끄고 그릇에 담아요']
  const order = wrong ? [1, 0, 2, 3] : [0, 1, 2, 3]
  let b = card({ x: 14, y: 12, w: 396, h: 292, r: 22, fill: '#FFFDF6', stroke: P.lineStrong })
  b += `<rect x="14" y="12" width="396" height="54" rx="22" fill="${wrong ? P.badSoft : '#F3ECFF'}"/><rect x="14" y="46" width="396" height="20" fill="${wrong ? P.badSoft : '#F3ECFF'}"/>`
  b += text('라면 끓이기', { x: 36, y: 40, size: 24, weight: 900, anchor: 'start', valign: 'middle' })
  b += pill({ x: wrong ? 318 : 346, y: 40, text: wrong ? '순서가 바뀌었어요' : '알고리즘', size: 16, fill: wrong ? P.bad : UNIT, color: '#fff' })
  order.forEach((si, i) => {
    const y = 96 + i * 56
    const bad = wrong && i < 2
    if (bad) b += `<rect x="24" y="${y - 24}" width="376" height="48" rx="14" fill="${P.badSoft}"/>`
    b += numberBubble({ x: 48, y, n: i + 1, r: 16, color: bad ? P.bad : UNIT })
    b += text(steps[si], { x: 76, y, size: 21, anchor: 'start', weight: 800, valign: 'middle', maxWidth: 318, minSize: 16 })
    if (i < 3) b += `<path d="M32 ${y + 28}H392" stroke="${P.line}" stroke-width="2" stroke-dasharray="3 6"/>`
  })
  // 오른쪽: 냄비
  b += pot({ x: 528, y: 282, hot: !wrong, mood: wrong ? 'sad' : 'happy' })
  if (wrong) {
    b += speechBubble({ x: 424, y: 18, w: 206, text: '물이 차가운데 면부터 넣었어요!', tail: 'bottom', tailAt: 0.5, size: 18 })
  } else {
    b += sparkle({ x: 446, y: 92, size: 18 }) + sparkle({ x: 612, y: 128, size: 14, color: P.pink })
  }
  const title = wrong ? '순서가 바뀐 라면 끓이기: 면을 먼저 넣고 물을 나중에 끓이면 라면이 맛없어져요' : '라면 끓이기 알고리즘: 물 끓이기, 면과 스프 넣기, 4분쯤 끓이기, 그릇에 담기'
  return svg({ w: 640, h: 318, title, body: b })
}

ART['u9-literal'] = () => {
  let b = ''
  // 명령 쪽지
  b += `<g transform="rotate(-4 120 92)">${card({ x: 26, y: 40, w: 196, h: 112, r: 14, fill: '#FFF1B8', stroke: '#F2D16B', lip: 5 })}`
  b += text('명령', { x: 48, y: 72, size: 15, weight: 800, fill: '#8A6A00', anchor: 'start', valign: 'middle' })
  b += textLines(['잼을 빵에', '올려요'], { x: 48, y: 106, size: 24, weight: 900, anchor: 'start', lineHeight: 1.2 })
  b += '</g>'
  // 접시 + 빵 + 잼 병
  const px = 300
  b += `<ellipse cx="${px}" cy="344" rx="128" ry="24" fill="${P.ink}" opacity=".1"/>`
  b += `<ellipse cx="${px}" cy="334" rx="122" ry="26" fill="#fff" stroke="${P.paperEdge}" stroke-width="3"/><ellipse cx="${px}" cy="330" rx="92" ry="15" fill="#F4F5F8"/>`
  b += `<path d="M${px - 86} 330Q${px - 92} 300 ${px - 70} 296H${px + 70}Q${px + 92} 300 ${px + 86} 330Z" fill="#E8B26A" stroke="#C98B45" stroke-width="3" stroke-linejoin="round"/>`
  b += `<path d="M${px - 76} 322Q${px - 80} 306 ${px - 64} 304H${px + 64}Q${px + 80} 306 ${px + 76} 322Z" fill="#FBE3B5"/>`
  // 잼 병 (뚜껑도 안 열었어요)
  const jx = px
  b += `<rect x="${jx - 46}" y="196" width="92" height="112" rx="20" fill="#C7304F"/>`
  b += `<rect x="${jx - 46}" y="196" width="92" height="112" rx="20" fill="#fff" opacity=".14"/>`
  b += `<rect x="${jx - 38}" y="232" width="76" height="46" rx="10" fill="#fff"/>`
  b += text('딸기잼', { x: jx, y: 255, size: 18, weight: 900, fill: '#C7304F', valign: 'middle' })
  b += `<rect x="${jx - 50}" y="176" width="100" height="26" rx="9" fill="#F5C842" stroke="#D3A520" stroke-width="3"/>`
  b += `<path d="M${jx - 34} 210Q${jx - 40} 250 ${jx - 34} 290" stroke="#fff" stroke-width="6" stroke-linecap="round" opacity=".35"/>`
  b += sparkle({ x: jx + 70, y: 186, size: 16 })
  // 로봇
  b += robotFront({ x: 530, y: 366, size: 160, mood: 'cheer', wave: true })
  b += speechBubble({ x: 410, y: 22, w: 214, text: '시킨 그대로 했어요!', tail: 'bottom', tailAt: 0.62, size: 19 })
  // 물음표
  b += text('?', { x: 196, y: 238, size: 54, weight: 900, fill: P.brand, opacity: 0.85 })
  b += text('?', { x: 228, y: 196, size: 34, weight: 900, fill: P.pink, opacity: 0.85 })
  return svg({ w: 640, h: 396, title: '‘잼을 빵에 올려요’라는 명령을 받은 로봇이 뚜껑도 안 연 잼 병을 빵 위에 그대로 올려 놓았어요', body: b })
}

function umbrella(cx, cy, k = 1) {
  let g = `<path d="M-46 0A46 40 0 0 1 46 0Q34 -8 23 0Q12 -8 0 0Q-12 -8 -23 0Q-34 -8 -46 0Z" fill="${P.info}" stroke="#1E78B0" stroke-width="3" stroke-linejoin="round"/>`
  g += `<path d="M0 -40V0M-23 0Q-14 -30 0 -40M23 0Q14 -30 0 -40" fill="none" stroke="#1E78B0" stroke-width="2" opacity=".6"/>`
  g += `<path d="M0 -2V34Q0 44 -10 44Q-18 44 -18 36" fill="none" stroke="#5B6170" stroke-width="5" stroke-linecap="round"/>`
  g += `<path d="M-20 -60L-24 -50M2 -66L-2 -56M24 -58L20 -48" stroke="${P.info}" stroke-width="3.5" stroke-linecap="round" opacity=".7"/>`
  return `<g transform="translate(${R(cx)} ${R(cy)}) scale(${sc(k)})">${g}</g>`
}
function sunIcon(cx, cy, k = 1) {
  let g = ''
  for (let i = 0; i < 8; i++) {
    const a = (i * 45 * Math.PI) / 180
    g += `<path d="M${R(Math.cos(a) * 30)} ${R(Math.sin(a) * 30)}L${R(Math.cos(a) * 42)} ${R(Math.sin(a) * 42)}" stroke="${P.warn}" stroke-width="6" stroke-linecap="round"/>`
  }
  g += `<circle r="23" fill="${P.sun}" stroke="#E0A100" stroke-width="3"/>`
  g += `<circle cx="-8" cy="-4" r="3" fill="${P.ink}"/><circle cx="8" cy="-4" r="3" fill="${P.ink}"/><path d="M-8 7Q0 14 8 7" fill="none" stroke="${P.ink}" stroke-width="3" stroke-linecap="round"/>`
  return `<g transform="translate(${R(cx)} ${R(cy)}) scale(${sc(k)})">${g}</g>`
}

function blockPill(type, cx, cy) {
  const m = BLOCK_META[type]
  const w = textWidth(m.label, 18) + 62
  let s = `<rect x="${R(cx - w / 2)}" y="${R(cy - 20)}" width="${R(w)}" height="44" rx="12" fill="${m.edge}"/><rect x="${R(cx - w / 2)}" y="${R(cy - 24)}" width="${R(w)}" height="44" rx="12" fill="${m.color}"/>`
  s += blockGlyph(type, { x: cx - w / 2 + 24, y: cy - 2, size: 22 })
  s += text(m.label, { x: cx - w / 2 + 42, y: cy - 2, size: 18, weight: 800, fill: '#fff', anchor: 'start', valign: 'middle' })
  return s
}

ART['u9-if'] = (o = {}) => {
  const robot = o.scene === 'robot'
  const pink = BLOCK_META['if-wall']
  let b = ''
  // 조건 마름모
  const q = robot ? '앞이 막혔나요?' : '비가 오나요?'
  b += `<path d="M320 18L452 92L320 166L188 92Z" fill="${alpha(pink.color, 0.12)}" stroke="${pink.color}" stroke-width="4" stroke-linejoin="round"/>`
  b += text('만약', { x: 320, y: 70, size: 16, weight: 800, fill: pink.edge, valign: 'middle' })
  b += text(q, { x: 320, y: 100, size: 22, weight: 900, valign: 'middle', maxWidth: 220 })
  // 갈래
  b += arrow({ from: [214, 112], to: [140, 206], color: P.ok, width: 4 })
  b += arrow({ from: [426, 112], to: [500, 206], color: P.info, width: 4 })
  b += pill({ x: 152, y: 140, text: '예', size: 18, fill: P.ok, color: '#fff' })
  b += pill({ x: 488, y: 140, text: '아니요', size: 18, fill: '#1E78B0', color: '#fff' })
  if (robot) {
    // 예: 오른쪽으로 돌기 / 아니요: 앞으로 가기
    b += `<g transform="translate(140 300)">${card({ x: -116, y: -82, w: 232, h: 152, r: 20, fill: '#fff', stroke: P.line })}</g>`
    b += `<g transform="translate(500 300)">${card({ x: -116, y: -82, w: 232, h: 152, r: 20, fill: '#fff', stroke: P.line })}</g>`
    // 작은 판: 벽이 앞에 있는 로봇
    b += `<g transform="translate(70 226) scale(.56)">${brick(150, 50)}<g transform="translate(50 50) rotate(90)">${robotBody({ mood: 'oops' })}</g></g>`
    b += `<g transform="translate(430 226) scale(.56)"><rect x="104" y="4" width="92" height="92" rx="14" fill="${BC.tileB}"/><g transform="translate(50 50) rotate(90)">${robotBody()}</g></g>`
    b += blockPill('right', 140, 330)
    b += blockPill('forward', 500, 330)
  } else {
    b += `<g transform="translate(140 300)">${card({ x: -116, y: -82, w: 232, h: 152, r: 20, fill: '#fff', stroke: P.line })}</g>`
    b += `<g transform="translate(500 300)">${card({ x: -116, y: -82, w: 232, h: 152, r: 20, fill: '#fff', stroke: P.line })}</g>`
    b += umbrella(140, 278, 0.95)
    b += text('우산을 챙겨요', { x: 140, y: 350, size: 20, weight: 900, valign: 'middle' })
    b += sunIcon(500, 276, 0.95)
    b += text('그냥 가요', { x: 500, y: 350, size: 20, weight: 900, valign: 'middle' })
  }
  const title = robot
    ? '만약 앞이 막혔다면 오른쪽으로 돌고, 아니면 앞으로 가요'
    : '만약 비가 오면 우산을 챙기고, 아니면 그냥 가요'
  return svg({ w: 640, h: 396, title, body: b })
}

ART['u9-bug'] = (o = {}) => {
  const program = o.program ?? ['forward', 'forward', 'left', 'forward']
  const bug = o.bug ?? 3
  const st = drawStack(program, { x: 36, y: 26, w: 330, bug })
  let b = st.svg
  // 돋보기 + 깜빡이
  b += mascot({ x: 520, y: Math.max(300, st.h + 30), size: 128, mood: 'think' })
  const gx = 430
  const gy = 120
  b += `<circle cx="${gx}" cy="${gy}" r="44" fill="${alpha(P.info, 0.12)}" stroke="#5B6170" stroke-width="10"/><circle cx="${gx}" cy="${gy}" r="44" fill="none" stroke="#C3C8D1" stroke-width="4"/>`
  b += `<path d="M${gx + 32} ${gy + 32}L${gx + 70} ${gy + 72}" stroke="#5B6170" stroke-width="14" stroke-linecap="round"/>`
  b += `<path d="M${gx - 22} ${gy - 18}A28 28 0 0 1 ${gx + 2} ${gy - 30}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round"/>`
  b += ladybug(gx, gy + 4, 1.7)
  b += pill({ x: 540, y: 40, text: '버그 발견!', size: 18, fill: P.bad, color: '#fff', lip: true })
  const H = Math.max(st.h + 52, 330)
  return svg({ w: 640, h: R(H), title: `블록 프로그램의 ${bug}번째 블록에 버그(실수)가 있어요. 깜빡이가 돋보기로 찾았어요`, body: b })
}

ART['u9-debug-steps'] = (o = {}) => {
  const hi = o.highlight ?? null
  const items = [
    { n: 1, ic: 'play', t: '실행해 봐요', s: '어디서 틀리는지 봐요' },
    { n: 2, ic: 'eye', t: '따라가 봐요', s: '블록을 하나씩 짚어요' },
    { n: 3, ic: 'check', t: '하나만 고쳐요', s: '그리고 다시 실행!' },
  ]
  const cw = 176
  const gap = 36
  let b = ''
  items.forEach((it, i) => {
    const x = 20 + i * (cw + gap)
    const on = hi === it.n
    b += card({ x, y: 24, w: cw, h: 196, r: 22, fill: on ? '#F3ECFF' : '#fff', stroke: on ? UNIT : P.line, sw: on ? 3 : 2 })
    b += numberBubble({ x: x + 28, y: 52, n: it.n, r: 16, color: UNIT })
    b += `<circle cx="${x + cw / 2}" cy="100" r="34" fill="${alpha(UNIT, 0.12)}"/>`
    b += icon(it.ic, { x: x + cw / 2, y: 100, size: 38, color: UNIT, sw: 2.6 })
    b += text(it.t, { x: x + cw / 2, y: 164, size: 20, weight: 900, valign: 'middle', maxWidth: cw - 16 })
    b += text(it.s, { x: x + cw / 2, y: 194, size: 15, weight: 700, fill: P.inkSoft, valign: 'middle', maxWidth: cw - 16 })
    if (i < 2) b += arrow({ from: [x + cw + 4, 122], to: [x + cw + gap - 4, 122], color: P.inkFaint, width: 3.5 })
  })
  b += arrow({ from: [20 + 2 * (cw + gap) + cw / 2, 238], to: [20 + cw / 2, 238], curve: 30, color: UNIT, width: 3.5, label: '안 되면 다시 1번부터', labelSize: 16 })
  return svg({ w: 640, h: 300, title: '디버깅 3단계: 1 실행해 보기, 2 블록을 하나씩 따라가 보기, 3 하나만 고치고 다시 실행하기', body: b })
}

ART['u9-detective'] = () => {
  let b = ''
  // 뒤 배경: 작은 미로 판
  const grid = { w: 4, h: 3, walls: [[1, 0], [1, 1], [3, 1]], start: { x: 0, y: 0, dir: 'S' }, goal: { x: 3, y: 2 }, stars: [[2, 0]] }
  const board = placeBoard(grid, { x: 300, y: 70, maxW: 320, maxH: 250, robot: { x: 0, y: 2, dir: 'E' } })
  b += board.svg
  // 탐정 깜빡이
  const mx = 150
  const my = 360
  b += mascot({ x: mx, y: my, size: 170, mood: 'wow' })
  // 탐정 모자 (깜빡이 머리 위)
  const top = my - 170 * (131 / 120) + 18
  b += `<path d="M${mx - 62} ${top + 4}Q${mx} ${top - 22} ${mx + 62} ${top + 4}Q${mx + 70} ${top + 12} ${mx + 56} ${top + 14}H${mx - 56}Q${mx - 70} ${top + 12} ${mx - 62} ${top + 4}Z" fill="#8A6A4A" stroke="#5E4630" stroke-width="3"/>`
  b += `<path d="M${mx - 42} ${top + 2}Q${mx - 40} ${top - 44} ${mx} ${top - 48}Q${mx + 40} ${top - 44} ${mx + 42} ${top + 2}Z" fill="#A47E58" stroke="#5E4630" stroke-width="3"/>`
  b += `<path d="M${mx - 40} ${top - 6}H${mx + 40}" stroke="#5E4630" stroke-width="7" stroke-linecap="round"/>`
  // 돋보기
  b += `<circle cx="${mx + 96}" cy="${my - 112}" r="30" fill="${alpha(P.info, 0.15)}" stroke="#5B6170" stroke-width="8"/>`
  b += `<path d="M${mx + 76} ${my - 90}L${mx + 56} ${my - 64}" stroke="#5B6170" stroke-width="11" stroke-linecap="round"/>`
  b += `<path d="M${mx + 82} ${my - 124}A18 18 0 0 1 ${mx + 98} ${my - 132}" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`
  // 단서 칩
  const chips = [['순서', P.info], ['반복', P.ok], ['조건', BLOCK_META['if-wall'].color]]
  chips.forEach(([t, c], i) => {
    b += pill({ x: 360 + i * 100, y: 36, text: t, size: 18, fill: c, color: '#fff', lip: true })
  })
  b += sparkle({ x: 40, y: 60, size: 18 }) + sparkle({ x: 270, y: 120, size: 14, color: P.pink })
  return svg({ w: 640, h: 380, title: '탐정 모자를 쓴 깜빡이가 돋보기를 들고 로봇 미로를 살펴봐요. 단서는 순서, 반복, 조건이에요', body: b })
}

export default ART
