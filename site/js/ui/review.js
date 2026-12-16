// 복습 (#/review): store.reviewQueue(3)의 퀴즈(지도의 "오늘의 복습 3장"과 같은 수)를 원래 퀴즈 렌더러로 다시 풀어요(답은 recordAnswer로 기록).
//   renderReview(container, env) → 정리 함수
import { h, clear } from '../core/dom.js'
import { href } from '../core/router.js'
import { findStepByKey } from '../content/index.js'
import { renderers } from './steps/index.js'
import { mascotSvg } from './mascot.js'
import { unitStyle } from './layout.js'
import { isTypingOrControl } from './lesson-player.js'

/** 한 번에 내는 복습 문제 수 (지도의 '오늘의 복습 N장' 카드와 같아요) */
export const REVIEW_COUNT = 3

function pips(box) {
  return h('span', { class: 'memory-pips', role: 'img', 'aria-label': `기억 상자 5칸 중 ${box}칸` },
    [1, 2, 3, 4, 5].map((n) => h('i', { class: n <= box ? 'on' : '' })))
}

export function renderReview(container, env) {
  const { store, sound, speech } = env
  const items = store.reviewQueue(REVIEW_COUNT).map(findStepByKey).filter((x) => x && x.step.type === 'quiz')
  const page = h('section', { class: 'page review-page', 'aria-labelledby': 'review-title' })
  page.appendChild(h('div', { class: 'page-head' },
    h('h1', { id: 'review-title' }, '🔁 오늘의 복습'),
    h('p', { class: 'lead' }, '예전에 푼 퀴즈를 다시 풀어요. 한 번에 맞히면 기억 상자가 한 칸 올라가요.'),
  ))
  container.appendChild(page)

  if (!items.length) {
    page.appendChild(h('div', { class: 'card empty-state' },
      h('div', { html: mascotSvg({ mood: 'sleep', size: 120 }) }),
      h('h2', {}, '복습할 문제가 아직 없어요'),
      h('p', {}, '레슨에서 퀴즈를 풀면 여기에 모여요. 헷갈렸던 문제가 먼저 나와요.'),
      h('div', { class: 'actions' }, h('a', { class: 'btn btn-primary', href: href('map') }, '🗺️ 지도로 가기')),
    ))
    return null
  }

  const nickname = store.profile.nickname || '탐험가'
  const username = store.profile.username || 'me'
  let index = 0
  let current = null
  let doneNow = false
  const results = []

  const dots = h('div', { class: 'review-dots', 'aria-hidden': 'true' }, items.map(() => h('i')))
  const counter = h('span', { class: 'pt-count' })
  const from = h('div', { class: 'review-from' })
  const stage = h('div', { class: 'review-stage' })
  const nextBtn = h('button', { class: 'btn btn-primary btn-big', type: 'button' })
  const actions = h('div', { class: 'review-actions' }, nextBtn)
  const body = h('div', {}, h('div', { class: 'review-bar' }, dots, counter), from, stage, actions)
  page.appendChild(body)

  function sync() {
    ;[...dots.children].forEach((d, i) => (d.className = i < index || (i === index && doneNow) ? 'is-done' : i === index ? 'is-now' : ''))
    counter.textContent = `${index + 1} / ${items.length}`
    nextBtn.disabled = !doneNow
    nextBtn.textContent = index === items.length - 1 ? '복습 끝내기 🏁' : '다음 문제 →'
  }

  function show() {
    current?.destroy?.()
    doneNow = false
    const item = items[index]
    const box = store.state.answers[item.key]?.box ?? 1
    clear(from)
    from.append(`📍 ${item.unit.emoji || ''} ‘${item.lesson.title}’에서 · 기억 상자 `, pips(box))
    clear(stage)
    stage.setAttribute('style', unitStyle(item.unit))
    const ctx = {
      unit: item.unit, lesson: item.lesson, index: item.index, total: item.lesson.steps.length,
      store, nickname, username, questionKey: item.key, alreadyDone: false, mode: 'review', sound, speech,
      complete: ({ firstTry } = {}) => {
        if (doneNow) return
        doneNow = true
        results.push(Boolean(firstTry))
        store.recordAnswer(item.key, true, Boolean(firstTry))
        sync()
      },
      say: () => {},
    }
    current = renderers.quiz(item.step, ctx)
    stage.appendChild(current.el)
    sync()
  }

  function finish() {
    current?.destroy?.()
    current = null
    const good = results.filter(Boolean).length
    clear(body)
    body.appendChild(h('div', { class: 'card empty-state' },
      h('div', { html: mascotSvg({ mood: 'cheer', size: 120 }) }),
      h('h2', {}, '복습 끝! 기억이 단단해졌어요'),
      h('p', {}, `${items.length}문제 중 ${good}문제를 한 번에 맞혔어요.${good < items.length ? ' 헷갈린 문제는 다음 복습에 또 나와요.' : ' 완벽해요!'}`),
      h('div', { class: 'actions' }, h('a', { class: 'btn btn-primary', href: href('map') }, '🗺️ 지도로')),
    ))
    sound?.play('complete')
  }

  nextBtn.addEventListener('click', () => {
    if (!doneNow) return
    sound?.play('click')
    if (index === items.length - 1) finish()
    else {
      index += 1
      show()
      window.scrollTo(0, 0)
    }
  })

  const onKey = (e) => {
    if (e.key !== 'Enter' || e.repeat || e.isComposing || e.keyCode === 229 || e.metaKey || e.ctrlKey || e.altKey) return
    if (!current || !doneNow || isTypingOrControl(document.activeElement)) return
    e.preventDefault()
    nextBtn.click()
  }
  document.addEventListener('keydown', onKey)

  show()
  return () => {
    current?.destroy?.()
    document.removeEventListener('keydown', onKey)
  }
}
