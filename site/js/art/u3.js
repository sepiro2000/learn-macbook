// 유닛 3 전용 그림 — '컴퓨터 속 지도: 나무와 경로' (paths). 모두 kit.js 부품으로 그려요. 안내: docs/ART.md
//
//   u3-tree          레슨용 나무 그림: 공용 'tree'보다 폭을 좁게(기본 520) 그리고 글자를 크게(기본 18) 해서
//                    좁은 화면(720px)·옆 칸(1280px)에서도 이름이 읽혀요 (opts: spec, here, highlight, hereLabel, w, h, maxIcon, labelSize)
//   u3-upside-down   진짜 나무(뿌리가 땅 아래) ↔ 컴퓨터 속 나무(뿌리가 맨 위)
//   u3-family        me 폴더 기준 가족: 부모 폴더(사용자) · 자식 폴더(데스크탑·문서·사진, 서로 형제)
//   u3-slashes       맨 앞 / = 뿌리, 중간 / = 칸막이(안으로)
//   u3-path-on-tree  경로 조각 하나 = 나무 한 층 (/Users/me/Documents/숙제.txt, 한 줄에 한 층)
//   u3-tilde         ~ = /Users/me (홈 폴더 줄임말)
//   u3-two-names     Finder의 한국어 이름 ↔ 진짜 영어 이름 (opts.highlight: '문서' 또는 'Documents')
//   u3-pathbar       Finder 경로 막대 ↔ 경로 글자 (보기 > 경로 막대 보기, ⌥⌘P)
//   u3-abs-vs-rel    절대 경로(뿌리에서 출발) vs 상대 경로(깜빡이 자리에서 출발) (opts.mode: 'both'·'abs'·'rel')
//   u3-dots          . = 지금 여기, .. = 부모 폴더, ../.. = 두 칸 위
//   u3-goto          Finder '폴더로 이동'(⇧⌘G) 입력 칸 (opts.path)
//   u3-treasure-map  보스: 보물섬 지도와 경로 카드 (opts.found: true면 보물을 찾은 모습)
//   u3-url-path      웹 주소 속에도 경로가 있어요

import {
  PALETTE as P, LEVEL_COLORS, R, uid, esc, shade, mix, alpha, textWidth, text, svg, pill, callout, arrow, icon,
  folderIcon, fileIcon, driveIcon, folderGlyphFor, tree, card, mascot, sparkle, wallpaper, softShadow, comboKeys,
  finderWindow, numberBubble, keycap, MONO,
} from './kit.js'

const ART = {}

// ───────────────────────────── 도우미 ─────────────────────────────

function cleanName(n) {
  const s = String(n?.name ?? '')
  return s === '/' ? '/' : s.replace(/\/$/, '')
}
function joinPath(parent, name) {
  if (parent === null) return name
  if (parent === '/') return '/' + name
  return parent + '/' + name
}

/**
 * kit tree()와 똑같은 방법으로 노드 자리를 계산해요(그 위에 꼬리표·화살표를 얹을 때).
 * kit tree()에 넘기는 x, y, w, h, nodes, localize, maxIcon, labelSize를 그대로 넣어요.
 * → { nodes: [{ path, name, depth, x, y, parent, kids }], at(path), isz, fs }
 * (kit.js tree()의 자리 계산이 바뀌면 여기도 같이 바꿔야 해요)
 */
function treeLayout(o) {
  const { x = 0, y = 0, w = 640, h = 360, localize = false, maxIcon = 64 } = o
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
  walk(o.nodes, 0, null, null)
  const slotW = w / Math.max(1, leaves)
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
  const byPath = new Map(all.map((n) => [n.path, n]))
  return { nodes: all, at: (p) => byPath.get(p), isz, fs, slotW, levelH }
}

/** 고정폭 글자를 색 조각으로 이어 쓰기. parts: [{ t, c, weight? }] → { svg, spans: [{ x0, x1 }], w } (x = 왼쪽, y = 글자 바닥선) */
function monoRun(parts, { x = 0, y = 0, size = 24, weight = 800 } = {}) {
  let cx = x
  let s = ''
  const spans = []
  for (const p of parts) {
    const w = textWidth(p.t, size, { mono: true })
    s += text(p.t, { x: cx, y, size, weight: p.weight ?? weight, fill: p.c ?? P.ink, anchor: 'start', mono: true, fit: w })
    spans.push({ x0: cx, x1: cx + w })
    cx += w
  }
  return { svg: s, spans, w: cx - x }
}
monoRun.width = (parts, size = 24) => parts.reduce((a, p) => a + textWidth(p.t, size, { mono: true }), 0)

/** 아래로 열린 꺾쇠(브래킷) + 가운데 라벨 알약. x0~x1 = 폭, y = 꺾쇠 윗선 */
function bracket({ x0, x1, y, label = '', color = P.inkSoft, size = 15, depth = 10, fill = '#fff', ink } = {}) {
  const mid = (x0 + x1) / 2
  let s = `<path d="M${R(x0)} ${R(y)}V${R(y + depth * 0.6)}Q${R(x0)} ${R(y + depth)} ${R(x0 + depth * 0.5)} ${R(y + depth)}H${R(mid - 8)}L${R(mid)} ${R(y + depth + 7)}L${R(mid + 8)} ${R(y + depth)}H${R(x1 - depth * 0.5)}Q${R(x1)} ${R(y + depth)} ${R(x1)} ${R(y + depth * 0.6)}V${R(y)}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`
  if (label) s += pill({ x: mid, y: y + depth + 7 + size * 1.05, text: label, size, fill, color: ink ?? shade(color, -0.25), stroke: color, sw: 2 })
  return s
}

/** 작은 꼬리표(진한 알약) — 노드 옆 역할 표시. anchor: 'start'면 x = 왼쪽 끝 */
function tag(t, x, y, color, { size = 14, anchor = 'start' } = {}) {
  const m = pill.measure({ text: t, size })
  const cx = anchor === 'start' ? x + m.w / 2 : anchor === 'end' ? x - m.w / 2 : x
  return pill({ x: cx, y, text: t, size, fill: color, color: '#fff', weight: 800 })
}

/** 갈색 나뭇가지(휜 선) */
function branch(from, to, width, color = P.woodDark) {
  const my = (from[1] + to[1]) / 2
  return `<path d="M${R(from[0])} ${R(from[1])}C${R(from[0])} ${R(my)} ${R(to[0])} ${R(my)} ${R(to[0])} ${R(to[1])}" fill="none" stroke="${color}" stroke-width="${R(width)}" stroke-linecap="round"/>`
}

/** 작은 잎사귀 하나 (x,y = 가운데, rot = 기울기) */
function leaf(x, y, rot = 0, size = 12, color = P.grass) {
  const e = shade(color, -0.25)
  return `<g transform="translate(${R(x)} ${R(y)}) rotate(${R(rot)})"><path d="M0 ${R(-size)}Q${R(size * 0.75)} 0 0 ${R(size)}Q${R(-size * 0.75)} 0 0 ${R(-size)}Z" fill="${color}" stroke="${e}" stroke-width="1.5"/><path d="M0 ${R(-size * 0.7)}V${R(size * 0.7)}" stroke="${e}" stroke-width="1.2"/></g>`
}

// ───────────────────────────── u3-tree ─────────────────────────────

