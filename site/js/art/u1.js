// 유닛 1 전용 그림 — '맥북 조종법' (mac). 모두 kit.js 부품으로 그려요. 안내: docs/ART.md
//
//   u1-finger-count      손가락 개수마다 하는 일 (한 손가락 · 두 손가락 · 세 손가락)
//   u1-trackpad-settings 시스템 설정 > 트랙패드 (탭하여 클릭하기 켜기)
//   u1-mod-keys          보조 키 다섯: fn/🌐 · ⌃ control · ⌥ option · ⌘ command · ⇧ shift (opts.highlight: 'cmd' 등)
//   u1-input-source      메뉴 막대의 A/한 표시 + caps lock 짧게 톡 (opts.mode: 'both'·'en'·'ko')
//   u1-menubar           메뉴 막대 확대: Apple 메뉴 · 앱 이름 · 메뉴 · 입력 소스 · 제어 센터 · 시계
//   u1-dock              Dock 확대: Finder · 실행 중 점 · 구분선 · 휴지통
//   u1-screen-numbers    화면 부분에 번호만 붙인 그림 (이름 맞히기 퀴즈용) (opts.marks: ['menubar','window','desktop','dock'])
//   u1-app-switcher      ⌘Tab 앱 바꾸기 줄
//   u1-close-vs-quit     빨간 버튼(창 닫기) vs ⌘Q(앱 끝내기) — Dock 점으로 비교
//   u1-force-quit        멈춘 앱(무지개 공) → ⌥⌘esc → 강제 종료
//   u1-shortcut-cards    단축키 카드 8장 (⌘C ⌘V ⌘X ⌘A ⌘Z ⇧⌘Z ⌘S ⌘F) (opts.highlight: ['c','v'])
//   u1-clipboard         복사하기 → 클립보드 → 붙여넣기
//   u1-screenshot-kinds  ⇧⌘3 · ⇧⌘4 · ⇧⌘5 세 가지 찍기 (opts.highlight: '4')
//   u1-screenshot-area   ⇧⌘4: 십자 모양으로 끌기 / 스페이스 바 → 카메라로 창 하나
//   u1-screenshot-file   찍은 사진은 데스크탑에 '스크린샷 …' 파일로
//   u1-tile              창 나란히: 왼쪽 브라우저 + 오른쪽 메모 (opts.mode: 'result'·'drag')
//   u1-tile-keys         fn+control+←/→/F 세 칸 (opts.highlight: 'left'·'right'·'fill')
//   u1-undo              ⌘Z 실행 취소(뒤로) · ⇧⌘Z 실행 복귀(앞으로)
//   u1-green-menu        초록 버튼에 포인터를 올리면 나오는 '이동 및 크기 조절'
//   u1-pilot             보스: 맥북 조종사 배지

import {
  PALETTE as P, R, uid, shade, alpha, textWidth, text, svg, pill, callout, arrow, icon,
  fileIcon, appIcon, macWindow, keycap, comboKeys, hand, trackpad, wallpaper, menuBar, dock, finderWindow, mascot,
  card, softShadow, trafficLights, numberBubble, sparkle, itemIcon,
} from './kit.js'

const ART = {}

// ───────────────────────────── 도우미 ─────────────────────────────

/** 맥 화면(검은 테 + 배경 화면). x,y = 왼쪽 위 (테 포함) */
function screen({ x = 0, y = 0, w = 300, h = 200, r = 14, tone = 'violet', bezel = 7 } = {}) {
  return `<rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" rx="${R(r)}" fill="${P.bezel}"/>` +
    wallpaper({ x: x + bezel, y: y + bezel, w: w - bezel * 2, h: h - bezel * 2, r: Math.max(4, r - bezel + 2), tone })
}

/** 글줄 흉내(회색 막대 여러 줄) */
function lines(x, y, n, w, { gap = 13, hgt = 6, color = P.paperLine } = {}) {
  const k = [1, 0.82, 0.92, 0.6, 0.86, 0.7, 0.95]
  return Array.from({ length: n }, (_, i) => `<rect x="${R(x)}" y="${R(y + i * gap)}" width="${R(w * k[i % k.length])}" height="${hgt}" rx="${hgt / 2}" fill="${color}"/>`).join('')
}

/** 십자 포인터 (스크린샷 영역 고르기) */
function crosshair(x, y, s = 16, color = P.ink) {
  return `<path d="M${R(x - s)} ${R(y)}H${R(x + s)}M${R(x)} ${R(y - s)}V${R(y + s)}" stroke="#fff" stroke-width="5" stroke-linecap="round"/>` +
    `<path d="M${R(x - s)} ${R(y)}H${R(x + s)}M${R(x)} ${R(y - s)}V${R(y + s)}" stroke="${color}" stroke-width="2.2" stroke-linecap="round"/>`
}

/** 무지개 공(앱이 바쁘거나 멈췄을 때 도는 포인터) */
function beachBall(x, y, r = 14) {
  const cols = ['#FF5F57', '#FEBC2E', '#28C840', '#2D9CDB', '#5B5BF7', '#B06BEA']
  let s = `<circle cx="${R(x)}" cy="${R(y)}" r="${R(r + 1.5)}" fill="#fff"/>`
  cols.forEach((c, i) => {
    const a0 = (i / 6) * Math.PI * 2 - Math.PI / 2
    const a1 = ((i + 1) / 6) * Math.PI * 2 - Math.PI / 2
    s += `<path d="M${R(x)} ${R(y)}L${R(x + Math.cos(a0) * r)} ${R(y + Math.sin(a0) * r)}A${R(r)} ${R(r)} 0 0 1 ${R(x + Math.cos(a1) * r)} ${R(y + Math.sin(a1) * r)}Z" fill="${c}"/>`
  })
  return s + `<circle cx="${R(x)}" cy="${R(y)}" r="${R(r)}" fill="none" stroke="rgba(31,35,48,.25)" stroke-width="1"/>`
}

/** 기호만 있는 작은 키캡 줄 (⇧ ⌘ Z). x = 가운데, y = 위. 폭 maxW 안에 맞춰요 → { svg, h } */
function capRow(keys, { x, y, maxW, h = 46, pressed = false }) {
  const plus = (hh) => hh * 0.42
  const width = (hh) => keys.length * hh + (keys.length - 1) * plus(hh)
  let hh = h
  while (hh > 20 && width(hh) > maxW) hh -= 1
  let cx = x - width(hh) / 2
  let s = ''
  keys.forEach((k, i) => {
    if (i) {
      s += icon('plus', { x: cx + plus(hh) / 2, y: y + hh * 0.46, size: hh * 0.32, color: P.inkSoft, sw: 3 })
      cx += plus(hh)
    }
    const isSym = /^[⌘⇧⌥⌃]$/.test(k)
    s += keycap({ x: cx, y, w: hh, h: hh, label: isSym ? '' : k, symbol: isSym ? k : '', pressed, size: hh * 0.44 })
    cx += hh
  })
  return { svg: s, h: hh }
}

/** 콤보 키를 폭 maxW 안에 들어가게 (높이 자동) */
function fitCombo(keys, { x, y, maxW, h = 44, pressed = false, theme = 'light' }) {
  let hh = h
  while (hh > 18 && comboKeys.measure(keys, { h: hh }).w > maxW) hh -= 1
  return { svg: comboKeys(keys, { x, y, h: hh, pressed, theme }), h: hh }
}

// ───────────────────────────── u1-finger-count ─────────────────────────────

