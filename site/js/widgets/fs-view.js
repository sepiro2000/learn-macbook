// 나무 그림(fs-view): 가상 파일 시스템(vfs)을 그림으로 보여 줘요.
//
//   const view = new FsView(container, { vfs, root: '~', getCwd: () => shell.cwd, mode: 'tree' })
//   view.refresh()      명령을 친 뒤(현재 위치가 바뀌었을 수 있을 때) 불러요. vfs 'change'는 알아서 들어요.
//   view.setMode('tree' | 'finder')   view.setShowHidden(bool)   view.setRoot(path)   view.setVfs(vfs)
//   view.destroy()
//   opts.showHidden: true 면 '숨김 파일 보기'를 켠 채로 시작해요.
//
// mode 'tree'  : 거꾸로 선 나무(위에서 아래로). 폴더는 노란 폴더, 파일은 확장자별 아이콘.
//                지금 위치에 깜빡이가 서 있어요("지금 여기"). 새 항목은 '뿅', 지운 항목은 스르르.
//                깊이 2보다 깊은 폴더는 지금 위치로 가는 길이 아니면 접어 두고 "+N" 칩을 달아요.
//                처음에는 그림 칸에 맞춰 자동으로 크기를 골라요(fitTree): 보통 → 촘촘하게(여러 칸 목록) → 작은 아이콘 →
//                깊은 곳 접기. 그래도 안 맞으면 지금 위치와 그 안의 항목이 보이게 스크롤해요. −/+ 를 누르면 그 크기를 지켜요.
//                숨김 파일(.으로 시작)은 '숨김 파일 보기'를 켰을 때만 흐리게 보여요.
// mode 'finder': 지금 폴더를 Finder 아이콘 보기처럼 (한국어 이름 + 아래 경로 막대).
//
// 같이 쓰는 도우미 (finder-sim, popup-window도 써요):
//   iconSvg(info, { home })      → 아이콘 SVG 문자열 (art/kit.js 그림 언어 그대로)
//   labelOf(info, { home })      → { name, sub } (영어 실제 이름 + 한국어 별명)
//   finderName(info, { home })   → Finder에 보이는 이름(한국어)
//   pathCrumbs(vfs, abs)         → [{ path, label, info }] 'Macintosh HD › 사용자 › me › 데스크탑'
//   buildTreeModel / layoutTree  (순수 함수, 테스트용)
//
// 파일/폴더 이름은 아이가 터미널로 지을 수 있어서 늘 textContent로만 넣어요.

import { h, clear, prefersReducedMotion } from '../core/dom.js'
import { mascotSvg } from '../ui/mascot.js'
import { folderIcon, fileIcon, appIcon, driveIcon, appKindFor, folderGlyphFor, textWidth } from '../art/kit.js'
import { displayName } from '../terminal/vfs.js'

// ───────────────────────── 아이콘 · 이름 도우미 ─────────────────────────

const VIEWBOX = '-58 -58 116 116'
const iconCache = new Map()

function wrapSvg(inner, cls = 'ico') {
  return `<svg class="${cls}" viewBox="${VIEWBOX}" aria-hidden="true" focusable="false">${inner}</svg>`
}

/** 이 항목이 어떤 종류인지: drive | home | trash | app | dir | exec | file */
export function iconKind(info, { home } = {}) {
  if (!info) return 'file'
  if (info.path === '/') return 'drive'
  if (home && info.path === home) return 'home'
  if (info.type === 'dir' && /\/\.Trash$/.test(info.path ?? '')) return 'trash'
  if (info.app) return 'app'
  if (info.type === 'dir') return 'dir'
  if (info.exec) return 'exec'
  return 'file'
}

/** 아이콘 SVG 문자열 (가운데 정렬된 정사각형 viewBox). 크기는 CSS로 정해요. */
export function iconSvg(info, { home, cls = 'ico' } = {}) {
  const kind = iconKind(info, { home })
  if (kind === 'app') {
    // 앱 아이콘은 그라디언트 id가 있어서 캐시하지 않아요(같은 id가 겹치면 안 돼요).
    return wrapSvg(appIcon({ x: 0, y: -2, size: 100, kind: appKindFor(info.name) === 'generic' ? appKindFor(info.localized) : appKindFor(info.name) }), cls)
  }
  if (kind === 'trash') return wrapSvg(appIcon({ x: 0, y: 0, size: 100, kind: 'trash' }), cls)
  let key
  let draw
  if (kind === 'drive') {
    key = 'drive'
    draw = () => driveIcon({ x: 0, y: 0, size: 100 })
  } else if (kind === 'home') {
    key = 'home'
    draw = () => folderIcon({ x: 0, y: 0, size: 100, glyph: 'house' })
  } else if (kind === 'dir') {
    const glyph = info.localized ? folderGlyphFor(info.name) : null
    key = 'dir:' + (glyph ?? '')
    draw = () => folderIcon({ x: 0, y: 0, size: 100, glyph })
  } else if (kind === 'exec') {
    // 실행 파일(프로그램): 검은 터미널 모양 (그라디언트 id 때문에 캐시하지 않아요)
    return wrapSvg(appIcon({ x: 0, y: 0, size: 84, kind: 'terminal' }), cls)
  } else {
    const ext = extOf(info.name)
    key = 'file:' + ext
    draw = () => fileIcon({ x: 0, y: 0, size: 100, ext: ext || 'unknown' })
  }
  if (!iconCache.has(key)) iconCache.set(key, draw())
  return wrapSvg(iconCache.get(key), cls)
}

function extOf(name) {
  const n = String(name ?? '')
  const i = n.lastIndexOf('.')
  return i > 0 ? n.slice(i + 1).toLowerCase() : ''
}

/** 터미널 쪽 그림용 이름: 진짜 이름(크게) + 한국어 별명(작게) */
export function labelOf(info, { home, username } = {}) {
  if (!info) return { name: '', sub: '' }
  if (info.path === '/') return { name: '/', sub: 'Macintosh HD' }
  if (home && info.path === home) return { name: info.name || username || 'me', sub: '~ 홈 폴더' }
  if (/\/\.Trash$/.test(info.path ?? '')) return { name: info.name, sub: '휴지통' }
  return { name: info.name, sub: info.localized ?? '' }
}

/** Finder에 보이는 이름 (표준 폴더는 한국어, 앱은 .app 없이) */
export function finderName(info, { home } = {}) {
  if (!info) return ''
  if (info.path === '/') return 'Macintosh HD'
  if (home && info.path === home) return info.name
  if (/\/\.Trash$/.test(info.path ?? '')) return '휴지통'
  return displayName(info)
}