const DEFAULT_U3_TREE = {
  name: '/', label: 'Macintosh HD',
  children: [
    { name: 'Applications/', label: '응용 프로그램' },
    { name: 'Users', label: '사용자', children: [{ name: 'me', kind: 'home', children: [{ name: 'Desktop/', label: '데스크탑' }, { name: 'Documents/', label: '문서' }, { name: 'Pictures/', label: '사진' }] }] },
  ],
}

ART['u3-tree'] = (o = {}) => {
  const spec = o.spec ?? DEFAULT_U3_TREE
  const w = o.w ?? 520
  const h = o.h ?? 360
  const body = tree({
    x: 10, y: 14, w: w - 20, h: h - 26, nodes: spec, here: o.here, highlight: o.highlight, hereLabel: o.hereLabel,
    hereMood: o.hereMood, maxIcon: o.maxIcon ?? 64, labelSize: o.labelSize ?? 18, color: o.color,
  })
  const names = []
  const walk = (n) => { names.push(String(n.label ?? n.name).replace(/\/$/, '')); (n.children ?? []).forEach(walk) }
  walk(spec)
  const extra = (o.here ? ` — 깜빡이는 ${o.here}에 있어요` : '') + (o.highlight ? ` — 뿌리에서 ${o.highlight}까지 가는 길이 칠해져 있어요` : '')
  return svg({ w, h, title: `거꾸로 선 나무 그림(폴더 구조): ${names.slice(0, 14).join(', ')}${extra}`, body })
}

// ───────────────────────────── u3-upside-down ─────────────────────────────

ART['u3-upside-down'] = () => {
  let s = ''
  // 왼쪽: 진짜 나무
  const L = { x: 16, y: 14, w: 268, h: 330 }
  const lc = L.x + L.w / 2
  const ground = 214
  const clip = uid('soil')
  s += card({ x: L.x, y: L.y, w: L.w, h: L.h, r: 24, fill: '#fff', lip: 6 })
  s += `<defs><clipPath id="${clip}"><rect x="${L.x}" y="${L.y}" width="${L.w}" height="${L.h}" rx="24"/></clipPath></defs>`
  s += `<g clip-path="url(#${clip})">`
  s += `<rect x="${L.x}" y="${L.y}" width="${L.w}" height="${ground - L.y}" fill="${mix(P.sky, '#FFFFFF', 0.45)}"/>`
  s += `<rect x="${L.x}" y="${ground}" width="${L.w}" height="${L.y + L.h - ground}" fill="#F1DDC0"/>`
  for (const [dx, dy] of [[-96, 40], [-60, 92], [70, 30], [100, 104], [-20, 120], [40, 70]]) s += `<circle cx="${R(lc + dx)}" cy="${R(ground + dy)}" r="4" fill="#E2C6A0"/>`
  s += '</g>'
  s += `<path d="M${L.x + 2} ${ground}H${L.x + L.w - 2}" stroke="${P.grass}" stroke-width="7" stroke-linecap="round"/>`
  // 뿌리 (땅 아래)
  const rootC = shade(P.woodDark, -0.05)
  s += branch([lc, ground - 2], [lc - 62, ground + 92], 7, rootC)
  s += branch([lc, ground - 2], [lc + 4, ground + 108], 7, rootC)
  s += branch([lc, ground - 2], [lc + 62, ground + 86], 7, rootC)
  s += branch([lc - 36, ground + 54], [lc - 84, ground + 64], 3.5, rootC)
  s += branch([lc + 34, ground + 50], [lc + 90, ground + 58], 3.5, rootC)
  s += branch([lc + 2, ground + 70], [lc - 20, ground + 112], 3, rootC)
  // 줄기 + 잎
  s += `<path d="M${lc - 15} ${ground + 2}L${lc - 8} ${ground - 82}H${lc + 8}L${lc + 15} ${ground + 2}Z" fill="${P.woodDark}"/>`
  s += branch([lc, ground - 60], [lc - 40, ground - 100], 6, P.woodDark)
  s += branch([lc, ground - 64], [lc + 42, ground - 104], 6, P.woodDark)
  const g1 = P.grass
  s += `<circle cx="${lc - 46}" cy="${ground - 108}" r="36" fill="${shade(g1, -0.1)}"/>`
  s += `<circle cx="${lc + 46}" cy="${ground - 108}" r="36" fill="${shade(g1, -0.1)}"/>`
  s += `<circle cx="${lc}" cy="${ground - 120}" r="48" fill="${g1}"/>`
  s += `<circle cx="${lc - 14}" cy="${ground - 140}" r="18" fill="${shade(g1, 0.22)}"/>`
  for (const [dx, dy] of [[-48, -96], [28, -134], [52, -100], [-12, -104]]) s += `<circle cx="${lc + dx}" cy="${ground + dy}" r="6.5" fill="${P.bad}"/><circle cx="${lc + dx - 2}" cy="${ground + dy - 2}" r="2" fill="#fff" opacity=".6"/>`
  s += pill({ x: lc, y: L.y + 30, text: '진짜 나무', size: 16, fill: P.okSoft, color: P.okDark, stroke: P.ok, sw: 2 })
  s += callout({ x: lc + 62, y: L.y + L.h - 22, text: '뿌리는 땅 아래', to: [lc + 40, ground + 58], size: 15 })

  // 가운데: 뒤집기
  const mx = 320
  const my = 196
  s += arrow({ from: [mx - 22, my - 34], to: [mx + 22, my - 34], curve: 20, color: P.brand, width: 3.5 })
  s += arrow({ from: [mx + 22, my + 30], to: [mx - 22, my + 30], curve: 20, color: P.brand, width: 3.5 })
  s += text('뒤집기', { x: mx, y: my, size: 15, weight: 900, fill: P.brandDark, valign: 'middle' })

  // 오른쪽: 컴퓨터 속 나무 (뿌리가 맨 위)
  const Rt = { x: 356, y: 14, w: 268, h: 330 }
  const rc = Rt.x + Rt.w / 2
  s += card({ x: Rt.x, y: Rt.y, w: Rt.w, h: Rt.h, r: 24, fill: '#fff', lip: 6 })
  s += pill({ x: rc, y: Rt.y + 30, text: '컴퓨터 속 나무', size: 16, fill: P.infoSoft, color: shade(P.info, -0.35), stroke: P.info, sw: 2 })
  const dY = 96
  const fY = 206
  const lY = 292
  const fx = [rc - 64, rc + 64]
  s += branch([rc, dY + 36], [rc, dY + 58], 10)
  s += branch([rc, dY + 56], [fx[0], fY - 22], 7)
  s += branch([rc, dY + 56], [fx[1], fY - 22], 7)
  s += branch([fx[0], fY + 42], [fx[0], lY - 22], 5)
  s += branch([fx[1], fY + 42], [fx[1], lY - 22], 5)
  s += leaf(fx[0] - 26, lY - 4, -40, 10)
  s += leaf(fx[1] + 28, lY - 4, 40, 10)
  s += leaf(fx[1] - 30, lY + 2, -30, 9, shade(P.grass, 0.15))
  s += driveIcon({ x: rc, y: dY, size: 60, label: 'Macintosh HD', labelSize: 16 })
  s += callout({ x: rc + 92, y: dY + 2, text: '뿌리 /', to: [rc + 31, dY - 4], size: 15, active: true })
  s += folderIcon({ x: fx[0], y: fY, size: 50, label: '응용 프로그램', labelSize: 16, glyph: 'apps' })
  s += folderIcon({ x: fx[1], y: fY, size: 50, label: '사용자', labelSize: 16, glyph: 'users' })
  s += fileIcon({ x: fx[0], y: lY, size: 44, ext: 'app', app: 'calculator', label: '계산기', labelSize: 16 })
  s += folderIcon({ x: fx[1], y: lY, size: 44, label: 'me', labelSize: 16, glyph: 'house' })
  return svg({ w: 640, h: 360, title: '진짜 나무는 뿌리가 땅 아래에 있지만, 컴퓨터 속 나무는 거꾸로 서서 뿌리(Macintosh HD, /)가 맨 위에 있어요', body: s })
}

