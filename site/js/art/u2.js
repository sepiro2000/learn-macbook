// 유닛 2 전용 그림 — '파일과 폴더 마을' (files). 이름은 모두 'u2-'로 시작해요. kit.js 부품으로 그려요 — 안내: docs/ART.md
//
//   u2-basket-vs-rooms  한 바구니에 몽땅 vs 폴더(방)로 정리 (mode: 'both'·'basket')
//   u2-name-parts       파일 이름 = 이름 + 점 + 확장자 (name: '고양이.jpg')
//   u2-ext-apps         확장자를 보고 앱을 골라요 (.txt → 텍스트 편집기, .jpg·.pdf → 미리보기, .html → Safari)
//   u2-hidden-ext       확장자 숨김(처음 설정) vs 확장자 보기
//   u2-finder-settings  Finder > 설정… > 고급 > '모든 파일 확장자 보기'
//   u2-nesting          폴더 안의 폴더 안의 파일 (방 안의 서랍)
//   u2-same-name        같은 방에 같은 이름은 안 돼요 (mode: 'rule'·'twins')
//   u2-finder-parts     Finder 창의 부분 이름 (highlight: 'sidebar'·'nav'·'title'·'items'·'pathbar')
//   u2-rename           이름 바꾸기: 클릭 → return → 새 이름 → return
//   u2-good-names       알아보기 어려운 이름 vs 좋은 이름
//   u2-move-vs-copy     옮기기(끌어다 놓기) vs 복사(option 끌기·⌘D) (mode: 'move'·'copy')
//   u2-trash-cycle      휴지통으로 이동 → 되돌려 놓기 / 휴지통 비우기 (highlight: 'trash'·'putback'·'empty')
//   u2-get-info         정보 가져오기(⌘I) 창 = 메타데이터 (name, kind, size, where, created, modified, ext, highlight, say)
//   u2-photo-meta       사진 속에 숨은 정보(날짜·카메라·위치)
//   u2-folder-custom    폴더 사용자화(색·기호) 견본
//   u2-messy-desktop    어지러운 데스크탑 → 정리된 데스크탑 (state: 'before'·'after')

import {
  PALETTE as P, R, uid, esc, shade, mix, alpha, textWidth, wrapText, text, textLines, svg, pill, callout, arrow, icon,
  folderIcon, fileIcon, itemIcon, appIcon, macWindow, finderWindow, keycap, comboKeys, speechBubble, card, mascot,
  sparkle, groundShadow, wallpaper, menuBar, fileType, numberBubble,
} from './kit.js'

const ART = {}
const UNIT = '#F5A623' // 유닛 2 색
const GOOD = P.ok
const BAD = P.bad

/** 동그라미 안 ✓ 또는 ✕ 표시. x,y = 가운데 */
function mark(ok, x, y, r = 16) {
  const c = ok ? GOOD : BAD
  return `<circle cx="${R(x)}" cy="${R(y)}" r="${r}" fill="${c}" stroke="#fff" stroke-width="3"/>` +
    icon(ok ? 'check' : 'cross', { x, y, size: r * 1.25, color: '#fff', sw: 3.4 })
}

/** 지도 핀 모양. x,y = 핀 끝(아래) */
function pin(x, y, size = 30, color = BAD) {
  const k = size / 30
  return `<g transform="translate(${R(x)} ${R(y)}) scale(${R(k * 1000) / 1000})"><path d="M0 0C-4 -9 -12 -15 -12 -23A12 12 0 0 1 12 -23C12 -15 4 -9 0 0Z" fill="${color}" stroke="${shade(color, -0.25)}" stroke-width="2"/><circle cx="0" cy="-23" r="4.6" fill="#fff"/></g>`
}

/** 체크 상자. x,y = 왼쪽 위 */
function checkbox(x, y, on = true, size = 22) {
  return `<rect x="${R(x)}" y="${R(y)}" width="${size}" height="${size}" rx="5" fill="${on ? P.macBlue : '#fff'}" stroke="${on ? shade(P.macBlue, -0.2) : P.aluEdge}" stroke-width="2"/>` +
    (on ? icon('check', { x: x + size / 2, y: y + size / 2, size: size * 0.8, color: '#fff', sw: 3.4 }) : '')
}

// ───────────────────────────── u2-basket-vs-rooms ─────────────────────────────

function basket(cx, base, { items = [], tumble = true } = {}) {
  const topW = 230
  const botW = 186
  const hgt = 116
  const top = base - hgt
  let s = groundShadow({ x: cx, y: base + 6, w: topW * 0.95, h: 10 })
  // 바구니 속 물건 (가장자리 위로 삐죽)
  const spots = [[-78, -26, -18], [-36, -50, -6], [8, -60, 10], [52, -44, 16], [84, -22, 24], [-56, -6, 8], [26, -10, -12]]
  items.forEach((name, i) => {
    const [dx, dy, rot] = spots[i % spots.length]
    s += `<g transform="rotate(${rot} ${R(cx + dx)} ${R(top + dy)})">${fileIcon({ ext: name, x: cx + dx, y: top + dy, size: 60 })}</g>`
  })
  // 바구니 몸통(앞면)
  const body = `M${R(cx - topW / 2)} ${R(top + 8)}H${R(cx + topW / 2)}L${R(cx + botW / 2)} ${R(base - 10)}Q${R(cx + botW / 2 - 2)} ${R(base)} ${R(cx + botW / 2 - 14)} ${R(base)}H${R(cx - botW / 2 + 14)}Q${R(cx - botW / 2 + 2)} ${R(base)} ${R(cx - botW / 2)} ${R(base - 10)}Z`
  const cid = uid('bk')
  s += `<defs><clipPath id="${cid}"><path d="${body}"/></clipPath></defs>`
  s += `<path d="${body}" fill="${P.wood}"/>`
  let weave = ''
  for (let yy = top + 26; yy < base; yy += 18) weave += `<path d="M${R(cx - topW / 2)} ${R(yy)}H${R(cx + topW / 2)}" stroke="${P.woodDark}" stroke-width="3" opacity=".55"/>`
  for (let xx = cx - topW / 2 + 22; xx < cx + topW / 2; xx += 26) weave += `<path d="M${R(xx)} ${R(top)}L${R(cx + (xx - cx) * (botW / topW))} ${R(base)}" stroke="${shade(P.wood, 0.25)}" stroke-width="5" opacity=".7"/>`
  s += `<g clip-path="url(#${cid})">${weave}</g>`
  s += `<path d="${body}" fill="none" stroke="${P.woodDark}" stroke-width="3" stroke-linejoin="round"/>`
  s += `<rect x="${R(cx - topW / 2 - 8)}" y="${R(top)}" width="${topW + 16}" height="18" rx="9" fill="${shade(P.wood, -0.12)}" stroke="${P.woodDark}" stroke-width="3"/>`
  // 손잡이 구멍
  s += `<rect x="${R(cx - 22)}" y="${R(top + 30)}" width="44" height="12" rx="6" fill="${P.woodDark}"/>`
  if (tumble) {
    // 밖으로 떨어진 것 하나
    s += `<g transform="rotate(-24 ${R(cx + topW / 2 + 14)} ${R(base - 18)})">${fileIcon({ x: cx + topW / 2 + 14, y: base - 18, size: 40, ext: 'pdf' })}</g>`
  }
  return s
}

