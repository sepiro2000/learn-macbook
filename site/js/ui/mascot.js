// 깜빡이 — 터미널의 깜빡이는 블록 커서(▮)를 닮은 마스코트.
//   mascotSvg({ mood, size, title }) → SVG 문자열 (신뢰된 문자열, innerHTML로 넣어도 돼요)
//   say(container, text, mood)       → 깜빡이 + 말풍선을 container 안에 그려요. text는 신뢰된 HTML.
//                                       (사용자 입력을 넣을 땐 먼저 escapeHtml 하세요)
// mood: 'happy' | 'think' | 'wow' | 'oops' | 'cheer' | 'sleep'

import { h, clear } from '../core/dom.js'

export const MOODS = ['happy', 'think', 'wow', 'oops', 'cheer', 'sleep']

let uid = 0

const INK = '#1F2330'

function eyesOpen({ big = false, look = [0, 0] } = {}) {
  const ry = big ? 15 : 13
  const rx = big ? 12.5 : 11
  const pr = big ? 5 : 6.2
  const [lx, ly] = look
  const eye = (cx) => `
    <ellipse cx="${cx}" cy="52" rx="${rx}" ry="${ry}" fill="#fff"/>
    <circle cx="${cx + 1.5 + lx}" cy="${54 + ly}" r="${pr}" fill="${INK}"/>
    <circle cx="${cx + 4 + lx}" cy="${50 + ly}" r="2.3" fill="#fff"/>`
  return `<g class="m-eyes">${eye(46)}${eye(74)}</g>`
}

function eyesClosedHappy() {
  return `<g class="m-eyes m-eyes--closed" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round">
    <path d="M37 55 q9 -11 18 0"/><path d="M65 55 q9 -11 18 0"/></g>`
}

function eyesSleep() {
  return `<g class="m-eyes m-eyes--closed" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round">
    <path d="M37 52 q9 8 18 0"/><path d="M65 52 q9 8 18 0"/></g>`
}

function sparkle(x, y, s = 1, color = '#FFD23F') {
  return `<path class="m-spark" transform="translate(${x} ${y}) scale(${s})" fill="${color}"
    d="M0 -8 C1 -2 2 -1 8 0 C2 1 1 2 0 8 C-1 2 -2 1 -8 0 C-2 -1 -1 -2 0 -8Z"/>`
}

const MOUTH = {
  happy: `<path d="M51 73 q9 9 18 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
  think: `<path d="M54 77 q7 -3 13 1" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
  wow: `<ellipse cx="60" cy="78" rx="6" ry="7.5" fill="${INK}"/><ellipse cx="60" cy="81" rx="3.4" ry="2.6" fill="#FF8FA3"/>`,
  oops: `<path d="M49 79 q5.5 -5 11 0 q5.5 5 11 0" fill="none" stroke="${INK}" stroke-width="4" stroke-linecap="round"/>`,
  cheer: `<path d="M48 70 q12 0 24 0 q0 15 -12 15 q-12 0 -12 -15Z" fill="${INK}"/><path d="M53 79 q7 -5 14 0 q-2 5 -7 5 q-5 0 -7 -5Z" fill="#FF8FA3"/>`,
  sleep: `<path d="M55 76 q5 3 10 0" fill="none" stroke="${INK}" stroke-width="3.5" stroke-linecap="round"/>`,
}

/** 팔: 기본은 옆으로, cheer는 위로, think는 한 손을 턱에 */
function arms(mood, color) {
  const s = `fill="none" stroke="${color}" stroke-width="8" stroke-linecap="round"`
  if (mood === 'cheer') return `<path class="m-arm m-arm--l" d="M24 66 q-12 -8 -14 -24" ${s}/><path class="m-arm m-arm--r" d="M96 66 q12 -8 14 -24" ${s}/>`
  if (mood === 'think') return `<path d="M24 76 q-10 4 -11 15" ${s}/><path d="M96 80 q8 -2 0 -10 q-8 -6 -18 2" ${s}/>`
  if (mood === 'wow') return `<path d="M24 70 q-14 -2 -16 -14" ${s}/><path d="M96 70 q14 -2 16 -14" ${s}/>`
  if (mood === 'oops') return `<path d="M24 74 q-9 8 -8 18" ${s}/><path d="M96 66 q10 -10 4 -22" ${s}/>`
  return `<path d="M24 76 q-10 4 -11 15" ${s}/><path d="M96 76 q10 4 11 15" ${s}/>`
}