// ───────────────────────────── u3-family ─────────────────────────────

const FAMILY_SPEC = {
  name: 'Users', label: '사용자',
  children: [{ name: 'me', kind: 'home', children: [{ name: 'Desktop/', label: '데스크탑' }, { name: 'Documents/', label: '문서' }, { name: 'Pictures/', label: '사진' }] }],
}

ART['u3-family'] = () => {
  // me 폴더 하나를 기준으로 봐요: 바로 위 = 부모 폴더, 바로 아래 = 자식 폴더(서로 형제)
  const W = 520
  const area = { x: 20, y: 16, w: W - 40, h: 280, nodes: FAMILY_SPEC, maxIcon: 60, labelSize: 19 }
  const L = treeLayout(area)
  let s = tree({ ...area, highlight: 'Users/me', color: P.brand })
  const me = L.at('Users/me')
  const users = L.at('Users')
  const kids = me.kids
  const half = L.isz / 2
  s += tag('부모 폴더', users.x + half + 16, users.y - 2, P.warnDark, { size: 17 })
  s += tag('기준: me', me.x + half + 16, me.y - 2, P.brand, { size: 17 })
  const y0 = kids[0].y + L.isz * 0.42 + L.fs * 1.5 + 6
  s += bracket({ x0: kids[0].x - 46, x1: kids[kids.length - 1].x + 46, y: y0, label: '자식 폴더 (서로 형제)', color: P.ok, size: 17 })
  return svg({ w: W, h: y0 + 62, title: 'me 폴더를 기준으로 본 폴더 가족: 바로 위 사용자 폴더가 부모 폴더, 바로 아래 데스크탑·문서·사진이 자식 폴더예요. 자식 폴더끼리는 서로 형제예요', body: s })
}

// ───────────────────────────── u3-slashes ─────────────────────────────

ART['u3-slashes'] = () => {
  let s = ''
  // 1) 경로 글자
  s += card({ x: 16, y: 14, w: 608, h: 150, r: 22, fill: '#fff', lip: 5 })
  const fs = 32
  const parts = [
    { t: '/', c: P.brand, k: 'root' }, { t: 'Users' }, { t: '/', c: P.warnDark, k: 'sep' }, { t: 'me' },
    { t: '/', c: P.warnDark, k: 'sep' }, { t: 'Documents' }, { t: '/', c: P.warnDark, k: 'sep' }, { t: '숙제.txt' },
  ]
  const tw = monoRun.width(parts, fs)
  const x0 = 320 - tw / 2
  const base = 72
  let cx = x0
  const slashX = []
  for (const p of parts) {
    const w = textWidth(p.t, fs, { mono: true })
    if (p.k === 'root') s += `<circle cx="${R(cx + w / 2)}" cy="${R(base - fs * 0.34)}" r="${R(fs * 0.62)}" fill="${P.brandSoft}" stroke="${P.brand}" stroke-width="2.5"/>`
    if (p.k === 'sep') s += `<rect x="${R(cx - 2)}" y="${R(base - fs * 0.92)}" width="${R(w + 4)}" height="${R(fs * 1.16)}" rx="6" fill="${P.warnSoft}" stroke="${P.warn}" stroke-width="2"/>`
    if (p.k) slashX.push({ x: cx + w / 2, k: p.k })
    cx += w
  }
  s += monoRun(parts, { x: x0, y: base, size: fs }).svg
  const root = slashX.find((q) => q.k === 'root')
  const seps = slashX.filter((q) => q.k === 'sep')
  const ly = 136
  s += `<path d="M${R(root.x)} ${R(base + 14)}V${R(ly - 16)}" stroke="${P.brand}" stroke-width="2.6" stroke-linecap="round"/>`
  const rootLabel = '맨 앞 / = 뿌리'
  const rw = pill.measure({ text: rootLabel, size: 16 }).w
  s += pill({ x: Math.max(26 + rw / 2, root.x), y: ly, text: rootLabel, size: 16, fill: P.brand, color: '#fff', weight: 800 })
  const sepLabel = '중간 / = 칸막이 (그 안으로)'
  const sx = (seps[0].x + seps[seps.length - 1].x) / 2 + 30
  for (const q of seps) s += `<path d="M${R(q.x)} ${R(base + 14)}Q${R(q.x)} ${R(ly - 22)} ${R(sx + (q.x - sx) * 0.3)} ${R(ly - 15)}" fill="none" stroke="${P.warn}" stroke-width="2.6" stroke-linecap="round"/>`
  s += pill({ x: sx, y: ly, text: sepLabel, size: 16, fill: P.warn, color: P.ink, weight: 800 })

  // 2) 같은 길을 그림으로
  const top = 186
  s += card({ x: 16, y: top, w: 608, h: 140, r: 22, fill: '#fff', lip: 5 })
  const iy = top + 52
  const xs = [74, 196, 318, 440, 562]
  const sz = 54
  const steps = [
    (x) => driveIcon({ x, y: iy, size: sz + 4, label: '/', sublabel: 'Macintosh HD', labelSize: 16 }),
    (x) => folderIcon({ x, y: iy, size: sz, label: 'Users', sublabel: '사용자', labelSize: 16, glyph: 'users' }),
    (x) => folderIcon({ x, y: iy, size: sz, label: 'me', sublabel: '홈 폴더', labelSize: 16, glyph: 'house' }),
    (x) => folderIcon({ x, y: iy, size: sz, label: 'Documents', sublabel: '문서', labelSize: 16, glyph: 'doc' }),
    (x) => fileIcon({ x, y: iy, size: sz, ext: 'txt', label: '숙제.txt', labelSize: 16 }),
  ]
  for (let i = 0; i < xs.length - 1; i++) {
    const a = xs[i] + 36
    const b = xs[i + 1] - 36
    s += arrow({ from: [a, iy], to: [b, iy], color: P.warn, width: 3.2 })
    s += `<rect x="${R((a + b) / 2 - 11)}" y="${R(iy - 34)}" width="22" height="24" rx="6" fill="${P.warnSoft}" stroke="${P.warn}" stroke-width="1.8"/>`
    s += text('/', { x: (a + b) / 2, y: iy - 22, size: 18, weight: 800, fill: P.warnDark, mono: true, valign: 'middle' })
  }
  xs.forEach((x, i) => (s += steps[i](x)))
  return svg({ w: 640, h: top + 152, title: '경로 /Users/me/Documents/숙제.txt: 맨 앞의 /는 뿌리(Macintosh HD), 중간의 /는 그 폴더 안으로 들어간다는 칸막이예요', body: s })
}

// ───────────────────────────── u3-path-on-tree ─────────────────────────────