ART['u2-basket-vs-rooms'] = (o = {}) => {
  const mode = o.mode === 'basket' ? 'basket' : 'both'
  const things = ['숙제.txt', '고양이.jpg', '노래.mp3', '영상.mp4', '그림.png', '일기.txt', '안내문.pdf']
  let s = ''
  if (mode === 'basket') {
    s += pill({ x: 320, y: 30, text: '한 바구니에 몽땅 넣으면?', size: 19, fill: UNIT, color: '#fff', lip: true })
    s += basket(300, 310, { items: things })
    s += mascot({ x: 530, y: 318, size: 92, mood: 'think' })
    s += speechBubble({ x: 430, y: 92, w: 196, text: '숙제 파일이 어디 있지…?', tail: 'bottom', tailAt: 0.62, size: 17 })
    return svg({ w: 640, h: 340, title: '파일을 바구니 하나에 몽땅 넣으면 찾기 어려워요. 깜빡이가 숙제 파일을 찾고 있어요', body: s })
  }
  // 왼쪽: 바구니
  s += pill({ x: 160, y: 28, text: '한 바구니에 몽땅', size: 17, fill: '#fff', color: P.badDark, stroke: BAD, lip: true })
  s += basket(150, 300, { items: things.slice(0, 6), tumble: false })
  s += mascot({ x: 52, y: 336, size: 52, mood: 'think' })
  s += speechBubble({ x: 84, y: 312, w: 170, text: '숙제가 어디 있지?', tail: 'left', size: 14 })
  // 가운데 화살표
  s += arrow({ from: [300, 190], to: [352, 190], color: P.inkSoft, width: 4 })
  // 오른쪽: 폴더(방)로 정리
  s += pill({ x: 492, y: 28, text: '폴더로 정리', size: 17, fill: '#fff', color: P.okDark, stroke: GOOD, lip: true })
  s += card({ x: 368, y: 56, w: 254, h: 262, r: 20, fill: '#fff', stroke: P.line, lip: 5 })
  const rows = [
    { label: '사진', items: ['고양이.jpg', '그림.png'] },
    { label: '숙제', items: ['숙제.txt', '일기.txt'] },
    { label: '노래', items: ['노래.mp3'] },
  ]
  rows.forEach((r, i) => {
    const y = 104 + i * 76
    s += folderIcon({ x: 412, y, size: 54, label: r.label, labelSize: 14 })
    r.items.forEach((name, j) => { s += fileIcon({ x: 486 + j * 64, y: y - 2, size: 40, ext: name, label: name, labelSize: 12.5, labelMax: 62 }) })
    if (i < rows.length - 1) s += `<path d="M384 ${y + 40}H606" stroke="${P.line}" stroke-width="2"/>`
  })
  s += speechBubble({ x: 410, y: 326, w: 150, text: '바로 찾았다!', tail: 'right', size: 14 })
  s += mascot({ x: 596, y: 362, size: 52, mood: 'cheer' })
  return svg({ w: 640, h: 366, title: '바구니 하나에 몽땅 넣은 파일과, 사진·숙제·노래 폴더로 나눠 정리한 파일 비교', body: s })
}

// ───────────────────────────── u2-name-parts ─────────────────────────────

ART['u2-name-parts'] = (o = {}) => {
  const name = String(o.name ?? '고양이.jpg')
  const i = name.lastIndexOf('.')
  const base = i > 0 ? name.slice(0, i) : name
  const ext = i > 0 ? name.slice(i + 1) : ''
  const ft = fileType(ext)
  let s = ''
  s += fileIcon({ x: 104, y: 132, size: 150, ext })
  s += text(name, { x: 104, y: 252, size: 18, weight: 800, maxWidth: 190 })
  // 이름 조각
  const size = 40
  const wBase = textWidth(base, size, { weight: 800 }) + 36
  const wDot = 30
  const wExt = textWidth(ext, size, { weight: 800, mono: true }) + 36
  let x = 232
  const y = 92
  const hh = 66
  s += text('이름 . 확장자', { x: 232 + (wBase + wDot + wExt + 8) / 2, y: 40, size: 22, weight: 800, fill: P.inkSoft, mono: true })
  s += `<rect x="${R(x)}" y="${y + 5}" width="${R(wBase)}" height="${hh}" rx="16" fill="${P.shadow}"/>`
  s += `<rect x="${R(x)}" y="${y}" width="${R(wBase)}" height="${hh}" rx="16" fill="${P.infoSoft}" stroke="${P.info}" stroke-width="3"/>`
  s += text(base, { x: x + wBase / 2, y: y + hh / 2, size, weight: 800, valign: 'middle' })
  const cBase = x + wBase / 2
  x += wBase + 4
  s += `<circle cx="${R(x + wDot / 2)}" cy="${y + hh - 14}" r="7" fill="${P.ink}"/>`
  const cDot = x + wDot / 2
  x += wDot + 4
  s += `<rect x="${R(x)}" y="${y + 5}" width="${R(wExt)}" height="${hh}" rx="16" fill="${P.shadow}"/>`
  s += `<rect x="${R(x)}" y="${y}" width="${R(wExt)}" height="${hh}" rx="16" fill="${mix(ft.color, '#FFFFFF', 0.85)}" stroke="${ft.color}" stroke-width="3"/>`
  s += text(ext, { x: x + wExt / 2, y: y + hh / 2, size, weight: 800, valign: 'middle', mono: true, fill: shade(ft.color, -0.25) })
  const cExt = x + wExt / 2
  // 이름표
  const ly = 214
  s += arrow({ from: [cBase, ly - 26], to: [cBase, y + hh + 10], color: P.info, width: 3 })
  s += pill({ x: cBase, y: ly, text: '이름', size: 18, fill: P.info, color: '#fff' })
  s += arrow({ from: [cDot, ly - 26], to: [cDot, y + hh + 2], color: P.inkSoft, width: 3 })
  s += text('점', { x: cDot, y: ly + 6, size: 16, weight: 800, fill: P.inkSoft })
  s += arrow({ from: [cExt, ly - 26], to: [cExt, y + hh + 10], color: ft.color, width: 3 })
  s += pill({ x: cExt, y: ly, text: '확장자', size: 18, fill: ft.color, color: '#fff' })
  s += text(`= ${ft.ko} 파일이라는 표시`, { x: Math.min(cExt, 520), y: ly + 44, size: 16, weight: 800, fill: shade(ft.color, -0.25), maxWidth: 230 })
  return svg({ w: 640, h: 300, title: `파일 이름 '${name}'은 이름 '${base}', 점, 확장자 '${ext}'로 나뉘어요. 확장자는 ${ft.ko} 파일이라는 표시예요`, body: s })
}

