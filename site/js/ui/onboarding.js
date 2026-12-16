// 첫 방문 온보딩: ① 깜빡이 인사 → ② 닉네임 → ③ 터미널 이름(선택, 기본 'me') → 지도
//   renderOnboarding(container, env, { onDone }) → 정리 함수
// 닉네임은 textContent로만 화면에 넣어요.

import { h, clear } from '../core/dom.js'
import { mascotSvg } from './mascot.js'

const DECO = [
  ['~', 8, 12, 64], ['%', 86, 18, 54], ['>_', 14, 78, 46], ['</>', 78, 70, 40], ['⌘', 46, 6, 42],
  ['{ }', 4, 46, 38], ['$', 92, 48, 50], ['ls', 30, 90, 34], ['cd', 64, 92, 36], ['.txt', 88, 88, 30],
]

function isComposing(e) {
  return e.isComposing || e.keyCode === 229
}

export function renderOnboarding(container, env, { onDone } = {}) {
  const { store, sound } = env
  let step = 0
  let nickname = store.profile.nickname || ''

  const card = h('div', { class: 'onb-card' })
  const root = h('section', { class: 'onb', 'aria-labelledby': 'onb-title' },
    h('div', { class: 'onb-deco', 'aria-hidden': 'true' },
      DECO.map(([t, x, y, s], i) => h('span', { style: `left:${x}%;top:${y}%;font-size:${s}px;animation-delay:${(i % 5) * -1.1}s` }, t)),
    ),
    card,
  )
  container.appendChild(root)

  function dots() {
    return h('div', { class: 'onb-dots', role: 'img', 'aria-label': `2단계 중 ${step + 1}단계` },
      [0, 1].map((i) => h('span', { class: ['onb-dot', i === step && 'is-on', i < step && 'is-done'] })),
    )
  }

  function show(n, dir = 1) {
    step = n
    clear(card)
    card.appendChild(dots())
    const screen = [screenHello, screenName][n]()
    screen.classList.add('onb-screen')
    if (dir < 0) screen.classList.add('from-left')
    card.appendChild(screen)
    requestAnimationFrame(() => {
      const target = screen.querySelector('[data-autofocus]')
      target?.focus()
      if (target?.select) target.select()
    })
  }

  function screenHello() {
    const go = h('button', { class: 'btn btn-primary btn-big', type: 'button', 'data-autofocus': '', onclick: () => { sound.play('click'); show(1) } },
      '좋아요! 시작할게요', h('span', { class: 'arrow arrow-r', 'aria-hidden': 'true' }, '→'))
    return h('div', {},
      h('div', { class: 'onb-mascot', html: mascotSvg({ mood: 'cheer', size: 150 }) }),
      h('h1', { id: 'onb-title' }, '안녕하세요! 저는 깜빡이예요'),
      h('p', { class: 'lead' }, '터미널 속에서 깜빡이는 커서를 닮았어요.'),
      h('p', { class: 'lead' }, '맥북, 파일과 폴더, 터미널을 같이 탐험해요!'),
      h('div', { class: 'onb-actions' }, h('span', { class: 'spacer' }), go),
    )
  }

  function screenName() {
    const input = h('input', {
      class: 'input', id: 'onb-name', type: 'text', maxlength: '20', autocomplete: 'off', spellcheck: 'false',
      placeholder: '예: 별빛탐험가', 'data-autofocus': '', 'aria-describedby': 'onb-name-msg onb-name-help',
    })
    input.value = nickname
    const preview = h('div', { class: 'onb-preview', 'aria-hidden': 'true' })
    const msg = h('div', { class: 'field-msg', id: 'onb-name-msg', role: 'status' })

    const sync = () => {
      nickname = input.value
      const name = nickname.trim()
      preview.textContent = name ? `👋 반가워요, ${name}!` : '👋 이름을 쓰면 깜빡이가 불러 줄게요'
      if (name.length > 20) msg.textContent = '20자까지 쓸 수 있어요.'
      else msg.textContent = ''
      input.classList.remove('is-bad')
    }
    const next = () => {
      const name = input.value.trim()
      if (!name) {
        msg.textContent = '한 글자 이상 써 주세요.'
        input.classList.add('is-bad')
        input.focus()
        return
      }
      if (name.length > 20) {
        msg.textContent = '20자까지 쓸 수 있어요.'
        input.classList.add('is-bad')
        return
      }
      nickname = name
      // 레슨 속 연습 터미널은 설명·힌트와 똑같이 보이도록 언제나 me 를 써요.
      // 놀이터 터미널 이름은 보호자 페이지에서 바꿀 수 있어요 (진짜 맥의 계정 이름과 맞추기).
      store.setProfile({ nickname, username: store.profile.username || 'me' })
      sound.play('complete')
      onDone?.()
    }
    input.addEventListener('input', sync)
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !isComposing(e)) {
        e.preventDefault()
        next()
      }
    })
    sync()

    return h('div', {},
      h('div', { class: 'onb-mascot', html: mascotSvg({ mood: 'wow', size: 104 }) }),
      h('h1', { id: 'onb-title' }, '뭐라고 부르면 될까요?'),
      h('p', { class: 'lead' }, '별명도 좋아요. 이 컴퓨터에만 저장돼요.'),
      h('div', { class: 'onb-field' },
        h('label', { class: 'field-label', for: 'onb-name' }, '내 이름 (1~20자)'),
        input,
        msg,
        preview,
        h('p', { class: 'field-help', id: 'onb-name-help' }, '진짜 이름 대신 별명을 써도 괜찮아요.'),
      ),
      h('div', { class: 'onb-actions' },
        h('button', { class: 'btn btn-ghost', type: 'button', onclick: () => show(0, -1) }, h('span', { class: 'arrow', 'aria-hidden': 'true' }, '←'), '이전'),
        h('button', { class: 'btn btn-primary btn-big', type: 'button', onclick: next }, '탐험 시작! 🚀'),
      ),
    )
  }

  show(0)
  return () => root.remove()
}
