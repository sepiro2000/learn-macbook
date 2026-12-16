// 유닛 8 전용 그림 (안전한 디지털 생활). 이름은 모두 'u8-'로 시작해요. kit.js 부품으로 그려요 — 안내: docs/ART.md
// 가짜 메시지·가짜 사이트에 나오는 회사 이름과 주소는 모두 지어낸 것이에요(진짜 회사 로고·이름을 흉내 내지 않아요).
//
//   u8-locker         계정 = 인터넷 속 내 사물함, 비밀번호 = 열쇠
//   u8-password       약한 비밀번호 vs 튼튼한 비밀번호 (강도 막대)
//   u8-pw-rules       비밀번호 약속 3가지 (사이트마다 다르게 · 친구에게도 비밀 · 보호자와 함께)
//   u8-two-step       2단계 인증: 비밀번호를 훔쳐도 두 번째 문(확인 코드)에서 막혀요
//   u8-phish          피싱 = 정보를 낚는 낚시 (선물 미끼)
//   u8-fake-message   휴대폰 속 가짜 메시지 (kind: 'prize'·'account'·'parcel', signs: true면 ①②③ 신호 표시)
//   u8-clickfix       가짜 로봇 확인(ClickFix): "터미널을 열고 붙여넣으세요" (stamp: false면 '가짜' 도장 없이)
//   u8-scareware      가짜 바이러스 경고 팝업 ("지금 설치하세요")
//   u8-paste-warning  터미널 붙여넣기 경고 → '그래도 붙여넣기'는 누르지 않고 보호자 부르기
//   u8-privacy-seven  지켜야 할 개인정보 7가지: 이름·학교·주소·전화번호·생일·얼굴 사진·위치 (방패 둘레의 카드)
//   u8-photo          사진 속 숨은 정보(메타데이터) (mode: 'clues'면 학교 간판·이름표가 보이는 퀴즈용 사진)
//   u8-share-think    올리기 전 세 가지 질문
//   u8-copyright      저작권: 작품은 만든 사람의 것 (©)
//   u8-cc             CC 라이선스 네 조건 BY·NC·ND·SA (highlight: 'by'|'nc'|'nd'|'sa')
//   u8-credit         발표 자료에 출처 쓰기 (누가·제목·어디서·라이선스)
//   u8-ai-guess       AI는 다음에 올 그럴듯한 말을 고른다 (확률 막대)
//   u8-ai-oops        AI가 지어낸 대답 (세종대왕 맥북 이야기) + '지어낸 말!' 도장
//   u8-ai-rules       AI와 지내는 약속 4가지
//   u8-ai-age         가입 연령: 만 14세 미만 보호자 동의, 만 18세 이상만 쓰는 AI 서비스
//   u8-202020         20-20-20 규칙 (시계 · 모래시계 · 먼 나무)
//   u8-posture        바른 자세 (mode: 'bad'면 구부정한 자세, 번호 없이)
//   u8-night          밤 습관: 밝기 키(F1·F2), 자기 전 화면 끄기
//   u8-boss           디지털 안전 미션 (done: true면 '합격!')

import {
  PALETTE as P, R, uid, shade, alpha, mix, textWidth, wrapText, text, textLines, svg, pill, arrow, callout, icon,
  macWindow, terminalWindow, speechBubble, groundShadow, softShadow, numberBubble, sparkle, card, mascot,
} from './kit.js'

const UC = '#FF7A45' // 단원 색 (안전한 디지털 생활)
const sc = (k) => R(k * 1000) / 1000
const at = (x, y, k, body, extra = '') => `<g transform="translate(${R(x)} ${R(y)})${k === 1 ? '' : ` scale(${sc(k)})`}"${extra}>${body}</g>`

// ───────────────────────────── 작은 부품 ─────────────────────────────

/** 24격자 선 아이콘(이 파일 전용). x,y = 가운데 */
function glyph(inner, { x = 0, y = 0, size = 24, color = P.ink, sw = 2, fill = 'none' } = {}) {
  const body = inner.startsWith('<') ? inner : `<path d="${inner}"/>`
  return `<g transform="translate(${R(x - size / 2)} ${R(y - size / 2)}) scale(${sc(size / 24)})" fill="${fill}" stroke="${color}" stroke-width="${sw}" stroke-linecap="round" stroke-linejoin="round">${body}</g>`
}
const G = {
  pin: '<path d="M12 21.5C12 21.5 4.8 14.6 4.8 9.6A7.2 7.2 0 0 1 19.2 9.6C19.2 14.6 12 21.5 12 21.5Z"/><circle cx="12" cy="9.6" r="2.7"/>',
  school: 'M3 20.5H21 M5 20.5V10.5H19V20.5 M3.5 10.8L12 5.5L20.5 10.8 M10 20.5V15.5H14V20.5 M12 5.5V2.5H15.5V4.4H12 M7.5 13.5H8.5 M15.5 13.5H16.5',
  phone: '<rect x="6.8" y="2.5" width="10.4" height="19" rx="2.4"/><path d="M10.5 18.6H13.5"/>',
  tag: '<rect x="3" y="7" width="18" height="12.5" rx="2.4"/><path d="M9.5 7V4.5H14.5V7"/><circle cx="8.3" cy="12.4" r="1.9"/><path d="M5.6 16.8C6 15.4 7 14.8 8.3 14.8S10.6 15.4 11 16.8 M13.5 11.5H18 M13.5 15H17"/>',
  face: '<rect x="3.5" y="3.5" width="17" height="17" rx="3"/><circle cx="12" cy="10" r="3.3"/><path d="M6.5 20.3C7.2 16.8 9.3 15.2 12 15.2S16.8 16.8 17.5 20.3"/>',
  gift: '<rect x="3.5" y="9" width="17" height="11.5" rx="1.6"/><path d="M2.5 9H21.5 M12 9V20.5 M12 9C10 5 6 5 6.5 7.6C7 9 12 9 12 9C12 9 17 9 17.5 7.6C18 5 14 5 12 9"/>',
  clipboard: '<rect x="5" y="4.5" width="14" height="17" rx="2"/><path d="M9 4.5V3H15V4.5 M8.5 10H15.5 M8.5 13.5H15.5 M8.5 17H12.5"/>',
  hook: 'M14 2.5V14.5A4.5 4.5 0 0 1 5 14.5V12.5 M5 12.5L3 14.8',
  hourglass: 'M6.5 3H17.5 M6.5 21H17.5 M7.5 3C7.5 8 12 9.5 12 12S7.5 16 7.5 21 M16.5 3C16.5 8 12 9.5 12 12S16.5 16 16.5 21 M9.5 18.5H14.5',
  copyright: '<circle cx="12" cy="12" r="9"/><path d="M15.2 9.3A4 4 0 1 0 15.2 14.7"/>',
  cake: '<rect x="3.5" y="12" width="17" height="9" rx="2"/><path d="M3.5 16C5.5 17.6 7.5 14.6 9.5 16S13.5 17.6 15 16 18.5 14.6 20.5 16 M8 12V8.6 M12 12V8.6 M16 12V8.6 M8 6.6C7.3 6 7.6 5 8 4.4 8.4 5 8.7 6 8 6.6Z M12 6.6C11.3 6 11.6 5 12 4.4 12.4 5 12.7 6 12 6.6Z M16 6.6C15.3 6 15.6 5 16 4.4 16.4 5 16.7 6 16 6.6Z"/>',
}

/** 열쇠. x,y = 가운데, size = 폭 */
function key({ x = 0, y = 0, size = 100, color = P.sun, angle = 0 } = {}) {
  const edge = shade(color, -0.32)
  let b = `<path d="M-14 -7H47V7H44V19H35V7H29V14H21V7H-14Z" fill="${color}" stroke="${edge}" stroke-width="3.2" stroke-linejoin="round"/>`
  b += `<circle cx="-29" cy="0" r="21" fill="${color}" stroke="${edge}" stroke-width="3.2"/><circle cx="-33" cy="0" r="7.5" fill="#fff" stroke="${edge}" stroke-width="3.2"/>`
  b += `<path d="M-41 -12A14 14 0 0 1 -26 -16" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" opacity=".7"/>`
  return `<g transform="translate(${R(x)} ${R(y)}) rotate(${angle}) scale(${sc(size / 100)})">${b}</g>`
}

/** 스마트폰(앞모습). x,y = 가운데, w·h. screen(sx, sy, sw, sh) → 화면 속 그림 */
function phone({ x = 0, y = 0, w = 220, h = 420, screen = null } = {}) {
  const left = x - w / 2
  const top = y - h / 2
  const id = uid('u8ph')
  const ins = 11
  const sx = left + ins
  const sy = top + ins
  const sw = w - ins * 2
  const sh = h - ins * 2
  const sd = softShadow({ dy: 8, blur: 9, opacity: 0.2 })
  let s = `<defs>${sd.def}<clipPath id="${id}"><rect x="${R(sx)}" y="${R(sy)}" width="${R(sw)}" height="${R(sh)}" rx="26"/></clipPath></defs>`
  s += `<rect x="${R(left)}" y="${R(top)}" width="${R(w)}" height="${R(h)}" rx="36" fill="${P.bezel}" filter="url(#${sd.id})"/>`
  s += `<g clip-path="url(#${id})"><rect x="${R(sx)}" y="${R(sy)}" width="${R(sw)}" height="${R(sh)}" fill="#fff"/>${screen ? screen(sx, sy, sw, sh) : ''}</g>`
  s += `<rect x="${R(x - 34)}" y="${R(sy + 8)}" width="68" height="20" rx="10" fill="${P.bezel}"/>`
  return s
}

/** Safari 같은 브라우저 창. 주소 막대에 url. body는 내용 영역 기준 좌표의 함수 ({ w, h }) */
function browser({ x = 0, y = 0, w = 600, h = 340, url = '', body = null } = {}) {
  const bar = 44
  let s = macWindow({ x, y, w, h, bar, body })
  const ax = x + 84
  const aw = w - 84 - 18
  s += `<rect x="${R(ax)}" y="${R(y + 9)}" width="${R(aw)}" height="26" rx="8" fill="#fff" stroke="${P.windowEdge}" stroke-width="1.4"/>`
  s += text(url, { x: ax + aw / 2, y: y + 22, size: 14, weight: 600, fill: P.inkSoft, mono: true, valign: 'middle', maxWidth: aw - 20 })
  return s
}

/** 도장. x,y = 가운데 */
function stamp({ x = 0, y = 0, label = '가짜!', color = P.bad, angle = -12, size = 30 } = {}) {
  const w = textWidth(label, size, { weight: 900 }) + size * 1.2
  const h = size * 1.75
  let b = `<rect x="${R(-w / 2)}" y="${R(-h / 2)}" width="${R(w)}" height="${R(h)}" rx="${R(size * 0.35)}" fill="${alpha('#FFFFFF', 0.88)}" stroke="${color}" stroke-width="${R(size * 0.16)}"/>`
  b += `<rect x="${R(-w / 2 + size * 0.2)}" y="${R(-h / 2 + size * 0.2)}" width="${R(w - size * 0.4)}" height="${R(h - size * 0.4)}" rx="${R(size * 0.22)}" fill="none" stroke="${color}" stroke-width="${R(size * 0.06)}"/>`
  b += text(label, { x: 0, y: 0, size, weight: 900, fill: color, valign: 'middle' })
  return `<g transform="translate(${R(x)} ${R(y)}) rotate(${angle})">${b}</g>`
}

/** 수상한 사람(눈가리개 쓴 동그란 캐릭터). x = 가운데, y = 발 아래 땅, size = 폭 */
function sneaky({ x = 0, y = 0, size = 90 } = {}) {
  let b = groundShadow({ x: 0, y: -2, w: 84, opacity: 0.14 })
  b += `<ellipse cx="-18" cy="-6" rx="13" ry="7" fill="#3E4250"/><ellipse cx="18" cy="-6" rx="13" ry="7" fill="#3E4250"/>`
  b += `<path d="M-46 -52C-46 -88 -26 -108 0 -108S46 -88 46 -52C46 -24 28 -8 0 -8S-46 -24 -46 -52Z" fill="#8C90A0" stroke="#6B7080" stroke-width="3"/>`
  b += `<path d="M-30 -40C-30 -26 -16 -18 0 -18S30 -26 30 -40" fill="#A7ABB9"/>`
  // 털모자
  b += `<path d="M-38 -86C-34 -112 34 -112 38 -86Z" fill="#3E4250"/><rect x="-42" y="-90" width="84" height="12" rx="6" fill="#565B6B"/><circle cx="0" cy="-112" r="8" fill="#565B6B"/>`
  // 눈가리개
  b += `<path d="M-47 -68Q0 -80 47 -68L45 -52Q0 -62 -45 -52Z" fill="#1F2330"/>`
  b += `<ellipse cx="-16" cy="-64" rx="9" ry="7" fill="#fff"/><ellipse cx="16" cy="-64" rx="9" ry="7" fill="#fff"/>`
  b += `<circle cx="-12" cy="-63" r="3.6" fill="${P.ink}"/><circle cx="20" cy="-63" r="3.6" fill="${P.ink}"/>`
  b += `<path d="M-10 -40Q2 -34 14 -42" fill="none" stroke="#3E4250" stroke-width="3.4" stroke-linecap="round"/>`
  return at(x, y, size / 100, b, ' class="u8-sneaky"')
}