ART['u3-path-on-tree'] = () => {
  // 한 줄 = 나무 한 층. 왼쪽 경로 조각과 오른쪽 나무의 같은 줄이 같은 폴더예요.
  // (kit tree()는 층마다 이름이 아이콘 아래에 붙어 5층이면 너무 작아져서, 이름을 오른쪽에 붙여 직접 그려요)
  const W = 580
  const rows = [38, 96, 154, 212, 270]
  const sx = 262 // 나무 줄기(경로가 지나는 폴더들)의 x
  const isz = 42
  const lineC = '#CDBDA4'
  const segs = ['/', 'Users/', 'me/', 'Documents/', '숙제.txt']
  const names = ['Macintosh HD', 'Users', 'me', 'Documents', '숙제.txt']
  let s = ''
  // 1) 옆 가지(경로가 지나지 않는 형제들): 흐리게
  const sib = (x, y, label, glyph) => folderIcon({ x, y, size: 32, label, labelSize: 15, labelMax: 104, glyph, dim: true })
  const busTo = (i, xs) => {
    const by = rows[i] + 29
    const xEnd = Math.max(...xs)
    let p = `M${sx} ${by}H${xEnd - 8}`
    for (const x of xs) p += `M${x - 8} ${by}Q${x} ${by} ${x} ${by + 8}V${rows[i + 1] - 18}`
    return `<path d="${p}" fill="none" stroke="${lineC}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`
  }
  s += busTo(0, [470])
  s += busTo(2, [445, 530])
  // 2) 줄기: 경로가 지나는 길(굵은 보라 선)
  for (let i = 0; i < rows.length - 1; i++) s += `<path d="M${sx} ${rows[i] + (i === 0 ? 16 : 22)}V${rows[i + 1] - 22}" stroke="${P.brand}" stroke-width="4.5" stroke-linecap="round"/>`
  s += sib(470, rows[1], 'Applications', 'apps')
  s += sib(445, rows[3], 'Desktop', 'desktop')
  s += sib(530, rows[3], 'Pictures', 'photo')
  // 3) 줄마다: 번호 · 경로 조각 · 점선 · 폴더 · 이름
  rows.forEach((y, i) => {
    const c = LEVEL_COLORS[i % LEVEL_COLORS.length]
    const dark = shade(c, -0.35)
    s += numberBubble({ x: 28, y, n: i + 1, r: 13, color: c })
    const m = pill.measure({ text: segs[i], size: 19, mono: true })
    s += pill({ x: 48 + m.w / 2, y, text: segs[i], size: 19, mono: true, fill: mix(c, '#FFFFFF', 0.86), color: dark, stroke: c, sw: 2, lip: true })
    s += `<path d="M${R(48 + m.w + 8)} ${y}H${sx - isz / 2 - 30}" stroke="${alpha(c, 0.55)}" stroke-width="2.4" stroke-dasharray="2 6" stroke-linecap="round"/>`
    s += numberBubble({ x: sx - isz / 2 - 16, y, n: i + 1, r: 11, color: c })
    const ic = { x: sx, y, size: i === 0 ? isz + 6 : isz, highlight: i === rows.length - 1 ? P.brand : false }
    if (i === 0) s += driveIcon(ic)
    else if (i === 4) s += fileIcon({ ...ic, ext: 'txt' })
    else s += folderIcon({ ...ic, glyph: ['', 'users', 'house', 'doc'][i] })
    s += text(names[i], { x: sx + isz / 2 + 12, y, size: 18, weight: 800, fill: shade(P.brand, -0.25), anchor: 'start', valign: 'middle' })
  })
  // 4) 이어 쓰면
  const by = 306
  s += card({ x: 12, y: by, w: W - 24, h: 46, r: 16, fill: '#fff', lip: 4 })
  s += text('이어 쓰면', { x: 30, y: by + 23, size: 16, weight: 800, fill: P.inkSoft, anchor: 'start', valign: 'middle' })
  const run = segs.map((t, i) => ({ t, c: shade(LEVEL_COLORS[i % LEVEL_COLORS.length], -0.2) }))
  let fs = 23
  while (fs > 14 && monoRun.width(run, fs) > W - 140) fs -= 1
  s += monoRun(run, { x: 112, y: by + 23 + fs * 0.35, size: fs }).svg
  return svg({ w: W, h: by + 58, title: '경로 /Users/me/Documents/숙제.txt의 조각 하나하나가 나무의 한 층이에요: / = Macintosh HD, Users, me, Documents, 숙제.txt 순서로 뿌리에서 한 층씩 내려가요. Applications, Desktop, Pictures는 지나가지 않는 옆 가지예요', body: s })
}

// ───────────────────────────── u3-tilde ─────────────────────────────

ART['u3-tilde'] = (o = {}) => {
  const user = o.user ?? 'me'
  let s = ''
  s += card({ x: 16, y: 14, w: 196, h: 212, r: 22, fill: '#fff', lip: 5 })
  s += folderIcon({ x: 114, y: 96, size: 112, label: user, sublabel: '홈 폴더', labelSize: 20, glyph: 'house' })
  s += card({ x: 228, y: 14, w: 396, h: 212, r: 22, fill: '#fff', lip: 5 })
  const cy = 76
  s += `<circle cx="300" cy="${cy}" r="44" fill="${P.brand}"/>`
  s += `<path d="M276 ${cy + 7}C283 ${cy - 13} 293 ${cy - 12} 300 ${cy}S317 ${cy + 13} 324 ${cy - 7}" fill="none" stroke="#fff" stroke-width="9" stroke-linecap="round"/>`
  s += text('=', { x: 374, y: cy, size: 40, weight: 800, fill: P.inkSoft, valign: 'middle' })
  s += pill({ x: 504, y: cy, text: `/Users/${user}`, size: 26, mono: true, fill: P.brandSoft, color: P.brandDark, stroke: P.brand, sw: 2.5, lip: true })
  s += pill({ x: 300, y: cy + 66, text: '물결표 (틸드)', size: 15, fill: P.surface2, color: P.inkSoft })
  s += text('= 우리 집(홈) 줄임말', { x: 504, y: cy + 66, size: 17, weight: 800, fill: P.brandDark, valign: 'middle' })
  // 치는 법: 영어 모드에서 ⇧ shift + 숫자 1 왼쪽 키
  const ky = 184
  const key = (x, w, label, sub) => {
    let k = `<rect x="${x}" y="${ky - 19}" width="${w}" height="40" rx="9" fill="${shade(P.brand, -0.25)}"/>`
    k += `<rect x="${x}" y="${ky - 21}" width="${w}" height="38" rx="9" fill="${P.brand}"/>`
    if (label === '~') {
      const c = x + w / 2
      const y0 = ky - 8
      k += `<path d="M${c - 11} ${y0 + 3}C${c - 7} ${y0 - 6} ${c - 3} ${y0 - 6} ${c} ${y0}S${c + 7} ${y0 + 6} ${c + 11} ${y0 - 3}" fill="none" stroke="#fff" stroke-width="3.6" stroke-linecap="round"/>`
    } else k += text(label, { x: x + w / 2, y: ky - 2, size: 16, weight: 800, fill: '#fff', valign: 'middle' })
    if (sub) k += text(sub, { x: x + w / 2, y: ky + 9, size: 13, weight: 800, fill: alpha('#FFFFFF', 0.75), valign: 'middle', mono: true })
    return k
  }
  s += key(258, 78, '⇧ shift')
  s += icon('plus', { x: 350, y: ky - 2, size: 15, color: P.inkSoft, sw: 3 })
  s += key(364, 46, '~', '`')
  s += text('숫자 1 왼쪽 키', { x: 422, y: ky - 12, size: 15, weight: 800, fill: P.ink, anchor: 'start', valign: 'middle' })
  s += text('(영어 입력 상태에서)', { x: 422, y: ky + 9, size: 14, weight: 700, fill: P.inkSoft, anchor: 'start', valign: 'middle' })
  s += card({ x: 16, y: 246, w: 608, h: 120, r: 22, fill: '#fff', lip: 5 })
  const rows = [['~', '/Documents'], ['~', '/Desktop']]
  rows.forEach(([a, b], i) => {
    const y = 290 + i * 46
    s += monoRun([{ t: a, c: P.brand }, { t: b, c: P.ink }], { x: 48, y: y + 7, size: 22 }).svg
    s += text('=', { x: 262, y, size: 24, weight: 800, fill: P.inkSoft, valign: 'middle' })
    s += monoRun([{ t: `/Users/${user}`, c: P.brand }, { t: b, c: P.ink }], { x: 296, y: y + 7, size: 22 }).svg
  })
  return svg({ w: 640, h: 380, title: `~(물결표)는 홈 폴더 /Users/${user}의 줄임말이에요. ~/Documents = /Users/${user}/Documents`, body: s })
}