ART['u1-finger-count'] = () => {
  const cards = [
    { n: 1, motion: 'click', head: '한 손가락', lines: ['클릭하기', '포인터 움직이기'] },
    { n: 2, motion: 'up', head: '두 손가락', lines: ['스크롤 · 보조 클릭', '확대 · 쓸어넘기기'] },
    { n: 3, motion: 'up', head: '세 손가락', lines: ['Mission Control', '(맥에 따라 네 손가락)'] },
  ]
  const cw = 196
  const gap = 10
  let s = ''
  cards.forEach((c, i) => {
    const x = 17 + i * (cw + gap)
    const y = 10
    s += card({ x, y, w: cw, h: 318, r: 20, fill: '#fff', stroke: P.line, sw: 2, lip: 5 })
    // 트랙패드 + 손 (손 아래쪽은 카드 안에서 잘라요)
    const id = uid('fc')
    s += `<defs><clipPath id="${id}"><rect x="${x + 2}" y="${y + 2}" width="${cw - 4}" height="206" rx="18"/></clipPath></defs>`
    s += `<g clip-path="url(#${id})">`
    s += trackpad({ x: x + 16, y: y + 16, w: cw - 32, h: 128 })
    s += hand({ x: x + cw / 2, y: y + 74, fingers: c.n, motion: c.motion, scale: 0.62 })
    s += '</g>'
    s += numberBubble({ x: x + 30, y: y + 34, n: c.n, r: 16 })
    s += text(c.head, { x: x + cw / 2, y: y + 236, size: 21, weight: 800 })
    s += text(c.lines[0], { x: x + cw / 2, y: y + 268, size: 16, weight: 700, fill: P.inkSoft, maxWidth: cw - 20 })
    s += text(c.lines[1], { x: x + cw / 2, y: y + 293, size: 15, weight: 600, fill: P.inkSoft, maxWidth: cw - 20 })
  })
  return svg({ w: 640, h: 336, title: '트랙패드 손가락 개수: 한 손가락은 클릭, 두 손가락은 스크롤·보조 클릭·확대, 세 손가락(또는 네 손가락)은 Mission Control', body: s })
}

// ───────────────────────────── u1-trackpad-settings ─────────────────────────────

ART['u1-trackpad-settings'] = () => {
  const wx = 20
  const wy = 14
  const ww = 600
  const wh = 290
  const sbW = 168
  const toggle = (x, y, on) => `<rect x="${x}" y="${y - 11}" width="40" height="22" rx="11" fill="${on ? P.ok : '#D5D8E0'}"/><circle cx="${on ? x + 29 : x + 11}" cy="${y}" r="9" fill="#fff"/>`
  const rowsY = 100
  const rowH = 52
  const body = ({ w }) => {
    let b = `<rect x="0" y="0" width="${sbW}" height="${wh}" fill="${P.sidebar}"/>`
    const side = ['데스크탑 및 Dock', '키보드', '트랙패드', '개인정보 보호 및 보안']
    const cols = ['#5B8DEF', '#8C90A0', '#8C90A0', '#2D9CDB']
    side.forEach((t, i) => {
      const yy = 30 + i * 38
      const on = t === '트랙패드'
      if (on) b += `<rect x="8" y="${yy - 15}" width="${sbW - 16}" height="30" rx="8" fill="${P.selectBlue}"/>`
      b += `<rect x="18" y="${yy - 9}" width="18" height="18" rx="5" fill="${on ? '#fff' : cols[i]}"/>`
      b += text(t, { x: 44, y: yy, size: 14, weight: 600, fill: on ? '#fff' : P.ink, anchor: 'start', valign: 'middle', maxWidth: sbW - 52 })
    })
    const cx = sbW + (w - sbW) / 2
    b += text('트랙패드', { x: sbW + 22, y: 30, size: 19, weight: 800, anchor: 'start', valign: 'middle' })
    // 탭 3개
    const tabs = ['포인트 및 클릭', '스크롤 및 확대/축소', '추가 제스처']
    const tw = tabs.map((t) => textWidth(t, 13, { weight: 700 }) + 22)
    const total = tw.reduce((a, v) => a + v, 0)
    let tx = cx - total / 2
    b += `<rect x="${R(tx - 3)}" y="54" width="${R(total + 6)}" height="30" rx="9" fill="#E9EBF0"/>`
    tabs.forEach((t, i) => {
      if (i === 0) b += `<rect x="${R(tx)}" y="57" width="${R(tw[i])}" height="24" rx="7" fill="#fff" stroke="${P.windowEdge}"/>`
      b += text(t, { x: tx + tw[i] / 2, y: 69, size: 13, weight: 700, fill: i === 0 ? P.ink : P.inkSoft, valign: 'middle' })
      tx += tw[i]
    })
    // 설정 줄
    const rows = [
      { t: '보조 클릭', v: '두 손가락으로 클릭 또는 탭' },
      { t: '탭하여 클릭하기', on: true },
    ]
    const rx = sbW + 18
    const rw = w - sbW - 36
    b += `<rect x="${rx}" y="${rowsY}" width="${rw}" height="${rows.length * rowH}" rx="12" fill="#fff" stroke="${P.windowEdge}"/>`
    rows.forEach((r, i) => {
      const yy = rowsY + rowH / 2 + i * rowH
      if (i) b += `<path d="M${rx + 14} ${yy - rowH / 2}H${rx + rw - 14}" stroke="${P.windowEdge}"/>`
      b += text(r.t, { x: rx + 16, y: yy, size: 16, weight: 700, anchor: 'start', valign: 'middle' })
      if (r.v) {
        b += text(r.v, { x: rx + rw - 34, y: yy, size: 13, weight: 600, fill: P.inkSoft, anchor: 'end', valign: 'middle', maxWidth: rw - 150 })
        b += icon('chevron-down', { x: rx + rw - 22, y: yy, size: 14, color: P.inkSoft, sw: 3 })
      }
      if (r.on !== undefined) b += toggle(rx + rw - 56, yy, r.on)
    })
    return b
  }
  const bar = 30
  let s = macWindow({ x: wx, y: wy, w: ww, h: wh, title: '', bar, body })
  // 강조: 탭하여 클릭하기 줄
  const rowCy = wy + bar + rowsY + rowH / 2 + rowH
  const tgx = wx + ww - 18 - 56 + 20
  s += `<rect x="${R(wx + sbW + 12)}" y="${R(rowCy - 24)}" width="${R(ww - sbW - 24)}" height="48" rx="12" fill="none" stroke="${P.brand}" stroke-width="3.5"/>`
  s += callout({ x: 460, y: rowCy + 64, text: '여기를 켜요', to: [tgx, rowCy + 12], active: true, size: 16 })
  s += text('macOS 버전마다 모양이 조금 다를 수 있어요', { x: 320, y: 330, size: 14, weight: 600, fill: P.inkFaint })
  return svg({ w: 640, h: 342, title: '시스템 설정의 트랙패드 화면: 포인트 및 클릭 탭에서 탭하여 클릭하기 스위치를 켜요', body: s })
}

// ───────────────────────────── u1-mod-keys ─────────────────────────────

ART['u1-mod-keys'] = (o = {}) => {
  const focus = o.highlight ?? 'cmd'
  const keys = [
    { id: 'fn', label: 'fn', ko: '지구본', sym: '🌐' },
    { id: 'control', label: 'control', ko: '컨트롤', sym: '⌃' },
    { id: 'option', label: 'option', ko: '옵션', sym: '⌥' },
    { id: 'cmd', label: 'command', ko: '커맨드', sym: '⌘' },
    { id: 'shift', label: 'shift', ko: '시프트', sym: '⇧' },
  ]
  const kw = 108
  const kh = 136
  const gap = 14
  const total = keys.length * kw + (keys.length - 1) * gap
  const x0 = 320 - total / 2
  let s = text('다른 키와 함께 누르는 보조 키', { x: 320, y: 30, size: 22, weight: 800, fill: P.inkSoft })
  keys.forEach((k, i) => {
    const x = x0 + i * (kw + gap)
    const y = 62
    const on = k.id === focus
    if (k.id === 'fn') s += keycap({ x, y, w: kw, h: kh, label: 'fn', layout: 'fn', pressed: on, size: 30 })
    else s += keycap({ x, y, w: kw, h: kh, symbol: k.sym, label: k.label, layout: 'mod', pressed: on, size: 40 })
    s += text(k.ko, { x: x + kw / 2, y: y + kh + 36, size: 21, weight: 800, fill: on ? P.brand : P.inkSoft })
  })
  const ci = keys.findIndex((k) => k.id === focus)
  if (ci >= 0) s += pill({ x: x0 + ci * (kw + gap) + kw / 2, y: 290, text: focus === 'cmd' ? '가장 많이 써요' : '이 키예요', size: 16, fill: P.brand, color: '#fff' })
  return svg({ w: 640, h: 316, title: '보조 키 다섯 개: fn(지구본), control(⌃ 컨트롤), option(⌥ 옵션), command(⌘ 커맨드), shift(⇧ 시프트)', body: s })
}

// ───────────────────────────── u1-input-source ─────────────────────────────

