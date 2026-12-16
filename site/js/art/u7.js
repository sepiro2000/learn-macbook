// 유닛 7 전용 그림 (인터넷과 웹). 이름은 모두 'u7-'로 시작해요. kit.js 부품으로 그려요 — 안내: docs/ART.md
//
//   u7-network       맥북 → Wi-Fi → 공유기 → 통신사 → 전 세계 (인터넷은 연결망)
//   u7-wifi          메뉴 막대의 Wi-Fi 메뉴와 제어 센터 (real 미션용)
//   u7-packets       사진을 번호 붙은 택배 상자(패킷)로 나눠 보내고 다시 조립 (lost: 3 → 3번 상자가 길을 잃음, answer: false → 퀴즈용, 답 말풍선 숨김)
//   u7-url           웹 주소 해부: https · 도메인 · 경로 (focus: 'all'·'path'·'file')
//   u7-https         http = 엽서(누구나 읽음) vs https = 잠긴 상자(암호화)
//   u7-address-bar   ⌘L로 주소창 선택 → ⌘C 복사 (real 미션용)
//   u7-restaurant    식당 비유: 나(손님) · 브라우저(점원) · 서버(주방), 요청과 응답
//   u7-server        서버도 컴퓨터: 파일을 보관하고 여러 기기에 보내 줌
//   u7-404           없는 파일을 주문하면 404 Not Found
//   u7-html-file     HTML 파일(글자) → 브라우저가 그린 웹페이지
//   u7-tags          여는 태그 · 내용 · 닫는 태그
//   u7-code          코드 카드 (lines: string[], file: 'index.html') — 퀴즈용
//   u7-search        검색창과 결과 (mode: 'keywords'·'ads')
//   u7-check3        믿을 수 있는 정보? 누가 · 언제 · 다른 곳은
//   u7-cloud         클라우드 = 인터넷 너머 서버, 여러 기기에서 같은 파일
//   u7-icloud        Finder 사이드바의 iCloud Drive
//   u7-share         공유 링크: 보내고 싶은 친구 ✓ / 모르는 사람 ✗
//   u7-hello-file    터미널로 hello.html 만들고 열기 → file:// 주소 (보스 real 미션용)
//   u7-boss          인터넷 항해사 시험 (배를 탄 깜빡이와 웹 주소·서버·검색·클라우드 섬)

import {
  PALETTE as P, R, uid, esc, shade, mix, alpha, textWidth, text, svg, pill, callout, arrow, icon,
  numberBubble, card, sparkle, mascot, speechBubble, macWindow, folderIcon, fileIcon, appIcon, itemIcon, comboKeys, menuBar,
  wallpaper, groundShadow, trafficLights, driveIcon, MONO,
} from './kit.js'

// 유닛 색과 웹 주소 조각 색 (유닛 내내 같은 뜻 = 같은 색: 유닛 3 u3-url-path와도 같아요)
const UC = '#00A99D'
const URLC = { scheme: P.brand, domain: P.info, path: P.ok, file: '#F5A623' }
const dark = (c) => shade(c, -0.32)
const soft = (c) => mix(c, '#FFFFFF', 0.86)
const sc = (k) => R(k * 1000) / 1000

const ART = {}

// ───────────────────────────── 글자 도우미 ─────────────────────────────

/** 고정폭 글자 조각 이어 쓰기. parts: [{ t, c?, weight?, bg? }] → { svg, spans:[{x0,x1}], w } (x = 왼쪽, y = 글자 바닥선) */
function monoRun(parts, { x = 0, y = 0, size = 20, weight = 700 } = {}) {
  let cx = x
  let s = ''
  const spans = []
  for (const p of parts) {
    const mono = isMono(p.t)
    const w = textWidth(p.t, size, { mono })
    if (p.bg) s += `<rect x="${R(cx - 2)}" y="${R(y - size * 0.95)}" width="${R(w + 4)}" height="${R(size * 1.3)}" rx="4" fill="${p.bg}"/>`
    s += text(p.t, { x: cx, y, size, weight: p.weight ?? weight, fill: p.c ?? P.ink, anchor: 'start', mono, fit: w })
    spans.push({ x0: cx, x1: cx + w })
    cx += w
  }
  return { svg: s, spans, w: cx - x }
}
// 한글이 섞인 조각은 고정폭 글꼴로 늘이면 글자 사이가 벌어져 보여요 → 보통 글꼴로 그려요
const isMono = (t) => !/[^\x00-\x7F]/.test(t)
monoRun.width = (parts, size = 20) => parts.reduce((a, p) => a + textWidth(p.t, size, { mono: isMono(p.t) }), 0)

/** 아래로 열린 꺾쇠 + 라벨 알약. x0~x1 = 폭, y = 꺾쇠 윗선 */
function bracket({ x0, x1, y, label = '', color = P.inkSoft, size = 16, depth = 10, ink } = {}) {
  const mid = (x0 + x1) / 2
  let s = `<path d="M${R(x0)} ${R(y)}V${R(y + depth * 0.6)}Q${R(x0)} ${R(y + depth)} ${R(x0 + depth * 0.5)} ${R(y + depth)}H${R(mid - 8)}L${R(mid)} ${R(y + depth + 7)}L${R(mid + 8)} ${R(y + depth)}H${R(x1 - depth * 0.5)}Q${R(x1)} ${R(y + depth)} ${R(x1)} ${R(y + depth * 0.6)}V${R(y)}" fill="none" stroke="${color}" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/>`
  if (label) s += pill({ x: mid, y: y + depth + 7 + size * 1.05, text: label, size, fill: '#fff', color: ink ?? dark(color), stroke: color, sw: 2 })
  return s
}

/** 진한 꼬리표(알약). x,y = 가운데 */
function tag(t, x, y, color, size = 15) {
  return pill({ x, y, text: t, size, fill: color, color: '#fff', weight: 800 })
}

// ───────────────────────────── 기기 · 물건 부품 ─────────────────────────────

/** 앞에서 본 노트북. x = 가운데, y = 화면 위쪽, w = 화면 폭 */
function laptop({ x = 0, y = 0, w = 120, tone = 'violet', screen = null } = {}) {
  const h = w * 0.64
  const left = x - w / 2
  let s = `<rect x="${R(left)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" rx="${R(w * 0.06)}" fill="${P.bezel}"/>`
  const ins = w * 0.05
  s += screen ? screen(left + ins, y + ins, w - ins * 2, h - ins * 2) : wallpaper({ x: left + ins, y: y + ins, w: w - ins * 2, h: h - ins * 2, r: 3, tone })
  const bw = w * 1.2
  const bh = w * 0.07
  s += `<path d="M${R(x - bw / 2)} ${R(y + h)}H${R(x + bw / 2)}Q${R(x + bw / 2)} ${R(y + h + bh)} ${R(x + bw / 2 - bh * 1.2)} ${R(y + h + bh)}H${R(x - bw / 2 + bh * 1.2)}Q${R(x - bw / 2)} ${R(y + h + bh)} ${R(x - bw / 2)} ${R(y + h)}Z" fill="${P.aluDark}" stroke="${P.aluEdge}" stroke-width="1.4"/>`
  s += `<path d="M${R(x - w * 0.11)} ${R(y + h + 1)}Q${R(x)} ${R(y + h + bh * 0.8)} ${R(x + w * 0.11)} ${R(y + h + 1)}" fill="${P.aluEdge}"/>`
  return s
}
laptop.height = (w) => w * 0.64 + w * 0.07

/** 스마트폰·태블릿 (앞모습). x,y = 가운데, h = 높이, ratio = 폭/높이 */
function handheld({ x = 0, y = 0, h = 80, ratio = 0.5, tone = 'ocean' } = {}) {
  const w = h * ratio
  const left = x - w / 2
  const top = y - h / 2
  const r = Math.min(w, h) * 0.16
  const ins = Math.min(w, h) * 0.07
  let s = `<rect x="${R(left)}" y="${R(top)}" width="${R(w)}" height="${R(h)}" rx="${R(r)}" fill="${P.bezel}"/>`
  s += wallpaper({ x: left + ins, y: top + ins, w: w - ins * 2, h: h - ins * 2, r: r * 0.6, tone })
  return s
}

/** 공유기: 안테나 두 개 + 초록 불. x = 가운데, y = 몸통 위쪽, w = 폭 */
function router({ x = 0, y = 0, w = 100 } = {}) {
  const h = w * 0.32
  const left = x - w / 2
  let s = ''
  for (const dx of [-0.3, 0.3]) {
    const ax = x + dx * w
    s += `<path d="M${R(ax)} ${R(y + 2)}L${R(ax + dx * w * 0.12)} ${R(y - w * 0.36)}" stroke="${P.inkSoft}" stroke-width="${R(w * 0.06)}" stroke-linecap="round"/>`
    s += `<circle cx="${R(ax + dx * w * 0.12)}" cy="${R(y - w * 0.36)}" r="${R(w * 0.04)}" fill="${P.inkSoft}"/>`
  }
  s += `<rect x="${R(left)}" y="${R(y + 4)}" width="${R(w)}" height="${R(h)}" rx="${R(h * 0.35)}" fill="${P.aluDark}"/>`
  s += `<rect x="${R(left)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" rx="${R(h * 0.35)}" fill="#fff" stroke="${P.aluEdge}" stroke-width="2"/>`
  for (let i = 0; i < 4; i++) s += `<circle cx="${R(left + w * 0.22 + i * w * 0.14)}" cy="${R(y + h * 0.5)}" r="${R(w * 0.028)}" fill="${i < 3 ? P.ok : P.inkFaint}"/>`
  return s
}

/** 통신사 건물: 창문 + 안테나 탑. x = 가운데, y = 땅, w·h = 건물 크기 */
function building({ x = 0, y = 0, w = 90, h = 120 } = {}) {
  const left = x - w / 2
  const top = y - h
  let s = `<path d="M${R(x)} ${R(top)}V${R(top - h * 0.32)}" stroke="${P.inkSoft}" stroke-width="4" stroke-linecap="round"/>`
  s += `<path d="M${R(x - w * 0.12)} ${R(top)}L${R(x)} ${R(top - h * 0.2)}L${R(x + w * 0.12)} ${R(top)}" fill="none" stroke="${P.inkSoft}" stroke-width="3" stroke-linejoin="round"/>`
  s += `<circle cx="${R(x)}" cy="${R(top - h * 0.34)}" r="5" fill="${P.bad}"/>`
  for (const k of [1, 2]) {
    s += `<path d="M${R(x - 10 - k * 9)} ${R(top - h * 0.34 - k * 9)}A${14 + k * 9} ${14 + k * 9} 0 0 0 ${R(x - 10 - k * 9)} ${R(top - h * 0.34 + k * 9)}" fill="none" stroke="${UC}" stroke-width="3" stroke-linecap="round" opacity="${1 - k * 0.25}"/>`
    s += `<path d="M${R(x + 10 + k * 9)} ${R(top - h * 0.34 - k * 9)}A${14 + k * 9} ${14 + k * 9} 0 0 1 ${R(x + 10 + k * 9)} ${R(top - h * 0.34 + k * 9)}" fill="none" stroke="${UC}" stroke-width="3" stroke-linecap="round" opacity="${1 - k * 0.25}"/>`
  }
  s += `<rect x="${R(left + 4)}" y="${R(top + 4)}" width="${R(w)}" height="${R(h)}" rx="8" fill="${P.shadow}"/>`
  s += `<rect x="${R(left)}" y="${R(top)}" width="${R(w)}" height="${R(h)}" rx="8" fill="#E3EEF9" stroke="#9DB8D6" stroke-width="2.5"/>`
  const cols = 3
  const rows = Math.max(2, Math.floor((h - 34) / 24))
  const cw = (w - 24) / cols
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      s += `<rect x="${R(left + 12 + c * cw + 3)}" y="${R(top + 12 + r * 24)}" width="${R(cw - 6)}" height="14" rx="3" fill="${(r + c) % 3 === 0 ? '#FFE9A8' : '#B7CDE6'}"/>`
    }
  }
  s += `<rect x="${R(x - 11)}" y="${R(y - 24)}" width="22" height="24" rx="3" fill="#9DB8D6"/>`
  return s
}

