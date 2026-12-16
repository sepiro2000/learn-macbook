// 여러 유닛이 함께 쓰는 공용 그림. art('이름', opts)로 불러요. 모두 kit.js 부품으로 만들었어요.
// 이름과 opts 표: docs/ART.md
//
//   macbook · keyboard · combo · gesture · desktop · window-buttons · finder · terminal · file-types ·
//   folder-rooms · tree · address · mascot · spotlight · placeholder-photo (+ photo-cat, photo-dog …)

import {
  PALETTE as P, LEVEL_COLORS, TYPE, R, esc, uid, shade, mix, alpha, textWidth, wrapText, text, textLines, svg, pill, callout,
  arrow, icon, folderIcon, fileIcon, appIcon, itemIcon, fileType, macWindow, finderWindow, terminalWindow, keycap, comboKeys,
  keyInfo, macKeyboard, hand, trackpad, wallpaper, menuBar, dock, tree as kitTree, house, chipRow, envelope, mascot as kitMascot,
  speechBubble, groundShadow, softShadow, trafficLights, numberBubble, sparkle, MONO, card, fitText,
} from './kit.js'

const ART = {}

// ───────────────────────────── macbook ─────────────────────────────
// 앞에서 조금 위로 내려다본 모습(좌우 대칭 원근). 화면은 반듯한 네모, 바닥판은 앞쪽이 넓은 사다리꼴이고
// 키보드·트랙패드도 같은 원근으로 그려요. 옆면 단자는 이 각도에서 안 보여서, 강조할 때 '옆에서 본 모습' 돋보기 그림을 붙여요.
// (M2 이후 맥북 에어: 노치 + 카메라, 왼쪽 옆 MagSafe·USB-C 2개, 오른쪽 옆 이어폰 단자, 스피커는 화면과 키보드 사이 힌지 쪽)

const MB = { cx: 320, lidTop: 44, lidW: 340, hingeY: 272, frontY: 374, frontW: 436, lip: 11 }
MB.r = MB.lidW / MB.frontW
/** 바닥판 위의 점. u: 0(왼쪽)~1(오른쪽), t: 0(뒤, 힌지)~1(앞 모서리). 진짜 원근(멀수록 좁고 짧게) */
function deckPt(u, t) {
  const z = 1 - (1 - MB.r) * t
  const sc = (1 / z - 1) / (1 / MB.r - 1)
  return [MB.cx + (u - 0.5) * (MB.lidW / z), MB.hingeY + (MB.frontY - MB.hingeY) * sc]
}
/** 꼭짓점 4개(또는 그 이상) 다각형을 둥근 모서리 path로 */
function roundPoly(pts, rad) {
  const n = pts.length
  const cut = (a, b, d) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; const k = Math.min(d, L / 2) / L; return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k] }
  let d = ''
  for (let i = 0; i < n; i++) {
    const p = pts[i]
    const a = cut(p, pts[(i - 1 + n) % n], rad)
    const b = cut(p, pts[(i + 1) % n], rad)
    d += `${i ? 'L' : 'M'}${R(a[0])} ${R(a[1])}Q${R(p[0])} ${R(p[1])} ${R(b[0])} ${R(b[1])}`
  }
  return d + 'Z'
}
const deckQuad = (u0, u1, t0, t1) => [deckPt(u0, t0), deckPt(u1, t0), deckPt(u1, t1), deckPt(u0, t1)]

/** 옆에서 본 모습 돋보기 카드 (단자 강조용). side: 'left'|'right', names=false면 단자 이름(충전·USB-C·이어폰 단자)을 숨겨요 */
function sideZoom(side, hc, names = true) {
  const left = side === 'left'
  const w = 134
  const h = 108
  const x = left ? 8 : 640 - 8 - w
  const y = 156
  const target = left ? deckPt(0, 0.2) : deckPt(1, 0.2)
  const tx = target[0] + (left ? -3 : 3)
  let s = ''
  // 돋보기 연결선 + 단자 쪽 동그라미
  s += `<path d="M${R(left ? x + w - 18 : x + 18)} ${R(y + h)}L${R(tx)} ${R(target[1])}" stroke="${hc}" stroke-width="2.5" stroke-dasharray="5 5" stroke-linecap="round"/>`
  s += `<circle cx="${R(tx)}" cy="${R(target[1])}" r="9" fill="${alpha(hc, 0.2)}" stroke="${hc}" stroke-width="3"/>`
  s += card({ x, y, w, h, r: 16, fill: '#fff', stroke: hc, sw: 2.5, lip: 4 })
  s += text(left ? '왼쪽 옆' : '오른쪽 옆', { x: x + w / 2, y: y + 24, size: 15, weight: 800, fill: shade(hc, -0.2) })
  // 옆면: 얇은 판(바닥) + 뒤쪽에서 올라가는 화면 모서리
  const bx = x + 14
  const bw = w - 28
  const by = y + 58
  const back = left ? bx : bx + bw // 왼쪽 옆에서 보면 뒤(힌지)가 왼쪽, 오른쪽 옆에서 보면 뒤가 오른쪽
  s += `<path d="M${R(back)} ${R(by)}L${R(back + (left ? -8 : 8))} ${R(by - 26)}" stroke="${MB_ALU.edge}" stroke-width="6" stroke-linecap="round"/>`
  s += `<rect x="${R(bx)}" y="${R(by)}" width="${R(bw)}" height="15" rx="7.5" fill="${MB_ALU.side}" stroke="${MB_ALU.edge}" stroke-width="1.5"/>`
  const py = by + 7.5
  if (left) {
    s += `<rect x="${R(bx + 9)}" y="${R(py - 3)}" width="20" height="6" rx="3" fill="#3A3E49"/>` // MagSafe(충전)
    s += `<rect x="${R(bx + 52)}" y="${R(py - 2.5)}" width="13" height="5" rx="2.5" fill="#3A3E49"/><rect x="${R(bx + 72)}" y="${R(py - 2.5)}" width="13" height="5" rx="2.5" fill="#3A3E49"/>` // USB-C 2개
    if (names) s += text('충전', { x: bx + 19, y: by + 36, size: 13, weight: 800, fill: P.inkSoft })
    if (names) s += text('USB-C', { x: bx + 68.5, y: by + 36, size: 13, weight: 800, fill: P.inkSoft })
  } else {
    s += `<circle cx="${R(bx + bw - 22)}" cy="${R(py)}" r="3.6" fill="#3A3E49"/>`
    if (names) s += text('이어폰 단자', { x: bx + bw - 30, y: by + 36, size: 13, weight: 800, fill: P.inkSoft })
  }
  return s
}
const MB_ALU = { top0: '#EEF0F4', top1: '#D9DDE4', side: '#CDD2DA', edge: '#A9AFBB', well: '#C9CED7', lip: '#C3C8D1' }