/** 메뉴 막대 오른쪽 조각 (입력 소스 칸 강조). x,y = 왼쪽 위 */
function menuSnippet({ x, y, w = 200, h = 40, input = '한', on = true }) {
  const id = uid('ms')
  let s = `<defs><clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/></clipPath></defs>`
  s += `<g clip-path="url(#${id})">${wallpaper({ x, y, w, h: h * 2.4, tone: 'violet' })}`
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="rgba(255,255,255,.6)"/>`
  const cy = y + h / 2
  const ix = x + 34
  s += `<rect x="${R(ix - h * 0.38)}" y="${R(cy - h * 0.34)}" width="${R(h * 0.76)}" height="${R(h * 0.68)}" rx="${R(h * 0.16)}" fill="${P.ink}"/>`
  s += text(input, { x: ix, y: cy, size: h * 0.45, weight: 800, fill: '#fff', valign: 'middle' })
  s += icon('battery', { x: ix + 50, y: cy, size: h * 0.7, color: P.ink, sw: 1.7 })
  s += icon('wifi', { x: ix + 96, y: cy, size: h * 0.6, color: P.ink, sw: 2.2 })
  s += icon('control-center', { x: ix + 136, y: cy, size: h * 0.56, color: P.ink, sw: 2 })
  s += '</g>'
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10" fill="none" stroke="${P.windowEdge}" stroke-width="1.5"/>`
  if (on) s += `<circle cx="${R(ix)}" cy="${R(cy)}" r="${R(h * 0.56)}" fill="none" stroke="${P.brand}" stroke-width="3.5"/>`
  return s
}

ART['u1-input-source'] = (o = {}) => {
  const mode = o.mode ?? 'both'
  let s = ''
  const side = (x, input, head, ok, out) => {
    let b = card({ x, y: 12, w: 216, h: 234, r: 18, fill: '#fff', stroke: P.line, lip: 5 })
    b += menuSnippet({ x: x + 14, y: 28, w: 188, h: 44, input })
    b += text(head, { x: x + 108, y: 110, size: 21, weight: 800, fill: ok ? P.okDark : P.badDark })
    b += `<rect x="${x + 18}" y="136" width="180" height="94" rx="12" fill="${P.termBg}"/>`
    b += text('ls 를 치면', { x: x + 108, y: 160, size: 16, weight: 700, fill: P.termDim })
    b += text(out, { x: x + 108, y: 200, size: 30, weight: 800, fill: ok ? P.termUser : P.termErr })
    return b
  }
  if (mode !== 'ko') s += side(mode === 'en' ? 212 : 16, 'A', '영어 모드 (A)', true, 'ls')
  if (mode !== 'en') s += side(mode === 'ko' ? 212 : 408, '한', '한글 모드 (한)', false, 'ㅣㄴ')
  if (mode === 'both') {
    // 가운데: caps lock 키 (짧게 톡) — 실제 키보드처럼 어두운 키
    const kx = 256
    const ky = 54
    s += keycap({ x: kx, y: ky, w: 128, h: 80, theme: 'dark', label: 'caps lock', size: 20 })
    s += text('짧게 톡!', { x: 320, y: 166, size: 20, weight: 800, fill: P.brand })
    s += arrow({ from: [262, 196], to: [236, 196], color: P.brand, width: 3.5 })
    s += arrow({ from: [378, 196], to: [404, 196], color: P.brand, width: 3.5 })
  }
  // 아래 한 줄: 다른 방법
  const cm = comboKeys.measure(['control', 'space'], { h: 56 })
  const lead = '또는'
  const lw = textWidth(lead, 20, { weight: 800 })
  const lx = 320 - (lw + 14 + cm.w) / 2
  s += text(lead, { x: lx, y: 294, size: 20, weight: 800, fill: P.inkSoft, anchor: 'start', valign: 'middle' })
  s += comboKeys(['control', 'space'], { x: lx + lw + 14, y: 266, h: 56, anchor: 'start', pressed: false })
  return svg({ w: 640, h: 332, title: '메뉴 막대의 입력 소스 표시: A는 영어 모드(ls가 그대로), 한은 한글 모드(ls가 ㅣㄴ으로). caps lock을 짧게 누르거나 control+스페이스 바로 바꿔요', body: s })
}

// ───────────────────────────── u1-menubar ─────────────────────────────

ART['u1-menubar'] = () => {
  // 메뉴 막대는 아주 길쭉해서, 왼쪽 끝과 오른쪽 끝을 크게 잘라 두 줄로 보여 줘요.
  const h = 46
  const W = 1100 // 가상의 긴 메뉴 막대
  const opts = { w: W, h, app: 'Safari', menus: ['파일', '편집', '보기', '방문 기록'], input: '한', status: ['input', 'battery', 'wifi', 'control-center'] }
  let s = ''
  const strip = (y, shiftX, head, right = false) => {
    // 잘려 나가는 반대쪽 글자(앱 이름·메뉴 또는 시계·아이콘)는 아예 그리지 않아요.
    const o = right ? { ...opts, x: shiftX, y, app: ' ', menus: [] } : { ...opts, x: shiftX, y, clock: ' ', status: [] }
    const id = uid('mb')
    let b = text(head, { x: 24, y: y - 16, size: 15, weight: 800, fill: P.inkSoft, anchor: 'start', valign: 'middle' })
    b += `<defs><clipPath id="${id}"><rect x="20" y="${y}" width="600" height="116" rx="14"/></clipPath></defs>`
    b += `<g clip-path="url(#${id})">${wallpaper({ x: shiftX, y, w: W, h: 160 })}${menuBar(o)}</g>`
    b += `<rect x="20" y="${y}" width="600" height="116" rx="14" fill="none" stroke="${P.line}" stroke-width="2"/>`
    return { svg: b, p: menuBar.positions(o), L: menuBar.layout(o) }
  }
  const top = strip(44, 20, '왼쪽 끝')
  const bot = strip(232, 620 - W, '오른쪽 끝', true)
  s += top.svg + bot.svg
  const yb1 = 44 + h
  const yb2 = 232 + h
  const parts = [
    { t: 'Apple 메뉴', at: [top.p.apple, yb1 - 4], pos: [86, 132] },
    { t: '지금 쓰는 앱 이름', at: [top.p.app, yb1 - 4], pos: [244, 132] },
    { t: '앱의 메뉴', at: [(top.L.menus[0].x + top.L.menusEnd) / 2, yb1 - 4], pos: [430, 132] },
    { t: '입력 소스 (A/한)', at: [bot.p.input, yb2 - 4], pos: [150, 320] },
    { t: '제어 센터', at: [bot.p.controlCenter, yb2 - 4], pos: [350, 320] },
    { t: '날짜·시계', at: [bot.p.clock, yb2 - 4], pos: [528, 320] },
  ]
  s += parts.map((c) => callout({ x: c.pos[0], y: c.pos[1], text: c.t, to: c.at, size: 17 })).join('')
  return svg({ w: 640, h: 364, title: '메뉴 막대 확대: 왼쪽 끝에는 Apple 메뉴, 지금 쓰는 앱 이름, 앱의 메뉴가 있고, 오른쪽 끝에는 입력 소스(A/한), 제어 센터, 날짜와 시계가 있어요', body: s })
}

// ───────────────────────────── u1-dock ─────────────────────────────

ART['u1-dock'] = () => {
  const apps = ['finder', 'safari', 'notes', 'calculator', 'terminal', '|', 'trash']
  const running = ['finder', 'safari', 'notes']
  const size = 66
  const m = dock.measure({ size, apps })
  const dy = 132
  let s = wallpaper({ x: 10, y: 10, w: 620, h: 300, r: 18, tone: 'ocean' })
  s += dock({ cx: 320, y: dy, size, apps, running })
  // 아이콘 자리 계산 (kit dock과 같은 방식)
  const gap = size * 0.2
  const sepW = size * 0.45
  let ix = 320 - m.w / 2 + gap
  const at = {}
  let sepX = 0
  for (const k of apps) {
    if (k === '|') { sepX = ix + sepW / 2 - gap / 2; ix += sepW; continue }
    at[k] = ix + size / 2
    ix += size + gap
  }
  const dotY = dy + m.h - size * 0.12
  s += callout({ x: 118, y: 62, text: 'Finder', to: [at.finder, dy + 8], size: 17 })
  s += callout({ x: 430, y: 62, text: '구분선', to: [sepX, dy + 12], size: 17 })
  s += callout({ x: 560, y: 62, text: '휴지통', to: [at.trash, dy + 8], size: 17 })
  s += callout({ x: 250, y: 272, text: '실행 중 표시(점)', to: [at.notes, dotY + 3], size: 17, active: true })
  s += text('점이 없는 앱은 지금 꺼져 있어요', { x: 320, y: 336, size: 18, weight: 700, fill: P.inkSoft })
  return svg({ w: 640, h: 352, title: 'Dock 확대: 왼쪽 끝 Finder, 앱 아래의 점은 실행 중 표시, 구분선 오른쪽에 휴지통', body: s })
}

