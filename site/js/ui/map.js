// 학습 홈. 다음 레슨을 바로 시작하거나, 유닛별로 레슨 목록을 펼쳐 본다.
import { h } from '../core/dom.js'
import { href } from '../core/router.js'
import { unitStats, withParent } from '../content/index.js'
import { josa, unitStyle } from './layout.js'
import { reviewItems } from './review.js'
import { dialogPanel } from './dialog.js'
import { icon } from './icons.js'
import { pixel } from './pixels.js'

// 안전 단원이나 '모두 열기'로 따로 시작한 레슨도 이어서 할 수 있다.
export function findNextLesson(store, units) {
  const last = store.state.lastLesson
  let first = null
  for (const [unitIndex, unit] of units.entries()) {
    for (const [lessonIndex, lesson] of unit.lessons.entries()) {
      if (store.isLessonDone(lesson.id) || !store.isUnlocked(units, unitIndex, lessonIndex)) continue
      const current = { unit, lesson, unitIndex, lessonIndex }
      if (last && (last === lesson.id || last === unit.lessons[lessonIndex - 1]?.id)) return current
      first ??= current
    }
  }
  return first
}

const twoDigits = (n) => String(n).padStart(2, '0')

function hero(next, store) {
  const { unit, lesson, lessonIndex } = next || {}
  const state = lesson && store.lessonState(lesson.id)
  const resume = state && (state.step > 0 || state.pos > 0)
  const target = next ? href('lesson', lesson.id) : href('badges')
  return h('section', { class: 'hero', 'aria-labelledby': 'map-title' },
    h('img', { class: 'hero-art', alt: '', src: 'assets/macbook.webp', fetchpriority: 'high', width: 2172, height: 724 }),
    h('div', { class: 'hero-copy' },
      h('div', { class: 'hero-tags' },
        h('span', { class: 'hero-kicker' }, pixel('flag', 20), next ? `유닛 ${twoDigits(unit.no)} · 레슨 ${twoDigits(lessonIndex + 1)}` : '모든 유닛 완료'),
        next && withParent(lesson) ? h('span', { class: 'hero-pair' }, icon('users', 17), '보호자와 함께') : null,
      ),
      h('h1', { id: 'map-title', class: lesson?.title.length > 13 && 'long' }, next ? lesson.title : '전 과정을 마쳤어요!'),
      h('p', { class: 'hero-summary' }, next ? lesson.summary : '어떤 기술을 익혔는지 모은 배지로 확인해 보세요.'),
      h('div', { class: 'hero-actions' },
        h('a', { class: 'btn btn-primary hero-start', href: target }, next ? resume ? '이어서 학습하기' : '학습 시작하기' : '내 배지 보기', icon('arrow', 20)),
        next ? h('span', { class: 'hero-time' }, icon('clock', 17), `약 ${lesson.minutes}분`) : null,
      ),
    ),
  )
}

function lessonRow(lesson, index, unitIndex, env) {
  const { units, store, sound } = env
  const { done, stars, step, pos } = store.lessonState(lesson.id)
  const open = store.isUnlocked(units, unitIndex, index)
  const resume = !done && (step > 0 || pos > 0)
  const details = [`레슨 ${index + 1} ${lesson.title}`, `${lesson.minutes}분`]
  if (withParent(lesson)) details.push('보호자와 함께')
  if (!open) details.push('잠겨 있어요')
  if (done) details.push(`끝냈어요, 별 ${stars}개`)
  if (resume) details.push('이어서 학습')
  const link = h(open ? 'a' : 'div', {
    class: ['lesson-link', done && 'is-done', !open && 'is-locked', open && !done && 'is-ready'],
    'aria-label': details.join(', '), href: open ? href('lesson', lesson.id) : null,
    onclick: open ? () => sound.play('click') : null,
  },
  h('span', { class: 'lesson-no' }, done ? icon('check', 17) : twoDigits(index + 1)),
  h('span', { class: 'lesson-info' },
    h('strong', {}, lesson.title),
    h('span', { class: 'lesson-meta' },
      `${lesson.minutes}분`,
      withParent(lesson) ? h('span', {}, icon('users', 15), '보호자와 함께') : null,
      resume ? h('span', { class: 'resume-label' }, `${(pos ?? 0) + 1}단계부터 계속`) : null,
      done ? h('span', { class: 'sl-stars', 'aria-hidden': 'true' },
        [0, 1, 2].map((i) => h('span', { class: i < stars ? 'on' : 'off' }, '★'))) : null,
    ),
  ),
  icon(open ? (done ? 'right' : 'play') : 'lock', 19))
  return h('li', {}, link)
}

