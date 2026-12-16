// 보호자 안내는 학습 내용, 설정, 진도 관리로 나눠 필요한 화면에 바로 갈 수 있게 한다.
import { h, clear } from '../core/dom.js'
import { href } from '../core/router.js'
import { USERNAME_RE } from '../core/store.js'
import { withParent, unitStats } from '../content/index.js'
import { STICKERS, stickerBadgeId } from '../content/stickers.js'
import { icon } from './icons.js'
import { pixel } from './pixels.js'
import { INPUT_SOURCE_TEXT } from './steps/quiz.js'

const SETTINGS = [
  { key: 'sound', name: '효과음', desc: '퀴즈와 미션을 풀 때 짧은 소리를 내요.' },
  { key: 'speech', name: '읽어 주기', desc: '설명과 터미널의 say 명령에 브라우저 음성을 써요. 기기 음성을 먼저 찾고, 없으면 온라인 음성을 쓸 수 있어요.' },
  { key: 'reducedMotion', name: '움직임 줄이기', desc: '화면 전환, 흔들림, 색종이 같은 효과를 줄여요.' },
  { key: 'unlockAll', name: '모든 레슨 열기', desc: '순서와 관계없이 레슨을 열어요. 아이와 관심 있는 주제를 골라 볼 때 켜세요.' },
]

const PAGES = [
  { name: 'guide', path: href('parents'), label: '학습 안내' },
  { name: 'settings', path: href('parents', 'settings'), label: '설정' },
  { name: 'progress', path: href('parents', 'progress'), label: '진도 관리' },
]

function section(symbol, title, ...children) {
  return h('section', { class: 'card p-section' }, h('h2', {}, icon(symbol, 22), title), ...children)
}

function overview({ store, units }) {
  const lv = store.level()
  const stats = units.map((u) => unitStats(u, store))
  const count = (key) => stats.reduce((n, s) => n + s[key], 0)
  const badges = units.filter((u) => u.badge && store.hasBadge(u.badge.id)).length
  const stickers = STICKERS.filter((s) => store.hasBadge(stickerBadgeId(s.id))).length
  return h('div', { class: 'summary-row' },
    h('div', { class: 'stat' }, h('b', {}, `${count('done')} / ${count('total')}`), h('span', {}, '완료한 레슨')),
    h('div', { class: 'stat' }, h('b', {}, `${lv.xp.toLocaleString('ko')} XP`), h('span', {}, `Lv. ${lv.level}  ${lv.title}`)),
    h('div', { class: 'stat' }, h('b', {}, `${badges} / ${units.length}`), h('span', {}, '유닛 배지')),
    h('div', { class: 'stat' }, h('b', {}, `${stickers}개`), h('span', {}, '깜짝 스티커')),
  )
}

function unitReport(u, unitIndex, { store, units }) {
  const { done, total, minutes } = unitStats(u, store)
  const standards = [...new Set(u.lessons.flatMap((l) => l.standards || []))]
  const pairs = u.lessons.filter(withParent).length
  return h('details', { class: 'p-unit' },
    h('summary', {},
      pixel(u.id, 44),
      h('div', { class: 'p-title' },
        h('strong', {}, `${u.no}. ${u.title}`),
        h('span', {}, u.subtitle),
      ),
      h('span', { class: 'p-pair' }, pairs ? [icon('users', 16), `함께 ${pairs}개`] : null),
      h('span', { class: 'p-data' }, `${done}/${total} 레슨 · ${minutes}분`),
      icon('down', 18),
    ),
    h('div', { class: 'p-detail' },
      h('div', { class: 'challenge' }, h('strong', {}, icon('light', 18), '마친 뒤 물어보세요'), h('p', {}, u.challenge)),
      h('ol', { class: 'p-lessons' }, u.lessons.map((l, i) => {
        const open = store.isUnlocked(units, unitIndex, i)
        return h('li', {},
          h('span', {}, store.isLessonDone(l.id) ? icon('check', 17) : i + 1),
          open ? h('a', { href: href('lesson', l.id) }, l.title) : h('span', {}, l.title),
          withParent(l) ? h('span', { class: 'p-pair' }, icon('users', 15), '보호자와 함께') : null,
          h('span', { class: 'p-min' }, `${l.minutes}분`),
        )
      })),
      standards.length ? h('p', { class: 'p-std' }, '관련 성취기준 · ', standards.join(' / ')) : null,
    ),
  )
}