// ───────────────────────────── u1-screen-numbers ─────────────────────────────

const SCREEN_PARTS = ['menubar', 'window', 'desktop', 'dock']

ART['u1-screen-numbers'] = (o = {}) => {
  const order = o.marks ?? SCREEN_PARTS
  const X = 20
  const Y = 14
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
  const lab = { labelSize: 13, labelColor: '#fff', labelHalo: 'rgba(31,35,48,.38)', labelMax: 96 }
  const dx = sx + sw - 52
  s += itemIcon({ name: '사진', kind: 'folder' }, { x: dx, y: sy + 62, size: 42, ...lab })
  s += itemIcon({ name: '숙제.txt' }, { x: dx, y: sy + 136, size: 42, ...lab })
  const wx = sx + 104
  const wy = sy + 58
  const ww = 340
  const wh = 196
  s += finderWindow({ x: wx, y: wy, w: ww, h: wh, title: '문서', sidebar: ['데스크탑', '문서', '다운로드'], items: [{ name: '숙제.txt' }, { name: '학교', kind: 'folder' }, { name: '그림.png' }], iconSize: 40 })
  const dm = dock.measure({ size: 32 })
  const dockY = sy + sh - dm.h - 6
  s += dock({ cx: sx + sw / 2, y: dockY, size: 32 })
  const spot = {
    menubar: [sx + 140, sy + mbH + 16],
    window: [wx + ww - 22, wy + wh - 22],
    desktop: [sx + 50, sy + 200],
    dock: [sx + sw / 2 + dm.w / 2 + 22, dockY + dm.h / 2],
    'apple-menu': [sx + 18, sy + mbH + 18],
    'control-center': [sx + sw - 150, sy + mbH + 18],
  }
  if (order.includes('menubar')) s += `<rect x="${sx + 2}" y="${sy + 1}" width="${sw - 4}" height="${mbH}" rx="6" fill="none" stroke="${P.warn}" stroke-width="3.5"/>`
  if (order.includes('dock')) s += `<rect x="${R(sx + sw / 2 - dm.w / 2 - 4)}" y="${R(dockY - 4)}" width="${R(dm.w + 8)}" height="${R(dm.h + 8)}" rx="14" fill="none" stroke="${P.warn}" stroke-width="3.5"/>`
  // 메뉴 막대의 작은 아이콘은 동그라미로 정확히 짚고, 번호는 살짝 아래에 달아요.
  const mp = menuBar.positions({ x: sx, y: sy, w: sw, h: mbH, app: 'Finder' })
  const ring = { 'apple-menu': mp.apple, 'control-center': mp.controlCenter }
  for (const k of order) {
    if (ring[k] === undefined) continue
    const rx = ring[k]
    s += `<circle cx="${R(rx)}" cy="${R(sy + mbH / 2)}" r="12" fill="none" stroke="${P.warn}" stroke-width="3.5"/>`
    spot[k] = [rx + (k === 'apple-menu' ? 14 : -14), sy + mbH + 30]
    s += `<path d="M${R(rx)} ${R(sy + mbH / 2 + 12)}L${R(spot[k][0])} ${R(spot[k][1] - 16)}" stroke="${P.warn}" stroke-width="3" stroke-linecap="round"/>`
  }
  order.forEach((k, i) => {
    const p = spot[k]
    if (p) s += numberBubble({ x: p[0], y: p[1], n: i + 1, r: 17, color: P.warn, ink: P.ink })
  })
  return svg({ w: 640, h: 404, title: `맥 화면에 번호 ${order.length}개를 붙인 그림이에요. 번호가 가리키는 부분의 이름을 맞혀 봐요`, body: s })
}

// ───────────────────────────── u1-app-switcher ─────────────────────────────

ART['u1-app-switcher'] = () => {
  let s = screen({ x: 20, y: 10, w: 600, h: 230, r: 18 })
  s += macWindow({ x: 70, y: 40, w: 300, h: 150, title: 'Safari', body: lines(20, 24, 6, 240), shadow: false })
  const apps = [['finder', 'Finder'], ['safari', 'Safari'], ['notes', '메모'], ['terminal', '터미널'], ['calculator', '계산기']]
  const sel = 2
  const size = 58
  const gap = 18
  const pw = apps.length * size + (apps.length + 1) * gap
  const px = 320 - pw / 2
  const py = 70
  s += `<rect x="${R(px)}" y="${py}" width="${R(pw)}" height="122" rx="22" fill="rgba(40,42,54,.72)"/>`
  apps.forEach(([k, name], i) => {
    const cx = px + gap + size / 2 + i * (size + gap)
    if (i === sel) s += `<rect x="${R(cx - size / 2 - 8)}" y="${py + 12}" width="${size + 16}" height="${size + 16}" rx="16" fill="rgba(255,255,255,.28)" stroke="#fff" stroke-width="2"/>`
    s += appIcon({ x: cx, y: py + 20 + size / 2, size, kind: k })
    if (i === sel) s += text(name, { x: cx, y: py + 106, size: 16, weight: 700, fill: '#fff' })
  })
  s += comboKeys(['⌘', 'tab'], { x: 230, y: 258, h: 56, pressed: true })
  s += text('⌘를 누른 채 tab, tab…', { x: 432, y: 276, size: 17, weight: 800, anchor: 'start', valign: 'middle' })
  s += text('손을 떼면 그 앱으로!', { x: 432, y: 302, size: 15, weight: 700, fill: P.inkSoft, anchor: 'start', valign: 'middle' })
  return svg({ w: 640, h: 330, title: '⌘ command를 누른 채 tab을 누르면 열린 앱들이 한 줄로 나와요. tab을 더 누르면 다음 앱, 손을 떼면 그 앱으로 바뀌어요', body: s })
}

// ───────────────────────────── u1-close-vs-quit ─────────────────────────────

ART['u1-close-vs-quit'] = () => {
  let s = ''
  const panel = (x, quit) => {
    let b = card({ x, y: 10, w: 300, h: 360, r: 20, fill: '#fff', stroke: P.line, lip: 5 })
    if (!quit) {
      b += trafficLights({ x: x + 46, y: 46, r: 15, gap: 36, glyphs: true })
      b += `<circle cx="${x + 46}" cy="46" r="22" fill="none" stroke="${P.brand}" stroke-width="3.5"/>`
      b += text('빨간 버튼', { x: x + 214, y: 46, size: 19, weight: 800, valign: 'middle' })
    } else {
      b += comboKeys(['⌘', 'Q'], { x: x + 150, y: 20, h: 52 })
    }
    const sx = x + 22
    const sy = 88
    b += screen({ x: sx, y: sy, w: 256, h: 168, r: 14, tone: 'ocean' })
    if (!quit) b += `<rect x="${sx + 40}" y="${sy + 22}" width="176" height="80" rx="9" fill="rgba(255,255,255,.25)" stroke="#fff" stroke-width="2.5" stroke-dasharray="8 6"/>`
    b += text(quit ? '앱이 꺼졌어요' : '창이 사라졌어요', { x: sx + 128, y: sy + 63, size: 15, weight: 800, fill: '#fff', valign: 'middle', halo: 'rgba(31,35,48,.35)' })
    const apps = ['finder', 'safari', 'notes']
    const dsize = 34
    b += dock({ cx: sx + 128, y: sy + 108, size: dsize, apps, running: quit ? ['finder'] : ['finder', 'notes'] })
    const dm = dock.measure({ size: dsize, apps })
    const nx = sx + 128 - dm.w / 2 + dsize * 0.2 + 2 * (dsize * 1.2) + dsize / 2
    const ny = sy + 108 + dm.h - dsize * 0.12
    b += `<circle cx="${R(nx)}" cy="${R(ny)}" r="8" fill="none" stroke="${quit ? P.bad : P.ok}" stroke-width="3"/>`
    b += text(quit ? '앱 끝내기' : '창만 닫기', { x: x + 150, y: 292, size: 22, weight: 800, fill: quit ? P.badDark : P.okDark })
    b += text(quit ? '메모 아래 점이 사라져요' : '메모 아래 점이 남아 있어요', { x: x + 150, y: 324, size: 15, weight: 700, fill: P.inkSoft })
    b += text(quit ? '= 앱이 완전히 꺼졌어요' : '= 앱은 아직 켜져 있어요', { x: x + 150, y: 348, size: 15, weight: 700, fill: P.inkSoft })
    return b
  }
  s += panel(14, false)
  s += panel(326, true)
  return svg({ w: 640, h: 384, title: '빨간 버튼은 창만 닫아서 Dock의 메모 아래 점이 남아 있고, ⌘Q는 앱을 끝내서 점이 사라져요', body: s })
}