/** 동그란 아이콘 판. x,y = 가운데 */
function disc({ x = 0, y = 0, r = 30, color = UC, draw = '' } = {}) {
  return `<circle cx="${R(x)}" cy="${R(y + 3)}" r="${r}" fill="${P.shadow}"/><circle cx="${R(x)}" cy="${R(y)}" r="${r}" fill="${mix(color, '#FFFFFF', 0.84)}" stroke="${color}" stroke-width="2.5"/>${draw}`
}

/** 경고 세모(노란 채움). x,y = 가운데 */
function warnTri({ x = 0, y = 0, size = 48 } = {}) {
  const b = `<path d="M0 -21L23 19H-23Z" fill="${P.warn}" stroke="${P.warnDark}" stroke-width="3" stroke-linejoin="round"/><path d="M0 -7V6" stroke="${P.ink}" stroke-width="4.4" stroke-linecap="round"/><circle cx="0" cy="12.5" r="2.6" fill="${P.ink}"/>`
  return at(x, y, size / 48, b)
}

/** 금지 표시(빨간 동그라미 + 빗금). x,y = 가운데 */
function noSign({ x = 0, y = 0, r = 26 } = {}) {
  const d = r * 0.7
  return `<circle cx="${R(x)}" cy="${R(y)}" r="${r}" fill="${alpha(P.bad, 0.1)}" stroke="${P.bad}" stroke-width="${R(r * 0.2)}"/><path d="M${R(x - d)} ${R(y + d)}L${R(x + d)} ${R(y - d)}" stroke="${P.bad}" stroke-width="${R(r * 0.2)}" stroke-linecap="round"/>`
}

/** 체크/엑스 동그라미 배지. x,y = 가운데 */
function okBadge({ x = 0, y = 0, r = 16, ok = true } = {}) {
  const c = ok ? P.ok : P.bad
  return `<circle cx="${R(x)}" cy="${R(y + 2)}" r="${r}" fill="${shade(c, -0.3)}"/><circle cx="${R(x)}" cy="${R(y)}" r="${r}" fill="${c}"/>` +
    icon(ok ? 'check' : 'cross', { x, y, size: r * 1.25, color: '#fff', sw: 3.6 })
}

const ART = {}

// ───────────────────────────── 1. 비밀번호 ─────────────────────────────

ART['u8-locker'] = () => {
  const W = 640
  const H = 356
  let s = groundShadow({ x: 196, y: 330, w: 250, opacity: 0.12 })
  // 사물함 몸통
  const lx = 92
  const ly = 30
  const lw = 208
  const lh = 296
  const body = '#FF9F73'
  const edge = shade(body, -0.28)
  s += `<rect x="${lx}" y="${ly}" width="${lw}" height="${lh}" rx="16" fill="${body}" stroke="${edge}" stroke-width="3"/>`
  s += `<rect x="${lx + 14}" y="${ly + 14}" width="${lw - 28}" height="${lh - 28}" rx="10" fill="${shade(body, 0.12)}" stroke="${edge}" stroke-width="2"/>`
  // 위쪽 창: 안에 든 것들
  s += `<rect x="${lx + 34}" y="${ly + 32}" width="${lw - 68}" height="92" rx="10" fill="#FFF6EF" stroke="${edge}" stroke-width="2"/>`
  s += glyph(G.face, { x: lx + 72, y: ly + 78, size: 38, color: P.info, sw: 2.2 })
  s += icon('doc', { x: lx + lw / 2, y: ly + 78, size: 38, color: P.brand, sw: 2.2 })
  s += icon('star', { x: lx + lw - 72, y: ly + 78, size: 36, color: P.warn })
  // 환기 구멍
  for (let i = 0; i < 3; i++) s += `<rect x="${lx + 44}" y="${ly + 144 + i * 14}" width="${lw - 88}" height="6" rx="3" fill="${edge}" opacity=".55"/>`
  // 이름표
  s += `<rect x="${lx + 44}" y="${ly + 196}" width="${lw - 88}" height="38" rx="8" fill="#fff" stroke="${edge}" stroke-width="2"/>`
  s += text('내 계정', { x: lx + lw / 2, y: ly + 215, size: 19, weight: 800, valign: 'middle' })
  // 열쇠 구멍
  const kx = lx + lw / 2
  const ky = ly + 262
  s += `<circle cx="${kx}" cy="${ky}" r="20" fill="#FFE2D3" stroke="${edge}" stroke-width="2.5"/>`
  s += `<circle cx="${kx}" cy="${ky - 4}" r="6.5" fill="${P.ink}"/><path d="M${kx - 4} ${ky}L${kx - 6.5} ${ky + 12}H${kx + 6.5}L${kx + 4} ${ky}Z" fill="${P.ink}"/>`
  // 열쇠 + 화살표
  s += arrow({ from: [446, 212], to: [kx + 30, ky - 2], curve: -40, color: UC, width: 3.5, dashed: true })
  s += key({ x: 500, y: 186, size: 150, angle: -18, color: P.sun })
  s += pill({ x: 492, y: 92, text: '비밀번호 = 열쇠', size: 22, fill: UC, color: '#fff', lip: true })
  s += mascot({ x: 548, y: 338, size: 86, mood: 'happy' })
  s += sparkle({ x: 590, y: 150, size: 18, color: P.sun }) + sparkle({ x: 402, y: 150, size: 13, color: P.pink })
  return svg({ w: W, h: H, title: '계정은 인터넷 속 내 사물함이에요. 안에 사진, 글, 게임 기록이 들어 있고, 비밀번호가 그 사물함을 여는 열쇠예요', body: s })
}

const PW_ROWS = [
  { pw: '1234', note: '뻔한 숫자', level: 1, label: '아주 약해요', color: P.bad, glyph: 'lock' },
  { pw: 'jiwoo2014', note: '이름 + 태어난 해', level: 2, label: '약해요', color: '#FF8A3D', glyph: 'lock' },
  { pw: 'tiny-dragon-reads-9-books', note: '엉뚱한 낱말 4개 + 숫자', level: 5, label: '튼튼해요', color: P.ok, glyph: 'shield' },
]

ART['u8-password'] = () => {
  const W = 640
  const rh = 96
  const gap = 14
  let s = ''
  PW_ROWS.forEach((r, i) => {
    const y = 10 + i * (rh + gap)
    const cy = y + rh / 2
    const strong = r.level >= 5
    s += card({ x: 14, y, w: W - 28, h: rh, r: 20, fill: strong ? mix(P.ok, '#FFFFFF', 0.9) : '#fff', stroke: strong ? P.ok : P.line, sw: strong ? 3 : 2, lip: 5 })
    s += disc({ x: 62, y: cy, r: 28, color: r.color, draw: icon(r.glyph, { x: 62, y: cy, size: 30, color: shade(r.color, -0.15), sw: 2.4 }) })
    s += text(r.pw, { x: 104, y: cy - 6, size: 21, weight: 700, mono: true, anchor: 'start', maxWidth: 322, fill: P.ink })
    s += text(r.note, { x: 104, y: cy + 24, size: 15, weight: 700, anchor: 'start', fill: P.inkSoft })
    const x0 = 456
    for (let k = 0; k < 5; k++) {
      const on = k < r.level
      s += `<rect x="${x0 + k * 31}" y="${R(cy - 20)}" width="26" height="13" rx="5" fill="${on ? r.color : P.line}"/>`
    }
    s += text(r.label, { x: x0 + 76, y: cy + 20, size: 18, weight: 800, fill: shade(r.color, -0.2) })
    if (strong) s += sparkle({ x: 608, y: y + 14, size: 16, color: P.sun })
  })
  const H = 10 + 3 * (rh + gap) + 2
  return svg({ w: W, h: H, title: '비밀번호 튼튼함 비교: 1234는 아주 약하고, 이름과 태어난 해를 붙인 jiwoo2014도 약해요. 엉뚱한 낱말 4개와 숫자를 이은 tiny-dragon-reads-9-books는 튼튼해요', body: s })
}

ART['u8-pw-rules'] = () => {
  const W = 640
  const cw = 192
  const gx = (W - cw * 3) / 4
  const y = 12
  const ch = 262
  const items = [
    {
      t: '사이트마다 다르게', sub: '열쇠 하나로 모든 문을 열지 않아요', c: P.brand,
      draw: (x, yy) => key({ x: x - 8, y: yy - 26, size: 70, color: P.sun, angle: -14 }) + key({ x: x + 6, y: yy + 2, size: 70, color: P.mint, angle: -14 }) + key({ x: x + 18, y: yy + 30, size: 70, color: P.pink, angle: -14 }),
    },
    {
      t: '친구에게도 비밀', sub: '단짝 친구에게도 알려 주지 않아요', c: P.bad,
      draw: (x, yy) => speechBubble({ x: x - 50, y: yy - 38, w: 100, text: '쉿!', size: 26, tail: 'bottom', tailAt: 0.3 }) + icon('lock', { x: x + 34, y: yy + 30, size: 34, color: P.bad, sw: 2.6 }),
    },
    {
      t: '보호자와 함께', sub: '잊을까 걱정되면 같이 관리해요', c: P.ok,
      draw: (x, yy) => icon('users', { x: x - 8, y: yy - 4, size: 64, color: P.okDark, sw: 2 }) + key({ x: x + 38, y: yy + 34, size: 52, color: P.sun, angle: -14 }),
    },
  ]
  let s = ''
  items.forEach((it, i) => {
    const x = gx + i * (cw + gx)
    const cx = x + cw / 2
    s += card({ x, y, w: cw, h: ch, r: 22, fill: '#fff', stroke: P.line, lip: 6 })
    s += numberBubble({ x: x + 24, y: y + 24, n: i + 1, r: 14, color: it.c })
    s += `<circle cx="${cx}" cy="${y + 98}" r="62" fill="${alpha(it.c, 0.1)}"/>`
    s += it.draw(cx, y + 98)
    s += text(it.t, { x: cx, y: y + 196, size: 20, weight: 800, maxWidth: cw - 14 })
    s += textLines(wrapText(it.sub, cw - 30, 15), { x: cx, y: y + 224, size: 15, weight: 600, fill: P.inkSoft, lineHeight: 1.35 })
  })
  return svg({ w: W, h: y + ch + 10, title: '비밀번호 약속 세 가지: 사이트마다 다른 비밀번호 쓰기, 단짝 친구에게도 비밀로 하기, 걱정되면 보호자와 함께 관리하기', body: s })
}

ART['u8-two-step'] = () => {
  const W = 640
  const H = 352
  const ground = 300
  let s = `<rect x="0" y="${ground}" width="${W}" height="10" rx="5" fill="${P.lineStrong}"/>`
  // 문 하나: 기둥 + 간판
  const gate = (x, n, label, draw, color) => {
    let g = `<rect x="${x - 58}" y="120" width="14" height="${ground - 120}" rx="5" fill="${P.aluDark}" stroke="${P.aluEdge}" stroke-width="2"/>`
    g += `<rect x="${x + 44}" y="120" width="14" height="${ground - 120}" rx="5" fill="${P.aluDark}" stroke="${P.aluEdge}" stroke-width="2"/>`
    g += card({ x: x - 76, y: 52, w: 152, h: 74, r: 16, fill: '#fff', stroke: color, sw: 3, lip: 4 })
    g += numberBubble({ x: x - 76, y: 52, n, r: 15, color })
    g += draw(x - 42, 89)
    g += text(label, { x: x + 20, y: 89, size: 17, weight: 800, valign: 'middle', maxWidth: 96 })
    return g
  }
  s += gate(178, 1, '비밀번호', (x, y) => key({ x, y, size: 52, color: P.sun, angle: -10 }), P.brand)
  s += gate(392, 2, '확인 코드', (x, y) => glyph(G.phone, { x, y, size: 40, color: P.ink, sw: 2.2 }), UC)
  // 1번 문은 통과(초록 체크)
  s += okBadge({ x: 178, y: 160, r: 17, ok: true })
  // 2번 문은 막힘: 줄무늬 차단 막대
  const bx = 334
  const bw = 116
  const stripes = Array.from({ length: 5 }, (_, i) => `<path d="M${bx + 8 + i * 24} 216L${bx + 22 + i * 24} 198" stroke="${P.bad}" stroke-width="9"/>`).join('')
  s += `<rect x="${bx}" y="196" width="${bw}" height="22" rx="8" fill="#fff"/>${stripes}<rect x="${bx}" y="196" width="${bw}" height="22" rx="8" fill="none" stroke="${P.badDark}" stroke-width="2.5"/>`
  // 수상한 사람: 훔친 열쇠는 있지만 코드는 없어요
  s += sneaky({ x: 286, y: ground, size: 84 })
  s += key({ x: 246, y: 250, size: 46, color: P.sun, angle: 30 })
  s += speechBubble({ x: 196, y: 140, w: 120, text: '코드가 없어…', size: 15, tail: 'bottom', tailAt: 0.7 })
  s += okBadge({ x: 392, y: 160, r: 17, ok: false })
  // 내 계정 (안전)
  s += `<rect x="512" y="176" width="100" height="${ground - 176}" rx="12" fill="#FF9F73" stroke="${shade('#FF9F73', -0.28)}" stroke-width="3"/>`
  s += `<rect x="526" y="214" width="72" height="30" rx="7" fill="#fff"/>` + text('내 계정', { x: 562, y: 229, size: 16, weight: 800, valign: 'middle' })
  s += icon('shield', { x: 562, y: 270, size: 34, color: P.okDark, sw: 2.6 }) + icon('check', { x: 562, y: 270, size: 16, color: P.okDark, sw: 3.4 })
  s += sparkle({ x: 600, y: 160, size: 16, color: P.sun })
  s += text('확인 코드는 미리 등록한 휴대폰으로만 와요', { x: W / 2, y: H - 14, size: 16, weight: 700, fill: P.inkSoft })
  return svg({ w: W, h: H, title: '2단계 인증: 수상한 사람이 비밀번호(첫 번째 문)를 훔쳐도, 휴대폰으로 온 확인 코드(두 번째 문)가 없어서 내 계정에 들어오지 못해요', body: s })
}

