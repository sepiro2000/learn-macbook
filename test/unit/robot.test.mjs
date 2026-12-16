// robot 스텝 순수 로직 테스트 (widgets/robot.js) — DOM 없이
import test from 'node:test'
import assert from 'node:assert/strict'
import {
  simulate, validateRobotStep, validateProgram, countBlocks, programDepth, programText, nodeAt, turnLeft, turnRight, blockType,
} from '../../site/js/widgets/robot.js'

const line = { w: 5, h: 1, start: { x: 0, y: 0, dir: 'E' }, goal: { x: 3, y: 0 } }
const moves = (r) => r.path.filter((p) => p.act === 'forward').map((p) => [p.x, p.y])

test('돌기: 왼쪽/오른쪽은 보는 쪽만 90° 바꿔요', () => {
  assert.equal(turnLeft('N'), 'W')
  assert.equal(turnLeft('W'), 'S')
  assert.equal(turnRight('N'), 'E')
  assert.equal(turnRight('W'), 'N')
  // 아래를 보고 있을 때 로봇의 오른쪽은 화면의 왼쪽
  assert.equal(turnRight('S'), 'W')
  assert.equal(turnLeft('S'), 'E')
})

test('simulate: 앞으로 3번이면 깃발에 도착해요', () => {
  const r = simulate(line, ['forward', 'forward', 'forward'])
  assert.equal(r.ok, true)
  assert.equal(r.reason, 'goal')
  assert.deepEqual(moves(r), [[1, 0], [2, 0], [3, 0]])
  assert.deepEqual(r.end, { x: 3, y: 0, dir: 'E' })
  assert.equal(r.path[0].act, 'start')
})

test('simulate: 깃발에 닿으면 남은 블록은 실행하지 않아요', () => {
  const r = simulate(line, ['forward', 'forward', 'forward', 'forward', 'left'])
  assert.equal(r.ok, true)
  assert.equal(r.path.length, 4) // start + forward 3
})

test('simulate: 판 끝에 부딪히면 edge, 벽이면 wall', () => {
  const edge = simulate(line, ['left', 'forward'])
  assert.equal(edge.ok, false)
  assert.equal(edge.reason, 'edge')
  assert.equal(edge.at, '1')
  assert.deepEqual(edge.crash.to, [0, -1])
  const walled = { ...line, walls: [[2, 0]] }
  const wall = simulate(walled, ['forward', 'forward', 'forward'])
  assert.equal(wall.reason, 'wall')
  assert.equal(wall.at, '1')
  assert.deepEqual(wall.end, { x: 1, y: 0, dir: 'E' })
  assert.equal(wall.path.at(-1).act, 'crash')
})

test('simulate: 못 가면 short, 빈 프로그램은 empty', () => {
  assert.equal(simulate(line, ['forward']).reason, 'short')
  assert.equal(simulate(line, []).reason, 'empty')
  assert.equal(simulate(line, undefined).reason, 'empty')
})

test('simulate: 반복 블록과 열쇠(at)', () => {
  const r = simulate(line, [{ repeat: 3, body: ['forward'] }])
  assert.equal(r.ok, true)
  const loops = r.path.filter((p) => p.act === 'loop')
  assert.deepEqual(loops.map((p) => [p.n, p.of, p.at]), [[1, 3, '0'], [2, 3, '0'], [3, 3, '0']])
  assert.deepEqual(r.path.filter((p) => p.act === 'forward').map((p) => p.at), ['0.0', '0.0', '0.0'])
})

test('simulate: 만약 앞이 막혔다면 (벽·판 끝 모두 막힌 것)', () => {
  const corner = { w: 3, h: 3, start: { x: 0, y: 0, dir: 'E' }, goal: { x: 2, y: 2 } }
  const follow = [{ repeat: 6, body: [{ ifWall: ['right'], else: ['forward'] }] }]
  const r = simulate(corner, follow)
  assert.equal(r.ok, true)
  const checks = r.path.filter((p) => p.act === 'check')
  assert.equal(checks[0].wall, false)
  assert.equal(checks[2].wall, true) // (2,0)에서 오른쪽을 보면 판 끝
  assert.ok(r.path.some((p) => p.act === 'right' && p.at === '0.0.t0'))
  assert.ok(r.path.some((p) => p.act === 'forward' && p.at === '0.0.e0'))
  // else 가 없어도 돼요
  const r2 = simulate({ ...corner, walls: [[1, 0]] }, [{ ifWall: ['right'] }, 'forward'])
  assert.deepEqual(r2.end, { x: 0, y: 1, dir: 'S' })
})