function guide(env) {
  const { units } = env
  const lessons = units.flatMap((u) => u.lessons)
  const minutes = lessons.reduce((n, l) => n + l.minutes, 0)
  const range = (values) => `${Math.min(...values)}~${Math.max(...values)}`
  const time = range(lessons.map((l) => l.minutes))
  const quiz = range(lessons.map((l) => l.steps.filter((s) => s.type === 'quiz').length))
  const safety = units.find((u) => u.id === 'safety')
  const terms = units.filter((u) => ['term1', 'term2'].includes(u.id)).reduce((n, u) => n + u.lessons.length, 0)
  return [
    overview(env),
    h('div', { class: 'p-guide' },
      section('clock', '한 번에 20~30분부터',
        h('p', {}, `레슨 하나는 약 ${time}분, 확인 퀴즈는 ${quiz}문제예요. 하루에 2~3개를 해 보고, 터미널이 낯설면 한 레슨을 천천히 실습해 보세요.`),
        h('p', {}, '다음 시간에는 ', h('a', { href: href('review') }, '오늘의 복습'), '을 먼저 풀고, 배운 방법을 아이가 직접 보여 주도록 해 보세요. 하루 쉬어도 벌점은 없어요.'),
      ),
      section('users', '옆에서 함께할 때',
        h('p', {}, '‘보호자와 함께’ 표시가 있으면 실습 전에 옆에서 봐 주세요. 오류가 나면 “어느 단계부터 예상과 달라졌어?” 하고 함께 살펴보세요.'),
        h('p', {}, '디지털 안전은 처음부터 열려 있어요. 인터넷을 쓰기 전에 ', h('a', { href: href('lesson', safety.lessons[0].id) }, safety.lessons[0].title), '부터 시작해도 좋아요.'),
      ),
    ),
    section('book', '유닛별 진도와 확인 질문',
      h('p', {}, `총 ${units.length}개 유닛, ${lessons.length}개 레슨으로 예상 시간은 ${Math.floor(minutes / 60)}시간 ${minutes % 60}분이에요. 직접 실습하고 복습하는 속도에 따라 달라져요.`),
      h('p', {}, `터미널 기초와 활용 ${terms}개 레슨은 심화 과정이에요. 명령어가 아직 어렵다면 `, h('a', { href: href('parents', 'settings') }, '설정'), '에서 모든 레슨을 열고 컴퓨터의 원리나 로봇 미션을 먼저 해도 좋아요.'),
      h('div', { class: 'p-units' }, units.map((u, i) => unitReport(u, i, env))),
      h('p', { class: 'p-std' }, '각 유닛의 성취기준은 일부 활동과 연결되는 참고 자료예요. 아이가 새로운 상황에서도 배운 방법을 쓸 수 있는지 확인 질문으로 살펴보세요.'),
    ),
    section('laptop', '실습 준비',
      h('ul', { class: 'p-list' },
        h('li', {}, '맥북에서 수업 창과 실습 창을 나란히 놓으세요. 창 왼쪽 위 초록색 버튼에 포인터를 올려 양쪽 절반을 고르거나, 직접 창 크기를 조절할 수 있어요.'),
        h('li', {}, h('kbd', {}, '⌘ command'), ' + ', h('kbd', {}, '스페이스 바'), '로 Spotlight를 열고 ‘터미널’을 입력한 뒤 ', h('kbd', {}, 'return'), ' 키를 눌러요.'),
        h('li', {}, '명령어는 영어 입력 상태에서 연습해요. ', INPUT_SOURCE_TEXT, ' 키와 메뉴 이름은 macOS 버전과 설정에 따라 다를 수 있어요.'),
      ),
    ),
    section('shield', '안전과 개인정보',
      h('ul', { class: 'p-list' },
        h('li', {}, '사이트의 터미널과 Finder는 가상 환경이에요. ', h('b', {}, '‘내 맥에서 실습하기’'), ' 화면에서만 아이와 실제 기기를 사용하세요. 실제 터미널에서 삭제나 덮어쓰기 명령은 연습하지 않아요.'),
        h('li', {}, '경로, 계정 이름, 비밀번호 같은 정보를 입력하거나 공유하지 마세요. 명령이 낯설거나 오류, 권한 요청이 나오면 멈추고 함께 확인하세요.'),
        h('li', {}, '아이의 학습 기록과 연습용 파일은 이 브라우저에 저장해요. 사이트에 회원 가입이나 광고는 없어요. 별명은 선택 사항이에요.'),
        h('li', {}, 'AI 단원은 답변을 확인하는 방법과 개인정보 보호를 다뤄요. 외부 AI 서비스 가입이나 사용은 필요 없어요. 서비스를 사용한다면 먼저 나이 제한과 약관을 확인하세요.'),
      ),
    ),
  ]
}

