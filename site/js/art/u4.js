// 유닛 4 전용 그림 — '터미널 첫걸음' (term1). 모두 kit.js 부품으로 그려요. 안내: docs/ART.md
//
//   u4-chat            채팅처럼 글자로 묻고 답해요 (채팅 ↔ 터미널 whoami)
//   u4-prompt          프롬프트 읽기: 계정 이름 @ 컴퓨터 이름, 지금 위치, % (opts: user, host, path)
//   u4-where           나무 그림의 깜빡이 위치 ↔ pwd 결과 (opts.here: '/Users/me/Desktop' 처럼)
//   u4-prompt-vs-pwd   프롬프트는 마지막 폴더 이름만, pwd는 전체 주소
//   u4-ls              Finder 창 ↔ 터미널 ls (같은 것을 다르게 보기)
//   u4-ls-options      ls · ls -F · ls -G 비교 (폴더 뒤 / · 폴더는 파란색)
//   u4-cd              cd 폴더 = 내려가기, cd .. = 올라가기 (폴더가 아니라 내가 움직여요)
//   u4-stairs          경로 = 계단: cd Documents/학교/6학년 은 세 칸 내려가기, cd ../.. 는 두 칸 올라가기 (빗금 하나 = 계단 한 칸)
//   u4-tab             Tab 자동 완성과 ↑ 지난 명령
//   u4-error           오류 메시지 읽기: 누가 · 무슨 문제 · 어떤 글자
//   u4-hangul          한글 모드에서 ls → ㅣㄴ, 입력 소스 '한' → 'A'
//   u4-quotes          띄어쓰기가 있는 이름은 따옴표로 (opts.mode: 'space'(기본) · 'dquote' = dquote> 와 control+C)
//   u4-side-by-side    왼쪽 브라우저 + 오른쪽 터미널 (fn + control + ←/→)
//   u4-paste-warning   붙여넣기 경고 창이 뜨면 '그래도 붙여넣기'를 누르지 않아요
//   u4-island          보스: 보물섬 지도 (opts.found: true면 보물상자를 찾은 모습)

import {
  PALETTE as P, R, uid, shade, mix, alpha, textWidth, text, svg, pill, callout, arrow, icon, folderIcon, fileIcon,
  tree, card, mascot, sparkle, wallpaper, macWindow, finderWindow, terminalWindow, keycap, comboKeys, speechBubble, MONO,
} from './kit.js'

const ART = {}

// ───────────────────────────── 도우미 ─────────────────────────────

const GAP = { gap: true, t: ' ' }

/** 터미널 프롬프트 조각들 (초록 사용자@컴퓨터, 파란 위치, %) */
function promptParts(path = '~', { user = 'me', host = 'MacBook-Air' } = {}) {
  return [{ t: `${user}@${host}`, c: P.termUser, weight: 700 }, GAP, { t: path, c: P.termPath, weight: 700 }, GAP, { t: '%', c: P.termInk, weight: 500 }, GAP]
}

/**
 * 고정폭 글자를 색 조각으로 이어 써요 (조각마다 폭을 textWidth 어림값에 딱 맞춰서 어느 글꼴에서도 위치가 같아요).
 * parts: [{ t, c?, weight?, gap?, cursor? }]  gap: 빈칸만큼 띄우기, cursor: 블록 커서
 * → { svg, spans: [{ x0, x1 }], w }  (x = 왼쪽, y = 글자 바닥선)
 */
function monoRun(parts, { x = 0, y = 0, size = 20, weight = 600 } = {}) {
  let cx = x
  let s = ''
  const spans = []
  for (const p of parts) {
    if (p.cursor) {
      const cw = size * 0.62
      s += `<rect x="${R(cx + 1)}" y="${R(y - size * 0.82)}" width="${R(cw)}" height="${R(size * 1.02)}" rx="2" fill="${p.c ?? P.termInk}" opacity=".85"/>`
      spans.push({ x0: cx, x1: cx + cw })
      cx += cw + 2
      continue
    }
    const w = textWidth(p.t, size, { mono: true })
    if (!p.gap) s += text(p.t, { x: cx, y, size, weight: p.weight ?? weight, fill: p.c ?? P.termInk, anchor: 'start', mono: true, fit: w })
    spans.push({ x0: cx, x1: cx + w })
    cx += w
  }
  return { svg: s, spans, w: cx - x }
}
monoRun.width = (parts, size = 20) => parts.reduce((a, p) => a + (p.cursor ? size * 0.62 + 2 : textWidth(p.t, size, { mono: true })), 0)

/**
 * 어두운 터미널 판. chrome=true면 맥 창(빨노초 + 제목), 아니면 둥근 판만.
 * rows: [[parts…]] (한 줄 = parts 배열)  → { svg, rows: [{ y, spans }], h }
 */
function termBox({ x = 0, y = 0, w = 300, h, rows = [], size = 18, chrome = true, title = 'me — -zsh', pad = 16, lh = 1.6 }) {
  const bar = chrome ? 30 : 0
  const lineH = size * lh
  const hh = h ?? bar + pad * 2 + size * 0.3 + rows.length * lineH - (lineH - size)
  const top = y + bar + pad
  const out = []
  let body = ''
  rows.forEach((parts, i) => {
    const by = top + size * 0.9 + i * lineH
    const run = monoRun(parts, { x: x + pad, y: by, size })
    body += run.svg
    out.push({ y: by, spans: run.spans, w: run.w })
  })
  let s
  if (chrome) s = macWindow({ x, y, w, h: hh, title, dark: true, bar, titleSize: 12.5 })
  else s = `<rect x="${R(x)}" y="${R(y + 4)}" width="${R(w)}" height="${R(hh)}" rx="14" fill="${P.shadow}"/><rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(hh)}" rx="14" fill="${P.termBg}"/>`
  return { svg: s + body, rows: out, h: hh }
}