test('simulate: 별을 모두 주워야 성공해요', () => {
  const g = { w: 4, h: 2, start: { x: 0, y: 0, dir: 'E' }, goal: { x: 3, y: 0 }, stars: [[1, 1]] }
  const straight = simulate(g, ['forward', 'forward', 'forward'])
  assert.equal(straight.ok, false)
  assert.equal(straight.reason, 'stars')
  assert.equal(straight.stars, 0)
  const around = simulate(g, ['right', 'forward', 'left', 'forward', 'forward', 'left', 'forward', 'right', 'forward'])
  assert.equal(around.ok, true)
  assert.equal(around.stars, 1)
  assert.ok(around.path.some((p) => p.star))
  // 별을 줍기 전에 깃발을 지나가도 멈추지 않아요
  const g2 = { w: 4, h: 1, start: { x: 0, y: 0, dir: 'E' }, goal: { x: 1, y: 0 }, stars: [[3, 0]] }
  const r = simulate(g2, ['forward', 'forward', 'forward', { repeat: 2, body: ['right'] }, 'forward', 'forward'])
  assert.equal(r.ok, true)
  assert.deepEqual(r.end, { x: 1, y: 0, dir: 'W' })
})

test('simulate: 너무 길면 limit', () => {
  const r = simulate({ w: 2, h: 2, start: { x: 0, y: 0, dir: 'E' }, goal: { x: 1, y: 1 } },
    [{ repeat: 10, body: [{ repeat: 10, body: [{ repeat: 10, body: ['left'] }] }] }], { maxActions: 200 })
  assert.equal(r.reason, 'limit')
})

test('countBlocks · programDepth · programText · nodeAt · blockType', () => {
  const p = ['forward', { repeat: 3, body: ['forward', 'right'] }, { ifWall: ['left'], else: ['forward'] }]
  assert.equal(countBlocks(p), 7)
  assert.equal(programDepth(p), 2)
  assert.equal(programDepth([{ repeat: 2, body: [{ ifWall: ['left'] }] }]), 3)
  assert.equal(programText(['forward', { repeat: 2, body: ['left'] }]), '앞으로 가기 → 2번 반복하기 { 왼쪽으로 돌기 }')
  assert.equal(nodeAt(p, '1.1'), 'right')
  assert.equal(nodeAt(p, '2.t0'), 'left')
  assert.equal(nodeAt(p, '2.e0'), 'forward')
  assert.equal(nodeAt(p, '9'), null)
  assert.equal(blockType({ repeat: 2, body: [] }), 'repeat')
  assert.equal(blockType({ ifWall: [] }), 'if-wall')
  assert.equal(blockType('jump'), null)
})

test('validateProgram: 모르는 블록, 허락 안 된 블록, 반복 횟수, 깊이', () => {
  assert.deepEqual(validateProgram(['forward', 'left']), [])
  assert.match(validateProgram(['jump']).join(), /모르는 블록/)
  assert.match(validateProgram([{ repeat: 2, body: ['forward'] }], { blocks: ['forward'] }).join(), /blocks\)에 없는 'repeat'/)
  assert.match(validateProgram([{ repeat: 1, body: ['forward'] }]).join(), /반복 횟수/)
  assert.match(validateProgram([{ repeat: 21, body: ['forward'] }]).join(), /반복 횟수/)
  assert.match(validateProgram([{ repeat: 2, body: [] }]).join(), /비어/)
  assert.match(validateProgram([{ ifWall: [], else: [] }]).join(), /비어/)
  const deep = [{ repeat: 2, body: [{ repeat: 2, body: [{ repeat: 2, body: [{ repeat: 2, body: ['forward'] }] }] }] }]
  assert.match(validateProgram(deep).join(), /깊이/)
  assert.match(validateProgram('forward').join(), /배열/)
})