// ───────────────────────────── u3-two-names ─────────────────────────────

const TWO_NAMES = [
  ['데스크탑', 'Desktop'], ['문서', 'Documents'], ['다운로드', 'Downloads'], ['사진', 'Pictures'],
  ['동영상', 'Movies'], ['음악', 'Music'], ['공용', 'Public'], ['라이브러리', 'Library'],
]

ART['u3-two-names'] = (o = {}) => {
  const hi = o.highlight ?? null
  let s = ''
  s += folderIcon({ x: 118, y: 30, size: 30 })
  s += text('Finder에 보이는 이름', { x: 140, y: 30, size: 16, weight: 800, fill: P.inkSoft, anchor: 'start', valign: 'middle' })
  s += icon('arrow-right', { x: 330, y: 30, size: 22, color: P.inkFaint, sw: 2.6 })
  s += pill({ x: 450, y: 30, text: '진짜 이름 (경로·터미널)', size: 15, fill: P.brandSoft, color: P.brandDark })
  const colW = 300
  const rowH = 64
  TWO_NAMES.forEach(([ko, en], i) => {
    const col = Math.floor(i / 4)
    const row = i % 4
    const x = 16 + col * (colW + 8)
    const y = 62 + row * (rowH + 8)
    const hidden = en === 'Library'
    const on = hi === ko || hi === en
    s += card({ x, y, w: colW, h: rowH, r: 16, fill: on ? P.brandSoft : '#fff', stroke: on ? P.brand : P.line, sw: on ? 2.5 : 2, lip: 4 })
    s += folderIcon({ x: x + 34, y: y + rowH / 2, size: 38, glyph: folderGlyphFor(en), dim: hidden })
    s += text(ko, { x: x + 62, y: y + rowH / 2 - (hidden ? 8 : 0), size: 19, weight: 800, fill: hidden ? P.inkSoft : P.ink, anchor: 'start', valign: 'middle', maxWidth: 92 })
    if (hidden) s += text('Finder에서 숨김', { x: x + 62, y: y + rowH / 2 + 14, size: 12, weight: 700, fill: P.inkFaint, anchor: 'start', valign: 'middle' })
    s += icon('arrow-right', { x: x + 162, y: y + rowH / 2, size: 18, color: P.inkFaint, sw: 2.6 })
    s += pill({ x: x + 240, y: y + rowH / 2, text: en, size: 16, mono: true, fill: hidden ? P.surface2 : mix(P.brand, '#FFFFFF', 0.9), color: hidden ? P.inkSoft : P.brandDark, stroke: hidden ? P.lineStrong : alpha(P.brand, 0.45), sw: 1.6 })
  })
  const fy = 62 + 4 * (rowH + 8) + 6
  s += card({ x: 16, y: fy, w: 608, h: 50, r: 16, fill: P.surface2, stroke: P.line, lip: 0 })
  const more = [['사용자', 'Users'], ['응용 프로그램', 'Applications'], ['Macintosh HD', '/']]
  let mx = 34
  more.forEach(([ko, en], i) => {
    s += text(ko, { x: mx, y: fy + 25, size: 15, weight: 800, fill: P.ink, anchor: 'start', valign: 'middle' })
    mx += textWidth(ko, 15) + 8
    s += text('=', { x: mx + 4, y: fy + 25, size: 15, weight: 800, fill: P.inkFaint, valign: 'middle' })
    mx += 16
    const pw = pill.measure({ text: en, size: 15, mono: true }).w
    s += pill({ x: mx + pw / 2, y: fy + 25, text: en, size: 15, mono: true, fill: '#fff', color: P.brandDark, stroke: alpha(P.brand, 0.4), sw: 1.5 })
    mx += pw + (i < more.length - 1 ? 26 : 0)
  })
  return svg({ w: 640, h: fy + 58, title: 'Finder의 한국어 이름과 진짜 영어 이름: 데스크탑=Desktop, 문서=Documents, 다운로드=Downloads, 사진=Pictures, 동영상=Movies, 음악=Music, 공용=Public, 라이브러리=Library(Finder에서 숨김), 사용자=Users, 응용 프로그램=Applications, Macintosh HD=/', body: s })
}

// ───────────────────────────── u3-pathbar ─────────────────────────────