/**
 * Finder 아이콘 이름표를 줄 바꿈 자리로 나눠요 (순수 함수).
 * 띄어쓰기에서는 브라우저가 줄을 바꾸고(CSS word-break: keep-all), 띄어쓰기 없는 이름은 확장자 앞과 _ - 뒤에서만
 * 바꿀 수 있게 해요: '줄넘기노래.mp3' → ['줄넘기노래', '.mp3'] · 'my_cat-1.png' → ['my_', 'cat-', '1', '.png'].
 * 점으로 시작하는 이름(.secret)이나 확장자가 없는 이름은 확장자로 나누지 않아요.
 */
export function labelBreaks(name) {
  const s = String(name ?? '')
  const dot = s.lastIndexOf('.')
  const ext = dot > 0 && s.length - dot >= 2 && s.length - dot <= 8 && !/\s/.test(s.slice(dot)) ? s.slice(dot) : ''
  const base = ext ? s.slice(0, dot) : s
  const parts = base.replace(/([_-]+)/g, '$1\u0000').split('\u0000').filter(Boolean)
  if (ext) parts.push(ext)
  return parts.length ? parts : [s]
}

/** Finder 이름표 내용: labelBreaks 조각 사이에 <wbr>(줄 바꿈 자리)를 넣은 노드 배열. 글자는 그대로예요. */
export function finderLabel(name) {
  const out = []
  labelBreaks(name).forEach((part, i) => {
    if (i) out.push(document.createElement('wbr'))
    out.push(document.createTextNode(part))
  })
  return out
}

/** '/Users/me/Desktop' → [{path:'/', label:'Macintosh HD'}, {path:'/Users', label:'사용자'}, …] */
export function pathCrumbs(vfs, abs) {
  const out = []
  const parts = String(abs ?? '/').split('/').filter(Boolean)
  let cur = ''
  const rootInfo = vfs.stat('/')
  out.push({ path: '/', label: 'Macintosh HD', info: rootInfo })
  for (const part of parts) {
    cur += '/' + part
    const info = vfs.stat(cur)
    out.push({ path: info?.path ?? cur, label: info ? finderName(info, { home: vfs.home }) : part, info })
  }
  return out
}

/** '~/Desktop' 같은 짧은 경로 (홈 폴더 안이면 ~ 로) */
export function tildeOf(home, abs) {
  if (abs === home) return '~'
  if (abs.startsWith(home + '/')) return '~' + abs.slice(home.length)
  return abs
}

const isInside = (dir, p) => p === dir || (dir === '/' ? p.startsWith('/') : p.startsWith(dir + '/'))

// ───────────────────────── 나무 모델 (순수) ─────────────────────────

/** 보통 크기 나무의 치수(px). layoutTree / treeWires 의 metrics 기본값이에요. */
export const TREE = Object.freeze({
  NODE_W: 96,
  NODE_H: 82,
  GAP_X: 12,
  GAP_Y: 38,
  ROW_H: 34,
  TICK: 16,
  LIST_GAP: 12,
  LIST_MIN: 3,
  MAX_KIDS: 12,
  PAD: 18,
  TOP: 34,
  COL_GAP: 18,
  BUS_H: 14,
  ROW_ICON: 27,
  ROW_FONT: 13.5,
  ROW_MAX: 210,
  MORE_W: 84,
})

/** 좁은 그림 칸용 촘촘한 치수: 아이콘은 작게, 글자는 거의 그대로 (줄여 보여도 이름이 읽히게) */
export const TREE_COMPACT = Object.freeze({
  NODE_W: 82,
  NODE_H: 64,
  GAP_X: 8,
  GAP_Y: 28,
  ROW_H: 28,
  TICK: 14,
  LIST_GAP: 10,
  LIST_MIN: 3,
  MAX_KIDS: 12,
  PAD: 12,
  TOP: 30,
  COL_GAP: 14,
  BUS_H: 12,
  ROW_ICON: 22,
  ROW_FONT: 12.5,
  ROW_MAX: 190,
  MORE_W: 76,
  compact: true,
})

/**
 * vfs에서 보이는 나무를 만들어요 (DOM 없음).
 * @param {object} vfs
 * @param {{ root: string, cwd: string, showHidden?: boolean, expanded?: Set<string>, collapsed?: Set<string>,
 *           showAll?: Set<string>, autoDepth?: number }} o
 * @returns {{ root: object, nodes: object[] }}
 *   node: { path, name, info, depth, children[], hiddenKids, more, kind, onPath, isCwd, collapsed }
 */
export function buildTreeModel(vfs, o) {
  const { root, cwd, showHidden = false, expanded = new Set(), collapsed = new Set(), showAll = new Set() } = o
  const nodes = []
  const tryBuild = (autoDepth) => {
    nodes.length = 0
    const rootInfo = vfs.stat(root)
    if (!rootInfo) return null
    const visit = (info, depth) => {
      const onPath = isInside(info.path, cwd)
      const node = {
        path: info.path, name: info.name, info, depth, children: [], hiddenKids: 0, more: 0,
        onPath, isCwd: info.path === cwd, collapsed: false, dot: Boolean(info.dot),
      }
      nodes.push(node)
      if (info.type !== 'dir' || info.app) return node
      let kids
      try {
        kids = vfs.list(info.path, { all: true }).filter((k) => showHidden || !k.dot)
      } catch {
        kids = []
      }
      const open = !collapsed.has(info.path) && (depth < autoDepth || onPath || expanded.has(info.path))
      if (!open || !kids.length) {
        node.hiddenKids = kids.length
        node.collapsed = kids.length > 0
        return node
      }
      let shown = kids
      const cap = showAll.has(info.path) ? Infinity : TREE.MAX_KIDS
      if (kids.length > cap) {
        shown = kids.slice(0, cap - 1)
        const pathKid = kids.find((k) => isInside(k.path, cwd))
        if (pathKid && !shown.includes(pathKid)) shown[shown.length - 1] = pathKid
        node.more = kids.length - shown.length
      }
      node.children = shown.map((k) => visit(k, depth + 1))
      return node
    }
    return visit(rootInfo, 0)
  }
  let top = tryBuild(o.autoDepth ?? 2)
  if (o.autoDepth === undefined && nodes.length > 46) top = tryBuild(1)
  return { root: top, nodes: [...nodes] }
}

/** 이름 폭 추정(px) */
function nameWidth(text, size = 14) {
  return textWidth(text, size, { weight: 700 })
}