/** 아래로 열린 꺾쇠 + 가운데 라벨 알약 (x0~x1 = 폭, y = 꺾쇠 윗선) */
function bracket({ x0, x1, y, label = '', sub = '', color = P.inkSoft, size = 15, depth = 10, labelX }) {
  const mid = (x0 + x1) / 2
  let s = `<path d="M${R(x0)} ${R(y)}V${R(y + depth * 0.6)}Q${R(x0)} ${R(y + depth)} ${R(x0 + depth * 0.5)} ${R(y + depth)}H${R(mid - 7)}L${R(mid)} ${R(y + depth + 6)}L${R(mid + 7)} ${R(y + depth)}H${R(x1 - depth * 0.5)}Q${R(x1)} ${R(y + depth)} ${R(x1)} ${R(y + depth * 0.6)}V${R(y)}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`
  const lx = labelX ?? mid
  if (lx !== mid) s += `<path d="M${R(mid)} ${R(y + depth + 6)}L${R(lx)} ${R(y + depth + 16)}" stroke="${color}" stroke-width="2.2" stroke-linecap="round"/>`
  if (label) s += pill({ x: lx, y: y + depth + 16 + size * 0.9, text: label, size, fill: color, color: '#fff', weight: 800 })
  if (sub) s += text(sub, { x: lx, y: y + depth + 16 + size * 2.9, size: size - 1, weight: 700, fill: P.inkSoft })
  return s
}

/** 작은 동그라미 표시 (✓ 초록 / ✗ 빨강). x,y = 가운데 */
function mark(ok, x, y, r = 15) {
  const c = ok ? P.ok : P.bad
  return `<circle cx="${R(x)}" cy="${R(y)}" r="${R(r)}" fill="${c}"/>` + icon(ok ? 'check' : 'cross', { x, y, size: r * 1.25, color: '#fff', sw: 3.2 })
}

/** 단어 칩(셸이 나눈 낱말 한 개). x = 왼쪽, y = 가운데 → { svg, w } */
function wordChip(t, x, y, { color = P.brand, size = 17 } = {}) {
  const m = pill.measure({ text: t, size, mono: true })
  return { svg: pill({ x: x + m.w / 2, y, text: t, size, mono: true, fill: mix(color, '#FFFFFF', 0.86), color: shade(color, -0.3), stroke: color, sw: 2, r: 9 }), w: m.w }
}

