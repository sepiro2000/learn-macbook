// story — 설명 카드: 그림 + 제목 + 짧은 글 + 팁 + 깜빡이 말풍선 + 🔊 읽어 주기. 바로 '다음' 가능.
import { h, fillName } from '../../core/dom.js'
import { art } from '../../art/index.js'
import { say } from '../mascot.js'

export default function renderStoryStep(step, ctx) {
  const name = ctx.nickname
  const svg = step.art ? art(step.art) : ''
  const speech = ctx.speech
  const canSpeak = Boolean(speech?.isSupported?.() && ctx.store?.settings?.speech !== false)

  let reading = false
  const readBtn = canSpeak
    ? h('button', { class: 'btn btn-sm read-btn', type: 'button', 'aria-pressed': 'false' }, '🔊 읽어 주기')
    : null

  function stopReading() {
    reading = false
    if (readBtn) {
      readBtn.textContent = '🔊 읽어 주기'
      readBtn.setAttribute('aria-pressed', 'false')
    }
  }

  readBtn?.addEventListener('click', () => {
    if (reading) {
      speech.cancel()
      stopReading()
      return
    }
    const text = [step.title, fillName(step.body, name), step.tip ? `팁. ${fillName(step.tip, name)}` : '', step.say ? fillName(step.say, name) : '']
      .filter(Boolean)
      .join('. ')
    const u = speech.speak(text, { lang: 'ko-KR', onend: stopReading, force: true })
    if (u) {
      reading = true
      readBtn.textContent = '⏹ 그만 읽기'
      readBtn.setAttribute('aria-pressed', 'true')
    }
  })

  const text = h('div', { class: 'story-text' },
    step.title ? h('h2', { class: 'step-title', html: fillName(step.title, name) }) : null,
    step.body ? h('div', { class: 'prose story-body', html: fillName(step.body, name) }) : null,
    step.tip ? h('div', { class: 'tip' }, h('span', { class: 'tip-ico', 'aria-hidden': 'true' }, '💡'), h('div', { class: 'tip-text', html: fillName(step.tip, name) })) : null,
  )

  const sayEl = step.say ? say(null, fillName(step.say, name), step.mood || 'happy', { size: svg ? 64 : 88, live: false }) : null
  if (sayEl) sayEl.classList.add('story-say')

  const tools = readBtn ? h('div', { class: 'story-tools' }, readBtn) : null

  const el = h('article', { class: ['step-story', 'card', svg ? 'has-art' : 'no-art'] },
    svg ? h('div', { class: 'story-art', html: svg }) : null,
    h('div', { class: 'story-main' },
      !svg && sayEl ? sayEl : null,
      text,
      svg && sayEl ? sayEl : null,
      tools,
    ),
  )

  ctx.complete({})

  return {
    el,
    ownsSay: true,
    stageClass: svg ? 'is-story-art' : null,
    destroy() {
      if (reading) speech.cancel()
    },
  }
}