// ───────────────────────────── u2-ext-apps ─────────────────────────────

ART['u2-ext-apps'] = () => {
  const files = [
    { name: '메모.txt', app: 0 },
    { name: '고양이.jpg', app: 1 },
    { name: '안내문.pdf', app: 1 },
    { name: '홈페이지.html', app: 2 },
  ]
  const apps = [
    { kind: 'textedit', label: '텍스트 편집기', y: 92 },
    { kind: 'preview', label: '미리보기', y: 214 },
    { kind: 'safari', label: 'Safari', y: 336 },
  ]
  let s = ''
  s += text('파일', { x: 96, y: 30, size: 17, weight: 800, fill: P.inkSoft })
  s += text('열리는 앱', { x: 524, y: 30, size: 17, weight: 800, fill: P.inkSoft })
  apps.forEach((a) => {
    s += card({ x: 450, y: a.y - 48, w: 164, h: 104, r: 18, fill: '#fff', stroke: P.line, lip: 4 })
    s += appIcon({ x: 532, y: a.y - 8, size: 54, kind: a.kind })
    s += text(a.label, { x: 532, y: a.y + 38, size: 16, weight: 800, maxWidth: 150 })
  })
  files.forEach((f, i) => {
    const y = 74 + i * 92
    const ft = fileType(f.name)
    s += fileIcon({ x: 60, y, size: 56, ext: f.name })
    const dot = f.name.lastIndexOf('.')
    const base = f.name.slice(0, dot)
    const ext = f.name.slice(dot)
    s += `<text x="98" y="${y + 6}" font-size="17" font-weight="700" fill="${P.ink}">${esc(base)}<tspan font-weight="900" fill="${shade(ft.color, -0.15)}">${esc(ext)}</tspan></text>`
    const end = 104 + textWidth(base, 17) + textWidth(ext, 17, { weight: 900 }) + 10
    const a = apps[f.app]
    s += arrow({ from: [end, y], to: [444, a.y], color: alpha(ft.color, 0.9), width: 3, curve: (a.y - y) * 0.12 })
  })
  return svg({ w: 640, h: 400, title: '확장자를 보고 앱을 골라요: .txt는 텍스트 편집기, .jpg와 .pdf는 미리보기, .html은 Safari', body: s })
}

// ───────────────────────────── u2-hidden-ext ─────────────────────────────

ART['u2-hidden-ext'] = () => {
  const items = ['고양이.jpg', '고양이.txt', '숙제.pdf']
  let s = ''
  const panel = (x, title, show, tone) => {
    let p = card({ x, y: 54, w: 278, h: 210, r: 18, fill: '#fff', stroke: tone, sw: 2.5, lip: 5 })
    p += `<rect x="${x + 2}" y="56" width="274" height="36" rx="16" fill="${mix(tone, '#FFFFFF', 0.85)}"/>`
    p += text(title, { x: x + 139, y: 75, size: 16, weight: 800, valign: 'middle', fill: shade(tone, -0.3) })
    items.forEach((n, i) => {
      const label = show ? n : n.slice(0, n.lastIndexOf('.'))
      p += fileIcon({ x: x + 50 + i * 89, y: 150, size: 62, ext: n, label, labelSize: 15, labelMax: 86, showExt: show })
    })
    return p
  }
  s += panel(18, '처음 설정: 확장자 숨김', false, P.inkFaint)
  s += panel(344, '모든 파일 확장자 보기', true, GOOD)
  s += arrow({ from: [302, 160], to: [338, 160], color: P.inkSoft, width: 3.5 })
  s += mascot({ x: 60, y: 334, size: 58, mood: 'think' })
  s += speechBubble({ x: 98, y: 268, w: 220, text: '고양이가 둘? 어느 게 사진이지?', tail: 'left', size: 15 })
  s += mascot({ x: 584, y: 334, size: 58, mood: 'happy' })
  s += speechBubble({ x: 344, y: 268, w: 200, text: '.jpg가 사진이구나!', tail: 'right', size: 15 })
  return svg({ w: 640, h: 340, title: '확장자를 숨기면 고양이.jpg와 고양이.txt가 둘 다 고양이로 보여요. 확장자를 보이게 하면 구별돼요', body: s })
}

// ───────────────────────────── u2-finder-settings ─────────────────────────────