/** 목록 줄 하나의 폭 (아이콘 + 이름 + 칩) */
function rowWidth(node, M = TREE) {
  const label = node.name + (node.info?.localized ? '  ' + node.info.localized : '')
  const chip = node.hiddenKids ? 44 : 0
  return Math.min(M.ROW_MAX, M.ROW_ICON + 7 + nameWidth(label, M.ROW_FONT) + chip + 12)
}

/**
 * 자리를 정해요 (순수).
 * - 폴더 아래 항목이 모두 잎(펼친 자식이 없는 것)이고 LIST_MIN 개 이상이면 세로 목록(├─)으로, 아니면 가로로 펼쳐요(가계도 모양).
 * - opts.pack: 좁은 칸에 맞추려고 더 촘촘하게 — 잎 2개부터 목록으로, 목록은 maxRows 줄마다 옆 칸으로 넘기고(여러 칸 목록),
 *   가로로 펼친 줄 안에서도 이어진 잎 2개 이상은 작은 목록 덩어리로 묶어요.
 * - opts.metrics: TREE(기본) | TREE_COMPACT
 * → { width, height } 이고, 각 node 에 x(가운데), y(위), row(목록 줄인지), w 를 적어 둬요.
 *   목록 줄에는 spineX(그 줄이 매달린 세로 기둥의 x)도 적어요.
 */
export function layoutTree(root, { metrics: M = TREE, pack = false, maxRows = Infinity } = {}) {
  const listMin = pack ? 2 : M.LIST_MIN
  const rowsCap = pack ? Math.max(2, maxRows) : Infinity
  const isLeaf = (c) => !c.children.length
  /** 줄 목록을 rowsCap 줄씩 여러 칸으로 나눠요. more 칩은 마지막 칸의 마지막 줄이에요. */
  const makeList = (items, more) => {
    const total = items.length + (more ? 1 : 0)
    const nCols = Math.max(1, Math.ceil(total / rowsCap))
    const perCol = Math.ceil(total / nCols)
    const cols = []
    for (let k = 0; k < nCols; k++) cols.push({ items: items.slice(k * perCol, (k + 1) * perCol), more: false })
    if (more) cols[cols.length - 1].more = true
    for (const col of cols) col.w = Math.max(40, ...col.items.map((c) => rowWidth(c, M)), col.more ? M.MORE_W + 12 : 0)
    const rows = Math.max(...cols.map((col) => col.items.length + (col.more ? 1 : 0)))
    const width = cols.reduce((sum, col) => sum + M.TICK + col.w, 0) + M.COL_GAP * (cols.length - 1)
    return { cols, rows, width }
  }
  const measure = (n) => {
    const kids = n.children
    n.listMode = false
    n.multi = false
    n.cols = null
    n.segs = null
    if (!kids.length) {
      n.w = M.NODE_W
      n.sub = M.NODE_H
      return
    }
    if (kids.every(isLeaf) && kids.length + (n.more ? 1 : 0) >= listMin) {
      const L = makeList(kids, n.more > 0)
      n.listMode = true
      n.cols = L.cols
      n.multi = L.cols.length > 1
      n.w = Math.max(M.NODE_W, M.NODE_W / 2 + L.width + 8)
      n.sub = M.NODE_H + M.LIST_GAP + (n.multi ? M.BUS_H : 0) + L.rows * M.ROW_H
      return
    }
    const segs = []
    for (let i = 0; i < kids.length;) {
      if (pack && isLeaf(kids[i])) {
        let j = i
        while (j < kids.length && isLeaf(kids[j])) j++
        if (j - i >= 2) {
          segs.push({ block: true, items: kids.slice(i, j) })
          i = j
          continue
        }
      }
      segs.push({ node: kids[i] })
      i++
    }
    for (const sg of segs) {
      if (sg.block) {
        const L = makeList(sg.items, false)
        sg.cols = L.cols
        sg.w = L.width + 6
        sg.sub = L.rows * M.ROW_H + 4
      } else {
        measure(sg.node)
        sg.w = sg.node.w
        sg.sub = sg.node.sub
      }
    }
    n.segs = segs
    n.kidsW = segs.reduce((sum, g) => sum + g.w, 0) + M.GAP_X * (segs.length - 1) + (n.more ? M.GAP_X + M.MORE_W : 0)
    n.w = Math.max(M.NODE_W, n.kidsW)
    n.sub = M.NODE_H + M.GAP_Y + Math.max(...segs.map((g) => g.sub))
  }
  const placeRows = (cols, spine0, rowTop, more) => {
    let sx = spine0
    let moreAt = null
    for (const col of cols) {
      col.items.forEach((c, i) => {
        c.row = true
        c.spineX = sx
        c.x = sx + M.TICK
        c.y = rowTop + i * M.ROW_H
        c.w = rowWidth(c, M)
      })
      if (col.more && more) moreAt = { x: sx + M.TICK, y: rowTop + col.items.length * M.ROW_H, row: true, spineX: sx }
      sx += M.TICK + col.w + M.COL_GAP
    }
    return moreAt
  }
  const place = (n, left, top) => {
    n.y = top
    n.row = false
    n.moreAt = null
    const kids = n.children
    if (!kids.length) {
      n.x = left + n.w / 2
      return
    }
    if (n.listMode) {
      n.x = left + M.NODE_W / 2
      const rowTop = top + M.NODE_H + M.LIST_GAP + (n.multi ? M.BUS_H : 0)
      n.moreAt = placeRows(n.cols, n.x, rowTop, n.more > 0)
      return
    }
    const childTop = top + M.NODE_H + M.GAP_Y
    let x = left + (n.w - n.kidsW) / 2
    const anchors = []
    for (const sg of n.segs) {
      if (sg.block) {
        placeRows(sg.cols, x + 6, childTop + 4, false)
        anchors.push(x + 6)
      } else {
        place(sg.node, x, childTop)
        anchors.push(sg.node.x)
      }
      x += sg.w + M.GAP_X
    }
    if (n.more) {
      n.moreAt = { x: x + M.MORE_W / 2, y: childTop, row: false }
      anchors.push(n.moreAt.x)
    }
    const first = anchors[0]
    const last = anchors[anchors.length - 1]
    n.x = Math.min(Math.max((first + last) / 2, left + M.NODE_W / 2), left + n.w - M.NODE_W / 2)
  }
  if (!root) return { width: 0, height: 0 }
  measure(root)
  place(root, M.PAD, M.TOP)
  return { width: root.w + M.PAD * 2 + 40, height: M.TOP + root.sub + M.PAD + 6 }
}

