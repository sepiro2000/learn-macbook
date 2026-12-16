import test from 'node:test'
import assert from 'node:assert/strict'
import { UNITS, allQuizSteps, findLesson, withParent, unitStats } from '../../site/js/content/index.js'
import { createStore, memoryStorage, STORAGE_KEY } from '../../site/js/core/store.js'
import { findNextLesson } from '../../site/js/ui/map.js'
import { reviewItems, reviewChoices } from '../../site/js/ui/review.js'
import { HEART, COLUMNS, ROWS } from '../../site/js/core/bitmap.js'
import { narrationFor, stripHtml } from '../../site/js/core/speech.js'

const create = (data = null) => createStore({ storage: memoryStorage({ [STORAGE_KEY]: JSON.stringify(data) }) })

test('읽어 주기는 단축키와 경로 기호를 발음하고 HTML 태그를 구별한다', () => {
  for (const lesson of UNITS.flatMap(u => u.lessons)) {
    for (const step of lesson.steps.filter(s => s.type === 'story')) {
      const text = narrationFor(step)
      assert.ok(text.length > 0, lesson.id)
      assert.doesNotMatch(text, /\{name\}|[⌘⌥⌃⇧]|undefined|<\/?\w+>/, lesson.id)
      assert.equal(stripHtml(text), text, lesson.id)
    }
  }
  const text = narrationFor({
    title: '{name}, 경로와 단축키',
    body: '<p><code>../..</code></p><p><kbd>⌘</kbd> + <kbd>C</kbd></p>',
    tip: '<code>&gt;&gt;</code>와 <code>&lt;/h1&gt;</code>',
  })
  assert.match(text, /탐험가, 경로와 단축키/)
  assert.match(text, /점 두 개 슬래시 점 두 개/)
  assert.match(text, /커맨드 플러스 C/)
  assert.match(text, /꺾쇠 두 개와 h1 닫는 태그/)
})

test('픽셀 그림은 72칸의 0과 1만 저장하며 진도 코드에 함께 들어간다', () => {
  const first = create()
  const second = create()
  const pixels = HEART.join('')
  assert.equal(COLUMNS * ROWS, 72)
  assert.equal(first.profile.pixelIcon, null)
  for (const malformed of ['0'.repeat(72), '1', 'A'.repeat(72), ['1'], 1]) {
    first.setProfile({ pixelIcon: malformed })
    assert.equal(first.profile.pixelIcon, null)
  }
  first.setProfile({ pixelIcon: pixels })
  first.setProfile({ nickname: '오후' })
  second.importCode(first.exportCode())
  assert.equal(second.profile.pixelIcon, pixels)
  assert.equal(second.profile.nickname, '오후')
  second.reset()
  assert.equal(second.profile.pixelIcon, null)
})

test('새 학습자는 맥북 첫걸음과 디지털 안전에 진입하고, 마지막으로 고른 주제를 이어간다', () => {
  const store = create()
  assert.deepEqual(UNITS.filter((u, i) => store.isUnlocked(UNITS, i)).map(u => u.id), ['mac', 'safety'])
  assert.equal(findNextLesson(store, UNITS).lesson.id, 'mac-1-tour')
  store.setPosition('safe-1-password', 2)
  assert.equal(findNextLesson(store, UNITS).lesson.id, 'safe-1-password')
  store.completeLesson('safe-1-password')
  assert.equal(findNextLesson(store, UNITS).lesson.id, 'safe-2-phishing')
  const unit = findLesson('safe-1-password').unit
  assert.equal(unitStats(unit, store).done, 1)
  assert.ok(withParent(unit.lessons[0]))
  for (const u of UNITS) {
    assert.ok(u.challenge?.length)
    for (const lesson of u.lessons) store.completeLesson(lesson.id)
  }
  assert.equal(findNextLesson(store, UNITS), null)
})

