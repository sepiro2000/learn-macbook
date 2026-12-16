// 배지와 스티커, 레벨별 경험치 (#/badges).
import { h } from '../core/dom.js'
import { LEVELS } from '../core/store.js'
import { unitStats } from '../content/index.js'
import { STICKERS, stickerBadgeId } from '../content/stickers.js'
import { unitStyle } from './layout.js'
import { icon } from './icons.js'
import { pixel } from './pixels.js'

export function renderBadges(container, { store, units }) {
  const lv = store.level()
  const unitBadges = units.filter((u) => u.badge?.id)
  const earned = unitBadges.filter((u) => store.hasBadge(u.badge.id)).length
  const owned = STICKERS.filter((s) => store.hasBadge(stickerBadgeId(s.id)))
  const stickers = STICKERS.filter((s) => s.kind !== 'legacy' || owned.includes(s))

  const ladder = h('details', { class: 'card level-details' },
    h('summary', {},
      pixel('bolt', 42),
      h('div', { class: 'lad-level' }, h('strong', {}, `Lv. ${lv.level}  ${lv.title}`), h('span', {}, `${lv.xp.toLocaleString('ko')} XP`)),
      h('div', { class: 'lad-progress' },
        h('progress', { max: '1', value: lv.progress, 'aria-label': '다음 레벨까지' }),
        h('span', {}, lv.next ? `다음 레벨까지 ${lv.next - lv.xp} XP` : '최고 레벨에 도달했어요!'),
      ),
      h('span', { class: 'lad-more' }, '모든 레벨', icon('down', 17)),
    ),
    h('ol', { class: 'ladder' }, LEVELS.map((level, i) =>
      h('li', { 'aria-current': i + 1 === lv.level ? 'step' : null },
        h('span', {}, `Lv. ${i + 1}  ${level.title}`),
        h('span', {}, level.xp === 0 ? '시작' : `${level.xp.toLocaleString('ko')} XP`),
      ))),
  )

  container.appendChild(h('section', { class: 'page badges-page', 'aria-labelledby': 'badges-title' },
    h('div', { class: 'page-head' },
      h('h1', { id: 'badges-title' }, '내 배지'),
      h('p', { class: 'lead' }, '유닛의 모든 레슨을 마치면 배지를 받아요. 실습과 복습으로 스티커도 모아 보세요.'),
    ),
    ladder,
    h('h2', { class: 'section-title' }, '유닛 배지', h('span', { class: 'count' }, `${earned} / ${unitBadges.length}`)),
    h('div', { class: 'badge-grid' }, unitBadges.map((u) => {
      const got = store.hasBadge(u.badge.id)
      const { done, total } = unitStats(u, store)
      return h('article', { class: ['card', 'badge-card', got && 'is-earned'], style: unitStyle(u) },
        h('div', { class: 'badge-medal' }, pixel(u.id, 60),
          h('span', { class: 'badge-status' }, icon(got ? 'check' : 'lock', 14))),
        h('div', { class: 'badge-info' },
          h('p', { class: 'unit-label' }, `UNIT ${String(u.no).padStart(2, '0')}`),
          h('h3', {}, u.badge.name),
          h('p', { class: 'badge-summary' }, got ? u.badge.desc + '.' : `${u.title} · ${done}/${total} 레슨`),
          got ? h('span', { class: 'sr-only' }, '획득 완료')
            : h('progress', { max: total, value: done, 'aria-label': `${u.title} 진도` }),
        ),
      )
    })),
    h('h2', { class: 'section-title' }, '깜짝 스티커', h('span', { class: 'count' }, `${owned.length} / ${stickers.length}`)),
    h('div', { class: 'sticker-grid' },
      owned.map((s) => h('div', { class: 'sticker is-owned' },
        h('span', { class: 'sticker-emoji', 'aria-hidden': 'true' }, s.emoji),
        h('strong', {}, s.name),
        h('span', { class: 'sticker-how' }, s.how),
      )),
      stickers.filter((s) => !owned.includes(s)).map(() =>
        h('div', { class: 'sticker is-secret', 'aria-hidden': 'true' }, '?')),
    ),
  ))
}