/** 나무 연결선 SVG 경로들 → { base: string, hot: string } (hot = 지금 위치로 가는 길). layoutTree 와 같은 metrics 를 줘요. */
export function treeWires(root, { metrics: M = TREE } = {}) {
  let base = ''
  let hot = ''
  const add = (d, isHot) => {
    if (isHot) hot += `<path d="${d}"/>`
    else base += `<path d="${d}"/>`
  }
  const f = (v) => Math.round(v * 10) / 10
  /** 부모(px, pb) → 가로 줄(busY) → 세로 기둥(sx) → 줄 가운데(rowY)에서 오른쪽 rowX 까지 */
  const rowPath = (px, pb, busY, sx, rowY, rowX) => {
    const r = 7
    if (busY === null || Math.abs(sx - px) < 1) {
      return `M${f(px)} ${f(pb)}V${f(rowY - r)}Q${f(px)} ${f(rowY)} ${f(px + r)} ${f(rowY)}H${f(rowX - 2)}`
    }
    const dx = sx - px
    const rr = Math.min(9, Math.abs(dx) / 2, Math.max(1, (rowY - busY) / 2))
    return `M${f(px)} ${f(pb)}V${f(busY)}H${f(sx - Math.sign(dx) * rr)}Q${f(sx)} ${f(busY)} ${f(sx)} ${f(busY + rr)}` +
      `V${f(rowY - r)}Q${f(sx)} ${f(rowY)} ${f(sx + r)} ${f(rowY)}H${f(rowX - 2)}`
  }
  /** 부모 → 가로 줄 → 아래 칸(tx, childTop) */
  const boxPath = (px, pb, busY, tx, childTop) => {
    const dx = tx - px
    const r = Math.min(9, Math.abs(dx) / 2, (childTop - busY) * 0.6)
    return Math.abs(dx) < 1
      ? `M${f(px)} ${f(pb)}V${f(childTop)}`
      : `M${f(px)} ${f(pb)}V${f(busY)}H${f(tx - Math.sign(dx) * r)}Q${f(tx)} ${f(busY)} ${f(tx)} ${f(busY + r)}V${f(childTop)}`
  }
  const walk = (n) => {
    const kids = n.children
    if (!kids.length) return
    const pb = n.y + M.NODE_H - 4
    if (n.listMode) {
      const busY = n.multi ? n.y + M.NODE_H + M.LIST_GAP / 2 + M.BUS_H / 2 : null
      for (const c of kids) add(rowPath(n.x, pb, busY, c.spineX ?? n.x, c.y + M.ROW_H / 2, c.x), c.onPath)
      if (n.moreAt) add(rowPath(n.x, pb, busY, n.moreAt.spineX ?? n.x, n.moreAt.y + M.ROW_H / 2, n.moreAt.x), false)
      return
    }
    const childTop = n.y + M.NODE_H + M.GAP_Y - 4
    const busY = pb + (childTop - pb) * 0.48
    for (const c of kids) {
      if (c.row) add(rowPath(n.x, pb, busY, c.spineX, c.y + M.ROW_H / 2, c.x), c.onPath)
      else add(boxPath(n.x, pb, busY, c.x, childTop), c.onPath)
    }
    if (n.moreAt) add(boxPath(n.x, pb, busY, n.moreAt.x, childTop), false)
    kids.forEach(walk)
  }
  if (root) walk(root)
  return { base, hot }
}

/** 나무가 차지하는 칸(px) 중 node 들의 테두리 상자 → { l, t, r, b } (스크롤 맞추기용, 순수) */
export function nodesBox(nodes, M = TREE) {
  let l = Infinity
  let t = Infinity
  let r = -Infinity
  let b = -Infinity
  for (const n of nodes) {
    if (!n || !Number.isFinite(n.x)) continue
    const left = n.row ? n.x : n.x - M.NODE_W / 2
    const right = n.row ? n.x + (n.w ?? M.NODE_W) : n.x + M.NODE_W / 2
    const bottom = n.y + (n.row ? M.ROW_H : M.NODE_H)
    l = Math.min(l, left)
    t = Math.min(t, n.y - 28) // 위의 '지금 여기' 깜빡이 자리까지
    r = Math.max(r, right)
    b = Math.max(b, bottom)
  }
  return Number.isFinite(l) ? { l, t, r, b } : null
}

/**
 * 지금 위치(또는 path 의 칸)를 볼 때 함께 보여 줄 상자들(나무 좌표) → [부모+그 칸+안의 항목, 그 칸+안의 항목, 그 칸만] (순수)
 */
export function cwdFocusBoxes(model, M = TREE, path = null) {
  const here = model?.nodes?.find((n) => (path ? n.path === path : n.isCwd))
  if (!here || !Number.isFinite(here.x)) return []
  const parent = model.nodes.find((n) => n.children.includes(here))
  const more = here.moreAt ? [{ ...here.moreAt, w: M.MORE_W }] : []
  return [
    nodesBox([parent, here, ...here.children, ...more], M),
    nodesBox([here, ...here.children, ...more], M),
    nodesBox([here], M),
  ].filter(Boolean)
}

/**
 * 그림 칸(avail)에 나무를 가장 잘 보이게 그릴 방법을 골라요 (순수, 테스트용으로 내보내요).
 * 1) 보통 크기 → 촘촘하게 묶기 → 작은 아이콘 → 깊은 곳 접기 순서로 해 보고, 글자가 12px 이상으로 보이는 첫 방법을 써요.
 * 2) 없으면 나무 전체가 minScale(0.7) 이상으로 들어가는 방법 중 글자가 가장 큰 것.
 * 3) 그래도 안 되면(깊은 나무) 글자가 읽히는 크기로 그리고, 지금 위치 + 그 안의 항목(되면 부모까지)이 칸에 들어오는 크기를 골라요.
 *    이때 FsView 는 지금 위치 근처로 스크롤해요.
 * @returns {{ model, size, opts: { metrics, pack, maxRows, autoDepth? }, fit: number, scale: number, whole: boolean }}
 *   whole: 나무 전체가 보이는지
 */
