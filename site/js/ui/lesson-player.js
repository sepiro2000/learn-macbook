// 레슨 플레이어 (#/lesson/<id>[/<stepNo>])
//   renderLesson(container, env, route) → 정리 함수
//   celebrate({ count })  색종이 (움직임 줄이기 설정이면 건너뜀)
//   xpForStep(step, outcome), starsFor(results)
// 스텝 렌더러 계약은 ./steps/index.js 주석을 보세요.

import { h, clear, fillName, flash, prefersReducedMotion } from '../core/dom.js'
import { href } from '../core/router.js'
import { XP } from '../core/store.js'
import { findLesson, nextLesson } from '../content/index.js'
import { awardSticker, surpriseStickerFor, stickerBadgeId } from '../content/stickers.js'
import { renderers } from './steps/index.js'
import { mascotSvg } from './mascot.js'
import { icon } from './icons.js'
import { pixel } from './pixels.js'
import { unitStyle, josa } from './layout.js'

const WIDE = new Set(['terminal', 'finder', 'code', 'keyboard', 'robot'])
const TASK_TYPES = new Set(['terminal', 'finder', 'keyboard', 'code', 'robot'])
const STAR_PATH = 'M32 4.5l8.3 17.4 19 2.4-13.9 13.2 3.5 18.9L32 47.2 15.1 56.4l3.5-18.9L4.7 24.3l19-2.4z'

/** 스텝 결과 → XP (SPEC §5 XP 규칙) */
export function xpForStep(step, outcome = {}) {
  if (step.type === 'story') return XP.story
  if (step.type === 'quiz') return outcome.firstTry ? XP.quizFirstTry : XP.quizRetry
  if (TASK_TYPES.has(step.type)) {
    const n = Number.isFinite(outcome.tasks) ? outcome.tasks : (step.tasks ?? []).length
    return XP.task * Math.max(0, n)
  }
  if (step.type === 'sort') return XP.sort
  if (step.type === 'real') return XP.real
  return 0
}

/** 퀴즈 첫 시도 결과 배열 → 별 (비율 ≥0.9 → 3, ≥0.6 → 2, 그 밖 1, 퀴즈 없으면 3) */
export function starsFor(results) {
  if (!results.length) return 3
  const ratio = results.filter(Boolean).length / results.length
  return ratio >= 0.9 ? 3 : ratio >= 0.6 ? 2 : 1
}

function reducedMotion() {
  return prefersReducedMotion() || document.documentElement.classList.contains('reduced-motion')
}

export function celebrate({ count = 90 } = {}) {
  if (reducedMotion()) return
  const colors = ['#5B5BF7', '#FF6FA8', '#FFB020', '#1FB57A', '#2D9CDB', '#3DD9B3', '#FFC531']
  const layer = h('div', { class: 'confetti', 'aria-hidden': 'true' })
  for (let i = 0; i < count; i++) {
    const w = 7 + Math.random() * 7
    layer.appendChild(h('i', {
      style: [
        `--x:${(Math.random() * 100).toFixed(2)}vw`,
        `--c:${colors[i % colors.length]}`,
        `--r:${Math.round(Math.random() * 360)}deg`,
        `--dx:${Math.round((Math.random() - 0.5) * 220)}px`,
        `--d:${(2.2 + Math.random() * 1.8).toFixed(2)}s`,
        `--delay:${(Math.random() * 0.5).toFixed(2)}s`,
        `--w:${w.toFixed(1)}px`,
        `--h:${(w * (1.2 + Math.random())).toFixed(1)}px`,
        i % 4 === 0 ? 'border-radius:50%' : '',
      ].join(';'),
    }))
  }
  document.body.appendChild(layer)
  setTimeout(() => layer.remove(), 4800)
}