ART.macbook = (o = {}) => {
  const { labels = false, highlight = null } = o
  const hc = P.brand
  const { cx, lidTop, lidW, hingeY, frontY, frontW, lip } = MB
  const lidX = cx - lidW / 2
  const lidH = hingeY - lidTop
  const sh = softShadow({ dy: 10, blur: 12, opacity: 0.16 })
  const gid = uid('mb')
  let s = `<defs>${sh.def}<linearGradient id="${gid}-d" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${MB_ALU.top0}"/><stop offset="1" stop-color="${MB_ALU.top1}"/></linearGradient></defs>`
  s += groundShadow({ x: cx, y: frontY + lip + 6, w: frontW * 1.06, h: 9, opacity: 0.13 })

  // ── 화면(뚜껑) ──
  let lid = `<rect x="${lidX}" y="${lidTop}" width="${lidW}" height="${lidH}" rx="16" fill="#C9CED7"/>`
  lid += `<rect x="${lidX + 3}" y="${lidTop + 3}" width="${lidW - 6}" height="${lidH - 6}" rx="13.5" fill="${P.bezel}"/>`
  const sx = lidX + 13
  const sy = lidTop + 13
  const sw = lidW - 26
  const sh2 = lidH - 13 - 22
  lid += wallpaper({ x: sx, y: sy, w: sw, h: sh2, r: 5 })
  lid += `<rect x="${sx}" y="${sy}" width="${sw}" height="11" fill="rgba(255,255,255,.5)"/>` // 메뉴 막대
  lid += `<rect x="${sx + 40}" y="${sy + 30}" width="148" height="94" rx="7" fill="#fff" opacity=".96"/><rect x="${sx + 40}" y="${sy + 30}" width="148" height="15" rx="7" fill="${P.windowBar}"/><rect x="${sx + 40}" y="${sy + 38}" width="148" height="7" fill="${P.windowBar}"/>`
  lid += trafficLights({ x: sx + 50, y: sy + 37.5, r: 3, gap: 9 })
  lid += [0, 1, 2].map((i) => folderIcon({ x: sx + 70 + i * 44, y: sy + 76, size: 30 })).join('')
  lid += `<rect x="${cx - 70}" y="${sy + sh2 - 22}" width="140" height="17" rx="6" fill="rgba(255,255,255,.5)"/>`
  lid += ['#2F7BF5', '#FF5F57', '#28C840', '#FEBC2E', P.brand, '#30B0C7', '#AF52DE'].map((c, i) => `<rect x="${cx - 64 + i * 19}" y="${sy + sh2 - 19.5}" width="13" height="12" rx="3.5" fill="${c}"/>`).join('')
  // 노치 + 카메라
  lid += `<path d="M${cx - 24} ${sy - 1}H${cx + 24}V${sy + 7}Q${cx + 24} ${sy + 12} ${cx + 19} ${sy + 12}H${cx - 19}Q${cx - 24} ${sy + 12} ${cx - 24} ${sy + 7}Z" fill="${P.bezel}"/>`
  const camY = sy + 4
  lid += `<circle cx="${cx}" cy="${camY}" r="3.2" fill="#2B3352"/><circle cx="${cx - 0.9}" cy="${camY - 0.9}" r="1" fill="#7D8BC7"/>`
  if (highlight === 'camera') lid += `<circle cx="${cx + 8}" cy="${camY}" r="1.8" fill="${P.lightGreen}"/>`
  // 힌지(여기 안쪽에 스피커가 숨어 있어요)
  lid += `<rect x="${lidX + 8}" y="${hingeY - 8}" width="${lidW - 16}" height="7" rx="3" fill="#2A2D36"/>`
  s += `<g filter="url(#${sh.id})">${lid}</g>`
  if (highlight === 'screen') s += `<rect x="${sx - 3}" y="${sy - 3}" width="${sw + 6}" height="${sh2 + 6}" rx="7" fill="${alpha(hc, 0.16)}" stroke="${hc}" stroke-width="4"/>`
  if (highlight === 'camera') s += `<circle cx="${cx}" cy="${camY}" r="11" fill="none" stroke="${hc}" stroke-width="3.5"/>`

  // ── 바닥판 ──
  const fl = deckPt(0, 1)
  const fr = deckPt(1, 1)
  // 앞면(두께)
  s += `<path d="M${R(fl[0])} ${R(fl[1] - 2)}H${R(fr[0])}Q${R(fr[0] + 1)} ${R(fr[1] + lip)} ${R(fr[0] - 12)} ${R(fr[1] + lip)}H${R(fl[0] + 12)}Q${R(fl[0] - 1)} ${R(fl[1] + lip)} ${R(fl[0])} ${R(fl[1] - 2)}Z" fill="${MB_ALU.lip}"/>`
  // 윗면
  s += `<path d="${roundPoly(deckQuad(0, 1, 0, 1), 9)}" fill="url(#${gid}-d)" stroke="${MB_ALU.edge}" stroke-width="1.3"/>`
  // 앞 모서리 손가락 홈
  s += `<path d="M${R(cx - 26)} ${R(fl[1])}Q${R(cx)} ${R(fl[1] + 8)} ${R(cx + 26)} ${R(fl[1])}" fill="#AEB4C0"/>`
  // 키보드 (평면 배치를 원근으로 옮겨요)
  const KB = { u0: 0.065, u1: 0.935, t0: 0.055, t1: 0.53 }
  const km = macKeyboard.measure({ x: 0, y: 0, w: 1000, deck: false })
  const kpt = (kx, ky) => deckPt(KB.u0 + (kx / 1000) * (KB.u1 - KB.u0), KB.t0 + (ky / km.h) * (KB.t1 - KB.t0))
  s += `<path d="${roundPoly(deckQuad(KB.u0 - 0.012, KB.u1 + 0.012, KB.t0 - 0.02, KB.t1 + 0.02), 5)}" fill="${MB_ALU.well}"/>`
  for (const k of km.keys) {
    const pts = [kpt(k.x, k.y), kpt(k.x + k.w, k.y), kpt(k.x + k.w, k.y + k.h), kpt(k.x, k.y + k.h)]
    const on = (highlight === 'touchid' && k.id === 'touchid')
    s += `<path d="${roundPoly(pts, 1.6)}" fill="${on ? hc : P.keyDark}"/>`
  }
  if (highlight === 'keyboard') s += `<path d="${roundPoly(deckQuad(KB.u0 - 0.025, KB.u1 + 0.025, KB.t0 - 0.05, KB.t1 + 0.05), 8)}" fill="${alpha(hc, 0.2)}" stroke="${hc}" stroke-width="4"/>`
  const tid = km.keys.find((k) => k.id === 'touchid')
  const tidPt = kpt(tid.x + tid.w / 2, tid.y + tid.h / 2)
  if (highlight === 'touchid') s += `<ellipse cx="${R(tidPt[0])}" cy="${R(tidPt[1])}" rx="15" ry="9" fill="none" stroke="${hc}" stroke-width="3"/>`
  // 트랙패드
  const tpOn = highlight === 'trackpad'
  s += `<path d="${roundPoly(deckQuad(0.29, 0.71, 0.6, 0.935), 7)}" fill="${tpOn ? alpha(hc, 0.2) : '#E6E9EE'}" stroke="${tpOn ? hc : MB_ALU.edge}" stroke-width="${tpOn ? 4 : 1.3}"/>`
  // 단자 강조: 바닥판 옆 모서리 + 옆에서 본 돋보기
  if (highlight === 'port-left' || highlight === 'port-right') {
    const L = highlight === 'port-left'
    const a = deckPt(L ? 0 : 1, 0.08)
    const b = deckPt(L ? 0 : 1, 0.4)
    s += `<path d="M${R(a[0] + (L ? -2 : 2))} ${R(a[1])}L${R(b[0] + (L ? -2 : 2))} ${R(b[1])}" stroke="${alpha(hc, 0.5)}" stroke-width="7" stroke-linecap="round"/>`
    s += sideZoom(L ? 'left' : 'right', hc, o.labels !== false)
  }
  // 스피커 강조: 힌지 + 양쪽 소리 표시
  if (highlight === 'speaker') {
    s += `<rect x="${lidX + 4}" y="${hingeY - 12}" width="${lidW - 8}" height="15" rx="6" fill="none" stroke="${hc}" stroke-width="3.5"/>`
    s += icon('speaker', { x: lidX - 20, y: hingeY - 6, size: 28, color: hc, sw: 2.4 })
    s += `<g transform="translate(${lidX + lidW + 20} ${hingeY - 6}) scale(-1 1)">${icon('speaker', { x: 0, y: 0, size: 28, color: hc, sw: 2.4 })}</g>`
  }

  // ── 이름표 ──
  const edgeL = deckPt(0, 0.22)
  const edgeR = deckPt(1, 0.22)
  const parts = {
    camera: { text: '카메라', at: [cx, camY], pos: [222, 22] },
    screen: { text: '화면', at: [sx + 30, sy + 150], pos: [76, 150] },
    keyboard: { text: '키보드', at: kpt(160, km.h * 0.55), pos: [70, 300] },
    'port-left': { text: 'MagSafe·USB-C 단자', at: [edgeL[0] - 3, edgeL[1]], pos: [94, 400] },
    trackpad: { text: '트랙패드', at: deckPt(0.5, 0.8), pos: [320, 412] },
    speaker: { text: '스피커', at: [lidX + lidW - 34, hingeY - 5], pos: [574, 222] },
    touchid: { text: 'Touch ID (전원)', at: tidPt, pos: [574, 270] },
    'port-right': { text: '이어폰 단자', at: [edgeR[0] + 3, edgeR[1]], pos: [566, 400] },
  }
  // 단자 강조는 돋보기가 이름표 역할을 해요. labels:false를 직접 주면 강조한 곳의 이름표도 숨겨요('여기는 어디?' 퀴즈용)
  const show = labels ? Object.keys(parts) : o.labels !== false && highlight && parts[highlight] && !String(highlight).startsWith('port') ? [highlight] : []
  s += show.map((k) => callout({ x: parts[k].pos[0], y: parts[k].pos[1], text: parts[k].text, to: parts[k].at, active: k === highlight, size: 15 })).join('')
  const names = { screen: '화면', camera: '카메라', keyboard: '키보드', trackpad: '트랙패드', touchid: 'Touch ID(전원 버튼)', speaker: '스피커', 'port-left': '왼쪽 옆 단자(MagSafe 충전, USB-C)', 'port-right': '오른쪽 옆 이어폰 단자' }
  const title = highlight && names[highlight] ? (o.labels === false ? '맥북 에어 그림 — 한 곳을 강조했어요' : `맥북 에어 그림 — ${names[highlight]}을(를) 강조했어요`) : labels ? '맥북 에어 각 부분의 이름: 카메라, 화면, 키보드, 트랙패드, Touch ID(전원 버튼), 스피커, 왼쪽 옆 MagSafe·USB-C 단자, 오른쪽 옆 이어폰 단자' : '맥북 에어 그림'
  return svg({ w: 640, h: 432, title, body: s })
}

// ───────────────────────────── keyboard ─────────────────────────────

// 조합(⌘ + C)에서 '누른 채로' 쓰는 키
const MOD_IDS = new Set(['cmd', 'shift', 'option', 'control', 'fn'])
const ARROW_KO = { left: '왼쪽', right: '오른쪽', up: '위', down: '아래' }
/** 강조한 키들이 한 번에 누르는 조합인지 어림: 조합 키 1개 이상 + 나머지 키 딱 1개 (⌘C, ⇧⌘Z, control+스페이스 바, fn+control+←) */
function looksLikeCombo(hl) {
  const ids = [...new Set(hl.map((k) => keyInfo(k).id))]
  const mods = ids.filter((id) => MOD_IDS.has(id)).length
  return mods >= 1 && ids.length - mods === 1
}

ART.keyboard = (o = {}) => {
  const { highlight = [], labels = true, compact = false, theme = 'dark' } = o
  const hl = Array.isArray(highlight) ? highlight : [highlight]
  // combo: true면 이름표를 '+'로 이어 한 조합으로, false면 따로따로. 안 주면 어림(조합 키 + 다른 키 1개일 때만 조합)
  const combo = typeof o.combo === 'boolean' ? o.combo : looksLikeCombo(hl)
  const showLabels = labels && hl.length > 0
  // 빛나는 키 이름표: [⌘ command] + [C] (조합) 또는 [return] [delete] [esc] (따로). 같은 키는 한 번만
  const tags = []
  if (showLabels) {
    const m0 = macKeyboard.measure({ x: 10, y: 0, w: 620, rows: compact ? 'compact' : 'all' })
    const seen = new Set()
    for (const raw of hl) {
      const info = keyInfo(raw)
      if (seen.has(info.id) || !m0.keys.some((k) => k.id === info.id || k.id.startsWith(info.id + '-'))) continue
      seen.add(info.id)
      const arrow = ARROW_KO[info.id]
      const glyph = arrow ? `arrow-${info.id}` : info.glyph && !info.glyph.startsWith('tri') ? info.glyph : null
      const label = arrow ? `${arrow} 화살표` : glyph ? (info.name || info.ko) : info.label
      tags.push({ label, glyph, w: pill.measure({ text: label, size: 18, icon: glyph }).w })
    }
  }
  // 이름표 줄 나누기 (폭 620 안에서)
  const sepW = combo ? 30 : 14
  const rows = []
  for (const t of tags) {
    const row = rows[rows.length - 1]
    const rowW = row ? row.reduce((a, x) => a + x.w, 0) + sepW * row.length : 0
    if (!row || rowW + t.w > 620) rows.push([t])
    else row.push(t)
  }
  const rowH = 50
  const top = rows.length ? 14 + rows.length * rowH : 10
  const kw = 620
  const m = macKeyboard.measure({ x: 10, y: top, w: kw, rows: compact ? 'compact' : 'all' })
  let s = macKeyboard({ x: 10, y: top, w: kw, rows: compact ? 'compact' : 'all', highlight: hl, theme, capsOn: o.capsOn })
  rows.forEach((row, ri) => {
    const y = 30 + ri * rowH
    const total = row.reduce((a, t) => a + t.w, 0) + sepW * Math.max(0, row.length - 1)
    let cx = 320 - total / 2
    row.forEach((t, i) => {
      if (i) {
        if (combo) s += icon('plus', { x: cx + sepW / 2, y, size: 18, color: P.inkSoft, sw: 3 })
        cx += sepW
      }
      s += pill({ x: cx + t.w / 2, y, text: t.label, size: 18, fill: P.brand, color: '#fff', icon: t.glyph, lip: true })
      cx += t.w
    })
  })
  const names = hl.map((k) => keyInfo(k)).map((i) => ARROW_KO[i.id] ? `${ARROW_KO[i.id]} 화살표` : i.glyph && i.name ? i.name : i.label).join(combo ? ' + ' : ', ')
  return svg({ w: 640, h: R(m.h + top + 14), title: hl.length ? `맥북 키보드 그림 — ${names} 키가 빛나요` : '맥북 에어 키보드 그림 (한국어 배열)', body: s })
}

