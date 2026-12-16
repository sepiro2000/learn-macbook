// 스텝 렌더러의 순수 도우미 + 공용 그림 옵션 테스트 (DOM 없이)
import test from 'node:test'
import assert from 'node:assert/strict'
import { looksLikeCode, choiceLayout, orderCodeFlags, CASE_TIP, INPUT_SOURCE_TIP } from '../../site/js/ui/steps/quiz.js'
import { verifyText } from '../../site/js/ui/steps/real.js'
import { art } from '../../site/js/art/index.js'
import { finderWindow } from '../../site/js/art/kit.js'

// ───────── quiz ─────────

test('looksLikeCode: 명령·경로·옵션·터미널 출력만 코드 글꼴', () => {
  for (const c of ['ls -a', 'cd 내 폴더', 'mkdir 내 게임', 'pwd', '~/Documents', '/Users/me', './a.txt', '-a', 'hello.txt', '*.png', '<code>ls</code>', 'zsh: command not found: sl', 'cd 바다', 'say 안녕하세요', 'echo 숙제하기 &gt; 할일.txt']) {
    assert.equal(looksLikeCode(c), true, c)
  }
  for (const c of ['me (홈 폴더)', 'return 키가 고장 났어요', 'command + C', 'Desktop', '홈 폴더 (me)', '스페이스 바', 'return', 'q', 'ls 명령을 써요', '숙제.txt', '']) {
    assert.equal(looksLikeCode(c), false, c)
  }
})

test('orderCodeFlags: 순서 퀴즈는 보기마다 코드 글꼴을 정하고, 사람 말 보기는 그대로', () => {
  // 명령이 절반 넘어도 긴 한국어 문장은 코드 글꼴이 아니에요
  assert.deepEqual(orderCodeFlags({ choices: ['rm 낙서.txt', 'ls', '지울 이름이 맞는지 두 번 확인하기'] }), [true, true, false])
  // 경로 조각은 절반 이상이 코드면 짧은 한글 조각('학교/')도 코드 글꼴로 맞춰요
  assert.deepEqual(orderCodeFlags({ choices: ['학교/', 'me/', '/', '시간표.png', 'Documents/', 'Users/'] }), [true, true, true, true, true, true])
  // 코드가 절반이 안 되면 코드인 보기만
  assert.deepEqual(orderCodeFlags({ choices: ['동굴/', '/', '보물상자/', '금화.png', '보물섬/'] }), [false, true, false, false, false])
  // step.code: true/false 는 모두, 배열은 보기마다(null 은 자동)
  assert.deepEqual(orderCodeFlags({ choices: ['ls', '보기'], code: false }), [false, false])
  assert.deepEqual(orderCodeFlags({ choices: ['ls', '보기'], code: true }), [true, true])
  assert.deepEqual(orderCodeFlags({ choices: ['ls', 'cd 바다', '~/학교'], code: [null, false, null] }), [true, false, true])
})

test('choiceLayout: 3개는 아주 짧을 때만 늘 3칸, 조금 짧으면 넓은 화면에서만 3칸', () => {
  assert.equal(choiceLayout(['ls', 'cd', 'pwd']), 'cols-3')
  assert.equal(choiceLayout(['미리보기', '텍스트 편집기', '음악']), 'cols-3-wide')
  assert.equal(choiceLayout(['Mission Control', '앱 전환기', 'Spotlight']), 'cols-3-wide') // 영문은 좁게 쳐요
  assert.equal(choiceLayout(['화면 전체를 찍어서 저장해요', '창만 찍어요', '안 찍혀요']), 'is-list')
  assert.equal(choiceLayout(['스크린샷이에요', '메모', '사진']), 'is-list') // 7자 낱말은 3칸에서 쪼개질 수 있어요
  assert.equal(choiceLayout(['화면을 반으로 나눠서 보여 줘요', '창이 닫혀요', '앱이 끝나요']), 'is-list')
  assert.equal(choiceLayout(['맞아요', '아니에요']), 'cols-2')
  assert.equal(choiceLayout(['a', 'b', 'c', 'd']), 'cols-2')
  assert.equal(choiceLayout(['a', 'b', 'c', 'd', 'e']), 'is-list')
  assert.equal(choiceLayout(['짧아요', '이 보기는 스물두 글자보다 훨씬 더 길어서 한 줄에 하나']), 'is-list')
  // 2·4개: 띄어쓰기 없는 긴 낱말은 좁은 2칸(720px)에서 쪼개지니 넓은 화면에서만 2칸 (/ 가 든 경로는 / 에서 줄이 바뀌어 괜찮아요)
  assert.equal(choiceLayout(['games 폴더', 'puzzle 폴더', 'www.example.com 폴더', 'https 폴더']), 'cols-2-wide')
  assert.equal(choiceLayout(['/Users/me/Pictures', '/Users/me', '/Users/me/Music', '~/Pictures']), 'cols-2')
  assert.equal(choiceLayout(['스크린샷이에요', '메모']), 'cols-2')
  assert.equal(choiceLayout(['supercalifragilisticexpialidocious', '아니요']), 'is-list')
})