function extras(mood) {
  switch (mood) {
    case 'think':
      return `<g fill="#B9B9F5"><circle cx="104" cy="22" r="3"/><circle cx="111" cy="13" r="4"/><circle cx="117" cy="3" r="5"/></g>`
    case 'wow':
      return sparkle(12, 26, 1) + sparkle(108, 20, 0.8, '#FF6FA8') + sparkle(112, 44, 0.55)
    case 'cheer':
      return sparkle(10, 20, 1.1) + sparkle(110, 16, 0.9, '#3DD9B3') + sparkle(60, 4, 0.7, '#FF6FA8')
    case 'oops':
      return `<path d="M100 26 q5 8 0 11 q-5 -3 0 -11Z" fill="#7CC8FF" stroke="#4BA6E8" stroke-width="1.5"/>`
    case 'sleep':
      return `<g fill="#8C8CF0" font-family="-apple-system, 'Noto Sans', sans-serif" font-weight="800">
        <text x="98" y="26" font-size="16">z</text><text x="108" y="12" font-size="12">z</text></g>`
    default:
      return ''
  }
}

/**
 * 깜빡이 SVG 문자열.
 * @param {{ mood?: string, size?: number, title?: string, className?: string }} opts
 */
export function mascotSvg({ mood = 'happy', size = 96, title = '', className = '' } = {}) {
  if (!MOODS.includes(mood)) mood = 'happy'
  const id = `kb${++uid}`
  const body = '#5B5BF7'
  const bodyDark = '#4646DC'
  const eyes = mood === 'cheer' ? eyesClosedHappy() : mood === 'sleep' ? eyesSleep() : eyesOpen({ big: mood === 'wow', look: mood === 'think' ? [-2.5, -3.5] : [0, 0] })
  const brows = mood === 'oops'
    ? `<g fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"><path d="M38 34 l12 -4"/><path d="M82 34 l-12 -4"/></g>`
    : mood === 'think'
      ? `<g fill="none" stroke="${INK}" stroke-width="3.2" stroke-linecap="round"><path d="M38 33 q7 -5 14 -2"/></g>`
      : ''
  const label = title ? `<title>${title}</title>` : ''
  const height = Math.round(size * (140 / 120))
  return `<svg class="mascot mascot--${mood} ${className}" viewBox="0 0 120 140" width="${size}" height="${height}" ${title ? 'role="img"' : 'aria-hidden="true" focusable="false"'} xmlns="http://www.w3.org/2000/svg">${label}
  <defs>
    <linearGradient id="${id}-g" x1="0" y1="0" x2="0.35" y2="1">
      <stop offset="0" stop-color="#7C7CFF"/><stop offset="1" stop-color="${bodyDark}"/>
    </linearGradient>
  </defs>
  <ellipse cx="60" cy="131" rx="30" ry="5.5" fill="rgba(31,35,48,.13)" class="m-shadow"/>
  <g class="m-body">
    ${arms(mood, bodyDark)}
    <rect x="40" y="110" width="15" height="15" rx="7" fill="${bodyDark}"/>
    <rect x="65" y="110" width="15" height="15" rx="7" fill="${bodyDark}"/>
    <rect x="22" y="12" width="76" height="104" rx="24" fill="url(#${id}-g)"/>
    <rect x="30" y="19" width="22" height="40" rx="11" fill="#fff" opacity=".16"/>
    <g opacity=".55" fill="none" stroke="#fff" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M50 92 l6 5 l-6 5"/><path d="M61 102 h10" class="m-belly-cursor"/>
    </g>
    <ellipse cx="35" cy="68" rx="6.5" ry="4" fill="#FF8FB8" opacity=".6"/>
    <ellipse cx="85" cy="68" rx="6.5" ry="4" fill="#FF8FB8" opacity=".6"/>
    ${brows}
    ${eyes}
    ${MOUTH[mood]}
  </g>
  ${extras(mood)}
</svg>`.replace(/\n\s*/g, '\n')
}

/** 깜빡이 + 말풍선. container 내용을 바꾸고 감싼 요소를 돌려줘요. */
export function say(container, text, mood = 'happy', { size = 72, live = true } = {}) {
  const bubble = h('div', { class: 'say-bubble', role: live ? 'status' : null, html: text })
  const el = h('div', { class: `say say--${mood}` },
    h('div', { class: 'say-mascot', html: mascotSvg({ mood, size }) }),
    bubble,
  )
  if (container) {
    clear(container)
    container.appendChild(el)
  }
  return el
}
