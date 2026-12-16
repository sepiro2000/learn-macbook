// 이름을 입력하지 않아도 모든 화면을 쓸 수 있다. 별명은 원할 때만 설정한다.
import { h } from '../core/dom.js'
import { href } from '../core/router.js'
import { dialogPanel } from './dialog.js'
import { icon } from './icons.js'
import { mascotSvg } from './mascot.js'
import { pixelPortrait } from './pixels.js'

export function openProfile(header, store) {
  const lv = store.level()
  const nickname = h('input', {
    class: 'input', id: 'profile-name', type: 'text', maxlength: '20', autocomplete: 'off', spellcheck: 'false',
    placeholder: '예시  하늘', 'aria-describedby': 'profile-help',
  })
  nickname.value = store.profile.nickname
  const days = store.streak()
  const bits = store.profile.pixelIcon
  const picture = h('div', {}, bits ? pixelPortrait(bits, 54) : h('span', { html: mascotSvg({ mood: 'happy', size: 56 }) }))
  const restore = bits ? h('button', { type: 'button', class: 'profile-link', onclick: () => {
    const basic = Boolean(store.profile.pixelIcon)
    store.setProfile({ pixelIcon: basic ? null : bits })
    picture.replaceChildren(basic ? h('span', { html: mascotSvg({ mood: 'happy', size: 56 }) }) : pixelPortrait(bits, 54))
    restore.replaceChildren(icon('reset'), basic ? '내 그림 다시 쓰기' : '기본 아이콘으로 되돌리기')
  } }, icon('reset'), '기본 아이콘으로 되돌리기') : null
  const panel = dialogPanel('profile', h('h2', {}, '내 프로필'),
    h('div', { class: 'profile-level' },
      picture,
      h('div', {},
        h('strong', {}, `Lv. ${lv.level}  ${lv.title}`),
        h('progress', { max: '1', value: lv.progress, 'aria-label': '다음 레벨까지' }),
        h('p', { class: 'soft small' }, lv.next ? `${lv.xp} XP · 다음 레벨까지 ${lv.next - lv.xp} XP` : `${lv.xp} XP · 최고 레벨`),
      ),
    ),
    days ? h('p', { class: 'small' }, `${days}일째 학습 중이에요.`) : null,
    h('label', { class: 'field-label', for: 'profile-name' }, '별명 ', h('span', { class: 'soft small' }, '(선택)')),
    h('p', { class: 'field-help', id: 'profile-help' }, '실명 대신 별명을 써 주세요. 이 브라우저에만 저장돼요.'),
    h('div', { class: 'profile-field' }, nickname,
      h('button', { type: 'button', class: 'btn btn-primary', onclick: save }, '저장'),
    ),
    restore,
    h('a', { href: href('badges'), class: 'profile-link', onclick: () => panel.close() }, icon('award'), '내 배지 보기', icon('right', 18)),
    h('a', { href: href('parents', 'settings'), class: 'profile-link', onclick: () => panel.close() }, icon('settings'), '학습 환경 설정', icon('right', 18)),
  )
  function save() {
    store.setProfile({ nickname: nickname.value })
    panel.close()
  }
  nickname.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) {
      e.preventDefault()
      save()
    }
  })
  panel.addEventListener('close', () => panel.remove(), { once: true })
  header.appendChild(panel)
  panel.showModal()
}
