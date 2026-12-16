// 배지 (#/badges): 유닛 배지 · 깜짝 스티커 모음 · 레벨 사다리
//   renderBadges(container, env)
import { h } from '../core/dom.js'
import { LEVELS } from '../core/store.js'
import { STICKERS, stickerBadgeId } from '../content/stickers.js'
import { unitStyle, josa } from './layout.js'

const TILTS = ['-3deg', '2deg', '-1deg', '3deg', '-2deg', '1.5deg']

export function renderBadges(container, env) {
  const { store, units } = env
  const lv = store.level()
  const unitBadges = units.filter((u) => u.badge?.id)
  const earnedUnits = unitBadges.filter((u) => store.hasBadge(u.badge.id)).length
  const ownedStickers = STICKERS.filter((s) => store.hasBadge(stickerBadgeId(s.id)))

  const page = h('section', { class: 'page badges-page', 'aria-labelledby': 'badges-title' },
    h('div', { class: 'page-head' },
      h('h1', { id: 'badges-title' }, '🏅 내 배지'),
      h('p', { class: 'lead' }, '유닛을 끝내면 배지를 받아요. 가끔은 깜짝 스티커도 찾아와요.'),
    ),
    h('div', { class: 'summary-row' },
      h('div', { class: 'stat' }, h('b', {}, `${lv.emoji} Lv.${lv.level}`), h('span', {}, lv.title)),
      h('div', { class: 'stat' }, h('b', {}, `${lv.xp}`), h('span', {}, '모은 XP')),
      h('div', { class: 'stat' }, h('b', {}, `${earnedUnits}/${unitBadges.length}`), h('span', {}, '유닛 배지')),
      h('div', { class: 'stat' }, h('b', {}, `${ownedStickers.length}/${STICKERS.length}`), h('span', {}, '깜짝 스티커')),
    ),
  )

  // 유닛 배지
  page.appendChild(h('h2', { class: 'section-title' }, '🎖️ 유닛 배지', h('span', { class: 'count' }, `${earnedUnits}개 받았어요`)))
  page.appendChild(h('div', { class: 'badge-grid' }, unitBadges.map((u) => {
    const got = store.hasBadge(u.badge.id)
    const done = u.lessons.filter((l) => store.isLessonDone(l.id)).length
    return h('article', { class: ['card', 'badge-card', !got && 'is-locked'], style: unitStyle(u) },
      h('div', { class: 'badge-medal', 'aria-hidden': 'true' }, h('span', {}, u.badge.emoji || '🏅')),
      h('h3', {}, got ? u.badge.name : `${u.badge.name}`),
      got
        ? h('p', {}, u.badge.desc || `‘${u.title}’ 완주!`)
        : h('p', {}, `유닛 ${u.no} ‘${u.title}’${josa(u.title, '을/를')} 모두 끝내면 받아요.`),
      got
        ? h('span', { class: 'tag tag-time' }, '🎉 받았어요')
        : h('span', { class: 'tag' }, `레슨 ${done}/${u.lessons.length}`),
    )
  })))

  // 스티커
  page.appendChild(h('h2', { class: 'section-title' }, '✨ 깜짝 스티커', h('span', { class: 'count' }, `${ownedStickers.length} / ${STICKERS.length}`)))
  page.appendChild(h('p', { class: 'soft', style: 'margin:-6px 0 14px' }, '스티커는 예고 없이 찾아와요. 어떤 스티커가 숨어 있을까요?'))
  page.appendChild(h('div', { class: 'sticker-grid' }, STICKERS.map((s, i) => {
    const got = store.hasBadge(stickerBadgeId(s.id))
    return got
      ? h('div', { class: 'sticker is-owned', style: `--tilt:${TILTS[i % TILTS.length]}`, title: s.how },
        h('span', { class: 'sticker-emoji', 'aria-hidden': 'true' }, s.emoji),
        h('span', { class: 'sticker-name' }, s.name),
        h('span', { class: 'sticker-how' }, s.how),
      )
      : h('div', { class: 'sticker is-secret', 'aria-label': '아직 찾지 못한 스티커' },
        h('span', { class: 'sticker-emoji', 'aria-hidden': 'true' }, '?'),
        h('span', { class: 'sticker-name', 'aria-hidden': 'true' }, '아직 비밀'),
      )
  })))

  // 레벨 사다리
  page.appendChild(h('h2', { class: 'section-title' }, '🪜 레벨 사다리'))
  page.appendChild(h('ol', { class: 'ladder' }, LEVELS.map((L, i) => {
    const n = i + 1
    const state = n < lv.level ? 'is-passed' : n === lv.level ? 'is-now' : 'is-future'
    return h('li', { class: state, 'aria-current': n === lv.level ? 'step' : null },
      h('span', { class: 'lad-emoji', 'aria-hidden': 'true' }, L.emoji),
      h('span', {},
        h('span', { class: 'lad-name' }, `Lv.${n} ${L.title}`),
        h('span', { class: 'lad-xp', style: 'display:block' }, L.xp === 0 ? '시작!' : `${L.xp} XP부터`),
      ),
      n === lv.level ? h('span', { class: 'now-tag' }, '지금 여기!') : n < lv.level ? h('span', { 'aria-label': '지나왔어요' }, '✅') : null,
    )
  })))

  container.appendChild(page)
  return null
}