// ───────────────────────────── combo ─────────────────────────────

// 그림 폭을 내용(키 + 글)에 맞춰 줄여요(360~640). 이야기 카드처럼 좁은 칸에서도 키가 크게 보여요.
// opts: keys, caption, sub, pressed, theme, wide(true면 예전처럼 늘 640 폭)
ART.combo = (o = {}) => {
  const keys = o.keys ?? ['⌘', 'C']
  const caption = o.caption ?? ''
  const sub = o.sub ?? ''
  const capSize = 28
  const subSize = 18
  let h = 104
  let km = comboKeys.measure(keys, { h })
  if (km.w > 600) { h = Math.floor((h * 600) / km.w); km = comboKeys.measure(keys, { h }) }
  const want = Math.max(km.w + 56, caption ? Math.min(textWidth(caption, capSize, { weight: 800 }) + 48, 560) : 0, sub ? Math.min(textWidth(sub, subSize, { weight: 600 }) + 48, 520) : 0)
  const W = o.wide ? 640 : Math.round(Math.min(640, Math.max(360, want)))
  const cx = W / 2
  const top = 24
  let s = comboKeys(keys, { x: cx, y: top, h, pressed: o.pressed ?? true, theme: o.theme ?? 'light' })
  let H = top + h + 22
  if (caption) {
    const lines = wrapText(caption, W - 40, capSize, { weight: 800 })
    s += textLines(lines, { x: cx, y: H + capSize * 0.85, size: capSize, weight: 800, lineHeight: 1.25 })
    H += lines.length * capSize * 1.25 + 10
  }
  if (sub) {
    const lines = wrapText(sub, W - 40, subSize, { weight: 600 })
    s += textLines(lines, { x: cx, y: H + subSize * 0.85, size: subSize, weight: 600, fill: P.inkSoft, lineHeight: 1.35 })
    H += lines.length * subSize * 1.35 + 6
  }
  const spoken = keys.map((k) => { const i = keyInfo(k); return ARROW_KO[i.id] ? `${ARROW_KO[i.id]} 화살표` : i.glyph && i.name ? i.name : i.label }).join(' + ')
  return svg({ w: W, h: R(H + 12), title: `단축키 ${spoken}${caption ? ' — ' + caption : ''}`, body: s })
}

// ───────────────────────────── gesture ─────────────────────────────

const GESTURES = {
  // desc의 \n = 줄바꿈 자리 (좁은 글 칸에서 낱말 하나만 남거나 괄호가 갈라지지 않게)
  tap: { fingers: 1, motion: 'tap', name: '탭하여 클릭하기', desc: '한 손가락으로 가볍게 톡!\n(시스템 설정에서 켜요)' },
  click: { fingers: 1, motion: 'click', name: '클릭하기', desc: '딸깍 소리가 나게\n한 손가락으로 꾹 눌러요' },
  'secondary-click': { fingers: 2, motion: 'tap', name: '보조 클릭하기', desc: '두 손가락으로 클릭해요\n(오른쪽 클릭과 같아요)' },
  scroll: { fingers: 2, motion: 'up', name: '스크롤하기', desc: '두 손가락으로\n위아래로 쓸어요' },
  zoom: { fingers: 2, motion: 'pinch-out', name: '확대 또는 축소하기', desc: '두 손가락을 벌리면 커지고\n오므리면 작아져요' },
  'zoom-out': { fingers: 2, motion: 'pinch-in', name: '축소하기', desc: '두 손가락을 오므리면\n작아져요' },
  'swipe-pages': { fingers: 2, motion: 'left', name: '페이지 쓸어넘기기', desc: '두 손가락으로 옆으로 쓸면\n앞·뒤 페이지로 가요' },
  'mission-control': { fingers: 3, motion: 'up', name: 'Mission Control', desc: '세 손가락으로 위로 쓸어\n열린 창을 모두 봐요' },
  'app-expose': { fingers: 3, motion: 'down', name: '앱 Exposé', desc: '세 손가락으로 아래로 쓸어\n이 앱의 창만 모아 봐요' },
}

function miniScreen(kind, x, y, w, h) {
  const id = uid('ms')
  let s = `<defs><clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/></clipPath></defs>`
  s += `<rect x="${x - 6}" y="${y - 6}" width="${w + 12}" height="${h + 12}" rx="14" fill="${P.bezel}"/>`
  s += `<g clip-path="url(#${id})">${wallpaper({ x, y, w, h, tone: 'ocean' })}`
  const win = (wx, wy, ww, wh, body = '', col = '#fff') => `<rect x="${wx}" y="${wy + 2}" width="${ww}" height="${wh}" rx="6" fill="rgba(31,35,48,.18)"/><rect x="${wx}" y="${wy}" width="${ww}" height="${wh}" rx="6" fill="${col}"/><rect x="${wx}" y="${wy}" width="${ww}" height="12" rx="6" fill="${P.windowBar}"/>${trafficLights({ x: wx + 8, y: wy + 6, r: 2.4, gap: 7 })}${body}`
  const lines = (lx, ly, n, lw) => Array.from({ length: n }, (_, i) => `<rect x="${lx}" y="${ly + i * 11}" width="${lw * [1, 0.8, 0.9, 0.6, 0.85, 0.7][i % 6]}" height="5" rx="2.5" fill="${P.paperLine}"/>`).join('')
  const cxm = x + w / 2
  const cym = y + h / 2
  switch (kind) {
    case 'tap':
    case 'click':
      s += win(x + 18, y + 16, w - 36, h - 34, `<rect x="${cxm - 34}" y="${cym - 6}" width="68" height="26" rx="13" fill="${P.brand}"/>${text('열기', { x: cxm, y: cym + 7, size: 13, fill: '#fff', valign: 'middle' })}`)
      s += `<circle cx="${cxm + 28}" cy="${cym + 16}" r="11" fill="${alpha(P.warn, 0.25)}" stroke="${P.warn}" stroke-width="2.5"/>` + icon('pointer', { x: cxm + 36, y: cym + 26, size: 24, color: P.ink })
      break
    case 'secondary-click':
      s += win(x + 14, y + 14, w - 60, h - 40, lines(x + 26, y + 36, 4, 70))
      s += `<rect x="${cxm - 26}" y="${cym - 22}" width="108" height="74" rx="8" fill="#fff" stroke="${P.windowEdge}"/>`
      s += ['열기', '이름 변경', '휴지통으로 이동'].map((t, i) => (i === 0 ? `<rect x="${cxm - 22}" y="${cym - 18 + i * 22}" width="100" height="20" rx="5" fill="${P.selectBlue}"/>` : '') + text(t, { x: cxm - 14, y: cym - 8 + i * 22, size: 12, weight: 600, fill: i === 0 ? '#fff' : P.ink, anchor: 'start', valign: 'middle', maxWidth: 88 })).join('')
      s += icon('pointer', { x: cxm - 28, y: cym - 18, size: 24, color: P.ink })
      break
    case 'scroll':
      s += win(x + 18, y + 12, w - 36, h - 20, lines(x + 30, y + 34, 6, 80) + `<rect x="${x + w - 30}" y="${y + 30}" width="5" height="${h - 50}" rx="2.5" fill="#E6E8EE"/><rect x="${x + w - 30}" y="${y + 44}" width="5" height="30" rx="2.5" fill="#9AA0AE"/>`)
      s += arrow({ from: [x + w - 46, cym + 20], to: [x + w - 46, cym - 22], color: P.brand, width: 3.5 })
      break
    case 'zoom':
    case 'zoom-out': {
      const big = kind === 'zoom'
      s += win(x + 18, y + 12, w - 36, h - 20, '')
      const k = big ? 1.5 : 0.8
      s += `<g transform="translate(${cxm} ${cym + 8}) scale(${k})"><rect x="-26" y="-20" width="52" height="38" rx="5" fill="#CDEBFF"/><circle cx="12" cy="-9" r="5" fill="${P.sun}"/><path d="M-26 12L-8 -6L4 6L12 -1L26 12V13Q26 18 21 18H-21Q-26 18 -26 13Z" fill="${P.ok}"/></g>`
      s += icon(big ? 'plus' : 'minus', { x: x + w - 34, y: y + 34, size: 22, color: P.brand, sw: 3.5 })
      break
    }
    case 'swipe-pages':
      s += win(x + 30, y + 14, w - 50, h - 28, lines(x + 44, y + 36, 5, 70))
      s += `<rect x="${x - 30}" y="${y + 20}" width="${w - 60}" height="${h - 40}" rx="6" fill="#fff" opacity=".75"/>`
      s += arrow({ from: [cxm + 30, y + h - 22], to: [cxm - 40, y + h - 22], color: P.brand, width: 3.5 })
      break
    case 'mission-control':
      ;[[0, 0], [1, 0], [2, 0], [0.5, 1], [1.5, 1]].forEach(([c, r], i) => {
        s += win(x + 14 + c * ((w - 28) / 3) + 4, y + 16 + r * ((h - 30) / 2), (w - 28) / 3 - 10, (h - 30) / 2 - 12, '', ['#fff', '#FFF6D8', '#E8F4FF', '#F2EEFF', '#E9FBF3'][i])
      })
      break
    case 'app-expose':
      ;[0, 1, 2].forEach((c) => { s += win(x + 12 + c * ((w - 24) / 3) + 3, y + 30, (w - 24) / 3 - 8, h - 70, lines(x + 20 + c * ((w - 24) / 3), y + 50, 3, 26), '#fff') })
      s += `<rect x="${x}" y="${y + h - 28}" width="${w}" height="28" fill="rgba(31,35,48,.25)"/>`
      break
    default:
      break
  }
  return s + '</g>'
}