function starSvg(on, i) {
  return h('span', {
    class: ['star-svg', on && 'is-on'],
    style: `--i:${i}`,
    html: `<svg viewBox="0 0 64 64" width="100%" height="100%" aria-hidden="true"><path class="s-fill" d="${STAR_PATH}" stroke="${on ? '#E8A400' : '#DDD2C0'}" stroke-width="3" stroke-linejoin="round"/><path class="s-shine" d="M22 24 l6 -11 l3 7 z" fill="none"/></svg>`,
  })
}

function simpleCard(container, { mood, title, text, actions }) {
  container.appendChild(h('section', { class: 'page lock-page' },
    h('div', { class: 'card soon-card empty-state' },
      h('div', { html: mascotSvg({ mood, size: 120 }) }),
      h('h1', {}, title),
      h('p', {}, text),
      h('div', { class: 'actions' }, actions),
    ),
  ))
  return null
}

/** Enter를 '다음'으로 쓰면 안 되는 곳 (글 쓰는 중, 또는 다른 버튼에 포커스) */
export function isTypingOrControl(el) {
  if (!el || el === document.body || el.id === 'app') return false
  if (el.closest?.('.term-input, [contenteditable]')) return true
  if (el.matches('input[type="checkbox"], input[type="radio"]')) return false
  if (el.matches('input, textarea, select')) return !(el.readOnly || el.disabled)
  if (el.matches('button, a[href], summary, [role="button"], [role="radio"], [role="checkbox"], [role="switch"], [role="tab"]')) {
    return !(el.disabled || el.getAttribute('aria-disabled') === 'true')
  }
  return false
}

