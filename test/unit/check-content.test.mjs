// scripts/check-content.mjs 의 Finder 시뮬레이터가 widgets/finder-sim.js perform 과 같은 동작을 내는지,
// 그리고 렌더러가 안 쓰는 스텝 키를 경고하는지 확인해요.
import test from 'node:test'
import assert from 'node:assert/strict'
import { finderApply, finderStart, runFinderStep, checkKeys, warnings, errors } from '../../scripts/check-content.mjs'
import { createVfs } from '../../site/js/terminal/presets.js'
import { did, exists, all } from '../../site/js/content/checks.js'

function setup(spec = 'home-basic', cwd = '~') {
  const vfs = createVfs(spec, { username: 'me' })
  return { vfs, state: finderStart(vfs, cwd) }
}

test('finder sim: info returns { op:"info", path } and selects the item in this folder', () => {
  const { vfs, state } = setup('home-basic', '~/Pictures')
  const a = finderApply(vfs, state, { op: 'info', path: '~/Pictures/바다.jpg' })
  assert.deepEqual(a, { op: 'info', path: '/Users/me/Pictures/바다.jpg' })
  assert.equal(state.selection, '/Users/me/Pictures/바다.jpg')
  assert.throws(() => finderApply(vfs, state, { op: 'info', path: '~/없음.txt' }))
})

test('finder sim: copy with `to` copies under the same name; without it (or same folder) it duplicates', () => {
  const { vfs, state } = setup('home-basic', '~/Desktop')
  const a = finderApply(vfs, state, { op: 'copy', path: '~/Desktop/할일.txt', to: '~/Documents' })
  assert.deepEqual(a, { op: 'copy', path: '/Users/me/Desktop/할일.txt', to: '/Users/me/Documents', name: '할일.txt' })
  assert.ok(vfs.exists('/Users/me/Documents/할일.txt', 'file'))
  assert.ok(vfs.exists('/Users/me/Desktop/할일.txt', 'file'), 'the original stays')
  assert.throws(() => finderApply(vfs, state, { op: 'copy', path: '~/Desktop/할일.txt', to: '~/Documents' }), /이미/)
  assert.throws(() => finderApply(vfs, state, { op: 'copy', path: '~/Desktop/할일.txt', to: '~/.Trash' }))
  const dup = finderApply(vfs, state, { op: 'copy', path: '~/Desktop/할일.txt', to: '~/Desktop' })
  assert.deepEqual(dup, { op: 'duplicate', path: '/Users/me/Desktop/할일.txt', name: '할일 복사본.txt' })
  const dup2 = finderApply(vfs, state, { op: 'duplicate', path: '~/Desktop/할일.txt' })
  assert.equal(dup2.name, '할일 복사본 2.txt')
  assert.equal(state.selection, '/Users/me/Desktop/할일 복사본 2.txt')
})

test('finder sim: matches finder-sim details (rename to same name is silent, back reselects, showHidden toggles)', () => {
  const { vfs, state } = setup()
  assert.equal(finderApply(vfs, state, { op: 'rename', path: '~/Desktop/할일.txt', to: '할일.txt' }), null)
  finderApply(vfs, state, { op: 'open', path: '~/Desktop' })
  assert.deepEqual(finderApply(vfs, state, { op: 'back' }), { op: 'open', path: '/Users/me', via: 'back' })
  assert.equal(state.selection, '/Users/me/Desktop')
  assert.deepEqual(finderApply(vfs, state, { op: 'showHidden' }), { op: 'showHidden', value: true })
  assert.deepEqual(finderApply(vfs, state, { op: 'showHidden' }), { op: 'showHidden', value: false })
  assert.throws(() => finderApply(vfs, state, { op: 'newFolder', in: '~/.Trash' }))
  assert.deepEqual(finderApply(vfs, state, { op: 'newFolder' }), { op: 'newFolder', in: '/Users/me', name: '무제 폴더' })
  assert.equal(finderApply(vfs, state, { op: 'newFolder' }).name, '무제 폴더 2')
})

test('finder sim: one action that also finishes the next task passes both (like ui/steps/finder.js)', () => {
  const before = errors.length
  runFinderStep('test', {
    type: 'finder', fs: 'home-basic', cwd: '~',
    tasks: [
      { goal: 'a', check: did('copy', { to: '~/Documents' }), solution: [{ op: 'copy', path: '~/Desktop/할일.txt', to: '~/Documents' }] },
      // 같은 동작으로 이미 통과해요. 이 solution 을 또 실행하면 '이미 있어요'로 실패하니, 실행하지 않아야 해요.
      { goal: 'b', check: all(exists('~/Documents/할일.txt', 'file')), solution: [{ op: 'copy', path: '~/Desktop/할일.txt', to: '~/Documents' }] },
      { goal: 'c', check: did('info'), solution: [{ op: 'info', path: '~/Documents/할일.txt' }] },
    ],
  })
  assert.deepEqual(errors.slice(before), [])
})

test('checkKeys: warns about step and task keys the renderer ignores', () => {
  const before = warnings.length
  checkKeys('s1', { type: 'terminal', title: 't', fs: 'home-basic', showHidden: true, tasks: [{ goal: 'g', check: () => true, solution: ['ls'] }] })
  checkKeys('s2', { type: 'real', title: 't', steps: [], checklist: [], tip: '지원돼요' })
  assert.equal(warnings.length, before, 'known keys do not warn')
  checkKeys('s3', { type: 'terminal', title: 't', art: 'x', tip: 'y', tasks: [{ goal: 'g', check: () => true, solution: ['ls'], explain: 'z' }] })
  const added = warnings.slice(before)
  assert.equal(added.length, 2)
  assert.match(added[0], /'art', 'tip'/)
  assert.match(added[1], /'explain'/)
})
