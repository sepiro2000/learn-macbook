import test from 'node:test'
import assert from 'node:assert/strict'
import { createStore, memoryStorage, XP, LEVELS, STORAGE_KEY } from '../../site/js/core/store.js'

const DAY = 86400000
function make(t0 = Date.UTC(2026, 11, 13, 3)) {
  let t = t0
  const storage = memoryStorage()
  const store = createStore({ storage, now: () => t })
  return { store, storage, tick: (ms) => (t += ms) }
}

test('fresh profile and username validation', () => {
  const { store } = make()
  assert.equal(store.hasProfile(), false)
  store.setProfile({ nickname: '  지우  ', username: 'Jiwoo' })
  assert.equal(store.profile.nickname, '지우')
  assert.equal(store.profile.username, 'jiwoo')
  store.setProfile({ username: '한글안돼' })
  assert.equal(store.profile.username, 'jiwoo')
})

test('step XP is awarded once per step', () => {
  const { store } = make()
  assert.equal(store.stepDone('l1', 0, { xp: XP.story }), XP.story)
  assert.equal(store.stepDone('l1', 0, { xp: XP.story }), 0)
  assert.equal(store.state.xp, XP.story)
  assert.equal(store.lessonState('l1').step, 1)
})

test('completeLesson gives bonus once and keeps best stars', () => {
  const { store } = make()
  assert.equal(store.completeLesson('l1', { stars: 2 }), true)
  assert.equal(store.completeLesson('l1', { stars: 1 }), false)
  assert.equal(store.lessonState('l1').stars, 2)
  assert.equal(store.state.xp, XP.lesson)
})

test('unlock rules', () => {
  const { store } = make()
  const units = [
    { id: 'a', lessons: [{ id: 'a1' }, { id: 'a2' }] },
    { id: 'b', lessons: [{ id: 'b1' }] },
  ]
  assert.equal(store.isUnlocked(units, 0, 0), true)
  assert.equal(store.isUnlocked(units, 0, 1), false)
  store.completeLesson('a1')
  assert.equal(store.isUnlocked(units, 0, 1), true)
  assert.equal(store.isUnlocked(units, 1, 0), false)
  store.completeLesson('a2')
  assert.equal(store.isUnlocked(units, 1, 0), true)
  store.reset()
  store.setSetting('unlockAll', true)
  assert.equal(store.isUnlocked(units, 1, 0), true)
})

test('levels and level-up event', () => {
  const { store } = make()
  let ups = 0
  store.on('levelup', () => ups++)
  store.addXp(LEVELS[1].xp)
  assert.equal(store.level().level, 2)
  assert.equal(ups, 1)
})

test('badges award XP once', () => {
  const { store } = make()
  assert.equal(store.awardBadge('x'), true)
  assert.equal(store.awardBadge('x'), false)
  assert.equal(store.state.xp, XP.unit)
})

test('streak counts consecutive days and resets after a gap', () => {
  const { store, tick } = make()
  store.addXp(1)
  assert.equal(store.streak(), 1)
  tick(DAY)
  store.addXp(1)
  assert.equal(store.streak(), 2)
  tick(3 * DAY)
  assert.equal(store.streak(), 0)
  store.addXp(1)
  assert.equal(store.streak(), 1)
})

test('review queue puts missed questions first', () => {
  const { store, tick } = make()
  store.recordAnswer('q1', true, true)
  tick(1000)
  store.recordAnswer('q2', true, false)
  assert.deepEqual(store.reviewQueue(), ['q2', 'q1'])
})

test('export/import roundtrip with Korean text, and corrupt storage recovers', () => {
  const { store } = make()
  store.setProfile({ nickname: '깜빡이친구' })
  store.addXp(42)
  const code = store.exportCode()
  const other = make().store
  other.importCode(code)
  assert.equal(other.profile.nickname, '깜빡이친구')
  assert.equal(other.state.xp, 42)
  assert.throws(() => other.importCode('not-base64!!'))

  const broken = createStore({ storage: memoryStorage({ [STORAGE_KEY]: '{oops' }) })
  assert.equal(broken.state.xp, 0)
})