/** 지구본(바다 + 땅 + 경선). x,y = 가운데, r = 반지름 */
function globe({ x = 0, y = 0, r = 70 } = {}) {
  const id = uid('globe')
  const k = r / 100
  let s = `<defs><clipPath id="${id}"><circle cx="${R(x)}" cy="${R(y)}" r="${R(r)}"/></clipPath></defs>`
  s += `<circle cx="${R(x)}" cy="${R(y + 5)}" r="${R(r)}" fill="${P.shadow}"/>`
  s += `<circle cx="${R(x)}" cy="${R(y)}" r="${R(r)}" fill="${P.water}"/>`
  s += `<g clip-path="url(#${id})"><g transform="translate(${R(x)} ${R(y)}) scale(${sc(k)})" fill="${P.grass}" stroke="${shade(P.grass, -0.2)}" stroke-width="2.5" stroke-linejoin="round">` +
    '<path d="M-78 -46C-60 -70 -30 -74 -18 -58C-8 -46 -24 -34 -14 -20C-4 -6 -22 6 -38 2C-50 -2 -48 14 -62 18C-80 22 -96 -2 -92 -22C-90 -32 -86 -38 -78 -46Z"/>' +
    '<path d="M6 -78C26 -84 56 -76 70 -58C82 -42 66 -34 52 -36C40 -38 36 -24 22 -26C8 -28 0 -44 -2 -56C-4 -66 0 -74 6 -78Z"/>' +
    '<path d="M18 4C36 -6 64 0 76 18C88 36 74 62 54 72C38 80 26 64 28 48C30 34 10 26 12 14C12 10 14 6 18 4Z"/>' +
    '<path d="M-44 44C-30 38 -14 46 -12 60C-10 74 -26 92 -40 88C-52 84 -58 56 -44 44Z"/>' +
    '</g>'
  s += `<g fill="none" stroke="#fff" stroke-width="1.6" opacity=".55"><ellipse cx="${R(x)}" cy="${R(y)}" rx="${R(r * 0.42)}" ry="${R(r)}"/><path d="M${R(x - r)} ${R(y)}H${R(x + r)}M${R(x)} ${R(y - r)}V${R(y + r)}"/><ellipse cx="${R(x)}" cy="${R(y)}" rx="${R(r)}" ry="${R(r * 0.42)}"/></g></g>`
  s += `<circle cx="${R(x)}" cy="${R(y)}" r="${R(r)}" fill="none" stroke="${shade(P.water, -0.3)}" stroke-width="3"/>`
  s += `<path d="M${R(x - r * 0.62)} ${R(y - r * 0.5)}A${R(r * 0.8)} ${R(r * 0.8)} 0 0 1 ${R(x - r * 0.1)} ${R(y - r * 0.82)}" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" opacity=".6"/>`
  return s
}

/** 서버 선반(랙). x,y = 왼쪽 위. face = 웃는 얼굴, hat = 요리사 모자, files = 열린 서랍 속 파일 */
function serverRack({ x = 0, y = 0, w = 110, h = 150, units = 3, face = false, hat = false, mood = 'happy', files = null } = {}) {
  let s = ''
  if (hat) {
    const cx = x + w / 2
    const hy = y - 2
    s += `<g fill="#fff" stroke="${P.paperEdge}" stroke-width="2.5"><circle cx="${R(cx - w * 0.2)}" cy="${R(hy - w * 0.2)}" r="${R(w * 0.17)}"/><circle cx="${R(cx + w * 0.2)}" cy="${R(hy - w * 0.2)}" r="${R(w * 0.17)}"/><circle cx="${R(cx)}" cy="${R(hy - w * 0.3)}" r="${R(w * 0.21)}"/><rect x="${R(cx - w * 0.27)}" y="${R(hy - w * 0.17)}" width="${R(w * 0.54)}" height="${R(w * 0.19)}" rx="5"/></g>`
    s += `<g fill="#fff"><circle cx="${R(cx - w * 0.2)}" cy="${R(hy - w * 0.2)}" r="${R(w * 0.17 - 1.3)}"/><circle cx="${R(cx + w * 0.2)}" cy="${R(hy - w * 0.2)}" r="${R(w * 0.17 - 1.3)}"/><circle cx="${R(cx)}" cy="${R(hy - w * 0.3)}" r="${R(w * 0.21 - 1.3)}"/><rect x="${R(cx - w * 0.27 + 1.3)}" y="${R(hy - w * 0.17 + 1.3)}" width="${R(w * 0.54 - 2.6)}" height="${R(w * 0.19 - 2.6)}" rx="4"/></g>`
    s += `<path d="M${R(cx - w * 0.1)} ${R(hy - w * 0.15)}V${R(hy - 4)}M${R(cx)} ${R(hy - w * 0.17)}V${R(hy - 4)}M${R(cx + w * 0.1)} ${R(hy - w * 0.15)}V${R(hy - 4)}" stroke="${P.paperLine}" stroke-width="2.5" stroke-linecap="round"/>`
  }
  s += `<rect x="${R(x + 4)}" y="${R(y + 6)}" width="${R(w)}" height="${R(h)}" rx="14" fill="${P.shadow}"/>`
  s += `<rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" rx="14" fill="#2F3546" stroke="#1D2130" stroke-width="2.5"/>`
  const pad = w * 0.09
  const top0 = face ? y + h * 0.36 : y + pad
  const uh = (y + h - pad - top0 - (units - 1) * 6) / units
  for (let i = 0; i < units; i++) {
    const uy = top0 + i * (uh + 6)
    const open = files && i === units - 1
    s += `<rect x="${R(x + pad)}" y="${R(uy)}" width="${R(w - pad * 2)}" height="${R(uh)}" rx="6" fill="${open ? '#FFFFFF' : '#434A62'}"/>`
    if (open) {
      const n = files.length
      files.forEach((ext, j) => {
        s += fileIcon({ x: x + pad + (w - pad * 2) * ((j + 0.5) / n), y: uy + uh * 0.52, size: Math.min(uh * 0.78, (w - pad * 2) / n * 0.95), ext, showExt: true })
      })
    } else {
      s += `<path d="M${R(x + pad + 10)} ${R(uy + uh * 0.5)}H${R(x + w * 0.55)}" stroke="#5B6380" stroke-width="${R(Math.max(3, uh * 0.16))}" stroke-linecap="round"/>`
      s += `<circle cx="${R(x + w - pad - 14)}" cy="${R(uy + uh * 0.5)}" r="${R(Math.max(3, uh * 0.11))}" fill="${P.termUser}"/>`
      s += `<circle cx="${R(x + w - pad - 28)}" cy="${R(uy + uh * 0.5)}" r="${R(Math.max(3, uh * 0.11))}" fill="${i % 2 ? P.termPath : P.termUser}" opacity=".8"/>`
    }
  }
  if (face) {
    const cx = x + w / 2
    const fy = y + h * 0.17
    const e = w * 0.085
    if (mood === 'sorry') {
      s += `<path d="M${R(cx - w * 0.24)} ${R(fy - 2)}Q${R(cx - w * 0.16)} ${R(fy - e * 0.9)} ${R(cx - w * 0.08)} ${R(fy - 2)}M${R(cx + w * 0.08)} ${R(fy - 2)}Q${R(cx + w * 0.16)} ${R(fy - e * 0.9)} ${R(cx + w * 0.24)} ${R(fy - 2)}" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>`
      s += `<path d="M${R(cx - w * 0.1)} ${R(fy + e * 1.3)}Q${R(cx)} ${R(fy + e * 0.6)} ${R(cx + w * 0.1)} ${R(fy + e * 1.3)}" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>`
    } else {
      s += `<ellipse cx="${R(cx - w * 0.16)}" cy="${R(fy)}" rx="${R(e * 0.8)}" ry="${R(e)}" fill="#fff"/><ellipse cx="${R(cx + w * 0.16)}" cy="${R(fy)}" rx="${R(e * 0.8)}" ry="${R(e)}" fill="#fff"/>`
      s += `<circle cx="${R(cx - w * 0.14)}" cy="${R(fy + 1.5)}" r="${R(e * 0.45)}" fill="${P.ink}"/><circle cx="${R(cx + w * 0.18)}" cy="${R(fy + 1.5)}" r="${R(e * 0.45)}" fill="${P.ink}"/>`
      s += `<path d="M${R(cx - w * 0.1)} ${R(fy + e * 1.1)}Q${R(cx)} ${R(fy + e * 2)} ${R(cx + w * 0.1)} ${R(fy + e * 1.1)}" fill="none" stroke="#fff" stroke-width="3.5" stroke-linecap="round"/>`
      s += `<ellipse cx="${R(cx - w * 0.3)}" cy="${R(fy + e * 1.1)}" rx="${R(e * 0.55)}" ry="${R(e * 0.35)}" fill="#FF8FB1" opacity=".6"/><ellipse cx="${R(cx + w * 0.3)}" cy="${R(fy + e * 1.1)}" rx="${R(e * 0.55)}" ry="${R(e * 0.35)}" fill="#FF8FB1" opacity=".6"/>`
    }
  }
  return s
}

/** 택배 상자(패킷). x,y = 가운데, size = 폭. n = 번호, lock = 자물쇠, lost = 길 잃음(흐리게) */
function parcel({ x = 0, y = 0, size = 56, n = null, lock = false, lost = false, color = P.wood } = {}) {
  const k = size / 100
  let g = ''
  g += `<rect x="-46" y="-26" width="96" height="74" rx="8" fill="${P.shadow}"/>`
  g += `<path d="M-50 -30L-34 -46H50L34 -30Z" fill="${shade(color, 0.25)}" stroke="${shade(color, -0.35)}" stroke-width="3" stroke-linejoin="round"/>`
  g += `<path d="M34 -30L50 -46V30L34 46Z" fill="${shade(color, -0.12)}" stroke="${shade(color, -0.35)}" stroke-width="3" stroke-linejoin="round"/>`
  g += `<rect x="-50" y="-30" width="84" height="76" rx="5" fill="${color}" stroke="${shade(color, -0.35)}" stroke-width="3"/>`
  g += `<path d="M-14 -30L2 -46H14L-2 -30Z" fill="${shade(color, -0.18)}"/><rect x="-14" y="-30" width="12" height="76" fill="${shade(color, -0.18)}"/>`
  if (n !== null) {
    g += `<rect x="-42" y="0" width="64" height="38" rx="5" fill="#fff" stroke="${shade(color, -0.35)}" stroke-width="2"/>`
    g += `<text x="-10" y="29" font-size="32" font-weight="900" fill="${P.ink}" text-anchor="middle">${esc(n)}</text>`
  }
  if (lock) g += `<g transform="translate(-16 -8)">${icon('lock', { x: 0, y: 0, size: 30, color: P.okDark, sw: 3 })}</g>`
  return `<g transform="translate(${R(x)} ${R(y)}) scale(${sc(k)})"${lost ? ' opacity="0.45"' : ''}>${g}</g>`
}

