// 보호자 안내 (#/parents): 무엇을·어떻게 가르치는지, 쓰는 법, 준비, 안전, 설정, 진도 옮기기, 처음부터
//   renderParents(container, env) → 정리 함수
import { h, clear } from '../core/dom.js'
import { href } from '../core/router.js'
import { USERNAME_RE } from '../core/store.js'
import { STICKERS, stickerBadgeId } from '../content/stickers.js'
import { unitStyle } from './layout.js'
import { INPUT_SOURCE_TEXT } from './steps/quiz.js'

const SETTINGS = [
  { key: 'sound', name: '효과음', desc: '정답·오답·완료 때 짧은 소리를 내요.' },
  { key: 'speech', name: '🔊 읽어 주기', desc: '설명 카드에 ‘읽어 주기’ 버튼을 보여 줘요. (맥의 한국어 목소리 사용)' },
  { key: 'reducedMotion', name: '움직임 줄이기', desc: '흔들림, 색종이, 깜빡임 같은 움직임을 줄여요.' },
  { key: 'unlockAll', name: '모든 레슨 열기', desc: '순서와 상관없이 아무 레슨이나 열어요. 복습하거나 함께 골라 볼 때 좋아요.' },
]

function section(icon, title, ...children) {
  return h('section', { class: 'card p-section' }, h('h2', {}, h('span', { 'aria-hidden': 'true' }, icon), title), ...children)
}

