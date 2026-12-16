// 깜빡이. 학습 힌트와 폴더 그림에 나오는 작은 픽셀 모니터.
// art/kit.js가 그림 안에 직접 넣을 수 있도록 120×140 좌표를 유지한다.
import { clear, escapeHtml, h } from '../core/dom.js'

export const MOODS = ['happy', 'think', 'wow', 'oops', 'cheer', 'sleep']
const faces = {
  happy: 'M8 8h2v3H8zm6 0h2v3h-2zM9 12h1v1H9zm1 1h4v1h-4zm4-1h1v1h-1z',
  cheer: 'M7 9h1V8h2v1h1v2h-1v-1H8v1H7zm6 0h1V8h2v1h1v2h-1v-1h-2v1h-1zm-3 3h4v1h-1v1h-2v-1h-1z',
  wow: 'M8 8h2v3H8zm6 0h2v3h-2zM11 12h2v2h-2z',
  oops: 'M8 9h2v2H8zm6 0h2v2h-2zm-4 3h4v1h-4zm-1 1h1v1H9zm5 0h1v1h-1z',
  think: 'M7 8h2v3H7zm6 0h2v3h-2zm-3 5h4v1h-4z',
  sleep: 'M7 10h3v1H7zm7 0h3v1h-3zm-3 3h2v1h-2z',
}

export function mascotSvg({ mood = 'happy', size = 96, title = '', className = '' } = {}) {
  if (!MOODS.includes(mood)) mood = 'happy'
  return `<svg class="mascot mascot--${mood} ${escapeHtml(className)}" viewBox="0 0 120 140" width="${size}" height="${Math.round(size * 140 / 120)}" ${title ? 'role="img"' : 'aria-hidden="true" focusable="false"'} xmlns="http://www.w3.org/2000/svg">
    ${title ? `<title>${escapeHtml(title)}</title>` : ''}
    <g shape-rendering="crispEdges" transform="translate(0 11) scale(5)">
      <path fill="#122352" d="M4 1h16v1h1v1h1v16h-1v2h-2v2H5v-2H3v-2H2V3h1V2h1z"/>
      <path fill="#3678ff" d="M4 2h16v1h1v15h-1v2H4v-2H3V3h1z"/>
      <path fill="#a0dfff" d="M4 2h16v1H4v15H3V3h1z"/>
      <path fill="#104ae2" d="M20 3h1v15h-1v2H4v-2h16z"/>
      <path fill="#142857" d="M6 5h12v1h1v9h-1v1H6v-1H5V6h1z"/>
      <path fill="#d1f4ff" d="M6 6h12v9H6z"/>
      <path fill="#8fd8ff" d="M6 6h12v1H7v8H6z"/>
      <path fill="#132854" d="${faces[mood]}"/>
      <path fill="#fff" d="M13 17h5v1h-5z"/>
    </g>
  </svg>`
}

export function say(container, text, mood = 'happy', { size = 42, live = true } = {}) {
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