function settingsPage(page, { store, layout }) {
  const profile = store.profile
  const settings = store.settings
  const settingRows = SETTINGS.map((s) => {
    const id = `set-${s.key}`
    const box = h('input', { type: 'checkbox', class: 'switch', id, role: 'switch' })
    box.checked = Boolean(settings[s.key])
    box.setAttribute('aria-checked', String(box.checked))
    box.addEventListener('change', () => {
      store.setSetting(s.key, box.checked)
      box.setAttribute('aria-checked', String(box.checked))
      layout?.toast({ title: `${s.name} · ${box.checked ? '켰어요' : '껐어요'}`, tone: 'info', timeout: 1800 })
    })
    return h('div', { class: 'setting-row' },
      h('label', { class: 'setting-text', for: id }, h('span', { class: 'setting-name' }, s.name), h('span', { class: 'setting-desc' }, s.desc)),
      box,
    )
  })

  const nickInput = h('input', { class: 'input', id: 'set-nick', type: 'text', maxlength: '20', autocomplete: 'off' })
  nickInput.value = profile.nickname
  const nickMsg = h('div', { class: 'field-msg', role: 'status' })
  const nickSave = h('button', { class: 'btn btn-sm', type: 'button' }, '저장')
  nickSave.addEventListener('click', () => {
    const v = nickInput.value.trim()
    store.setProfile({ nickname: v })
    nickInput.value = store.profile.nickname
    nickMsg.className = 'field-msg is-ok'
    nickMsg.textContent = '저장했어요.'
  })

  const userInput = h('input', { class: 'input mono', id: 'set-user', type: 'text', maxlength: '20', autocomplete: 'off', autocapitalize: 'none', spellcheck: 'false', lang: 'en' })
  userInput.value = profile.username
  const userMsg = h('div', { class: 'field-msg', role: 'status' })
  const userSave = h('button', { class: 'btn btn-sm', type: 'button' }, '저장')
  userSave.addEventListener('click', () => {
    const v = userInput.value.trim().toLowerCase()
    if (!USERNAME_RE.test(v)) {
      userMsg.className = 'field-msg'
      userMsg.textContent = '영어 소문자로 시작하고, 소문자·숫자·.·_·- 만 써요 (20자까지).'
      return
    }
    store.setProfile({ username: v })
    userInput.value = v
    userMsg.className = 'field-msg is-ok'
    userMsg.textContent = `저장했어요. 연습실에 ${v}@MacBook-Air ~ % 로 표시돼요.`
  })

  page.appendChild(section('settings', '학습 환경', settingRows))
  page.appendChild(section('users', '프로필',
    h('div', { class: 'setting-block' },
      h('label', { class: 'field-label', for: 'set-nick' }, '별명 (선택)'),
      h('div', { class: 'setting-field' }, nickInput, nickSave),
      h('p', { class: 'field-help' }, '실명 대신 별명을 쓰세요. 비워 두어도 괜찮아요.'),
      nickMsg,
    ),
    h('div', { class: 'setting-block', style: 'border-bottom:0' },
      h('label', { class: 'field-label', for: 'set-user' }, '터미널 연습실 이름'),
      h('div', { class: 'setting-field' }, userInput, userSave),
      h('p', { class: 'field-help' }, '실제 계정 정보는 입력하지 마세요. 연습 파일과 명령 기록은 이름별로 따로 저장되며 이전 이름을 다시 쓰면 돌아와요. 레슨 속 터미널은 항상 me로 표시돼요.'),
      userMsg,
    ),
  ))
  for (const [input, button] of [[nickInput, nickSave], [userInput, userSave]]) {
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) button.click()
    })
  }
  return store.on('change', ({ reason }) => {
    if (reason === 'profile') nickInput.value = store.profile.nickname
  })
}