ART['u3-pathbar'] = (o = {}) => {
  const user = o.user ?? 'me'
  const ko = ['Macintosh HD', '사용자', user, '다운로드']
  const en = ['/', 'Users', user, 'Downloads']
  let s = ''
  const win = { x: 14, y: 10, w: 612, h: 186 }
  s += finderWindow({
    ...win, title: '다운로드', current: '다운로드', pathbar: ko,
    sidebar: ['데스크탑', '문서', '다운로드'],
    items: [{ name: '겨울방학-안내.pdf' }, { name: '그림.png' }, { name: '동요.mp3' }],
  })
  const sbW = Math.max(118, Math.min(168, win.w * 0.27))
  const pbY = win.y + win.h - 30
  s += `<rect x="${R(win.x + sbW + 3)}" y="${R(pbY + 1)}" width="${R(win.w - sbW - 6)}" height="27" rx="8" fill="none" stroke="${P.brand}" stroke-width="3"/>`
  s += callout({ x: 104, y: 226, text: '경로 막대', to: [win.x + sbW + 6, pbY + 16], size: 17, active: true })
  const ckW = comboKeys.measure(['⌥', '⌘', 'P'], { h: 34 }).w
  s += comboKeys(['⌥', '⌘', 'P'], { x: 610 - ckW, y: 210, h: 34, anchor: 'start' })
  s += text('보기 > 경로 막대 보기', { x: 600 - ckW, y: 228, size: 16, weight: 800, fill: P.inkSoft, anchor: 'end', valign: 'middle' })
  const top = 260
  s += card({ x: 16, y: top, w: 608, h: 154, r: 22, fill: '#fff', lip: 5 })
  const xs = [112, 252, 392, 532]
  const yA = top + 44
  const yB = top + 118
  ko.forEach((t, i) => {
    const ic = i === 0 ? 'hd' : i === 2 ? 'house' : 'folder'
    s += pill({ x: xs[i], y: yA, text: t, size: 16, icon: ic, fill: P.aluLight, color: P.inkSoft, stroke: P.windowEdge, sw: 1.5 })
    if (i < ko.length - 1) s += icon('chevron-right', { x: (xs[i] + xs[i + 1]) / 2 + (i === 0 ? 8 : 0), y: yA, size: 16, color: P.inkFaint, sw: 2.6 })
    s += arrow({ from: [xs[i], yA + 18], to: [xs[i], yB - 20], color: alpha(P.brand, 0.7), width: 2.6, dashed: true })
    s += pill({ x: xs[i], y: yB, text: en[i], size: 19, mono: true, fill: LEVEL_COLORS[i], color: '#fff', lip: true })
    if (i > 0 && i < en.length - 1) {
      const a = xs[i] + pill.measure({ text: en[i], size: 19, mono: true }).w / 2
      const b = xs[i + 1] - pill.measure({ text: en[i + 1], size: 19, mono: true }).w / 2
      s += text('/', { x: (a + b) / 2, y: yB, size: 22, weight: 800, fill: P.inkSoft, mono: true, valign: 'middle' })
    }
  })
  s += text('경로 막대', { x: 30, y: yA - 22, size: 14, weight: 800, fill: P.inkFaint, anchor: 'start' })
  s += text('경로', { x: 30, y: yB - 24, size: 14, weight: 800, fill: P.inkFaint, anchor: 'start' })
  return svg({ w: 640, h: top + 166, title: `Finder 경로 막대 'Macintosh HD › 사용자 › ${user} › 다운로드'는 경로로 쓰면 /Users/${user}/Downloads예요. 경로 막대는 보기 > 경로 막대 보기(⌥⌘P)로 켜요`, body: s })
}

// ───────────────────────────── u3-abs-vs-rel ─────────────────────────────

ART['u3-abs-vs-rel'] = (o = {}) => {
  // 뿌리 → Users → me → Documents → 숙제.txt 를 한 줄로 늘어놓고,
  // 위쪽 보라 길 = 절대 경로(뿌리에서 출발), 아래쪽 초록 길 = 상대 경로(깜빡이가 있는 me에서 출발)
  const mode = o.mode ?? 'both'
  const showAbs = mode !== 'rel'
  const showRel = mode !== 'abs'
  const W = 640
  const xs = [72, 194, 316, 438, 568]
  const iy = 166
  const isz = 52
  const absC = showAbs ? P.brand : P.lineStrong
  const relC = showRel ? P.ok : P.lineStrong
  let s = ''
  // 이웃 폴더 잇는 선(나무의 줄기)
  for (let i = 0; i < xs.length - 1; i++) s += `<path d="M${xs[i] + isz / 2 + 6} ${iy}H${xs[i + 1] - isz / 2 - 6}" stroke="#CDBDA4" stroke-width="3" stroke-linecap="round"/>`
  // 위: 절대 경로 (뿌리에서 출발)
  const ay = 78
  s += `<circle cx="${xs[0]}" cy="${iy - isz / 2 - 8}" r="6" fill="${absC}"/>`
  s += `<path d="M${xs[0]} ${iy - isz / 2 - 8}V${ay + 10}Q${xs[0]} ${ay} ${xs[0] + 10} ${ay}H${xs[4] - 10}Q${xs[4]} ${ay} ${xs[4]} ${ay + 10}V${iy - isz / 2 - 14}" fill="none" stroke="${absC}" stroke-width="4.5" stroke-linecap="round" stroke-linejoin="round"/>`
  s += `<path d="M${xs[4] - 9} ${iy - isz / 2 - 20}L${xs[4]} ${iy - isz / 2 - 6}L${xs[4] + 9} ${iy - isz / 2 - 20}Z" fill="${absC}" stroke="${absC}" stroke-width="2" stroke-linejoin="round"/>`
  const absPill = pill.measure({ text: '절대 경로', size: 17 })
  s += pill({ x: 16 + absPill.w / 2, y: 30, text: '절대 경로', size: 17, fill: absC, color: '#fff', weight: 800 })
  s += text('/Users/me/Documents/숙제.txt', { x: 16 + absPill.w + 12, y: 30, size: 19, weight: 800, fill: showAbs ? P.brandDark : P.inkFaint, anchor: 'start', valign: 'middle', mono: true, maxWidth: W - absPill.w - 44 })
  s += pill({ x: (xs[1] + xs[2]) / 2, y: ay, text: '뿌리(/)에서 출발', size: 15, fill: '#fff', color: showAbs ? P.brandDark : P.inkFaint, stroke: absC, sw: 2 })
  // 가운데: 폴더들
  s += driveIcon({ x: xs[0], y: iy, size: isz + 6, label: 'Macintosh HD', sublabel: '/', labelSize: 17 })
  s += folderIcon({ x: xs[1], y: iy, size: isz, label: 'Users', labelSize: 17, glyph: 'users' })
  s += folderIcon({ x: xs[2], y: iy, size: isz, label: 'me', labelSize: 17, glyph: 'house', highlight: showRel ? P.ok : false })
  s += folderIcon({ x: xs[3], y: iy, size: isz, label: 'Documents', labelSize: 17, glyph: 'doc' })
  s += fileIcon({ x: xs[4], y: iy, size: isz, ext: 'txt', label: '숙제.txt', labelSize: 17 })
  s += mascot({ x: xs[2] + isz / 2 + 18, y: iy - 4, size: 40, mood: 'happy' })
  // 아래: 상대 경로 (깜빡이 자리 me에서 출발)
  const ry = 250
  const top = iy + isz / 2 + 34
  s += `<circle cx="${xs[2]}" cy="${top}" r="6" fill="${relC}"/>`
  s += `<path d="M${xs[2]} ${top}V${ry - 10}Q${xs[2]} ${ry} ${xs[2] + 10} ${ry}H${xs[4] - 10}Q${xs[4]} ${ry} ${xs[4]} ${ry - 10}V${top + 8}" fill="none" stroke="${relC}" stroke-width="4.5" stroke-dasharray="10 7" stroke-linecap="round" stroke-linejoin="round"/>`
  s += `<path d="M${xs[4] - 9} ${top + 14}L${xs[4]} ${top}L${xs[4] + 9} ${top + 14}Z" fill="${relC}" stroke="${relC}" stroke-width="2" stroke-linejoin="round"/>`
  s += pill({ x: xs[3], y: ry, text: '깜빡이 자리(me)에서 출발', size: 15, fill: '#fff', color: showRel ? P.okDark : P.inkFaint, stroke: relC, sw: 2 })
  const relPill = pill.measure({ text: '상대 경로', size: 17 })
  s += pill({ x: 16 + relPill.w / 2, y: 300, text: '상대 경로', size: 17, fill: relC, color: '#fff', weight: 800 })
  s += text('Documents/숙제.txt', { x: 16 + relPill.w + 12, y: 300, size: 19, weight: 800, fill: showRel ? P.okDark : P.inkFaint, anchor: 'start', valign: 'middle', mono: true })
  const title = mode === 'abs'
    ? '절대 경로는 뿌리(/)에서 출발하는 전체 주소예요: /Users/me/Documents/숙제.txt'
    : mode === 'rel'
      ? '상대 경로는 지금 위치(깜빡이가 있는 me 폴더)에서 출발하는 길 안내예요: Documents/숙제.txt'
      : '같은 숙제.txt도 두 가지로 쓸 수 있어요: 절대 경로 /Users/me/Documents/숙제.txt는 뿌리(/)에서 출발하고, 상대 경로 Documents/숙제.txt는 깜빡이가 있는 me 폴더에서 출발해요'
  return svg({ w: W, h: 326, title, body: s })
}