// ───────────────────────────── 2. 피싱 ─────────────────────────────

ART['u8-phish'] = () => {
  const W = 640
  const H = 360
  const wy = 246
  let s = ''
  // 낚싯대 + 줄 + 바늘
  s += `<path d="M-4 -4Q150 10 236 40" fill="none" stroke="${P.woodDark}" stroke-width="9" stroke-linecap="round"/>`
  s += `<path d="M236 40Q244 80 246 118" fill="none" stroke="${P.inkSoft}" stroke-width="2"/>`
  s += glyph(G.hook, { x: 250, y: 134, size: 40, color: P.inkSoft, sw: 2.6 })
  // 미끼: 선물 메시지 카드
  s += `<g transform="rotate(-5 248 196)">`
  s += card({ x: 160, y: 150, w: 180, h: 88, r: 16, fill: '#fff', stroke: P.pink, sw: 3, lip: 5 })
  s += glyph(G.gift, { x: 196, y: 186, size: 42, color: P.pink, sw: 2.2 })
  s += text('당첨!', { x: 222, y: 180, size: 22, weight: 900, fill: shade(P.pink, -0.25), anchor: 'start' })
  s += text('선물 받기 ›', { x: 222, y: 208, size: 16, weight: 800, fill: P.info, anchor: 'start' })
  s += `<rect x="176" y="218" width="148" height="8" rx="4" fill="${P.line}"/></g>`
  s += sparkle({ x: 352, y: 152, size: 16, color: P.sun }) + sparkle({ x: 150, y: 140, size: 12, color: P.sun })
  // 물
  const wave = (y, amp, n) => {
    let d = `M0 ${y}`
    const step = W / n
    for (let i = 0; i < n; i++) d += `Q${R(step * i + step / 4)} ${y - amp} ${R(step * i + step / 2)} ${y}T${R(step * (i + 1))} ${y}`
    return d
  }
  s += `<path d="${wave(wy, 8, 6)}V${H}H0Z" fill="#BFE4FA"/>`
  s += mascot({ x: 470, y: 352, size: 112, mood: 'think' })
  s += `<path d="${wave(wy + 58, 7, 7)}V${H}H0Z" fill="#9AD3F5" opacity=".92"/>`
  s += `<path d="M40 ${wy + 30}h40M520 ${wy + 26}h44M300 ${wy + 40}h30" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>`
  s += speechBubble({ x: 404, y: 86, w: 200, text: '흠… 이건 미끼 같은데?', size: 18, tail: 'bottom', tailAt: 0.42 })
  s += pill({ x: 520, y: 34, text: '피싱 = 정보 낚시', size: 21, fill: UC, color: '#fff', lip: true })
  return svg({ w: W, h: H, title: '피싱은 정보를 낚는 낚시예요. 낚싯바늘에 “당첨! 선물 받기” 메시지가 미끼로 걸려 있고, 깜빡이가 물속에서 미끼 같다고 의심해요', body: s })
}

const MSG = {
  prize: {
    from: '뭉게게임 이벤트',
    parts: [
      { t: '[긴급] 1시간 안에 받지 않으면 사라져요!', mark: 'urgent' },
      { t: '축하해요! 다이아 10,000개에 당첨됐어요!', mark: 'prize' },
      { t: '로그인하고 받기:' },
      { link: 'mungge-game.gift-free.xyz', mark: 'link' },
    ],
  },
  account: {
    from: '뭉게게임 고객센터',
    parts: [
      { t: '[경고] 계정이 곧 정지돼요!', mark: 'urgent' },
      { t: '10분 안에 비밀번호를 확인하지 않으면 계정이 지워져요.' },
      { link: 'mungge-game.account-check.top', mark: 'link' },
    ],
  },
  parcel: {
    from: '깡총택배',
    parts: [
      { t: '주소가 잘못돼 배송이 멈췄어요.' },
      { t: '오늘 안에 고치지 않으면 반송돼요!', mark: 'urgent' },
      { link: 'kkangchong.delivery-fix.xyz', mark: 'link' },
    ],
  },
}

/** 휴대폰 메시지 화면을 그리고, 표시(mark)마다 { x, y } 위치를 돌려줘요 */
function messageScreen(sx, sy, sw, msg, { fs = 16, ls = 13.5 } = {}) {
  const marks = {}
  let s = `<rect x="${R(sx)}" y="${R(sy)}" width="${R(sw)}" height="64" fill="#F4F5F8"/><path d="M${R(sx)} ${R(sy + 64)}H${R(sx + sw)}" stroke="${P.windowEdge}" stroke-width="1.2"/>`
  s += `<circle cx="${R(sx + 30)}" cy="${R(sy + 44)}" r="14" fill="${P.inkFaint}"/>` + icon('user', { x: sx + 30, y: sy + 44, size: 19, color: '#fff', sw: 2.4 })
  s += text(msg.from, { x: sx + 52, y: sy + 44, size: 15, weight: 800, anchor: 'start', valign: 'middle', maxWidth: sw - 62 })
  const bx = sx + 14
  const bw = sw - 34
  const pad = 13
  const lh = fs * 1.38
  const top = sy + 84
  let y = top + pad
  let inner = ''
  for (const p of msg.parts) {
    if (p.link) {
      const pieces = p.link.replace(/\./, '.\n').split('\n')
      const y0 = y
      for (const piece of pieces) {
        inner += text(piece, { x: bx + pad, y: y + ls * 0.9, size: ls, weight: 600, mono: true, anchor: 'start', fill: P.macBlue, maxWidth: bw - pad * 2, fit: true })
        const pw = Math.min(textWidth(piece, ls, { mono: true }), bw - pad * 2)
        inner += `<path d="M${R(bx + pad)} ${R(y + ls * 1.15)}H${R(bx + pad + pw)}" stroke="${P.macBlue}" stroke-width="1.2"/>`
        y += ls * 1.45
      }
      if (p.mark) marks[p.mark] = { y: (y0 + y) / 2 - 2, x: bx + bw }
      y += 4
    } else {
      const lines = wrapText(p.t, bw - pad * 2, fs, { weight: 600 })
      const y0 = y
      inner += textLines(lines, { x: bx + pad, y: y + fs * 0.88, size: fs, weight: 600, anchor: 'start', lineHeight: 1.38 })
      y += lines.length * lh
      if (p.mark) marks[p.mark] = { y: (y0 + y) / 2 - 2, x: bx + bw }
      y += 6
    }
  }
  y += pad - 6
  s += `<path d="M${R(bx + 16)} ${R(top)}H${R(bx + bw - 16)}Q${R(bx + bw)} ${R(top)} ${R(bx + bw)} ${R(top + 16)}V${R(y - 16)}Q${R(bx + bw)} ${R(y)} ${R(bx + bw - 16)} ${R(y)}H${R(bx + 10)}Q${R(bx - 4)} ${R(y + 4)} ${R(bx - 6)} ${R(y + 6)}Q${R(bx)} ${R(y - 4)} ${R(bx)} ${R(y - 14)}V${R(top + 16)}Q${R(bx)} ${R(top)} ${R(bx + 16)} ${R(top)}Z" fill="#E9EAEE"/>`
  s += inner
  s += text('오후 3:12', { x: bx + 4, y: y + 24, size: 12, weight: 600, fill: P.inkFaint, anchor: 'start' })
  return { s, marks, bottom: y + 34 - sy }
}

ART['u8-fake-message'] = (o = {}) => {
  const kind = MSG[o.kind] ? o.kind : 'prize'
  const msg = MSG[kind]
  const signs = Boolean(o.signs)
  const W = signs ? 640 : 460
  // signs 그림은 설명 카드 옆 좁은 칸에 들어가서, 휴대폰을 넓히고 글자를 키워요
  const pw = signs ? 300 : 236
  const mo = signs ? { fs: 19, ls: 15.5 } : {}
  // 휴대폰 높이는 내용에 맞춰요
  const ph = Math.max(300, Math.ceil(messageScreen(0, 0, pw - 22, msg, mo).bottom + 30))
  const H = ph + 18
  const px = signs ? 166 : 180
  let marks = {}
  let s = phone({
    x: px, y: H / 2, w: pw, h: ph,
    screen: (sx, sy, sw) => {
      const r = messageScreen(sx, sy, sw, msg, mo)
      marks = r.marks
      return r.s
    },
  })
  if (signs) {
    const SIGN = [
      { key: 'urgent', n: 1, label: '급하게 재촉해요', c: P.bad },
      { key: 'prize', n: 2, label: '선물·당첨 미끼', c: P.pink },
      { key: 'link', n: 3, label: '이상한 주소', c: P.brand },
    ]
    SIGN.filter((g) => marks[g.key]).forEach((g, i) => {
      const m = marks[g.key]
      const ly = H / 2 - 120 + i * 120
      const lx = 352
      s += `<path d="M${R(m.x + 4)} ${R(m.y)}C${R(m.x + 30)} ${R(m.y)} ${R(lx - 30)} ${R(ly)} ${R(lx)} ${R(ly)}" fill="none" stroke="${g.c}" stroke-width="3" stroke-linecap="round" stroke-dasharray="7 6"/>`
      s += `<circle cx="${R(m.x + 4)}" cy="${R(m.y)}" r="6" fill="#fff" stroke="${g.c}" stroke-width="3"/>`
      s += card({ x: lx, y: ly - 38, w: 278, h: 76, r: 18, fill: '#fff', stroke: g.c, sw: 3, lip: 5 })
      s += numberBubble({ x: lx + 34, y: ly, n: g.n, r: 18, color: g.c })
      s += text(g.label, { x: lx + 62, y: ly, size: 24, weight: 800, anchor: 'start', valign: 'middle', maxWidth: 204 })
    })
  } else {
    s += mascot({ x: 384, y: H - 18, size: 92, mood: 'think' })
    s += speechBubble({ x: 318, y: H - 254, w: 132, text: '진짜일까?', size: 19, tail: 'bottom', tailAt: 0.55 })
  }
  const what = { prize: '다이아 당첨 메시지', account: '계정 정지 경고 메시지', parcel: '택배 주소 확인 메시지' }[kind]
  const title = signs
    ? `휴대폰에 온 가짜 ${what}. ① 급하게 재촉하고 ② 선물·당첨으로 꾀고 ③ 주소가 이상해요`
    : `휴대폰에 온 ${what}: ${msg.parts.map((p) => p.t ?? p.link).join(' ')}`
  return svg({ w: W, h: H, title, body: s })
}