ART.gesture = (o = {}) => {
  const kind = GESTURES[o.kind] ? o.kind : 'tap'
  const g = GESTURES[kind]
  const hcol = P.brand
  let s = ''
  s += trackpad({ x: 34, y: 34, w: 330, h: 222 })
  s += hand({ x: 200, y: 122, fingers: g.fingers, motion: g.motion, color: hcol, scale: 1.17 })
  // 결과 화면
  s += arrow({ from: [392, 132], to: [432, 132], color: P.inkFaint, width: 4 })
  s += miniScreen(kind, 452, 64, 168, 122)
  s += text(g.name, { x: 536, y: 232, size: 21, weight: 800, maxWidth: 196 })
  const lines = wrapText(g.desc, 188, 15.5)
  s += textLines(lines, { x: 536, y: 262, size: 15.5, weight: 600, fill: P.inkSoft, lineHeight: 1.4 })
  return svg({ w: 640, h: 380, title: `트랙패드 제스처: ${g.name} — ${g.desc.replace(/\n/g, ' ')}`, body: s })
}

// ───────────────────────────── desktop ─────────────────────────────

ART.desktop = (o = {}) => {
  const { labels = false, highlight = null } = o
  const hc = P.brand
  const X = 20
  const Y = 16
  const W = 600
  const H = 376
  const sx = X + 8
  const sy = Y + 8
  const sw = W - 16
  const sh = H - 16
  const mbH = 24
  let s = `<rect x="${X}" y="${Y}" width="${W}" height="${H}" rx="18" fill="${P.bezel}"/>`
  s += wallpaper({ x: sx, y: sy, w: sw, h: sh, r: 11 })
  s += menuBar({ x: sx, y: sy, w: sw, h: mbH, app: 'Finder' })
  const mpos = menuBar.positions({ x: sx, w: sw, h: mbH, app: 'Finder' })
  // 데스크탑 아이콘
  const dx = sx + sw - 52
  const lab = { labelSize: 13, labelColor: '#fff', labelHalo: 'rgba(31,35,48,.38)', labelMax: 96 }
  s += itemIcon({ name: '사진', kind: 'folder' }, { x: dx, y: sy + 62, size: 42, ...lab })
  s += itemIcon({ name: '숙제.txt' }, { x: dx, y: sy + 136, size: 42, ...lab })
  s += itemIcon({ name: '스크린샷.png' }, { x: dx, y: sy + 210, size: 42, ...lab })
  // 창
  const wx = sx + 104
  const wy = sy + 58
  const ww = 340
  const wh = 196
  s += finderWindow({ x: wx, y: wy, w: ww, h: wh, title: '문서', sidebar: ['데스크탑', '문서', '다운로드'], items: [{ name: '숙제.txt' }, { name: '학교', kind: 'folder' }, { name: '그림.png' }], iconSize: 40 })
  // Dock
  const dm = dock.measure({ size: 32 })
  const dockY = sy + sh - dm.h - 6
  s += dock({ cx: sx + sw / 2, y: dockY, size: 32, highlight: highlight === 'dock' })
  // 강조
  if (highlight === 'menubar') s += `<rect x="${sx + 1}" y="${sy + 1}" width="${sw - 2}" height="${mbH}" rx="6" fill="none" stroke="${hc}" stroke-width="4"/>`
  if (highlight === 'apple-menu') s += `<circle cx="${R(mpos.apple)}" cy="${sy + mbH / 2}" r="13" fill="none" stroke="${hc}" stroke-width="3.5"/>`
  if (highlight === 'control-center') s += `<circle cx="${R(mpos.controlCenter)}" cy="${sy + mbH / 2}" r="13" fill="none" stroke="${hc}" stroke-width="3.5"/>`
  if (highlight === 'window') s += `<rect x="${wx - 5}" y="${wy - 5}" width="${ww + 10}" height="${wh + 10}" rx="15" fill="none" stroke="${hc}" stroke-width="4"/>`
  if (highlight === 'desktop') s += `<rect x="${sx + 10}" y="${sy + mbH + 8}" width="${sw - 20}" height="${sh - mbH - 70}" rx="12" fill="${alpha('#fff', 0.12)}" stroke="#fff" stroke-width="4" stroke-dasharray="10 8"/>`
  const dockLeft = sx + sw / 2 - dm.w / 2
  const parts = {
    // 점이 글자·아이콘을 가리지 않게 메뉴 막대 아래 가장자리를 가리켜요
    'apple-menu': { text: 'Apple 메뉴', at: [mpos.apple, sy + mbH], pos: [86, 80] },
    menubar: { text: '메뉴 막대', at: [mpos.menuGap, sy + mbH], pos: [mpos.menuGap + 10, 74] },
    'control-center': { text: '제어 센터', at: [mpos.controlCenter, sy + mbH], pos: [470, 74] },
    window: { text: '창', at: [wx + ww - 30, wy + 110], pos: [482, 166] },
    desktop: { text: '데스크탑', at: [sx + 50, sy + 230], pos: [86, 196] },
    dock: { text: 'Dock', at: [sx + sw / 2 + 60, dockY + 2], pos: [430, 296] },
    running: { text: '실행 중 표시', at: [dockLeft + 6.4 + 16, dockY + dm.h - 4], pos: [116, 300] },
  }
  // labels:false를 직접 주면 강조한 곳의 이름표도 숨겨요('여기는 어디?' 퀴즈용)
  const show = labels ? Object.keys(parts) : o.labels !== false && highlight && parts[highlight] ? [highlight] : []
  s += show.map((k) => callout({ x: parts[k].pos[0], y: parts[k].pos[1], text: parts[k].text, to: parts[k].at, active: k === highlight, size: 15 })).join('')
  const names = { menubar: '메뉴 막대', dock: 'Dock', desktop: '데스크탑', window: '창', 'apple-menu': 'Apple 메뉴', 'control-center': '제어 센터' }
  const title = highlight && names[highlight] ? (o.labels === false ? '맥 화면 — 한 곳을 강조했어요' : `맥 화면 — ${names[highlight]} 강조`) : '맥 화면 구성: 메뉴 막대, 데스크탑, 창, Dock'
  return svg({ w: 640, h: 410, title, body: s })
}

// ───────────────────────────── window-buttons ─────────────────────────────

ART['window-buttons'] = (o = {}) => {
  const focus = o.highlight ?? null // 'close'|'minimize'|'zoom'
  let s = ''
  // 확대한 창 모서리
  const sh = softShadow({ dy: 10, blur: 12, opacity: 0.14 })
  s += `<defs>${sh.def}</defs><g filter="url(#${sh.id})"><rect x="40" y="26" width="560" height="148" rx="26" fill="#fff"/></g>`
  s += `<path d="M40 104V52Q40 26 66 26H574Q600 26 600 52V104Z" fill="${P.windowBar}"/><path d="M40 104H600" stroke="${P.windowEdge}" stroke-width="1.5"/>`
  s += `<rect x="40" y="26" width="560" height="148" rx="26" fill="none" stroke="${P.windowEdge}" stroke-width="2"/>`
  s += text('문서', { x: 420, y: 66, size: 22, weight: 700, fill: P.inkSoft, valign: 'middle' })
  s += [0, 1, 2].map((i) => folderIcon({ x: 380 + i * 74, y: 140, size: 46 })).join('')
  s += trafficLights({ x: 100, y: 66, r: 22, gap: 70, glyphs: true })
  if (focus) {
    const i = { close: 0, minimize: 1, zoom: 2 }[focus]
    if (i !== undefined) s += `<circle cx="${100 + i * 70}" cy="66" r="31" fill="none" stroke="${P.brand}" stroke-width="4"/>`
  }
  const cards = [
    { key: 'close', col: P.lightRed, name: '닫기', desc: '창을 닫아요. 앱은 계속 켜져 있을 수 있어요' },
    { key: 'minimize', col: P.lightYellow, name: '최소화', desc: '창을 Dock으로 쏙 내려 보내요' },
    { key: 'zoom', col: P.lightGreen, name: '전체 화면·타일', desc: '크게 보거나, 올려 두면 나란히 놓기' },
  ]
  const cw = 184
  cards.forEach((c, i) => {
    const cx = 34 + i * (cw + 12)
    const cy = 200
    const on = focus === c.key
    s += card({ x: cx, y: cy, w: cw, h: 128, r: 18, fill: '#fff', stroke: on ? P.brand : P.line, sw: on ? 3 : 2 })
    s += `<path d="M${100 + i * 70} 92Q${100 + i * 70} ${150} ${cx + cw / 2} ${cy - 4}" fill="none" stroke="${shade(c.col, -0.2)}" stroke-width="3" stroke-dasharray="5 6" stroke-linecap="round"/>`
    s += `<circle cx="${cx + 26}" cy="${cy + 30}" r="11" fill="${c.col}" stroke="${shade(c.col, -0.2)}" stroke-width="1.5"/>`
    s += text(c.name, { x: cx + 44, y: cy + 30, size: 20, weight: 800, anchor: 'start', valign: 'middle', maxWidth: cw - 52 })
    s += textLines(wrapText(c.desc, cw - 28, 15.5), { x: cx + 16, y: cy + 68, size: 15.5, weight: 600, fill: P.inkSoft, anchor: 'start', lineHeight: 1.38 })
  })
  return svg({ w: 640, h: 344, title: '창 버튼: 빨강 닫기, 노랑 최소화, 초록 전체 화면·타일', body: s })
}

// ───────────────────────────── finder ─────────────────────────────

ART.finder = (o = {}) => {
  const path = o.path ?? ['Macintosh HD', '사용자', 'me', '문서']
  const items = (o.items ?? [{ name: '숙제.txt' }, { name: '발표.pdf' }, { name: '학교', kind: 'folder' }, { name: '여행.jpg' }, { name: '노래.mp3' }, { name: '게임', kind: 'folder' }, { name: '일기.txt' }, { name: '그림.png' }])
    .map((it) => (typeof it === 'string' ? { name: it } : it))
    .map((it) => ({ ...it, highlight: it.highlight ?? (o.highlight && it.name === o.highlight), selected: it.selected ?? (o.selected && it.name === o.selected) }))
  const title = o.title ?? path[path.length - 1] ?? 'Finder'
  const pathbar = o.pathbar === false ? false : path
  const h = o.h ?? Math.max(300, finderWindow.measure({ w: 612, items, sidebar: o.sidebar, pathbar, iconSize: o.iconSize }).h + 28)
  const body = finderWindow({ x: 14, y: 12, w: 612, h: h - 28, title, items, pathbar, sidebar: o.sidebar, current: o.current, iconSize: o.iconSize })
  return svg({ w: 640, h, title: `Finder 창 — ${title} 폴더 (${items.length}개 항목)${o.pathbar === false ? '' : ', 경로: ' + path.join(' › ')}`, body })
}

