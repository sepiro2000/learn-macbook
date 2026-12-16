// DOM 헬퍼. 사용자 입력은 항상 escapeHtml 또는 textContent로 넣어요.

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (c) => ESC[c])
}

/**
 * 요소 만들기.
 *   h('button', { class: 'btn', onclick: fn, 'aria-label': '다음' }, '다음')
 *   h('div', { html: trustedHtml })      // 신뢰된(저장소 안의) HTML만!
 * children: 문자열(텍스트 노드로), Node, 배열, null/false(무시).
 */
export function h(tag, attrs = {}, ...children) {
  const el = document.createElement(tag)
  for (const [key, value] of Object.entries(attrs ?? {})) {
    if (value === undefined || value === null || value === false) continue
    if (key === 'class' || key === 'className') el.className = Array.isArray(value) ? value.filter(Boolean).join(' ') : value
    else if (key === 'html') el.innerHTML = value
    else if (key === 'text') el.textContent = value
    else if (key === 'style' && typeof value === 'object') Object.assign(el.style, value)
    else if (key === 'dataset') Object.assign(el.dataset, value)
    else if (key.startsWith('on') && typeof value === 'function') el.addEventListener(key.slice(2).toLowerCase(), value)
    else if (value === true) el.setAttribute(key, '')
    else el.setAttribute(key, String(value))
  }
  append(el, children)
  return el
}

function append(el, children) {
  for (const child of children) {
    if (child === null || child === undefined || child === false || child === true) continue
    if (Array.isArray(child)) append(el, child)
    else if (child instanceof Node) el.appendChild(child)
    else el.appendChild(document.createTextNode(String(child)))
  }
}

export const $ = (sel, root = document) => root.querySelector(sel)
export const $$ = (sel, root = document) => [...root.querySelectorAll(sel)]

/** 신뢰된 콘텐츠 HTML의 {name} 자리표시자를 이스케이프된 닉네임으로 바꿔요. */
export function fillName(html, nickname) {
  return String(html ?? '').replaceAll('{name}', escapeHtml(nickname || '탐험가'))
}

/** SVG 문자열을 요소로. (art 레지스트리 결과 전용) */
export function svgEl(svgString, className = 'art') {
  const wrap = h('div', { class: className, html: svgString })
  return wrap
}

export function clear(el) {
  while (el.firstChild) el.removeChild(el.firstChild)
  return el
}

export function prefersReducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches
}

/** 학습 중 새로 나온 해설이 하단 버튼에 가려진 경우 필요한 만큼만 내려요. */
export function showFeedbackInView(el) {
  requestAnimationFrame(() => {
    if (!el.isConnected || document.querySelector('dialog[open]')) return
    const top = (document.querySelector('.player-top')?.getBoundingClientRect().bottom ?? 0) + 12
    const bottom = Math.min(innerHeight, document.querySelector('.player-bottom')?.getBoundingClientRect().top ?? innerHeight) - 12
    const rect = el.getBoundingClientRect()
    const delta = Math.min(rect.bottom - bottom, rect.top - top)
    if (delta > 0) window.scrollBy({
      top: delta,
      behavior: prefersReducedMotion() || document.documentElement.classList.contains('reduced-motion') ? 'instant' : 'smooth',
    })
  })
}

/** 흔들기/반짝 같은 일회성 애니메이션 클래스 */
export function flash(el, cls, ms = 600) {
  if (!el) return
  el.classList.remove(cls)
  void el.offsetWidth
  el.classList.add(cls)
  setTimeout(() => el.classList.remove(cls), ms)
}