ART['u8-clickfix'] = (o = {}) => {
  const showStamp = o.stamp !== false
  const W = 640
  const H = 400
  // 설명 카드 옆 좁은 칸(약 370px)에서도 읽히게: 가짜 확인 상자를 브라우저 폭 가득, 글자는 크게
  let s = browser({
    x: 10, y: 8, w: 620, h: 318, url: 'free-cartoon-zone.xyz',
    body: ({ w, h }) => {
      let b = ''
      // 흐린 뒤 화면 (만화 사이트인 척)
      for (let i = 0; i < 4; i++) b += `<rect x="${18 + i * 150}" y="14" width="134" height="70" rx="10" fill="${[P.sky, '#FFE3EC', '#E2F7EE', '#ECECFF'][i]}"/>`
      b += `<rect x="0" y="0" width="${w}" height="${h}" fill="rgba(31,35,48,.38)"/>`
      // 가짜 확인 상자
      const cw = w - 40
      const cx = 20
      const cy = 8
      b += `<rect x="${cx}" y="${cy}" width="${cw}" height="${h - 16}" rx="14" fill="#fff" stroke="${P.windowEdge}" stroke-width="1.5"/>`
      b += `<rect x="${cx + 22}" y="${cy + 18}" width="30" height="30" rx="6" fill="#fff" stroke="${P.inkFaint}" stroke-width="2.6"/>`
      b += text('로봇이 아닌지 확인해 주세요', { x: cx + 66, y: cy + 33, size: 24, weight: 800, anchor: 'start', valign: 'middle', maxWidth: cw - 200 })
      b += text('확인하려면 이렇게 하세요:', { x: cx + 24, y: cy + 78, size: 18, weight: 700, fill: P.inkSoft, anchor: 'start' })
      const steps = ['command + 스페이스 바로 ‘터미널’ 열기', 'command + V 로 붙여넣기', 'return 키 누르기']
      steps.forEach((t, i) => {
        const yy = cy + 112 + i * 42
        b += numberBubble({ x: cx + 40, y: yy, n: i + 1, r: 14, color: P.macBlue, ring: false })
        b += text(t, { x: cx + 66, y: yy, size: 21, weight: 700, anchor: 'start', valign: 'middle', maxWidth: cw - 90 })
      })
      const by = cy + h - 16 - 50
      b += `<rect x="${cx + cw - 140}" y="${by}" width="118" height="36" rx="10" fill="${P.macBlue}"/>`
      b += text('확인', { x: cx + cw - 81, y: by + 18, size: 19, weight: 800, fill: '#fff', valign: 'middle' })
      return b
    },
  })
  // 몰래 복사된 명령 (진짜 명령은 보여 주지 않아요: 가린 막대)
  const cy = 360
  s += disc({ x: 42, y: cy, r: 26, color: P.inkSoft, draw: glyph(G.clipboard, { x: 42, y: cy, size: 30, color: P.inkSoft, sw: 2.2 }) })
  s += text('클립보드에 몰래 넣어 둔 명령', { x: 78, y: cy - 8, size: 18, weight: 800, anchor: 'start', fill: P.inkSoft })
  s += `<rect x="78" y="${cy + 2}" width="300" height="22" rx="6" fill="${P.termBg}"/>`
  for (let i = 0; i < 9; i++) s += `<rect x="${88 + i * 31}" y="${cy + 8}" width="${22 - (i % 3) * 4}" height="10" rx="3" fill="#4A4A62"/>`
  if (showStamp) s += stamp({ x: 530, y: 104, label: '멈추세요!', size: 30, angle: 10 })
  s += speechBubble({ x: 410, y: 340, w: 128, text: '터미널을?!', size: 18, tail: 'right', tailAt: 0.5 })
  s += mascot({ x: 584, y: 398, size: 62, mood: 'wow' })
  return svg({ w: W, h: H, title: '가짜 로봇 확인 화면(ClickFix): “로봇이 아닌지 확인하려면 터미널을 열고 command+V로 붙여넣고 return을 누르세요”라고 해요. 사이트가 몰래 클립보드에 나쁜 명령을 넣어 두었어요. 100% 가짜예요', body: s })
}

ART['u8-scareware'] = () => {
  const W = 560
  const H = 396
  let s = browser({
    x: 10, y: 8, w: 540, h: 380, url: 'speedy-mac-scan.top',
    body: ({ w }) => {
      let b = `<rect x="0" y="0" width="${w}" height="58" fill="${P.bad}"/>`
      b += warnTri({ x: 44, y: 29, size: 40 })
      b += text('경고! 경고! 경고!', { x: 76, y: 29, size: 22, weight: 900, fill: '#fff', anchor: 'start', valign: 'middle' })
      b += textLines(['맥이 바이러스 3개에', '감염됐어요!'], { x: w / 2, y: 98, size: 26, weight: 900, fill: P.badDark, lineHeight: 1.3 })
      b += textLines(wrapText('지금 ‘맥청소왕’을 설치하지 않으면 사진이 모두 지워져요.', w - 80, 18), { x: w / 2, y: 172, size: 18, weight: 700, fill: P.inkSoft, lineHeight: 1.35 })
      b += text('남은 시간', { x: w / 2 + 2, y: 238, size: 21, weight: 800, fill: P.ink, anchor: 'end' }) + text('00:59', { x: w / 2 + 12, y: 238, size: 24, weight: 800, mono: true, fill: P.badDark, anchor: 'start' })
      b += `<rect x="${w / 2 - 120}" y="262" width="240" height="52" rx="14" fill="${P.badDark}"/><rect x="${w / 2 - 120}" y="258" width="240" height="52" rx="14" fill="${P.bad}"/>`
      b += text('지금 설치하기', { x: w / 2, y: 284, size: 22, weight: 900, fill: '#fff', valign: 'middle' })
      b += icon('pointer', { x: w / 2 + 112, y: 306, size: 34, color: P.ink })
      return b
    },
  })
  return svg({ w: W, h: H, title: '웹사이트에 뜬 무서운 창: “경고! 맥이 바이러스 3개에 감염됐어요! 지금 맥청소왕을 설치하지 않으면 사진이 모두 지워져요. 남은 시간 00:59, 지금 설치하기”', body: s })
}

ART['u8-paste-warning'] = () => {
  const W = 640
  const H = 400
  let s = terminalWindow({ x: 14, y: 18, w: 440, h: 300, lines: [{ prompt: true, text: '' }] })
  // 경고 창 (모양만: 글은 macOS 버전마다 달라서 회색 막대로)
  const dx = 112
  const dy = 96
  const dw = 330
  const dh = 236
  const sd = softShadow({ dy: 10, blur: 12, opacity: 0.3 })
  s += `<defs>${sd.def}</defs><rect x="${dx}" y="${dy}" width="${dw}" height="${dh}" rx="16" fill="#F7F7F9" stroke="${P.windowEdge}" stroke-width="1.5" filter="url(#${sd.id})"/>`
  s += warnTri({ x: dx + 46, y: dy + 46, size: 50 })
  s += `<rect x="${dx + 86}" y="${dy + 30}" width="210" height="14" rx="7" fill="${P.inkSoft}" opacity=".75"/>`
  s += `<rect x="${dx + 86}" y="${dy + 54}" width="180" height="10" rx="5" fill="${P.paperEdge}"/>`
  s += `<rect x="${dx + 26}" y="${dy + 90}" width="${dw - 52}" height="10" rx="5" fill="${P.paperEdge}"/>`
  s += `<rect x="${dx + 26}" y="${dy + 110}" width="${dw - 90}" height="10" rx="5" fill="${P.paperEdge}"/>`
  // 버튼 두 개: 하나는 모양만, 하나는 '그래도 붙여넣기'
  s += `<rect x="${dx + 26}" y="${dy + 146}" width="${dw - 52}" height="32" rx="9" fill="#E4E6EC"/>`
  s += `<rect x="${dx + dw / 2 - 40}" y="${dy + 158}" width="80" height="8" rx="4" fill="${P.inkFaint}"/>`
  s += `<rect x="${dx + 26}" y="${dy + 186}" width="${dw - 52}" height="32" rx="9" fill="#fff" stroke="${P.bad}" stroke-width="2.5"/>`
  s += text('그래도 붙여넣기', { x: dx + dw / 2 - 10, y: dy + 202, size: 20, weight: 800, valign: 'middle', fill: P.ink })
  s += noSign({ x: dx + dw - 6, y: dy + 202, r: 24 })
  s += callout({ x: 552, y: 336, text: '누르지 않아요!', to: [dx + dw + 20, dy + 206], size: 19, color: P.bad })
  s += speechBubble({ x: 466, y: 20, w: 166, text: '멈추고 보호자를 불러요!', size: 20, tail: 'bottom', tailAt: 0.55 })
  s += mascot({ x: 556, y: 270, size: 84, mood: 'oops' })
  s += text('경고 글과 버튼 모양은 macOS 버전마다 달라요', { x: W / 2, y: H - 10, size: 16, weight: 700, fill: P.inkSoft })
  return svg({ w: W, h: H, title: '터미널에 명령을 붙여넣으려 하자 경고 창이 떴어요. ‘그래도 붙여넣기’는 누르지 않고, 멈추고 보호자를 불러요', body: s })
}

// ───────────────────────────── 3. 개인정보 ─────────────────────────────

const SEVEN = [
  { t: '이름', c: P.brand, draw: (x, y, c) => glyph(G.tag, { x, y, size: 30, color: c, sw: 2.2 }) },
  { t: '학교', c: '#2D9CDB', draw: (x, y, c) => glyph(G.school, { x, y, size: 30, color: c, sw: 2.2 }) },
  { t: '주소', c: '#13A8A0', draw: (x, y, c) => icon('house', { x, y, size: 30, color: c, sw: 2.4 }) },
  { t: '전화번호', c: P.ok, draw: (x, y, c) => glyph(G.phone, { x, y, size: 30, color: c, sw: 2.2 }) },
  { t: '생일', c: P.pink, draw: (x, y, c) => glyph(G.cake, { x, y, size: 30, color: c, sw: 2.2 }) },
  { t: '얼굴 사진', c: '#F5A623', draw: (x, y, c) => glyph(G.face, { x, y, size: 30, color: c, sw: 2.2 }) },
  { t: '위치', c: UC, draw: (x, y, c) => glyph(G.pin, { x, y, size: 30, color: c, sw: 2.2 }) },
]

/** 채운 방패. x,y = 가운데, size = 높이 */
function shieldShape({ x = 0, y = 0, size = 170, color = UC } = {}) {
  const b = `<path d="M0 -84L70 -58V-6C70 38 40 70 0 86C-40 70 -70 38 -70 -6V-58Z" fill="${mix(color, '#FFFFFF', 0.78)}" stroke="${color}" stroke-width="5" stroke-linejoin="round"/>` +
    `<path d="M0 -70L56 -49V-6C56 30 32 57 0 71C-32 57 -56 30 -56 -6V-49Z" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round" opacity=".8"/>`
  return at(x, y, size / 170, b)
}

ART['u8-privacy-seven'] = () => {
  const W = 640
  const H = 410
  const cx = 320
  const cy = 214
  let s = `<ellipse cx="${cx}" cy="${cy}" rx="236" ry="150" fill="none" stroke="${alpha(UC, 0.35)}" stroke-width="3" stroke-dasharray="4 10" stroke-linecap="round"/>`
  s += shieldShape({ x: cx, y: cy - 4, size: 188, color: UC })
  s += icon('lock', { x: cx, y: cy - 46, size: 40, color: shade(UC, -0.15), sw: 2.6 })
  s += mascot({ x: cx, y: cy + 62, size: 70, mood: 'happy' })
  SEVEN.forEach((it, i) => {
    const a = -Math.PI / 2 + (i * Math.PI * 2) / SEVEN.length
    const x = cx + Math.cos(a) * 236
    const y = cy + Math.sin(a) * 150
    const cw = 144
    const ch = 54
    s += card({ x: x - cw / 2, y: y - ch / 2, w: cw, h: ch, r: 27, fill: '#fff', stroke: it.c, sw: 2.5, lip: 4 })
    s += `<circle cx="${R(x - cw / 2 + 27)}" cy="${R(y)}" r="19" fill="${alpha(it.c, 0.14)}"/>`
    s += it.draw(x - cw / 2 + 27, y, shade(it.c, -0.12))
    s += text(it.t, { x: x - cw / 2 + 54, y, size: 19, weight: 800, anchor: 'start', valign: 'middle', maxWidth: cw - 62 })
  })
  return svg({ w: W, h: H, title: '지켜야 할 개인정보 일곱 가지: 이름, 학교, 주소, 전화번호, 생일, 얼굴 사진, 위치. 가운데 방패 안에 깜빡이가 있어요', body: s })
}

/** 놀이터 사진 내용. x,y,w,h = 사진 칸 */
function playgroundScene(x, y, w, h) {
  const id = uid('u8pg')
  let s = `<defs><clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/></clipPath><linearGradient id="${id}-s" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9FD8FF"/><stop offset="1" stop-color="#DDF2FF"/></linearGradient></defs>`
  s += `<g clip-path="url(#${id})"><rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#${id}-s)"/>`
  s += `<circle cx="${x + w - 48}" cy="${y + 40}" r="22" fill="${P.sun}"/>`
  s += `<path d="M${x} ${y + h * 0.66}Q${x + w * 0.3} ${y + h * 0.5} ${x + w * 0.6} ${y + h * 0.64}T${x + w} ${y + h * 0.6}V${y + h}H${x}Z" fill="${P.grass}"/>`
  s += `<rect x="${x + 44}" y="${y + h * 0.34}" width="12" height="${h * 0.4}" rx="5" fill="${P.woodDark}"/><circle cx="${x + 50}" cy="${y + h * 0.3}" r="34" fill="#5DBB63"/><circle cx="${x + 30}" cy="${y + h * 0.38}" r="22" fill="#4FAE56"/>`
  // 그네
  const gx = x + w * 0.48
  const gy = y + h * 0.3
  s += `<path d="M${gx} ${gy + 110}L${gx + 30} ${gy}L${gx + 120} ${gy}L${gx + 150} ${gy + 110}" fill="none" stroke="${UC}" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"/>`
  s += `<path d="M${gx + 56} ${gy}V${gy + 72} M${gx + 84} ${gy}V${gy + 72}" stroke="${P.inkSoft}" stroke-width="2.5"/><rect x="${gx + 50}" y="${gy + 70}" width="40" height="8" rx="3" fill="${P.brand}"/>`
  return s + '</g>'
}