test('v1 진도에 설정이 빠져 있어도 기본값을 쓰며, 완주한 레슨과 XP를 유지한다', () => {
  const old = create({ version: 1, xp: 812, settings: { sound: false }, lessons: { 'files-1-what': { done: true, stars: 2 } } })
  const copy = create()
  copy.importCode(old.exportCode())
  assert.ok(copy.isLessonDone('files-1-what'))
  assert.equal(copy.settings.sound, false)
  assert.equal(copy.settings.listView, false)
  assert.equal(copy.state.xp, 812)
  assert.equal(copy.state.lastLesson, null)
  const before = copy.state
  assert.throws(() => copy.importCode(Buffer.from('{"version":1}').toString('base64')))
  assert.deepEqual(copy.state, before)
})

test('유효한 퀴즈를 먼저 추려 오답 우선, 오래된 문제 우선으로 복습한다', () => {
  const store = create()
  for (const key of ['no-lesson#1', 'gone#9', 'mac-1-tour#0']) store.recordAnswer(key, false, false)
  store.recordAnswer('mac-1-tour#2', true, true)
  store.recordAnswer('mac-1-tour#5', false, false)
  const keys = reviewItems(store).map(x => x.key)
  assert.deepEqual(keys, ['mac-1-tour#5', 'mac-1-tour#2'])
})

test('복습에서 힌트와 해설을 제공하고 보기 순서를 바꿔도 정답과 코드 표시가 보존된다', () => {
  for (const { key, step } of allQuizSteps()) {
    assert.ok(step.hint?.trim() && step.explain?.trim(), key)
    const before = structuredClone(step)
    if (step.kind !== 'choice' || step.fixedOrder) {
      assert.equal(reviewChoices(step, 1), step)
      continue
    }
    const positions = new Set()
    for (let round = 0; round < step.choices.length; round++) {
      const copy = reviewChoices(step, round)
      positions.add(copy.answer)
      assert.notEqual(copy.answer, step.answer, key)
      assert.equal(copy.choices[copy.answer], step.choices[step.answer], key)
      assert.deepEqual([...copy.choices].sort(), [...step.choices].sort(), key)
      if (Array.isArray(step.code)) {
        copy.choices.forEach((choice, i) => assert.equal(copy.code[i], step.code[step.choices.indexOf(choice)], key))
      }
    }
    assert.equal(positions.size, step.choices.length - 1, key)
    assert.deepEqual(step, before, key)
  }
})

test('실제 터미널은 보호자와 함께 사용하며 파일에 쓰기 전에 위치를 확인한다', () => {
  for (const unit of UNITS) {
    for (const lesson of unit.lessons) {
      for (const step of lesson.steps) {
        if (step.type !== 'real' || !step.typeIt?.length || (step.typeItIn && step.typeItIn !== 'terminal')) continue
        assert.ok(lesson.pair || step.pair, lesson.id)
        assert.equal(step.copy?.length ?? 0, 0)
        for (const [i, line] of step.typeIt.entries()) {
          assert.doesNotMatch(line, /^(rm|rmdir|sudo|mv|cp)\b/)
          if (!line.startsWith('echo ')) continue
          assert.match(line, / >> /)
          const pwd = step.typeIt.indexOf('pwd')
          assert.ok(step.checkAfter?.pwd && pwd >= 0 && pwd < i)
          assert.match(step.typeIt[pwd - 1], /^cd ~\/practice\//)
        }
      }
    }
  }
})

test('저장 공간이 가득 차도 기존 기록을 읽고, 새 기록은 백업 코드로 내보낸다', () => {
  const storage = memoryStorage({ [STORAGE_KEY]: '{"version":1,"xp":50}' })
  const store = createStore({ storage })
  const changes = []
  store.on('storage', ok => changes.push(ok))
  const save = storage.setItem
  storage.setItem = () => { throw new Error('no space') }
  store.addXp(5)
  store.addXp(5)
  assert.equal(store.canSave, false)
  const recovered = create()
  recovered.importCode(store.exportCode())
  assert.equal(recovered.level().xp, 60)
  storage.setItem = save
  store.setSetting('listView', true)
  assert.deepEqual(changes, [false, true])
  assert.equal(createStore({ storage }).level().xp, 60)
})