ART['u2-finder-settings'] = () => {
  let s = ''
  // 메뉴 길 안내
  const steps = ['Finder', '설정…', '고급']
  let x = 26
  steps.forEach((t, i) => {
    const w = pill.measure({ text: t, size: 16 }).w
    s += pill({ x: x + w / 2, y: 28, text: t, size: 16, fill: i === 2 ? P.brand : '#fff', color: i === 2 ? '#fff' : P.ink, stroke: i === 2 ? null : P.lineStrong, lip: true })
    x += w
    if (i < steps.length - 1) {
      s += icon('chevron-right', { x: x + 14, y: 28, size: 18, color: P.inkSoft, sw: 3 })
      x += 28
    }
  })
  s += text('(단축키 ⌘ + ,)', { x: x + 12, y: 28, size: 15, weight: 700, fill: P.inkSoft, anchor: 'start', valign: 'middle' })
  // 설정 창
  const wx = 60
  const wy = 58
  const ww = 520
  const wh = 290
  const tabs = [
    { label: '일반', glyph: 'gear' },
    { label: '태그', glyph: 'tag' },
    { label: '사이드바', glyph: 'sidebar' },
    { label: '고급', glyph: 'gear', on: true },
  ]
  const body = ({ w }) => {
    let b = `<rect x="0" y="0" width="${w}" height="70" fill="${P.windowBar}"/><path d="M0 70H${w}" stroke="${P.windowEdge}"/>`
    const tw = 92
    const t0 = w / 2 - (tabs.length * tw) / 2
    tabs.forEach((t, i) => {
      const cx = t0 + tw * (i + 0.5)
      if (t.on) b += `<rect x="${R(cx - tw / 2 + 6)}" y="6" width="${tw - 12}" height="58" rx="10" fill="${alpha(P.ink, 0.08)}"/>`
      const col = t.on ? P.macBlue : P.inkSoft
      if (t.glyph === 'tag') b += `<path d="M${R(cx - 11)} 18H${R(cx + 3)}L${R(cx + 12)} 27L${R(cx + 3)} 36H${R(cx - 11)}Z" fill="none" stroke="${col}" stroke-width="2.4" stroke-linejoin="round"/><circle cx="${R(cx - 4)}" cy="27" r="2.4" fill="${col}"/>`
      else if (t.glyph === 'sidebar') b += `<rect x="${R(cx - 12)}" y="17" width="24" height="20" rx="4" fill="none" stroke="${col}" stroke-width="2.4"/><path d="M${R(cx - 4)} 17V37" stroke="${col}" stroke-width="2.4"/>`
      else b += icon(t.glyph, { x: cx, y: 27, size: 26, color: col, sw: 2 })
      b += text(t.label, { x: cx, y: 54, size: 13.5, weight: t.on ? 800 : 600, fill: t.on ? P.ink : P.inkSoft })
    })
    // 첫 줄: 진짜 항목 (Apple 한국어 문서 표기)
    const rx = 70
    b += `<rect x="${rx - 16}" y="88" width="${w - 2 * (rx - 16)}" height="46" rx="12" fill="${alpha(P.brand, 0.1)}" stroke="${P.brand}" stroke-width="3"/>`
    b += checkbox(rx, 100, true, 22)
    b += text('모든 파일 확장자 보기', { x: rx + 36, y: 111, size: 19, weight: 800, anchor: 'start', valign: 'middle' })
    // 나머지 줄은 흐리게(글자 없이)
    for (let i = 0; i < 4; i++) {
      const yy = 154 + i * 26
      b += checkbox(rx, yy, i === 1, 18)
      b += `<rect x="${rx + 30}" y="${yy + 5}" width="${[210, 250, 180, 230][i]}" height="9" rx="4.5" fill="${P.paperLine}"/>`
    }
    return b
  }
  s += macWindow({ x: wx, y: wy, w: ww, h: wh, title: '고급', body, bar: 32 })
  // 포인터
  s += `<g transform="translate(${wx + 81 + 14} ${wy + 32 + 111 + 20}) scale(1.6)">${icon('pointer', { x: 0, y: 0, size: 24, color: P.ink })}</g>`
  return svg({ w: 640, h: 360, title: "Finder 메뉴의 설정… 에서 고급을 누르고 '모든 파일 확장자 보기'에 체크해요", body: s })
}

// ───────────────────────────── u2-nesting ─────────────────────────────

/** 폴더 모양 틀(탭 + 몸통). x,y = 왼쪽 위(탭 위) */
function folderFrame(x, y, w, h, color, label) {
  const tabW = Math.min(150, textWidth(label, 17, { weight: 800 }) + 64)
  let s = `<path d="M${R(x)} ${R(y + 12)}Q${R(x)} ${R(y)} ${R(x + 12)} ${R(y)}H${R(x + tabW - 16)}Q${R(x + tabW - 8)} ${R(y)} ${R(x + tabW - 4)} ${R(y + 6)}L${R(x + tabW + 6)} ${R(y + 18)}H${R(x + w - 12)}Q${R(x + w)} ${R(y + 18)} ${R(x + w)} ${R(y + 30)}V${R(y + h - 12)}Q${R(x + w)} ${R(y + h)} ${R(x + w - 12)} ${R(y + h)}H${R(x + 12)}Q${R(x)} ${R(y + h)} ${R(x)} ${R(y + h - 12)}Z" fill="${mix(color, '#FFFFFF', 0.82)}" stroke="${color}" stroke-width="3" stroke-linejoin="round"/>`
  s += icon('folder', { x: x + 22, y: y + 15, size: 19, color: shade(color, -0.2), sw: 2.4 })
  s += text(label, { x: x + 38, y: y + 15, size: 17, weight: 800, anchor: 'start', valign: 'middle', fill: shade(color, -0.35) })
  return s
}

ART['u2-nesting'] = () => {
  const levels = [
    { label: '문서', color: '#2D9CDB' },
    { label: '학교', color: '#13A8A0' },
    { label: '6학년', color: '#1FB57A' },
    { label: '과학', color: '#F5A623' },
  ]
  let s = ''
  let x = 18
  let y = 16
  let w = 604
  let h = 318
  levels.forEach((L, i) => {
    s += folderFrame(x, y, w, h, L.color, L.label)
    // 그 방에 있는 다른 물건(옆에 조금)
    if (i === 0) s += fileIcon({ x: x + w - 50, y: y + 74, size: 42, ext: 'txt', label: '일기.txt', labelSize: 13 })
    if (i === 1) s += fileIcon({ x: x + w - 46, y: y + 72, size: 40, ext: 'txt', label: '시간표.txt', labelSize: 13 })
    if (i === 2) s += folderIcon({ x: x + w - 44, y: y + 70, size: 40, label: '수학', labelSize: 13 })
    x += 28
    y += 46
    w -= 120
    h -= 72
  })
  // 가장 안쪽: 파일
  s += fileIcon({ x: x + w / 2 + 30, y: y + 8, size: 56, ext: 'txt', label: '실험보고서.txt', labelSize: 15, highlight: true })
  s += mascot({ x: x + w / 2 - 50, y: y + 54, size: 46, mood: 'wow' })
  return svg({ w: 640, h: 340, title: '문서 폴더 안에 학교 폴더, 그 안에 6학년 폴더, 그 안에 과학 폴더, 그 안에 실험보고서.txt 파일이 있어요', body: s })
}

// ───────────────────────────── u2-same-name ─────────────────────────────