/** 사진 액자(흰 테 + 그림자). x,y = 왼쪽 위 */
function photoFrame(x, y, w, h, scene) {
  return card({ x, y, w, h, r: 16, fill: '#fff', stroke: P.line, lip: 6 }) + scene(x + 12, y + 12, w - 24, h - 24)
}

ART['u8-photo'] = (o = {}) => {
  if (o.mode === 'clues') return photoClues()
  const W = 640
  const H = 330
  let s = photoFrame(20, 34, 320, 236, playgroundScene)
  s += text('놀이터.jpg', { x: 180, y: 306, size: 17, weight: 800, mono: false, fill: P.inkSoft })
  // 돋보기
  s += `<circle cx="306" cy="226" r="40" fill="${alpha('#FFFFFF', 0.45)}" stroke="${P.ink}" stroke-width="6"/><path d="M334 254L362 282" stroke="${P.ink}" stroke-width="12" stroke-linecap="round"/>`
  s += glyph(G.pin, { x: 306, y: 224, size: 34, color: UC, sw: 2.6 })
  // 숨은 정보 카드
  const ix = 384
  const iy = 34
  const iw = 238
  s += card({ x: ix, y: iy, w: iw, h: 254, r: 20, fill: '#fff', stroke: UC, sw: 3, lip: 6 })
  s += pill({ x: ix + iw / 2, y: iy, text: '숨은 정보 (메타데이터)', size: 16, fill: UC, color: '#fff' })
  const rows = [
    { t: '찍은 장소', draw: (x, y) => glyph(G.pin, { x, y, size: 26, color: UC, sw: 2.4 }), extra: (x, y) => {
      // 작은 지도
      let m = `<rect x="${x}" y="${y - 20}" width="86" height="40" rx="8" fill="#E8F4E6" stroke="${P.lineStrong}" stroke-width="1.5"/>`
      m += `<path d="M${x} ${y - 4}H${x + 86} M${x + 30} ${y - 20}V${y + 20} M${x + 58} ${y - 20}L${x + 70} ${y + 20}" stroke="#fff" stroke-width="5"/>`
      m += glyph(G.pin, { x: x + 46, y: y - 6, size: 22, color: P.bad, sw: 2.6, fill: '#fff' })
      return m
    } },
    { t: '찍은 날짜·시간', draw: (x, y) => icon('clock', { x, y, size: 26, color: P.brand, sw: 2.4 }), sub: '2026. 12. 13. 오후 3:05' },
    { t: '찍은 기기', draw: (x, y) => icon('camera', { x, y, size: 26, color: '#13A8A0', sw: 2.4 }), sub: '휴대폰 카메라' },
  ]
  rows.forEach((r, i) => {
    const y = iy + 52 + i * 70
    s += r.draw(ix + 30, y)
    s += text(r.t, { x: ix + 52, y: r.sub ? y - 8 : y, size: 17, weight: 800, anchor: 'start', valign: 'middle' })
    if (r.sub) s += text(r.sub, { x: ix + 52, y: y + 16, size: 14, weight: 600, anchor: 'start', valign: 'middle', fill: P.inkSoft, maxWidth: iw - 62 })
    if (r.extra) s += r.extra(ix + iw - 100, y)
    if (i < rows.length - 1) s += `<path d="M${ix + 18} ${y + 35}H${ix + iw - 18}" stroke="${P.line}" stroke-width="2"/>`
  })
  s += arrow({ from: [348, 120], to: [380, 120], color: UC, width: 3, head: 'end' })
  return svg({ w: W, h: H, title: '놀이터 사진 파일 속에 숨은 정보(메타데이터): 찍은 장소(지도 위치), 찍은 날짜와 시간, 찍은 기기가 들어 있을 수 있어요', body: s })
}

/** 사진 속 단서: 학교 정문 앞에서 이름표를 단 아이 */
function photoClues() {
  const W = 460
  const H = 372
  const scene = (x, y, w, h) => {
    const id = uid('u8cl')
    let b = `<defs><clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="10"/></clipPath></defs><g clip-path="url(#${id})">`
    b += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#CDEBFF"/>`
    // 학교 건물
    b += `<rect x="${x + 50}" y="${y + 70}" width="${w - 100}" height="${h * 0.42}" fill="#FFE9C9" stroke="#E7C79A" stroke-width="2"/>`
    for (let r = 0; r < 2; r++) for (let c = 0; c < 5; c++) b += `<rect x="${x + 66 + c * ((w - 132) / 5)}" y="${y + 84 + r * 40}" width="${(w - 132) / 5 - 12}" height="26" rx="3" fill="#9FD0F5"/>`
    // 땅
    b += `<rect x="${x}" y="${y + h * 0.66}" width="${w}" height="${h * 0.34}" fill="#D9D3C7"/>`
    // 정문: 기둥 두 개 + 위쪽 간판
    b += `<rect x="${x + 14}" y="${y + 12}" width="30" height="${h}" fill="#B8A58A" stroke="#9C8A70" stroke-width="2"/>`
    b += `<rect x="${x + w - 44}" y="${y + 12}" width="30" height="${h}" fill="#B8A58A" stroke="#9C8A70" stroke-width="2"/>`
    b += `<rect x="${x + 8}" y="${y + 14}" width="${w - 16}" height="44" rx="6" fill="#2F6B4F" stroke="#1F4D38" stroke-width="2.5"/>`
    b += text('뭉게구름초등학교', { x: x + w / 2, y: y + 36, size: 23, weight: 800, fill: '#fff', valign: 'middle', maxWidth: w - 60 })
    // 아이 (앞모습)
    const kx = x + w / 2
    const ky = y + h * 0.66
    b += `<path d="M${kx - 66} ${y + h}V${ky + 64}Q${kx - 66} ${ky + 26} ${kx - 28} ${ky + 22}H${kx + 28}Q${kx + 66} ${ky + 26} ${kx + 66} ${ky + 64}V${y + h}Z" fill="${P.brand}"/>`
    b += `<rect x="${kx - 12}" y="${ky + 6}" width="24" height="20" fill="${P.skinShade}"/>`
    b += `<circle cx="${kx}" cy="${ky - 22}" r="36" fill="${P.skin}"/>`
    b += `<path d="M${kx - 37} ${ky - 22}C${kx - 40} ${ky - 66} ${kx + 40} ${ky - 66} ${kx + 37} ${ky - 22}C${kx + 26} ${ky - 40} ${kx - 10} ${ky - 46} ${kx - 37} ${ky - 22}Z" fill="#3B2F2A"/>`
    b += `<circle cx="${kx - 13}" cy="${ky - 18}" r="4" fill="${P.ink}"/><circle cx="${kx + 13}" cy="${ky - 18}" r="4" fill="${P.ink}"/>`
    b += `<path d="M${kx - 12} ${ky - 2}Q${kx} ${ky + 9} ${kx + 12} ${ky - 2}" fill="none" stroke="${P.ink}" stroke-width="3" stroke-linecap="round"/>`
    b += `<ellipse cx="${kx - 24}" cy="${ky - 6}" rx="6" ry="4" fill="#FF8FB1" opacity=".5"/><ellipse cx="${kx + 24}" cy="${ky - 6}" rx="6" ry="4" fill="#FF8FB1" opacity=".5"/>`
    // 이름표
    b += `<rect x="${kx + 4}" y="${ky + 40}" width="70" height="32" rx="5" fill="#fff" stroke="${P.paperEdge}" stroke-width="2"/>`
    b += text('6-2 지우', { x: kx + 39, y: ky + 56, size: 15, weight: 800, valign: 'middle', maxWidth: 62 })
    return b + '</g>'
  }
  let s = photoFrame(20, 12, W - 40, 300, scene)
  s += pill({ x: W / 2, y: 340, text: '전체 공개로 올리려는 사진', size: 17, fill: '#fff', color: P.inkSoft, stroke: P.lineStrong, lip: true })
  return svg({ w: W, h: H, title: '전체 공개로 올리려는 사진: 뭉게구름초등학교 정문 앞에서 “6-2 지우” 이름표를 단 아이가 웃고 있어요', body: s })
}

ART['u8-share-think'] = () => {
  const W = 640
  const H = 348
  let s = ''
  // 올리려는 게시물
  s += card({ x: 18, y: 22, w: 214, h: 262, r: 20, fill: '#fff', stroke: P.line, lip: 6 })
  s += playgroundScene(32, 36, 186, 136)
  s += `<rect x="34" y="186" width="150" height="10" rx="5" fill="${P.line}"/><rect x="34" y="204" width="110" height="10" rx="5" fill="${P.line}"/>`
  s += `<rect x="34" y="228" width="182" height="40" rx="12" fill="${P.brand}"/>` + text('올리기', { x: 125, y: 248, size: 19, weight: 800, fill: '#fff', valign: 'middle' })
  s += `<rect x="26" y="220" width="198" height="56" rx="16" fill="none" stroke="${P.warn}" stroke-width="3" stroke-dasharray="6 6"/>`
  s += icon('pointer', { x: 196, y: 274, size: 32, color: P.ink })
  s += mascot({ x: 140, y: 346, size: 54, mood: 'think' })
  const Q = [
    { t: '누가 볼 수 있나요?', sub: '모두에게 보이는지 확인해요', c: P.brand, ic: 'eye' },
    { t: '영원히 남아도 괜찮나요?', sub: '지워도 누가 저장했을 수 있어요', c: UC, ic: 'clock' },
    { t: '다른 사람 얼굴이 있나요?', sub: '친구 사진은 먼저 허락받아요', c: P.ok, ic: 'users' },
  ]
  Q.forEach((q, i) => {
    const y = 22 + i * 102
    const x = 262
    s += card({ x, y, w: 360, h: 86, r: 18, fill: '#fff', stroke: q.c, sw: 2.5, lip: 5 })
    s += numberBubble({ x: x + 2, y: y + 2, n: i + 1, r: 14, color: q.c })
    s += disc({ x: x + 46, y: y + 43, r: 25, color: q.c, draw: icon(q.ic, { x: x + 46, y: y + 43, size: 28, color: shade(q.c, -0.15), sw: 2.4 }) })
    s += text(q.t, { x: x + 84, y: y + 33, size: 19, weight: 800, anchor: 'start', valign: 'middle', maxWidth: 266 })
    s += text(q.sub, { x: x + 84, y: y + 60, size: 15, weight: 600, anchor: 'start', valign: 'middle', fill: P.inkSoft, maxWidth: 266 })
  })
  s += `<circle cx="236" cy="312" r="5" fill="${P.lineStrong}"/><circle cx="250" cy="296" r="7" fill="${P.lineStrong}"/>`
  return svg({ w: W, h: H, title: '사진을 올리기 전에 세 번 생각해요: ① 누가 볼 수 있나요? ② 영원히 남아도 괜찮나요? ③ 다른 사람 얼굴이 있나요?', body: s })
}

// ───────────────────────────── 4. 저작권 ─────────────────────────────

/** 아이가 그린 로켓 그림 (종이 안). x,y,w,h = 그림 칸 */
function rocketDrawing(x, y, w, h) {
  const cx = x + w / 2
  const cy = y + h / 2
  let s = `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8" fill="#F3F1FF"/>`
  for (const [dx, dy, r] of [[-80, -50, 5], [70, -60, 4], [86, 30, 6], [-70, 46, 4], [40, 70, 3]]) s += sparkle({ x: cx + dx, y: cy + dy, size: r * 3, color: P.sun })
  s += `<g transform="translate(${cx} ${cy}) rotate(30)">`
  s += `<path d="M0 -70C22 -46 24 -10 18 30H-18C-24 -10 -22 -46 0 -70Z" fill="#fff" stroke="${P.ink}" stroke-width="4" stroke-linejoin="round"/>`
  s += `<circle cx="0" cy="-22" r="12" fill="${P.sky}" stroke="${P.ink}" stroke-width="4"/>`
  s += `<path d="M-18 6L-38 36L-18 30Z M18 6L38 36L18 30Z" fill="${P.bad}" stroke="${P.ink}" stroke-width="4" stroke-linejoin="round"/>`
  s += `<path d="M-12 32Q0 74 12 32Z" fill="${P.warn}" stroke="${UC}" stroke-width="3" stroke-linejoin="round"/></g>`
  return s
}