/** 구름 모양 path. x,y = 왼쪽 위, w·h = 크기 */
function cloudPath(x, y, w, h) {
  const X = (t) => R(x + w * t)
  const Y = (t) => R(y + h * t)
  return `M${X(0.2)} ${Y(1)}C${X(0.02)} ${Y(1)} ${X(-0.02)} ${Y(0.58)} ${X(0.17)} ${Y(0.52)}` +
    `C${X(0.14)} ${Y(0.22)} ${X(0.36)} ${Y(0.1)} ${X(0.47)} ${Y(0.26)}` +
    `C${X(0.53)} ${Y(-0.04)} ${X(0.83)} ${Y(-0.02)} ${X(0.82)} ${Y(0.36)}` +
    `C${X(1.02)} ${Y(0.36)} ${X(1.04)} ${Y(1)} ${X(0.82)} ${Y(1)}Z`
}
function cloud({ x = 0, y = 0, w = 200, h = 120, fill = '#fff', stroke = '#B9D7F0', sw = 3, lip = true } = {}) {
  const d = cloudPath(x, y, w, h)
  return (lip ? `<path d="${d}" transform="translate(0 6)" fill="${P.shadow}"/>` : '') + `<path d="${d}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>`
}

/** 가게(도메인 비유): 줄무늬 차양 + 간판. x = 가운데, y = 땅, w = 폭 */
function shop({ x = 0, y = 0, w = 120, sign = 'example', color = URLC.domain } = {}) {
  const h = w * 0.78
  const left = x - w / 2
  const top = y - h
  let s = groundShadow({ x, y: y + 2, w: w * 1.1, h: 5 })
  s += `<rect x="${R(left)}" y="${R(top + h * 0.28)}" width="${R(w)}" height="${R(h * 0.72)}" rx="4" fill="#FFF6E6" stroke="${P.lineStrong}" stroke-width="2"/>`
  // 차양
  const n = 6
  const sw = (w + 12) / n
  for (let i = 0; i < n; i++) {
    const ax = left - 6 + i * sw
    s += `<path d="M${R(ax)} ${R(top + h * 0.22)}H${R(ax + sw)}V${R(top + h * 0.36)}Q${R(ax + sw / 2)} ${R(top + h * 0.44)} ${R(ax)} ${R(top + h * 0.36)}Z" fill="${i % 2 ? '#fff' : color}" stroke="${dark(color)}" stroke-width="1.5"/>`
  }
  // 간판
  s += `<rect x="${R(left + 4)}" y="${R(top)}" width="${R(w - 8)}" height="${R(h * 0.2)}" rx="6" fill="${dark(color)}"/>`
  s += text(sign, { x, y: top + h * 0.1, size: Math.min(15, h * 0.14), weight: 800, fill: '#fff', valign: 'middle', mono: true, maxWidth: w - 16 })
  // 문과 창
  s += `<rect x="${R(x - w * 0.12)}" y="${R(y - h * 0.4)}" width="${R(w * 0.24)}" height="${R(h * 0.4)}" rx="3" fill="${soft(color)}" stroke="${color}" stroke-width="2"/>`
  s += `<rect x="${R(left + w * 0.08)}" y="${R(y - h * 0.4)}" width="${R(w * 0.22)}" height="${R(h * 0.2)}" rx="3" fill="${P.sky}" stroke="${color}" stroke-width="2"/>`
  s += `<rect x="${R(x + w * 0.18)}" y="${R(y - h * 0.4)}" width="${R(w * 0.22)}" height="${R(h * 0.2)}" rx="3" fill="${P.sky}" stroke="${color}" stroke-width="2"/>`
  return s
}

/**
 * 브라우저 창 (제목 막대 안에 주소창). x,y = 왼쪽 위. body는 내용 영역 기준 좌표 (macWindow와 같아요).
 * url: 글자, 또는 parts:[{ t, c }]로 색칠. selected = 주소 전체가 파랗게 선택된 모양.
 */
function browserWin({ x = 0, y = 0, w = 400, h = 260, url = '', parts = null, lock = true, selected = false, body = '', urlSize = 14, bar = 46 } = {}) {
  let s = macWindow({ x, y, w, h, title: '', bar, body })
  const fx = x + 78
  const fw = w - 78 - 14
  const fy = y + bar / 2
  const fh = Math.min(30, bar - 14)
  s += `<rect x="${R(fx)}" y="${R(fy - fh / 2)}" width="${R(fw)}" height="${R(fh)}" rx="${R(fh / 2.6)}" fill="${selected ? '#FFFFFF' : '#E6E9EF'}" stroke="${selected ? P.selectBlue : 'none'}" stroke-width="${selected ? 2.5 : 0}"/>`
  let tx = fx + 12
  if (lock && !selected) {
    s += icon('lock', { x: fx + 15, y: fy, size: 14, color: P.inkSoft, sw: 2.4 })
    tx = fx + 28
  }
  const run = parts ?? [{ t: url, c: P.ink }]
  const room = fx + fw - 10 - tx
  let size = urlSize
  while (size > 10 && monoRun.width(run, size) > room) size -= 0.5
  const tw = monoRun.width(run, size)
  if (selected) s += `<rect x="${R(tx - 3)}" y="${R(fy - size * 0.78)}" width="${R(tw + 6)}" height="${R(size * 1.5)}" rx="3" fill="${alpha(P.selectBlue, 0.28)}"/>`
  s += monoRun(run, { x: tx, y: fy + size * 0.36, size, weight: 600 }).svg
  return s
}

/** 웹페이지 속 가짜 글줄(회색 막대들). x,y = 왼쪽 위 */
function textBars({ x = 0, y = 0, w = 200, rows = 3, gap = 14, color = P.paperLine, thick = 7 } = {}) {
  let s = ''
  for (let i = 0; i < rows; i++) {
    const ww = i === rows - 1 ? w * 0.62 : w * (i % 2 ? 0.9 : 1)
    s += `<path d="M${R(x)} ${R(y + i * gap)}H${R(x + ww)}" stroke="${color}" stroke-width="${thick}" stroke-linecap="round"/>`
  }
  return s
}

/** HTML 한 줄을 태그/글자로 나눠 색칠한 조각들 */
function htmlParts(line, { tag = '#8AB4FF', txt = P.termInk } = {}) {
  const out = []
  const re = /(<[^>]*>)/g
  let last = 0
  let m
  while ((m = re.exec(line))) {
    if (m.index > last) out.push({ t: line.slice(last, m.index), c: txt })
    out.push({ t: m[1], c: tag })
    last = re.lastIndex
  }
  if (last < line.length) out.push({ t: line.slice(last), c: txt })
  return out
}

/** 어두운 코드 편집기 카드. x,y = 왼쪽 위 */
function codeCard({ x = 0, y = 0, w = 300, lines = [], size = 18, file = 'index.html', numbers = true } = {}) {
  const lh = size * 1.7
  const bar = 34
  const h = bar + 16 + lines.length * lh + 10
  let body = ''
  const gx = numbers ? 40 : 16
  lines.forEach((ln, i) => {
    const yy = 16 + size * 0.95 + i * lh
    if (numbers) body += text(String(i + 1), { x: 24, y: yy, size: size * 0.8, weight: 600, fill: P.termDim, mono: true })
    body += monoRun(htmlParts(ln), { x: gx, y: yy, size, weight: 600 }).svg
  })
  let s = macWindow({ x, y, w, h, title: '', body, dark: true, bar })
  s += pill({ x: x + w / 2, y: y + bar / 2, text: file, size: 13, fill: alpha('#FFFFFF', 0.12), color: '#E6E6F0', mono: true, icon: 'file' })
  return { svg: s, h }
}
codeCard.height = (n, size = 18) => 34 + 16 + n * size * 1.7 + 10

// ───────────────────────────── u7-network ─────────────────────────────

ART['u7-network'] = () => {
  let s = ''
  const gy = 236 // 땅
  // 길 (집 → 통신사 → 세계): 회색 도로 + 흰 점선
  const road = `M206 ${gy - 18}H330M410 ${gy - 18}H470`
  s += `<path d="${road}" stroke="#C9CED8" stroke-width="16" stroke-linecap="round" fill="none"/>`
  s += `<path d="${road}" stroke="#fff" stroke-width="3" stroke-dasharray="9 9" fill="none"/>`
  // 집 (반투명 외벽)
  s += `<path d="M20 ${gy}V112L120 54L220 112V${gy}Z" fill="${soft(P.roof)}" stroke="${P.roof}" stroke-width="3" stroke-linejoin="round"/>`
  s += `<path d="M10 118L120 50L230 118" fill="none" stroke="${P.roofDark}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`
  s += laptop({ x: 66, y: 150, w: 82 })
  s += router({ x: 182, y: 196, w: 66 })
  // Wi-Fi 물결 (공유기 → 맥북)
  for (let i = 0; i < 3; i++) {
    const rr = 16 + i * 11
    s += `<path d="M${R(160 - rr * 0.2)} ${R(160 - rr * 0.98)}A${rr} ${rr} 0 0 0 ${R(160 - rr * 0.2)} ${R(160 + rr * 0.98)}" fill="none" stroke="${UC}" stroke-width="3.5" stroke-linecap="round" opacity="${1 - i * 0.22}"/>`
  }
  s += building({ x: 370, y: gy, w: 78, h: 104 })
  s += globe({ x: 548, y: 150, r: 72 })
  // 세계의 다른 컴퓨터들 (지구 위 점 + 선)
  const nodes = [[506, 104], [584, 108], [596, 176], [530, 196], [492, 160]]
  const links = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 0], [0, 2], [1, 3]]
  s += links.map(([a, b]) => `<path d="M${nodes[a][0]} ${nodes[a][1]}L${nodes[b][0]} ${nodes[b][1]}" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".9"/>`).join('')
  s += nodes.map(([nx, ny], i) => `<circle cx="${nx}" cy="${ny}" r="9" fill="${i % 2 ? '#fff' : P.sun}" stroke="${P.ink}" stroke-width="2"/>`).join('')
  // 이름표
  const labels = [['내 맥북', 72], ['공유기', 186], ['통신사', 370], ['전 세계', 548]]
  labels.forEach(([t, lx], i) => {
    s += numberBubble({ x: lx - pill.measure({ text: t, size: 17 }).w / 2 - 14, y: 276, n: i + 1, r: 12, color: UC })
    s += pill({ x: lx, y: 276, text: t, size: 17, fill: '#fff', color: P.ink, stroke: alpha(P.ink, 0.14), sw: 1.5, lip: true })
  })
  s += pill({ x: 124, y: 112, text: 'Wi-Fi', size: 15, fill: UC, color: '#fff', weight: 800 })
  s += sparkle({ x: 470, y: 70, size: 16 })
  s += sparkle({ x: 620, y: 230, size: 12, color: P.pink })
  return svg({ w: 640, h: 300, title: '인터넷 연결망: 내 맥북은 Wi-Fi로 공유기에, 공유기는 통신사를 거쳐 전 세계 컴퓨터와 이어져요', body: s })
}

// ───────────────────────────── u7-wifi ─────────────────────────────

