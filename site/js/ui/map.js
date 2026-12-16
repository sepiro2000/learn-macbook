// 탐험 지도 (#/): 인사 + 레벨 카드 + 오늘의 복습 + 구불구불한 길 위의 유닛/레슨 징검다리
//   renderMap(container, env) → 정리 함수

import { h } from '../core/dom.js'
import { href } from '../core/router.js'
import { findStepByKey } from '../content/index.js'
import { mascotSvg } from './mascot.js'
import { josa, unitStyle, unitColor, mixColor } from './layout.js'
import { REVIEW_COUNT } from './review.js'

const SVGNS = 'http://www.w3.org/2000/svg'
const CHECK_SVG = '<svg viewBox="0 0 24 24" width="40" height="40" aria-hidden="true"><path d="M5 12.5l4.6 4.6L19.2 7.4" fill="none" stroke="#fff" stroke-width="3.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'
const LOCK_SVG = '<svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="3" fill="currentColor"/><path d="M8.2 10.5V8a3.8 3.8 0 0 1 7.6 0v2.5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg>'
const DECOS = ['🌳', '⛰️', '🌼', '☁️', '🌲', '🍄', '⭐', '🌵', '🪨', '🌷']

/** 다음에 할 레슨: 열려 있고 아직 안 끝낸 첫 레슨 */
export function findNextLesson(store, units) {
  for (let ui = 0; ui < units.length; ui++) {
    const unit = units[ui]
    for (let li = 0; li < unit.lessons.length; li++) {
      const lesson = unit.lessons[li]
      if (!store.isLessonDone(lesson.id) && store.isUnlocked(units, ui, li)) return { unit, lesson, unitIndex: ui, lessonIndex: li }
    }
  }
  return null
}

function lockReason(units, ui, li) {
  if (li > 0) {
    const prev = units[ui].lessons[li - 1]
    return `‘${prev.title}’ 레슨을 끝내면 열려요.`
  }
  const prevUnit = units[ui - 1]
  return prevUnit ? `유닛 ${prevUnit.no} ‘${prevUnit.title}’${josa(prevUnit.title, '을/를')} 모두 끝내면 열려요.` : '앞 레슨을 끝내면 열려요.'
}

function starsText(n) {
  return h('span', { class: 'sl-stars', 'aria-hidden': 'true' },
    [0, 1, 2].map((i) => h('span', { class: i < n ? 'on' : 'off' }, '★')),
  )
}

function wave(i) {
  return Math.sin(i * 0.95 + 0.3)
}