ART['u8-copyright'] = () => {
  const W = 640
  const H = 352
  let s = ''
  // 그림 종이
  s += `<g transform="rotate(-3 180 160)">`
  s += card({ x: 46, y: 26, w: 270, h: 262, r: 14, fill: '#fff', stroke: P.lineStrong, lip: 6 })
  s += rocketDrawing(64, 44, 234, 186)
  s += text('지우 그림 · 2026', { x: 288, y: 262, size: 17, weight: 800, anchor: 'end', fill: P.brandDark })
  s += `</g>`
  // © 배지
  s += `<circle cx="312" cy="46" r="30" fill="${UC}" stroke="#fff" stroke-width="4"/>` + glyph(G.copyright, { x: 312, y: 46, size: 40, color: '#fff', sw: 2.6 })
  s += mascot({ x: 86, y: 346, size: 64, mood: 'cheer' })
  // 오른쪽: 다른 작품들
  const kinds = [
    { t: '글', draw: (x, y, c) => icon('doc', { x, y, size: 30, color: c, sw: 2.3 }), c: P.brand },
    { t: '음악', draw: (x, y, c) => icon('music', { x, y, size: 28, color: c }), c: P.pink },
    { t: '사진', draw: (x, y, c) => icon('camera', { x, y, size: 30, color: c, sw: 2.3 }), c: '#13A8A0' },
    { t: '영상', draw: (x, y, c) => icon('film', { x, y, size: 30, color: c, sw: 2.3 }), c: P.info },
  ]
  kinds.forEach((k, i) => {
    const x = 432 + (i % 2) * 120
    const y = 64 + Math.floor(i / 2) * 112
    s += disc({ x, y, r: 34, color: k.c, draw: k.draw(x, y, shade(k.c, -0.12)) })
    s += text(k.t, { x, y: y + 56, size: 18, weight: 800 })
  })
  s += pill({ x: 492, y: 312, text: '만든 사람의 것이에요', size: 19, fill: UC, color: '#fff', lip: true })
  return svg({ w: W, h: H, title: '지우가 그린 로켓 그림에 저작권 표시(©)가 붙어 있어요. 글, 음악, 사진, 영상도 모두 만든 사람의 것이에요', body: s })
}

const CC = [
  { id: 'by', code: 'BY', name: '저작자 표시', mean: '만든 사람을 꼭 밝혀요', g: 'person', c: P.ok },
  { id: 'nc', code: 'NC', name: '비영리', mean: '돈 버는 데 쓰지 않아요', g: 'coinNo', c: P.warnDark },
  { id: 'nd', code: 'ND', name: '변경 금지', mean: '고치지 않고 그대로 써요', g: 'equal', c: P.info },
  { id: 'sa', code: 'SA', name: '동일조건 변경허락', mean: '고친 것도 같은 조건으로 나눠요', g: 'share', c: P.brand },
]
const CC_G = {
  person: '<circle cx="12" cy="12" r="8.8"/><circle cx="12" cy="7.9" r="2.1"/><path d="M8.9 17.6V13Q8.9 11 10.9 11H13.1Q15.1 11 15.1 13V17.6"/>',
  coinNo: '<circle cx="12" cy="12" r="8.8"/><path d="M8 8.8L9.8 15.4L12 10.4L14.2 15.4L16 8.8 M7.8 11.6H16.2 M5.4 18.6L18.6 5.4"/>',
  equal: '<circle cx="12" cy="12" r="8.8"/><path d="M8 10H16 M8 14H16"/>',
  share: '<circle cx="12" cy="12" r="8.8"/><path d="M15.6 9.6A4.1 4.1 0 1 0 16 13.2 M16.2 7V9.8H13.4"/>',
}

ART['u8-cc'] = (o = {}) => {
  const hl = o.highlight ?? null
  const W = 640
  const H = 344
  let s = pill({ x: W / 2, y: 28, text: 'CC 라이선스: “이 조건만 지키면 써도 돼요”', size: 18, fill: UC, color: '#fff', lip: true })
  CC.forEach((c, i) => {
    const x = 14 + (i % 2) * 312
    const y = 66 + Math.floor(i / 2) * 136
    const on = !hl || hl === c.id
    let g = card({ x, y, w: 300, h: 120, r: 20, fill: '#fff', stroke: hl && on ? c.c : P.line, sw: hl && on ? 3.5 : 2, lip: 5 })
    g += disc({ x: x + 54, y: y + 60, r: 36, color: c.c, draw: glyph(CC_G[c.g], { x: x + 54, y: y + 60, size: 52, color: shade(c.c, -0.15), sw: 1.9 }) })
    g += pill({ x: x + 126, y: y + 30, text: c.code, size: 15, fill: c.c, color: '#fff', mono: true })
    g += text(c.name, { x: x + 104, y: y + 64, size: 19, weight: 800, anchor: 'start', valign: 'middle', maxWidth: 186 })
    g += text(c.mean, { x: x + 104, y: y + 93, size: 15, weight: 600, anchor: 'start', valign: 'middle', fill: P.inkSoft, maxWidth: 186 })
    s += on ? g : `<g opacity=".35">${g}</g>`
  })
  return svg({ w: W, h: H, title: 'CC 라이선스의 네 가지 조건: BY 저작자 표시(만든 사람 밝히기), NC 비영리(돈 버는 데 쓰지 않기), ND 변경 금지(고치지 않기), SA 동일조건 변경허락(고친 것도 같은 조건으로 나누기)', body: s })
}

/** 호숫가 풍경 사진 내용 */
function lakeScene(x, y, w, h) {
  const id = uid('u8lk')
  let s = `<defs><clipPath id="${id}"><rect x="${x}" y="${y}" width="${w}" height="${h}" rx="8"/></clipPath></defs><g clip-path="url(#${id})">`
  s += `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#FFE3C4"/>`
  s += `<circle cx="${x + w * 0.7}" cy="${y + h * 0.42}" r="${h * 0.16}" fill="#FFB86B"/>`
  s += `<path d="M${x} ${y + h * 0.62}L${x + w * 0.22} ${y + h * 0.22}L${x + w * 0.42} ${y + h * 0.5}L${x + w * 0.58} ${y + h * 0.3}L${x + w} ${y + h * 0.66}Z" fill="#8E9CC9"/>`
  s += `<rect x="${x}" y="${y + h * 0.62}" width="${w}" height="${h * 0.38}" fill="#6CC6F0"/>`
  s += `<path d="M${x + w * 0.2} ${y + h * 0.75}h${w * 0.16}M${x + w * 0.56} ${y + h * 0.82}h${w * 0.2}M${x + w * 0.66} ${y + h * 0.7}h${w * 0.08}" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>`
  return s + '</g>'
}

ART['u8-credit'] = () => {
  const W = 640
  const H = 360
  let s = ''
  // 발표 화면 한 장
  const sx = 108
  const sy = 12
  const sw = 424
  const sh = 232
  s += card({ x: sx, y: sy, w: sw, h: sh, r: 14, fill: '#fff', stroke: P.lineStrong, lip: 6 })
  s += text('우리 동네 호수', { x: sx + 26, y: sy + 38, size: 21, weight: 800, anchor: 'start' })
  s += lakeScene(sx + 26, sy + 56, sw - 52, 128)
  const credit = '사진: 별빛작가, 「호숫가의 아침」, 자료 사이트, CC BY'
  s += `<rect x="${sx + 20}" y="${sy + 192}" width="${sw - 40}" height="28" rx="8" fill="${alpha(P.sun, 0.35)}" stroke="${P.warn}" stroke-width="2"/>`
  s += text(credit, { x: sx + sw / 2, y: sy + 206, size: 14, weight: 700, valign: 'middle', maxWidth: sw - 56 })
  // 출처 네 조각
  const parts = ['별빛작가', '「호숫가의 아침」', '자료 사이트', 'CC BY']
  const labels = ['누가 만들었나', '제목', '어디서 찾았나', '라이선스']
  const fs = 17
  const ws = parts.map((p) => pill.measure({ text: p, size: fs }).w)
  const lws = labels.map((l) => textWidth(l, 14) + 10)
  const cols = ws.map((w, i) => Math.max(w, lws[i]))
  const gap = 12
  const total = cols.reduce((a, b) => a + b, 0) + gap * (cols.length - 1)
  let cx = (W - total) / 2
  const py = 290
  s += `<path d="M${sx + 40} ${sy + sh + 4}L${R(cx - 6)} ${py - 22}M${sx + sw - 40} ${sy + sh + 4}L${R(cx + total + 6)} ${py - 22}" stroke="${P.warn}" stroke-width="2.5" stroke-dasharray="5 6"/>`
  parts.forEach((p, i) => {
    const c = LEVELS[i]
    const mx = cx + cols[i] / 2
    s += pill({ x: mx, y: py, text: p, size: fs, fill: mix(c, '#FFFFFF', 0.85), color: shade(c, -0.3), stroke: c, sw: 2, lip: true })
    s += text(labels[i], { x: mx, y: py + 38, size: 14, weight: 800, fill: shade(c, -0.2) })
    cx += cols[i] + gap
  })
  return svg({ w: W, h: H, title: '발표 화면 사진 아래에 출처를 써요: 사진: 별빛작가, 「호숫가의 아침」, 자료 사이트, CC BY. 누가 만들었는지, 제목, 어디서 찾았는지, 라이선스예요', body: s })
}
const LEVELS = ['#5B5BF7', '#2D9CDB', '#13A8A0', '#F5A623']

// ───────────────────────────── 5. AI ─────────────────────────────

/** AI 로봇(동그란 화면 얼굴). x,y = 머리 가운데, size = 머리 폭 */
function aiBot({ x = 0, y = 0, size = 100, mood = 'happy', color = '#13A8A0' } = {}) {
  const edge = shade(color, -0.3)
  let b = `<path d="M0 -50V-64" stroke="${edge}" stroke-width="5" stroke-linecap="round"/><circle cx="0" cy="-68" r="8" fill="${P.sun}" stroke="${shade(P.sun, -0.3)}" stroke-width="3"/>`
  b += `<rect x="-60" y="-14" width="14" height="28" rx="6" fill="${edge}"/><rect x="46" y="-14" width="14" height="28" rx="6" fill="${edge}"/>`
  b += `<rect x="-50" y="-50" width="100" height="92" rx="28" fill="${color}" stroke="${edge}" stroke-width="3.5"/>`
  b += `<rect x="-38" y="-36" width="76" height="58" rx="18" fill="#1E2A3A"/>`
  if (mood === 'proud') {
    b += `<path d="M-24 -10Q-16 -20 -8 -10M8 -10Q16 -20 24 -10" fill="none" stroke="${P.mint}" stroke-width="4.5" stroke-linecap="round"/>`
    b += `<path d="M-14 4Q0 18 14 4" fill="none" stroke="${P.mint}" stroke-width="4" stroke-linecap="round"/>`
  } else {
    b += `<ellipse cx="-16" cy="-12" rx="7" ry="9" fill="${P.mint}"/><ellipse cx="16" cy="-12" rx="7" ry="9" fill="${P.mint}"/>`
    b += `<path d="M-12 6Q0 16 12 6" fill="none" stroke="${P.mint}" stroke-width="4" stroke-linecap="round"/>`
  }
  b += `<path d="M-38 -40Q-30 -46 -18 -46" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".5" fill="none"/>`
  return at(x, y, size / 120, b)
}

/** 책 더미. x = 가운데, y = 바닥 */
function bookStack({ x = 0, y = 0, n = 4 } = {}) {
  const cols = ['#5B8DEF', '#F5A623', '#1FB57A', '#F0506E', '#7C5CFF']
  let s = ''
  for (let i = 0; i < n; i++) {
    const w = 150 - (i % 2) * 18
    const off = [0, 8, -6, 4, -2][i]
    const yy = y - (i + 1) * 24
    s += `<rect x="${R(x - w / 2 + off)}" y="${yy}" width="${w}" height="22" rx="4" fill="${cols[i % cols.length]}" stroke="${shade(cols[i % cols.length], -0.25)}" stroke-width="2"/>`
    s += `<rect x="${R(x - w / 2 + off + 10)}" y="${yy + 7}" width="${w * 0.35}" height="5" rx="2.5" fill="#fff" opacity=".7"/>`
  }
  return s
}