ART['u7-wifi'] = () => {
  let s = `<rect x="0" y="0" width="640" height="380" rx="22" fill="${P.bgDeep}"/>`
  s += wallpaper({ x: 14, y: 14, w: 612, h: 352, r: 16, tone: 'ocean' })
  const mb = { x: 14, y: 14, w: 612, h: 34, app: 'Safari', menus: ['파일', '편집', '보기'], clock: '오후 3:30', status: ['battery', 'wifi', 'spotlight', 'control-center'] }
  s += menuBar(mb)
  const pos = menuBar.positions(mb)
  // 강조 테
  s += `<circle cx="${R(pos.wifi)}" cy="31" r="17" fill="none" stroke="${P.brand}" stroke-width="3"/>`
  s += `<circle cx="${R(pos.controlCenter)}" cy="31" r="17" fill="none" stroke="${UC}" stroke-width="3" stroke-dasharray="5 4"/>`
  // Wi-Fi 메뉴 판
  const px = pos.wifi - 250
  const py = 58
  const pw = 290
  s += card({ x: px, y: py, w: pw, h: 220, r: 16, fill: 'rgba(255,255,255,.96)', stroke: P.windowEdge, lip: 5 })
  s += text('Wi-Fi', { x: px + 20, y: py + 32, size: 20, weight: 800, anchor: 'start' })
  // 켜짐 스위치
  s += `<rect x="${R(px + pw - 70)}" y="${R(py + 17)}" width="50" height="28" rx="14" fill="${P.macBlue}"/><circle cx="${R(px + pw - 34)}" cy="${R(py + 31)}" r="11" fill="#fff"/>`
  s += `<path d="M${R(px + 14)} ${R(py + 58)}H${R(px + pw - 14)}" stroke="${P.windowEdge}" stroke-width="1.5"/>`
  // 연결된 네트워크
  s += `<rect x="${R(px + 10)}" y="${R(py + 68)}" width="${R(pw - 20)}" height="50" rx="10" fill="${alpha(P.macBlue, 0.1)}"/>`
  s += `<circle cx="${R(px + 38)}" cy="${R(py + 93)}" r="16" fill="${P.macBlue}"/>`
  s += icon('wifi', { x: px + 38, y: py + 94, size: 20, color: '#fff', sw: 2.6 })
  s += text('우리집 Wi-Fi', { x: px + 64, y: py + 93, size: 18, weight: 800, anchor: 'start', valign: 'middle' })
  // 다른 네트워크
  for (const [i, name] of ['이웃집 Wi-Fi', '카페 Wi-Fi'].entries()) {
    const ry = py + 146 + i * 40
    s += `<circle cx="${R(px + 38)}" cy="${R(ry)}" r="14" fill="${P.sidebar}"/>`
    s += icon('wifi', { x: px + 38, y: ry + 1, size: 17, color: P.inkSoft, sw: 2.4 })
    s += text(name, { x: px + 64, y: ry, size: 16, weight: 600, fill: P.inkSoft, anchor: 'start', valign: 'middle' })
  }
  s += callout({ x: Math.min(104, px - 80), y: py + 160, text: '연결된 Wi-Fi', to: [px + 12, py + 93], active: true, size: 16 })
  s += callout({ x: Math.min(560, 626 - 70), y: 150, text: '제어 센터', to: [pos.controlCenter, 48], size: 16 })
  return svg({ w: 640, h: 380, title: '메뉴 막대의 Wi-Fi 아이콘을 누르면 지금 연결된 Wi-Fi 이름이 보여요. 제어 센터에도 Wi-Fi가 있어요', body: s })
}

// ───────────────────────────── u7-packets ─────────────────────────────

/** 작은 사진(하늘·해·산). x,y = 왼쪽 위. missing = 빠진 조각 번호(1~4) */
function photo({ x = 0, y = 0, w = 120, h = 90, grid = false, missing = null, nums = false } = {}) {
  const id = uid('ph')
  let s = `<defs><clipPath id="${id}"><rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" rx="8"/></clipPath></defs>`
  s += `<g clip-path="url(#${id})"><rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" fill="${P.sky}"/>`
  s += `<circle cx="${R(x + w * 0.74)}" cy="${R(y + h * 0.3)}" r="${R(h * 0.14)}" fill="${P.sun}"/>`
  s += `<path d="M${R(x - 4)} ${R(y + h)}L${R(x + w * 0.3)} ${R(y + h * 0.42)}L${R(x + w * 0.52)} ${R(y + h * 0.72)}L${R(x + w * 0.68)} ${R(y + h * 0.55)}L${R(x + w + 4)} ${R(y + h)}Z" fill="${P.ok}"/>`
  s += `<path d="M${R(x + w * 0.3)} ${R(y + h * 0.42)}L${R(x + w * 0.38)} ${R(y + h * 0.56)}L${R(x + w * 0.22)} ${R(y + h * 0.56)}Z" fill="#fff" opacity=".85"/>`
  if (missing) {
    const mx = x + (missing % 2 === 0 ? w / 2 : 0)
    const my = y + (missing > 2 ? h / 2 : 0)
    s += `<rect x="${R(mx)}" y="${R(my)}" width="${R(w / 2)}" height="${R(h / 2)}" fill="#fff"/>`
    s += `<rect x="${R(mx + 3)}" y="${R(my + 3)}" width="${R(w / 2 - 6)}" height="${R(h / 2 - 6)}" rx="4" fill="none" stroke="${P.bad}" stroke-width="2.5" stroke-dasharray="6 4"/>`
    s += text('?', { x: mx + w / 4, y: my + h / 4, size: 24, weight: 900, fill: P.bad, valign: 'middle' })
  }
  if (grid) s += `<path d="M${R(x + w / 2)} ${R(y)}V${R(y + h)}M${R(x)} ${R(y + h / 2)}H${R(x + w)}" stroke="#fff" stroke-width="3" stroke-dasharray="6 4"/>`
  s += '</g>'
  s += `<rect x="${R(x)}" y="${R(y)}" width="${R(w)}" height="${R(h)}" rx="8" fill="none" stroke="${P.paperEdge}" stroke-width="2.5"/>`
  if (nums) {
    for (let i = 1; i <= 4; i++) {
      if (i === missing) continue
      const nx = x + (i % 2 === 0 ? w * 0.75 : w * 0.25)
      const ny = y + (i > 2 ? h * 0.75 : h * 0.25)
      s += numberBubble({ x: nx, y: ny, n: i, r: 11, color: P.woodDark })
    }
  }
  return s
}

ART['u7-packets'] = ({ lost = null, answer = true } = {}) => {
  let s = ''
  // 왼쪽: 원래 사진
  s += photo({ x: 18, y: 76, w: 132, h: 98, grid: true, nums: true })
  s += text('사진.jpg', { x: 84, y: 198, size: 16, weight: 800, mono: true })
  // 가운데: 길 그물
  const A = [176, 128]
  const Z = [470, 128]
  const nodes = { a: [250, 62], b: [330, 52], c: [400, 78], d: [240, 196], e: [322, 214], f: [404, 184], m: [320, 130] }
  const roads = [[A, nodes.a], [nodes.a, nodes.b], [nodes.b, nodes.c], [nodes.c, Z], [A, nodes.m], [nodes.m, Z], [A, nodes.d], [nodes.d, nodes.e], [nodes.e, nodes.f], [nodes.f, Z], [nodes.a, nodes.m], [nodes.m, nodes.e], [nodes.b, nodes.m]]
  s += roads.map(([p, q]) => `<path d="M${p[0]} ${p[1]}L${q[0]} ${q[1]}" stroke="#D5D9E2" stroke-width="10" stroke-linecap="round"/>`).join('')
  s += Object.values(nodes).map(([nx, ny]) => `<circle cx="${nx}" cy="${ny}" r="9" fill="#fff" stroke="${P.inkFaint}" stroke-width="2.5"/>`).join('')
  // 상자들 (서로 다른 길 위)
  const spots = { 1: [290, 57], 2: [436, 103], 3: [281, 205], 4: [362, 199] }
  for (const n of [1, 2, 3, 4]) {
    if (lost === n) continue
    s += parcel({ x: spots[n][0], y: spots[n][1], size: 52, n })
  }
  if (lost) {
    s += parcel({ x: 330, y: 280, size: 46, n: lost, lost: true })
    s += `<path d="M300 236Q290 256 304 268" fill="none" stroke="${P.bad}" stroke-width="2.5" stroke-dasharray="5 4"/>`
    s += text('길을 잃었어요', { x: 372, y: 286, size: 15, weight: 800, fill: P.badDark, anchor: 'start', valign: 'middle' })
  }
  // 오른쪽: 다시 조립한 사진
  s += photo({ x: 490, y: 76, w: 132, h: 98, grid: Boolean(lost), nums: true, missing: lost })
  if (lost) {
    // 퀴즈에서는 답을 미리 보여 주지 않아요 (answer: false → 고민하는 말풍선)
    s += speechBubble({ x: 452, y: 196, w: 182, text: answer ? `${lost}번만 다시 보내 주세요!` : `${lost}번이 없어요! 어쩌지?`, size: 15, tail: 'top', tailAt: 0.6 })
  } else {
    s += `<circle cx="618" cy="80" r="15" fill="${P.ok}"/>` + icon('check', { x: 618, y: 80, size: 20, color: '#fff', sw: 3.4 })
    s += text('다시 조립 완성!', { x: 556, y: 198, size: 16, weight: 800, fill: P.okDark })
  }
  // 단계 이름표
  const steps = [['나누기', 84], ['여러 길로 가요', 322], [lost ? '빠진 상자 찾기' : '번호대로 조립', 556]]
  if (!lost) steps.forEach(([t, lx], i) => {
    s += numberBubble({ x: lx - pill.measure({ text: t, size: 16 }).w / 2 - 13, y: 300, n: i + 1, r: 12, color: UC })
    s += pill({ x: lx, y: 300, text: t, size: 16, fill: '#fff', color: P.ink, stroke: alpha(P.ink, 0.14), sw: 1.5, lip: true })
  })
  return svg({
    w: 640, h: lost ? 310 : 326,
    title: lost
      ? (answer
        ? `번호 붙은 패킷 상자 4개 중 ${lost}번이 길을 잃었어요. 받는 쪽은 빠진 ${lost}번만 다시 보내 달라고 해요`
        : `번호 붙은 패킷 상자 4개 중 ${lost}번이 길을 잃어서, 받은 사진에 ${lost}번 조각이 비어 있어요`)
      :'사진을 번호 붙은 택배 상자(패킷) 4개로 나눠 여러 길로 보내고, 도착하면 번호대로 다시 조립해요',
    body: s,
  })
}

// ───────────────────────────── u7-url ─────────────────────────────

const URL_PARTS = [
  { t: 'https://', c: dark(URLC.scheme), key: 'scheme' },
  { t: 'www.example.com', c: dark(URLC.domain), key: 'domain' },
  { t: '/animals/cat.html', c: dark(URLC.path), key: 'path' },
]

function urlCard({ x = 16, y = 16, w = 608, parts, size = 21, dimKeys = [], lock = true } = {}) {
  let s = card({ x, y, w, h: 60, r: 30, fill: '#fff', stroke: P.windowEdge, lip: 4 })
  if (lock) s += icon('lock', { x: x + 30, y: y + 30, size: 20, color: P.inkSoft, sw: 2.4 })
  const run = parts.map((p) => ({ ...p, c: dimKeys.includes(p.key) ? P.inkFaint : p.c }))
  const tw = monoRun.width(run, size)
  const x0 = Math.max(x + (lock ? 50 : 24), x + w / 2 - tw / 2 + (lock ? 12 : 0))
  const r = monoRun(run, { x: x0, y: y + 30 + size * 0.36, size, weight: 800 })
  return { svg: s + r.svg, spans: r.spans }
}