// ───────────────────────────── terminal ─────────────────────────────

ART.terminal = (o = {}) => {
  const lines = o.lines ?? [
    { prompt: true, text: 'whoami' }, 'me',
    { prompt: true, text: 'pwd' }, '/Users/me',
    // 진짜 ls처럼 위→아래로 먼저 채워요 (Desktop 아래에 Documents)
    { prompt: true, text: 'ls' }, 'Desktop    Downloads  Movies     Pictures', 'Documents  Library    Music      Public',
    { prompt: true, text: '' },
  ]
  const fontSize = o.fontSize ?? 17
  const w = 612
  const m = terminalWindow.measure({ w, lines, fontSize, user: o.user, host: o.host })
  const h = o.h ?? Math.max(180, m.h)
  const body = terminalWindow({ x: 14, y: 10, w, h, lines, fontSize, title: o.title, user: o.user, host: o.host, cursor: o.cursor })
  const plain = lines.map((l) => (typeof l === 'string' ? l : `${l.prompt ? '% ' : ''}${l.text ?? ''}`)).filter(Boolean).slice(0, 6).join(' / ')
  return svg({ w: 640, h: h + 34, title: `터미널 창: ${plain}`, body })
}

// ───────────────────────────── file-types ─────────────────────────────

ART['file-types'] = (o = {}) => {
  const list = o.files ?? [
    { name: '숙제.txt' }, { name: '안내문.pdf' }, { name: '그림.png' }, { name: '여행.jpg' },
    { name: '노래.mp3' }, { name: '영상.mp4' }, { name: '움짤.gif' }, { name: '홈페이지.html' },
    { name: '묶음.zip' }, { name: 'Safari.app', app: 'safari' }, { name: '게임.py' }, { name: '이상한.xyz' },
  ]
  const cols = o.cols ?? 4
  const rows = Math.ceil(list.length / cols)
  const cw = 620 / cols
  const ch = 150
  let s = ''
  list.forEach((f0, i) => {
    const f = typeof f0 === 'string' ? { name: f0 } : f0
    const c = i % cols
    const r = Math.floor(i / cols)
    const x = 10 + cw * (c + 0.5)
    const y = 16 + ch * r
    const ft = fileType(f.ext ?? f.name)
    s += `<rect x="${R(x - cw / 2 + 6)}" y="${y}" width="${R(cw - 12)}" height="${ch - 12}" rx="18" fill="${mix(ft.color, '#FFFFFF', 0.9)}"/>`
    s += fileIcon({ x, y: y + 44, size: 62, ext: f.ext ?? f.name, app: f.app, label: f.name, labelSize: 15.5, labelMax: cw - 18 })
    const ko = f.ko ?? ft.ko
    let ps = 14
    while (ps > 10.5 && pill.measure({ text: ko, size: ps }).w > cw - 8) ps -= 0.5
    s += pill({ x, y: y + 118, text: fitText(ko, cw - 8 - ps * 1.5, ps, { minSize: ps }).text, size: ps, fill: ft.color, color: '#fff' })
  })
  return svg({ w: 640, h: 16 + ch * rows + 2, title: `파일 종류(확장자) 모음: ${list.map((f) => (typeof f === 'string' ? f : f.name)).join(', ')}`, body: s })
}

// ───────────────────────────── folder-rooms ─────────────────────────────

ART['folder-rooms'] = (o = {}) => {
  const rooms = o.rooms ?? [
    { label: '데스크탑', color: '#5B8DEF', items: ['스크린샷.png', '메모.txt'] },
    { label: '문서', color: '#1FB57A', items: ['숙제.txt', { name: '학교', kind: 'folder' }] },
    { label: '사진', color: '#FF7A45', items: ['고양이.jpg', '바다.png'] },
    { label: '음악', color: '#B06BEA', items: ['노래.mp3'] },
  ]
  const HX = 16
  const HY = 8
  const HW = 608
  const HH = 336
  let s = house({ x: HX, y: HY, w: HW, h: HH, label: o.label ?? 'me (홈 폴더)', rooms, highlight: o.highlight })
  // 깜빡이 (지금 있는 방의 문 앞)
  const here = o.here === undefined ? '문서' : o.here
  const idx = rooms.findIndex((r) => r.label === here)
  if (idx >= 0) {
    const cols = 2
    const wall = 10
    const bw = HW - 28
    const rw = (bw - wall * (cols + 1)) / cols
    const rows = Math.ceil(rooms.length / cols)
    const roofH = HH * 0.24
    const rh = (HH - roofH - wall * (rows + 1)) / rows
    const c = idx % cols
    const r = Math.floor(idx / cols)
    const rx = HX + 14 + wall + c * (rw + wall)
    const doorW = Math.min(42, rw * 0.16)
    const mx = c === 0 ? rx + 12 + doorW / 2 : rx + rw - 12 - doorW / 2 // 문 앞에 서 있어요
    const my = HY + roofH + wall + r * (rh + wall) + rh - Math.max(12, rh * 0.12) + 3
    s += kitMascot({ x: mx, y: my, size: 42, mood: 'happy' })
  }
  // 범례 (아래 한 줄)
  const legend = [
    { draw: (x, y) => icon('house', { x, y, size: 34, color: P.roof, sw: 2.5 }), a: '집', b: '홈 폴더' },
    { draw: (x, y) => folderIcon({ x, y, size: 38 }), a: '방', b: '폴더' },
    { draw: (x, y) => fileIcon({ x, y, size: 38, ext: 'txt' }), a: '물건', b: '파일' },
    { draw: (x, y) => kitMascot({ x, y: y + 19, size: 30 }), a: '깜빡이', b: '지금 위치' },
  ]
  const lw = 146
  legend.forEach((L, i) => {
    const x = 16 + i * (lw + 8.7)
    const y = 384
    s += card({ x, y: y - 26, w: lw, h: 52, r: 14, fill: '#fff', stroke: P.line, lip: 4 })
    s += L.draw(x + 26, y)
    s += text(L.a, { x: x + 50, y: y - 4, size: 16, weight: 800, anchor: 'start' })
    s += text(`= ${L.b}`, { x: x + 50, y: y + 15, size: 14, weight: 700, fill: P.inkSoft, anchor: 'start' })
  })
  return svg({ w: 640, h: 420, title: '폴더는 방, 파일은 물건: 홈 폴더(집) 안에 데스크탑·문서·사진·음악 방이 있고, 방 안에 파일이 있어요', body: s })
}

// ───────────────────────────── tree ─────────────────────────────

const DEFAULT_TREE = {
  name: '/', label: 'Macintosh HD', sublabel: '/ (뿌리)',
  children: [
    { name: 'Applications/' },
    { name: 'Users', children: [{ name: 'me', kind: 'home', children: [{ name: 'Desktop', children: [{ name: '숙제.txt' }] }, { name: 'Documents/' }, { name: 'Pictures/' }] }] },
  ],
}

ART.tree = (o = {}) => {
  const spec = o.spec ?? o.nodes ?? DEFAULT_TREE
  // 깊이에 맞춰 높이
  const depth = (n) => 1 + Math.max(0, ...(Array.isArray(n.children) ? n.children.map(depth) : [0]))
  const d = depth(spec)
  const h = o.h ?? Math.max(220, Math.min(480, d * (o.localize ? 106 : 96)))
  const body = kitTree({ x: 10, y: 14, w: 620, h: h - 24, nodes: spec, here: o.here, highlight: o.highlight, localize: o.localize, hereLabel: o.hereLabel, maxIcon: o.maxIcon ?? 60, hereMood: o.hereMood })
  const names = []
  const walk = (n) => { names.push(String(n.name)); (n.children ?? []).forEach(walk) }
  walk(spec)
  return svg({ w: 640, h, title: `거꾸로 선 나무 그림(폴더 구조): ${names.slice(0, 12).join(', ')}${o.here ? ` — 깜빡이는 ${o.here}에 있어요` : ''}`, body })
}

// ───────────────────────────── address ─────────────────────────────

ART.address = (o = {}) => {
  const parts = o.parts ?? ['서울시', '강남구', '역삼동', '123번지']
  const path = o.path ?? ['/', 'Users', 'me', 'Documents', '숙제.txt']
  let s = ''
  // 1) 주소 줄
  s += card({ x: 16, y: 16, w: 608, h: 118, r: 22, fill: '#fff', stroke: P.line, lip: 5 })
  s += envelope({ x: 66, y: 60, size: 62 })
  s += text('집 주소', { x: 66, y: 112, size: 15, weight: 800, fill: P.inkSoft })
  const am = chipRow.measure({ parts, size: 21, sep: '›' })
  const ax = Math.max(116, 370 - am.w / 2)
  s += chipRow({ x: ax, y: 62, parts, size: 21, sep: '›', anchor: 'start' })
  s += bigToSmall(ax, ax + am.w, 106)
  // 2) 경로 줄
  s += card({ x: 16, y: 160, w: 608, h: 128, r: 22, fill: '#fff', stroke: P.line, lip: 5 })
  s += folderIcon({ x: 66, y: 204, size: 56, glyph: 'doc' })
  s += text('경로', { x: 66, y: 258, size: 15, weight: 800, fill: P.inkSoft })
  // 경로를 색 조각 글자로
  const fs = 25
  const segs = []
  path.forEach((p, i) => {
    if (i === 0 && p === '/') segs.push({ t: '/', c: LEVEL_COLORS[0], root: true })
    else {
      if (i > 0 && !(i === 1 && path[0] === '/')) segs.push({ t: '/', c: P.inkFaint, sep: true })
      segs.push({ t: p, c: LEVEL_COLORS[i % LEVEL_COLORS.length] })
    }
  })
  const segW = segs.map((g) => textWidth(g.t, fs, { mono: true }))
  const totalW = segW.reduce((a, b) => a + b, 0)
  let px = Math.max(116, 370 - totalW / 2)
  const pStart = px
  segs.forEach((g, i) => {
    s += text(g.t, { x: px, y: 214, size: fs, weight: 800, fill: g.sep ? P.inkFaint : shade(g.c, -0.15), anchor: 'start', mono: true, fit: segW[i] })
    if (!g.sep) s += `<rect x="${R(px + 1)}" y="226" width="${R(segW[i] - 2)}" height="6" rx="3" fill="${g.c}"/>`
    if (g.root) s += text('뿌리', { x: px + segW[i] / 2, y: 182, size: 12, weight: 800, fill: shade(g.c, -0.1) })
    px += segW[i]
  })
  s += bigToSmall(pStart, px, 256)
  // 3) 깜빡이 한마디
  s += kitMascot({ x: 580, y: 398, size: 62, mood: 'cheer' })
  s += speechBubble({ x: 196, y: 314, w: 340, text: o.say ?? '둘 다 큰 곳 → 작은 곳 순서예요!', tail: 'right', tailAt: 0.6, size: 18 })
  return svg({ w: 640, h: 404, title: `주소와 경로는 같은 순서: ${parts.join(' ')} ↔ ${path.join('/').replace('//', '/')}`, body: s })
}

