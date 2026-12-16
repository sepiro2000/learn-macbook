// 부팅: store 로드 → 설정 적용 → 상단 바 → 라우터 시작
import { createStore, STORAGE_KEY } from './core/store.js'
import { createRouter } from './core/router.js'
import { clear, h } from './core/dom.js'
import { sound } from './core/sound.js'
import { speech } from './core/speech.js'
import { UNITS } from './content/index.js'
import { findSticker } from './content/stickers.js'
import { createLayout, josa, SITE_NAME } from './ui/layout.js'
import { renderMap } from './ui/map.js'
import { renderLesson } from './ui/lesson-player.js'
import { renderReview } from './ui/review.js'
import { renderBadges } from './ui/badges.js'
import { renderParents } from './ui/parents.js'
import { mascotSvg } from './ui/mascot.js'
import { closeAllWindows } from './widgets/popup-window.js'

function pickStorage() {
  try {
    // 용량이 가득 차 쓰지 못하더라도 기존 진도는 읽을 수 있다.
    const s = window.localStorage
    s.getItem(STORAGE_KEY)
    return s
  } catch {
    return null
  }
}

const store = createStore({ storage: pickStorage() })
const app = document.getElementById('app')
const layout = createLayout({
  store,
  header: document.getElementById('site-header'),
  toastHost: document.getElementById('toasts'),
})

function storageStatus(available) {
  if (!available) layout.toast({
    emoji: '!', title: '이 브라우저에 진도를 저장할 수 없어요',
    text: '창을 닫기 전에 보호자 메뉴에서 진도 코드를 복사해 두세요.', tone: 'warn', timeout: 9500,
  })
}
storageStatus(store.canSave)
store.on('storage', storageStatus)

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
  layout.toast({ emoji: s.emoji, title: '새 스티커', text: `‘${s.name}’ 스티커를 받았어요`, tone: 'ok' })
  sound.play('pop')
})

const TITLES = { map: '학습 홈', lesson: '레슨', playground: '터미널 연습실', review: '복습', badges: '내 배지', parents: '보호자 안내' }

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
  layout.setActive(name === 'lesson' ? null : name)
  layout.setMode(name === 'lesson' ? 'focus' : 'default')
  speech.cancel()
  closeAllWindows() // 브라우저 뒤로 가기 등으로 화면이 바뀌면 떠 있던 가짜 창도 닫아요
  clear(app)
  app.className = `view view-${name}`
  document.title = `${TITLES[name] ?? '길을 잃었어요'} · ${SITE_NAME}`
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
      h('h1', {}, '화면을 불러오지 못했어요'),
      h('p', {}, '새로 고침을 하거나 학습 홈으로 돌아가 볼까요?'),
      h('div', { class: 'actions' }, h('a', { class: 'btn btn-primary', href: '#/' }, '학습 홈으로')),
    ),
  ))
}

function renderNotFound(container) {
  container.appendChild(h('section', { class: 'page' },
    h('div', { class: 'card soon-card empty-state' },
      h('div', { html: mascotSvg({ mood: 'oops', size: 120 }) }),
      h('h1', {}, '페이지를 찾을 수 없어요'),
      h('p', {}, '주소를 확인하거나 학습 홈에서 레슨을 다시 선택해 주세요.'),
      h('div', { class: 'actions' }, h('a', { class: 'btn btn-primary', href: '#/' }, '학습 홈으로')),
    ),
  ))
}

// 별명 등록 없이도 시작할 수 있게 한다. 늦게 불러온 연습실은 다른 화면을 덮지 않는다.
const show = (name, render) => (route) => {
  navId += 1
  return mount(name, render, route)
}

const routes = {
  map: show('map', renderMap),
  lesson: show('lesson', renderLesson),
  review: show('review', renderReview),
  badges: show('badges', renderBadges),
  parents: show('parents', renderParents),
  async playground(route) {
    const myNav = ++navId
    let render
    try {
      render = (await import('./ui/playground.js')).renderPlayground
    } catch {
      render = renderBroken
    }
    if (myNav !== navId) return null
    return mount('playground', render, route)
  },
}

const router = createRouter(routes, {
  onNotFound: (route) => {
    navId += 1
    return mount('notfound', renderNotFound, route)
  },
})
env.router = router

router.start()