ART['u7-url'] = ({ focus = 'all' } = {}) => {
  let s = ''
  if (focus === 'file') {
    const parts = [
      { t: 'file://', c: dark(URLC.file), key: 'scheme' },
      { t: '/Users/me/practice/hello.html', c: dark(URLC.path), key: 'path' },
    ]
    const u = urlCard({ parts, size: 21, lock: false })
    s += u.svg
    s += bracket({ x0: u.spans[0].x0, x1: u.spans[0].x1, y: 84, label: '내 맥북 안의 파일', color: URLC.file, size: 16 })
    s += bracket({ x0: u.spans[1].x0, x1: u.spans[1].x1, y: 84, label: '경로 (유닛 3에서 배운 그대로!)', color: URLC.path, size: 16 })
    // 아래: 경로 사슬
    const top = 156
    s += card({ x: 16, y: top, w: 608, h: 150, r: 22, fill: '#fff', lip: 5 })
    const iy = top + 62
    const chain = [
      { kind: 'drive', label: '/' }, { kind: 'folder', label: 'Users' }, { kind: 'home', label: 'me' }, { kind: 'folder', label: 'practice' }, { kind: 'file', label: 'hello.html' },
    ]
    const gap = 120
    chain.forEach((c, i) => {
      const cx = 76 + i * gap
      if (c.kind === 'drive') s += driveIcon({ x: cx, y: iy, size: 60, label: 'Macintosh HD', labelSize: 14 })
      else if (c.kind === 'file') s += fileIcon({ x: cx, y: iy, size: 60, ext: 'html', label: c.label, labelSize: 15 })
      else s += folderIcon({ x: cx, y: iy, size: 58, label: c.label, labelSize: 15, glyph: c.kind === 'home' ? 'house' : null })
      if (i < chain.length - 1) s += arrow({ from: [cx + 36, iy], to: [cx + gap - 36, iy], color: URLC.path, width: 3 })
    })
    return svg({ w: 640, h: 320, title: '주소 file:///Users/me/practice/hello.html: file://은 내 맥북 안의 파일, 뒤쪽은 Macintosh HD > Users > me > practice > hello.html 경로예요', body: s })
  }

  const dimKeys = focus === 'path' ? ['scheme', 'domain'] : []
  const u = urlCard({ parts: URL_PARTS, dimKeys })
  s += u.svg
  if (focus === 'path') {
    const p = u.spans[2]
    s += `<rect x="${R(p.x0 - 4)}" y="24" width="${R(p.x1 - p.x0 + 10)}" height="44" rx="10" fill="none" stroke="${URLC.path}" stroke-width="3"/>`
    // 두 줄 비교: 웹사이트 컴퓨터 vs 내 맥북 — 둘 다 맨 앞 / 에서 시작해 / 로 폴더를 나눠요
    const rows = [
      { top: 92, who: '웹사이트 컴퓨터', ico: 'globe', color: URLC.domain, path: '/animals/cat.html', chain: [{ f: 'animals' }, { file: 'cat.html', ext: 'html' }] },
      { top: 226, who: '내 맥북', ico: 'desktop', color: P.brand, path: '/Users/me/Documents/숙제.txt', chain: [{ f: 'Users' }, { f: 'me', home: true }, { f: 'Documents', glyph: 'doc' }, { file: '숙제.txt', ext: 'txt' }] },
    ]
    for (const r of rows) {
      s += card({ x: 16, y: r.top, w: 608, h: 122, r: 20, fill: '#fff', lip: 4 })
      const pw = pill.measure({ text: r.who, size: 15, icon: r.ico }).w
      s += pill({ x: 32 + pw / 2, y: r.top + 22, text: r.who, size: 15, icon: r.ico, fill: soft(r.color), color: dark(r.color) })
      s += text(r.path, { x: 32 + pw + 14, y: r.top + 22, size: 17, weight: 800, fill: dark(URLC.path), anchor: 'start', valign: 'middle', mono: true })
      const iy = r.top + 66
      r.chain.forEach((c, i) => {
        const cx = 120 + i * 140
        s += text('/', { x: cx - 64, y: iy, size: 34, weight: 900, fill: URLC.path, valign: 'middle', mono: true })
        if (c.file) s += fileIcon({ x: cx, y: iy, size: 46, ext: c.ext, label: c.file, labelSize: 16 })
        else s += folderIcon({ x: cx, y: iy, size: 46, label: c.f, labelSize: 16, glyph: c.home ? 'house' : (c.glyph ?? null) })
      })
    }
    return svg({ w: 640, h: 362, title: '웹 주소의 경로 /animals/cat.html은 웹사이트 컴퓨터의 animals 폴더 속 cat.html 파일이에요. 맥의 /Users/me/Documents/숙제.txt처럼 / 로 폴더를 나눠요', body: s })
  }

  // focus 'all': 세 조각 + 비유 그림
  const labels = [['가는 길', URLC.scheme], ['도메인 = 가게 이름', URLC.domain], ['경로 = 가게 안 위치', URLC.path]]
  u.spans.forEach((sp, i) => {
    s += bracket({ x0: sp.x0, x1: sp.x1, y: 84, label: i === 0 ? '' : labels[i][0], color: labels[i][1], size: 16 })
  })
  s += pill({ x: (u.spans[0].x0 + u.spans[0].x1) / 2, y: 118, text: labels[0][0], size: 16, fill: '#fff', color: dark(URLC.scheme), stroke: URLC.scheme, sw: 2 })
  // 비유 카드 셋
  const top = 160
  const cards = [
    { cx: 112, color: URLC.scheme, title: '암호화된 길' },
    { cx: 320, color: URLC.domain, title: 'example 가게' },
    { cx: 528, color: URLC.path, title: '가게 안 위치' },
  ]
  for (const c of cards) s += card({ x: c.cx - 96, y: top, w: 192, h: 150, r: 20, fill: soft(c.color), stroke: c.color, sw: 2, lip: 4 })
  // 1) 길 + 잠긴 상자
  s += `<path d="M30 ${top + 92}H194" stroke="#C9CED8" stroke-width="16" stroke-linecap="round"/><path d="M30 ${top + 92}H194" stroke="#fff" stroke-width="3" stroke-dasharray="8 8"/>`
  s += parcel({ x: 112, y: top + 62, size: 54, lock: true })
  // 2) 가게
  s += shop({ x: 320, y: top + 112, w: 112, sign: 'example.com' })
  // 3) 폴더 → 파일
  s += folderIcon({ x: 486, y: top + 62, size: 50 })
  s += arrow({ from: [514, top + 62], to: [546, top + 62], color: URLC.path, width: 3 })
  s += fileIcon({ x: 576, y: top + 62, size: 50, ext: 'html' })
  s += text('animals › cat.html', { x: 528, y: top + 112, size: 14, weight: 800, fill: dark(URLC.path), mono: true })
  for (const c of cards) s += text(c.title, { x: c.cx, y: top + 136, size: 16, weight: 800, fill: dark(c.color) })
  return svg({ w: 640, h: 326, title: '웹 주소 https://www.example.com/animals/cat.html: https는 가는 길, www.example.com은 도메인(가게 이름), /animals/cat.html은 경로(가게 안 위치)예요', body: s })
}

// ───────────────────────────── u7-https ─────────────────────────────

ART['u7-https'] = () => {
  let s = ''
  const lanes = [
    { y: 78, scheme: 'http://', color: P.warn, note: '누구나 읽을 수 있어요', peek: '내일 3시에 놀이터!', locked: false },
    { y: 228, scheme: 'https://', color: P.ok, note: '열쇠가 없으면 못 읽어요', peek: 'x7#Qk%2@pZ!', locked: true },
  ]
  for (const L of lanes) {
    s += card({ x: 14, y: L.y - 64, w: 612, h: 136, r: 22, fill: '#fff', lip: 4 })
    s += pill({ x: 82, y: L.y - 38, text: L.scheme, size: 17, fill: L.color, color: '#fff', mono: true, weight: 800, icon: L.locked ? 'lock' : null })
    // 길
    s += `<path d="M120 ${L.y + 34}H520" stroke="#C9CED8" stroke-width="14" stroke-linecap="round"/><path d="M120 ${L.y + 34}H520" stroke="#fff" stroke-width="3" stroke-dasharray="8 8"/>`
    s += laptop({ x: 78, y: L.y - 8, w: 70 })
    s += serverRack({ x: 548, y: L.y - 40, w: 56, h: 82, units: 3 })
    if (L.locked) {
      s += parcel({ x: 250, y: L.y + 6, size: 58, lock: true, color: '#C9A07A' })
    } else {
      // 엽서: 글이 그대로 보여요
      s += `<g transform="rotate(-6 250 ${L.y + 8})"><rect x="206" y="${L.y - 18}" width="92" height="58" rx="5" fill="${P.shadow}" transform="translate(2 4)"/><rect x="206" y="${L.y - 18}" width="92" height="58" rx="5" fill="#FFFBF0" stroke="${P.lineStrong}" stroke-width="2"/>` +
        `<rect x="276" y="${L.y - 12}" width="16" height="18" rx="2" fill="${P.bad}"/>` + textBars({ x: 214, y: L.y - 2, w: 52, rows: 3, gap: 12, thick: 5, color: P.inkFaint }) + '</g>'
    }
    // 엿보는 눈 + 보이는 글자
    s += `<circle cx="352" cy="${L.y - 4}" r="20" fill="${P.sidebar}"/>` + icon('eye', { x: 352, y: L.y - 4, size: 28, color: P.inkSoft, sw: 2 })
    s += speechBubble({ x: 380, y: L.y - 52, w: 156, text: L.peek, size: 15, tail: 'left', tailAt: 0.62, color: L.locked ? P.inkFaint : P.ink })
    s += text(L.note, { x: 320, y: L.y + 62, size: 16, weight: 800, fill: dark(L.color) })
  }
  return svg({ w: 640, h: 310, title: 'http는 엽서처럼 중간에서 누구나 읽을 수 있고, https는 암호화된 잠긴 상자라서 열쇠가 없으면 읽을 수 없어요', body: s })
}

// ───────────────────────────── u7-address-bar ─────────────────────────────

ART['u7-address-bar'] = () => {
  let s = ''
  const parts = [
    { t: 'https://', c: dark(URLC.scheme) }, { t: 'example.com', c: dark(URLC.domain) }, { t: '/', c: dark(URLC.path) }, { t: '#/lesson/web-2-url', c: P.inkSoft },
  ]
  s += browserWin({ x: 14, y: 14, w: 612, h: 140, parts, selected: true, urlSize: 17, bar: 54, body: textBars({ x: 30, y: 28, w: 300, rows: 3, gap: 16 }) })
  const fx = 14 + 78 + 12
  const sz = 17
  const run = monoRun.width(parts.slice(0, 3), sz)
  s += callout({ x: 500, y: 118, text: '# 뒤 = 지금 보는 레슨', to: [fx + run + 5, 56], size: 15 })
  // 단축키
  s += comboKeys(['⌘', 'L'], { x: 170, y: 186, h: 64 })
  s += text('주소 고르기', { x: 170, y: 278, size: 17, weight: 800, fill: P.ink })
  s += comboKeys(['⌘', 'C'], { x: 470, y: 186, h: 64 })
  s += text('복사하기', { x: 470, y: 278, size: 17, weight: 800, fill: P.ink })
  s += arrow({ from: [268, 218], to: [372, 218], color: UC, width: 3.5 })
  return svg({ w: 640, h: 296, title: 'command+L로 주소창의 주소를 고르고, command+C로 복사해요. 주소 끝의 # 뒤는 지금 보고 있는 레슨이에요', body: s })
}

// ───────────────────────────── u7-restaurant ─────────────────────────────