function bigToSmall(x0, x1, y) {
  const id = uid('bs')
  const a = textWidth('큰 곳', 13) + 10
  const b = textWidth('작은 곳', 13) + 10
  return `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="${LEVEL_COLORS[0]}"/><stop offset="1" stop-color="${LEVEL_COLORS[4]}"/></linearGradient></defs>` +
    `<path d="M${R(x0 + a)} ${R(y)}H${R(x1 - b - 12)}" stroke="url(#${id})" stroke-width="4" stroke-linecap="round"/>` +
    `<path d="M${R(x1 - b - 14)} ${R(y - 7)}L${R(x1 - b - 2)} ${R(y)}L${R(x1 - b - 14)} ${R(y + 7)}Z" fill="${LEVEL_COLORS[4]}"/>` +
    text('큰 곳', { x: x0, y, size: 13, weight: 800, fill: LEVEL_COLORS[0], anchor: 'start', valign: 'middle' }) +
    text('작은 곳', { x: x1, y, size: 13, weight: 800, fill: shade(LEVEL_COLORS[4], -0.2), anchor: 'end', valign: 'middle' })
}

// ───────────────────────────── mascot ─────────────────────────────

ART.mascot = (o = {}) => {
  const mood = o.mood ?? 'happy'
  const size = o.size ?? 150
  const H = Math.round(size * 1.22) + 16
  const W = Math.max(size + 60, 200)
  const body = kitMascot({ x: W / 2, y: H - 10, size, mood })
  const moodKo = { happy: '웃는', think: '생각하는', wow: '놀란', oops: '앗! 하는', cheer: '신난', sleep: '자는' }[mood] ?? '웃는'
  return svg({ w: W, h: H, title: `${moodKo} 깜빡이`, body })
}

// ───────────────────────────── spotlight ─────────────────────────────

ART.spotlight = (o = {}) => {
  const query = o.query ?? '터미널'
  const app = o.app ?? 'terminal'
  const result = o.result ?? query
  let s = wallpaper({ x: 0, y: 0, w: 640, h: 300, r: 24, tone: 'violet' })
  const sh = softShadow({ dy: 12, blur: 16, opacity: 0.22 })
  s += `<defs>${sh.def}</defs>`
  s += `<g filter="url(#${sh.id})"><rect x="80" y="60" width="480" height="150" rx="22" fill="rgba(255,255,255,.94)"/></g>`
  s += icon('search', { x: 116, y: 96, size: 30, color: P.inkSoft, sw: 2.6 })
  // 커서(|)는 같은 <text> 안 조각이라 어떤 글꼴에서도 글자 바로 뒤에 붙어요
  s += `<text x="142" y="${R(96 + 26 * 0.35)}" font-size="26" font-weight="600" fill="${P.ink}">${esc(query)}<tspan dx="3" font-size="32" font-weight="300" fill="${P.brand}">|</tspan></text>`
  s += `<path d="M96 128H544" stroke="${P.windowEdge}" stroke-width="1.5"/>`
  s += `<rect x="94" y="140" width="452" height="58" rx="12" fill="${P.selectBlue}"/>`
  s += appIcon({ x: 126, y: 169, size: 38, kind: app })
  s += text(result, { x: 156, y: 169, size: 20, weight: 700, fill: '#fff', anchor: 'start', valign: 'middle' })
  s += text('응용 프로그램', { x: 530, y: 169, size: 14, weight: 600, fill: 'rgba(255,255,255,.85)', anchor: 'end', valign: 'middle' })
  const cm = comboKeys.measure(['⌘', 'space'], { h: 50 })
  s += `<rect x="${R(320 - cm.w / 2 - 16)}" y="222" width="${R(cm.w + 32)}" height="68" rx="20" fill="rgba(255,255,255,.72)"/>`
  s += comboKeys(['⌘', 'space'], { x: 320, y: 230, h: 50 })
  return svg({ w: 640, h: 300, title: `Spotlight(⌘ 스페이스 바)로 '${query}' 찾기`, body: s })
}

// ───────────────────────────── placeholder-photo ─────────────────────────────
// 터미널·Finder 속 '그림 파일' 내용으로 쓰는 귀여운 사진들 (400×300).