// ───────────────────────────── u1-force-quit ─────────────────────────────

ART['u1-force-quit'] = () => {
  let s = ''
  // 왼쪽: 멈춘 앱 + 무지개 공
  s += card({ x: 14, y: 14, w: 250, h: 300, r: 20, fill: '#fff', stroke: P.line, lip: 5 })
  s += macWindow({ x: 34, y: 40, w: 210, h: 150, title: '계산기', body: `<rect x="16" y="16" width="178" height="30" rx="6" fill="#F0F1F5"/>` + lines(18, 62, 3, 160), shadow: false })
  s += beachBall(170, 140, 22)
  s += text('계속 빙글빙글…', { x: 139, y: 226, size: 18, weight: 800 })
  s += text('아무것도 눌리지 않아요', { x: 139, y: 256, size: 15, weight: 700, fill: P.inkSoft })
  s += text('= 앱이 멈췄어요', { x: 139, y: 282, size: 15, weight: 700, fill: P.inkSoft })
  s += arrow({ from: [272, 166], to: [318, 166], color: P.inkFaint, width: 4 })
  // 오른쪽: 강제 종료 창
  const body = ({ w }) => {
    let b = text('멈춘 앱을 골라요', { x: w / 2, y: 22, size: 14, weight: 700, fill: P.inkSoft })
    const list = [['safari', 'Safari'], ['notes', '메모'], ['calculator', '계산기']]
    b += `<rect x="14" y="38" width="${w - 28}" height="${list.length * 34 + 8}" rx="8" fill="#fff" stroke="${P.windowEdge}"/>`
    list.forEach(([k, n], i) => {
      const yy = 42 + i * 34
      const on = i === 2
      if (on) b += `<rect x="18" y="${yy}" width="${w - 36}" height="32" rx="6" fill="${P.selectBlue}"/>`
      b += appIcon({ x: 38, y: yy + 16, size: 24, kind: k })
      b += text(n, { x: 58, y: yy + 16, size: 15, weight: 700, fill: on ? '#fff' : P.ink, anchor: 'start', valign: 'middle' })
    })
    b += `<rect x="${w - 118}" y="${54 + list.length * 34}" width="104" height="30" rx="8" fill="${P.selectBlue}"/>`
    b += text('강제 종료', { x: w - 66, y: 69 + list.length * 34, size: 15, weight: 800, fill: '#fff', valign: 'middle' })
    return b
  }
  s += macWindow({ x: 330, y: 14, w: 296, h: 222, title: '', bar: 28, body })
  s += comboKeys(['⌥', '⌘', 'esc'], { x: 478, y: 250, h: 48 })
  s += text('option + command + esc', { x: 478, y: 322, size: 15, weight: 700, fill: P.inkSoft })
  return svg({ w: 640, h: 334, title: '앱이 멈춰서 무지개 공이 계속 돌면 option+command+esc로 강제 종료 창을 열고, 멈춘 앱을 골라 강제 종료를 눌러요', body: s })
}

// ───────────────────────────── u1-shortcut-cards ─────────────────────────────

const SHORTCUTS = [
  { id: 'c', keys: ['⌘', 'C'], name: '복사하기' },
  { id: 'v', keys: ['⌘', 'V'], name: '붙여넣기' },
  { id: 'x', keys: ['⌘', 'X'], name: '오려두기' },
  { id: 'a', keys: ['⌘', 'A'], name: '모두 선택' },
  { id: 'z', keys: ['⌘', 'Z'], name: '실행 취소' },
  { id: 'shift-z', keys: ['⇧', '⌘', 'Z'], name: '실행 복귀' },
  { id: 's', keys: ['⌘', 'S'], name: '저장' },
  { id: 'f', keys: ['⌘', 'F'], name: '찾기' },
]

ART['u1-shortcut-cards'] = (o = {}) => {
  const hl = new Set([].concat(o.highlight ?? []))
  const cols = 4
  const cw = 146
  const ch = 132
  const gx = (640 - cols * cw) / (cols + 1)
  let s = ''
  SHORTCUTS.forEach((k, i) => {
    const c = i % cols
    const r = Math.floor(i / cols)
    const x = gx + c * (cw + gx)
    const y = 10 + r * (ch + 16)
    const on = hl.has(k.id)
    s += card({ x, y, w: cw, h: ch, r: 18, fill: on ? P.brandSoft : '#fff', stroke: on ? P.brand : P.line, sw: on ? 3 : 2, lip: 5 })
    const row = capRow(k.keys, { x: x + cw / 2, y: y + 18, maxW: cw - 16, h: 50, pressed: on })
    s += `<g transform="translate(0 ${R((50 - row.h) / 2)})">${row.svg}</g>`
    s += text(k.name, { x: x + cw / 2, y: y + 104, size: 19, weight: 800, fill: on ? P.brandDark : P.ink, maxWidth: cw - 14 })
  })
  return svg({ w: 640, h: 10 + 2 * (ch + 16) + 4, title: '맥 단축키 카드: ⌘C 복사하기, ⌘V 붙여넣기, ⌘X 오려두기, ⌘A 모두 선택, ⌘Z 실행 취소, ⇧⌘Z 실행 복귀, ⌘S 저장, ⌘F 찾기', body: s })
}

// ───────────────────────────── u1-clipboard ─────────────────────────────

ART['u1-clipboard'] = () => {
  let s = ''
  const box = (x, y, w, parts, title) => macWindow({
    x, y, w, h: 112, title, bar: 26, titleSize: 13,
    body: ({ w: ww }) => {
      let bb = ''
      let tx = 14
      for (const p of parts) {
        const pw = textWidth(p.t, 19, { weight: 700 })
        if (p.sel) bb += `<rect x="${R(tx - 3)}" y="22" width="${R(pw + 6)}" height="30" rx="5" fill="${alpha(P.selectBlue, 0.3)}"/>`
        if (p.add) bb += `<rect x="${R(tx - 3)}" y="22" width="${R(pw + 6)}" height="30" rx="5" fill="${alpha(P.ok, 0.22)}"/>`
        bb += text(p.t, { x: tx, y: 37, size: 19, weight: 700, anchor: 'start', valign: 'middle' })
        tx += pw + 8
      }
      return bb + lines(14, 64, 1, ww - 40)
    },
  })
  s += box(14, 16, 250, [{ t: '나는' }, { t: '사과', sel: true }, { t: '좋아' }], '글 1')
  s += box(376, 16, 250, [{ t: '너도' }, { t: '사과', add: true }], '글 2')
  // 가운데 아래: 클립보드
  const cx = 320
  const cy = 236
  s += `<rect x="${cx - 58}" y="${cy - 70}" width="116" height="144" rx="14" fill="${P.wood}" stroke="${P.woodDark}" stroke-width="2.5" stroke-dasharray="9 6"/>`
  s += `<rect x="${cx - 44}" y="${cy - 48}" width="88" height="108" rx="6" fill="#fff"/>`
  s += `<rect x="${cx - 24}" y="${cy - 80}" width="48" height="22" rx="7" fill="${P.aluDark}" stroke="${P.aluEdge}" stroke-width="2"/>`
  s += text('사과', { x: cx, y: cy + 6, size: 24, weight: 800, valign: 'middle' })
  s += text('클립보드', { x: cx, y: cy + 102, size: 19, weight: 800 })
  s += text('(눈에 안 보이는 손바닥)', { x: cx, y: cy + 128, size: 15, weight: 700, fill: P.inkSoft })
  s += arrow({ from: [170, 140], to: [252, 196], color: P.brand, width: 4 })
  s += arrow({ from: [388, 196], to: [470, 140], color: P.ok, width: 4 })
  s += comboKeys(['⌘', 'C'], { x: 112, y: 196, h: 54 })
  s += text('복사하기', { x: 112, y: 276, size: 20, weight: 800, fill: P.brandDark })
  s += comboKeys(['⌘', 'V'], { x: 528, y: 196, h: 54 })
  s += text('붙여넣기', { x: 528, y: 276, size: 20, weight: 800, fill: P.okDark })
  return svg({ w: 640, h: 380, title: '⌘C로 복사하기하면 글이 눈에 안 보이는 클립보드에 잠깐 담기고, ⌘V로 붙여넣기하면 다른 곳에 그대로 놓여요', body: s })
}