export function fitTree(vfs, modelOpts, avail, { minScale = FIT_MIN } = {}) {
  const tries = [
    { metrics: TREE, pack: false },
    { metrics: TREE, pack: true, maxRows: 4 },
    { metrics: TREE_COMPACT, pack: true, maxRows: 4 },
    { metrics: TREE_COMPACT, pack: true, maxRows: 4, autoDepth: 1 },
    { metrics: TREE_COMPACT, pack: true, maxRows: 3, autoDepth: 1 },
    { metrics: TREE_COMPACT, pack: true, maxRows: 6, autoDepth: 1 },
  ]
  const w = Math.max(1, avail?.w || 0)
  const h = Math.max(1, avail?.h || 0)
  let best = null
  const tried = []
  for (const opts of tries) {
    const model = buildTreeModel(vfs, { ...modelOpts, ...(opts.autoDepth ? { autoDepth: opts.autoDepth } : {}) })
    const size = layoutTree(model.root, opts)
    const fit = model.root ? Math.min(w / size.width, h / size.height) : 1
    const textPx = Math.min(1, fit) * opts.metrics.ROW_FONT
    const pick = { model, size, opts, fit, scale: Math.min(1, fit), whole: true }
    if (textPx >= 12) return pick
    tried.push(pick)
    if (fit < minScale) continue
    const score = textPx * (opts.autoDepth === 1 ? 0.95 : 1)
    if (!best || score > best.score + 0.01) best = { ...pick, score }
  }
  if (best) {
    delete best.score
    return best
  }
  // 3) 다 안 들어가요: 지금 위치 근처가 읽히게. 큰 상자(부모까지)가 0.85 이상으로 들어가는 방법을 먼저, 같으면 글자가 큰 쪽.
  const pad = 16
  let fb = null
  for (const pick of tried) {
    const fits = cwdFocusBoxes(pick.model, pick.opts.metrics).map((b) => Math.min(w / (b.r - b.l + pad), h / (b.b - b.t + pad)))
    let idx = fits.findIndex((f) => f >= 0.85)
    if (idx < 0) idx = fits.length
    const want = fits[idx] ?? fits[fits.length - 1] ?? pick.fit
    const scale = Math.max(0.8, Math.min(1, want))
    const textPx = scale * pick.opts.metrics.ROW_FONT
    if (!fb || idx < fb.idx || (idx === fb.idx && textPx > fb.textPx + 0.3)) fb = { idx, textPx, pick: { ...pick, scale, whole: false } }
  }
  return fb.pick
}

/** 자동 맞춤이 이보다 작게는 줄이지 않아요(이름이 안 읽혀요). 안 맞으면 지금 위치 근처로 스크롤해요. */
export const FIT_MIN = 0.7
const SCALES = [0.6, 0.7, 0.8, 0.9, 1]

export class FsView {
  /**
   * @param {HTMLElement} container
   * @param {{ vfs: object, root?: string, getCwd?: () => string, mode?: 'tree'|'finder', showHidden?: boolean,
   *           toolbar?: boolean, toolsHost?: HTMLElement, select?: string, onPick?: (path: string, info: object) => void }} opts
   */
  constructor(container, opts = {}) {
    this.vfs = opts.vfs
    this.rootSpec = opts.root ?? '~'
    this.getCwd = opts.getCwd ?? (() => this.vfs.home)
    this.mode = opts.mode === 'finder' ? 'finder' : 'tree'
    this.showHidden = Boolean(opts.showHidden)
    this.selectPath = opts.select ?? null
    this.onPick = opts.onPick ?? null
    this.expanded = new Set()
    this.collapsedByUser = new Set()
    this.showAll = new Set()
    this.nodeEls = new Map()
    this.firstPaint = true
    this.scale = 1
    this.userScale = null // −/+ 로 고른 크기 (null = 그림 칸에 자동으로 맞춰요)
    this.fitKey = ''
    this.availSize = ''
    this.lastCwd = null
    this.timer = 0
    this.destroyed = false

    this.el = h('div', { class: ['fsv', `mode-${this.mode}`] })
    this.tools = h('div', { class: 'fsv-tools' })
    this.hiddenSwitch = h('button', { class: 'fsv-switch', type: 'button', role: 'switch', 'aria-checked': String(this.showHidden) },
      h('span', { class: 'fsv-switch-track', 'aria-hidden': 'true' }, h('span', { class: 'fsv-switch-knob' })),
      h('span', {}, '숨김 파일 보기'),
    )
    this.hiddenSwitch.addEventListener('click', () => this.setShowHidden(!this.showHidden))
    const zoomOut = h('button', { class: 'fsv-zoom-btn', type: 'button', 'aria-label': '그림 작게 보기', title: '작게' }, '−')
    const zoomIn = h('button', { class: 'fsv-zoom-btn', type: 'button', 'aria-label': '그림 크게 보기', title: '크게' }, '+')
    zoomOut.addEventListener('click', () => this.#zoom(-1))
    zoomIn.addEventListener('click', () => this.#zoom(1))
    this.zoomBox = h('span', { class: 'fsv-zoom' }, zoomOut, zoomIn)
    this.tools.append(this.hiddenSwitch, this.zoomBox)
    if (opts.toolbar === false) this.tools.hidden = true

    this.body = h('div', { class: 'fsv-body' })
    this.status = h('p', { class: 'sr-only', 'aria-live': 'polite' })
    // toolsHost 를 주면 도구(숨김 파일 보기, 확대/축소)를 그림 위가 아니라 그 안에 넣어요(예: 패널 머리).
    if (opts.toolsHost) {
      this.tools.classList.add('is-docked')
      opts.toolsHost.appendChild(this.tools)
      this.el.append(this.body, this.status)
    } else this.el.append(this.tools, this.body, this.status)
    container.appendChild(this.el)

    this.offChange = this.vfs.on('change', (ev) => this.#onVfsChange(ev))
    this.pendingMoves = []
    this.refresh()
  }

  /** 그림 칸 크기가 바뀌면(화면에 붙을 때, 창 크기, 접기/펼치기) 다시 맞춰요 */
  #watchSize() {
    if (this.resizeObs || typeof ResizeObserver !== 'function' || !this.scroll) return
    this.resizeObs = new ResizeObserver(() => {
      if (this.destroyed || this.mode !== 'tree') return
      const key = `${this.scroll.clientWidth}x${this.scroll.clientHeight}`
      if (key === this.availSize || !this.scroll.clientWidth) return
      this.availSize = key
      this.fitKey = '' // 새 크기에 맞춰 다시 고르고, 지금 위치로 스크롤해요
      clearTimeout(this.timer)
      this.timer = setTimeout(() => this.refresh(), 30)
    })
    this.resizeObs.observe(this.scroll)
  }

  get root() {
    return this.vfs.canonical(this.vfs.resolve(this.rootSpec))
  }

  setMode(mode) {
    const m = mode === 'finder' ? 'finder' : 'tree'
    if (m === this.mode) return
    this.mode = m
    this.el.classList.remove('mode-tree', 'mode-finder')
    this.el.classList.add(`mode-${m}`)
    this.#dropNodes()
    clear(this.body)
    this.firstPaint = true
    this.refresh()
  }

  setShowHidden(on) {
    this.showHidden = Boolean(on)
    this.hiddenSwitch.setAttribute('aria-checked', String(this.showHidden))
    this.refresh()
  }

  setRoot(root) {
    this.rootSpec = root
    this.firstPaint = true
    this.userScale = null
    this.fitKey = ''
    this.refresh()
  }

  /** vfs를 바꿔 끼워요(놀이터에서 프리셋을 바꿀 때) */
  setVfs(vfs) {
    this.offChange?.()
    this.vfs = vfs
    this.offChange = vfs.on('change', (ev) => this.#onVfsChange(ev))
    this.expanded.clear()
    this.collapsedByUser.clear()
    this.showAll.clear()
    this.pendingMoves = []
    this.lastCwd = null
    this.userScale = null
    this.fitKey = ''
    this.#dropNodes()
    clear(this.body)
    this.firstPaint = true
    this.refresh()
  }

  /** 그려 둔 칸을 모두 치워요(다른 vfs/모드로 바꿀 때) */
  #dropNodes() {
    for (const el of this.nodeEls.values()) el.remove()
    this.nodeEls.clear()
    if (this.wires) this.wires.innerHTML = ''
    this.wiresHtml = null
  }

  #onVfsChange(ev) {
    if (ev?.op === 'move' && ev.from && ev.to) this.pendingMoves.push([ev.from, ev.to])
    clearTimeout(this.timer)
    this.timer = setTimeout(() => this.refresh(), 16)
  }

  #zoom(dir) {
    const cur = this.scale ?? 1
    // 지금 크기(자동으로 맞춘 0.76 같은 값일 수도 있어요)에서 다음 단계로
    const next = dir > 0 ? SCALES.find((v) => v > cur + 0.01) : [...SCALES].reverse().find((v) => v < cur - 0.01)
    if (next === undefined) return
    this.userScale = next
    this.refresh()
  }