const good = {
  type: 'robot',
  title: '로봇을 깃발로',
  grid: { w: 4, h: 3, walls: [[1, 1]], start: { x: 0, y: 2, dir: 'N' }, goal: { x: 2, y: 0 }, stars: [[0, 0]] },
  blocks: ['forward', 'left', 'right', 'repeat'],
  maxBlocks: 5,
  solution: [{ repeat: 2, body: ['forward'] }, 'right', 'forward', 'forward'],
  hint: ['먼저 위로 가요', '별을 줍고 오른쪽으로 돌아요'],
}

test('validateRobotStep: 올바른 스텝은 오류가 없어요', () => {
  assert.deepEqual(validateRobotStep(good), [])
})

test('validateRobotStep: 판·시작·깃발·벽·별 검사', () => {
  const v = (patch) => validateRobotStep({ ...good, grid: { ...good.grid, ...patch } }).join('\n')
  assert.match(v({ w: 1 }), /grid\.w/)
  assert.match(v({ h: 9 }), /grid\.h/)
  assert.match(v({ start: { x: 9, y: 0, dir: 'N' } }), /start/)
  assert.match(v({ start: { x: 0, y: 2, dir: 'up' } }), /start\.dir/)
  assert.match(v({ goal: { x: 1, y: 1 } }), /goal이 벽 위/)
  assert.match(v({ goal: { x: 0, y: 2 } }), /같은 칸/)
  assert.match(v({ walls: [[4, 0]] }), /판 밖/)
  assert.match(v({ walls: [[1, 1], [1, 1]] }), /두 번/)
  assert.match(v({ stars: [[0, 2]] }), /start 칸/)
  assert.match(v({ stars: [[1, 1]] }), /벽 위/)
  assert.match(validateRobotStep({ ...good, grid: undefined }).join(), /grid가 없어요/)
})

test('validateRobotStep: 정답이 깃발에 안 닿거나 maxBlocks를 넘으면 오류', () => {
  // 별 칸 (0,0)을 지나니까 이것도 정답이에요
  assert.deepEqual(validateRobotStep({ ...good, solution: ['forward', 'forward', 'right', 'forward', 'forward'] }), [])
  // 별을 안 줍고 깃발로 가면 오류
  assert.match(validateRobotStep({ ...good, grid: { ...good.grid, stars: [[3, 2]] } }).join(), /별을 다 줍지 못해요/)
  assert.match(validateRobotStep({ ...good, solution: ['forward', 'right', 'forward'] }).join(), /실행하면/)
  assert.match(validateRobotStep({ ...good, maxBlocks: 3 }).join(), /maxBlocks/)
  assert.match(validateRobotStep({ ...good, solution: ['forward', 'jump'] }).join(), /모르는 블록/)
  assert.match(validateRobotStep({ ...good, blocks: ['forward', 'left', 'right'] }).join(), /없는 'repeat'/)
  assert.match(validateRobotStep({ ...good, blocks: ['left', 'fly'] }).join(), /모르는 블록 'fly'/)
  assert.match(validateRobotStep({ ...good, blocks: [] }).join(), /blocks/)
  assert.match(validateRobotStep({ ...good, title: '' }).join(), /title/)
  assert.match(validateRobotStep({ ...good, hint: [''] }).join(), /hint/)
})

test('validateRobotStep: 처음 program은 이미 정답이면 안 돼요', () => {
  assert.deepEqual(validateRobotStep({ ...good, program: ['forward', 'forward', 'left', 'forward', 'forward'] }), [])
  assert.match(validateRobotStep({ ...good, program: good.solution }).join(), /이미 정답/)
  assert.match(validateRobotStep({ ...good, program: [] }).join(), /비어/)
  assert.match(validateRobotStep({ ...good, program: ['forward', 'forward', 'forward', 'forward', 'forward', 'forward'] }).join(), /maxBlocks/)
})