ART['u2-same-name'] = (o = {}) => {
  const twins = o.mode === 'twins'
  let s = ''
  if (twins) {
    s += pill({ x: 320, y: 28, text: '이름은 같아도 서로 다른 파일', size: 18, fill: UNIT, color: '#fff', lip: true })
    const box = (x, label, lines) => {
      let b = card({ x, y: 60, w: 270, h: 236, r: 18, fill: '#fff', stroke: P.line, lip: 5 })
      b += folderIcon({ x: x + 135, y: 104, size: 58, label, labelSize: 16 })
      b += fileIcon({ x: x + 70, y: 214, size: 60, ext: 'txt', label: '일기.txt', labelSize: 15 })
      b += `<rect x="${x + 116}" y="178" width="136" height="74" rx="10" fill="${P.windowBar}" stroke="${P.line}" stroke-width="2"/>`
      b += textLines(lines, { x: x + 126, y: 202, size: 14, weight: 700, anchor: 'start', fill: P.inkSoft, lineHeight: 1.45 })
      return b
    }
    s += box(30, '데스크탑', ['월요일 맑음', '줄넘기 100번!'])
    s += box(340, '백업', ['월요일 맑음', '(고치기 전 그대로)'])
    s += text('≠', { x: 320, y: 214, size: 44, weight: 900, fill: P.inkSoft, valign: 'middle' })
    return svg({ w: 640, h: 312, title: '데스크탑 폴더와 백업 폴더에 같은 이름의 일기.txt가 있지만 내용이 다른, 서로 다른 파일이에요', body: s })
  }
  // 규칙: 같은 방 ✕ / 다른 방 ✓
  s += card({ x: 16, y: 16, w: 292, h: 300, r: 20, fill: '#fff', stroke: BAD, sw: 2.5, lip: 5 })
  s += text('같은 폴더 안', { x: 162, y: 44, size: 18, weight: 800, fill: P.badDark })
  s += folderFrame(36, 66, 252, 184, '#2D9CDB', '수학')
  s += fileIcon({ x: 110, y: 168, size: 62, ext: 'txt', label: '숙제.txt', labelSize: 15 })
  s += fileIcon({ x: 214, y: 168, size: 62, ext: 'txt', label: '숙제.txt', labelSize: 15, highlight: BAD })
  s += mark(false, 262, 126, 17)
  s += text('같은 이름은 안 돼요', { x: 162, y: 286, size: 17, weight: 800, fill: P.badDark })
  s += card({ x: 332, y: 16, w: 292, h: 300, r: 20, fill: '#fff', stroke: GOOD, sw: 2.5, lip: 5 })
  s += text('다른 폴더라면', { x: 478, y: 44, size: 18, weight: 800, fill: P.okDark })
  s += folderFrame(346, 66, 128, 184, '#13A8A0', '국어')
  s += folderFrame(482, 66, 128, 184, '#2D9CDB', '수학')
  s += fileIcon({ x: 410, y: 168, size: 58, ext: 'txt', label: '숙제.txt', labelSize: 14 })
  s += fileIcon({ x: 546, y: 168, size: 58, ext: 'txt', label: '숙제.txt', labelSize: 14 })
  s += mark(true, 588, 126, 17)
  s += text('괜찮아요', { x: 478, y: 286, size: 17, weight: 800, fill: P.okDark })
  return svg({ w: 640, h: 330, title: '한 폴더 안에는 같은 이름의 파일을 둘 수 없어요. 국어 폴더와 수학 폴더처럼 다른 폴더라면 같은 이름도 괜찮아요', body: s })
}

// ───────────────────────────── u2-finder-parts ─────────────────────────────

ART['u2-finder-parts'] = (o = {}) => {
  const hl = o.highlight ?? null
  const X = 20
  const Y = 56
  const W = 600
  const H = 300
  const sidebar = ['데스크탑', '문서', '다운로드', '응용 프로그램']
  const items = [{ name: '학교', kind: 'folder' }, { name: '숙제.txt' }, { name: '발표.pdf' }, { name: '여행.jpg' }, { name: '게임', kind: 'folder' }, { name: '일기.txt' }]
  let s = finderWindow({ x: X, y: Y, w: W, h: H, title: '문서', sidebar, items, pathbar: ['Macintosh HD', '사용자', 'me', '문서'], iconSize: 50 })
  const sbW = Math.max(118, Math.min(168, W * 0.27))
  const tx = X + sbW
  const ring = (x, y, w, h) => `<rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" rx="10" fill="${alpha(P.brand, 0.1)}" stroke="${P.brand}" stroke-width="3.5"/>`
  const parts = {
    sidebar: { text: '사이드바', at: [X + 50, Y + 236], pos: [84, 388], box: [X + 4, Y + 54, sbW - 8, 124] },
    nav: { text: '뒤로 · 앞으로', at: [tx + 31, Y + 14], pos: [262, 26], box: [tx + 6, Y + 8, 50, 30] },
    title: { text: '지금 있는 폴더', at: [tx + 112, Y + 21], pos: [452, 26], box: [tx + 56, Y + 8, 64, 30] },
    // 글자 위에 점이 얹히지 않게: 아이콘 보기는 빈 칸 안에, 경로 막대는 오른쪽 빈 끝을 가리켜요
    items: { text: '안에 든 것 (아이콘 보기)', at: [tx + 200, Y + 186], pos: [tx + 318, Y + 236], box: [tx + 8, Y + 50, W - sbW - 16, H - 50 - 34] },
    pathbar: { text: '경로 막대', at: [X + W - 46, Y + H - 15], pos: [548, 388], box: [tx + 2, Y + H - 30, W - sbW - 4, 28] },
  }
  if (hl && parts[hl]) s += ring(...parts[hl].box)
  for (const [k, p] of Object.entries(parts)) s += callout({ x: p.pos[0], y: p.pos[1], text: p.text, to: p.at, active: k === hl, size: 15 })
  const names = { sidebar: '사이드바', nav: '뒤로·앞으로 버튼', title: '지금 있는 폴더 이름', items: '폴더 안 내용', pathbar: '경로 막대' }
  return svg({ w: 640, h: 414, title: `Finder 창의 부분: 사이드바, 뒤로·앞으로, 지금 있는 폴더, 아이콘 보기, 경로 막대${hl && names[hl] ? ` — ${names[hl]} 강조` : ''}`, body: s })
}

// ───────────────────────────── u2-rename ─────────────────────────────