// ───────────────────────────── 스크린샷 ─────────────────────────────

function shotScreen(kind, x, y, w, h) {
  let s = screen({ x, y, w, h, r: 12, tone: 'ocean', bezel: 6 })
  const ix = x + 6
  const iy = y + 6
  const iw = w - 12
  const ih = h - 12
  s += macWindow({ x: ix + 18, y: iy + 14, w: iw * 0.62, h: ih * 0.62, title: '', bar: 16, body: lines(10, 12, 3, iw * 0.4, { gap: 11, hgt: 5 }), shadow: false })
  if (kind === 'full') {
    s += `<rect x="${ix + 3}" y="${iy + 3}" width="${iw - 6}" height="${ih - 6}" rx="6" fill="rgba(255,255,255,.28)" stroke="#fff" stroke-width="4"/>`
  } else if (kind === 'area') {
    s += `<rect x="${R(ix + iw * 0.42)}" y="${R(iy + ih * 0.3)}" width="${R(iw * 0.42)}" height="${R(ih * 0.46)}" fill="rgba(255,255,255,.3)" stroke="#fff" stroke-width="2" stroke-dasharray="6 4"/>`
    s += crosshair(ix + iw * 0.84, iy + ih * 0.76, 11)
  } else if (kind === 'tool') {
    const bw = iw * 0.86
    const bx = ix + (iw - bw) / 2
    const by = iy + ih - 30
    s += `<rect x="${R(bx)}" y="${R(by)}" width="${R(bw)}" height="24" rx="8" fill="rgba(40,42,54,.82)"/>`
    for (let i = 0; i < 5; i++) s += `<rect x="${R(bx + 10 + i * 20)}" y="${R(by + 6)}" width="13" height="12" rx="3" fill="${i === 1 ? '#fff' : 'rgba(255,255,255,.6)'}"/>`
    s += `<rect x="${R(bx + bw - 42)}" y="${R(by + 5)}" width="34" height="14" rx="5" fill="${P.macBlue}"/>`
  }
  return s
}

ART['u1-screenshot-kinds'] = (o = {}) => {
  const focus = o.highlight ? String(o.highlight) : null
  const kinds = [
    { n: '3', kind: 'full', name: '화면 전체', sub: '한 번에 찰칵' },
    { n: '4', kind: 'area', name: '고른 부분', sub: '끌어서 고르기' },
    { n: '5', kind: 'tool', name: '스크린샷 도구', sub: '막대에서 골라요' },
  ]
  const cw = 196
  const gap = 10
  let s = ''
  kinds.forEach((k, i) => {
    const x = 17 + i * (cw + gap)
    const on = focus === k.n
    s += card({ x, y: 10, w: cw, h: 316, r: 20, fill: on ? P.brandSoft : '#fff', stroke: on ? P.brand : P.line, sw: on ? 3 : 2, lip: 5 })
    s += fitCombo(['⇧', '⌘', k.n], { x: x + cw / 2, y: 26, maxW: cw - 20, h: 46, pressed: true }).svg
    s += shotScreen(k.kind, x + 16, 96, cw - 32, 116)
    s += text(k.name, { x: x + cw / 2, y: 252, size: 20, weight: 800, maxWidth: cw - 16 })
    s += text(k.sub, { x: x + cw / 2, y: 284, size: 15, weight: 700, fill: P.inkSoft, maxWidth: cw - 16 })
  })
  return svg({ w: 640, h: 336, title: '스크린샷 세 가지: shift+command+3은 화면 전체, shift+command+4는 고른 부분, shift+command+5는 스크린샷 도구', body: s })
}

ART['u1-screenshot-area'] = () => {
  let s = ''
  // 왼쪽: 끌어서 고르기
  s += card({ x: 14, y: 10, w: 300, h: 300, r: 20, fill: '#fff', stroke: P.line, lip: 5 })
  s += screen({ x: 30, y: 26, w: 268, h: 180, r: 12, tone: 'ocean', bezel: 6 })
  s += macWindow({ x: 50, y: 46, w: 170, h: 110, title: '', bar: 18, body: lines(12, 14, 4, 130, { gap: 14 }), shadow: false })
  s += `<rect x="146" y="84" width="118" height="84" fill="rgba(255,255,255,.3)" stroke="#fff" stroke-width="2.5" stroke-dasharray="7 5"/>`
  s += crosshair(264, 168, 14)
  s += arrow({ from: [160, 96], to: [248, 156], color: P.warn, width: 3, dashed: true })
  s += text('십자 모양으로 끌어요', { x: 164, y: 244, size: 18, weight: 800 })
  s += text('손을 떼면 그 부분만 찰칵', { x: 164, y: 274, size: 15, weight: 700, fill: P.inkSoft })
  // 오른쪽: 스페이스 바 → 카메라
  s += card({ x: 326, y: 10, w: 300, h: 300, r: 20, fill: '#fff', stroke: P.line, lip: 5 })
  s += screen({ x: 342, y: 26, w: 268, h: 180, r: 12, tone: 'ocean', bezel: 6 })
  s += `<rect x="358" y="42" width="190" height="126" rx="12" fill="${alpha(P.info, 0.35)}"/>`
  s += macWindow({ x: 366, y: 50, w: 174, h: 110, title: '메모', bar: 18, titleSize: 11, body: lines(12, 14, 4, 130, { gap: 14 }), shadow: false })
  s += `<circle cx="520" cy="150" r="20" fill="#fff" stroke="${P.ink}" stroke-width="1.5"/>`
  s += icon('camera', { x: 520, y: 150, size: 26, color: P.ink, sw: 2 })
  s += text('스페이스 바를 누르면', { x: 476, y: 244, size: 18, weight: 800 })
  s += text('카메라로 창 하나만 찰칵', { x: 476, y: 274, size: 15, weight: 700, fill: P.inkSoft })
  return svg({ w: 640, h: 320, title: 'shift+command+4: 십자 모양 포인터로 끌어서 고른 부분만 찍거나, 스페이스 바를 눌러 카메라 모양으로 창 하나만 찍어요', body: s })
}

ART['u1-screenshot-file'] = () => {
  let s = screen({ x: 14, y: 10, w: 612, h: 300, r: 18 })
  s += menuBar({ x: 22, y: 18, w: 596, h: 22, app: 'Finder' })
  s += macWindow({ x: 70, y: 74, w: 280, h: 160, title: '메모', body: lines(18, 22, 6, 220) })
  // 새 스크린샷 파일 (데스크탑 오른쪽 위)
  const fx = 540
  const fy = 104
  s += `<circle cx="${fx}" cy="${fy}" r="46" fill="rgba(255,255,255,.32)"/>`
  s += fileIcon({ x: fx, y: fy, size: 58, ext: 'png' })
  s += sparkle({ x: fx + 38, y: fy - 34, size: 18 })
  s += sparkle({ x: fx - 40, y: fy - 26, size: 12 })
  s += pill({ x: 528, y: 166, text: '스크린샷 2026-12-13', size: 13, fill: P.selectBlue, color: '#fff' })
  s += pill({ x: 528, y: 192, text: '오후 3.30.00', size: 13, fill: P.selectBlue, color: '#fff' })
  // 오른쪽 아래 떠 있는 미리보기
  s += `<rect x="482" y="226" width="104" height="66" rx="8" fill="#fff" stroke="#fff" stroke-width="4"/>`
  s += wallpaper({ x: 486, y: 230, w: 96, h: 58, r: 5, tone: 'violet' })
  s += `<rect x="496" y="238" width="54" height="34" rx="4" fill="#fff" opacity=".9"/>`
  s += arrow({ from: [534, 224], to: [534, 210], color: '#fff', width: 3 })
  s += callout({ x: 300, y: 276, text: '잠깐 떴다가 데스크탑으로 쏙', to: [482, 258], size: 14 })
  s += mascot({ x: 404, y: 158, size: 56, mood: 'wow' })
  return svg({ w: 640, h: 322, title: '찍은 스크린샷은 오른쪽 아래에 미리보기가 잠깐 떴다가, 데스크탑에 스크린샷과 날짜·시간이 붙은 이름의 그림 파일로 저장돼요', body: s })
}