test('입력 퀴즈 안내 문구: 사이트 표준 한/영 문구 + 정확한 대소문자 설명', () => {
  assert.match(INPUT_SOURCE_TIP, /caps lock<\/kbd> 키를 짧게 눌러 한\/영을 바꿔요/)
  assert.match(INPUT_SOURCE_TIP, /control<\/kbd> \+ <kbd>스페이스 바/)
  assert.match(INPUT_SOURCE_TIP, /메뉴 막대의 A\/한 표시로 확인해요/)
  assert.doesNotMatch(CASE_TIP, /다른 글자로 봐요/)
  assert.match(CASE_TIP, /명령 이름과 옵션/)
  assert.match(CASE_TIP, /파일·폴더 이름은 대부분 같게/)
})

// ───────── real ─────────

test('verifyText: 아무 줄이나 맞으면 통과, 잘못된 정규식은 실패', () => {
  assert.equal(verifyText('^/Users/[^/]+$', 'Last login\n  /Users/jiwoo  \n'), true)
  assert.equal(verifyText('^/Users/[^/]+$', '/Users/jiwoo/Desktop'), false)
  assert.equal(verifyText('(', 'x'), false)
})

// ───────── art ─────────

const PLUS = 'M12 5V19 M5 12H19' // kit 'plus' 글리프

test('keyboard 그림: 조합일 때만 이름표를 + 로 이어요', () => {
  assert.ok(art({ name: 'keyboard', opts: { highlight: ['cmd', 'c'] } }).includes(PLUS), '⌘C는 조합')
  assert.ok(art({ name: 'keyboard', opts: { highlight: ['control', 'space'] } }).includes(PLUS), 'control+스페이스 바는 조합')
  assert.ok(!art({ name: 'keyboard', opts: { highlight: ['fn', 'control', 'option', 'cmd', 'shift'] } }).includes(PLUS), '조합 키만 여럿이면 따로')
  assert.ok(!art({ name: 'keyboard', opts: { highlight: ['return', 'delete', 'esc', 'tab'] } }).includes(PLUS), '따로 강조한 키들')
  assert.ok(!art({ name: 'keyboard', opts: { highlight: ['capslock', 'control', 'space'] } }).includes(PLUS), 'caps lock 또는 control+스페이스 바')
  assert.ok(art({ name: 'keyboard', opts: { highlight: ['return', 'delete'], combo: true } }).includes(PLUS), 'combo:true면 늘 +')
  assert.ok(!art({ name: 'keyboard', opts: { highlight: ['cmd', 'c'], combo: false } }).includes(PLUS), 'combo:false면 + 없음')
})

test('keyboard 그림: caps lock 이름표는 ⇪(막대 있는 화살표), 불빛은 평소 꺼져 있어요', () => {
  const s = art({ name: 'keyboard', opts: { highlight: ['capslock'] } })
  assert.match(s, /M8\.5 18H15\.5V21H8\.5Z/, 'caps lock 글리프 아래 막대')
  const off = art({ name: 'keyboard', opts: {} })
  const on = art({ name: 'keyboard', opts: { capsOn: true } })
  assert.notEqual(off, on)
  assert.match(on, /#28C840|#2[0-9A-F]{5}/i)
})

test('macbook / desktop: labels:false면 강조한 곳 이름표도 숨겨요 (안 주면 예전처럼 보여요)', () => {
  assert.match(art({ name: 'macbook', opts: { highlight: 'touchid' } }), /Touch ID \(전원\)/)
  const hidden = art({ name: 'macbook', opts: { highlight: 'touchid', labels: false } })
  assert.doesNotMatch(hidden, /Touch ID/)
  assert.match(art({ name: 'macbook', opts: { highlight: 'port-left' } }), /USB-C/)
  assert.doesNotMatch(art({ name: 'macbook', opts: { highlight: 'port-left', labels: false } }), /USB-C|충전/, '돋보기 속 단자 이름도 숨겨요')
  assert.match(art({ name: 'desktop', opts: { highlight: 'dock' } }), />Dock</)
  assert.doesNotMatch(art({ name: 'desktop', opts: { highlight: 'dock', labels: false } }), /Dock/)
})

test('combo 그림: 폭을 내용에 맞춰 줄이고, 화살표 키는 이름과 함께', () => {
  const w = (s) => Number(/viewBox="0 0 ([\d.]+) /.exec(s)[1])
  assert.ok(w(art({ name: 'combo', opts: { keys: ['⌘', 'C'] } })) < 500)
  assert.equal(w(art({ name: 'combo', opts: { keys: ['⌘', 'C'], wide: true } })), 640)
  assert.ok(w(art({ name: 'combo', opts: { keys: ['⌥', '⌘', 'esc'], caption: '강제 종료' } })) <= 640)
  const arrows = art({ name: 'combo', opts: { keys: ['fn', 'control', '←'] } })
  assert.match(arrows, /왼쪽/)
  assert.match(arrows, /M19 12H5 M11 6L5 12L11 18/, '세모 대신 화살표 글리프')
})

test('finderWindow({ sidebar:false }): ‹ › 와 제목이 창 버튼과 겹치지 않아요', () => {
  const s = finderWindow({ x: 0, y: 0, w: 400, h: 240, title: '데스크탑', sidebar: false, items: [{ name: '숙제.txt' }] })
  const lightsRight = 18 + 2 * 19.5 + 6.5
  const chevronX = Number(/translate\(([\d.]+) [\d.]+\) scale\([\d.]+\)" color="[^"]+" fill="none" stroke="[^"]+" stroke-width="2.6"/.exec(s)[1])
  assert.ok(chevronX > lightsRight, `chevron ${chevronX} > lights ${lightsRight}`)
})