export function renderParents(container, env) {
  const { store, units, layout } = env
  const page = h('div', { class: 'page parents-page' })
  container.appendChild(page)
  const off = []

  function render() {
    clear(page)
    const lv = store.level()
    const totalLessons = units.reduce((n, u) => n + u.lessons.length, 0)
    const doneLessons = units.reduce((n, u) => n + u.lessons.filter((l) => store.isLessonDone(l.id)).length, 0)
    const totalMinutes = units.reduce((n, u) => n + u.lessons.reduce((m, l) => m + (l.minutes || 0), 0), 0)
    const badges = units.filter((u) => u.badge && store.hasBadge(u.badge.id)).length
    const stickers = STICKERS.filter((s) => store.hasBadge(stickerBadgeId(s.id))).length
    const profile = store.profile

    page.appendChild(h('div', { class: 'page-head' },
      h('h1', {}, '👪 보호자 안내'),
      h('p', { class: 'lead' }, 'learn-macbook이 무엇을, 어떻게 가르치는지 안내해요. 설정과 진도 관리도 여기서 해요.'),
    ))

    // 진도 요약
    page.appendChild(section('📊', profile.nickname ? `${profile.nickname}의 진도` : '진도 요약',
      h('div', { class: 'summary-row' },
        h('div', { class: 'stat' }, h('b', {}, `${doneLessons}/${totalLessons}`), h('span', {}, '끝낸 레슨')),
        h('div', { class: 'stat' }, h('b', {}, `${lv.xp}`), h('span', {}, `XP · Lv.${lv.level} ${lv.title}`)),
        h('div', { class: 'stat' }, h('b', {}, `${badges}`), h('span', {}, '유닛 배지')),
        h('div', { class: 'stat' }, h('b', {}, `${stickers}`), h('span', {}, '깜짝 스티커')),
      ),
      h('p', { class: 'soft small', style: 'margin-top:12px' }, '연속 학습일은 칭찬용으로만 보여 줘요. 하루 쉬어도 벌점이나 경고는 없어요. 순위표도 없어요.'),
    ))

    // 무엇을 배우나요
    page.appendChild(section('🧭', '무엇을 배우나요',
      h('p', {}, '초등 고학년~예비 중학생이 맥북을 제대로 쓰는 기초를 익혀요. 맥북 사용법, 파일과 폴더, 터미널, 컴퓨터·인터넷 기초, 안전한 디지털 생활, 알고리즘적 사고를 다뤄요.'),
      h('p', {}, `한 레슨은 5~8분이에요. 그림 한 장, 개념 하나, 실습 하나, 확인 퀴즈 2~3문제로 짜여 있어요. 지금은 유닛 ${units.length}개, 레슨 ${totalLessons}개, 모두 합쳐 약 ${totalMinutes}분이에요.`),
      h('div', { class: 'p-units', style: 'margin-top:14px' }, units.map((u) => {
        const minutes = u.lessons.reduce((m, l) => m + (l.minutes || 0), 0)
        const standards = [...new Set(u.lessons.flatMap((l) => l.standards ?? []))]
        const pairs = u.lessons.filter((l) => l.pair).length
        return h('article', { class: 'p-unit', style: unitStyle(u) },
          h('div', { class: 'p-unit-emoji', 'aria-hidden': 'true' }, u.emoji || '📦'),
          h('div', {},
            h('h3', {}, `유닛 ${u.no} · ${u.title}`),
            u.subtitle ? h('p', { class: 'soft small' }, u.subtitle) : null,
            h('div', { class: 'meta' },
              h('span', { class: 'tag' }, `레슨 ${u.lessons.length}개`),
              h('span', { class: 'tag tag-time' }, `⏱ 약 ${minutes}분`),
              pairs ? h('span', { class: 'tag tag-pair' }, `👪 함께 하는 레슨 ${pairs}개`) : null,
            ),
            standards.length ? h('div', { class: 'meta' }, standards.map((s) => h('span', { class: 'tag tag-std' }, s))) : null,
            h('p', { class: 'lessons' }, u.lessons.map((l) => l.title).join(' · ')),
          ),
        )
      })),
    ))

    // 쓰는 법
    page.appendChild(section('🗓️', '이렇게 써 주세요',
      h('ul', { class: 'p-list' },
        h('li', {}, h('b', {}, '하루 20~30분, 레슨 2~4개'), '가 알맞아요. 길게 한 번보다 짧게 자주가 더 잘 남아요.'),
        h('li', {}, '지도 위 ', h('b', {}, '‘오늘의 복습’'), ' 카드가 보이면 먼저 풀어 보게 해 주세요. 헷갈렸던 문제가 먼저 나와요.'),
        h('li', {}, h('b', {}, '👪 보호자와 함께'), ' 표시가 있는 레슨은 진짜 맥에서 하는 미션이에요. 옆에서 같이 봐 주세요.'),
        h('li', {}, '틀리는 건 배우는 과정이에요. 오류 메시지를 함께 소리 내어 읽고, “뭐라고 하는 것 같아?” 하고 물어봐 주세요.'),
        h('li', {}, '보상은 “이제 ○○를 할 수 있어요” 같은 배지와 가끔 오는 깜짝 스티커예요. 결과보다 해낸 일을 칭찬해 주세요.'),
      ),
    ))

    // 준비하기
    page.appendChild(section('🛠️', '준비하기',
      h('ul', { class: 'p-list' },
        h('li', {}, h('b', {}, '브라우저와 터미널을 나란히: '), '창 왼쪽 위 초록색 버튼에 마우스를 올리고 화면 왼쪽/오른쪽 절반을 고르거나, 창을 화면 끝으로 끌어 놓아요. 이 사이트는 화면 절반 크기에서도 잘 보여요.'),
        h('li', {}, h('b', {}, '터미널 여는 법: '), h('kbd', {}, '⌘ command'), ' + ', h('kbd', {}, '스페이스 바'), '를 눌러 Spotlight를 열고 “터미널”을 입력한 뒤 ', h('kbd', {}, 'return'), ' 키를 눌러요.'),
        h('li', {}, h('b', {}, '소리: '), '효과음과 읽어 주기는 아래 설정에서 끌 수 있어요. 읽어 주기는 맥에 설치된 한국어 목소리(Yuna 등)를 써요.'),
        h('li', {}, h('b', {}, '키보드: '), `입력 소스가 한글이면 명령이 안 먹어요. ${INPUT_SOURCE_TEXT} 한글로 치면 사이트가 알아채고 알려 줘요.`),
      ),
    ))

    // 안전
    page.appendChild(section('🛡️', '안전 안내',
      h('ul', { class: 'p-list' },
        h('li', {}, '사이트 안의 터미널·Finder 연습장은 ', h('b', {}, '가짜(연습용)'), '예요. 무엇을 쳐도 진짜 컴퓨터의 파일은 바뀌지 않아요.'),
        h('li', {}, h('b', {}, '‘진짜 맥에서 해 보기’'), ' 미션은 실제 컴퓨터에서 해요. 특히 ', h('code', {}, 'rm'), '으로 지운 파일은 휴지통으로 가지 않고 바로 사라지니, 함께 확인해 주세요.'),
        h('li', {}, h('code', {}, 'sudo'), '(관리자 권한) 명령은 이 사이트에서 쓰지 않아요. 아이가 쓰려고 하면 함께 이야기해 주세요.'),
        h('li', {}, '진도는 ', h('b', {}, '이 브라우저 안에만'), ' 저장돼요. 서버로 보내는 정보, 광고, 추적이 없어요. 닉네임은 진짜 이름이 아니어도 돼요.'),
      ),
      h('div', { class: 'notice is-warn', style: 'margin-top:14px' },
        h('span', { class: 'notice-ico', 'aria-hidden': 'true' }, '🤖'),
        h('div', {},
          h('b', {}, 'AI 서비스는 나이 제한을 꼭 확인해 주세요. '),
          '이 사이트는 AI 코딩 도구를 다루지 않고, ‘안전한 디지털 생활’ 단원에서 AI를 똑똑하게 쓰는 태도(틀릴 수 있다, 개인정보를 넣지 않는다, 도움받았다고 밝힌다)만 이야기해요. 많은 AI 서비스는 만 13세·14세·18세 같은 나이 제한이 있으니, 쓰게 된다면 약관을 함께 확인하고 옆에서 같이 써 주세요.',
        ),
      ),
    ))

    // 설정
    const settings = store.settings
    const settingRows = SETTINGS.map((s) => {
      const id = `set-${s.key}`
      const box = h('input', { type: 'checkbox', class: 'switch', id, role: 'switch' })
      box.checked = Boolean(settings[s.key])
      box.setAttribute('aria-checked', String(box.checked))
      box.addEventListener('change', () => {
        store.setSetting(s.key, box.checked)
        box.setAttribute('aria-checked', String(box.checked))
        layout?.toast({ emoji: box.checked ? '✅' : '⏸️', title: `${s.name.replace(/^[^\p{L}]+/u, '')}: ${box.checked ? '켰어요' : '껐어요'}`, tone: 'info', timeout: 1800 })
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
      if (!v || v.length > 20) {
        nickMsg.className = 'field-msg'
        nickMsg.textContent = '1~20자로 써 주세요.'
        return
      }
      store.setProfile({ nickname: v })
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
      userMsg.textContent = `저장했어요. 놀이터 프롬프트가 ${v}@MacBook-Air ~ % 로 보여요.`
    })

    page.appendChild(section('⚙️', '설정',
      settingRows,
      h('div', { class: 'setting-block' },
        h('label', { class: 'field-label', for: 'set-nick' }, '닉네임'),
        h('div', { class: 'setting-field' }, nickInput, nickSave),
        nickMsg,
      ),
      h('div', { class: 'setting-block', style: 'border-bottom:0' },
        h('label', { class: 'field-label', for: 'set-user' }, '놀이터 터미널 이름'),
        h('div', { class: 'setting-field' }, userInput, userSave),
        h('p', { class: 'field-help' }, '놀이터 터미널의 프롬프트(이름@MacBook-Air ~ %)에 보여요. 진짜 맥의 계정 이름(진짜 터미널에서 whoami를 치면 나와요)과 맞추면 놀이터가 진짜 터미널과 똑같아 보여요. 레슨 속 연습 터미널은 설명·힌트와 맞도록 언제나 me를 써요.'),
        userMsg,
      ),
    ))

    // 진도 옮기기
    const exportArea = h('textarea', { class: 'textarea', id: 'export-code', readonly: true, rows: '4', placeholder: '‘진도 코드 만들기’를 누르면 여기에 나와요' })
    const exportBtn = h('button', { class: 'btn btn-sm', type: 'button' }, '🔑 진도 코드 만들기')
    const copyBtn = h('button', { class: 'btn btn-sm btn-ghost', type: 'button', disabled: true }, '📋 복사')
    exportBtn.addEventListener('click', () => {
      exportArea.value = store.exportCode()
      copyBtn.disabled = false
      exportArea.focus()
      exportArea.select()
    })
    copyBtn.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(exportArea.value)
        copyBtn.textContent = '✅ 복사했어요'
      } catch {
        exportArea.select()
        copyBtn.textContent = '⌘C를 눌러요'
      }
      setTimeout(() => copyBtn.isConnected && (copyBtn.textContent = '📋 복사'), 1800)
    })
    const importArea = h('textarea', { class: 'textarea', id: 'import-code', rows: '4', spellcheck: 'false', placeholder: '다른 브라우저에서 만든 진도 코드를 붙여 넣어요' })
    const importBtn = h('button', { class: 'btn btn-sm btn-primary', type: 'button' }, '📥 불러오기')
    const importMsg = h('div', { class: 'field-msg', role: 'status' })
    importBtn.addEventListener('click', () => {
      const code = importArea.value.trim()
      if (!code) {
        importMsg.className = 'field-msg'
        importMsg.textContent = '먼저 진도 코드를 붙여 넣어 주세요.'
        return
      }
      try {
        store.importCode(code)
        layout?.toast({ emoji: '📥', title: '진도를 불러왔어요', tone: 'ok' })
        render()
      } catch {
        importMsg.className = 'field-msg'
        importMsg.textContent = '코드를 읽지 못했어요. 처음부터 끝까지 빠짐없이 붙여 넣었는지 확인해 주세요.'
      }
    })
    // 브라우저가 저장 공간을 정리할 때 진도가 지워지지 않게 '오래 보관'을 부탁해요 (가능한 브라우저만)
    const persistMsg = h('p', { class: 'field-msg', role: 'status' })
    if (navigator.storage?.persist) {
      navigator.storage.persisted?.().then((already) => already || navigator.storage.persist()).then((ok) => {
        persistMsg.textContent = ok
          ? '✅ 이 브라우저에 진도를 오래 보관해 달라고 요청했고, 받아들여졌어요.'
          : 'ℹ️ 이 브라우저는 진도를 언제까지 보관할지 스스로 정해요. 가끔 진도 코드를 만들어 두면 안심이에요.'
      }).catch(() => {})
    }
    page.appendChild(section('🔁', '진도 옮기기 · 백업',
      h('p', {}, '다른 컴퓨터나 브라우저로 옮길 때 써요. 진도 코드에는 닉네임과 진도만 들어 있어요.'),
      h('p', {}, h('b', {}, 'Safari를 쓴다면: '), 'Safari는 7일 넘게 방문하지 않은 사이트의 저장 데이터를 지울 수 있어요. 일주일 넘게 쉬게 되면 그 전에 진도 코드를 만들어 메모 앱 등에 붙여 두세요.'),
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
    const resetBtn = h('button', { class: 'btn btn-danger', type: 'button' }, '🧹 처음부터 다시 하기')
    const confirmRow = h('div', { class: 'confirm-row', hidden: true },
      h('span', {}, '정말 모든 진도·배지·설정을 지울까요? 되돌릴 수 없어요.'),
      h('button', { class: 'btn btn-sm btn-danger-solid', type: 'button', onclick: () => {
        store.reset()
        // 놀이터 파일도 함께 지워요 (ui/playground.js 의 PLAYGROUND_KEY)
        try {
          localStorage.removeItem('learn-macbook.playground.v1')
        } catch {
          /* 저장소를 못 쓰는 브라우저 */
        }
        location.hash = '#/'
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
    const danger = section('🧹', '처음부터 다시 하기',
      h('p', {}, '이 브라우저에 저장된 진도를 모두 지우고 처음 화면(깜빡이 인사)부터 다시 시작해요. 지우기 전에 진도 코드를 만들어 두면 나중에 되살릴 수 있어요.'),
      h('div', { style: 'margin-top:12px' }, resetBtn),
      confirmRow,
    )
    danger.classList.add('danger-zone')
    page.appendChild(danger)

    page.appendChild(h('p', { class: 'soft small', style: 'margin-top:28px;text-align:center' },
      'learn-macbook은 MIT 라이선스 오픈소스예요. ',
      h('a', { href: href('map') }, '지도로 돌아가기'),
    ))
  }

  render()
  return () => off.forEach((fn) => fn())
}