ART['u7-restaurant'] = () => {
  let s = `<rect x="0" y="0" width="640" height="360" rx="24" fill="#FFF1DC"/>`
  // 바닥 타일
  s += `<rect x="0" y="282" width="640" height="78" rx="0" fill="#F3DDBD"/><path d="M0 282H640" stroke="${P.woodDark}" stroke-width="3"/>`
  for (let i = 0; i < 11; i++) s += `<path d="M${i * 64} 282L${i * 64 - 30} 360" stroke="#E6C9A2" stroke-width="2"/>`
  // 주방 칸(오른쪽): 타일 벽
  s += `<rect x="452" y="18" width="172" height="264" rx="14" fill="#E9F4FB" stroke="#B9D7F0" stroke-width="2"/>`
  for (let r = 0; r < 6; r++) for (let c = 0; c < 4; c++) s += `<rect x="${462 + c * 40}" y="${30 + r * 40}" width="34" height="34" rx="4" fill="#fff" opacity=".7"/>`
  s += `<rect x="440" y="230" width="196" height="54" rx="8" fill="${P.aluDark}" stroke="${P.aluEdge}" stroke-width="2"/>`
  s += serverRack({ x: 492, y: 104, w: 96, h: 124, units: 2, face: true, hat: true })
  // 손님 탁자(왼쪽)
  s += `<rect x="24" y="226" width="150" height="14" rx="6" fill="${P.wood}" stroke="${P.woodDark}" stroke-width="2"/><path d="M50 240V282M148 240V282" stroke="${P.woodDark}" stroke-width="6" stroke-linecap="round"/>`
  s += mascot({ x: 98, y: 226, size: 78, mood: 'happy' })
  // 브라우저 점원(가운데): Safari 얼굴 + 나비넥타이 + 몸
  const wx = 296
  s += `<rect x="${wx - 34}" y="176" width="68" height="84" rx="22" fill="#fff" stroke="${P.lineStrong}" stroke-width="2.5"/>`
  s += `<path d="M${wx - 14} 182L${wx} 192L${wx + 14} 182L${wx + 14} 200L${wx} 192L${wx - 14} 200Z" fill="${P.bad}" stroke="${P.badDark}" stroke-width="2" stroke-linejoin="round"/>`
  s += `<path d="M${wx - 22} 262V280M${wx + 22} 262V280" stroke="${P.inkSoft}" stroke-width="10" stroke-linecap="round"/>`
  s += appIcon({ x: wx, y: 140, size: 76, kind: 'safari' })
  // 쟁반 (응답: 파일들)
  s += `<path d="M${wx + 36} 222H${wx + 116}" stroke="${P.aluEdge}" stroke-width="6" stroke-linecap="round"/><path d="M${wx + 30} 222L${wx + 40} 212" stroke="${P.inkSoft}" stroke-width="5" stroke-linecap="round"/>`
  s += fileIcon({ x: wx + 58, y: 196, size: 36, ext: 'html' })
  s += fileIcon({ x: wx + 96, y: 196, size: 36, ext: 'png' })
  // 주문서 (요청)
  s += `<g transform="rotate(-4 300 60)"><rect x="232" y="34" width="150" height="50" rx="6" fill="#fff" stroke="${P.lineStrong}" stroke-width="2"/><path d="M232 46H382" stroke="${P.bad}" stroke-width="2" opacity=".5"/>` +
    text('cat.html 주세요!', { x: 307, y: 66, size: 16, weight: 800, fill: P.ink }) + '</g>'
  // 화살표
  s += arrow({ from: [390, 70], to: [496, 104], curve: -18, color: URLC.scheme, width: 3.5, label: '① 요청', labelSize: 15 })
  s += arrow({ from: [488, 196], to: [424, 210], curve: 10, color: URLC.path, width: 3.5, label: '② 응답', labelSize: 15 })
  s += arrow({ from: [250, 214], to: [176, 192], curve: 10, color: UC, width: 3.5, label: '③ 그려 줘요', labelSize: 15 })
  // 역할 이름표
  const roles = [['나 = 손님', 98], ['브라우저 = 점원', wx], ['서버 = 주방', 540]]
  for (const [t, rx] of roles) s += pill({ x: rx, y: 318, text: t, size: 16, fill: '#fff', color: P.ink, stroke: alpha(P.ink, 0.14), sw: 1.5, lip: true })
  return svg({ w: 640, h: 360, title: '식당 비유: 나는 손님, 브라우저는 주문을 전하는 점원, 서버는 주방이에요. 브라우저가 cat.html을 요청하면 서버가 파일을 응답으로 보내고, 브라우저가 화면에 그려 줘요', body: s })
}

// ───────────────────────────── u7-server ─────────────────────────────

ART['u7-server'] = () => {
  let s = ''
  const cx = 320
  s += `<circle cx="${cx}" cy="150" r="118" fill="${soft(UC)}"/>`
  // 연결선 (여러 기기 → 서버)
  const left = [[92, 70], [76, 160], [100, 250]]
  const right = [[548, 70], [566, 160], [540, 250]]
  for (const [dx, dy] of [...left, ...right]) {
    const tx = dx < cx ? cx - 64 : cx + 64
    s += `<path d="M${dx} ${dy}Q${R((dx + tx) / 2)} ${R((dy + 150) / 2 - 10)} ${tx} 150" fill="none" stroke="${UC}" stroke-width="3" stroke-dasharray="7 6" opacity=".8"/>`
  }
  s += serverRack({ x: cx - 66, y: 48, w: 132, h: 204, units: 3, face: true, files: ['html', 'png', 'css'] })
  // 기기들
  s += laptop({ x: 92, y: 44, w: 72 })
  s += handheld({ x: 76, y: 160, h: 74, ratio: 0.5, tone: 'ocean' })
  s += handheld({ x: 100, y: 250, h: 62, ratio: 1.35, tone: 'violet' })
  s += laptop({ x: 548, y: 44, w: 72, tone: 'ocean' })
  s += handheld({ x: 566, y: 160, h: 74, ratio: 0.5, tone: 'violet' })
  s += handheld({ x: 540, y: 250, h: 62, ratio: 1.35, tone: 'ocean' })
  // 이름표
  s += pill({ x: cx, y: 20, text: '서버도 컴퓨터예요', size: 17, fill: UC, color: '#fff', weight: 800, lip: true })
  s += callout({ x: 178, y: 300, text: '웹사이트 파일 보관', to: [cx - 40, 214], size: 15 })
  s += pill({ x: 470, y: 300, text: '하루 종일 켜져 있어요', size: 15, fill: '#fff', color: P.ink, stroke: alpha(P.ink, 0.14), sw: 1.5, lip: true, icon: 'clock' })
  return svg({ w: 640, h: 322, title: '서버도 컴퓨터예요. 웹사이트 파일을 보관하다가 여러 기기에서 온 요청에 파일을 보내 주고, 하루 종일 켜져 있어요', body: s })
}

// ───────────────────────────── u7-404 ─────────────────────────────

ART['u7-404'] = () => {
  let s = ''
  const parts = [{ t: 'https://www.example.com/animals/', c: P.inkSoft }, { t: 'unicorn.html', c: P.badDark, bg: alpha(P.bad, 0.14) }]
  const body = (() => {
    let b = text('404', { x: 170, y: 120, size: 84, weight: 900, fill: P.bad, mono: true })
    b += text('Not Found', { x: 170, y: 162, size: 26, weight: 800, fill: P.ink, mono: true })
    b += text('찾을 수 없어요', { x: 170, y: 196, size: 18, weight: 700, fill: P.inkSoft })
    b += mascot({ x: 440, y: 210, size: 92, mood: 'oops' })
    return b
  })()
  s += browserWin({ x: 14, y: 14, w: 612, h: 262, parts, urlSize: 16, body })
  s += speechBubble({ x: 380, y: 64, w: 230, text: '그런 메뉴(파일)는 없어요!', size: 16, tail: 'bottom', tailAt: 0.32 })
  return svg({ w: 640, h: 292, title: '없는 파일 unicorn.html을 주문하면 서버가 404 Not Found(찾을 수 없어요)라고 답해요', body: s })
}

// ───────────────────────────── u7-html-file ─────────────────────────────

ART['u7-html-file'] = () => {
  let s = ''
  const lines = ['<h1>안녕, 웹!</h1>', '<p>웹페이지가 돼요.</p>']
  const cc = codeCard({ x: 14, y: 40, w: 268, lines, size: 17, file: 'hello.html', numbers: false })
  s += cc.svg
  s += pill({ x: 148, y: 20, text: '파일 속 글자', size: 16, fill: P.ink, color: '#fff', weight: 800 })
  const body = text('안녕, 웹!', { x: 24, y: 64, size: 34, weight: 900, fill: P.ink, anchor: 'start' }) +
    text('웹페이지가 돼요.', { x: 24, y: 108, size: 18, weight: 500, fill: P.ink, anchor: 'start' }) +
    textBars({ x: 24, y: 140, w: 180, rows: 2, gap: 16, thick: 6 })
  s += browserWin({ x: 338, y: 40, w: 288, h: 214, url: 'example.com/hello.html', urlSize: 13, body })
  s += pill({ x: 482, y: 20, text: '브라우저가 그린 모습', size: 16, fill: UC, color: '#fff', weight: 800 })
  s += arrow({ from: [288, 120], to: [334, 120], color: UC, width: 4 })
  // 줄과 결과 잇기
  s += pill({ x: 148, y: 196, text: 'h1 → 큰 제목', size: 15, fill: soft(P.brand), color: P.brandDark })
  s += pill({ x: 148, y: 232, text: 'p → 보통 문단', size: 15, fill: soft(P.brand), color: P.brandDark })
  s += sparkle({ x: 610, y: 20, size: 14 })
  return svg({ w: 640, h: 270, title: 'HTML 파일 hello.html 속 글자(태그)를 브라우저가 읽고 큰 제목과 문단으로 그려 줘요', body: s })
}

// ───────────────────────────── u7-tags ─────────────────────────────

ART['u7-tags'] = () => {
  let s = ''
  const size = 34
  const parts = [{ t: '<h1>', c: P.brandDark }, { t: '내 첫 웹페이지', c: P.ink }, { t: '<', c: P.brandDark }, { t: '/', c: P.badDark }, { t: 'h1>', c: P.brandDark }]
  const tw = monoRun.width(parts, size)
  const x0 = 320 - tw / 2
  s += card({ x: x0 - 26, y: 34, w: tw + 52, h: 76, r: 20, fill: '#fff', lip: 5 })
  const r = monoRun(parts, { x: x0, y: 72 + size * 0.36, size, weight: 800 })
  s += r.svg
  const open = r.spans[0]
  const mid = r.spans[1]
  const close = { x0: r.spans[2].x0, x1: r.spans[4].x1 }
  s += bracket({ x0: open.x0, x1: open.x1, y: 120, label: '여는 태그', color: P.brand, size: 16 })
  s += bracket({ x0: mid.x0, x1: mid.x1, y: 120, label: '내용', color: P.inkSoft, size: 16 })
  s += bracket({ x0: close.x0, x1: close.x1, y: 120, label: '닫는 태그', color: P.brand, size: 16 })
  s += callout({ x: close.x1 - 10, y: 16, text: '/ 가 붙어요', to: [(r.spans[3].x0 + r.spans[3].x1) / 2, 50], size: 15 })
  // 아래: 문단 예시 + 브라우저 결과
  const p2 = [{ t: '<p>', c: P.brandDark }, { t: '고양이를 좋아해요.', c: P.ink }, { t: '</p>', c: P.brandDark }]
  const tw2 = monoRun.width(p2, 22)
  s += card({ x: 30, y: 200, w: tw2 + 40, h: 56, r: 16, fill: '#fff', lip: 4 })
  s += monoRun(p2, { x: 50, y: 228 + 22 * 0.36, size: 22, weight: 700 }).svg
  s += arrow({ from: [tw2 + 82, 228], to: [tw2 + 132, 228], color: UC, width: 3.5 })
  s += card({ x: tw2 + 142, y: 200, w: 608 - tw2 - 128, h: 56, r: 16, fill: soft(UC), stroke: UC, lip: 4 })
  s += text('고양이를 좋아해요.', { x: tw2 + 142 + (608 - tw2 - 128) / 2, y: 228, size: 19, weight: 500, valign: 'middle', maxWidth: 608 - tw2 - 150 })
  return svg({ w: 640, h: 276, title: '태그는 이름표예요. 여는 태그 <h1>과 닫는 태그 </h1> 사이에 내용을 넣어요. 닫는 태그에는 /가 붙어요', body: s })
}