  refresh() {
    if (this.destroyed) return
    clearTimeout(this.timer)
    if (this.mode === 'finder') this.#paintFinder()
    else this.#paintTree()
  }

  // ───────── tree ─────────

  #paintTree() {
    const vfs = this.vfs
    const home = vfs.home
    const cwd = this.getCwd()
    const rootPath = this.root
    this.zoomBox.hidden = false
    if (!this.scroll) {
      this.scroll = h('div', { class: 'fsv-scroll', tabindex: '0', role: 'group' })
      this.sizer = h('div', { class: 'fsv-sizer' })
      this.canvas = h('div', { class: 'fsv-canvas' })
      this.wires = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
      this.wires.setAttribute('class', 'fsv-wires')
      this.wires.setAttribute('aria-hidden', 'true')
      this.me = h('div', { class: 'fsv-me', 'aria-hidden': 'true' },
        h('span', { class: 'fsv-me-tag' }, '지금 여기'),
        h('span', { class: 'fsv-me-art', html: mascotSvg({ mood: 'happy', size: 34 }) }),
      )
      this.outside = h('div', { class: 'fsv-outside', hidden: true })
      this.where = h('div', { class: 'fsv-where', 'aria-hidden': 'true' })
      this.canvas.append(this.wires, this.me)
      this.sizer.appendChild(this.canvas)
      this.scroll.appendChild(this.sizer)
      this.body.append(this.outside, this.scroll, this.where)
      this.scroll.addEventListener('click', (e) => this.#onTreeClick(e))
    }
    if (!this.body.contains(this.scroll)) {
      clear(this.body)
      this.body.append(this.outside, this.scroll, this.where)
    }

    // 이동한 항목의 그림 요소를 새 경로로 옮겨 달아요(미끄러지듯 움직이게)
    for (const [from, to] of this.pendingMoves) {
      for (const [path, el] of [...this.nodeEls]) {
        if (path === from || path.startsWith(from + '/')) {
          this.nodeEls.delete(path)
          this.nodeEls.set(to + path.slice(from.length), el)
        }
      }
    }
    this.pendingMoves = []

    const avail = { w: this.scroll.clientWidth || 520, h: this.scroll.clientHeight || 300 }
    const pick = fitTree(vfs, {
      root: rootPath, cwd, showHidden: this.showHidden, expanded: this.expanded, collapsed: this.collapsedByUser, showAll: this.showAll,
    }, avail)
    const model = pick?.model
    if (!model?.root) {
      clear(this.canvas)
      return
    }
    const size = pick.size
    const M = pick.opts.metrics
    this.metrics = M
    const { NODE_W } = M
    const s = this.userScale ?? pick.scale
    // 고른 방법이나 크기가 바뀌면(처음, 칸 크기 바뀜, 나무가 크게 자람) 지금 위치로 다시 맞춰요
    const fitKey = `${M.compact ? 'c' : 'n'}${pick.opts.pack ? 'p' : ''}${pick.opts.maxRows ?? ''}${pick.opts.autoDepth ?? ''}@${s.toFixed(2)}`
    const refit = fitKey !== this.fitKey
    this.fitKey = fitKey
    this.scale = s
    this.canvas.classList.toggle('is-compact', Boolean(M.compact))
    this.canvas.style.width = `${size.width}px`
    this.canvas.style.height = `${size.height}px`
    this.canvas.style.transform = s === 1 ? '' : `scale(${s})`
    this.sizer.style.width = `${Math.ceil(size.width * s)}px`
    this.sizer.style.height = `${Math.ceil(size.height * s)}px`

    // 선
    const w = treeWires(model.root, { metrics: M })
    this.wires.setAttribute('width', String(size.width))
    this.wires.setAttribute('height', String(size.height))
    this.wires.setAttribute('viewBox', `0 0 ${size.width} ${size.height}`)
    const wiresHtml = `<g class="fsv-wire">${w.base}</g><g class="fsv-wire is-hot">${w.hot}</g>`
    const wiresChanged = this.wiresHtml !== wiresHtml
    this.wiresHtml = wiresHtml
    if (wiresChanged) this.wires.innerHTML = wiresHtml
    if (wiresChanged && !this.firstPaint) {
      this.wires.classList.remove('is-redraw')
      void this.wires.getBoundingClientRect()
      this.wires.classList.add('is-redraw')
    }

    // 노드
    const seen = new Set()
    const addNode = (n) => {
      seen.add(n.path)
      let el = this.nodeEls.get(n.path)
      const isNew = !el
      if (!el) {
        el = this.#makeNode()
        this.nodeEls.set(n.path, el)
        this.canvas.insertBefore(el, this.me)
      }
      this.#fillNode(el, n, home)
      const left = n.row ? n.x : n.x - NODE_W / 2
      const top = n.row ? n.y : n.y
      el.style.translate = `${Math.round(left)}px ${Math.round(top)}px`
      // 목록 줄은 글자 길이만큼(max-content). 자리 계산(rowWidth)은 겹침을 피하는 어림값이에요.
      el.style.width = ''
      if (isNew && !this.firstPaint) {
        el.classList.add('is-new')
        setTimeout(() => el.classList.remove('is-new'), 700)
      }
      for (const c of n.children) addNode(c)
      // "+N개 더" 칩
      const moreKey = n.path + '\u0000more'
      if (n.moreAt) {
        seen.add(moreKey)
        let m = this.nodeEls.get(moreKey)
        if (!m) {
          m = h('button', { class: 'fsv-more-btn', type: 'button' })
          this.nodeEls.set(moreKey, m)
          this.canvas.insertBefore(m, this.me)
        }
        m.dataset.path = n.path
        m.textContent = `+${n.more}개 더`
        m.setAttribute('aria-label', `${n.name} 안의 항목 ${n.more}개 더 보기`)
        const mx = n.moreAt.row ? n.moreAt.x : n.moreAt.x - M.MORE_W / 2
        m.classList.toggle('is-row', n.moreAt.row)
        m.style.translate = `${Math.round(mx)}px ${Math.round(n.moreAt.y + (n.moreAt.row ? (M.ROW_H - 26) / 2 : M.NODE_H / 4))}px`
      }
    }
    addNode(model.root)

    for (const [path, el] of [...this.nodeEls]) {
      if (seen.has(path)) continue
      this.nodeEls.delete(path)
      if (this.firstPaint || prefersReducedMotion() || document.documentElement.classList.contains('reduced-motion')) el.remove()
      else {
        el.classList.add('is-leaving')
        setTimeout(() => el.remove(), 360)
      }
    }

    // 깜빡이
    const here = model.nodes.find((n) => n.isCwd)
    if (here) {
      this.me.hidden = false
      const mx = here.row ? here.x + here.w - 6 : here.x + (M.compact ? 10 : 14)
      const my = here.row ? here.y - (M.compact ? 28 : 26) : here.y - (M.compact ? 31 : 30)
      this.me.style.translate = `${Math.round(mx)}px ${Math.round(my)}px`
      this.me.classList.toggle('is-row', here.row)
      this.outside.hidden = true
      if (this.lastCwd !== null && this.lastCwd !== cwd) {
        this.me.classList.remove('is-hop')
        void this.me.offsetWidth
        this.me.classList.add('is-hop')
      }
      // 지금 위치 + 그 안의 항목(+ 되면 부모)이 보이게. 다 안 들어가면 지금 위치를 가운데 위쪽에.
      // 아이가 방금 펼친 폴더가 있으면 그 폴더 쪽을 보여 줘요.
      const opened = this.focusPath && model.nodes.find((n) => n.path === this.focusPath)
      if (opened) this.#scrollTo(cwdFocusBoxes(model, M, opened.path), { x: opened.row ? opened.x + opened.w / 2 : opened.x, y: opened.y }, s, false)
      else this.#scrollTo(cwdFocusBoxes(model, M), { x: here.row ? here.x + here.w / 2 : here.x, y: here.y }, s, this.firstPaint || refit)
    } else {
      this.me.hidden = true
      this.outside.hidden = false
      clear(this.outside)
      this.outside.append(
        h('span', { class: 'fsv-outside-art', html: mascotSvg({ mood: 'think', size: 26 }) }),
        h('span', {}, '깜빡이는 지금 이 그림 밖에 있어요: '),
        h('code', {}, tildeOf(home, cwd)),
      )
    }
    this.focusPath = null
    clear(this.where)
    const homeAt = cwd === home || cwd.startsWith(home + '/')
    this.where.append(
      h('span', { class: 'fsv-where-label' }, '지금 위치'),
      h('code', {}, homeAt ? h('span', { class: 'fsv-where-home' }, home) : null, homeAt ? cwd.slice(home.length) : cwd),
    )
    this.lastCwd = cwd
    const label = `나무 그림. 뿌리는 ${tildeOf(home, rootPath)}, 지금 위치는 ${tildeOf(home, cwd)}`
    this.scroll.setAttribute('aria-label', label)
    this.status.textContent = here ? `깜빡이 위치: ${tildeOf(home, cwd)}` : ''
    this.firstPaint = false
    this.#watchSize()
  }