// ───────────────────────────── u3-dots ─────────────────────────────

ART['u3-dots'] = () => {
  // 나무를 직접 그려요(오른쪽에 화살표 자리가 넉넉하게): me → Documents → 학교 → 5학년·6학년
  const sz = 50
  const N = {
    home: { x: 150, y: 46, label: 'me (홈)', glyph: 'house' },
    docs: { x: 150, y: 136, label: 'Documents', glyph: 'doc' },
    school: { x: 150, y: 226, label: '학교' },
    g5: { x: 84, y: 318, label: '5학년' },
    g6: { x: 216, y: 318, label: '6학년' },
  }
  const lineC = '#CDBDA4'
  const top = (n) => n.y - sz * 0.42 - 4
  const bottom = (n) => n.y + sz * 0.42 + 24
  let s = ''
  s += `<path d="M${N.home.x} ${bottom(N.home)}V${top(N.docs)}M${N.docs.x} ${bottom(N.docs)}V${top(N.school)}" stroke="${lineC}" stroke-width="3" stroke-linecap="round"/>`
  const bus = (bottom(N.school) + top(N.g6)) / 2
  s += `<path d="M${N.school.x} ${bottom(N.school)}V${bus}M${N.g5.x} ${top(N.g5)}V${bus + 8}Q${N.g5.x} ${bus} ${N.g5.x + 8} ${bus}H${N.g6.x - 8}Q${N.g6.x} ${bus} ${N.g6.x} ${bus + 8}V${top(N.g6)}" fill="none" stroke="${lineC}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>`
  for (const n of Object.values(N)) s += folderIcon({ x: n.x, y: n.y, size: sz, label: n.label, labelSize: 16, glyph: n.glyph ?? null })
  // . = 지금 여기 (6학년 둘레 점선 + 깜빡이)
  const g6 = N.g6
  s += `<rect x="${g6.x - 46}" y="${g6.y - 38}" width="92" height="88" rx="18" fill="none" stroke="${P.info}" stroke-width="3" stroke-dasharray="6 5"/>`
  s += pill({ x: g6.x - 46, y: g6.y + 6, text: '.', size: 18, mono: true, fill: P.info, color: '#fff' })
  s += mascot({ x: g6.x + 76, y: g6.y + 40, size: 46, mood: 'happy' })
  // .. (한 칸 위), ../.. (두 칸 위): 오른쪽으로 휘어 올라가요
  s += arrow({ from: [g6.x + 40, g6.y - 40], to: [N.docs.x + 34, N.docs.y + 4], curve: -70, color: P.warnDark, width: 3.2, dashed: true, label: '../..', labelSize: 16 })
  s += arrow({ from: [g6.x + 10, g6.y - 40], to: [N.school.x + 34, N.school.y + 4], curve: -24, color: P.brand, width: 3.5, label: '..', labelSize: 18 })
  // 오른쪽 풀이 카드
  const cx = 360
  const cw = 264
  s += card({ x: cx, y: 18, w: cw, h: 330, r: 22, fill: '#fff', lip: 5 })
  const rows = [
    { k: '.', c: P.info, a: '지금 여기', b: '→ 6학년 (깜빡이 자리)' },
    { k: '..', c: P.brand, a: '부모 폴더', b: '한 칸 위 → 학교' },
    { k: '../..', c: P.warnDark, a: '두 칸 위', b: '→ Documents' },
  ]
  rows.forEach((r, i) => {
    const y = 72 + i * 106
    s += pill({ x: cx + 62, y, text: r.k, size: 18, mono: true, fill: r.c, color: '#fff', lip: true })
    s += text(r.a, { x: cx + 118, y: y - 12, size: 19, weight: 800, fill: P.ink, anchor: 'start', valign: 'middle', maxWidth: cw - 128 })
    s += text(r.b, { x: cx + 118, y: y + 16, size: 15, weight: 700, fill: P.inkSoft, anchor: 'start', valign: 'middle', maxWidth: cw - 128 })
    if (i < rows.length - 1) s += `<path d="M${cx + 20} ${y + 53}H${cx + cw - 20}" stroke="${P.line}" stroke-width="2"/>`
  })
  return svg({ w: 640, h: 376, title: '점 하나(.)는 지금 여기, 점 두 개(..)는 부모 폴더(한 칸 위), ../..는 두 칸 위예요. 깜빡이는 6학년 폴더에 있어요', body: s })
}

// ───────────────────────────── u3-goto ─────────────────────────────

ART['u3-goto'] = (o = {}) => {
  const typed = o.path ?? '~/Downloads'
  let s = wallpaper({ x: 0, y: 0, w: 640, h: 300, r: 24, tone: o.tone ?? 'violet' })
  s += pill({ x: 320, y: 40, text: '이동 > 폴더로 이동', size: 16, fill: 'rgba(255,255,255,.88)', color: P.ink, icon: 'folder' })
  const sh = softShadow({ dy: 12, blur: 16, opacity: 0.22 })
  s += `<defs>${sh.def}</defs>`
  s += `<g filter="url(#${sh.id})"><rect x="70" y="76" width="500" height="76" rx="20" fill="rgba(255,255,255,.96)"/></g>`
  s += folderIcon({ x: 112, y: 114, size: 40 })
  s += `<text x="146" y="${R(114 + 26 * 0.35)}" font-size="26" font-weight="700" fill="${P.ink}" font-family="${MONO}">${esc(typed)}<tspan dx="2" font-size="30" font-weight="300" fill="${P.brand}">|</tspan></text>`
  s += pill({ x: 520, y: 114, text: 'return', icon: 'return', size: 13, fill: P.aluLight, color: P.inkSoft, stroke: P.windowEdge, sw: 1.2 })
  const cm = comboKeys.measure(['⇧', '⌘', 'G'], { h: 50 })
  s += `<rect x="${R(320 - cm.w / 2 - 16)}" y="176" width="${R(cm.w + 32)}" height="80" rx="20" fill="rgba(255,255,255,.72)"/>`
  s += comboKeys(['⇧', '⌘', 'G'], { x: 320, y: 186, h: 50 })
  return svg({ w: 640, h: 300, title: `Finder의 폴더로 이동(⇧⌘G) 칸에 경로 ${typed}를 써서 그 폴더로 바로 가요`, body: s })
}

// ───────────────────────────── u3-treasure-map ─────────────────────────────

