// 화면 도우미의 순수 함수 테스트 (DOM 없이): Finder 이름표 줄 바꿈 자리, 여러 줄 명령 기록, real 스텝 typeItIn, 퀴즈 그림 비율
import test from 'node:test'
import assert from 'node:assert/strict'
import { labelBreaks } from '../../site/js/widgets/fs-view.js'
import { toInputLine, fromInputLine } from '../../site/js/widgets/term-view.js'
import { typeTarget } from '../../site/js/ui/steps/real.js'
import { artAspect } from '../../site/js/ui/steps/quiz.js'

test('labelBreaks: 확장자 앞, _ · - 뒤에서 나눠요 (글자는 그대로)', () => {
  assert.deepEqual(labelBreaks('좋아하는노래.mp3'), ['좋아하는노래', '.mp3'])
  assert.deepEqual(labelBreaks('my_cool-file.txt'), ['my_', 'cool-', 'file', '.txt'])
  for (const name of ['좋아하는노래.mp3', 'my_cool-file.txt', 'a b.tar.gz', '숙제 2.txt']) {
    assert.equal(labelBreaks(name).join(''), name, `${name}: 조각을 이으면 원래 이름`)
  }
})

test('labelBreaks: 점 파일·확장자 없는 이름은 나누지 않아요', () => {
  assert.deepEqual(labelBreaks('.secret'), ['.secret'])
  assert.deepEqual(labelBreaks('사진'), ['사진'])
  assert.deepEqual(labelBreaks(''), [''])
})

test('toInputLine · fromInputLine: 여러 줄 명령을 한 줄로 보였다가 그대로 되돌려요', () => {
  const cmd = 'echo "x\ny"'
  const line = toInputLine(cmd)
  assert.ok(!line.includes('\n'), '입력 칸에는 줄 바꿈이 없어요')
  assert.ok(line.includes('⏎'))
  assert.equal(fromInputLine(line), cmd)
  assert.equal(fromInputLine(toInputLine('ls')), 'ls')
  assert.equal(toInputLine(null), '')
})

test('typeTarget: 기본은 터미널, 그 밖에는 이름표', () => {
  assert.deepEqual(typeTarget(), { terminal: true, label: '터미널' })
  assert.deepEqual(typeTarget('terminal'), { terminal: true, label: '터미널' })
  assert.deepEqual(typeTarget('터미널'), { terminal: true, label: '터미널' })
  assert.equal(typeTarget('finder').terminal, false)
  assert.equal(typeTarget('finder').label, 'Finder')
  assert.deepEqual(typeTarget('메모 앱'), { terminal: false, label: '메모 앱' })
})

test('artAspect: viewBox(없으면 width/height)로 가로:세로 비율, 모르면 1.6', () => {
  assert.equal(artAspect('<svg viewBox="0 0 640 320"></svg>'), 2)
  assert.equal(artAspect('<svg width="300" height="200"></svg>'), 1.5)
  assert.equal(artAspect(''), 1.6)
  assert.equal(artAspect('<svg viewBox="0 0 0 0"></svg>'), 1.6)
})