ART['u2-rename'] = (o = {}) => {
  const from = String(o.from ?? '그림1.png')
  const to = String(o.to ?? '화산 사진')
  const dot = from.lastIndexOf('.')
  const base = dot > 0 ? from.slice(0, dot) : from
  const ext = dot > 0 ? from.slice(dot) : ''
  let s = ''
  const colW = 204
  const head = (i, label) => {
    const cx = 18 + colW * i + colW / 2
    s += card({ x: 18 + colW * i + 4, y: 14, w: colW - 8, h: 262, r: 18, fill: '#fff', stroke: P.line, lip: 4 })
    s += numberBubble({ x: cx - textWidth(label, 16, { weight: 800 }) / 2 - 18, y: 44, n: i + 1, r: 13, color: UNIT })
    s += text(label, { x: cx + 10, y: 44, size: 16, weight: 800, valign: 'middle' })
    return cx
  }
  // 1) 클릭해서 고르기
  let cx = head(0, '클릭해서 고르기')
  s += fileIcon({ x: cx, y: 140, size: 84, ext, label: from, labelSize: 16, selected: true })
  s += `<g transform="translate(${R(cx + 44)} ${R(122)}) scale(1.4)">${icon('pointer', { x: 0, y: 0, size: 24, color: P.ink })}</g>`
  // 2) return
  cx = head(1, 'return 누르기')
  s += keycap({ x: cx - 62, y: 112, w: 124, h: 70, label: 'return', symbol: '⏎', pressed: true, theme: 'light' })
  s += text('이름 칸이 열려요', { x: cx, y: 228, size: 15, weight: 700, fill: P.inkSoft })
  // 3) 새 이름 쓰고 return
  cx = head(2, '새 이름 쓰고 return')
  s += fileIcon({ x: cx, y: 126, size: 76, ext })
  const fs = 16
  const wT = textWidth(to, fs)
  const wE = textWidth(ext, fs, { weight: 600 })
  const fw = Math.min(colW - 24, wT + wE + 20)
  const fx = cx - fw / 2
  s += `<rect x="${R(fx)}" y="174" width="${R(fw)}" height="30" rx="6" fill="#fff" stroke="${P.macBlue}" stroke-width="2.5"/>`
  s += `<rect x="${R(fx + 8)}" y="179" width="${R(wT + 2)}" height="20" rx="3" fill="${alpha(P.macBlue, 0.25)}"/>`
  s += text(to, { x: fx + 9, y: 189, size: fs, weight: 700, anchor: 'start', valign: 'middle', fit: true })
  s += text(ext, { x: fx + 11 + wT, y: 189, size: fs, weight: 600, anchor: 'start', valign: 'middle', fill: P.inkSoft })
  s += text('확장자는 그대로!', { x: cx, y: 236, size: 15, weight: 800, fill: shade(UNIT, -0.3) })
  return svg({ w: 640, h: 290, title: `이름 바꾸기: ${from}을 클릭해서 고르고, return을 누르고, ${to}라고 쓰고 return. 확장자 ${ext}는 그대로예요`, body: s })
}

// ───────────────────────────── u2-good-names ─────────────────────────────

ART['u2-good-names'] = () => {
  const bad = [{ name: '무제 폴더 3', kind: 'folder' }, { name: 'ㅁㄴㅇㄹ.txt' }, { name: '새로운 사진(1).png' }]
  const good = [{ name: '2026-12 과학 발표', kind: 'folder' }, { name: '화산 실험 메모.txt' }, { name: '바다 여행 사진.png' }]
  let s = ''
  const col = (x, title, list, ok) => {
    const c = ok ? GOOD : BAD
    s += card({ x, y: 14, w: 296, h: 300, r: 20, fill: '#fff', stroke: c, sw: 2.5, lip: 5 })
    s += `<rect x="${x + 2}" y="16" width="292" height="44" rx="18" fill="${mix(c, '#FFFFFF', 0.86)}"/>`
    s += text(title, { x: x + 148, y: 38, size: 18, weight: 800, valign: 'middle', fill: shade(c, -0.3) })
    list.forEach((it, i) => {
      const y = 98 + i * 70
      s += itemIcon(it, { x: x + 44, y, size: 46, label: '' })
      s += text(it.name, { x: x + 82, y, size: 18, weight: 700, anchor: 'start', valign: 'middle', maxWidth: 200 })
    })
    s += mark(ok, x + 268, 300, 18)
  }
  col(16, '무엇이 들었는지 몰라요', bad, false)
  col(328, '열지 않아도 알 수 있어요', good, true)
  s += mascot({ x: 56, y: 302, size: 40, mood: 'oops' })
  s += mascot({ x: 368, y: 302, size: 40, mood: 'cheer' })
  return svg({ w: 640, h: 330, title: '알아보기 어려운 이름(무제 폴더 3, ㅁㄴㅇㄹ.txt)과 좋은 이름(2026-12 과학 발표, 화산 실험 메모.txt) 비교', body: s })
}

// ───────────────────────────── u2-move-vs-copy ─────────────────────────────

ART['u2-move-vs-copy'] = (o = {}) => {
  const copy = o.mode === 'copy'
  const file = copy ? '일기.txt' : '숙제.txt'
  const from = '데스크탑'
  const to = copy ? '백업' : '학교'
  let s = ''
  const box = (x, label, glyph) => {
    s += card({ x, y: 66, w: 236, h: 226, r: 20, fill: '#fff', stroke: P.line, lip: 5 })
    s += folderIcon({ x: x + 118, y: 110, size: 56, label, labelSize: 16, glyph })
  }
  box(24, from, 'desktop')
  box(380, to, null)
  const fy = 228
  if (copy) {
    s += fileIcon({ x: 142, y: fy, size: 70, ext: 'txt', label: file, labelSize: 15 })
    s += fileIcon({ x: 498, y: fy, size: 70, ext: 'txt', label: file, labelSize: 15, highlight: true })
    s += sparkle({ x: 548, y: 182, size: 20 })
    s += sparkle({ x: 452, y: 192, size: 14 })
  } else {
    // 원래 자리는 비어요(점선)
    s += `<rect x="${142 - 28}" y="${fy - 38}" width="56" height="70" rx="10" fill="none" stroke="${P.aluEdge}" stroke-width="2.5" stroke-dasharray="7 6"/>`
    s += text('비었어요', { x: 142, y: fy + 52, size: 14, weight: 700, fill: P.inkFaint })
    s += fileIcon({ x: 498, y: fy, size: 70, ext: 'txt', label: file, labelSize: 15, highlight: true })
  }
  const c = copy ? GOOD : P.brand
  s += arrow({ from: [190, 192], to: [444, 192], curve: 40, color: c, width: 4 })
  s += pill({ x: 320, y: 32, text: copy ? '복사 = 하나 더 생겨요' : '옮기기 = 자리만 바뀌어요', size: 19, fill: c, color: '#fff', lip: true })
  if (copy) {
    s += comboKeys(['⌥'], { x: 286, y: 120, h: 38, theme: 'light' })
    s += text('+ 끌기', { x: 334, y: 140, size: 16, weight: 800, anchor: 'start', valign: 'middle' })
    s += text('또는 ⌘D 복제', { x: 320, y: 258, size: 15, weight: 800, fill: P.inkSoft })
  } else {
    s += text('끌어다 놓기', { x: 320, y: 136, size: 16, weight: 800, fill: P.brand })
  }
  s += text(copy ? '파일 1개 → 2개' : '파일 1개 → 1개', { x: 320, y: 318, size: 17, weight: 800, fill: P.inkSoft })
  return svg({ w: 640, h: 332, title: copy ? `option 키를 누르고 끌거나 ⌘D로 복제하면 ${file}이 ${from}에도 ${to}에도 있어요` : `${file}을 ${to} 폴더로 끌어다 놓으면 ${from}에서는 사라지고 ${to}로 옮겨져요`, body: s })
}

// ───────────────────────────── u2-trash-cycle ─────────────────────────────

