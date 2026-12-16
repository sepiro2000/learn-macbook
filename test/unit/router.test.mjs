import test from 'node:test'
import assert from 'node:assert/strict'
import { parseHash, href } from '../../site/js/core/router.js'

test('parseHash', () => {
  assert.deepEqual(parseHash(''), { name: 'map', params: [] })
  assert.deepEqual(parseHash('#/'), { name: 'map', params: [] })
  assert.deepEqual(parseHash('#/lesson/files-1/3'), { name: 'lesson', params: ['files-1', '3'] })
  assert.deepEqual(parseHash('#/parents'), { name: 'parents', params: [] })
})

test('href roundtrip', () => {
  assert.equal(href('map'), '#/')
  assert.equal(href('lesson', 'a b', 2), '#/lesson/a%20b/2')
  assert.deepEqual(parseHash(href('lesson', 'a b', 2)), { name: 'lesson', params: ['a b', '2'] })
})
