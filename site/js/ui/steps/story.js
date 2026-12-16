// story — 설명 카드: 그림 + 제목 + 짧은 글 + 팁 + 깜빡이 말풍선 + 🔊 읽어 주기. 바로 '다음' 가능.
import { h, fillName } from '../../core/dom.js'
import { narrationFor } from '../../core/speech.js'
import { art } from '../../art/index.js'
import { icon } from '../icons.js'
import { figure } from '../figure.js'
import { say } from '../mascot.js'
import { pixelEditor } from './pixel-editor.js'

// 두 종류의 예문 열 개로 보는 빈도 기반 예측. 사용자의 글이나 외부 AI는 쓰지 않는다.
function weatherExperiment(ref) {
  const picture = h('div')
  const slider = h('input', { type: 'range', min: 0, max: 10, value: 7, 'aria-label': '맑은 날 기록 수' })
  const answer = h('b')
  const render = () => {
    const sunny = slider.valueAsNumber
    const counts = `맑은 날 ${sunny}개 · 흐린 날 ${10 - sunny}개`
    slider.setAttribute('aria-valuetext', counts)
    answer.textContent = counts
    picture.replaceChildren(figure(art(ref, { sunny }), 'story-art'))
  }
  slider.addEventListener('input', render)
  render()
  return h('div', { class: 'weather-lab' }, picture,
    h('label', {}, h('span', {}, '기록 수 바꿔 보기'), answer, slider))
}

export default function renderStoryStep(step, ctx) {
  const name = ctx.nickname
  const visual = step.experiment === 'weather' ? weatherExperiment(step.art)
    : step.experiment === 'pixels' ? pixelEditor(ctx.store)
      : figure(art(step.art), 'story-art')
  const speech = ctx.speech
  const canSpeak = Boolean(speech?.isSupported?.() && ctx.store?.settings?.speech !== false)

  let reading = false
  const readBtn = canSpeak
    ? h('button', { class: 'btn btn-sm read-btn', type: 'button', 'aria-pressed': 'false' }, icon('sound', 17), '읽어 주기')
    : null

  function stopReading() {
    reading = false
    if (readBtn) {
      readBtn.replaceChildren(icon('sound', 17), '읽어 주기')
      readBtn.setAttribute('aria-pressed', 'false')
    }
  }

  readBtn?.addEventListener('click', () => {
    if (reading) {
      speech.cancel()
      stopReading()
      return
    }
    const u = speech.speak(narrationFor(step), { lang: 'ko-KR', onend: stopReading, force: true })
    if (u) {
      reading = true
      readBtn.replaceChildren(icon('mute', 17), '그만 읽기')
      readBtn.setAttribute('aria-pressed', 'true')
    }
  })

  const text = h('div', { class: 'story-text' },
    step.title ? h('h2', { class: 'step-title', html: fillName(step.title, name) }) : null,
    step.body ? h('div', { class: 'prose story-body', html: fillName(step.body, name) }) : null,
    step.tip ? h('div', { class: 'tip' }, h('span', { class: 'tip-ico', 'aria-hidden': 'true' }, icon('light', 21)), h('div', { class: 'tip-text', html: fillName(step.tip, name) })) : null,
  )

  const sayEl = step.say ? say(null, fillName(step.say, name), step.mood || 'happy', { size: 39, live: false }) : null
  if (sayEl) sayEl.classList.add('story-say')

  const tools = h('div', { class: 'story-tools' },
    h('span', { class: 'story-label' }, icon(step.experiment ? 'grid' : 'book', 18), step.experiment ? '직접 실험하기' : '개념 익히기'), readBtn)

  const el = h('article', { class: ['step-story', 'card', visual ? 'has-art' : 'no-art'] },
    visual,
    h('div', { class: 'story-main' },
      tools, text, sayEl,
    ),
  )

  ctx.complete({})

  return {
    el,
    ownsSay: true,
    stageClass: visual ? 'is-story-art' : null,
    destroy() {
      if (reading) speech.cancel()
    },
  }
}