ART['u8-ai-guess'] = ({ sunny = 7 } = {}) => {
  // 열 개의 예문에서 가장 많이 나온 표현을 고르는 작은 모형. 실제 AI의 신뢰도가 아니다.
  const cloudy = 10 - sunny
  const prediction = sunny === cloudy ? '?' : sunny > cloudy ? '맑아요' : '흐려요'
  const W = 640
  const H = 330
  let s = groundShadow({ x: 128, y: 306, w: 190 })
  s += bookStack({ x: 128, y: 306, n: 4 })
  s += aiBot({ x: 128, y: 140, size: 118 })
  for (const [dx, dy, a] of [[-92, -86, -12], [78, -96, 10], [96, -24, 16]]) s += `<g transform="translate(${128 + dx} ${140 + dy}) rotate(${a})">${icon('doc', { x: 0, y: 0, size: 28, color: P.inkFaint, sw: 2 })}</g>`
  const x = 268
  const y = 22
  const w = 356
  s += card({ x, y, w, h: 286, r: 20, fill: '#fff', stroke: P.line, lip: 6 })
  s += text('오늘 하늘이 정말', { x: x + 24, y: y + 46, size: 22, weight: 800, anchor: 'start' })
  s += `<rect x="${x + 214}" y="${y + 22}" width="108" height="34" rx="9" fill="${P.brandSoft}" stroke="${P.brand}" stroke-width="2.5" stroke-dasharray="6 5"/>`
  s += text(prediction, { x: x + 268, y: y + 40, size: 21, weight: 900, fill: P.brand, valign: 'middle' })
  s += text('이렇게 끝난 예문은 몇 개일까요?', { x: x + 24, y: y + 95, size: 17, weight: 700, fill: P.inkSoft, anchor: 'start' })
  for (const [i, [word, n, color]] of [['맑아요', sunny, P.ok], ['흐려요', cloudy, P.info]].entries()) {
    const yy = y + 146 + i * 54
    s += text(word, { x: x + 24, y: yy, size: 20, weight: 800, anchor: 'start', valign: 'middle' })
    for (let j = 0; j < 10; j++) {
      s += `<rect x="${x + 108 + j * 18}" y="${yy - 12}" width="15" height="24" rx="4" fill="${j < n ? color : P.line}"/>`
    }
    s += text(`${n}개`, { x: x + w - 18, y: yy, size: 18, weight: 800, anchor: 'end', valign: 'middle' })
  }
  s += text(prediction === '?' ? '수가 같아서 한쪽을 고를 수 없어요' : '더 많이 본 표현을 골랐어요', { x: x + w / 2, y: y + 260, size: 17, weight: 700, fill: P.inkSoft })
  return svg({ w: W, h: H, title: `예문 10개 중 맑아요 ${sunny}개, 흐려요 ${cloudy}개. ${prediction === '?' ? '동점이에요.' : '예측한 문장. 오늘 하늘이 정말 ' + prediction}`, body: s })
}

ART['u8-ai-oops'] = () => {
  const W = 640
  const H = 380
  let s = macWindow({
    x: 14, y: 16, w: 476, h: 340, title: 'AI 채팅',
    body: ({ w }) => {
      let b = ''
      // 내 질문 (오른쪽)
      const q = wrapText('세종대왕이 맥북을 던진 사건 알려 줘', 230, 17, { weight: 700 })
      const qh = 22 + q.length * 23
      const qw = 262
      b += `<rect x="${w - qw - 18}" y="20" width="${qw}" height="${qh}" rx="16" fill="${P.brand}"/>`
      b += textLines(q, { x: w - qw - 2, y: 20 + 27, size: 17, weight: 700, anchor: 'start', fill: '#fff', lineHeight: 1.35 })
      // AI 대답 (왼쪽)
      const a = wrapText('네! 조선왕조실록에 따르면, 세종대왕은 훈민정음을 쓰다가 화가 나서 맥북을 던졌대요.', 300, 17, { weight: 600 })
      const ay = 40 + qh
      const ah = 24 + a.length * 23
      b += aiBot({ x: 42, y: ay + 26, size: 46 })
      b += `<rect x="78" y="${ay}" width="336" height="${ah}" rx="16" fill="#EEF0F5"/>`
      b += textLines(a, { x: 96, y: ay + 29, size: 17, weight: 600, anchor: 'start', lineHeight: 1.35 })
      return b
    },
  })
  s += stamp({ x: 360, y: 290, label: '지어낸 말!', size: 28, angle: -8 })
  s += speechBubble({ x: 494, y: 54, w: 136, text: '그때는 맥북이 없었어요!', size: 17, tail: 'bottom', tailAt: 0.55 })
  s += mascot({ x: 566, y: 300, size: 92, mood: 'oops' })
  s += text('?', { x: 512, y: 210, size: 30, weight: 900, fill: P.warn }) + text('?', { x: 620, y: 196, size: 24, weight: 900, fill: P.warn })
  return svg({ w: W, h: H, title: 'AI 채팅에 “세종대왕이 맥북을 던진 사건 알려 줘”라고 물었더니, AI가 있지도 않은 이야기를 진짜처럼 지어냈어요. 세종대왕 때는 맥북이 없었어요', body: s })
}

ART['u8-ai-rules'] = () => {
  const W = 640
  const items = [
    { t: '개인정보는 넣지 않아요', sub: '이름·학교·사진은 비밀', ic: 'lock', c: P.pink },
    { t: '먼저 생각하고 힌트를 물어요', sub: '정답 대신 실마리를', ic: 'bulb', c: P.warnDark },
    { t: '답은 꼭 확인해요', sub: '교과서나 선생님께', ic: 'search', c: P.info },
    { t: '도움받은 부분은 밝혀요', sub: '“여기는 AI가 도왔어요”', ic: 'sparkle', c: P.brand },
  ]
  const cw = 300
  const ch = 132
  let s = ''
  items.forEach((it, i) => {
    const x = 14 + (i % 2) * (cw + 12)
    const y = 12 + Math.floor(i / 2) * (ch + 16)
    s += card({ x, y, w: cw, h: ch, r: 20, fill: '#fff', stroke: it.c, sw: 2.5, lip: 5 })
    s += numberBubble({ x: x + 4, y: y + 4, n: i + 1, r: 14, color: it.c })
    s += disc({ x: x + 54, y: y + ch / 2, r: 34, color: it.c, draw: icon(it.ic, { x: x + 54, y: y + ch / 2, size: 36, color: shade(it.c, -0.12), sw: 2.4 }) })
    const lines = wrapText(it.t, 188, 19, { weight: 800 })
    const ty = y + ch / 2 - (lines.length - 1) * 12 - 12
    s += textLines(lines, { x: x + 104, y: ty, size: 19, weight: 800, anchor: 'start', lineHeight: 1.3 })
    s += text(it.sub, { x: x + 104, y: ty + lines.length * 25 + 6, size: 15, weight: 600, anchor: 'start', fill: P.inkSoft, maxWidth: 186 })
  })
  return svg({ w: W, h: 12 + 2 * (ch + 16) + 4, title: 'AI와 지내는 네 가지 약속: ① 개인정보는 넣지 않아요 ② 먼저 생각하고 힌트를 물어요 ③ 답은 꼭 확인해요 ④ 도움받은 부분은 밝혀요', body: s })
}

ART['u8-ai-age'] = () => {
  const W = 640
  const H = 330
  let s = ''
  // 가입 화면
  const x = 20
  const y = 20
  const w = 262
  s += card({ x, y, w, h: 288, r: 20, fill: '#fff', stroke: P.line, lip: 6 })
  s += text('가입하기', { x: x + w / 2, y: y + 40, size: 22, weight: 800 })
  const field = (yy, label) => text(label, { x: x + 22, y: yy, size: 15, weight: 700, anchor: 'start', fill: P.inkSoft }) +
    `<rect x="${x + 22}" y="${yy + 10}" width="${w - 44}" height="34" rx="9" fill="${P.surface2}" stroke="${P.lineStrong}" stroke-width="2"/>`
  s += field(y + 76, '닉네임')
  s += field(y + 136, '나이')
  s += `<rect x="${x + 22}" y="${y + 196}" width="26" height="26" rx="6" fill="${P.ok}"/>` + icon('check', { x: x + 35, y: y + 209, size: 20, color: '#fff', sw: 3.4 })
  s += text('보호자 동의', { x: x + 58, y: y + 209, size: 17, weight: 800, anchor: 'start', valign: 'middle' })
  s += icon('users', { x: x + w - 40, y: y + 209, size: 30, color: P.okDark, sw: 2.2 })
  s += `<rect x="${x + 22}" y="${y + 236}" width="${w - 44}" height="36" rx="11" fill="${P.brand}"/>` + text('다음', { x: x + w / 2, y: y + 254, size: 17, weight: 800, fill: '#fff', valign: 'middle' })
  // 나이 표지판 두 개
  const sign = (yy, c, head, sub, draw) => {
    let g = card({ x: 312, y: yy, w: 310, h: 118, r: 20, fill: '#fff', stroke: c, sw: 3, lip: 5 })
    g += disc({ x: 366, y: yy + 59, r: 36, color: c, draw: draw(366, yy + 59) })
    g += text(head, { x: 416, y: yy + 44, size: 22, weight: 900, anchor: 'start', fill: shade(c, -0.2) })
    g += textLines(wrapText(sub, 190, 16), { x: 416, y: yy + 74, size: 16, weight: 700, anchor: 'start', fill: P.inkSoft, lineHeight: 1.3 })
    return g
  }
  s += sign(20, P.ok, '동의 조건', '보호자 동의가 필요한지 확인해요', (cx, cy) => icon('users', { x: cx, y: cy, size: 38, color: P.okDark, sw: 2.2 }))
  s += sign(166, UC, '이용 나이', '최소 이용 나이를 지켜요', (cx, cy) => aiBot({ x: cx, y: cy + 6, size: 46 }))
  return svg({ w: W, h: H, title: '가입 화면에서 동의 조건과 최소 이용 나이를 보호자와 함께 확인해요.', body: s })
}

// ───────────────────────────── 6. 건강 ─────────────────────────────

/** 시계 얼굴 + 20분 부채꼴. x,y = 가운데 */
function clock20({ x = 0, y = 0, r = 52, color = P.brand } = {}) {
  const a0 = -Math.PI / 2
  const a1 = a0 + (Math.PI * 2) / 3
  let s = `<circle cx="${x}" cy="${y + 3}" r="${r}" fill="${P.shadow}"/><circle cx="${x}" cy="${y}" r="${r}" fill="#fff" stroke="${color}" stroke-width="4"/>`
  s += `<path d="M${x} ${y}L${R(x + Math.cos(a0) * (r - 8))} ${R(y + Math.sin(a0) * (r - 8))}A${r - 8} ${r - 8} 0 0 1 ${R(x + Math.cos(a1) * (r - 8))} ${R(y + Math.sin(a1) * (r - 8))}Z" fill="${alpha(color, 0.25)}"/>`
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    s += `<path d="M${R(x + Math.cos(a) * (r - 6))} ${R(y + Math.sin(a) * (r - 6))}L${R(x + Math.cos(a) * (r - (i % 3 ? 11 : 15)))} ${R(y + Math.sin(a) * (r - (i % 3 ? 11 : 15)))}" stroke="${P.inkSoft}" stroke-width="${i % 3 ? 2 : 3}" stroke-linecap="round"/>`
  }
  s += `<path d="M${x} ${y}V${y - r + 18}M${x} ${y}L${R(x + Math.cos(a1) * (r - 20))} ${R(y + Math.sin(a1) * (r - 20))}" stroke="${P.ink}" stroke-width="4" stroke-linecap="round"/><circle cx="${x}" cy="${y}" r="4" fill="${P.ink}"/>`
  return s
}

ART['u8-202020'] = () => {
  const W = 640
  const cw = 192
  const gx = (W - cw * 3) / 4
  const y = 12
  const ch = 280
  const panels = [
    { n: '20', unit: '분마다', sub: '화면을 20분 봤다면', c: P.brand, draw: (cx, cy) => clock20({ x: cx, y: cy, r: 54, color: P.brand }) },
    { n: '20', unit: '초 동안', sub: '20초 동안 쉬면서', c: UC, draw: (cx, cy) => disc({ x: cx, y: cy, r: 54, color: UC, draw: glyph(G.hourglass, { x: cx, y: cy, size: 66, color: shade(UC, -0.15), sw: 1.8 }) }) },
    {
      n: '20', unit: '피트', sub: '약 6m 먼 곳을 봐요', c: P.ok,
      draw: (cx, cy) => {
        let d = icon('eye', { x: cx - 50, y: cy + 8, size: 40, color: P.ink, sw: 2.2 })
        d += `<path d="M${cx - 26} ${cy + 8}L${cx + 30} ${cy - 2}" stroke="${P.ok}" stroke-width="3" stroke-dasharray="4 6" stroke-linecap="round"/>`
        d += `<rect x="${cx + 43}" y="${cy - 2}" width="8" height="34" rx="3" fill="${P.woodDark}"/><circle cx="${cx + 47}" cy="${cy - 14}" r="22" fill="#5DBB63"/><circle cx="${cx + 34}" cy="${cy - 4}" r="13" fill="#4FAE56"/>`
        return d
      },
    },
  ]
  let s = ''
  panels.forEach((p, i) => {
    const x = gx + i * (cw + gx)
    const cx = x + cw / 2
    s += card({ x, y, w: cw, h: ch, r: 22, fill: '#fff', stroke: p.c, sw: 2.5, lip: 6 })
    const nw = textWidth(p.n, 46, { weight: 900 })
    const uw = textWidth(p.unit, 22, { weight: 800 })
    const left = cx - (nw + 6 + uw) / 2
    s += text(p.n, { x: left, y: y + 62, size: 46, weight: 900, anchor: 'start', fill: p.c })
    s += text(p.unit, { x: left + nw + 6, y: y + 60, size: 22, weight: 800, anchor: 'start', fill: P.ink })
    s += p.draw(cx, y + 150)
    s += text(p.sub, { x: cx, y: y + 252, size: 16, weight: 700, fill: P.inkSoft, maxWidth: cw - 20 })
    if (i < 2) s += `<circle cx="${R(x + cw + gx / 2)}" cy="${y + ch / 2}" r="12" fill="#fff" stroke="${P.lineStrong}" stroke-width="2"/>` + icon('arrow-right', { x: x + cw + gx / 2, y: y + ch / 2, size: 15, color: P.inkSoft, sw: 3 })
  })
  return svg({ w: W, h: y + ch + 14, title: '20-20-20 규칙: 화면을 20분 봤다면, 20초 동안, 20피트(약 6m) 먼 곳을 바라봐요', body: s })
}