// ───────────────────────────── 창 나란히 ─────────────────────────────

function browserBody({ w, h }) {
  let b = `<rect x="10" y="8" width="${R(w - 20)}" height="22" rx="11" fill="#EEF0F5"/>`
  b += icon('lock', { x: 24, y: 19, size: 12, color: P.inkFaint, sw: 2.4 })
  b += `<rect x="36" y="15" width="${R(Math.min(150, w - 70))}" height="8" rx="4" fill="#D5D8E0"/>`
  b += `<rect x="14" y="42" width="${R(w - 28)}" height="${R(h - 54)}" rx="10" fill="${P.bg}"/>`
  b += text('오늘의 레슨', { x: 26, y: 62, size: 14, weight: 800, anchor: 'start', valign: 'middle', maxWidth: w - 50 })
  b += `<rect x="26" y="78" width="${R(w - 52)}" height="${R(Math.max(20, h - 104))}" rx="10" fill="#fff" stroke="${P.line}" stroke-width="1.5"/>`
  b += lines(38, 92, Math.max(1, Math.floor((h - 120) / 14)), w - 100)
  return b
}
function notesBody({ w, h }) {
  let b = `<rect x="0" y="0" width="${R(w)}" height="${R(h)}" fill="#FFFDF3"/>`
  b += text('오늘 배운 것', { x: 16, y: 22, size: 14, weight: 800, anchor: 'start', valign: 'middle' })
  b += lines(16, 42, Math.max(1, Math.floor((h - 50) / 15)), w - 50, { gap: 15, color: '#E8DFC4' })
  return b
}

ART['u1-tile'] = (o = {}) => {
  const mode = o.mode === 'drag' ? 'drag' : 'result'
  const X = 20
  const Y = 10
  const W = 600
  const H = 340
  let s = screen({ x: X, y: Y, w: W, h: H, r: 18, bezel: 8 })
  const ix = X + 8
  const iy = Y + 8
  const iw = W - 16
  const ih = H - 16
  s += menuBar({ x: ix, y: iy, w: iw, h: 22, app: mode === 'drag' ? 'Safari' : '메모', menus: ['파일', '편집', '보기'] })
  const top = iy + 26
  const half = (iw - 12) / 2
  if (mode === 'result') {
    s += macWindow({ x: ix + 4, y: top, w: half, h: ih - 30, title: '브라우저 (이 사이트)', bar: 26, titleSize: 12, body: browserBody })
    s += macWindow({ x: ix + 8 + half, y: top, w: half, h: ih - 30, title: '메모', bar: 26, titleSize: 12, body: notesBody })
    s += fitCombo(['fn', 'control', '←'], { x: ix + 4 + half / 2, y: Y + H + 14, maxW: half - 30, h: 46, pressed: true }).svg
    s += fitCombo(['fn', 'control', '→'], { x: ix + 8 + half * 1.5, y: Y + H + 14, maxW: half - 30, h: 46, pressed: true }).svg
    s += text('왼쪽 절반', { x: ix + 4 + half / 2, y: Y + H + 84, size: 17, weight: 800, fill: P.inkSoft })
    s += text('오른쪽 절반', { x: ix + 8 + half * 1.5, y: Y + H + 84, size: 17, weight: 800, fill: P.inkSoft })
    return svg({ w: 640, h: Y + H + 98, title: '창 나란히 놓기: 왼쪽 절반에는 브라우저(fn+control+←), 오른쪽 절반에는 메모 앱(fn+control+→)', body: s })
  }
  // drag: 왼쪽 가장자리로 끌기
  s += `<rect x="${ix + 6}" y="${top + 2}" width="${R(half)}" height="${ih - 34}" rx="12" fill="rgba(255,255,255,.32)" stroke="#fff" stroke-width="3" stroke-dasharray="10 7"/>`
  s += text('여기에 놓으면 절반!', { x: ix + 6 + half / 2 - 20, y: top + 170, size: 18, weight: 800, fill: '#fff', halo: 'rgba(31,35,48,.35)' })
  const wx = ix + 270
  const wy = top + 40
  s += macWindow({ x: wx, y: wy, w: 290, h: 190, title: '브라우저', bar: 26, titleSize: 12, body: browserBody })
  s += icon('pointer', { x: wx + 200, y: wy + 20, size: 26, color: P.ink })
  s += arrow({ from: [wx + 150, wy - 12], to: [ix + 22, wy - 12], color: P.warn, width: 4 })
  s += pill({ x: wx + 145, y: wy + 222, text: '제목 막대를 잡고 화면 끝까지!', size: 15, fill: '#fff', color: P.ink, lip: true })
  return svg({ w: 640, h: Y + H + 10, title: '창의 제목 막대를 잡고 화면 왼쪽 끝까지 끌면, 반투명한 칸이 보일 때 놓아 왼쪽 절반에 맞춰요', body: s })
}

ART['u1-tile-keys'] = (o = {}) => {
  const focus = o.highlight ?? null // 'left'|'right'|'fill'
  const kinds = [
    { id: 'left', key: '←', name: '왼쪽 절반' },
    { id: 'right', key: '→', name: '오른쪽 절반' },
    { id: 'fill', key: 'F', name: '화면 채우기' },
  ]
  const cw = 196
  const gap = 10
  let s = ''
  kinds.forEach((k, i) => {
    const x = 17 + i * (cw + gap)
    const on = focus === k.id
    s += card({ x, y: 10, w: cw, h: 300, r: 20, fill: on ? P.brandSoft : '#fff', stroke: on ? P.brand : P.line, sw: on ? 3 : 2, lip: 5 })
    const sx = x + 16
    const sy = 28
    const sw = cw - 32
    const sh = 112
    s += screen({ x: sx, y: sy, w: sw, h: sh, r: 12, tone: 'ocean', bezel: 6 })
    const ix = sx + 6
    const iy = sy + 6
    const iw = sw - 12
    const ih = sh - 12
    const wx = k.id === 'right' ? ix + iw / 2 + 2 : ix + 3
    const ww = k.id === 'fill' ? iw - 6 : iw / 2 - 5
    s += macWindow({ x: wx, y: iy + 3, w: ww, h: ih - 6, title: '', bar: 14, body: lines(8, 10, 4, ww - 30, { gap: 11, hgt: 5 }), shadow: false })
    s += capRow(['fn', '⌃', k.key], { x: x + cw / 2, y: 160, maxW: cw - 24, h: 46, pressed: on }).svg
    s += text('fn + control + ' + k.key, { x: x + cw / 2, y: 232, size: 15, weight: 700, fill: P.inkSoft })
    s += text(k.name, { x: x + cw / 2, y: 270, size: 21, weight: 800, fill: on ? P.brandDark : P.ink })
  })
  return svg({ w: 640, h: 320, title: '창 배치 단축키: fn+control+←는 왼쪽 절반, fn+control+→는 오른쪽 절반, fn+control+F는 화면 채우기', body: s })
}

ART['u1-undo'] = () => {
  const states = [
    { t: '나는 사과', n: 1 },
    { t: '나는 사과를 좋아', n: 2 },
    { t: '나는 사과를 좋아해요', n: 3 },
  ]
  const cw = 176
  const gap = 32
  const x0 = (640 - (cw * 3 + gap * 2)) / 2
  const y = 126
  let s = ''
  states.forEach((st, i) => {
    const x = x0 + i * (cw + gap)
    s += macWindow({ x, y, w: cw, h: 80, title: '', bar: 20, body: ({ w }) => text(st.t, { x: 12, y: 30, size: 16, weight: 700, anchor: 'start', valign: 'middle', maxWidth: w - 20 }), shadow: false })
  })
  const cx = (i) => x0 + i * (cw + gap) + cw / 2
  // 위: 실행 취소 (뒤로)
  s += arrow({ from: [cx(2) - 20, y - 14], to: [cx(1) + 20, y - 14], curve: 26, color: P.brand, width: 3.5 })
  s += arrow({ from: [cx(1) - 20, y - 14], to: [cx(0) + 20, y - 14], curve: 26, color: P.brand, width: 3.5 })
  const top = capRow(['⌘', 'Z'], { x: 250, y: 18, maxW: 140, h: 42, pressed: true })
  s += top.svg
  s += text('실행 취소: 한 걸음 뒤로', { x: 318, y: 40, size: 18, weight: 800, fill: P.brandDark, anchor: 'start', valign: 'middle' })
  // 아래: 실행 복귀 (앞으로)
  s += arrow({ from: [cx(0) + 20, y + 94], to: [cx(1) - 20, y + 94], curve: 26, color: P.ok, width: 3.5 })
  s += arrow({ from: [cx(1) + 20, y + 94], to: [cx(2) - 20, y + 94], curve: 26, color: P.ok, width: 3.5 })
  s += capRow(['⇧', '⌘', 'Z'], { x: 226, y: 262, maxW: 180, h: 42 }).svg
  s += text('실행 복귀: 다시 앞으로', { x: 318, y: 284, size: 18, weight: 800, fill: P.okDark, anchor: 'start', valign: 'middle' })
  return svg({ w: 640, h: 320, title: '⌘Z 실행 취소는 한 번 누를 때마다 한 걸음 뒤로, ⇧⌘Z 실행 복귀는 다시 한 걸음 앞으로 가요', body: s })
}