const PHOTO = {
  cat: () => {
    let s = `<rect width="400" height="300" fill="#FFE6D5"/><circle cx="330" cy="60" r="70" fill="#FFF2E8"/><circle cx="60" cy="250" r="90" fill="#FFD9C2"/>`
    s += `<ellipse cx="200" cy="262" rx="140" ry="26" fill="#F7A8B8"/><ellipse cx="200" cy="254" rx="130" ry="20" fill="#FFC4D0"/>`
    s += `<path d="M262 236Q330 230 320 180Q314 150 290 160" fill="none" stroke="#E98A3A" stroke-width="18" stroke-linecap="round"/>`
    s += `<ellipse cx="200" cy="212" rx="78" ry="52" fill="#F5A04A"/><ellipse cx="200" cy="226" rx="44" ry="30" fill="#FFE3C4"/>`
    s += `<path d="M138 112L128 52L178 86Z M262 112L272 52L222 86Z" fill="#F5A04A" stroke="#E98A3A" stroke-width="4" stroke-linejoin="round"/><path d="M142 98L138 68L162 86Z M258 98L262 68L238 86Z" fill="#FFB3C1"/>`
    s += `<ellipse cx="200" cy="140" rx="76" ry="64" fill="#F5A04A"/>`
    s += `<path d="M184 84Q200 92 216 84 M178 98Q200 108 222 98" fill="none" stroke="#E07F2C" stroke-width="5" stroke-linecap="round"/>`
    s += `<ellipse cx="170" cy="140" rx="11" ry="14" fill="#2B2B36"/><ellipse cx="230" cy="140" rx="11" ry="14" fill="#2B2B36"/><circle cx="174" cy="134" r="4" fill="#fff"/><circle cx="234" cy="134" r="4" fill="#fff"/>`
    s += `<path d="M193 160H207L200 168Z" fill="#FF7A95"/><path d="M200 168Q194 178 186 174 M200 168Q206 178 214 174" fill="none" stroke="#2B2B36" stroke-width="3" stroke-linecap="round"/>`
    s += `<path d="M140 160H106 M142 170L110 178 M260 160H294 M258 170L290 178" stroke="#fff" stroke-width="3" stroke-linecap="round"/>`
    s += `<ellipse cx="150" cy="168" rx="12" ry="7" fill="#FF9AAE" opacity=".6"/><ellipse cx="250" cy="168" rx="12" ry="7" fill="#FF9AAE" opacity=".6"/>`
    s += `<ellipse cx="170" cy="258" rx="20" ry="12" fill="#FFE3C4"/><ellipse cx="230" cy="258" rx="20" ry="12" fill="#FFE3C4"/>`
    return s
  },
  dog: () => {
    let s = `<rect width="400" height="300" fill="#D8F5EA"/><circle cx="70" cy="60" r="60" fill="#E9FBF4"/><circle cx="350" cy="250" r="80" fill="#C2EEDD"/>`
    s += `<ellipse cx="200" cy="270" rx="120" ry="40" fill="#E9A25F"/>`
    s += `<path d="M118 110L112 40Q150 52 168 80Z M282 110L288 40Q250 52 232 80Z" fill="#E9A25F" stroke="#C98142" stroke-width="4" stroke-linejoin="round"/><path d="M126 96L124 58Q146 66 156 82Z M274 96L276 58Q254 66 244 82Z" fill="#FFD0B0"/>`
    s += `<ellipse cx="200" cy="150" rx="92" ry="80" fill="#E9A25F"/>`
    s += `<path d="M200 120Q150 140 140 186Q150 226 200 228Q250 226 260 186Q250 140 200 120Z" fill="#FFF4E8"/>`
    s += `<ellipse cx="158" cy="132" rx="10" ry="12" fill="#2B2B36"/><ellipse cx="242" cy="132" rx="10" ry="12" fill="#2B2B36"/><circle cx="161" cy="127" r="3.5" fill="#fff"/><circle cx="245" cy="127" r="3.5" fill="#fff"/>`
    s += `<path d="M140 112Q156 104 170 112 M230 112Q244 104 260 112" fill="none" stroke="#C98142" stroke-width="5" stroke-linecap="round"/>`
    s += `<ellipse cx="200" cy="168" rx="16" ry="11" fill="#2B2B36"/><path d="M200 179V190 M200 190Q190 200 180 194 M200 190Q210 200 220 194" fill="none" stroke="#2B2B36" stroke-width="3.5" stroke-linecap="round"/>`
    s += `<path d="M192 196Q200 222 208 196Z" fill="#FF7A95"/>`
    s += `<ellipse cx="146" cy="174" rx="13" ry="8" fill="#FF9AAE" opacity=".55"/><ellipse cx="254" cy="174" rx="13" ry="8" fill="#FF9AAE" opacity=".55"/>`
    s += `<path d="M130 232Q200 254 270 232" fill="none" stroke="#F0506E" stroke-width="14" stroke-linecap="round"/><circle cx="200" cy="254" r="12" fill="${P.sun}" stroke="#E0A800" stroke-width="3"/>`
    return s
  },
  beach: () => {
    const id = uid('sky')
    let s = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#7FCBFF"/><stop offset="1" stop-color="#D4F0FF"/></linearGradient></defs><rect width="400" height="300" fill="url(#${id})"/>`
    s += `<circle cx="318" cy="66" r="34" fill="${P.sun}"/>` + Array.from({ length: 8 }, (_, i) => { const a = (i * Math.PI) / 4; return `<path d="M${R(318 + Math.cos(a) * 44)} ${R(66 + Math.sin(a) * 44)}L${R(318 + Math.cos(a) * 56)} ${R(66 + Math.sin(a) * 56)}" stroke="${P.sun}" stroke-width="5" stroke-linecap="round"/>` }).join('')
    s += `<path d="M60 70q10 -12 20 0q10 -12 20 0" fill="none" stroke="#fff" stroke-width="8" stroke-linecap="round"/><path d="M120 46q6 -6 12 0q6 -6 12 0" fill="none" stroke="#4A5470" stroke-width="3" stroke-linecap="round"/>`
    s += `<path d="M0 150H400V210H0Z" fill="#2FA8E0"/><path d="M0 170Q50 160 100 170T200 170T300 170T400 170V215H0Z" fill="#55C3EE"/>`
    s += `<path d="M20 186q15 -8 30 0M140 182q15 -8 30 0M270 190q15 -8 30 0" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>`
    s += `<path d="M0 206Q100 190 200 204T400 200V300H0Z" fill="${P.sand}"/><path d="M0 214Q100 200 200 212T400 208" fill="none" stroke="#fff" stroke-width="5" opacity=".7"/>`
    s += `<path d="M120 258L150 138" stroke="#8A6A4A" stroke-width="6" stroke-linecap="round"/>`
    s += `<path d="M92 150Q150 90 210 128Z" fill="#F0506E"/><path d="M130 124Q150 104 170 112L162 138Z" fill="#fff"/><path d="M92 150Q118 136 130 140Q150 130 168 136Q190 128 210 128" fill="none" stroke="#C7304F" stroke-width="3"/>`
    s += `<circle cx="290" cy="246" r="24" fill="#fff"/><path d="M266 246A24 24 0 0 1 314 246Z" fill="#FFB020"/><path d="M290 222A24 24 0 0 1 290 270" fill="none" stroke="#2D9CDB" stroke-width="7"/>`
    s += `<path d="M330 276l12 -10l12 10z" fill="#FF8A65"/><circle cx="60" cy="262" r="6" fill="#FFD0B0"/><circle cx="74" cy="270" r="4" fill="#fff"/>`
    return s
  },
  cake: () => {
    let s = `<rect width="400" height="300" fill="#FFE8F1"/>` + Array.from({ length: 22 }, (_, i) => `<circle cx="${(i * 67) % 400}" cy="${(i * 41) % 170 + 10}" r="${3 + (i % 3)}" fill="${['#FF6FA8', P.sun, '#3DD9B3', P.brand][i % 4]}" opacity=".55"/>`).join('')
    s += `<ellipse cx="200" cy="268" rx="150" ry="20" fill="#F3C1D3"/><ellipse cx="200" cy="262" rx="132" ry="14" fill="#fff"/>`
    s += `<rect x="96" y="186" width="208" height="76" rx="14" fill="#F7D9A8"/><path d="M96 200Q120 220 140 200T184 202T228 200T272 202T304 200V190Q304 186 300 186H100Q96 186 96 190Z" fill="#fff"/>`
    s += `<rect x="96" y="228" width="208" height="10" fill="#FF8FB1"/>`
    s += `<rect x="126" y="128" width="148" height="62" rx="12" fill="#F7D9A8"/><path d="M126 140Q146 160 166 140T206 142T246 140T274 142V132Q274 128 270 128H130Q126 128 126 132Z" fill="#FF8FB1"/>`
    s += [150, 200, 250].map((x) => `<circle cx="${x}" cy="124" r="11" fill="#F0506E"/><path d="M${x - 4} 113q4 -6 8 0" fill="#1FB57A"/>`).join('')
    s += [170, 230].map((x, i) => `<rect x="${x - 5}" y="70" width="10" height="46" rx="3" fill="${i ? '#7C7CFF' : '#3DD9B3'}"/><path d="M${x} 50Q${x + 10} 62 ${x} 68Q${x - 10} 62 ${x} 50Z" fill="${P.sun}"/><path d="M${x} 58Q${x + 4} 63 ${x} 66Q${x - 4} 63 ${x} 58Z" fill="#FF7A45"/>`).join('')
    return s
  },
  space: () => {
    const id = uid('sp')
    let s = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#1B1F4B"/><stop offset="1" stop-color="#3A1F66"/></linearGradient></defs><rect width="400" height="300" fill="url(#${id})"/>`
    s += Array.from({ length: 40 }, (_, i) => `<circle cx="${(i * 97) % 400}" cy="${(i * 53) % 300}" r="${(i % 3) * 0.6 + 0.8}" fill="#fff" opacity="${0.4 + (i % 4) * 0.15}"/>`).join('')
    s += sparkle({ x: 70, y: 60, size: 16, color: '#fff' }) + sparkle({ x: 340, y: 230, size: 12, color: P.sun })
    s += `<circle cx="290" cy="96" r="46" fill="#FF9F5A"/><path d="M254 82Q290 70 326 86" fill="none" stroke="#FFC08A" stroke-width="8" stroke-linecap="round"/><ellipse cx="290" cy="100" rx="78" ry="16" fill="none" stroke="#FFD58A" stroke-width="7" transform="rotate(-14 290 100)"/>`
    s += `<circle cx="80" cy="230" r="34" fill="#C9CCDA"/><circle cx="70" cy="222" r="7" fill="#A9ADBF"/><circle cx="92" cy="244" r="5" fill="#A9ADBF"/>`
    s += `<g transform="translate(180 190) rotate(35)"><path d="M0 -60Q22 -36 22 10H-22Q-22 -36 0 -60Z" fill="#fff"/><circle cy="-18" r="10" fill="#5BC0F8" stroke="#9AA0AE" stroke-width="3"/><path d="M-22 -4L-36 22H-22Z M22 -4L36 22H22Z" fill="#F0506E"/><path d="M-14 10Q0 54 14 10Z" fill="${P.sun}"/><path d="M-7 10Q0 36 7 10Z" fill="#FF7A45"/></g>`
    return s
  },
  mountain: () => {
    let s = `<rect width="400" height="300" fill="#CDEBFF"/><circle cx="300" cy="74" r="30" fill="${P.sun}"/>`
    s += `<path d="M40 60q12 -12 24 0q12 -12 24 0" fill="none" stroke="#fff" stroke-width="10" stroke-linecap="round"/>`
    s += `<path d="M-10 220L110 70L230 220Z" fill="#7F8FB8"/><path d="M110 70L84 102L100 98L112 110L124 96L136 102Z" fill="#fff"/>`
    s += `<path d="M140 220L270 50L410 220Z" fill="#5F72A8"/><path d="M270 50L240 90L258 84L272 98L286 82L302 92Z" fill="#fff"/>`
    s += `<path d="M0 210Q100 170 200 200T400 190V300H0Z" fill="${P.grass}"/>`
    s += `<path d="M0 250Q120 236 220 250T400 246V300H0Z" fill="#6CC6F0"/><path d="M40 266h60M180 274h80M300 262h50" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".7"/>`
    s += [[60, 214], [90, 206], [330, 206], [356, 214]].map(([x, y]) => `<path d="M${x} ${y - 40}L${x + 16} ${y}H${x - 16}Z" fill="#2E8B57"/><rect x="${x - 3}" y="${y}" width="6" height="8" fill="#8A6A4A"/>`).join('')
    return s
  },
  robot: () => {
    let s = `<rect width="400" height="300" fill="#ECEBFF"/><circle cx="60" cy="70" r="50" fill="#F6F5FF"/><circle cx="350" cy="240" r="70" fill="#DEDCFF"/>`
    s += `<ellipse cx="200" cy="276" rx="90" ry="12" fill="rgba(31,35,48,.12)"/>`
    s += `<path d="M200 62V40" stroke="#8C90A0" stroke-width="5"/><circle cx="200" cy="34" r="9" fill="#F0506E"/>`
    s += `<rect x="130" y="62" width="140" height="96" rx="28" fill="#B9C3D9"/><rect x="146" y="78" width="108" height="64" rx="18" fill="#2B2F45"/>`
    s += `<circle cx="178" cy="106" r="12" fill="#5BE3FF"/><circle cx="222" cy="106" r="12" fill="#5BE3FF"/><circle cx="182" cy="102" r="4" fill="#fff"/><circle cx="226" cy="102" r="4" fill="#fff"/>`
    s += `<path d="M186 126Q200 136 214 126" fill="none" stroke="#5BE3FF" stroke-width="4" stroke-linecap="round"/>`
    s += `<rect x="118" y="96" width="14" height="30" rx="6" fill="#8C96AE"/><rect x="268" y="96" width="14" height="30" rx="6" fill="#8C96AE"/>`
    s += `<rect x="146" y="164" width="108" height="86" rx="22" fill="#CBD3E6"/><rect x="176" y="182" width="48" height="36" rx="10" fill="#fff"/><path d="M200 210C188 202 186 194 192 190C196 188 200 192 200 194C200 192 204 188 208 190C214 194 212 202 200 210Z" fill="#F0506E"/>`
    s += `<path d="M146 188Q110 192 106 160" fill="none" stroke="#9AA3BB" stroke-width="12" stroke-linecap="round"/><circle cx="106" cy="154" r="10" fill="#B9C3D9"/>`
    s += `<path d="M254 188Q290 200 296 226" fill="none" stroke="#9AA3BB" stroke-width="12" stroke-linecap="round"/><circle cx="298" cy="232" r="10" fill="#B9C3D9"/>`
    s += `<circle cx="172" cy="260" r="14" fill="#5B6170"/><circle cx="228" cy="260" r="14" fill="#5B6170"/><circle cx="172" cy="260" r="5" fill="#B9C3D9"/><circle cx="228" cy="260" r="5" fill="#B9C3D9"/>`
    s += sparkle({ x: 320, y: 70, size: 18, color: P.sun }) + sparkle({ x: 86, y: 210, size: 12, color: '#FF6FA8' })
    return s
  },
  cookie: () => {
    let s = `<rect width="400" height="300" fill="#FFF0DC"/><path d="M0 220H400V300H0Z" fill="#F3D7B4"/><path d="M0 220H400" stroke="#E6C49C" stroke-width="4"/>`
    s += `<rect x="296" y="96" width="62" height="140" rx="10" fill="rgba(255,255,255,.85)" stroke="#D8DCE6" stroke-width="3"/><rect x="300" y="128" width="54" height="104" rx="7" fill="#fff"/><path d="M300 136Q327 128 354 136" fill="none" stroke="#EEF0F4" stroke-width="4"/>`
    s += `<ellipse cx="170" cy="236" rx="140" ry="24" fill="#fff" stroke="#E2E4EA" stroke-width="3"/><ellipse cx="170" cy="232" rx="110" ry="14" fill="#F4F5F8"/>`
    const cookie = (cx, cy, r, bite = false) => {
      let c = `<circle cx="${cx}" cy="${cy}" r="${r}" fill="#D9A066"/><circle cx="${cx}" cy="${cy}" r="${r * 0.86}" fill="#E5B47A"/>`
      c += [[-0.4, -0.3], [0.3, -0.45], [0.1, 0.1], [-0.35, 0.35], [0.45, 0.25], [-0.05, -0.6]].map(([a, b]) => `<ellipse cx="${R(cx + a * r)}" cy="${R(cy + b * r)}" rx="${R(r * 0.11)}" ry="${R(r * 0.09)}" fill="#6B4226"/>`).join('')
      if (bite) c += `<circle cx="${cx + r * 0.85}" cy="${cy - r * 0.6}" r="${r * 0.32}" fill="#FFF0DC"/><circle cx="${cx + r * 0.62}" cy="${cy - r * 0.86}" r="${r * 0.22}" fill="#FFF0DC"/>`
      return c
    }
    s += `<g transform="translate(0 0)">${cookie(116, 206, 46)}${cookie(214, 206, 46)}</g>${cookie(166, 160, 52, true)}`
    s += `<circle cx="248" cy="250" r="4" fill="#D9A066"/><circle cx="262" cy="244" r="3" fill="#D9A066"/><circle cx="72" cy="248" r="3" fill="#D9A066"/>`
    s += sparkle({ x: 78, y: 92, size: 16, color: P.sun })
    return s
  },
}
Object.assign(PHOTO, {
  treasure: () => {
    let s = `<rect width="400" height="300" fill="#DDF3FF"/><path d="M0 200Q100 180 200 196T400 190V300H0Z" fill="${P.sand}"/>`
    s += `<path d="M0 214Q120 200 220 212T400 206" fill="none" stroke="#fff" stroke-width="5" opacity=".6"/>`
    s += `<ellipse cx="200" cy="262" rx="120" ry="16" fill="rgba(31,35,48,.14)"/>`
    s += `<path d="M104 150Q104 96 200 96Q296 96 296 150Z" fill="#B5652F" stroke="#7A4220" stroke-width="5" stroke-linejoin="round"/>`
    s += `<path d="M120 150Q122 112 200 112Q278 112 280 150" fill="none" stroke="#7A4220" stroke-width="4" opacity=".5"/>`
    s += `<path d="M150 150Q160 70 200 60Q240 70 250 150" fill="none" stroke="#FFD34D" stroke-width="10" opacity=".55"/>`
    s += sparkle({ x: 200, y: 70, size: 22, color: P.sun }) + sparkle({ x: 140, y: 92, size: 12, color: '#fff' }) + sparkle({ x: 262, y: 86, size: 14, color: '#fff' })
    s += `<rect x="104" y="146" width="192" height="108" rx="10" fill="#C8763A" stroke="#7A4220" stroke-width="5"/>`
    s += `<path d="M104 176H296 M104 226H296" stroke="#7A4220" stroke-width="4" opacity=".45"/>`
    s += `<rect x="136" y="146" width="18" height="108" fill="#F2C14E" stroke="#B8862A" stroke-width="3"/><rect x="246" y="146" width="18" height="108" fill="#F2C14E" stroke="#B8862A" stroke-width="3"/>`
    s += `<rect x="182" y="160" width="36" height="42" rx="8" fill="#F2C14E" stroke="#B8862A" stroke-width="4"/><circle cx="200" cy="176" r="6" fill="#7A4220"/><path d="M200 180V192" stroke="#7A4220" stroke-width="4" stroke-linecap="round"/>`
    s += `<circle cx="70" cy="240" r="10" fill="#FFD34D" stroke="#E0A800" stroke-width="3"/><circle cx="330" cy="246" r="9" fill="#FFD34D" stroke="#E0A800" stroke-width="3"/><circle cx="348" cy="234" r="7" fill="#7FE0F0" stroke="#3BB0C8" stroke-width="3"/>`
    return s
  },
  kitchen: () => {
    let s = `<rect width="400" height="300" fill="#FFF4E0"/><rect x="0" y="0" width="400" height="120" fill="#FFE7C2"/>`
    s += Array.from({ length: 10 }, (_, i) => `<rect x="${i * 40}" y="120" width="40" height="40" fill="${i % 2 ? '#fff' : '#E8F4FF'}"/>`).join('')
    s += `<rect x="0" y="160" width="400" height="22" fill="#C98B5A"/><rect x="0" y="182" width="400" height="118" fill="#E8A86E"/>`
    s += `<rect x="30" y="196" width="160" height="90" rx="8" fill="#F2BC86" stroke="#C98B5A" stroke-width="3"/><rect x="210" y="196" width="160" height="90" rx="8" fill="#F2BC86" stroke="#C98B5A" stroke-width="3"/>`
    s += `<circle cx="172" cy="240" r="5" fill="#8A5A3A"/><circle cx="228" cy="240" r="5" fill="#8A5A3A"/>`
    s += `<rect x="40" y="30" width="110" height="70" rx="10" fill="#BDE5FF" stroke="#fff" stroke-width="6"/><path d="M95 30V100M40 65H150" stroke="#fff" stroke-width="5"/>`
    s += `<path d="M250 158V120Q250 100 270 100H320Q340 100 340 120V158Z" fill="#9AA3BB"/><rect x="262" y="88" width="66" height="14" rx="7" fill="#5B6170"/>`
    s += `<path d="M280 84Q286 70 280 58M300 84Q306 70 300 58M320 84Q326 70 320 58" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".9"/>`
    s += `<ellipse cx="140" cy="156" rx="40" ry="8" fill="#fff" stroke="#E2E4EA" stroke-width="3"/><circle cx="124" cy="146" r="13" fill="#D9A066"/><circle cx="150" cy="146" r="13" fill="#D9A066"/><circle cx="121" cy="143" r="2.5" fill="#6B4226"/><circle cx="153" cy="142" r="2.5" fill="#6B4226"/><circle cx="147" cy="150" r="2.5" fill="#6B4226"/>`
    return s
  },
  screenshot: () => {
    const id = uid('wp')
    let s = `<defs><linearGradient id="${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8E7CFF"/><stop offset="1" stop-color="#5BC0F8"/></linearGradient></defs><rect width="400" height="300" fill="url(#${id})"/>`
    s += `<rect width="400" height="18" fill="rgba(255,255,255,.55)"/><circle cx="14" cy="9" r="4" fill="#1F2330"/><rect x="28" y="6" width="34" height="6" rx="3" fill="#1F2330" opacity=".6"/><rect x="330" y="6" width="56" height="6" rx="3" fill="#1F2330" opacity=".6"/>`
    s += `<rect x="60" y="48" width="280" height="180" rx="12" fill="#fff"/><rect x="60" y="48" width="280" height="26" rx="12" fill="#F1F2F6"/><rect x="60" y="62" width="280" height="12" fill="#F1F2F6"/>`
    s += `<circle cx="78" cy="61" r="5" fill="#FF5F57"/><circle cx="94" cy="61" r="5" fill="#FEBC2E"/><circle cx="110" cy="61" r="5" fill="#28C840"/>`
    s += `<rect x="84" y="94" width="150" height="14" rx="7" fill="#5B5BF7" opacity=".85"/><rect x="84" y="120" width="230" height="9" rx="4.5" fill="#D8DBE5"/><rect x="84" y="138" width="200" height="9" rx="4.5" fill="#D8DBE5"/><rect x="84" y="156" width="214" height="9" rx="4.5" fill="#D8DBE5"/>`
    s += `<rect x="84" y="178" width="70" height="30" rx="10" fill="#1FB57A"/>`
    s += `<rect x="120" y="258" width="160" height="30" rx="10" fill="rgba(255,255,255,.5)"/>` + [0, 1, 2, 3, 4].map((i) => `<rect x="${130 + i * 30}" y="263" width="20" height="20" rx="5" fill="${['#5B8DEF', '#F5A623', '#1FB57A', '#F0506E', '#7C5CFF'][i]}"/>`).join('')
    return s
  },
})
PHOTO.sea = PHOTO.beach
const PHOTO_KO = { cat: '고양이', dog: '강아지', beach: '바닷가', sea: '바다', cake: '생일 케이크', space: '우주', mountain: '산과 호수', robot: '로봇', cookie: '쿠키', treasure: '보물상자', kitchen: '부엌', screenshot: '화면 스크린샷' }
/** 사진 이름 목록 (photo-<이름>으로도 불러요) */
export const PHOTO_SUBJECTS = Object.freeze(Object.keys(PHOTO))