function openUnit(page, unit, index, env) {
  const { units, store } = env
  const prev = units[index - 1]
  const { done, minutes, total } = unitStats(unit, store)
  const locked = !store.isUnlocked(units, index)
  const hasLocked = unit.lessons.some((l, i) => !store.isUnlocked(units, index, i))
  const heading = h('div', { class: 'unit-heading' }, pixel(unit.id, 68),
    h('div', {}, h('div', { class: 'unit-label' }, `UNIT ${twoDigits(unit.no)}`), h('h2', {}, unit.title),
      h('p', { class: 'soft small' }, `${done} / ${total} 레슨 완료 · 총 ${minutes}분`)),
  )
  const panel = dialogPanel('unit', heading,
    hasLocked ? h('p', { class: 'lock-note' }, icon('lock', 16),
      locked ? `유닛 ${prev.no} ‘${prev.title}’${josa(prev.title, '을/를')} 끝내면 열려요.` : '레슨을 하나씩 끝내면 다음 레슨이 열려요.') : null,
    h('ol', { class: 'lesson-list' }, unit.lessons.map((l, i) => lessonRow(l, i, index, env))),
  )
  panel.setAttribute('style', unitStyle(unit))
  panel.addEventListener('close', () => panel.remove(), { once: true })
  page.appendChild(panel)
  panel.showModal()
  const current = panel.querySelector('.is-ready')
  if (current) current.scrollIntoView({ block: 'nearest' })
}

function unitCard(unit, index, page, env, next) {
  const { store } = env
  const { total, done, minutes } = unitStats(unit, store)
  const current = unit === next?.unit
  const locked = !store.isUnlocked(env.units, index)
  const complete = done === total
  const label = [`유닛 ${unit.no} ${unit.title}`, `${total}개 중 ${done}개 완료`, `총 ${minutes}분`]
  if (locked) label.push('잠김')
  if (current) label.push('현재 유닛')
  label.push('레슨 목록 보기')
  return h('li', {}, h('button', {
    class: ['unit-card', current && 'is-current', complete && 'is-done'],
    type: 'button', 'aria-haspopup': 'dialog', 'aria-label': label.join(', '),
    style: unitStyle(unit), dataset: { unit: unit.id }, onclick: () => openUnit(page, unit, index, env),
  },
  h('span', { class: 'unit-copy' },
    h('span', { class: 'unit-label' }, `UNIT ${twoDigits(unit.no)}`),
    h('strong', { class: 'unit-title' }, unit.title),
    h('span', { class: 'unit-desc' }, unit.subtitle),
  ),
  pixel(unit.id, 86),
  h('span', { class: 'unit-meta' },
    h('span', {}, icon('book', 16), done ? `${done}/${total} 레슨` : `${total}개 레슨`),
    h('span', {}, icon('clock', 16), `${minutes}분`),
    h('span', { class: 'unit-status' }, complete ? '완료' : null,
      icon(locked ? 'lock' : complete ? 'check' : 'arrow', locked ? 18 : 20)),
  )))
}

export function renderMap(container, env) {
  const { store, units } = env
  const next = findNextLesson(store, units)
  const stats = units.map((u) => unitStats(u, store))
  const total = stats.reduce((n, u) => n + u.total, 0)
  const done = stats.reduce((n, u) => n + u.done, 0)
  const page = h('div', { class: 'page map-page' }, hero(next, store))
  const review = reviewItems(store)
  if (review.length) {
    page.appendChild(h('a', { class: 'review-card', href: href('review') },
      icon('review', 22), h('strong', {}, '오늘의 복습'),
      h('span', {}, `${review.length}문제`), icon('right', 18),
    ))
  }
  const courses = h('ol', { class: 'course-grid', 'aria-labelledby': 'course-title' },
    units.map((unit, i) => unitCard(unit, i, page, env, next)))
  const toggle = h('div', { class: 'view-toggle', role: 'group', 'aria-label': '코스 보기 방식' },
    ['카드 보기', '목록 보기'].map((label, i) => h('button', {
      type: 'button', 'aria-label': label, title: label,
      onclick: () => {
        store.setSetting('listView', i === 1)
        updateView()
      },
    }, icon(i ? 'list' : 'grid', 19))),
  )
  function updateView() {
    const list = Boolean(store.settings.listView)
    courses.classList.toggle('is-list', list)
    Array.from(toggle.children).forEach((b, i) => b.setAttribute('aria-pressed', String(list === (i === 1))))
  }
  updateView()
  const saveNote = h('span')
  function showStorage() {
    saveNote.textContent = store.canSave ? '학습 기록은 이 브라우저에 저장돼요.' : '진도가 저장되지 않아요. 창을 닫기 전에 진도 코드를 복사하세요.'
  }
  showStorage()
  page.append(
    h('div', { class: 'courses-head' },
      h('h2', { id: 'course-title' }, '학습 코스'),
      h('div', { class: 'course-progress' },
        h('span', {}, h('b', {}, done), ' / ', total, ' 레슨 완료'),
        h('progress', { max: total, value: done, 'aria-label': '전체 학습 진도' }),
      ),
      toggle,
    ),
    courses,
    h('footer', { class: 'map-foot' }, saveNote, h('a', { href: href('parents', 'progress') }, '진도 관리', icon('right', 15))),
  )
  container.appendChild(page)
  return store.on('storage', showStorage)
}