export function renderLesson(container, env, route) {
  const { store, units, layout, sound, speech } = env
  const [lessonId, stepParam] = route?.params ?? []
  const found = findLesson(lessonId)
  if (!found) {
    return simpleCard(container, {
      mood: 'oops', title: '레슨을 찾을 수 없어요', text: '주소가 바뀌었거나 없어진 레슨이에요. 학습 홈에서 다시 골라 주세요.',
      actions: h('a', { class: 'btn btn-primary', href: href('map') }, '학습 홈으로'),
    })
  }
  const { unit, lesson, unitIndex, lessonIndex } = found
  if (!store.isUnlocked(units, unitIndex, lessonIndex)) {
    const prev = lessonIndex > 0 ? unit.lessons[lessonIndex - 1] : null
    const prevUnit = units[unitIndex - 1]
    const why = prev
      ? `먼저 ‘${prev.title}’ 레슨을 끝내면 열려요.`
      : prevUnit ? `먼저 유닛 ${prevUnit.no} ‘${prevUnit.title}’${josa(prevUnit.title, '을/를')} 끝내면 열려요.` : '앞 레슨을 먼저 끝내 주세요.'
    return simpleCard(container, {
      mood: 'sleep', title: '이 레슨은 아직 잠겨 있어요', text: why,
      actions: h('a', { class: 'btn btn-primary', href: href('map') }, '학습 홈으로'),
    })
  }
  if (!lesson.steps?.length) {
    return simpleCard(container, {
      mood: 'think', title: '아직 비어 있는 레슨이에요', text: '곧 채워질 거예요. 다른 레슨부터 해 볼까요?',
      actions: h('a', { class: 'btn btn-primary', href: href('map') }, '학습 홈으로'),
    })
  }

  const total = lesson.steps.length
  const saved = store.lessonState(lesson.id)
  const nickname = store.profile.nickname || '탐험가'
  // 레슨 속 연습 터미널·Finder는 설명과 힌트(/Users/me, 집 모양 me)와 똑같도록 언제나 me 를 써요.
  // 보호자 페이지의 '놀이터 터미널 이름'은 놀이터에서만 쓰여요.
  const username = 'me'
  const xpStart = store.state.xp
  const completed = new Set()
  for (let i = 0; i < Math.min(saved.step, total); i++) completed.add(i)
  const sessionDone = new Set()
  const quizFirst = new Map()

  let index = 0
  const fromParam = Number.parseInt(stepParam, 10)
  if (Number.isInteger(fromParam) && fromParam >= 1) index = Math.min(fromParam, total) - 1
  else if (Number.isInteger(saved.pos)) index = Math.max(0, Math.min(saved.pos, total - 1))
  // 처음 하는 레슨은 끝낸 스텝 바로 다음까지만 건너뛸 수 있어요.
  if (!saved.done && !store.settings.unlockAll) index = Math.min(index, Math.min(saved.step, total - 1))
  const resumed = index > 0 && !Number.isInteger(fromParam)

  let current = null
  let token = 0
  let ended = false

  // ---------- 틀 ----------
  const closeBtn = h('button', { class: 'btn btn-icon btn-ghost', type: 'button', 'aria-label': '레슨 닫고 학습 홈으로 가기', title: '학습 홈으로' }, icon('back', 23))
  closeBtn.addEventListener('click', () => env.go('map'))
  const count = h('span', { class: 'pt-count' })
  const segs = Array.from({ length: total }, () => h('span', { class: 'seg' }))
  const segBar = h('div', { class: 'segments', role: 'progressbar', 'aria-label': '레슨 진행', 'aria-valuemin': '1', 'aria-valuemax': String(total) }, segs)
  const soundBtn = h('button', {
    class: 'btn btn-icon btn-ghost', type: 'button', 'aria-label': '효과음',
    onclick: () => {
      store.setSetting('sound', !store.settings.sound)
      displaySound()
      sound?.play('click')
    },
  })
  function displaySound() {
    const on = store.settings.sound
    soundBtn.replaceChildren(icon(on ? 'sound' : 'mute', 21))
    soundBtn.setAttribute('aria-pressed', String(on))
    soundBtn.title = on ? '효과음 끄기' : '효과음 켜기'
  }
  displaySound()
  const points = h('span', {}, `${xpStart} XP`)
  const offXp = store.on('change', () => { points.textContent = `${store.level().xp} XP` })
  const top = h('header', { class: 'player-top' },
    h('div', { class: 'pt-inner' },
      closeBtn, pixel(unit.id, 45),
      h('div', { class: 'pt-title' },
        h('div', { class: 'pt-kicker' }, `유닛 ${unit.no} · ${unit.title}`),
        h('h1', {}, lesson.title),
      ),
      h('div', { class: 'pt-progress' }, segBar, count),
      h('div', { class: 'pt-status' }, pixel('bolt', 20), points),
      soundBtn,
    ),
  )

  const stageWrap = h('div', { class: 'stage-wrap' })
  const coachMascot = h('div', { class: 'coach-mascot', html: mascotSvg({ mood: 'happy', size: 37 }) })
  const coachBubble = h('div', { class: 'coach-bubble', role: 'status', 'aria-live': 'polite' })
  const prevBtn = h('button', { class: 'btn btn-prev', type: 'button', 'aria-label': '이전 단계' }, icon('back', 19), h('span', { class: 'btn-label', 'aria-hidden': 'true' }, '이전'))
  const nextBtn = h('button', { class: 'btn btn-primary btn-next', type: 'button' })
  const nextWrap = h('div', { class: 'next-wrap' }, nextBtn)
  const moveHint = h('span', { class: 'move-hint' })
  const bottom = h('footer', { class: 'player-bottom' },
    h('div', { class: 'pb-inner' },
      h('div', { class: 'coach' }, coachMascot, coachBubble, moveHint),
      h('div', { class: 'pb-actions' }, prevBtn, nextWrap),
    ),
  )
  const root = h('div', { class: 'player', style: unitStyle(unit) }, top, stageWrap, bottom)
  container.appendChild(root)

  let coachMood = 'happy'
  function coachSay(text, mood = 'happy') {
    if (mood !== coachMood) {
      coachMascot.innerHTML = mascotSvg({ mood, size: 37 })
      coachMood = mood
    }
    coachMascot.hidden = Boolean(!text)
    moveHint.hidden = Boolean(text)
    coachBubble.className = `coach-bubble tone-${mood}`
    coachBubble.innerHTML = text || ''
  }

  function updateNav(justCompleted = false) {
    const done = completed.has(index)
    prevBtn.disabled = index === 0
    nextBtn.disabled = !done
    clear(nextBtn)
    const last = index === total - 1
    nextBtn.append(last ? '레슨 끝내기' : '다음', icon(last ? 'check' : 'arrow', 19))
    nextBtn.title = done ? 'return 키를 눌러도 돼요' : '이 단계를 마치면 다음으로 갈 수 있어요'
    moveHint.replaceChildren()
    if (done && !WIDE.has(lesson.steps[index].type)) {
      moveHint.append(h('kbd', {}, 'return'), last ? '키로 레슨 끝내기' : '키로 다음 단계로 이동')
    }
    count.textContent = `${index + 1} / ${total}`
    segBar.setAttribute('aria-valuenow', String(index + 1))
    segBar.setAttribute('aria-valuetext', `${total}개 중 ${index + 1}번째`)
    segs.forEach((s, i) => {
      s.className = ['seg', completed.has(i) && 'is-done', i === index && 'is-current'].filter(Boolean).join(' ')
    })
    if (justCompleted && lesson.steps[index].type !== 'story') flash(nextBtn, 'is-ready', 500)
  }

  function floatXp(n) {
    const f = h('span', { class: 'xp-float', 'aria-hidden': 'true' }, `+${n} XP`)
    nextWrap.appendChild(f)
    setTimeout(() => f.remove(), 1600)
  }

  function renderStep(dir = 1) {
    current?.destroy?.()
    current = null
    speech?.cancel()
    const myToken = ++token
    const stepIndex = index
    const step = lesson.steps[stepIndex]
    const questionKey = `${lesson.id}#${stepIndex}`
    const stage = h('div', { class: ['stage', WIDE.has(step.type) && 'is-wide', dir < 0 && 'from-left'] })
    clear(stageWrap)
    stageWrap.classList.toggle('is-wide', WIDE.has(step.type))
    stageWrap.appendChild(stage)
    coachSay('', 'happy')

    const ctx = {
      unit, lesson, index: stepIndex, total, store, nickname, username,
      questionKey,
      alreadyDone: completed.has(stepIndex),
      // 답을 틀린 채 자리를 떠나도 복습에 남기고, 돌아왔을 때 재시도로 계산한다.
      retrying: step.type === 'quiz' && !completed.has(stepIndex) && store.state.answers[questionKey]?.firstTry === false,
      missed: () => {
        if (myToken === token && !ended && !completed.has(stepIndex)) store.recordAnswer(questionKey, false, false)
      },
      mode: 'lesson',
      sound, speech,
      complete: (outcome = {}) => {
        if (myToken !== token || ended || sessionDone.has(stepIndex)) return
        sessionDone.add(stepIndex)
        const wasDone = completed.has(stepIndex)
        if (step.type === 'quiz') {
          const first = Boolean(outcome?.firstTry)
          quizFirst.set(stepIndex, first)
          store.recordAnswer(ctx.questionKey, true, first)
        }
        const gained = store.stepDone(lesson.id, stepIndex, { xp: xpForStep(step, outcome ?? {}) })
        completed.add(stepIndex)
        if (gained > 0) floatXp(gained)
        updateNav(!wasDone)
      },
      say: (text, mood = 'happy') => {
        if (myToken === token && !ended) coachSay(text, mood)
      },
    }

    try {
      const renderer = renderers[step.type]
      if (typeof renderer !== 'function') throw new Error(`알 수 없는 스텝 종류: ${step.type}`)
      current = renderer(step, ctx) ?? null
      if (!current?.el) throw new Error('렌더러가 el을 돌려주지 않았어요')
      // 렌더러가 무대 폭을 고를 수 있어요(그림이 있는 story·real·quiz 는 넓은 화면에서 무대를 넓혀 그림을 크게 보여요)
      if (current.stageClass) stage.classList.add(...String(current.stageClass).split(/\s+/).filter(Boolean))
      stage.appendChild(current.el)
      if (!current.ownsSay && step.say) coachSay(fillName(step.say, nickname), step.mood || 'happy')
      else if (resumed && dir === 0 && !step.say) coachSay('지난번에 멈춘 곳부터 이어서 해요!', 'wow')
    } catch (err) {
      console.error('[lesson] 스텝을 그리지 못했어요', step?.type, err)
      clear(stage)
      stage.appendChild(h('div', { class: 'card soon-card empty-state' },
        h('div', { html: mascotSvg({ mood: 'oops', size: 96 }) }),
        h('h2', {}, '이 스텝을 보여 주지 못했어요'),
        h('p', {}, '페이지를 새로 고치거나 다음 단계로 넘어가세요.'),
      ))
      completed.add(stepIndex)
    }
    updateNav()
  }

  function goTo(i, dir) {
    if (i < 0 || i >= total) return
    index = i
    store.setPosition(lesson.id, index)
    history.replaceState(null, '', href('lesson', lesson.id, index + 1))
    renderStep(dir)
    window.scrollTo(0, 0)
  }

  prevBtn.addEventListener('click', () => goTo(index - 1, -1))
  nextBtn.addEventListener('click', () => {
    if (!completed.has(index)) return
    sound?.play('click')
    if (index === total - 1) finish()
    else goTo(index + 1, 1)
  })

  function onKey(e) {
    if (e.key !== 'Enter' || e.repeat || e.isComposing || e.keyCode === 229) return
    if (e.altKey || e.metaKey || e.ctrlKey || e.shiftKey || ended || e.defaultPrevented) return
    if (isTypingOrControl(document.activeElement) || document.querySelector('dialog[open]')) return
    if (nextBtn.disabled) return
    e.preventDefault()
    nextBtn.click()
  }
  document.addEventListener('keydown', onKey)

  // ---------- 끝 화면 ----------
  function finish() {
    current?.destroy?.()
    current = null
    ended = true
    token += 1
    speech?.cancel()

    const quizIdx = lesson.steps.map((s, i) => (s.type === 'quiz' ? i : -1)).filter((i) => i >= 0)
    const answers = store.state.answers
    const results = quizIdx.map((i) => (quizFirst.has(i) ? quizFirst.get(i) : answers[`${lesson.id}#${i}`]?.firstTry ?? false))
    const stars = starsFor(results)
    const firstTime = store.completeLesson(lesson.id, { stars })
    store.setPosition(lesson.id, 0)
    history.replaceState(null, '', href('lesson', lesson.id))

    // 유닛 배지
    let badge = null
    if (unit.badge?.id && store.isUnitDone(unit) && !store.hasBadge(unit.badge.id)) {
      if (store.awardBadge(unit.badge.id)) badge = unit.badge
    }

    // 깜짝 스티커 (처음 끝냈을 때만, 한 번에 하나, 미리 알려 주지 않아요)
    let sticker = null
    if (firstTime) {
      const owned = (sid) => store.hasBadge(stickerBadgeId(sid))
      const doneCount = units.reduce((n, u) => n + u.lessons.filter((l) => store.isLessonDone(l.id)).length, 0)
      const candidates = []
      if (doneCount === 1) candidates.push('first-step')
      if (results.length >= 2 && results.every(Boolean)) candidates.push('sharp-shooter')
      if (lesson.steps.some((s, i) => s.type === 'real' && completed.has(i))) candidates.push('take-action')
      const surprise = surpriseStickerFor(lesson.id, owned)
      if (surprise) candidates.push(surprise.id)
      for (const sid of candidates) {
        if (owned(sid)) continue
        layout?.quiet(stickerBadgeId(sid))
        sticker = awardSticker(store, sid)
        if (sticker) break
      }
    }

    const gained = Math.max(0, store.level().xp - xpStart)
    for (let i = 0; i < total; i++) completed.add(i)
    segs.forEach((s) => (s.className = 'seg is-done'))
    count.textContent = `${total} / ${total}`
    bottom.hidden = true

    let nxt = nextLesson(lesson.id)
    while (nxt && store.isLessonDone(nxt.lesson.id)) nxt = nextLesson(nxt.lesson.id)
    const canNext = nxt && store.isUnlocked(units, nxt.unitIndex, nxt.lessonIndex)
    const firstTries = results.filter(Boolean).length

    const actions = h('div', { class: 'end-actions' },
      h('a', { class: ['btn', 'btn-big', !canNext && 'btn-primary'], href: href('map') }, '학습 홈으로'),
      canNext ? h('a', { class: 'btn btn-primary btn-big', href: href('lesson', nxt.lesson.id) }, '다음 레슨', h('span', { class: 'arrow arrow-r', 'aria-hidden': 'true' }, '→')) : null,
    )

    const card = h('section', { class: 'end', 'aria-labelledby': 'end-title' },
      h('div', { class: 'card end-card' },
        pixel(unit.id, 74),
        h('h2', { id: 'end-title' }, '레슨 완료!'),
        h('p', { class: 'lead' }, `‘${lesson.title}’ 레슨을 마쳤어요.`),
        h('div', { class: 'stars', role: 'img', 'aria-label': `별 3개 중 ${stars}개` }, [0, 1, 2].map((i) => starSvg(i < stars, i))),
        h('div', { class: 'end-stats' },
          h('div', { class: 'stat is-xp' }, h('b', {}, `+${gained}`), h('span', {}, '획득 XP')),
          h('div', { class: 'stat' }, h('b', {}, quizIdx.length ? `${firstTries}/${quizIdx.length}` : '—'), h('span', {}, '첫 시도 정답')),
          h('div', { class: 'stat' }, h('b', {}, `${total}`), h('span', {}, '완료한 단계')),
        ),
        badge ? h('div', { class: 'reward reward--badge' },
          pixel(unit.id, 48),
          h('div', {},
            h('div', { class: 'reward-kicker' }, `유닛 ${unit.no ?? unitIndex + 1} 완주! 새 배지`),
            h('h2', {}, badge.name),
            h('p', {}, badge.can ? `이제 ${badge.can} 할 수 있어요.` : badge.desc || `이제 ‘${unit.title}’${josa(unit.title, '을/를')} 해낼 수 있어요.`),
          ),
        ) : null,
        sticker ? h('div', { class: 'reward reward--sticker' },
          h('div', { class: 'reward-medal', 'aria-hidden': 'true' }, sticker.emoji),
          h('div', {},
            h('div', { class: 'reward-kicker' }, '새 스티커'),
            h('h2', {}, sticker.name),
            h('p', {}, `${sticker.how}. 배지 화면에서 모아 볼 수 있어요.`),
          ),
        ) : null,
        unit.challenge && (badge || (store.isUnitDone(unit) && lessonIndex === unit.lessons.length - 1))
          ? h('div', { class: 'challenge' }, h('strong', {}, icon('light', 18), '내 말로 설명해 보기'), h('p', {}, unit.challenge)) : null,
        actions,
      ),
    )
    clear(stageWrap)
    stageWrap.classList.remove('is-wide')
    stageWrap.appendChild(card)
    window.scrollTo(0, 0)
    sound?.play('complete')
    celebrate({ count: badge ? 80 : 36 })
    requestAnimationFrame(() => actions.querySelector('.btn-primary')?.focus({ preventScroll: true }))
  }

  renderStep(0)
  store.setPosition(lesson.id, index)

  return () => {
    current?.destroy?.()
    current = null
    token += 1
    speech?.cancel()
    offXp()
    document.removeEventListener('keydown', onKey)
    document.querySelectorAll('.confetti').forEach((c) => c.remove())
  }
}