export function renderMap(container, env) {
  const { store, units, layout, sound } = env
  const nick = store.profile.nickname || '탐험가'
  const totalLessons = units.reduce((n, u) => n + u.lessons.length, 0)
  const doneLessons = units.reduce((n, u) => n + u.lessons.filter((l) => store.isLessonDone(l.id)).length, 0)
  const next = findNextLesson(store, units)

  const page = h('section', { class: 'map-page', 'aria-labelledby': 'map-title' })

  // ---------- 인사 + 레벨 ----------
  let line = '첫 번째 모험을 시작해 볼까요?'
  if (doneLessons > 0 && next) line = '오늘도 한 걸음 더 가 볼까요?'
  if (totalLessons > 0 && doneLessons === totalLessons) line = '모든 레슨을 끝냈어요! 정말 멋져요.'

  let cta
  if (next) {
    const st = store.lessonState(next.lesson.id)
    const verb = st.step > 0 ? '이어서' : doneLessons === 0 ? '시작' : '다음'
    cta = h('a', { class: 'btn btn-white btn-big', href: href('lesson', next.lesson.id) },
      h('span', { 'aria-hidden': 'true' }, '▶'),
      h('span', { class: 'btn-text' }, `${verb}: ${next.lesson.title}`),
    )
  } else {
    cta = h('a', { class: 'btn btn-white btn-big', href: href('badges') }, '🏅 내 배지 보러 가기')
  }

  const greet = h('div', { class: 'hero-greet' },
    h('div', { html: mascotSvg({ mood: doneLessons ? 'cheer' : 'happy', size: 96 }) }),
    h('div', { class: 'hero-text' },
      h('h1', { id: 'map-title' }, `반가워요, ${nick}!`),
      h('p', {}, line),
      cta,
    ),
  )

  const lv = store.level()
  const pct = Math.round(Math.min(1, lv.progress) * 100)
  const days = store.streak()
  const levelCard = h('div', { class: 'card level-card' },
    h('div', { class: 'level-top' },
      h('div', { class: 'level-emoji', 'aria-hidden': 'true' }, lv.emoji),
      h('div', {},
        h('div', { class: 'level-kicker' }, `Lv.${lv.level} · 지금 내 레벨`),
        h('div', { class: 'level-name' }, lv.title),
      ),
    ),
    h('div', { class: 'level-bar', role: 'progressbar', 'aria-label': '다음 레벨까지', 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(pct) },
      h('span', { style: `width:${pct}%` })),
    h('div', { class: 'level-meta' },
      h('span', {}, `${lv.xp} XP`),
      h('span', {}, lv.next != null ? `‘${lv.nextTitle}’까지 ${lv.next - lv.xp} XP` : '최고 레벨이에요! 🎉'),
    ),
    h('div', { class: 'level-streak' }, days >= 1 ? `🔥 ${days}일째 배우고 있어요!` : '🌱 오늘 레슨 하나면 1일째 시작!'),
  )

  page.appendChild(h('div', { class: 'hero' }, greet, levelCard))

  // ---------- 오늘의 복습 ----------
  const reviewKeys = store.reviewQueue(REVIEW_COUNT).filter((k) => findStepByKey(k)?.step.type === 'quiz')
  if (reviewKeys.length) {
    page.appendChild(h('div', { class: 'review-card' },
      h('div', { class: 'review-stack', 'aria-hidden': 'true' }, h('i'), h('i'), h('i', {}, String(reviewKeys.length))),
      h('div', { class: 'review-text' },
        h('h2', {}, `오늘의 복습 ${reviewKeys.length}장`),
        h('p', {}, '예전에 푼 퀴즈를 다시 풀면 기억이 단단해져요.'),
      ),
      h('a', { class: 'btn btn-primary', href: href('review') }, '복습하기', h('span', { class: 'arrow arrow-r', 'aria-hidden': 'true' }, '→')),
    ))
  }

  // ---------- 지도판 ----------
  page.appendChild(h('h2', { class: 'section-title' }, '🗺️ 탐험 지도', h('span', { class: 'count' }, `${doneLessons} / ${totalLessons} 레슨`)))

  const board = h('div', { class: 'map-board' })
  const svg = document.createElementNS(SVGNS, 'svg')
  svg.setAttribute('class', 'map-svg')
  svg.setAttribute('aria-hidden', 'true')
  board.appendChild(svg)

  const points = [] // { el, state:'done'|'open'|'locked', color }
  let g = 0

  units.forEach((unit, ui) => {
    const color = unitColor(unit)
    const unitOpen = store.isUnlocked(units, ui, 0)
    const unitDone = store.isUnitDone(unit)
    const count = unit.lessons.filter((l) => store.isLessonDone(l.id)).length
    const headX = (wave(g++) * 0.45).toFixed(3)

    const node = h('div', { class: 'unit-node', 'aria-hidden': 'true' },
      h('span', { class: 'unit-emoji' }, unit.emoji || '📦'),
      h('span', { class: 'unit-no' }, String(unit.no ?? ui + 1)),
      unitDone ? h('span', { class: 'unit-flag', title: '배지를 받았어요' }, unit.badge?.emoji || '🏅') : null,
      !unitOpen ? h('span', { class: 'unit-flag', style: 'background:#fff;color:#9C927F', html: LOCK_SVG }) : null,
    )
    const banner = h('div', { class: 'unit-banner' },
      h('div', { class: 'unit-kicker' }, `유닛 ${unit.no ?? ui + 1} · ${count}/${unit.lessons.length}${unitDone ? ' 완주!' : ''}`),
      h('h2', { id: `unit-${unit.id}` }, unit.title),
      unit.subtitle ? h('p', { class: 'unit-sub' }, unit.subtitle) : null,
      h('div', { class: 'unit-progress', 'aria-hidden': 'true' }, h('span', { style: `width:${unit.lessons.length ? (count / unit.lessons.length) * 100 : 0}%` })),
      !unitOpen ? h('p', { class: 'unit-lock-note' }, `🔒 ${lockReason(units, ui, 0)}`) : null,
    )
    const head = h('div', { class: 'unit-head', style: `--x:calc(var(--amp) * ${headX})` }, node, banner)
    const reached = ui === 0 || store.isUnitDone(units[ui - 1])
    points.push({ el: node, state: reached ? 'done' : unitOpen ? 'open' : 'locked', color })

    const stones = h('ol', { class: 'stones', 'aria-label': `유닛 ${unit.no ?? ui + 1} 레슨` })
    unit.lessons.forEach((lesson, li) => {
      const f = wave(g++)
      const open = store.isUnlocked(units, ui, li)
      const st = store.lessonState(lesson.id)
      const done = st.done
      const isNext = next && next.lesson.id === lesson.id
      const side = f > 0.12 ? 'label-left' : 'label-right'

      const meta = h('span', { class: 'sl-meta' },
        h('span', {}, `⏱ ${lesson.minutes ?? 5}분`),
        done ? starsText(st.stars) : null,
        lesson.pair ? h('span', { class: 'tag tag-pair' }, '👪 보호자와 함께') : null,
      )
      const label = h('span', { class: 'stone-label' },
        h('span', { class: 'sl-title' }, lesson.title),
        meta,
        !open && unitOpen && li > 0 && store.isUnlocked(units, ui, li - 1) ? h('span', { class: 'sl-lock' }, '🔒 앞 레슨을 끝내면 열려요') : null,
      )
      const stone = h('span', { class: 'stone', 'aria-hidden': 'true', html: done ? CHECK_SVG : !open ? LOCK_SVG : '' })
      if (open && !done) stone.textContent = String(li + 1)

      const ariaBits = [`레슨 ${li + 1}: ${lesson.title}`, `${lesson.minutes ?? 5}분`]
      if (done) ariaBits.push(`끝냈어요, 별 ${st.stars}개`)
      else if (isNext) ariaBits.push('여기부터 하면 돼요')
      else if (st.step > 0) ariaBits.push('하는 중')
      if (lesson.pair) ariaBits.push('보호자와 함께')

      let link
      if (open) {
        link = h('a', {
          class: ['stone-link', done && 'is-done', isNext && 'is-next'],
          href: href('lesson', lesson.id),
          'aria-label': ariaBits.join(', '),
        }, stone, label)
        link.addEventListener('click', () => sound.play('click'))
      } else {
        const reason = lockReason(units, ui, li)
        link = h('button', {
          class: 'stone-link is-locked',
          type: 'button',
          'aria-disabled': 'true',
          'aria-label': `${ariaBits.join(', ')}. 잠겨 있어요. ${reason}`,
          onclick: () => layout.toast({ emoji: '🔒', title: '아직 잠겨 있어요', text: reason, tone: 'warn' }),
        }, stone, label)
      }

      if (isNext) {
        link.appendChild(h('span', { class: 'here', 'aria-hidden': 'true' },
          h('span', { class: 'here-bubble' }, '여기부터!'),
          h('span', { html: mascotSvg({ mood: 'happy', size: 52 }) }),
        ))
      }
      const row = h('li', { class: ['stone-row', side], style: `--x:calc(var(--amp) * ${f.toFixed(3)})` }, link)
      stones.appendChild(row)
      points.push({ el: stone, state: done ? 'done' : open ? 'open' : 'locked', color })
    })

    const section = h('section', { class: ['map-unit', !unitOpen && 'is-locked', unitDone && 'is-done'], style: unitStyle(unit), 'aria-labelledby': `unit-${unit.id}` }, head, stones)
    const d1 = DECOS[(ui * 3) % DECOS.length]
    const d2 = DECOS[(ui * 3 + 1) % DECOS.length]
    section.appendChild(h('span', { class: 'map-deco', 'aria-hidden': 'true', style: `left:3%;top:${ui % 2 ? 58 : 22}%` }, d1))
    section.appendChild(h('span', { class: 'map-deco', 'aria-hidden': 'true', style: `right:3%;top:${ui % 2 ? 18 : 64}%` }, d2))
    board.appendChild(section)
  })

  const end = h('div', { class: 'map-end' },
    h('div', { class: 'map-end-flag', 'aria-hidden': 'true' }, '🏁'),
    h('p', {}, doneLessons === totalLessons && totalLessons ? '지도 끝까지 왔어요! 정말 대단해요.' : '지도 끝에는 무엇이 있을까요? 한 칸씩 가 봐요!'),
  )
  board.appendChild(end)
  points.push({ el: end.firstChild, state: doneLessons === totalLessons && totalLessons ? 'done' : 'locked', color: '#FFB020' })
  page.appendChild(board)
  container.appendChild(page)

  // ---------- 길 그리기 (화면 크기가 바뀌면 다시) ----------
  function draw() {
    const box = board.getBoundingClientRect()
    if (!box.width) return
    const pts = points.map((p) => {
      const r = p.el.getBoundingClientRect()
      return { x: r.left + r.width / 2 - box.left, y: r.top + r.height / 2 - box.top, ...p }
    })
    svg.setAttribute('viewBox', `0 0 ${box.width} ${box.height}`)
    const segs = []
    for (let i = 0; i < pts.length - 1; i++) {
      const a = pts[i]
      const b = pts[i + 1]
      const dy = (b.y - a.y) * 0.55
      segs.push({ d: `M${a.x.toFixed(1)} ${a.y.toFixed(1)} C${a.x.toFixed(1)} ${(a.y + dy).toFixed(1)} ${b.x.toFixed(1)} ${(b.y - dy).toFixed(1)} ${b.x.toFixed(1)} ${b.y.toFixed(1)}`, done: b.state === 'done', color: b.color })
    }
    const road = segs.map((s) => `<path d="${s.d}" stroke="#EADCC5" stroke-width="20" fill="none" stroke-linecap="round"/>`).join('')
    const lit = segs.filter((s) => s.done).map((s) => `<path d="${s.d}" stroke="${mixColor(s.color, '#FFFFFF', 0.35)}" stroke-width="20" fill="none" stroke-linecap="round"/>`).join('')
    const dots = segs.map((s) => `<path d="${s.d}" stroke="#fff" stroke-opacity=".9" stroke-width="4" fill="none" stroke-linecap="round" stroke-dasharray="0.1 14"/>`).join('')
    svg.innerHTML = road + lit + dots
  }

  let raf = 0
  const schedule = () => {
    cancelAnimationFrame(raf)
    raf = requestAnimationFrame(draw)
  }
  const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(schedule) : null
  ro?.observe(board)
  if (!ro) addEventListener('resize', schedule)
  schedule()
  document.fonts?.ready?.then(schedule)

  return () => {
    cancelAnimationFrame(raf)
    ro?.disconnect()
    if (!ro) removeEventListener('resize', schedule)
  }
}