ART['u1-green-menu'] = () => {
  let s = ''
  const sh = softShadow({ dy: 10, blur: 12, opacity: 0.14 })
  s += `<defs>${sh.def}</defs><g filter="url(#${sh.id})"><rect x="20" y="20" width="320" height="300" rx="24" fill="#fff"/></g>`
  s += `<path d="M20 78V44Q20 20 44 20H340V78Z" fill="${P.windowBar}"/><path d="M20 78H340" stroke="${P.windowEdge}" stroke-width="1.5"/>`
  s += `<rect x="20" y="20" width="320" height="300" rx="24" fill="none" stroke="${P.windowEdge}" stroke-width="2"/>`
  s += lines(48, 104, 6, 240, { gap: 24, hgt: 10 })
  s += trafficLights({ x: 64, y: 49, r: 15, gap: 44, glyphs: true })
  s += `<circle cx="152" cy="49" r="22" fill="none" stroke="${P.brand}" stroke-width="3.5"/>`
  s += icon('pointer', { x: 166, y: 66, size: 30, color: P.ink })
  // 팝업 메뉴
  const mx = 190
  const my = 92
  const mw = 270
  const mh = 214
  s += `<g filter="url(#${sh.id})"><rect x="${mx}" y="${my}" width="${mw}" height="${mh}" rx="16" fill="#fff"/></g>`
  s += `<rect x="${mx}" y="${my}" width="${mw}" height="${mh}" rx="16" fill="none" stroke="${P.windowEdge}" stroke-width="1.5"/>`
  const tile = (x, y, kind, on) => {
    const w = 46
    const h = 34
    let t = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="6" fill="${on ? P.brandSoft : '#F4F5F8'}" stroke="${on ? P.brand : P.windowEdge}" stroke-width="${on ? 2.5 : 1.5}"/>`
    const f = on ? P.brand : '#9AA0AE'
    if (kind === 'left') t += `<rect x="${x + 4}" y="${y + 4}" width="${w / 2 - 6}" height="${h - 8}" rx="3" fill="${f}"/>`
    if (kind === 'right') t += `<rect x="${x + w / 2 + 2}" y="${y + 4}" width="${w / 2 - 6}" height="${h - 8}" rx="3" fill="${f}"/>`
    if (kind === 'top') t += `<rect x="${x + 4}" y="${y + 4}" width="${w - 8}" height="${h / 2 - 6}" rx="3" fill="${f}"/>`
    if (kind === 'bottom') t += `<rect x="${x + 4}" y="${y + h / 2 + 2}" width="${w - 8}" height="${h / 2 - 6}" rx="3" fill="${f}"/>`
    if (kind === 'full') t += `<rect x="${x + 4}" y="${y + 4}" width="${w - 8}" height="${h - 8}" rx="3" fill="${f}"/>`
    if (kind === 'lr') t += `<rect x="${x + 4}" y="${y + 4}" width="${w / 2 - 6}" height="${h - 8}" rx="3" fill="${f}"/><rect x="${x + w / 2 + 2}" y="${y + 4}" width="${w / 2 - 6}" height="${h - 8}" rx="3" fill="${shade(f, 0.35)}"/>`
    return t
  }
  s += text('전체 화면', { x: mx + 18, y: my + 26, size: 14, weight: 700, fill: P.inkSoft, anchor: 'start', valign: 'middle' })
  s += tile(mx + 18, my + 42, 'full', false) + tile(mx + 74, my + 42, 'lr', false)
  s += `<path d="M${mx + 14} ${my + 92}H${mx + mw - 14}" stroke="${P.windowEdge}"/>`
  s += text('이동 및 크기 조절', { x: mx + 18, y: my + 112, size: 15, weight: 800, anchor: 'start', valign: 'middle' })
  ;['left', 'right', 'top', 'bottom'].forEach((k, i) => { s += tile(mx + 18 + i * 60, my + 130, k, k === 'left') })
  s += icon('pointer', { x: mx + 52, y: my + 162, size: 24, color: P.ink })
  s += text('왼쪽 절반을 눌러요', { x: mx + mw / 2, y: my + 192, size: 14, weight: 700, fill: P.brandDark })
  s += text('초록 버튼에', { x: 552, y: 120, size: 18, weight: 800 })
  s += text('포인터를 올려', { x: 552, y: 146, size: 18, weight: 800 })
  s += text('잠깐 기다려요', { x: 552, y: 172, size: 18, weight: 800 })
  s += text('(누르지 말고!)', { x: 552, y: 202, size: 15, weight: 700, fill: P.inkSoft })
  s += text('macOS 버전마다 모양이 조금 달라요', { x: 320, y: 340, size: 14, weight: 600, fill: P.inkFaint })
  return svg({ w: 640, h: 352, title: '초록 버튼 위에 포인터를 올려 두면 메뉴가 나와요. 이동 및 크기 조절에서 왼쪽 절반 그림을 눌러요', body: s })
}

// ───────────────────────────── u1-pilot ─────────────────────────────

ART['u1-pilot'] = () => {
  let s = ''
  const cx = 320
  const cy = 150
  // 리본 + 메달
  s += `<path d="M${cx - 44} ${cy + 60}L${cx - 66} ${cy + 150}L${cx - 30} ${cy + 132}L${cx - 12} ${cy + 164}L${cx + 4} ${cy + 70}Z" fill="${P.brand}"/>`
  s += `<path d="M${cx + 44} ${cy + 60}L${cx + 66} ${cy + 150}L${cx + 30} ${cy + 132}L${cx + 12} ${cy + 164}L${cx - 4} ${cy + 70}Z" fill="${P.brandDark}"/>`
  s += `<circle cx="${cx}" cy="${cy + 4}" r="88" fill="${shade(P.sun, -0.25)}"/>`
  s += `<circle cx="${cx}" cy="${cy}" r="88" fill="${P.sun}"/>`
  s += `<circle cx="${cx}" cy="${cy}" r="70" fill="#fff" opacity=".55"/>`
  s += icon('star', { x: cx, y: cy - 18, size: 64, color: '#fff' })
  s += icon('star', { x: cx, y: cy - 18, size: 52, color: shade(P.sun, -0.15) })
  s += text('맥북 조종사', { x: cx, y: cy + 38, size: 22, weight: 800, fill: shade(P.sun, -0.65) })
  // 둘레의 도구들
  s += keycap({ x: 70, y: 50, w: 84, h: 78, symbol: '⌘', label: 'command', layout: 'mod', pressed: true })
  s += trackpad({ x: 50, y: 168, w: 136, h: 92 })
  s += hand({ x: 118, y: 206, fingers: 2, motion: 'up', scale: 0.4 })
  s += `<rect x="470" y="56" width="120" height="54" rx="14" fill="#fff" stroke="${P.line}" stroke-width="2"/>`
  s += trafficLights({ x: 494, y: 83, r: 10, gap: 36, glyphs: true })
  s += appIcon({ x: 530, y: 200, size: 70, kind: 'spotlight' })
  s += sparkle({ x: 210, y: 60, size: 20 })
  s += sparkle({ x: 430, y: 48, size: 16 })
  s += sparkle({ x: 446, y: 268, size: 14 })
  s += mascot({ x: 448, y: 334, size: 78, mood: 'cheer' })
  s += mascot({ x: 190, y: 334, size: 60, mood: 'happy' })
  return svg({ w: 640, h: 340, title: '맥북 조종사 배지와 깜빡이: 키보드, 트랙패드, 창 버튼, Spotlight를 모두 다룰 수 있어요', body: s })
}

export default ART