  #makeNode() {
    const icon = h('span', { class: 'fsv-icon' })
    const name = h('span', { class: 'fsv-name' })
    const sub = h('span', { class: 'fsv-sub' })
    const chip = h('span', { class: 'fsv-chip', hidden: true })
    const el = h('div', { class: 'fsv-node' }, icon, h('span', { class: 'fsv-text' }, name, sub), chip)
    el.__parts = { icon, name, sub, chip }
    return el
  }

  #fillNode(el, n, home) {
    const { icon, name, sub, chip } = el.__parts
    const kind = iconKind(n.info, { home })
    const iconKey = `${kind}:${n.info.name}`
    if (el.dataset.iconKey !== iconKey) {
      icon.innerHTML = iconSvg(n.info, { home })
      el.dataset.iconKey = iconKey
    }
    const lbl = labelOf(n.info, { home })
    if (name.textContent !== lbl.name) name.textContent = lbl.name
    if (sub.textContent !== lbl.sub) sub.textContent = lbl.sub
    sub.hidden = !lbl.sub
    el.dataset.path = n.path
    el.title = tildeOf(home, n.path) + (n.info.type === 'dir' ? '/' : '')
    el.className = [
      'fsv-node', n.row ? 'is-row' : 'is-box', `is-${kind}`, n.info.type === 'dir' ? 'is-folder' : 'is-file',
      n.dot && 'is-dot', n.onPath && 'is-path', n.isCwd && 'is-cwd', n.collapsed && 'is-collapsed',
      el.classList.contains('is-new') && 'is-new',
    ].filter(Boolean).join(' ')
    if (n.collapsed) {
      chip.hidden = false
      chip.textContent = `+${n.hiddenKids}`
      chip.title = `안에 ${n.hiddenKids}개가 더 있어요 (눌러서 펼치기)`
    } else chip.hidden = true
  }

  #onTreeClick(e) {
    const more = e.target.closest?.('.fsv-more-btn')
    if (more) {
      this.showAll.add(more.dataset.path)
      this.focusPath = more.dataset.path
      this.refresh()
      return
    }
    const node = e.target.closest?.('.fsv-node')
    if (!node) return
    const path = node.dataset.path
    const info = this.vfs.stat(path)
    if (!info) return
    if (info.type === 'dir' && !info.app) {
      const cwd = this.getCwd()
      if (isInside(path, cwd)) {
        // 지금 위치로 가는 길은 늘 펼쳐 둬요
      } else if (node.classList.contains('is-collapsed')) {
        this.collapsedByUser.delete(path)
        this.expanded.add(path)
        this.focusPath = path
        this.refresh()
      } else if (path !== this.root) {
        this.expanded.delete(path)
        this.collapsedByUser.add(path)
        this.focusPath = path
        this.refresh()
      }
    }
    this.onPick?.(path, info)
  }

  /**
   * focus 상자들(나무 좌표, 큰 것부터) 중 칸에 들어가는 첫 상자가 보이게 스크롤해요. 하나도 안 들어가면 here(지금 위치)를 가운데 위쪽에 둬요.
   * force 가 아니면 이미 보이는 동안은 움직이지 않아요(아이가 직접 굴려 둔 자리를 지켜요).
   */
  #scrollTo(focus, here, s, force = false) {
    const sc = this.scroll
    if (!sc) return
    cancelAnimationFrame(this.scrollRaf)
    if (!sc.clientWidth) {
      // 아직 화면에 붙기 전(스텝을 만드는 중)이에요: 붙고 나서 맞춰요
      if (!this.destroyed && (this.scrollTries = (this.scrollTries ?? 0) + 1) <= 60) {
        this.scrollRaf = requestAnimationFrame(() => this.#scrollTo(focus, here, s, true))
      }
      return
    }
    this.scrollTries = 0
    const view = { l: sc.scrollLeft, t: sc.scrollTop, w: sc.clientWidth, h: sc.clientHeight }
    if (sc.scrollWidth <= view.w + 1 && sc.scrollHeight <= view.h + 1) return // 다 보여요
    const boxes = (focus ?? []).map((b) => ({ l: b.l * s, t: b.t * s, r: b.r * s, b: b.b * s }))
    const box = boxes.find((b) => b.r - b.l <= view.w && b.b - b.t <= view.h) ?? null
    const target = box ?? boxes[boxes.length - 1] ?? { l: here.x * s - 50, t: here.y * s - 30, r: here.x * s + 50, b: here.y * s + 90 }
    const inside = target.l >= view.l - 1 && target.r <= view.l + view.w + 1 && target.t >= view.t - 1 && target.b <= view.t + view.h + 1
    if (inside && !force) return
    const left = box ? (box.l + box.r) / 2 - view.w / 2 : here.x * s - view.w / 2
    const top = box ? (box.t + box.b) / 2 - view.h / 2 : target.t - 8
    const to = { left: Math.max(0, Math.round(left)), top: Math.max(0, Math.round(top)) }
    const smooth = !force && !prefersReducedMotion() && !document.documentElement.classList.contains('reduced-motion')
    if (typeof sc.scrollTo === 'function') sc.scrollTo({ ...to, behavior: smooth ? 'smooth' : 'auto' })
    else {
      sc.scrollLeft = to.left
      sc.scrollTop = to.top
    }
  }

  // ───────── finder ─────────

  #paintFinder() {
    const vfs = this.vfs
    const home = vfs.home
    this.zoomBox.hidden = true
    let cwd = this.getCwd()
    let info = vfs.stat(cwd)
    if (!info || info.type !== 'dir') {
      cwd = home
      info = vfs.stat(home)
    }
    if (!this.fwin) {
      this.ftitle = h('span', { class: 'fsv-ftitle' })
      this.fgrid = h('div', { class: 'fsv-fgrid', role: 'list' })
      this.fpath = h('div', { class: 'fsv-fpath', 'aria-label': '경로 막대' })
      this.fcount = h('div', { class: 'fsv-fcount' })
      this.fwin = h('div', { class: 'fsv-fwin' },
        h('div', { class: 'fsv-fbar' }, h('span', { class: 'mac-lights', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), this.ftitle),
        this.fgrid,
        this.fpath,
        this.fcount,
      )
      this.fprev = new Set()
    }
    if (!this.body.contains(this.fwin)) {
      clear(this.body)
      this.body.appendChild(this.fwin)
      this.fprev = null
    }
    clear(this.ftitle)
    this.ftitle.append(h('span', { class: 'fsv-ftitle-ico', html: iconSvg(info, { home }) }), h('span', {}, finderName(info, { home })))
    let items = []
    try {
      items = vfs.list(cwd, { all: this.showHidden }).filter((i) => this.showHidden || !i.hidden)
    } catch {
      items = []
    }
    items.sort((a, b) => finderName(a, { home }).localeCompare(finderName(b, { home }), 'ko', { numeric: true }))
    const prev = this.fprev
    clear(this.fgrid)
    for (const it of items) {
      const el = h('div', { class: ['fsv-fitem', it.dot && 'is-dot', this.selectPath === it.path && 'is-selected', prev && !prev.has(it.path) && 'is-new'], role: 'listitem', title: it.name },
        h('span', { class: 'fsv-fico', html: iconSvg(it, { home }) }),
        h('span', { class: 'fsv-flabel' }, finderLabel(finderName(it, { home }))),
      )
      this.fgrid.appendChild(el)
    }
    if (!items.length) this.fgrid.appendChild(h('p', { class: 'fsv-fempty' }, '폴더가 비어 있어요'))
    this.fprev = new Set(items.map((i) => i.path))
    clear(this.fpath)
    const crumbs = pathCrumbs(vfs, cwd)
    crumbs.forEach((c, i) => {
      if (i) this.fpath.appendChild(h('span', { class: 'fsv-fsep', 'aria-hidden': 'true' }, '›'))
      this.fpath.appendChild(h('span', { class: 'fsv-fcrumb' }, h('span', { class: 'fsv-fcrumb-ico', html: c.info ? iconSvg(c.info, { home }) : '' }), h('span', {}, c.label)))
    })
    this.fcount.textContent = `항목 ${items.length}개`
    this.status.textContent = `Finder 그림: ${finderName(info, { home })}`
    this.firstPaint = false
  }

  destroy() {
    this.destroyed = true
    clearTimeout(this.timer)
    cancelAnimationFrame(this.scrollRaf)
    this.resizeObs?.disconnect()
    this.offChange?.()
    this.tools.remove()
    this.el.remove()
  }
}

export default FsView