ART['u3-treasure-map'] = (o = {}) => {
  const found = Boolean(o.found)
  let s = ''
  const edge = 'M24 30Q120 16 220 26T420 22T618 30Q628 120 620 210T622 382Q520 396 420 388T220 392T22 384Q12 290 20 200T24 30Z'
  s += `<path d="${edge}" transform="translate(0 6)" fill="${P.shadow}"/>`
  s += `<path d="${edge}" fill="#F7E6BE" stroke="#D9B878" stroke-width="3"/>`
  for (const [x, y] of [[60, 70], [86, 330], [560, 300], [600, 210], [40, 200]]) s += `<path d="M${x} ${y}q8 -7 16 0t16 0" fill="none" stroke="${shade(P.water, -0.1)}" stroke-width="2.5" stroke-linecap="round"/>`
  s += `<path d="M120 120Q150 56 310 58Q470 52 520 110Q586 180 548 270Q520 360 400 364Q250 372 160 330Q78 290 92 210Q98 150 120 120Z" fill="#E7F2C6" stroke="#C9B37A" stroke-width="3"/>`
  s += `<g transform="translate(578 76)"><circle r="26" fill="#FFF8E6" stroke="#C9A35E" stroke-width="2.5"/><path d="M0 -20L6 0L0 20L-6 0Z" fill="${P.bad}"/><path d="M0 20L6 0L-6 0Z" fill="${P.inkSoft}"/></g>`
  s += text('N', { x: 578, y: 42, size: 13, weight: 900, fill: '#9A7B3E' })
  const pts = {
    root: [310, 92], beach: [176, 186], forest: [310, 186], cave: [446, 186],
    tree: [262, 262], spring: [366, 266], deep: [446, 270], chest: [446, 342],
  }
  const trail = (a, b) => {
    const [x1, y1] = pts[a]
    const [x2, y2] = pts[b]
    const my = (y1 + y2) / 2
    return `<path d="M${x1} ${y1 + 26}C${x1} ${my + 8} ${x2} ${my - 8} ${x2} ${y2 - 22}" fill="none" stroke="#B08A4E" stroke-width="3.5" stroke-dasharray="2 8" stroke-linecap="round"/>`
  }
  for (const [a, b] of [['root', 'beach'], ['root', 'forest'], ['root', 'cave'], ['forest', 'tree'], ['forest', 'spring'], ['cave', 'deep'], ['deep', 'chest']]) s += trail(a, b)
  const place = (k, label, size = 44) => folderIcon({ x: pts[k][0], y: pts[k][1], size, label, labelSize: 17, labelHalo: '#F4F7E2' })
  s += place('root', '보물섬', 48)
  s += place('beach', '해변')
  s += place('forest', '숲')
  s += place('cave', '동굴')
  s += place('tree', '큰나무', 40)
  s += place('spring', '옹달샘', 40)
  s += place('deep', '깊은곳', 40)
  const [tx, ty] = pts.chest
  if (found) {
    s += `<circle cx="${tx}" cy="${ty}" r="32" fill="${alpha(P.sun, 0.45)}"/>`
    s += folderIcon({ x: tx, y: ty, size: 44, label: '보물상자', labelSize: 17, highlight: P.warnDark, labelHalo: '#F4F7E2' })
    s += sparkle({ x: tx - 34, y: ty - 26, size: 16 }) + sparkle({ x: tx + 36, y: ty - 18, size: 12 }) + sparkle({ x: tx + 26, y: ty + 30, size: 10, color: P.warn })
    s += mascot({ x: tx + 76, y: ty + 30, size: 52, mood: 'cheer' })
  } else {
    s += folderIcon({ x: tx, y: ty, size: 44, label: '보물상자', labelSize: 17, labelHalo: '#F4F7E2' })
    s += `<path d="M${tx + 26} ${ty - 30}l22 22M${tx + 48} ${ty - 30}l-22 22" stroke="${P.bad}" stroke-width="6" stroke-linecap="round"/>`
    s += mascot({ x: pts.root[0] + 60, y: pts.root[1] + 24, size: 44, mood: 'happy' })
  }
  const cardText = '~/보물섬/동굴/깊은곳/보물상자'
  s += '<g transform="rotate(-3 170 350)">'
  s += card({ x: 24, y: 312, w: 300, h: 74, r: 12, fill: '#FFFDF5', stroke: '#D9B878', lip: 4 })
  s += text('경로 카드', { x: 40, y: 334, size: 15, weight: 900, fill: '#9A7B3E', anchor: 'start' })
  let fs = 19
  while (fs > 12 && textWidth(cardText, fs, { mono: true }) > 276) fs -= 0.5
  s += text(cardText, { x: 174, y: 368, size: fs, weight: 800, fill: P.ink, mono: true })
  s += '</g>'
  return svg({ w: 640, h: 410, title: found ? '보물섬 지도: 경로 ~/보물섬/동굴/깊은곳/보물상자를 따라가서 보물을 찾았어요' : '보물섬 지도: 보물섬 폴더 아래 해변·숲·동굴, 숲 아래 큰나무·옹달샘, 동굴 아래 깊은곳, 그 아래 보물상자(X 표시). 경로 카드에는 ~/보물섬/동굴/깊은곳/보물상자', body: s })
}

// ───────────────────────────── u3-url-path ─────────────────────────────

ART['u3-url-path'] = () => {
  let s = ''
  s += card({ x: 16, y: 16, w: 608, h: 60, r: 30, fill: '#fff', stroke: P.windowEdge, lip: 4 })
  s += icon('lock', { x: 44, y: 46, size: 20, color: P.inkSoft, sw: 2.4 })
  const fs = 19
  const parts = [{ t: 'https://', c: P.inkFaint, weight: 700 }, { t: 'www.example.com', c: P.ink }, { t: '/animals/cat.html', c: P.okDark }]
  const tw = monoRun.width(parts, fs)
  const x0 = Math.max(64, 336 - tw / 2)
  const run = monoRun(parts, { x: x0, y: 46 + fs * 0.35, size: fs })
  s += run.svg
  const dom = run.spans[1]
  const pth = run.spans[2]
  s += `<rect x="${R(pth.x0 - 1)}" y="27" width="${R(pth.x1 - pth.x0 + 6)}" height="38" rx="10" fill="none" stroke="${P.ok}" stroke-width="2.5"/>`
  s += bracket({ x0: dom.x0, x1: dom.x1, y: 84, label: '웹사이트 이름', color: P.info, size: 15 })
  s += bracket({ x0: pth.x0, x1: pth.x1, y: 84, label: '경로 (사이트 안 폴더·파일)', color: P.ok, size: 15 })
  const top = 156
  s += card({ x: 16, y: top, w: 608, h: 128, r: 22, fill: '#fff', lip: 5 })
  const iy = top + 52
  s += `<circle cx="120" cy="${iy}" r="28" fill="${P.infoSoft}" stroke="${P.info}" stroke-width="2.5"/>`
  s += icon('globe', { x: 120, y: iy, size: 34, color: P.info, sw: 2.2 })
  s += text('example.com', { x: 120, y: iy + 48, size: 15, weight: 800, fill: P.ink, mono: true })
  s += arrow({ from: [160, iy], to: [272, iy], color: P.ok, width: 3.2, label: '/', labelSize: 16 })
  s += folderIcon({ x: 320, y: iy, size: 56, label: 'animals', labelSize: 15 })
  s += arrow({ from: [368, iy], to: [480, iy], color: P.ok, width: 3.2, label: '/', labelSize: 16 })
  s += fileIcon({ x: 528, y: iy, size: 56, ext: 'html', label: 'cat.html', labelSize: 15 })
  return svg({ w: 640, h: 298, title: '웹 주소 https://www.example.com/animals/cat.html에서 /animals/cat.html 부분은 웹사이트 안의 폴더(animals)와 파일(cat.html) 경로예요', body: s })
}

export default ART
