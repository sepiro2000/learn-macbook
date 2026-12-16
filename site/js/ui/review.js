// 오늘의 복습 (#/review). 학습 홈과 같은 우선순위로 퀴즈를 고른다.
import { h, clear } from '../core/dom.js'
import { href } from '../core/router.js'
import { findStepByKey } from '../content/index.js'
import { renderers } from './steps/index.js'
import { awardSticker, hashString } from '../content/stickers.js'
import { pixel } from './pixels.js'
import { icon } from './icons.js'
import { mascotSvg } from './mascot.js'
import { unitStyle } from './layout.js'
import { isTypingOrControl } from './lesson-player.js'

export const REVIEW_COUNT = 3

export function reviewItems(store) {
  // 예전 진도에 남아 있는, 현재는 없는 문제가 자리를 차지하지 않도록 먼저 걸러 낸다.
  return store.reviewQueue(Infinity).map(findStepByKey).filter((x) => x?.step.type === 'quiz').slice(0, REVIEW_COUNT)
}

// 정답의 자리만 외우지 않도록 복습할 때마다 보기를 돌린다. 도표의 A~D나 오름차순 숫자는 원래 순서를 지킨다.
export function reviewChoices(step, round) {
  if (step.kind !== 'choice' || step.fixedOrder) return step
  const n = step.choices.length
  const offset = 1 + (hashString(step.question) + round) % (n - 1)
  const rotate = (values) => values.slice(offset).concat(values.slice(0, offset))
  const version = { ...step, choices: rotate(step.choices), answer: (step.answer + n - offset) % n }
  if (Array.isArray(step.code)) version.code = rotate(step.choices.map((_, i) => step.code[i]))
  return version
}

function pips(box) {
  return h('span', { class: 'memory-pips', role: 'img', 'aria-label': `기억 단계 5칸 중 ${box}칸` },
    [1, 2, 3, 4, 5].map((n) => h('i', { class: n <= box ? 'on' : '' })))
}

export function renderReview(container, env) {
  const { store, sound, speech } = env
  const items = reviewItems(store)
  const page = h('section', { class: 'page review-page', 'aria-labelledby': 'review-title' })
  page.appendChild(h('div', { class: 'page-head' },
    h('h1', { id: 'review-title' }, '오늘의 복습'),
    items.length ? h('p', { class: 'lead' }, '헷갈렸던 문제부터 다시 풀어요. 한 번에 맞히면 기억 단계가 한 칸 올라가요.') : null,
  ))
  container.appendChild(page)

  if (!items.length) {
    page.appendChild(h('div', { class: 'card empty-state' },
      h('div', { html: mascotSvg({ mood: 'sleep', size: 84 }) }),
      h('h2', {}, '퀴즈를 풀면 여기에 모여요'),
      h('p', {}, '레슨을 진행하면 이미 풀어 본 문제 중에서 최대 3개를 골라 드려요.'),
      h('div', { class: 'actions' }, h('a', { class: 'btn btn-primary', href: href('map') }, '학습 홈으로', icon('arrow', 19))),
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
    nextBtn.replaceChildren(index === items.length - 1 ? '복습 끝내기' : '다음 문제', icon(index === items.length - 1 ? 'check' : 'arrow', 19))
  }

  function show() {
    current?.destroy?.()
    doneNow = false
    const item = items[index]
    const { box = 1, correct = 0 } = store.state.answers[item.key] ?? {}
    clear(from)
    const meter = h('span', { class: 'review-memory' }, '기억 단계', pips(box))
    from.append(pixel(item.unit.id, 30), `유닛 ${item.unit.no} · ${item.lesson.title}`, meter)
    clear(stage)
    stage.setAttribute('style', unitStyle(item.unit))
    const ctx = {
      unit: item.unit, lesson: item.lesson, index: item.index, total: item.lesson.steps.length,
      store, nickname, username, questionKey: item.key, alreadyDone: false, mode: 'review', reviewRound: correct, sound, speech,
      missed: () => {
        store.recordAnswer(item.key, false, false)
        meter.replaceChildren('기억 단계', pips(1))
      },
      complete: ({ firstTry } = {}) => {
        if (doneNow) return
        doneNow = true
        results.push(Boolean(firstTry))
        store.recordAnswer(item.key, true, Boolean(firstTry))
        meter.replaceChildren('기억 단계', pips(store.state.answers[item.key].box))
        sync()
      },
      say: () => {},
    }
    current = renderers.quiz(reviewChoices(item.step, correct), ctx)
    stage.appendChild(current.el)
    sync()
  }

  function finish() {
    current?.destroy?.()
    current = null
    const good = results.filter(Boolean).length
    clear(body)
    page.querySelector('.lead')?.remove()
    awardSticker(store, 'review')
    body.appendChild(h('div', { class: 'card empty-state' },
      h('div', { html: mascotSvg({ mood: 'cheer', size: 84 }) }),
      h('h2', {}, '오늘의 복습을 마쳤어요'),
      h('p', {}, `${items.length}문제 중 ${good}문제를 한 번에 맞혔어요.${good < items.length ? ' 다시 푼 문제는 다음 복습에서 한 번 더 확인해요.' : ''}`),
      h('div', { class: 'actions' }, h('a', { class: 'btn btn-primary', href: href('map') }, '학습 홈으로', icon('arrow', 19))),
    ))
    window.scrollTo(0, 0)
    body.querySelector('.btn')?.focus({ preventScroll: true })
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
    if (e.key !== 'Enter' || e.defaultPrevented || e.repeat || e.isComposing || e.keyCode === 229 || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return
    if (!current || !doneNow || isTypingOrControl(document.activeElement) || document.querySelector('dialog[open]')) return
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
