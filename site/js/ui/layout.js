// 상단 바(로고 · 메뉴 · 레벨/연속 학습 칩)와 토스트 알림.
//   const layout = createLayout({ store, header, toastHost })
//   layout.setActive(routeName)          메뉴 강조
//   layout.setMode('default'|'focus'|'onboarding')   focus = 레슨 중(상단 바 숨김)
//   layout.toast({ emoji, title, text, tone:'brand'|'ok'|'warn'|'info', timeout })
//   layout.quiet(badgeId) / layout.isQuiet(badgeId)   이 배지는 토스트로 따로 알리지 않기(화면이 직접 보여 줄 때)
//   josa(word, '이/가' | '을/를' | '은/는' | '와/과' | '으로/로' | '이에요/예요')  받침에 맞는 조사
//   unitStyle(unit) → '--u:#..;--u-dark:#..;--u-soft:#..'  (유닛 강조색 CSS 변수, style 속성용)

import { h, clear } from '../core/dom.js'
import { href } from '../core/router.js'

export const NAV = [
  { route: 'map', label: '지도', emoji: '🗺️' },
  { route: 'playground', label: '놀이터', emoji: '🖥️' },
  { route: 'review', label: '복습', emoji: '🔁' },
  { route: 'badges', label: '배지', emoji: '🏅' },
  { route: 'parents', label: '보호자', emoji: '👪' },
]

export const CLOSE_SVG = '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>'

export const TAGLINE = '깜빡이와 함께 배우는 맥북과 컴퓨터'

