// 부팅: store 로드 → 설정 적용 → 상단 바 → (첫 방문이면 온보딩) → 라우터 시작
import { createStore, memoryStorage } from './core/store.js'
import { createRouter } from './core/router.js'
import { clear, h } from './core/dom.js'
import { sound } from './core/sound.js'
import { speech } from './core/speech.js'
import { UNITS } from './content/index.js'
import { findSticker } from './content/stickers.js'
import { createLayout, josa } from './ui/layout.js'
import { renderOnboarding } from './ui/onboarding.js'
import { renderMap } from './ui/map.js'
import { renderLesson } from './ui/lesson-player.js'
import { renderReview } from './ui/review.js'
import { renderBadges } from './ui/badges.js'
import { renderParents } from './ui/parents.js'
import { mascotSvg } from './ui/mascot.js'
import { closeAllWindows } from './widgets/popup-window.js'

function pickStorage() {
  try {
    const s = window.localStorage
    const probe = '__learn-macbook-probe'
    s.setItem(probe, '1')
    s.removeItem(probe)
    return s
  } catch {
    // 사생활 보호 모드 등: 이번 방문 동안만 기억해요.
    return memoryStorage()
  }
}

const store = createStore({ storage: pickStorage() })
const app = document.getElementById('app')
const layout = createLayout({
  store,
  header: document.getElementById('site-header'),
  toastHost: document.getElementById('toasts'),
})

function applySettings() {
  const s = store.settings
  document.documentElement.classList.toggle('reduced-motion', Boolean(s.reducedMotion))
  sound.setEnabled(s.sound)
  speech.setEnabled(s.speech)
}
applySettings()
store.on('change', ({ reason }) => {
  if (reason === 'settings' || reason === 'import' || reason === 'reset') applySettings()
})

store.on('levelup', (lv) => {
  layout.toast({ emoji: lv.emoji, title: `레벨 업! Lv.${lv.level}`, text: `이제 ‘${lv.title}’${josa(lv.title, '이에요/예요')}`, tone: 'brand', timeout: 5200 })
  sound.play('levelup')
})
store.on('badge', ({ id }) => {
  if (!String(id).startsWith('sticker-') || layout.isQuiet(id)) return
  const s = findSticker(id)
  if (!s) return
  layout.toast({ emoji: s.emoji, title: '깜짝 스티커!', text: `‘${s.name}’ 스티커를 받았어요`, tone: 'ok' })
  sound.play('pop')
})

const TITLES = { map: '지도', lesson: '레슨', playground: '놀이터', review: '복습', badges: '배지', parents: '보호자 안내', onboarding: '반가워요' }
const SITE = 'learn-macbook'

let navId = 0
let firstRender = true

const env = {
  store,
  units: UNITS,
  layout,
  sound,
  speech,
  app,
  go: (name, ...params) => router.go(name, ...params),
}

/** 페이지 그리기. render(container, env, route) → 정리 함수 | { destroy } | 없음 */
function mount(name, render, route) {
  layout.setActive(name === 'lesson' || name === 'onboarding' ? null : name)
  layout.setMode(name === 'lesson' ? 'focus' : name === 'onboarding' ? 'onboarding' : 'default')
  speech.cancel()
  closeAllWindows() // 브라우저 뒤로 가기 등으로 화면이 바뀌면 떠 있던 가짜 창도 닫아요
  clear(app)
  app.className = `view view-${name}`
  document.title = `${TITLES[name] ?? '길을 잃었어요'} · ${SITE}`
  if (!firstRender) {
    window.scrollTo(0, 0)
    app.focus({ preventScroll: true })
  }
  firstRender = false
  let result
  try {
    result = render(app, env, route)
  } catch (err) {
    console.error('[main] 화면을 그리지 못했어요', err)
    renderBroken(app)
  }
  if (typeof result === 'function') return result
  if (result && typeof result.destroy === 'function') return () => result.destroy()
  return null
}

function renderBroken(container) {
  clear(container)
  container.appendChild(h('section', { class: 'page' },
    h('div', { class: 'card soon-card empty-state' },
      h('div', { html: mascotSvg({ mood: 'oops', size: 110 }) }),
      h('h1', {}, '앗, 화면을 그리지 못했어요'),
      h('p', {}, '새로 고침을 하거나 지도로 돌아가 볼까요?'),
      h('div', { class: 'actions' }, h('a', { class: 'btn btn-primary', href: '#/' }, '🗺️ 지도로')),
    ),
  ))
}

function renderComingSoon(container) {
  container.appendChild(h('section', { class: 'page' },
    h('div', { class: 'card soon-card empty-state' },
      h('div', { html: mascotSvg({ mood: 'think', size: 120 }) }),
      h('h1', {}, '놀이터는 준비 중이에요'),
      h('p', {}, '깜빡이가 놀이터를 열심히 만들고 있어요. 조금만 기다려 주세요!'),
      h('div', { class: 'actions' }, h('a', { class: 'btn btn-primary', href: '#/' }, '🗺️ 지도로 가기')),
    ),
  ))
}

function renderNotFound(container) {
  container.appendChild(h('section', { class: 'page' },
    h('div', { class: 'card soon-card empty-state' },
      h('div', { html: mascotSvg({ mood: 'oops', size: 120 }) }),
      h('h1', {}, '앗, 길을 잃었어요!'),
      h('p', {}, '그런 화면은 없어요. 지도로 돌아가서 다시 출발해요.'),
      h('div', { class: 'actions' }, h('a', { class: 'btn btn-primary', href: '#/' }, '🗺️ 지도로 돌아가기')),
    ),
  ))
}

/** 첫 방문이면 온보딩부터 (보호자 안내는 먼저 볼 수 있어요) */
function guard(name, fn) {
  return (route) => {
    navId += 1
    if (!store.hasProfile() && name !== 'parents') {
      return mount('onboarding', (c, e) => renderOnboarding(c, e, {
        onDone: () => {
          layout.toast({ emoji: '👋', title: `반가워요, ${store.profile.nickname}!`, text: '깜빡이와 같이 탐험을 시작해요.', tone: 'ok' })
          if (route.name === 'map') router.go('map')
          else router.go(route.name, ...route.params)
        },
      }), route)
    }
    return fn(route)
  }
}

const routes = {
  map: guard('map', (route) => mount('map', renderMap, route)),
  lesson: guard('lesson', (route) => mount('lesson', renderLesson, route)),
  review: guard('review', (route) => mount('review', renderReview, route)),
  badges: guard('badges', (route) => mount('badges', renderBadges, route)),
  parents: guard('parents', (route) => mount('parents', renderParents, route)),
  playground: guard('playground', async (route) => {
    const myNav = navId
    let render = renderComingSoon
    try {
      const mod = await import('./ui/playground.js')
      const fn = mod.renderPlayground ?? mod.default
      if (typeof fn === 'function') render = fn
    } catch {
      render = renderComingSoon
    }
    if (myNav !== navId) return null // 그 사이에 다른 화면으로 갔어요
    return mount('playground', render, route)
  }),
}

const router = createRouter(routes, {
  onNotFound: (route) => {
    navId += 1
    return mount('notfound', renderNotFound, route)
  },
})
env.router = router

router.start()