// ───────────────────────────── u7-code (퀴즈용 코드 카드) ─────────────────────────────

ART['u7-code'] = ({ lines = ['<h1>안녕!</h1>'], file = 'index.html' } = {}) => {
  const size = 22
  const w = 612
  const cc = codeCard({ x: 14, y: 10, w, lines, size, file })
  return svg({ w: 640, h: cc.h + 26, title: `코드 (${file}): ${lines.join(' ')}`, body: cc.svg })
}

// ───────────────────────────── u7-search ─────────────────────────────

ART['u7-search'] = ({ mode = 'keywords' } = {}) => {
  let s = ''
  if (mode === 'ads') {
    const query = '줄넘기 잘하는 법'
    let b = ''
    b += `<rect x="24" y="16" width="420" height="40" rx="20" fill="#fff" stroke="${P.windowEdge}" stroke-width="2"/>`
    b += icon('search', { x: 46, y: 36, size: 20, color: P.inkSoft, sw: 2.6 })
    b += text(query, { x: 66, y: 36, size: 17, weight: 700, anchor: 'start', valign: 'middle' })
    const results = [
      { ad: true, title: '줄넘기 특가! 오늘만 50% 할인', url: 'shop.example.com' },
      { title: '줄넘기 잘하는 법 5단계', url: 'sports.example.org' },
      { title: '초보자를 위한 줄넘기 연습', url: 'kids.example.kr' },
    ]
    results.forEach((r, i) => {
      const ry = 76 + i * 70
      if (r.ad) b += `<rect x="16" y="${ry - 8}" width="560" height="66" rx="12" fill="${P.warnSoft}" stroke="${P.warn}" stroke-width="2.5"/>`
      let tx = 30
      if (r.ad) {
        b += tag('광고', 54, ry + 10, P.warnDark, 14)
        tx = 82
      }
      b += text(r.title, { x: tx, y: ry + 10, size: 18, weight: 800, fill: P.macBlue, anchor: 'start', valign: 'middle', maxWidth: 470 })
      b += text(r.url, { x: 30, y: ry + 36, size: 14, weight: 600, fill: P.okDark, anchor: 'start', valign: 'middle', mono: true })
      b += textBars({ x: 210, y: ry + 36, w: 300, rows: 1, thick: 6 })
    })
    s += macWindow({ x: 14, y: 14, w: 612, h: 296, title: '검색', body: b, bar: 32 })
    // 말풍선 선이 '광고' 꼬리표 글자를 가리지 않게, 광고 칸 오른쪽 빈 곳을 가리켜요
    s += callout({ x: 548, y: 298, text: '광고 표시!', to: [586, 150], active: true, size: 16 })
    return svg({ w: 640, h: 326, title: '검색 결과 맨 위에 광고 표시가 붙은 결과가 있어요. 광고는 돈을 내고 올린 거예요', body: s })
  }
  // keywords: 긴 질문 → 핵심 낱말
  s += mascot({ x: 64, y: 150, size: 84, mood: 'think' })
  s += speechBubble({ x: 120, y: 26, w: 360, text: '목성에는 달 같은 게 몇 개나 있을까?', size: 18, tail: 'left', tailAt: 0.7 })
  s += arrow({ from: [300, 102], to: [300, 150], color: UC, width: 4, label: '핵심만 쏙!', labelSize: 15 })
  s += `<rect x="96" y="170" width="448" height="56" rx="28" fill="#fff" stroke="${UC}" stroke-width="3"/><rect x="96" y="176" width="448" height="56" rx="28" fill="${P.shadow}" opacity=".5"/><rect x="96" y="170" width="448" height="56" rx="28" fill="#fff" stroke="${UC}" stroke-width="3"/>`
  s += icon('search', { x: 128, y: 198, size: 26, color: dark(UC), sw: 2.6 })
  const words = ['목성', '위성', '개수']
  let wx = 160
  words.forEach((wd, i) => {
    const m = pill.measure({ text: wd, size: 20 })
    s += pill({ x: wx + m.w / 2, y: 198, text: wd, size: 20, fill: soft(['#5B5BF7', '#2D9CDB', '#1FB57A'][i]), color: dark(['#5B5BF7', '#2D9CDB', '#1FB57A'][i]), stroke: ['#5B5BF7', '#2D9CDB', '#1FB57A'][i], sw: 2 })
    wx += m.w + 10
  })
  s += text('핵심 낱말 2~3개', { x: 320, y: 262, size: 17, weight: 800, fill: dark(UC) })
  return svg({ w: 640, h: 280, title: '긴 질문 대신 핵심 낱말(목성, 위성, 개수)만 검색창에 넣어요', body: s })
}

// ───────────────────────────── u7-check3 ─────────────────────────────

ART['u7-check3'] = () => {
  let s = ''
  const items = [
    { ico: 'user', q: '누가?', a: '글쓴이·기관', color: P.brand },
    { ico: 'clock', q: '언제?', a: '쓴 날짜', color: P.info },
    { ico: 'link', q: '다른 곳은?', a: '여러 곳 비교', color: P.ok },
  ]
  items.forEach((it, i) => {
    const cx = 114 + i * 206
    s += card({ x: cx - 92, y: 40, w: 184, h: 196, r: 22, fill: '#fff', stroke: it.color, sw: 2.5, lip: 5 })
    s += numberBubble({ x: cx - 70, y: 62, n: i + 1, r: 13, color: it.color })
    s += `<circle cx="${cx}" cy="108" r="40" fill="${soft(it.color)}"/>`
    s += icon(it.ico, { x: cx, y: 108, size: 44, color: dark(it.color), sw: 2.2 })
    s += text(it.q, { x: cx, y: 180, size: 24, weight: 900, fill: dark(it.color) })
    s += text(it.a, { x: cx, y: 212, size: 16, weight: 700, fill: P.inkSoft })
  })
  s += pill({ x: 320, y: 20, text: '믿을 수 있는 정보일까? 세 가지 질문', size: 16, fill: UC, color: '#fff', weight: 800, lip: true })
  return svg({ w: 640, h: 252, title: '믿을 수 있는 정보인지 세 가지를 물어봐요: 누가 썼나요, 언제 썼나요, 다른 곳에서도 같은 말을 하나요', body: s })
}

// ───────────────────────────── u7-cloud ─────────────────────────────

ART['u7-cloud'] = () => {
  let s = ''
  s += cloud({ x: 150, y: 10, w: 340, h: 170, fill: '#fff', stroke: '#9CC9EE', sw: 3 })
  // 구름 속 서버들
  s += `<rect x="236" y="92" width="168" height="74" rx="14" fill="${soft(P.info)}"/>`
  for (let i = 0; i < 3; i++) s += serverRack({ x: 246 + i * 52, y: 100, w: 44, h: 58, units: 3 })
  s += text('구름 속에는 서버!', { x: 320, y: 72, size: 18, weight: 800, fill: dark(P.info) })
  // 기기들 + 오르내리는 화살표
  const devs = [
    { x: 92, kind: 'laptop', label: '맥북' },
    { x: 250, kind: 'phone', label: 'iPhone' },
    { x: 390, kind: 'tablet', label: 'iPad' },
    { x: 548, kind: 'laptop2', label: '다른 컴퓨터' },
  ]
  for (const d of devs) {
    const topY = 236
    s += arrow({ from: [d.x, topY - 12], to: [320 + (d.x - 320) * 0.4, 176], color: UC, width: 3, head: 'both', dashed: true })
    if (d.kind === 'laptop') s += laptop({ x: d.x, y: topY, w: 96 })
    else if (d.kind === 'laptop2') s += laptop({ x: d.x, y: topY, w: 96, tone: 'ocean' })
    else if (d.kind === 'phone') s += handheld({ x: d.x, y: topY + 34, h: 72, ratio: 0.5 })
    else s += handheld({ x: d.x, y: topY + 34, h: 66, ratio: 1.3, tone: 'violet' })
    s += text(d.label, { x: d.x, y: 334, size: 16, weight: 800, fill: P.ink })
  }
  s += fileIcon({ x: 470, y: 52, size: 44, ext: 'pdf' })
  s += sparkle({ x: 120, y: 40, size: 16 })
  return svg({ w: 640, h: 348, title: '클라우드: 구름 속에는 서버 컴퓨터가 있어요. 맥북, iPhone, iPad 같은 여러 기기가 서버에 있는 같은 파일을 주고받아요', body: s })
}

// ───────────────────────────── u7-icloud ─────────────────────────────

ART['u7-icloud'] = () => {
  let s = ''
  const x = 14
  const y = 14
  const w = 440
  const h = 300
  const sbW = 150
  const id = uid('icw')
  s += `<defs><clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12"/></clipPath></defs>`
  s += `<rect x="${x + 2}" y="${y + 8}" width="${w}" height="${h}" rx="12" fill="${P.shadow}"/>`
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="#fff"/>`
  s += `<g clip-path="url(#${id})"><rect x="${x}" y="${y}" width="${sbW}" height="${h}" fill="${P.sidebar}"/><path d="M${x + sbW} ${y}V${y + h}" stroke="${P.windowEdge}"/>`
  const rows = [
    { head: '즐겨찾기' }, { name: '최근 항목', ico: 'clock' }, { name: '데스크탑', ico: 'desktop' }, { name: '문서', ico: 'doc' }, { name: '다운로드', ico: 'download' },
    { head: 'iCloud' }, { name: 'iCloud Drive', ico: 'cloud', sel: true },
  ]
  let ry = y + 58
  let ringY = 0
  for (const r of rows) {
    if (r.head) {
      ry += 6
      s += text(r.head, { x: x + 14, y: ry, size: 13, weight: 800, fill: P.inkFaint, anchor: 'start', valign: 'middle' })
      ry += 28
      continue
    }
    if (r.sel) {
      s += `<rect x="${x + 8}" y="${ry - 15}" width="${sbW - 16}" height="30" rx="7" fill="${alpha(P.ink, 0.1)}"/>`
      ringY = ry
    }
    s += icon(r.ico, { x: x + 26, y: ry, size: 18, color: P.macBlue, sw: 2 })
    s += text(r.name, { x: x + 42, y: ry, size: 15, weight: r.sel ? 800 : 500, fill: P.ink, anchor: 'start', valign: 'middle' })
    ry += 30
  }
  // 도구 막대 + 항목
  s += `<path d="M${x + sbW} ${y + 46}H${x + w}" stroke="${P.windowEdge}"/>`
  s += text('iCloud Drive', { x: x + sbW + 18, y: y + 24, size: 17, weight: 800, anchor: 'start', valign: 'middle' })
  const items = [{ name: '발표.pdf' }, { name: '독서록.txt' }, { name: '여행 사진', kind: 'folder' }, { name: '그림.png' }]
  items.forEach((it, i) => {
    const ix = x + sbW + 70 + (i % 2) * 140
    const iy = y + 104 + Math.floor(i / 2) * 110
    s += itemIcon(it, { x: ix, y: iy, size: 56, labelSize: 15 })
  })
  s += '</g>'
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="12" fill="none" stroke="${P.windowEdge}" stroke-width="1.2"/>`
  s += trafficLights({ x: x + 18, y: y + 22, r: 6.5 })
  s += `<rect x="${x + 5}" y="${ringY - 18}" width="${sbW - 10}" height="36" rx="10" fill="none" stroke="${P.brand}" stroke-width="3"/>`
  // 오른쪽: 구름 ↔ iPhone
  s += cloud({ x: 486, y: 50, w: 130, h: 76, fill: '#fff', stroke: '#9CC9EE', sw: 3 })
  s += text('Apple 서버', { x: 551, y: 104, size: 15, weight: 800, fill: dark(P.info) })
  s += arrow({ from: [470, 236], to: [520, 140], curve: -14, color: UC, width: 3, head: 'both', dashed: true })
  s += handheld({ x: 586, y: 220, h: 84, ratio: 0.5 })
  s += arrow({ from: [580, 172], to: [570, 138], color: UC, width: 3, head: 'both', dashed: true })
  s += text('iPhone', { x: 586, y: 282, size: 15, weight: 800 })
  return svg({ w: 640, h: 330, title: 'Finder 사이드바의 iCloud 아래 iCloud Drive에 넣은 파일은 Apple 서버에도 저장돼서, 같은 계정의 iPhone에서도 열 수 있어요', body: s })
}