ART['placeholder-photo'] = (o = {}) => {
  const subject = PHOTO[o.subject] ? o.subject : 'cat'
  const id = uid('ph')
  const body = `<defs><clipPath id="${id}"><rect width="400" height="300" rx="18"/></clipPath></defs><g clip-path="url(#${id})">${PHOTO[subject]()}</g>`
  return svg({ w: 400, h: 300, title: `${PHOTO_KO[subject]} 사진`, body })
}
for (const k of Object.keys(PHOTO)) ART[`photo-${k}`] = (o = {}) => ART['placeholder-photo']({ ...o, subject: k })

// PDF 문서 한 장 (그림 파일이 아니라 '문서' 파일의 내용 미리보기용)
ART['doc-pdf'] = (o = {}) => {
  const title = o.title ?? '게임 설명서'
  let body = `<rect width="400" height="300" rx="18" fill="#EEF0F5"/>`
  body += `<rect x="110" y="20" width="180" height="250" rx="8" fill="#fff" stroke="#D8DCE6" stroke-width="3"/>`
  body += `<rect x="110" y="20" width="180" height="40" rx="8" fill="#F0506E"/><rect x="110" y="48" width="180" height="12" fill="#F0506E"/>`
  body += `<text x="200" y="47" text-anchor="middle" font-size="18" font-weight="800" fill="#fff" font-family="${'-apple-system, BlinkMacSystemFont, Apple SD Gothic Neo, Noto Sans KR, sans-serif'}">${title.replace(/[<&>"]/g, '')}</text>`
  body += [84, 104, 124, 144].map((y, i) => `<rect x="130" y="${y}" width="${[140, 120, 136, 96][i]}" height="9" rx="4.5" fill="#D8DBE5"/>`).join('')
  body += `<rect x="130" y="168" width="140" height="70" rx="8" fill="#E8F4FF"/><path d="M140 228L172 194L196 216L214 202L262 228Z" fill="#7FB8F0"/><circle cx="244" cy="186" r="9" fill="#FFD34D"/>`
  body += `<rect x="300" y="226" width="58" height="28" rx="8" fill="#F0506E"/><text x="329" y="246" text-anchor="middle" font-size="15" font-weight="800" fill="#fff" font-family="ui-monospace, Menlo, monospace">PDF</text>`
  return svg({ w: 400, h: 300, title: `PDF 문서: ${title}`, body })
}

export default ART