/** 옆에서 본 책상·의자·맥북과 앉은 아이. x,y = 장면 왼쪽 위 (폭 440, 높이 340) */
function deskScene(x, y, mode) {
  const bad = mode === 'bad'
  const X = (v) => R(x + v)
  const Y = (v) => R(y + v)
  const floor = 330
  const limb = (pts, w, color) => `<path d="M${pts.map(([a, b]) => `${X(a)} ${Y(b)}`).join('L')}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
  let s = `<rect x="${X(0)}" y="${Y(floor)}" width="440" height="8" rx="4" fill="${P.lineStrong}"/>`
  // 의자
  s += `<rect x="${X(56)}" y="${Y(96)}" width="14" height="144" rx="7" fill="${P.woodDark}"/>`
  s += `<rect x="${X(56)}" y="${Y(226)}" width="112" height="14" rx="7" fill="${P.wood}"/>`
  s += `<path d="M${X(68)} ${Y(240)}V${Y(floor)}M${X(156)} ${Y(240)}V${Y(floor)}" stroke="${P.woodDark}" stroke-width="8" stroke-linecap="round"/>`
  // 책상
  s += `<rect x="${X(200)}" y="${Y(200)}" width="230" height="12" rx="5" fill="${P.wood}"/><path d="M${X(414)} ${Y(212)}V${Y(floor)}" stroke="${P.woodDark}" stroke-width="10" stroke-linecap="round"/>`
  // 맥북 (옆모습): 바닥판 + 뒤로 젖힌 화면
  s += `<rect x="${X(250)}" y="${Y(193)}" width="104" height="8" rx="3" fill="${P.aluDark}" stroke="${P.aluEdge}" stroke-width="1.5"/>`
  s += `<path d="M${X(352)} ${Y(196)}L${X(374)} ${Y(112)}" stroke="${P.aluEdge}" stroke-width="8" stroke-linecap="round"/><path d="M${X(347)} ${Y(190)}L${X(368)} ${Y(112)}" stroke="#9FD0F5" stroke-width="3" stroke-linecap="round"/>`
  const pants = '#4A5070'
  const shirt = P.brand
  if (!bad) {
    s += limb([[96, 228], [196, 226], [200, 318]], 30, pants)
    s += limb([[200, 322], [226, 324]], 14, '#2C3040')
    s += limb([[94, 214], [100, 140]], 48, shirt)
    s += limb([[108, 150], [138, 196]], 18, shirt)
    s += limb([[138, 196], [252, 190]], 15, P.skinShade)
    s += `<rect x="${X(100)}" y="${Y(104)}" width="18" height="24" fill="${P.skinShade}"/>`
    s += `<circle cx="${X(112)}" cy="${Y(92)}" r="27" fill="${P.skin}"/>`
    s += `<path d="M${X(86)} ${Y(96)}C${X(80)} ${Y(56)} ${X(130)} ${Y(52)} ${X(138)} ${Y(80)}C${X(122)} ${Y(72)} ${X(104)} ${Y(76)} ${X(98)} ${Y(100)}Z" fill="#3B2F2A"/>`
    s += `<circle cx="${X(128)}" cy="${Y(92)}" r="3.4" fill="${P.ink}"/><path d="M${X(132)} ${Y(106)}Q${X(128)} ${Y(110)} ${X(124)} ${Y(108)}" fill="none" stroke="${P.ink}" stroke-width="2.4" stroke-linecap="round"/>`
    s += `<path d="M${X(136)} ${Y(94)}L${X(360)} ${Y(150)}" stroke="${P.ok}" stroke-width="3" stroke-dasharray="5 7" stroke-linecap="round"/>`
  } else {
    s += limb([[118, 226], [188, 228], [172, 290]], 30, pants)
    s += limb([[170, 294], [192, 296]], 14, '#2C3040')
    s += `<path d="M${X(118)} ${Y(214)}Q${X(118)} ${Y(150)} ${X(196)} ${Y(140)}" fill="none" stroke="${shirt}" stroke-width="48" stroke-linecap="round"/>`
    s += limb([[200, 150], [226, 196]], 18, shirt)
    s += limb([[226, 196], [266, 190]], 15, P.skinShade)
    s += `<circle cx="${X(258)}" cy="${Y(148)}" r="27" fill="${P.skin}"/>`
    s += `<path d="M${X(232)} ${Y(140)}C${X(230)} ${Y(104)} ${X(280)} ${Y(100)} ${X(286)} ${Y(132)}C${X(270)} ${Y(124)} ${X(250)} ${Y(126)} ${X(244)} ${Y(150)}Z" fill="#3B2F2A"/>`
    s += `<circle cx="${X(275)}" cy="${Y(150)}" r="3.4" fill="${P.ink}"/><path d="M${X(276)} ${Y(164)}H${X(268)}" stroke="${P.ink}" stroke-width="2.4" stroke-linecap="round"/>`
  }
  return s
}

ART['u8-posture'] = (o = {}) => {
  const bad = o.mode === 'bad'
  if (bad) {
    const s = deskScene(10, -64, 'bad')
    return svg({ w: 460, h: 282, title: '의자 앞쪽에 걸터앉아 등을 동그랗게 구부리고, 얼굴을 맥북 화면에 바짝 댄 아이. 발은 바닥에 닿지 않아요', body: s })
  }
  // 설명 카드 옆 좁은 칸에서도 이름표가 읽히게: 장면은 0.8배로 줄이고 이름표 글자는 크게
  const W = 640
  const H = 292
  const marks = [[112, 16, '고개는 살짝만 숙여요'], [250, 84, '화면은 팔 길이쯤'], [36, 132, '등은 의자에 쏙'], [232, 284, '발은 바닥에']]
  let scene = deskScene(0, -30, 'good')
  marks.forEach(([mx, my], i) => { scene += numberBubble({ x: mx, y: my, n: i + 1, r: 17, color: P.ok }) })
  let s = at(4, 22, 0.8, scene)
  marks.forEach(([, , t], i) => {
    const y = 46 + i * 68
    s += card({ x: 368, y: y - 29, w: 264, h: 58, r: 18, fill: '#fff', stroke: P.ok, sw: 2.5, lip: 4 })
    s += numberBubble({ x: 396, y, n: i + 1, r: 16, color: P.ok })
    s += text(t, { x: 422, y, size: 21, weight: 800, anchor: 'start', valign: 'middle', maxWidth: 200 })
  })
  return svg({ w: W, h: H, title: '바른 자세: ① 고개는 살짝만 숙여요 ② 화면은 팔 길이쯤 떨어뜨려요 ③ 등은 의자에 붙여요 ④ 발은 바닥에 닿게 해요', body: s })
}

/** 해 모양(밝기) 기호. x,y = 가운데 */
function sunGlyph({ x = 0, y = 0, r = 7, rays = 6, color = '#fff' } = {}) {
  let s = `<circle cx="${R(x)}" cy="${R(y)}" r="${r}" fill="none" stroke="${color}" stroke-width="2.6"/>`
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    s += `<path d="M${R(x + Math.cos(a) * (r + 4))} ${R(y + Math.sin(a) * (r + 4))}L${R(x + Math.cos(a) * (r + 4 + rays))} ${R(y + Math.sin(a) * (r + 4 + rays))}" stroke="${color}" stroke-width="2.6" stroke-linecap="round"/>`
  }
  return s
}

ART['u8-night'] = () => {
  const W = 640
  const H = 340
  let s = `<rect x="0" y="0" width="${W}" height="${H}" rx="26" fill="#2B3163"/>`
  s += `<circle cx="84" cy="70" r="34" fill="#FFE59A"/><circle cx="100" cy="58" r="30" fill="#2B3163"/>`
  for (const [x, y, z] of [[180, 40, 12], [560, 50, 14], [600, 120, 9], [250, 92, 8], [420, 36, 10]]) s += sparkle({ x, y, size: z, color: '#FFE59A' })
  // 밝기 키 두 개
  const key2 = (x, label, r, rays) => `<rect x="${x - 44}" y="${78}" width="88" height="70" rx="12" fill="${P.keyDarkLip}"/><rect x="${x - 44}" y="${74}" width="88" height="70" rx="12" fill="${P.keyDark}"/>` +
    sunGlyph({ x, y: 102, r, rays, color: P.keyDarkInk }) + text(label, { x, y: 132, size: 13, weight: 700, fill: P.keyDarkInk, valign: 'middle' })
  s += key2(270, 'F1', 5, 4) + key2(370, 'F2', 7, 7)
  s += pill({ x: 320, y: 176, text: '밤에는 밝기를 낮춰요', size: 17, fill: '#fff', color: P.ink, lip: true })
  // 침대 + 잠든 깜빡이
  s += `<rect x="404" y="236" width="214" height="56" rx="12" fill="#C9A6FF"/><rect x="404" y="214" width="16" height="96" rx="6" fill="#8E6BD8"/><rect x="602" y="244" width="16" height="66" rx="6" fill="#8E6BD8"/>`
  s += `<ellipse cx="462" cy="226" rx="38" ry="16" fill="#fff"/>`
  s += mascot({ x: 466, y: 262, size: 70, mood: 'sleep' })
  s += `<path d="M436 246H612V284Q612 292 604 292H444Q436 292 436 284Z" fill="#F0E6FF"/><path d="M436 254H612" stroke="#D9C8FF" stroke-width="4"/>`
  // 닫은 맥북 + 시계
  s += `<rect x="46" y="270" width="160" height="12" rx="5" fill="${P.wood}"/><path d="M64 282V312M188 282V312" stroke="${P.woodDark}" stroke-width="7" stroke-linecap="round"/>`
  s += `<rect x="70" y="256" width="112" height="14" rx="4" fill="${P.aluDark}" stroke="${P.aluEdge}" stroke-width="1.5"/>`
  s += pill({ x: 214, y: 228, text: '자기 1시간 전엔 화면 끄기', size: 16, fill: P.sun, color: P.ink, lip: true })
  return svg({ w: W, h: H, title: '밤 습관: 키보드 맨 윗줄 밝기 키(F1·F2)로 밤에는 화면을 어둡게 하고, 자기 1시간 전에는 맥북을 덮어요. 깜빡이가 침대에서 쿨쿨 자요', body: s })
}

// ───────────────────────────── 7. 보스 ─────────────────────────────

ART['u8-boss'] = (o = {}) => {
  const done = !!o.done
  const W = 640
  const H = 360
  let s = `<circle cx="320" cy="200" r="150" fill="${alpha(UC, 0.1)}"/><circle cx="320" cy="200" r="104" fill="${alpha(UC, 0.12)}"/>`
  const orbit = [
    [118, 108, (x, y) => key({ x, y, size: 56, color: P.sun, angle: -20 })],
    [522, 108, (x, y) => glyph(G.hook, { x: x - 6, y: y - 8, size: 36, color: P.inkSoft, sw: 2.6 }) + glyph(G.gift, { x: x + 12, y: y + 16, size: 24, color: P.pink, sw: 2.4 })],
    [86, 234, (x, y) => glyph(G.pin, { x, y, size: 44, color: UC, sw: 2.6 })],
    [554, 234, (x, y) => glyph(G.copyright, { x, y, size: 44, color: P.brand, sw: 2.4 })],
    [178, 318, (x, y) => aiBot({ x, y: y + 4, size: 46 })],
    [462, 318, (x, y) => icon('eye', { x, y, size: 44, color: P.okDark, sw: 2.2 })],
  ]
  for (const [x, y, d] of orbit) s += `<circle cx="${x}" cy="${y + 3}" r="40" fill="${P.shadow}"/><circle cx="${x}" cy="${y}" r="40" fill="#fff" stroke="${P.line}" stroke-width="2"/>` + d(x, y)
  s += shieldShape({ x: 320, y: 214, size: 196, color: UC })
  s += mascot({ x: 320, y: 300, size: 112, mood: 'cheer' })
  s += pill({ x: 320, y: 36, text: done ? '안전 습관 정리' : '디지털 안전 미션', size: 24, fill: done ? P.ok : UC, color: '#fff', lip: true })
  s += sparkle({ x: 214, y: 120, size: 20, color: P.sun }) + sparkle({ x: 426, y: 132, size: 16, color: P.pink })
  if (done) for (const [x, y, z, c] of [[262, 88, 16, P.ok], [386, 84, 18, P.sun], [236, 196, 14, P.pink], [410, 214, 20, P.sun], [300, 120, 12, P.info]]) s += sparkle({ x, y, size: z, color: c })
  return svg({ w: W, h: H, title: (done ? '안전 습관 정리 ' : '디지털 안전 미션: ') + '방패 앞의 깜빡이 둘레에 열쇠(비밀번호), 낚싯바늘(피싱), 위치 핀(개인정보), 저작권 표시, AI 로봇, 눈(건강)이 모여 있어요', body: s })
}

export default ART