// ───────────────────────────── u7-share ─────────────────────────────

ART['u7-share'] = () => {
  let s = ''
  s += cloud({ x: 160, y: 40, w: 220, h: 130, fill: '#fff', stroke: '#9CC9EE', sw: 3 })
  s += fileIcon({ x: 270, y: 112, size: 58, ext: 'pdf', label: '발표.pdf', labelSize: 15 })
  s += pill({ x: 270, y: 204, text: '공유 링크', size: 16, fill: P.info, color: '#fff', weight: 800, icon: 'link', lip: true })
  // 왼쪽: 깜빡이 + 보호자 확인
  s += mascot({ x: 74, y: 214, size: 84, mood: 'think' })
  s += pill({ x: 76, y: 244, text: '보호자와 확인', size: 15, fill: '#fff', color: P.ink, stroke: alpha(P.ink, 0.14), sw: 1.5, icon: 'shield', lip: true })
  // 오른쪽 위: 친구 ✓
  s += card({ x: 436, y: 30, w: 188, h: 104, r: 20, fill: P.okSoft, stroke: P.ok, sw: 2.5, lip: 4 })
  s += `<circle cx="490" cy="78" r="28" fill="#fff"/>` + icon('user', { x: 490, y: 78, size: 36, color: P.okDark, sw: 2.2 })
  s += `<circle cx="580" cy="62" r="17" fill="${P.ok}"/>` + icon('check', { x: 580, y: 62, size: 22, color: '#fff', sw: 3.4 })
  s += text('보낼 친구', { x: 566, y: 104, size: 16, weight: 800, fill: P.okDark })
  // 오른쪽 아래: 모르는 사람들 ✗
  s += card({ x: 436, y: 160, w: 188, h: 116, r: 20, fill: P.badSoft, stroke: P.bad, sw: 2.5, lip: 4 })
  for (const [ux, uy] of [[474, 202], [512, 196], [550, 204]]) s += `<circle cx="${ux}" cy="${uy}" r="18" fill="#fff"/>` + icon('user', { x: ux, y: uy, size: 26, color: P.inkFaint, sw: 2.2 })
  s += `<circle cx="596" cy="186" r="17" fill="${P.bad}"/>` + icon('cross', { x: 596, y: 186, size: 20, color: '#fff', sw: 3.4 })
  s += text('모르는 사람들', { x: 530, y: 254, size: 16, weight: 800, fill: P.badDark })
  s += arrow({ from: [330, 196], to: [452, 84], curve: -20, color: P.ok, width: 3.5 })
  s += arrow({ from: [332, 214], to: [452, 216], curve: 8, color: P.bad, width: 3, dashed: true })
  return svg({ w: 640, h: 290, title: '클라우드 파일의 공유 링크는 보낼 친구에게만 보내요. 모르는 사람에게 퍼지면 누구나 볼 수도 있으니 보호자와 함께 확인해요', body: s })
}

// ───────────────────────────── u7-hello-file ─────────────────────────────

ART['u7-hello-file'] = () => {
  let s = ''
  const fs = 17
  // [프롬프트 줄?, 글자]: 명령 다섯 줄 + cat이 보여 준 결과 한 줄
  const rows = [
    [true, 'mkdir -p ~/practice'], [true, 'cd ~/practice'], [true, "echo '<h1>Hello web</h1>' > hello.html"],
    [true, 'cat hello.html'], [false, '<h1>Hello web</h1>'], [true, 'open hello.html'],
  ]
  const lh = fs * 1.55
  let body = ''
  rows.forEach(([cmd, t], i) => {
    const yy = 14 + fs * 0.95 + i * lh
    body += `<text x="16" y="${R(yy)}" font-size="${fs}" font-family="${MONO}" xml:space="preserve" style="white-space:pre" font-weight="600">` +
      (cmd ? `<tspan fill="${P.termInk}">% </tspan><tspan fill="#FFFFFF">${esc(t)}</tspan>` : `<tspan fill="${P.termUser}">${esc(t)}</tspan>`) + '</text>'
  })
  const th = 34 + 14 + rows.length * lh + 6
  s += macWindow({ x: 14, y: 14, w: 440, h: th, title: '터미널', body, dark: true, bar: 34, titleSize: 13.5 })
  const parts = [{ t: 'file://', c: dark(URLC.file) }, { t: '/Users/me/practice/hello.html', c: dark(URLC.path) }]
  const page = text('Hello web', { x: 26, y: 62, size: 38, weight: 900, fill: P.ink, anchor: 'start' })
  const bx = 226
  const by = 172
  s += browserWin({ x: bx, y: by, w: 640 - 14 - bx, h: 140, parts, lock: false, urlSize: 14, body: page })
  s += arrow({ from: [120, th + 22], to: [bx - 8, by + 96], curve: 18, color: UC, width: 3.5, label: 'open', labelSize: 14 })
  const w1 = textWidth('file://', 16, { mono: true })
  const w2 = textWidth('= 내 맥북 안의 파일', 16)
  const cw = w1 + 10 + w2
  const cx0 = bx + (640 - 14 - bx) / 2 - cw / 2
  const cy = by + 140 + 30
  s += card({ x: cx0 - 16, y: cy - 17, w: cw + 32, h: 34, r: 17, fill: soft(URLC.file), stroke: URLC.file, sw: 2 })
  s += text('file://', { x: cx0, y: cy, size: 16, weight: 800, fill: dark(URLC.file), anchor: 'start', valign: 'middle', mono: true, fit: w1 })
  s += text('= 내 맥북 안의 파일', { x: cx0 + w1 + 10, y: cy, size: 16, weight: 800, fill: P.ink, anchor: 'start', valign: 'middle' })
  return svg({ w: 640, h: cy + 30, title: '터미널에서 hello.html을 만들고 cat으로 속 글자를 본 뒤 open으로 열면, 브라우저 주소가 file:///Users/me/practice/hello.html이에요', body: s })
}

// ───────────────────────────── u7-boss ─────────────────────────────

ART['u7-boss'] = () => {
  let s = `<rect x="0" y="0" width="640" height="340" rx="24" fill="${P.sky}"/>`
  s += `<circle cx="560" cy="62" r="34" fill="${P.sun}"/>`
  s += cloud({ x: 40, y: 26, w: 120, h: 56, fill: '#fff', stroke: '#fff', sw: 1, lip: false })
  s += cloud({ x: 300, y: 16, w: 96, h: 46, fill: '#fff', stroke: '#fff', sw: 1, lip: false })
  // 바다
  s += `<path d="M0 190Q40 180 80 190T160 190T240 190T320 190T400 190T480 190T560 190T640 190V340H0Z" fill="${P.water}"/>`
  s += `<path d="M0 240Q40 230 80 240T160 240T240 240T320 240T400 240T480 240T560 240T640 240V340H0Z" fill="${shade(P.water, -0.12)}"/>`
  // 섬들 + 표지판
  const isles = [
    { x: 74, y: 196, label: '웹 주소', color: URLC.scheme },
    { x: 190, y: 186, label: '서버', color: UC },
    { x: 468, y: 194, label: '검색', color: P.warnDark },
    { x: 584, y: 188, label: '클라우드', color: P.info },
  ]
  for (const it of isles) {
    s += `<ellipse cx="${it.x}" cy="${it.y + 4}" rx="56" ry="16" fill="${P.sand}" stroke="${shade(P.sand, -0.2)}" stroke-width="2"/>`
    s += `<path d="M${it.x} ${it.y}V${it.y - 52}" stroke="${P.woodDark}" stroke-width="4" stroke-linecap="round"/>`
    const m = pill.measure({ text: it.label, size: 15, mono: it.mono })
    s += `<rect x="${R(it.x - m.w / 2)}" y="${it.y - 72}" width="${R(m.w)}" height="28" rx="6" fill="#fff" stroke="${it.color}" stroke-width="2.5"/>`
    s += text(it.label, { x: it.x, y: it.y - 58, size: 15, weight: 800, fill: it.color, valign: 'middle', mono: it.mono })
  }
  // 배 + 깜빡이 선장
  const bx = 320
  const by = 284
  s += `<path d="M${bx} ${by - 128}V${by - 26}" stroke="${P.woodDark}" stroke-width="5"/>`
  s += `<path d="M${bx + 4} ${by - 124}L${bx + 76} ${by - 50}H${bx + 4}Z" fill="#fff" stroke="${P.lineStrong}" stroke-width="2.5" stroke-linejoin="round"/>`
  s += `<path d="M${bx + 4} ${by - 124}H${bx + 40}L${bx + 30} ${by - 112}L${bx + 40} ${by - 100}H${bx + 4}Z" fill="${UC}"/>`
  s += mascot({ x: bx - 34, y: by - 8, size: 64, mood: 'cheer' })
  s += `<path d="M${bx - 96} ${by - 26}H${bx + 96}L${bx + 70} ${by + 10}H${bx - 70}Z" fill="${P.roof}" stroke="${P.roofDark}" stroke-width="3" stroke-linejoin="round"/>`
  s += `<path d="M${bx - 84} ${by - 12}H${bx + 84}" stroke="#fff" stroke-width="3" opacity=".7"/>`
  // 나침반
  s += `<circle cx="590" cy="292" r="28" fill="#fff" stroke="${P.inkSoft}" stroke-width="3"/><path d="M590 270L597 292L590 314L583 292Z" fill="${P.bad}"/><path d="M590 292L597 292L590 314L583 292Z" fill="${P.inkSoft}"/>`
  s += pill({ x: 104, y: 300, text: '인터넷 항해사 시험', size: 17, fill: UC, color: '#fff', weight: 800, lip: true })
  return svg({ w: 640, h: 340, title: '인터넷 항해사 시험: 배를 탄 깜빡이가 웹 주소, 서버, 검색, 클라우드 섬을 지나 항해해요', body: s })
}

export default ART