/** 받침 여부에 맞는 조사. 한글이 아니면 받침 없는 쪽으로 봐요(숫자는 읽는 소리 기준). */
export function josa(word, pair) {
  const [withBatchim, without] = String(pair).split('/')
  const text = String(word ?? '').replace(/[\s'"’”)\]}!?.~]+$/u, '')
  const last = text.slice(-1)
  if (!last) return without
  const code = last.charCodeAt(0)
  let batchim = false
  let rieul = false
  if (code >= 0xac00 && code <= 0xd7a3) {
    const jong = (code - 0xac00) % 28
    batchim = jong > 0
    rieul = jong === 8
  } else if (/[0-9]/.test(last)) {
    batchim = '013678'.includes(last)
    rieul = '178'.includes(last)
  } else if (/[lmnr]/i.test(last)) {
    batchim = true
    rieul = /[lr]/i.test(last)
  }
  if (withBatchim === '으로') return batchim && !rieul ? '으로' : '로'
  return batchim ? withBatchim : without
}

function hexToRgb(hex) {
  const n = parseInt(hex.slice(1), 16)
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255]
}
function rgbToHex(rgb) {
  return '#' + rgb.map((v) => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('')
}
/** 두 색 섞기: t=0이면 a, t=1이면 b */
export function mixColor(a, b, t) {
  const A = hexToRgb(a)
  const B = hexToRgb(b)
  return rgbToHex(A.map((v, i) => v + (B[i] - v) * t))
}

export function unitColor(unit) {
  return /^#[0-9a-f]{6}$/i.test(unit?.color ?? '') ? unit.color : '#5B5BF7'
}

/** 유닛 강조색 CSS 변수 (style 속성 문자열): --u, --u-dark, --u-soft */
export function unitStyle(unit) {
  const c = unitColor(unit)
  return `--u:${c};--u-dark:${mixColor(c, '#1F2330', 0.3)};--u-soft:${mixColor(c, '#FFFFFF', 0.86)}`
}

export function createLayout({ store, header, toastHost }) {
  const quietIds = new Set()
  const links = new Map()

  const levelChip = h('a', { class: 'chip chip-level', href: href('badges') })
  const streakChip = h('span', { class: 'chip chip-streak', hidden: true })

  const skip = h('button', {
    class: 'skip-link',
    type: 'button',
    onclick: () => document.getElementById('app')?.focus(),
  }, '본문으로 건너뛰기')

  const logo = h('a', { class: 'logo', href: href('map'), 'aria-label': `learn-macbook 지도로 가기. ${TAGLINE}` },
    h('span', { class: 'logo-term', 'aria-hidden': 'true' },
      h('span', { class: 'lt-path' }, '~/'),
      h('span', { class: 'lt-name' }, 'learn-macbook'),
      h('span', { class: 'lt-pct' }, ' %'),
      h('span', { class: 'lt-cursor' }),
    ),
    h('span', { class: 'logo-tag', 'aria-hidden': 'true' }, TAGLINE),
  )

  const nav = h('nav', { class: 'main-nav', 'aria-label': '메뉴' },
    h('ul', { class: 'nav-list' }, NAV.map((item) => {
      const a = h('a', { class: 'nav-link', href: href(item.route), dataset: { route: item.route } },
        h('span', { class: 'nav-ico', 'aria-hidden': 'true' }, item.emoji),
        h('span', { class: 'nav-label' }, item.label),
      )
      links.set(item.route, a)
      return h('li', {}, a)
    })),
  )

  if (header) {
    clear(header)
    header.appendChild(skip)
    header.appendChild(h('div', { class: 'hdr' }, logo, nav, h('div', { class: 'hdr-status' }, levelChip, streakChip)))
  }

  function update() {
    const lv = store.level()
    const pct = Math.round(Math.min(1, Math.max(0, lv.progress)) * 100)
    const toNext = lv.next != null ? lv.next - lv.xp : 0
    clear(levelChip)
    levelChip.appendChild(h('span', { class: 'chip-emoji', 'aria-hidden': 'true' }, lv.emoji))
    levelChip.appendChild(h('span', { class: 'chip-body' },
      h('span', { class: 'chip-title' }, h('span', { class: 'chip-lv' }, `Lv.${lv.level}`), ' ', h('span', { class: 'chip-name' }, lv.title)),
      h('span', { class: 'xpbar', 'aria-hidden': 'true' }, h('span', { class: 'xpbar-fill', style: { width: `${pct}%` } })),
    ))
    levelChip.setAttribute('aria-label', lv.next != null
      ? `레벨 ${lv.level} ${lv.title}. 경험치 ${lv.xp}, 다음 레벨까지 ${toNext} XP. 배지 화면으로 가기`
      : `레벨 ${lv.level} ${lv.title}. 최고 레벨이에요. 배지 화면으로 가기`)
    levelChip.title = lv.next != null ? `${lv.xp} XP · 다음 레벨까지 ${toNext} XP` : `${lv.xp} XP · 최고 레벨!`

    const days = store.streak()
    streakChip.hidden = days < 1
    streakChip.textContent = `🔥 ${days}일째`
    streakChip.title = `${days}일째 배우고 있어요`
    streakChip.setAttribute('aria-label', `${days}일째 배우고 있어요`)
  }

  function setActive(name) {
    for (const [route, a] of links) {
      if (route === name) a.setAttribute('aria-current', 'page')
      else a.removeAttribute('aria-current')
    }
  }

  function setMode(mode = 'default') {
    document.body.classList.toggle('mode-focus', mode === 'focus')
    document.body.classList.toggle('mode-onboarding', mode === 'onboarding')
  }

  function toast({ emoji = '✨', title = '', text = '', tone = 'brand', timeout = 4200 } = {}) {
    if (!toastHost) return null
    const close = h('button', { class: 'toast-close', type: 'button', 'aria-label': '알림 닫기', html: CLOSE_SVG })
    const el = h('div', { class: `toast toast--${tone}` },
      h('span', { class: 'toast-emoji', 'aria-hidden': 'true' }, emoji),
      h('div', { class: 'toast-body' }, title ? h('strong', { class: 'toast-title' }, title) : null, text ? h('span', { class: 'toast-text' }, text) : null),
      close,
    )
    let timer = null
    const remove = () => {
      clearTimeout(timer)
      el.classList.add('is-leaving')
      setTimeout(() => el.remove(), 260)
    }
    close.addEventListener('click', remove)
    toastHost.appendChild(el)
    while (toastHost.children.length > 3) toastHost.firstElementChild.remove()
    if (timeout) timer = setTimeout(remove, timeout)
    return { el, close: remove }
  }

  store.on('change', update)
  update()

  return {
    update,
    setActive,
    setMode,
    toast,
    quiet: (id) => quietIds.add(id),
    isQuiet: (id) => quietIds.has(id),
  }
}