ART['u2-trash-cycle'] = (o = {}) => {
  const hl = o.highlight ?? null
  let s = '<g transform="translate(0 -52)">'
  // 왼쪽: 파일, 가운데: 휴지통, 오른쪽: 영원히 사라짐
  s += card({ x: 20, y: 110, w: 150, h: 150, r: 20, fill: '#fff', stroke: P.line, lip: 5 })
  s += fileIcon({ x: 95, y: 168, size: 66, ext: 'txt', label: '낙서.txt', labelSize: 15 })
  s += text('데스크탑', { x: 95, y: 130, size: 14, weight: 800, fill: P.inkSoft })
  s += card({ x: 245, y: 100, w: 150, h: 170, r: 24, fill: '#fff', stroke: hl === 'trash' ? P.brand : P.line, sw: hl === 'trash' ? 3 : 2, lip: 5 })
  s += appIcon({ x: 320, y: 172, size: 92, kind: 'trash', full: true })
  s += text('휴지통', { x: 320, y: 246, size: 17, weight: 800 })
  // 사라짐
  const gx = 545
  s += `<rect x="${gx - 32}" y="140" width="64" height="80" rx="10" fill="none" stroke="${P.aluEdge}" stroke-width="2.5" stroke-dasharray="7 6"/>`
  s += sparkle({ x: gx - 40, y: 134, size: 18, color: P.inkFaint })
  s += sparkle({ x: gx + 38, y: 150, size: 14, color: P.inkFaint })
  s += sparkle({ x: gx + 30, y: 222, size: 12, color: P.inkFaint })
  s += text('영원히 사라져요', { x: gx, y: 250, size: 16, weight: 800, fill: P.badDark })
  s += icon('warning', { x: gx, y: 180, size: 30, color: BAD, sw: 2.4 })
  // 화살표들
  const a = (from, to, label, key, curve, color) => {
    const on = hl === key
    s += arrow({ from, to, curve, label, color: on ? P.brand : color, width: on ? 4.5 : 3.5, labelSize: 15 })
  }
  a([150, 112], [262, 108], '⌘delete 휴지통으로', 'trash', 34, P.inkSoft)
  a([262, 268], [150, 262], '되돌려 놓기', 'putback', 34, P.ok)
  a([396, 168], [504, 170], '비우기', 'empty', 0, BAD)
  if (hl === 'putback') s += mascot({ x: 96, y: 348, size: 58, mood: 'cheer' })
  else if (hl === 'empty') s += mascot({ x: 545, y: 348, size: 58, mood: 'oops' })
  else s += mascot({ x: 320, y: 348, size: 58, mood: 'happy' })
  s += '</g>'
  return svg({ w: 640, h: 304, title: '파일을 ⌘delete로 휴지통에 넣고, 되돌려 놓기로 다시 꺼낼 수 있어요. 휴지통을 비우면 영원히 사라져요', body: s })
}

// ───────────────────────────── u2-get-info ─────────────────────────────

ART['u2-get-info'] = (o = {}) => {
  const name = String(o.name ?? '바다.jpg')
  const ext = o.ext ?? name
  const rows = [
    ['종류', o.kind ?? 'JPEG 이미지'],
    ['크기', o.size ?? '2.4MB'],
    ['위치', o.where ?? 'Macintosh HD › 사용자 › me › 사진'],
    ['생성일', o.created ?? '2026년 8월 2일 일요일 오후 2:30'],
    ['수정일', o.modified ?? o.created ?? '2026년 8월 2일 일요일 오후 2:30'],
  ]
  const hl = o.highlight ?? null
  const showSay = o.say !== false
  const ww = showSay ? 452 : 604
  let s = ''
  const body = ({ w }) => {
    let b = fileIcon({ x: 46, y: 46, size: 56, ext })
    b += text(name, { x: 86, y: 38, size: 19, weight: 800, anchor: 'start', maxWidth: w - 170 })
    b += text(rows[1][1], { x: w - 18, y: 38, size: 15, weight: 700, anchor: 'end', fill: P.inkSoft })
    b += text(`수정일: ${rows[4][1]}`, { x: 86, y: 62, size: 12.5, weight: 600, anchor: 'start', fill: P.inkSoft, maxWidth: w - 100 })
    b += `<path d="M14 90H${w - 14}" stroke="${P.line}" stroke-width="1.5"/>`
    b += icon('chevron-down', { x: 26, y: 110, size: 15, color: P.inkSoft, sw: 3 })
    b += text('일반:', { x: 38, y: 110, size: 15, weight: 800, anchor: 'start', valign: 'middle' })
    rows.forEach(([k, v], i) => {
      const y = 142 + i * 32
      if (hl === k) b += `<rect x="12" y="${y - 15}" width="${w - 24}" height="30" rx="8" fill="${alpha(P.brand, 0.12)}" stroke="${P.brand}" stroke-width="2.5"/>`
      b += text(`${k}:`, { x: 92, y, size: 15, weight: 800, anchor: 'end', valign: 'middle', fill: P.inkSoft })
      b += text(v, { x: 102, y, size: 15, weight: 700, anchor: 'start', valign: 'middle', maxWidth: w - 116 })
    })
    return b
  }
  s += macWindow({ x: 14, y: 14, w: ww, h: 326, title: `${name} 정보`, body, bar: 32 })
  if (showSay) {
    s += speechBubble({ x: 476, y: 40, w: 154, text: '파일에 대한 정보 = 메타데이터', tail: 'bottom', size: 16 })
    s += mascot({ x: 552, y: 318, size: 86, mood: 'wow' })
  }
  return svg({ w: 640, h: 354, title: `정보 가져오기 창: ${rows.map(([k, v]) => `${k} ${v}`).join(', ')}`, body: s })
}

// ───────────────────────────── u2-photo-meta ─────────────────────────────