// 나무 자리 계산 (kit tree()와 같은 방법. kit.js tree()의 자리 계산이 바뀌면 여기도 바꿔요)
function cleanName(n) {
  const s = String(n?.name ?? '')
  return s === '/' ? '/' : s.replace(/\/$/, '')
}
function treeLayout(o) {
  const { x = 0, y = 0, w = 640, h = 360, localize = false, maxIcon = 64 } = o
  const all = []
  let leaves = 0
  let maxDepth = 0
  const walk = (n, depth, parentPath, parent) => {
    const name = cleanName(n)
    const path = parentPath === null ? name : parentPath === '/' ? '/' + name : parentPath + '/' + name
    const node = { spec: n, name, depth, path, parent, kids: [] }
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
  walk(o.nodes, 0, null, null)
  const slotW = w / Math.max(1, leaves)
  const G = 25
  const levelH = (h + G) / (maxDepth + 1)
  let isz = Math.max(22, Math.min(maxIcon, slotW * 0.6, levelH * 0.56))
  const fs = o.labelSize ?? Math.max(12, Math.min(18, isz * 0.34))
  const labelH = fs * 1.3 + (localize ? Math.max(11, fs * 0.78) * 1.2 : 0)
  isz = Math.max(20, Math.min(isz, levelH - labelH - G))
  for (const n of all) {
    n.x = x + (n.slot + 0.5) * slotW
    n.y = y + n.depth * levelH + isz * 0.5
  }
  const byPath = new Map(all.map((n) => [n.path, n]))
  return { nodes: all, at: (p) => byPath.get(p), isz, fs }
}

// ───────────────────────────── u4-chat ─────────────────────────────

ART['u4-chat'] = () => {
  let s = ''
  // 왼쪽: 친구와 채팅
  s += card({ x: 16, y: 16, w: 286, h: 238, r: 22, fill: '#fff', lip: 5 })
  s += pill({ x: 82, y: 44, text: '친구와 채팅', size: 15, fill: P.brandSoft, color: P.brandDark, icon: 'user' })
  s += speechBubble({ x: 108, y: 70, w: 178, text: '내 이름이 뭐였지?', tail: 'right', size: 16, fill: P.brand, stroke: P.brandDark, color: '#fff' })
  s += speechBubble({ x: 34, y: 140, w: 150, text: 'me잖아!', tail: 'left', size: 16, fill: P.sidebar, stroke: P.windowEdge })
  s += text('내가 쓰면 → 답이 와요', { x: 159, y: 232, size: 15, weight: 800, fill: P.inkSoft })
  // 가운데: 비슷해요
  s += text('≈', { x: 320, y: 146, size: 40, weight: 800, fill: P.inkFaint })
  // 오른쪽: 터미널
  const tb = termBox({
    x: 338, y: 16, w: 286, h: 238, size: 17,
    rows: [[...promptParts('~'), { t: 'whoami', c: '#fff', weight: 700 }], [{ t: 'me', c: P.termInk }], [...promptParts('~'), { cursor: true }]],
  })
  s += tb.svg
  const me = tb.rows[1].spans[0]
  s += callout({ x: 540, y: tb.rows[1].y - 4, text: '컴퓨터의 답', to: [me.x1 + 6, tb.rows[1].y - 6], size: 16 })
  // 아래 설명
  s += pill({ x: 159, y: 286, text: '채팅: 친구에게 글로 물어요', size: 16, fill: '#fff', stroke: P.line, lip: true })
  s += pill({ x: 481, y: 286, text: '터미널: 컴퓨터에게 명령해요', size: 16, fill: P.termBg, color: P.termUser, lip: true })
  return svg({ w: 640, h: 312, title: '채팅처럼 글자로 묻고 답해요: 친구에게 "내 이름이 뭐였지?" 하면 "me잖아!", 터미널에 whoami를 치면 me', body: s })
}

// ───────────────────────────── u4-prompt ─────────────────────────────

ART['u4-prompt'] = (o = {}) => {
  const user = o.user ?? 'me'
  const host = o.host ?? 'MacBook-Air'
  const path = o.path ?? '~'
  const size = 34
  const parts = [{ t: user, c: P.termUser, weight: 800 }, { t: '@', c: P.termUser, weight: 800 }, { t: host, c: P.termUser, weight: 800 }, GAP, { t: path, c: P.termPath, weight: 800 }, GAP, { t: '%', c: P.termInk, weight: 600 }, GAP, { cursor: true }]
  const tw = monoRun.width(parts, size)
  const bx = 320 - tw / 2 - 26
  let s = ''
  s += `<rect x="${R(bx)}" y="104" width="${R(tw + 52)}" height="76" rx="16" fill="${P.shadow}" transform="translate(0 5)"/>`
  s += `<rect x="${R(bx)}" y="104" width="${R(tw + 52)}" height="76" rx="16" fill="${P.termBg}"/>`
  const run = monoRun(parts, { x: 320 - tw / 2, y: 154, size })
  s += run.svg
  const mid = (i) => (run.spans[i].x0 + run.spans[i].x1) / 2
  const pathLabel = path === '~' ? '지금 위치 (~ = 홈 폴더)' : '지금 위치 (폴더 이름)'
  s += callout({ x: Math.max(90, mid(0) - 30), y: 42, text: '계정 이름', to: [mid(0), 112], size: 20 })
  s += callout({ x: Math.min(540, mid(2) + 50), y: 42, text: '컴퓨터 이름', to: [mid(2), 112], size: 20 })
  s += callout({ x: Math.max(120, mid(4) - 110), y: 244, text: pathLabel, to: [mid(4), 172], size: 20, active: true })
  s += callout({ x: Math.min(540, mid(6) + 90), y: 244, text: '명령을 기다려요', to: [mid(6), 172], size: 20 })
  return svg({ w: 640, h: 282, title: `프롬프트 ${user}@${host} ${path} % 읽기: ${user}는 계정 이름, ${host}는 컴퓨터 이름, ${path}는 지금 위치, %는 명령을 기다린다는 표시`, body: s })
}

// ───────────────────────────── u4-where ─────────────────────────────

const WHERE_TREE = {
  name: '/', label: '/', sublabel: '뿌리',
  children: [{ name: 'Users', children: [{ name: 'me', kind: 'home', children: [{ name: 'Desktop/' }, { name: 'Documents/' }, { name: 'Pictures/' }] }] }],
}

ART['u4-where'] = (o = {}) => {
  const here = o.here ?? '/Users/me'
  const spec = o.spec ?? WHERE_TREE
  let s = ''
  s += card({ x: 12, y: 12, w: 318, h: 318, r: 22, fill: '#fff', lip: 5 })
  s += tree({ x: 22, y: 30, w: 298, h: 282, nodes: spec, here, highlight: here, maxIcon: 52, hereMood: 'happy' })
  const last = here === '/' ? '/' : here === '/Users/me' ? '~' : here.slice(here.lastIndexOf('/') + 1)
  const fs = here.length > 20 ? 15 : 17
  const tb = termBox({
    x: 344, y: 40, w: 284, h: 190, size: fs,
    rows: [[...promptParts(last), { t: 'pwd', c: '#fff', weight: 700 }], [{ t: here, c: P.termHint, weight: 700 }], [...promptParts(last), { cursor: true }]],
  })
  s += tb.svg
  const out = tb.rows[1].spans[0]
  s += `<rect x="${R(out.x0 - 5)}" y="${R(tb.rows[1].y - fs - 2)}" width="${R(out.x1 - out.x0 + 10)}" height="${R(fs * 1.5)}" rx="8" fill="none" stroke="${P.warn}" stroke-width="2.5"/>`
  s += pill({ x: 486, y: 262, text: 'pwd = 지금 위치의 전체 주소', size: 15, fill: P.brand, color: '#fff' })
  s += text('나무에서 칠해진 길과 같아요', { x: 486, y: 300, size: 15, weight: 700, fill: P.inkSoft })
  return svg({ w: 640, h: 340, title: `나무 그림에서 깜빡이가 ${here}에 있고, 터미널에서 pwd를 치면 ${here}가 나와요`, body: s })
}

// ───────────────────────────── u4-prompt-vs-pwd ─────────────────────────────

ART['u4-prompt-vs-pwd'] = () => {
  const size = 21
  const full = '/Users/me/Documents/학교/6학년'
  let s = ''
  const tb = termBox({
    x: 16, y: 70, w: 608, h: 172, size,
    rows: [[...promptParts('6학년'), { t: 'pwd', c: '#fff', weight: 700 }], [{ t: full, c: P.termHint, weight: 700 }], [...promptParts('6학년'), { cursor: true }]],
  })
  s += tb.svg
  const pp = tb.rows[0].spans[2]
  const out = tb.rows[1].spans[0]
  s += `<rect x="${R(pp.x0 - 5)}" y="${R(tb.rows[0].y - size - 1)}" width="${R(pp.x1 - pp.x0 + 10)}" height="${R(size * 1.45)}" rx="8" fill="none" stroke="${P.termPath}" stroke-width="2.6"/>`
  s += `<rect x="${R(out.x0 - 5)}" y="${R(tb.rows[1].y - size - 1)}" width="${R(out.x1 - out.x0 + 10)}" height="${R(size * 1.45)}" rx="8" fill="none" stroke="${P.warn}" stroke-width="2.6"/>`
  s += callout({ x: 190, y: 32, text: '프롬프트: 마지막 폴더 이름만', to: [(pp.x0 + pp.x1) / 2, tb.rows[0].y - size - 2], size: 16 })
  s += callout({ x: 430, y: 284, text: 'pwd: 뿌리부터 전체 주소', to: [out.x1 - 14, tb.rows[1].y + size * 0.5], size: 16, active: true })
  return svg({ w: 640, h: 312, title: `프롬프트에는 마지막 폴더 이름(6학년)만 보이고, pwd는 전체 주소 ${full}를 보여 줘요`, body: s })
}

// ───────────────────────────── u4-ls ─────────────────────────────

ART['u4-ls'] = () => {
  let s = ''
  s += finderWindow({ x: 14, y: 20, w: 320, h: 214, title: '데스크탑', sidebar: ['데스크탑', '문서', '다운로드'], pathbar: false, items: [{ name: '고양이.jpg' }, { name: '할일.txt' }], iconSize: 48 })
  const tb = termBox({
    x: 344, y: 20, w: 282, h: 214, size: 15,
    rows: [[...promptParts('Desktop'), { t: 'ls', c: '#fff', weight: 700 }], [{ t: '고양이.jpg', c: P.termInk }, GAP, GAP, GAP, { t: '할일.txt', c: P.termInk }], [...promptParts('Desktop'), { cursor: true }]],
  })
  s += tb.svg
  s += arrow({ from: [262, 262], to: [418, 262], curve: -8, color: P.brand, head: 'both', label: '같은 폴더', labelSize: 15 })
  s += pill({ x: 132, y: 292, text: 'Finder: 그림으로 보기', size: 15, fill: '#fff', stroke: P.line })
  s += pill({ x: 500, y: 292, text: '터미널 ls: 이름으로 보기', size: 15, fill: P.termBg, color: P.termUser })
  return svg({ w: 640, h: 314, title: 'Finder로 데스크탑을 열면 고양이.jpg와 할일.txt 그림이 보이고, 터미널에서 ls를 치면 같은 이름이 글자로 나와요', body: s })
}

// ───────────────────────────── u4-ls-options ─────────────────────────────

ART['u4-ls-options'] = () => {
  const size = 18
  const rowsSpec = [
    { cmd: 'ls', label: '기본: 모두 같은 색', color: P.inkSoft, out: [{ t: '고양이.jpg' }, { t: '사진' }, { t: '할일.txt' }] },
    // -F 는 색을 바꾸지 않아요: 이름은 그대로, 붙은 / 만 눈에 띄게
    { cmd: 'ls -F', label: '-F: 폴더 뒤에 /', color: P.brand, out: [{ t: '고양이.jpg' }, { t: '사진' }, { t: '/', c: P.termHint, weight: 800, tight: true }, { t: '할일.txt' }] },
    { cmd: 'ls -G', label: '-G: 폴더는 파란색', color: P.info, out: [{ t: '고양이.jpg' }, { t: '사진', c: '#6FA8FF', weight: 800 }, { t: '할일.txt' }] },
  ]
  let s = ''
  rowsSpec.forEach((r, i) => {
    const y = 14 + i * 104
    const outParts = []
    r.out.forEach((p, k) => {
      if (k && !p.tight) outParts.push(GAP, GAP)
      outParts.push({ c: P.termInk, ...p })
    })
    const tb = termBox({ x: 16, y, w: 390, h: 88, size, chrome: false, pad: 14, rows: [[{ t: '%', c: P.termInk }, GAP, { t: r.cmd, c: '#fff', weight: 800 }], outParts] })
    s += tb.svg
    s += arrow({ from: [416, y + 44], to: [446, y + 44], color: r.color, width: 3 })
    s += pill({ x: 534, y: y + 44, text: r.label, size: 16, fill: r.color, color: '#fff', weight: 800 })
  })
  return svg({ w: 640, h: 326, title: 'ls는 모두 같은 색, ls -F는 폴더 이름 뒤에 /, ls -G는 폴더를 파란색으로 보여 줘요 (고양이.jpg, 사진, 할일.txt)', body: s })
}

// ───────────────────────────── u4-cd ─────────────────────────────

/** 집(위) → Desktop(아래) 한 칸. dir: 'down'(cd Desktop) | 'up'(cd ..) */
function cdPanel(x0, dir) {
  const down = dir === 'down'
  const color = down ? P.brand : P.ok
  let s = card({ x: x0, y: 12, w: 296, h: 262, r: 22, fill: '#fff', lip: 5 })
  const fx = x0 + 104
  const homeY = 64
  const deskY = 174
  s += `<path d="M${fx} ${homeY + 42}V${deskY - 36}" stroke="#CDBDA4" stroke-width="3" stroke-linecap="round"/>`
  s += folderIcon({ x: fx, y: homeY, size: 64, glyph: 'house', label: 'me (~)', labelSize: 15 })
  s += folderIcon({ x: fx, y: deskY, size: 64, glyph: 'desktop', label: 'Desktop', labelSize: 15 })
  const from = down ? homeY : deskY
  const to = down ? deskY : homeY
  s += `<g opacity=".32">${mascot({ x: fx + 66, y: from + 26, size: 40, mood: 'happy' })}</g>`
  s += mascot({ x: fx + 66, y: to + 26, size: 44, mood: down ? 'happy' : 'cheer' })
  s += arrow({ from: [fx + 102, from + (down ? 8 : -10)], to: [fx + 102, to + (down ? -16 : 16)], curve: down ? -26 : 26, color, width: 3.5 })
  const cmd = down ? 'cd Desktop' : 'cd ..'
  s += pill({ x: x0 + 148, y: 250, text: cmd, size: 18, mono: true, fill: color, color: '#fff', weight: 800 })
  s += text(down ? '안으로 한 칸 내려가요' : '부모 폴더로 한 칸 올라가요', { x: x0 + 148, y: 34, size: 14, weight: 800, fill: shade(color, -0.25) })
  return s
}

ART['u4-cd'] = () => {
  let s = cdPanel(12, 'down') + cdPanel(332, 'up')
  s += pill({ x: 320, y: 306, text: '폴더는 그대로! 움직이는 건 나(깜빡이)예요', size: 16, fill: P.brandSoft, color: P.brandDark })
  return svg({ w: 640, h: 326, title: 'cd Desktop을 치면 깜빡이가 집(me)에서 Desktop 폴더로 내려가고, cd ..을 치면 부모 폴더로 다시 올라가요. 폴더는 그대로예요', body: s })
}

// ───────────────────────────── u4-stairs ─────────────────────────────

ART['u4-stairs'] = () => {
  const names = ['me (~)', 'Documents', '학교', '6학년']
  const glyphs = ['house', 'doc', null, null]
  const fills = ['#F1EDFF', '#E7E0FF', '#DDD3FF', '#D2C6FF']
  const W = 140
  const x0 = 46
  const top = 112
  const rise = 42
  const floor = 296
  const at = (i) => ({ x: x0 + i * W, y: top + i * rise })
  let s = ''
  // 계단 판 + 이름
  names.forEach((name, i) => {
    const { x, y } = at(i)
    s += `<rect x="${x}" y="${y}" width="${W}" height="${floor - y}" fill="${fills[i]}" stroke="${P.brand}" stroke-width="2"/>`
    s += text(name, { x: x + W / 2 - 10, y: y + 24, size: 16, weight: 800, fill: P.brandDark })
  })
  // 빗금 = 계단 한 칸 (세로 턱마다)
  for (let i = 1; i < names.length; i++) {
    const { x, y } = at(i)
    const cy = y - rise / 2
    s += `<circle cx="${x}" cy="${cy}" r="15" fill="#fff" stroke="${P.brand}" stroke-width="2.5"/>`
    s += text('/', { x, y: cy, size: 20, weight: 800, fill: P.brandDark, mono: true, valign: 'middle' })
  }
  // 폴더
  names.forEach((name, i) => {
    const { x, y } = at(i)
    s += folderIcon({ x: x + W / 2 - 10, y: y - 30, size: 50, glyph: glyphs[i] ?? undefined })
  })
  const last = at(3)
  const docs = at(1)
  s += mascot({ x: last.x + W / 2 + 38, y: last.y - 2, size: 46, mood: 'cheer' })
  // 내려가기: cd Documents/학교/6학년
  s += pill({ x: 214, y: 30, text: 'cd Documents/학교/6학년', size: 18, mono: true, fill: P.brand, color: '#fff', weight: 800 })
  s += text('한 번에 세 칸 내려가요', { x: 214, y: 64, size: 15, weight: 800, fill: P.brandDark })
  s += arrow({ from: [366, 36], to: [last.x + W / 2 - 22, last.y - 60], curve: -26, color: P.brand, width: 3.5 })
  // 올라가기: cd ../..
  s += arrow({ from: [last.x + 22, last.y + 46], to: [docs.x + W / 2 - 4, docs.y + 62], curve: 30, color: P.ok, width: 3.5 })
  s += pill({ x: 392, y: 320, text: 'cd ../..', size: 18, mono: true, fill: P.ok, color: '#fff', weight: 800 })
  s += text('두 칸 올라가요', { x: 462, y: 320, size: 15, weight: 800, fill: shade(P.ok, -0.3), anchor: 'start', valign: 'middle' })
  return svg({ w: 640, h: 342, title: '경로는 계단 같아요: cd Documents/학교/6학년 은 me에서 Documents, 학교, 6학년으로 세 칸 내려가고, cd ../.. 는 6학년에서 Documents로 두 칸 올라가요. 빗금 하나가 계단 한 칸이에요', body: s })
}

// ───────────────────────────── u4-tab ─────────────────────────────

ART['u4-tab'] = () => {
  const size = 17
  let s = ''
  const row = (y, before, key, after, label, color) => {
    let r = ''
    const a = termBox({ x: 16, y, w: 232, h: 62, size, chrome: false, pad: 12, rows: [before] })
    const b = termBox({ x: 392, y, w: 232, h: 62, size, chrome: false, pad: 12, rows: [after] })
    r += a.svg + b.svg
    r += arrow({ from: [254, y + 31], to: [282, y + 31], color, width: 3 })
    r += key
    r += arrow({ from: [358, y + 31], to: [386, y + 31], color, width: 3 })
    r += pill({ x: 320, y: y + 88, text: label, size: 15, fill: color, color: '#fff', weight: 800 })
    return r
  }
  const pr = [{ t: '%', c: P.termInk }, GAP]
  s += row(14, [...pr, { t: 'cd Doc', c: '#fff', weight: 700 }, { cursor: true }],
    keycap({ x: 288, y: 4, w: 64, h: 54, symbol: '⇥', label: 'tab', pressed: true, color: P.brand }),
    [...pr, { t: 'cd Doc', c: '#fff', weight: 700 }, { t: 'uments/', c: P.termUser, weight: 800 }, { cursor: true }],
    'tab: 이름의 나머지를 채워요', P.brand)
  s += row(146, [...pr, { cursor: true }],
    keycap({ x: 293, y: 140, w: 54, h: 54, symbol: '▲', pressed: true, color: P.ok }),
    [...pr, { t: 'cd Documents/', c: P.termUser, weight: 800 }, { cursor: true }],
    '↑: 방금 친 명령을 다시 불러와요', P.ok)
  return svg({ w: 640, h: 262, title: 'cd Doc까지 치고 tab 키를 누르면 cd Documents/로 채워져요. 위쪽 화살표 키를 누르면 방금 친 명령이 다시 나와요', body: s })
}

// ───────────────────────────── u4-error ─────────────────────────────

ART['u4-error'] = () => {
  const size = 25
  let s = ''
  const parts = [{ t: 'zsh', c: P.termErr, weight: 800 }, { t: ':', c: P.termErr }, GAP, { t: 'command not found', c: P.termErr, weight: 800 }, { t: ':', c: P.termErr }, GAP, { t: 'sl', c: P.termErr, weight: 800 }]
  const tw = monoRun.width(parts, size)
  const x0 = 300 - tw / 2
  s += `<rect x="16" y="20" width="540" height="112" rx="16" fill="${P.shadow}" transform="translate(0 5)"/>`
  s += `<rect x="16" y="20" width="540" height="112" rx="16" fill="${P.termBg}"/>`
  s += monoRun([{ t: '%', c: P.termDim }, GAP, { t: 'sl', c: P.termDim }], { x: x0, y: 58, size: 20 }).svg
  const run = monoRun(parts, { x: x0, y: 106, size })
  s += run.svg
  const sp = run.spans
  s += bracket({ x0: sp[0].x0, x1: sp[0].x1, y: 144, label: '누가?', sub: 'zsh(명령 받는 프로그램)', color: P.info, size: 16, labelX: sp[0].x0 + 6 })
  s += bracket({ x0: sp[3].x0, x1: sp[3].x1, y: 144, label: '무슨 문제?', sub: '명령을 못 찾았어요', color: P.bad, size: 16 })
  s += bracket({ x0: sp[6].x0, x1: sp[6].x1, y: 144, label: '어떤 글자?', sub: '내가 친 sl', color: P.warnDark, size: 16, labelX: sp[6].x1 + 34 })
  s += mascot({ x: 596, y: 128, size: 62, mood: 'think' })
  s += `<circle cx="562" cy="58" r="20" fill="#fff" stroke="${P.inkSoft}" stroke-width="3"/>` + icon('search', { x: 562, y: 58, size: 26, color: P.inkSoft, sw: 2.6 })
  return svg({ w: 640, h: 262, title: '오류 메시지 zsh: command not found: sl 읽기: 명령을 받는 프로그램 zsh가, 명령을 못 찾았다고, 내가 친 sl 때문에 알려 줘요', body: s })
}

// ───────────────────────────── u4-hangul ─────────────────────────────

ART['u4-hangul'] = () => {
  let s = ''
  // 위: 키보드 L·S 키 → ㅣㄴ
  s += card({ x: 16, y: 14, w: 608, h: 146, r: 22, fill: '#fff', lip: 5 })
  s += keycap({ x: 40, y: 44, w: 76, h: 72, label: 'L', sub: 'ㅣ', pressed: true, color: P.bad })
  s += keycap({ x: 128, y: 44, w: 76, h: 72, label: 'S', sub: 'ㄴ', pressed: true, color: P.bad })
  s += text('한글 모드로 l s 를 치면', { x: 122, y: 140, size: 14, weight: 800, fill: P.inkSoft })
  s += arrow({ from: [216, 80], to: [252, 80], color: P.bad, width: 3 })
  const tb = termBox({ x: 260, y: 30, w: 350, h: 104, size: 17, chrome: false, pad: 14, rows: [[{ t: '%', c: P.termInk }, GAP, { t: 'ㅣㄴ', c: '#fff', weight: 800 }], [{ t: 'zsh: command not found: ㅣㄴ', c: P.termErr }]] })
  s += tb.svg
  // 아래: 입력 소스 바꾸기
  s += card({ x: 16, y: 178, w: 608, h: 120, r: 22, fill: '#fff', lip: 5 })
  s += text('메뉴 막대의 입력 소스', { x: 130, y: 212, size: 15, weight: 800, fill: P.inkSoft })
  const src = (x, label, ok) => `<rect x="${R(x - 24)}" y="226" width="48" height="40" rx="10" fill="${ok ? P.okSoft : P.badSoft}" stroke="${ok ? P.ok : P.bad}" stroke-width="2.5"/>` + text(label, { x, y: 254, size: 22, weight: 800, fill: ok ? P.okDark : P.badDark })
  s += src(86, '한', false)
  s += arrow({ from: [118, 246], to: [150, 246], color: P.inkSoft, width: 3 })
  s += src(180, 'A', true)
  s += mark(true, 210, 228, 11)
  s += text('명령은 영어(A) 모드에서!', { x: 420, y: 230, size: 19, weight: 800, fill: P.okDark })
  s += text('caps lock 키나 control + 스페이스 바로 바꿔요', { x: 420, y: 262, size: 15, weight: 700, fill: P.inkSoft })
  return svg({ w: 640, h: 312, title: '한글 모드에서 l, s 키를 치면 ㅣㄴ이 되어 zsh: command not found: ㅣㄴ이 나와요. 메뉴 막대의 입력 소스를 한에서 A로 바꿔요', body: s })
}

// ───────────────────────────── u4-quotes ─────────────────────────────

function quotesSpace() {
  let s = ''
  s += card({ x: 16, y: 14, w: 176, h: 270, r: 22, fill: '#fff', lip: 5 })
  s += folderIcon({ x: 104, y: 118, size: 96, label: '내 폴더', labelSize: 19 })
  s += text('이름 가운데에', { x: 104, y: 222, size: 14, weight: 700, fill: P.inkSoft })
  s += text('띄어쓰기가 있어요', { x: 104, y: 242, size: 14, weight: 700, fill: P.inkSoft })
  const size = 19
  const row = (y, cmd, chips, ok, note) => {
    let r = ''
    const tb = termBox({ x: 212, y, w: 412, h: 54, size, chrome: false, pad: 12, rows: [[{ t: '%', c: P.termInk }, GAP, { t: cmd, c: '#fff', weight: 800 }]] })
    r += tb.svg + mark(ok, 600, y + 27, 14)
    let cx = 226
    r += text('터미널이 보는 낱말:', { x: 226, y: y + 84, size: 14, weight: 800, fill: P.inkSoft, anchor: 'start' })
    cx = 226 + textWidth('터미널이 보는 낱말:', 14) + 10
    for (const c of chips) {
      const chip = wordChip(c.t, cx, y + 80, { color: c.color, size: 16 })
      r += chip.svg
      cx += chip.w + 8
    }
    r += text(note, { x: 226, y: y + 114, size: 14, weight: 700, fill: ok ? P.okDark : P.badDark, anchor: 'start' })
    return r
  }
  s += row(14, 'cd 내 폴더', [{ t: 'cd', color: P.inkSoft }, { t: '내', color: P.bad }, { t: '폴더', color: P.bad }], false, '‘내’와 ‘폴더’ 두 개로 쪼개졌어요')
  s += row(154, 'cd "내 폴더"', [{ t: 'cd', color: P.inkSoft }, { t: '내 폴더', color: P.ok }], true, '따옴표 안은 한 덩어리 이름이에요')
  return svg({ w: 640, h: 296, title: '띄어쓰기가 있는 이름: cd 내 폴더는 내, 폴더 두 낱말로 쪼개져서 안 되고, cd "내 폴더"처럼 따옴표로 감싸면 한 덩어리 이름이 돼요', body: s })
}

function quotesDquote() {
  let s = ''
  const size = 19
  const tb = termBox({
    x: 16, y: 14, w: 400, h: 214, size, title: 'me — -zsh',
    rows: [
      [...promptParts('~'), { t: 'cd "내 폴더', c: '#fff', weight: 700 }],
      [{ t: 'dquote>', c: P.termHint, weight: 800 }, GAP],
      [{ t: 'dquote>', c: P.termHint, weight: 800 }, GAP, { t: '^C', c: P.termErr, weight: 800 }],
      [...promptParts('~'), { cursor: true }],
    ],
  })
  s += tb.svg
  const dq = tb.rows[1].spans[0]
  s += `<rect x="${R(dq.x0 - 5)}" y="${R(tb.rows[1].y - size - 1)}" width="${R(dq.x1 - dq.x0 + 10)}" height="${R(size * 1.45)}" rx="8" fill="none" stroke="${P.warn}" stroke-width="2.6"/>`
  s += callout({ x: 240, y: 262, text: '따옴표를 안 닫아서 계속 기다려요', to: [(dq.x0 + dq.x1) / 2, tb.rows[1].y + 8], size: 15 })
  s += card({ x: 432, y: 14, w: 192, h: 214, r: 22, fill: '#fff', lip: 5 })
  s += text('빠져나오기', { x: 528, y: 48, size: 17, weight: 800, fill: P.ink })
  s += comboKeys(['control', 'C'], { x: 528, y: 66, h: 62, color: P.bad })
  s += text('control 키를 누른 채', { x: 528, y: 166, size: 14, weight: 700, fill: P.inkSoft })
  s += text('C를 눌러요', { x: 528, y: 186, size: 14, weight: 700, fill: P.inkSoft })
  s += mascot({ x: 600, y: 300, size: 48, mood: 'oops' })
  return svg({ w: 640, h: 304, title: 'cd "내 폴더처럼 따옴표를 닫지 않으면 dquote>가 나와 계속 기다려요. control + C를 누르면 ^C가 찍히고 다시 프롬프트로 돌아와요', body: s })
}

ART['u4-quotes'] = (o = {}) => (o.mode === 'dquote' ? quotesDquote() : quotesSpace())

// ───────────────────────────── u4-side-by-side ─────────────────────────────

ART['u4-side-by-side'] = () => {
  let s = ''
  s += `<rect x="16" y="14" width="608" height="262" rx="18" fill="${P.aluDark}"/>`
  s += wallpaper({ x: 22, y: 20, w: 596, h: 250, r: 13, tone: 'ocean' })
  // 왼쪽: 브라우저 (이 사이트)
  s += macWindow({
    x: 30, y: 30, w: 288, h: 230, title: '브라우저', titleSize: 12.5, bar: 28,
    body: ({ w }) => {
      let b = `<rect x="12" y="10" width="${w - 24}" height="22" rx="11" fill="${P.sidebar}"/>`
      b += mascot({ x: 54, y: 116, size: 52, mood: 'happy' })
      b += [0, 1, 2, 3].map((i) => `<rect x="98" y="${54 + i * 22}" width="${[150, 120, 160, 96][i]}" height="10" rx="5" fill="${i ? P.paperLine : P.brand}"/>`).join('')
      b += `<rect x="98" y="150" width="96" height="30" rx="15" fill="${P.brand}"/>`
      return b
    },
  })
  // 오른쪽: 터미널
  s += terminalWindow({ x: 322, y: 30, w: 288, h: 230, fontSize: 14, lines: [{ prompt: true, text: 'pwd' }, '/Users/me', { prompt: true, text: '' }] })
  // 아래: 단축키
  const combo = (cx, dir, label) => comboKeys(['fn', 'control', dir], { x: cx, y: 292, h: 42 }) + text(label, { x: cx, y: 356, size: 15, weight: 800, fill: P.inkSoft })
  s += combo(170, '←', '브라우저 창은 왼쪽 반으로')
  s += combo(470, '→', '터미널 창은 오른쪽 반으로')
  return svg({ w: 640, h: 368, title: '화면 왼쪽 반에는 브라우저(이 사이트), 오른쪽 반에는 터미널. 창을 누르고 fn + control + 왼쪽/오른쪽 화살표로 나란히 놓아요', body: s })
}

// ───────────────────────────── u4-paste-warning ─────────────────────────────

ART['u4-paste-warning'] = () => {
  let s = ''
  s += `<g opacity=".55">${terminalWindow({ x: 30, y: 16, w: 580, h: 250, fontSize: 15, lines: [{ prompt: true, text: '' }] })}</g>`
  // 경고 창 (글자는 버전마다 달라서 줄로만 그려요)
  const dx = 150
  const dy = 52
  s += `<rect x="${dx}" y="${dy + 6}" width="340" height="206" rx="18" fill="${P.shadow}"/>`
  s += `<rect x="${dx}" y="${dy}" width="340" height="206" rx="18" fill="#fff" stroke="${P.windowEdge}" stroke-width="1.5"/>`
  s += `<circle cx="${dx + 170}" cy="${dy + 40}" r="24" fill="${P.warnSoft}"/>` + icon('warning', { x: dx + 170, y: dy + 39, size: 32, color: P.warnDark, sw: 2.6 })
  s += [0, 1, 2].map((i) => `<rect x="${dx + 50 + (i === 2 ? 40 : 0)}" y="${dy + 80 + i * 18}" width="${i === 2 ? 160 : 240}" height="9" rx="4.5" fill="${P.paperLine}"/>`).join('')
  // 버튼 두 개: 하나는 '그래도 붙여넣기'
  s += `<rect x="${dx + 20}" y="${dy + 148}" width="130" height="38" rx="10" fill="${P.sidebar}" stroke="${P.windowEdge}"/>`
  s += `<rect x="${dx + 50}" y="${dy + 163}" width="70" height="8" rx="4" fill="${P.paperEdge}"/>`
  s += `<rect x="${dx + 162}" y="${dy + 148}" width="158" height="38" rx="10" fill="${P.sidebar}" stroke="${P.windowEdge}"/>`
  s += text('그래도 붙여넣기', { x: dx + 241, y: dy + 167, size: 15, weight: 700, fill: P.ink, valign: 'middle' })
  // 누르지 않아요 표시 (글자는 가리지 않아요)
  s += `<rect x="${dx + 155}" y="${dy + 141}" width="172" height="52" rx="14" fill="none" stroke="${P.bad}" stroke-width="4"/>`
  s += callout({ x: 514, y: 300, text: '모르는 명령이면 누르지 않아요', to: [dx + 290, dy + 194], size: 15, active: true, color: P.bad, fill: P.bad })
  s += mascot({ x: 70, y: 318, size: 58, mood: 'oops' })
  s += text('창 모양과 글은 macOS 버전마다 조금 달라요', { x: 248, y: 306, size: 13, weight: 700, fill: P.inkFaint })
  return svg({ w: 640, h: 326, title: '웹에서 복사한 명령을 터미널에 붙여 넣으면 경고 창이 뜰 수 있어요. 모르는 명령이면 그래도 붙여넣기 버튼을 누르지 않아요', body: s })
}

// ───────────────────────────── u4-island ─────────────────────────────

function lighthouse(x, base, found) {
  // x = 가운데, base = 바닥 y. 층: 1층(아래) → 2층 → 꼭대기
  let s = ''
  const H = 178
  const top = base - H
  const wB = 64
  const wT = 40
  const at = (t) => [x - (wB + (wT - wB) * t) / 2, x + (wB + (wT - wB) * t) / 2]
  const band = (t0, t1, fill) => {
    const [a0, b0] = at(t0)
    const [a1, b1] = at(t1)
    return `<path d="M${R(a0)} ${R(base - H * t0)}L${R(b0)} ${R(base - H * t0)}L${R(b1)} ${R(base - H * t1)}L${R(a1)} ${R(base - H * t1)}Z" fill="${fill}"/>`
  }
  s += band(0, 0.82, '#fff')
  s += band(0.18, 0.32, P.bad) + band(0.5, 0.64, P.bad)
  const [ta, tb] = at(0.82)
  s += `<path d="M${R(ta)} ${R(base - H * 0.82)}L${R(tb)} ${R(base - H * 0.82)}L${R(tb)} ${R(base - H * 0.82)}" stroke="${P.ink}"/>`
  s += `<rect x="${R(x - 26)}" y="${R(top + 4)}" width="52" height="30" rx="6" fill="${found ? P.sun : '#FFF6C9'}" stroke="${P.ink}" stroke-width="2.5"/>`
  s += `<path d="M${R(x - 30)} ${R(top + 6)}L${R(x)} ${R(top - 18)}L${R(x + 30)} ${R(top + 6)}Z" fill="${P.bad}" stroke="${P.ink}" stroke-width="2.5" stroke-linejoin="round"/>`
  s += `<path d="M${R(at(0)[0])} ${R(base)}L${R(ta)} ${R(base - H * 0.82)}M${R(at(0)[1])} ${R(base)}L${R(tb)} ${R(base - H * 0.82)}" stroke="${P.ink}" stroke-width="2.5"/>`
  s += `<path d="M${R(x - 38)} ${R(base - H * 0.82)}H${R(x + 38)}" stroke="${P.ink}" stroke-width="4" stroke-linecap="round"/>`
  // 층 이름표 (오른쪽)
  const floors = [['1층', 0.1], ['2층', 0.42], ['꼭대기', 0.9]]
  for (const [label, t] of floors) {
    const y = base - H * t
    s += `<path d="M${R(at(t)[1] + 4)} ${R(y)}H${R(x + 40)}" stroke="${P.inkFaint}" stroke-width="2" stroke-dasharray="3 4"/>`
    s += pill({ x: x + 40 + pill.measure({ text: label, size: 13 }).w / 2, y, text: label, size: 13, fill: '#fff', stroke: P.lineStrong, sw: 1.5 })
  }
  if (found) {
    s += `<circle cx="${x}" cy="${R(top + 19)}" r="40" fill="${alpha(P.sun, 0.35)}"/>`
    s += sparkle({ x: x - 44, y: top - 6, size: 16 }) + sparkle({ x: x + 36, y: top - 26, size: 12 }) + sparkle({ x: x - 30, y: top + 44, size: 10, color: P.warn })
  }
  return s
}

ART['u4-island'] = (o = {}) => {
  const found = Boolean(o.found)
  let s = ''
  const id = uid('sea')
  s += `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#BFE8FA"/><stop offset="1" stop-color="#8FD3F2"/></linearGradient></defs>`
  s += `<rect x="12" y="10" width="616" height="356" rx="26" fill="url(#${id})"/>`
  for (const [x, y] of [[50, 60], [96, 320], [580, 330], [560, 62], [300, 340]]) s += `<path d="M${x} ${y}q9 -8 18 0t18 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>`
  // 섬
  s += `<path d="M70 210Q62 120 170 96Q280 66 380 84Q520 70 560 150Q600 236 540 300Q440 350 300 340Q150 352 96 300Q70 270 70 210Z" fill="${P.sand}" stroke="#E2C27E" stroke-width="3"/>`
  s += `<path d="M110 214Q110 140 200 120Q300 98 390 112Q500 104 520 170Q540 240 480 286Q400 318 300 312Q180 320 140 286Q110 256 110 214Z" fill="#CDEBA9"/>`
  // 길
  const hub = [300, 196]
  const pts = { dock: [148, 268], forest: [214, 150], cave: [372, 146], light: [440, 262] }
  for (const k of Object.keys(pts)) {
    const [x, y] = pts[k]
    s += `<path d="M${hub[0]} ${hub[1]}Q${R((hub[0] + x) / 2)} ${R(Math.min(hub[1], y) - 20)} ${x} ${y}" fill="none" stroke="#B08A4E" stroke-width="3.5" stroke-dasharray="2 8" stroke-linecap="round"/>`
  }
  // 장소 그림
  // 선착장: 나무 다리 + 배
  s += `<rect x="70" y="292" width="74" height="14" rx="3" fill="${P.wood}" stroke="${P.woodDark}" stroke-width="2"/>`
  s += [78, 96, 114, 132].map((x) => `<path d="M${x} 306V318" stroke="${P.woodDark}" stroke-width="3"/>`).join('')
  s += `<path d="M30 316Q52 334 82 316Z" fill="${P.bad}" stroke="${P.ink}" stroke-width="2"/><path d="M56 316V292L72 308Z" fill="#fff" stroke="${P.ink}" stroke-width="2" stroke-linejoin="round"/>`
  // 숲: 나무 셋
  const treeAt = (x, y, k = 1) => `<rect x="${R(x - 3 * k)}" y="${R(y)}" width="${R(6 * k)}" height="${R(16 * k)}" fill="${P.woodDark}"/><circle cx="${x}" cy="${R(y - 6 * k)}" r="${R(15 * k)}" fill="#5DBB63" stroke="#3E9A47" stroke-width="2"/>`
  s += treeAt(150, 126) + treeAt(176, 112, 1.15) + treeAt(124, 150, 0.9)
  // 동굴
  s += `<path d="M404 132Q404 96 436 96Q468 96 468 132Z" fill="#8C8F9C" stroke="${P.ink}" stroke-width="2.5"/><path d="M420 132Q420 112 436 112Q452 112 452 132Z" fill="#3A3D4A"/>`
  // 등대
  s += lighthouse(526, 288, found)
  // 폴더 표지판
  const place = (k, label, size = 40) => folderIcon({ x: pts[k][0], y: pts[k][1], size, label, labelSize: 15, labelHalo: '#F3FAE6' })
  s += folderIcon({ x: hub[0], y: hub[1], size: 46, label: '보물섬', labelSize: 16, labelHalo: '#F3FAE6', highlight: found ? false : P.brand })
  s += place('dock', '선착장')
  s += place('forest', '숲')
  s += place('cave', '동굴')
  s += place('light', '등대')
  if (found) {
    s += mascot({ x: 470, y: 120, size: 50, mood: 'cheer' })
    s += pill({ x: 526, y: 34, text: '보물상자 발견!', size: 15, fill: P.warnDark, color: '#fff', weight: 800 })
  } else {
    s += mascot({ x: 346, y: 252, size: 46, mood: 'happy' })
    s += `<text x="526" y="76" text-anchor="middle" font-size="34" font-weight="900" fill="${P.bad}" font-family="${MONO}">?</text>`
  }
  return svg({ w: 640, h: 376, title: found ? '보물섬 지도: 등대 꼭대기에서 보물상자를 찾았어요' : '보물섬 지도: 보물섬 폴더 안에 선착장, 숲, 동굴, 등대가 있고, 등대는 1층, 2층, 꼭대기로 올라가요. 보물은 어디 있을까요?', body: s })
}

export default ART