function progressPage(page, env, render) {
  const { store, layout } = env
  page.appendChild(overview(env))
  const exportArea = h('textarea', { class: 'textarea', id: 'export-code', readonly: true, rows: '4', placeholder: '‘진도 코드 만들기’를 누르면 여기에 나와요' })
  const exportBtn = h('button', { class: 'btn btn-sm', type: 'button' }, '진도 코드 만들기')
  const copyBtn = h('button', { class: 'btn btn-sm btn-ghost', type: 'button', disabled: true }, '복사')
  exportBtn.addEventListener('click', () => {
    exportArea.value = store.exportCode()
    copyBtn.disabled = false
    exportArea.focus()
    exportArea.select()
  })
  copyBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(exportArea.value)
      copyBtn.textContent = '복사했어요'
    } catch {
      exportArea.select()
      copyBtn.textContent = '⌘C를 눌러요'
    }
    setTimeout(() => copyBtn.isConnected && (copyBtn.textContent = '복사'), 1800)
  })
  const importArea = h('textarea', { class: 'textarea', id: 'import-code', rows: '4', spellcheck: 'false', placeholder: '다른 브라우저에서 만든 진도 코드를 붙여 넣어요' })
  const importBtn = h('button', { class: 'btn btn-sm btn-primary', type: 'button' }, '불러오기')
  const importMsg = h('div', { class: 'field-msg', role: 'status' })
  importBtn.addEventListener('click', () => {
    const code = importArea.value.trim()
    if (!code) {
      importMsg.className = 'field-msg'
      importMsg.textContent = '먼저 진도 코드를 붙여 넣어 주세요.'
      return
    }
    if ((store.state.xp > 0 || store.hasProfile()) &&
        !window.confirm('지금 진도와 설정을 새 코드로 바꿀까요? 기존 진도를 되돌리려면 내보낸 코드가 필요해요.')) return
    try {
      store.importCode(code)
      layout?.toast({ title: '진도를 불러왔어요', tone: 'ok' })
      render()
      window.scrollTo(0, 0)
    } catch {
      importMsg.className = 'field-msg'
      importMsg.textContent = '코드를 읽지 못했어요. 처음부터 끝까지 빠짐없이 붙여 넣었는지 확인해 주세요.'
    }
  })
  // 브라우저가 저장 공간을 정리할 때 진도가 지워지지 않게 '오래 보관'을 부탁해요 (가능한 브라우저만)
  const persistMsg = h('p', { class: 'field-help', role: 'status' })
  if (!store.canSave) {
    persistMsg.textContent = '자동 저장이 꺼져 있어요. 창을 닫기 전에 진도 코드를 복사해서 따로 보관하세요.'
  } else if (navigator.storage?.persist) {
    navigator.storage.persisted?.().then((already) => already || navigator.storage.persist()).then((ok) => {
      persistMsg.textContent = ok
        ? '이 브라우저에서 진도 데이터의 장기 보관을 허용했어요.'
        : '브라우저가 저장 공간을 정리할 수 있어요. 가끔 진도 코드를 따로 보관하세요.'
    }).catch(() => {})
  }
  page.appendChild(section('upload', '진도 옮기기 · 백업',
    h('p', {}, '다른 기기나 브라우저에서 이어 하려면 진도 코드를 복사해 두세요. 브라우저 데이터를 지우면 이곳의 기록도 지워져요.'),
    h('p', {}, '코드에는 별명, 픽셀 아이콘, 연습실 이름, 진도와 풀이 기록, XP, 배지, 설정이 들어 있어요. ', h('b', {}, '다른 사람과 공유하지 마세요.'), ' 연습실 파일과 명령 기록은 포함되지 않아요.'),
    persistMsg,
    h('div', { class: 'code-tools', style: 'margin-top:12px' },
      h('div', {},
        h('label', { class: 'field-label', for: 'export-code' }, '내보내기'),
        exportArea,
        h('div', { style: 'display:flex;gap:8px;flex-wrap:wrap' }, exportBtn, copyBtn),
      ),
      h('div', {},
        h('label', { class: 'field-label', for: 'import-code' }, '불러오기 (지금 진도를 덮어써요)'),
        importArea,
        h('div', {}, importBtn),
        importMsg,
      ),
    ),
  ))

  // 처음부터
  const resetBtn = h('button', { class: 'btn btn-danger', type: 'button' }, '처음부터 다시 하기')
  const confirmRow = h('div', { class: 'confirm-row', hidden: true },
    h('span', {}, '이 브라우저의 학습 기록과 모든 연습실 파일을 지울까요? 되돌릴 수 없어요.'),
    h('button', { class: 'btn btn-sm btn-danger-solid', type: 'button', onclick: () => {
      store.reset()
      // 연습실 파일도 함께 지워요 (ui/playground.js 의 PLAYGROUND_KEY)
      try {
        localStorage.removeItem('learn-macbook.playground.v1')
      } catch {
        /* 저장소를 못 쓰는 브라우저 */
      }
      history.replaceState(null, '', href('map'))
      location.reload()
    } }, '네, 모두 지울게요'),
    h('button', { class: 'btn btn-sm btn-ghost', type: 'button', onclick: () => {
      confirmRow.hidden = true
      resetBtn.focus()
    } }, '취소'),
  )
  resetBtn.addEventListener('click', () => {
    confirmRow.hidden = false
    confirmRow.querySelector('.btn-ghost')?.focus()
  })
  const danger = section('reset', '기록 초기화',
    h('p', {}, '별명, 학습 기록, 배지, 설정과 모든 이름의 연습실 파일·명령 기록이 지워져요. 초기화하기 전에 필요한 진도 코드를 만들어 두세요.'),
    h('div', { style: 'margin-top:12px' }, resetBtn),
    confirmRow,
  )
  danger.classList.add('danger-zone')
  page.appendChild(danger)
}

export function renderParents(container, env, route) {
  const current = PAGES.find((item) => item.name === route?.params[0]) || PAGES[0]
  const page = h('div', { class: 'page parents-page' })
  container.appendChild(page)
  function render() {
    clear(page)
    page.append(
      h('div', { class: 'page-head' }, h('h1', {}, '보호자 안내')),
      h('nav', { class: 'p-nav', 'aria-label': '보호자 메뉴' },
        PAGES.map((item) => h('a', { href: item.path, 'aria-current': item === current ? 'page' : null }, item.label))),
    )
    let cleanup
    if (current.name === 'settings') cleanup = settingsPage(page, env)
    else if (current.name === 'progress') progressPage(page, env, render)
    else page.append(...guide(env))

    page.appendChild(h('footer', { class: 'map-foot' },
      'learn-macbook · MIT License',
      h('a', { href: href('map') }, '학습 홈으로', icon('right', 15)),
    ))
    return cleanup
  }
  return render()
}