ART['u2-photo-meta'] = () => {
  let s = ''
  // 사진(폴라로이드)
  const px = 34
  const py = 40
  s += `<g transform="rotate(-4 ${px + 120} ${py + 130})">`
  s += card({ x: px, y: py, w: 240, h: 262, r: 10, fill: '#fff', stroke: P.line, lip: 6 })
  const cid = uid('ph')
  s += `<defs><clipPath id="${cid}"><rect x="${px + 16}" y="${py + 16}" width="208" height="180" rx="4"/></clipPath></defs>`
  s += `<g clip-path="url(#${cid})"><rect x="${px + 16}" y="${py + 16}" width="208" height="180" fill="${P.sky}"/>`
  s += `<circle cx="${px + 176}" cy="${py + 58}" r="22" fill="${P.sun}"/>`
  s += `<path d="M${px + 16} ${py + 120}Q${px + 70} ${py + 108} ${px + 120} ${py + 120}T${px + 224} ${py + 118}V${py + 196}H${px + 16}Z" fill="${P.water}"/>`
  s += `<path d="M${px + 16} ${py + 166}Q${px + 110} ${py + 150} ${px + 224} ${py + 168}V${py + 196}H${px + 16}Z" fill="${P.sand}"/></g>`
  s += text('바다.jpg', { x: px + 120, y: py + 232, size: 18, weight: 800 })
  s += '</g>'
  // 숨은 정보 카드
  const cx = 330
  const cy = 52
  s += card({ x: cx, y: cy, w: 290, h: 214, r: 18, fill: '#fff', stroke: UNIT, sw: 2.5, lip: 5 })
  s += `<rect x="${cx + 2}" y="${cy + 2}" width="286" height="40" rx="16" fill="${mix(UNIT, '#FFFFFF', 0.82)}"/>`
  s += icon('eye', { x: cx + 28, y: cy + 22, size: 22, color: shade(UNIT, -0.35), sw: 2.4 })
  s += text('사진 속에 숨은 정보', { x: cx + 46, y: cy + 22, size: 17, weight: 800, anchor: 'start', valign: 'middle', fill: shade(UNIT, -0.4) })
  const rows = [
    { ico: 'clock', k: '찍은 날짜', v: '2026년 8월 2일' },
    { ico: 'camera', k: '카메라', v: '휴대폰 카메라' },
    { ico: 'pin', k: '찍은 장소', v: '지도 위 위치' },
  ]
  rows.forEach((r, i) => {
    const y = cy + 76 + i * 46
    if (r.ico === 'pin') s += pin(cx + 30, y + 13, 26)
    else s += icon(r.ico, { x: cx + 30, y, size: 24, color: P.inkSoft, sw: 2.2 })
    s += text(r.k, { x: cx + 52, y, size: 16, weight: 800, anchor: 'start', valign: 'middle' })
    s += text(r.v, { x: cx + 264, y, size: 15, weight: 700, anchor: 'end', valign: 'middle', fill: i === 2 ? P.badDark : P.inkSoft })
  })
  s += `<rect x="${cx + 12}" y="${cy + 150}" width="266" height="40" rx="10" fill="${alpha(BAD, 0.08)}" stroke="${BAD}" stroke-width="2" stroke-dasharray="6 5"/>`
  s += arrow({ from: [272, 150], to: [326, 140], color: P.inkSoft, width: 3, dashed: true })
  s += mascot({ x: 590, y: 340, size: 58, mood: 'think' })
  s += speechBubble({ x: 300, y: 286, w: 250, text: '보내기 전에 한 번 더 생각해요!', tail: 'right', size: 16 })
  return svg({ w: 640, h: 344, title: '사진 파일에는 찍은 날짜, 카메라, 찍은 장소 같은 정보가 숨어 있을 수 있어요. 보내기 전에 생각해요', body: s })
}

// ───────────────────────────── u2-folder-custom ─────────────────────────────

ART['u2-folder-custom'] = () => {
  const list = [
    { label: '게임', color: '#7C5CFF', glyph: 'star' },
    { label: '노래', color: '#FF6FA8', glyph: 'music' },
    { label: '숙제', color: '#1FB57A', glyph: 'books' },
    { label: '사진', color: '#FF9F43', glyph: 'photo' },
  ]
  let s = pill({ x: 320, y: 30, text: '폴더 사용자화 (macOS 26 이후)', size: 18, fill: '#fff', color: P.ink, stroke: P.lineStrong, lip: true })
  list.forEach((f, i) => {
    const x = 92 + i * 152
    s += folderIcon({ x, y: 128, size: 104, color: f.color, glyph: f.glyph, label: f.label, labelSize: 18 })
  })
  s += text('색과 기호로 꾸미면 한눈에 찾아요', { x: 320, y: 236, size: 17, weight: 800, fill: P.inkSoft })
  return svg({ w: 640, h: 256, title: '폴더 사용자화로 게임, 노래, 숙제, 사진 폴더를 서로 다른 색과 기호로 꾸민 모습', body: s })
}

// ───────────────────────────── u2-messy-desktop ─────────────────────────────

ART['u2-messy-desktop'] = (o = {}) => {
  const after = o.state === 'after'
  const X = 12
  const Y = 10
  const W = 616
  const H = 372
  let s = `<rect x="${X}" y="${Y}" width="${W}" height="${H}" rx="18" fill="${P.bezel}"/>`
  const sx = X + 10
  const sy = Y + 10
  const sw = W - 20
  const sh = H - 20
  s += wallpaper({ x: sx, y: sy, w: sw, h: sh, r: 10 })
  s += menuBar({ x: sx, y: sy, w: sw, h: 24, app: 'Finder' })
  const lab = { labelSize: 13, labelColor: '#fff', labelHalo: 'rgba(31,35,48,.45)', labelMax: 100 }
  if (!after) {
    // 보스 미션의 Finder 데스크탑과 같은 파일들이에요
    const mess = [
      ['스크린샷.png', 70, 84, -8], ['수학숙제.txt', 176, 120, 6], ['좋아하는노래.mp3', 290, 78, -4], ['고양이.jpg', 400, 110, 10],
      ['과학숙제.txt', 520, 86, -6], ['바다.jpg', 110, 210, 4], ['독후감.txt', 236, 236, -10], ['줄넘기노래.mp3', 352, 214, 8],
      ['할일.txt', 474, 220, -3], ['수학숙제 복사본.txt', 548, 296, 5],
    ]
    for (const [name, x, y, r] of mess) s += `<g transform="rotate(${r} ${x} ${y})">${itemIcon({ name }, { x, y, size: 44, ...lab })}</g>`
    s += mascot({ x: 420, y: 352, size: 60, mood: 'oops' })
    return svg({ w: 640, h: 392, title: '사진, 숙제, 노래 파일이 뒤죽박죽 흩어진 어지러운 데스크탑', body: s })
  }
  const col = [['사진', 'folder', 'photo'], ['숙제', 'folder', 'books'], ['노래', 'folder', 'music'], ['할일.txt', 'file']]
  col.forEach(([name, kind, glyph], i) => {
    s += itemIcon({ name, kind, glyph }, { x: sx + sw - 56, y: sy + 70 + i * 74, size: 50, ...lab })
  })
  s += mascot({ x: 250, y: 300, size: 92, mood: 'cheer' })
  s += sparkle({ x: 170, y: 150, size: 26 })
  s += sparkle({ x: 340, y: 120, size: 20 })
  s += sparkle({ x: 384, y: 228, size: 16 })
  s += speechBubble({ x: 120, y: 60, w: 250, text: '깔끔해졌다! 이제 바로 찾아요', tail: 'bottom', tailAt: 0.55, size: 17 })
  return svg({ w: 640, h: 392, title: '사진, 숙제, 노래 폴더 세 개와 할일.txt만 남은 깔끔한 데스크탑', body: s })
}

export default ART
