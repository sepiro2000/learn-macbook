// 로봇 길 찾기 — 순수 로직(DOM 없음, node에서 import 해도 돼요).
// 화면(블록 편집기 + 판 애니메이션)은 ui/steps/robot.js, 그림 부품은 art/u9.js 가 맡아요.
//
// ───────────────────────── robot 스텝 명세 ─────────────────────────
//
//   { type: 'robot',
//     title, body?, say?, mood?,
//     grid: {
//       w, h,                         // 칸 수 (가로 2~9, 세로 1~7). 왼쪽 위 칸이 (0,0), x는 오른쪽, y는 아래로 커져요
//       walls?: [[x, y], …],          // 벽 칸
//       start: { x, y, dir },         // dir: 'N'(위쪽) | 'E'(오른쪽) | 'S'(아래쪽) | 'W'(왼쪽) — 화면 기준 방향
//       goal: { x, y },               // 깃발 칸
//       stars?: [[x, y], …],          // 별: 모두 주운 다음 깃발에 가야 성공
//     },
//     blocks: ['forward', 'left', 'right', 'repeat', 'if-wall'],   // 블록 상자에 보일 블록 (이 순서대로)
//     maxBlocks?: n,                  // 블록을 n개까지만 쓸 수 있어요 (반복·조건 블록도 1개, 안에 든 블록도 하나씩 세요)
//     solution: Program,              // 정답 예시 (검사기가 실제로 돌려서 깃발에 닿는지, maxBlocks 안인지 확인)
//     program?: Program,              // 처음부터 들어 있는 프로그램 (버그 고치기 문제). 이미 정답이면 안 돼요
//     hint?: string | string[],       // 단계별 힌트(HTML). 마지막 단계에는 solution 을 블록으로 보여 줘요
//     explain?: string,               // 성공한 뒤 보여 줄 풀이(HTML)
//   }
//
//   Program = Block[]
//   Block   = 'forward' | 'left' | 'right'
//           | { repeat: n (2~20), body: Program }
//           | { ifWall: Program, else?: Program }      // "만약 앞이 막혔다면 … 아니면 …"
//
//   규칙
//   - 'forward'는 보고 있는 쪽으로 한 칸. 앞이 벽이거나 판 밖이면 '쿵!' 하고 그 자리에서 멈춰요(실패).
//   - 'left'/'right'는 제자리에서 몸만 90° 돌아요 (로봇이 보는 쪽 기준).
//   - ifWall은 바로 앞 칸이 벽이거나 판 밖이면 '막혔다'고 봐요.
//   - 별을 모두 주운 채 깃발 칸에 닿는 순간 성공하고 멈춰요(남은 블록은 실행하지 않아요).
//   - 프로그램이 끝났는데 깃발에 못 갔으면 실패('short'), 깃발에 왔지만 별이 남았으면 실패('stars').
//
//   렌더러 결과: 성공하면 ctx.complete({ tasks: 1 }). 자동 테스트는 el.__lmTest.solve() 로 solution 을 넣고 바로 실행해요.
//
// ───────────────────────── 내보내는 것 ─────────────────────────
//   simulate(grid, program) → { ok, reason, path, stars, starsTotal, end, at?, crash? }
//   validateRobotStep(step) → string[]   (오류 문장들, 없으면 [])
//   validateProgram(program, { blocks }) → string[]
//   countBlocks(program) · programDepth(program) · programText(program) · normalizeGrid(grid)
//   DIRS · DIR_KO · DIR_ARROW · BLOCK_TYPES · BLOCK_META · turnLeft · turnRight · REPEAT_MIN · REPEAT_MAX

export const DIRS = Object.freeze(['N', 'E', 'S', 'W'])
const DELTA = Object.freeze({ N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] })
/** 화면 기준 방향 이름 */
export const DIR_KO = Object.freeze({ N: '위쪽', E: '오른쪽', S: '아래쪽', W: '왼쪽' })
export const DIR_ARROW = Object.freeze({ N: '↑', E: '→', S: '↓', W: '←' })
/** 방향 → 각도(위쪽 0°, 시계 방향) */
export const DIR_DEG = Object.freeze({ N: 0, E: 90, S: 180, W: 270 })

export const BLOCK_TYPES = Object.freeze(['forward', 'left', 'right', 'repeat', 'if-wall'])
export const REPEAT_MIN = 2
export const REPEAT_MAX = 20 // 마지막 미로처럼 ‘만약 블록 + 반복’으로 풀면 13번쯤 필요해요
export const MAX_DEPTH = 3 // 맨 바깥 = 1. 반복 안의 조건 안의 블록까지(3층)
export const GRID_LIMITS = Object.freeze({ wMin: 2, wMax: 9, hMin: 1, hMax: 7 })

/**
 * 블록 이름표와 색 (편집기와 그림이 함께 써요). 글자는 흰색이라 배경은 조금 진하게 골랐어요(대비 4:1 안팎).
 * kind: 블록 상자의 종류 이름(움직이기·반복·조건)
 */
export const BLOCK_META = Object.freeze({
  forward: { label: '앞으로 가기', short: '앞으로', color: '#2879C9', edge: '#1B5C9E', soft: '#E3EFFB', kind: '움직이기' },
  left: { label: '왼쪽으로 돌기', short: '왼쪽으로 돌기', color: '#D85A26', edge: '#A9431A', soft: '#FDEBE2', kind: '움직이기' },
  right: { label: '오른쪽으로 돌기', short: '오른쪽으로 돌기', color: '#D85A26', edge: '#A9431A', soft: '#FDEBE2', kind: '움직이기' },
  repeat: { label: '번 반복하기', short: '반복', color: '#15905F', edge: '#0E6B46', soft: '#E0F5EC', kind: '반복' },
  'if-wall': { label: '만약 앞이 막혔다면', short: '만약', color: '#C2397A', edge: '#93285B', soft: '#FBE4EF', kind: '조건', elseLabel: '아니면' },
})

export const turnLeft = (dir) => DIRS[(DIRS.indexOf(dir) + 3) % 4]
export const turnRight = (dir) => DIRS[(DIRS.indexOf(dir) + 1) % 4]

const key = (x, y) => `${x},${y}`
const isInt = (v) => Number.isInteger(v)

/** 블록 하나의 종류: 'forward'|'left'|'right'|'repeat'|'if-wall'|null */
export function blockType(node) {
  if (node === 'forward' || node === 'left' || node === 'right') return node
  if (node && typeof node === 'object' && !Array.isArray(node)) {
    if ('repeat' in node) return 'repeat'
    if ('ifWall' in node) return 'if-wall'
  }
  return null
}

/** 판 정보를 다루기 쉬운 모양으로 (벽·별은 Set, 기본값 채우기) */
export function normalizeGrid(grid = {}) {
  const walls = new Set((grid.walls ?? []).map(([x, y]) => key(x, y)))
  const stars = (grid.stars ?? []).map(([x, y]) => [x, y])
  const start = { x: grid.start?.x ?? 0, y: grid.start?.y ?? 0, dir: DIRS.includes(grid.start?.dir) ? grid.start.dir : 'E' }
  const goal = { x: grid.goal?.x ?? 0, y: grid.goal?.y ?? 0 }
  return { w: grid.w ?? 1, h: grid.h ?? 1, walls, stars, start, goal }
}

/** 블록 개수 (반복·조건 블록 1개 + 안에 든 블록들) */
export function countBlocks(program) {
  let n = 0
  for (const node of program ?? []) {
    n += 1
    const t = blockType(node)
    if (t === 'repeat') n += countBlocks(node.body)
    if (t === 'if-wall') n += countBlocks(node.ifWall) + countBlocks(node.else)
  }
  return n
}

/** 가장 깊은 층 (맨 바깥 블록만 있으면 1) */
export function programDepth(program) {
  let d = 0
  for (const node of program ?? []) {
    const t = blockType(node)
    let inner = 0
    if (t === 'repeat') inner = programDepth(node.body)
    if (t === 'if-wall') inner = Math.max(programDepth(node.ifWall), programDepth(node.else))
    d = Math.max(d, 1 + inner)
  }
  return d
}

/** 사람이 읽는 한 줄 (힌트·테스트용): '앞으로 가기 → 3번 반복하기 { 앞으로 가기 }' */
export function programText(program) {
  return (program ?? []).map((node) => {
    const t = blockType(node)
    if (t === 'repeat') return `${node.repeat}번 반복하기 { ${programText(node.body)} }`
    if (t === 'if-wall') {
      const a = programText(node.ifWall) || '(비어 있음)'
      const b = programText(node.else)
      return `만약 앞이 막혔다면 { ${a} }${b ? ` 아니면 { ${b} }` : ''}`
    }
    return BLOCK_META[t]?.label ?? String(node)
  }).join(' → ')
}

/**
 * 프로그램을 실행해요.
 *   path: 한 걸음씩 기록 — { act, x, y, dir, at?, stars, ... }
 *     act: 'start' | 'forward' | 'left' | 'right' | 'loop'(반복 n번째 시작) | 'check'(조건 살피기) | 'crash'
 *     at:  그 동작을 한 블록의 열쇠. 맨 바깥 i번째 = 'i', 반복 안 = '부모.j', 조건 '막혔다면' 칸 = '부모.tj', '아니면' 칸 = '부모.ej'
 *     forward: star(true면 별을 주웠어요) · loop: n(몇 번째), of(모두 몇 번) · check: wall(막혔나) · crash: to([x,y]), edge(판 밖)
 *   reason: 'goal' | 'wall' | 'edge' | 'short' | 'stars' | 'empty' | 'limit'
 * @param {object} grid
 * @param {Array} program
 * @param {{ maxActions?: number }} [opts]
 */
export function simulate(grid, program, { maxActions = 600 } = {}) {
  const g = normalizeGrid(grid)
  let x = g.start.x
  let y = g.start.y
  let dir = g.start.dir
  const starsLeft = new Set(g.stars.map(([sx, sy]) => key(sx, sy)))
  starsLeft.delete(key(x, y)) // 시작 칸의 별은 이미 주운 걸로 (검사기가 막지만 안전하게)
  const starsTotal = g.stars.length
  const got = () => starsTotal - starsLeft.size
  const path = [{ act: 'start', x, y, dir, stars: got() }]
  let result = null
  let actions = 0

  const blocked = (nx, ny) => nx < 0 || ny < 0 || nx >= g.w || ny >= g.h || g.walls.has(key(nx, ny))

  function run(list, prefix) {
    for (let i = 0; i < (list ?? []).length; i++) {
      const node = list[i]
      const at = `${prefix}${i}`
      if (++actions > maxActions) {
        result = { ok: false, reason: 'limit', at }
        return false
      }
      const t = blockType(node)
      if (t === 'forward') {
        const [dx, dy] = DELTA[dir]
        const nx = x + dx
        const ny = y + dy
        if (blocked(nx, ny)) {
          const edge = nx < 0 || ny < 0 || nx >= g.w || ny >= g.h
          path.push({ act: 'crash', x, y, dir, at, to: [nx, ny], edge, stars: got() })
          result = { ok: false, reason: edge ? 'edge' : 'wall', at, crash: { x, y, to: [nx, ny], edge } }
          return false
        }
        x = nx
        y = ny
        const star = starsLeft.delete(key(x, y))
        path.push({ act: 'forward', x, y, dir, at, star, stars: got() })
        if (x === g.goal.x && y === g.goal.y && starsLeft.size === 0) {
          result = { ok: true, reason: 'goal', at }
          return false
        }
      } else if (t === 'left' || t === 'right') {
        dir = t === 'left' ? turnLeft(dir) : turnRight(dir)
        path.push({ act: t, x, y, dir, at, stars: got() })
      } else if (t === 'repeat') {
        const n = isInt(node.repeat) ? node.repeat : 0
        for (let r = 1; r <= n; r++) {
          path.push({ act: 'loop', x, y, dir, at, n: r, of: n, stars: got() })
          if (!run(node.body, `${at}.`)) return false
        }
      } else if (t === 'if-wall') {
        const [dx, dy] = DELTA[dir]
        const wall = blocked(x + dx, y + dy)
        path.push({ act: 'check', x, y, dir, at, wall, stars: got() })
        if (!run(wall ? node.ifWall : node.else ?? [], `${at}.${wall ? 't' : 'e'}`)) return false
      }
    }
    return true
  }

  if (!program || !program.length) {
    result = { ok: false, reason: 'empty' }
  } else {
    run(program, '')
  }
  if (!result) {
    const onGoal = x === g.goal.x && y === g.goal.y
    result = { ok: false, reason: onGoal && starsLeft.size ? 'stars' : 'short' }
  }
  return { ...result, path, stars: got(), starsTotal, end: { x, y, dir } }
}

/** 열쇠('2.t0')로 블록 찾기 */
export function nodeAt(program, at) {
  let list = program
  let node = null
  for (const part of String(at).split('.')) {
    const m = /^([te]?)(\d+)$/.exec(part)
    if (!m || !list) return null
    if (node) {
      const t = blockType(node)
      if (t === 'repeat') list = node.body
      else if (t === 'if-wall') list = m[1] === 'e' ? node.else ?? [] : node.ifWall
    }
    node = list?.[Number(m[2])] ?? null
    if (!node) return null
  }
  return node
}

/** 프로그램 모양 검사 → 오류 문장 배열 */
export function validateProgram(program, { blocks = BLOCK_TYPES, name = '프로그램' } = {}) {
  const errs = []
  if (!Array.isArray(program)) return [`${name}은(는) 블록 배열이어야 해요`]
  const allowed = new Set(blocks)
  const walk = (list, depth, where) => {
    if (!Array.isArray(list)) {
      errs.push(`${where}: 블록 배열이 아니에요`)
      return
    }
    list.forEach((node, i) => {
      const w = `${where}[${i}]`
      const t = blockType(node)
      if (!t) {
        errs.push(`${w}: 모르는 블록 ${JSON.stringify(node)}`)
        return
      }
      if (!allowed.has(t)) errs.push(`${w}: 블록 상자(blocks)에 없는 '${t}' 블록을 써요`)
      if (depth > MAX_DEPTH) errs.push(`${w}: 너무 깊이 겹쳤어요 (최대 ${MAX_DEPTH}층)`)
      if (t === 'repeat') {
        if (!isInt(node.repeat) || node.repeat < REPEAT_MIN || node.repeat > REPEAT_MAX) errs.push(`${w}: 반복 횟수는 ${REPEAT_MIN}~${REPEAT_MAX} 사이 정수여야 해요 (${node.repeat})`)
        if (!Array.isArray(node.body) || !node.body.length) errs.push(`${w}: 반복 블록 안(body)이 비어 있어요`)
        else walk(node.body, depth + 1, `${w}.body`)
        const extra = Object.keys(node).filter((k) => k !== 'repeat' && k !== 'body')
        if (extra.length) errs.push(`${w}: 반복 블록에 모르는 칸 ${extra.join(', ')}`)
      }
      if (t === 'if-wall') {
        if (!Array.isArray(node.ifWall)) errs.push(`${w}: ifWall 은 블록 배열이어야 해요`)
        else walk(node.ifWall, depth + 1, `${w}.ifWall`)
        if (node.else !== undefined) {
          if (!Array.isArray(node.else)) errs.push(`${w}: else 는 블록 배열이어야 해요`)
          else walk(node.else, depth + 1, `${w}.else`)
        }
        if (!(node.ifWall?.length || node.else?.length)) errs.push(`${w}: 조건 블록 안이 모두 비어 있어요`)
        const extra = Object.keys(node).filter((k) => k !== 'ifWall' && k !== 'else')
        if (extra.length) errs.push(`${w}: 조건 블록에 모르는 칸 ${extra.join(', ')}`)
      }
    })
  }
  walk(program, 1, name)
  return errs
}

const REASON_KO = {
  wall: '벽에 부딪혀요',
  edge: '판 밖으로 나가려다 멈춰요',
  short: '깃발에 못 가고 끝나요',
  stars: '별을 다 줍지 못해요',
  empty: '비어 있어요',
  limit: '너무 오래 움직여요',
}

/** robot 스텝 검사 (scripts/check-content.mjs 가 불러요) → 오류 문장 배열 */
export function validateRobotStep(step) {
  const errs = []
  const str = (v) => typeof v === 'string' && v.trim().length > 0
  if (!str(step?.title)) errs.push('title이 없어요')
  const grid = step?.grid
  if (!grid || typeof grid !== 'object') return [...errs, 'grid가 없어요']
  const { w, h } = grid
  const L = GRID_LIMITS
  if (!isInt(w) || w < L.wMin || w > L.wMax) errs.push(`grid.w는 ${L.wMin}~${L.wMax} 사이 정수여야 해요 (${w})`)
  if (!isInt(h) || h < L.hMin || h > L.hMax) errs.push(`grid.h는 ${L.hMin}~${L.hMax} 사이 정수여야 해요 (${h})`)
  if (errs.length) return errs
  const inside = (p) => Array.isArray(p) && p.length === 2 && isInt(p[0]) && isInt(p[1]) && p[0] >= 0 && p[1] >= 0 && p[0] < w && p[1] < h
  const walls = grid.walls ?? []
  if (!Array.isArray(walls)) errs.push('grid.walls는 [[x,y], …] 배열이어야 해요')
  const wallSet = new Set()
  for (const p of Array.isArray(walls) ? walls : []) {
    if (!inside(p)) errs.push(`벽 ${JSON.stringify(p)}이 판 밖이에요`)
    else if (wallSet.has(key(...p))) errs.push(`벽 ${JSON.stringify(p)}이 두 번 있어요`)
    else wallSet.add(key(...p))
  }
  const s = grid.start
  if (!s || !inside([s.x, s.y])) errs.push(`start ${JSON.stringify(s)}가 판 밖이에요`)
  else if (wallSet.has(key(s.x, s.y))) errs.push('start가 벽 위에 있어요')
  if (!DIRS.includes(s?.dir)) errs.push(`start.dir은 N/E/S/W 중 하나여야 해요 (${s?.dir})`)
  const gl = grid.goal
  if (!gl || !inside([gl.x, gl.y])) errs.push(`goal ${JSON.stringify(gl)}이 판 밖이에요`)
  else if (wallSet.has(key(gl.x, gl.y))) errs.push('goal이 벽 위에 있어요')
  if (s && gl && s.x === gl.x && s.y === gl.y) errs.push('start와 goal이 같은 칸이에요')
  const starSet = new Set()
  for (const p of grid.stars ?? []) {
    if (!inside(p)) errs.push(`별 ${JSON.stringify(p)}이 판 밖이에요`)
    else if (wallSet.has(key(...p))) errs.push(`별 ${JSON.stringify(p)}이 벽 위에 있어요`)
    else if (s && p[0] === s.x && p[1] === s.y) errs.push('별이 start 칸에 있어요')
    else if (starSet.has(key(...p))) errs.push(`별 ${JSON.stringify(p)}이 두 번 있어요`)
    else starSet.add(key(...p))
  }

  const blocks = step.blocks
  if (!Array.isArray(blocks) || !blocks.length) errs.push('blocks(블록 상자)가 없어요')
  else {
    for (const b of blocks) if (!BLOCK_TYPES.includes(b)) errs.push(`모르는 블록 '${b}' (있는 것: ${BLOCK_TYPES.join(', ')})`)
    if (new Set(blocks).size !== blocks.length) errs.push('blocks에 같은 블록이 두 번 있어요')
    if (!blocks.includes('forward')) errs.push("blocks에 'forward'가 없으면 로봇이 움직일 수 없어요")
  }
  const max = step.maxBlocks
  if (max !== undefined && (!isInt(max) || max < 1)) errs.push(`maxBlocks는 1 이상 정수여야 해요 (${max})`)
  if (step.hint !== undefined) {
    const hs = Array.isArray(step.hint) ? step.hint : [step.hint]
    if (!hs.length || !hs.every(str)) errs.push('hint는 글자 또는 글자 배열이어야 해요')
  }
  if (step.explain !== undefined && !str(step.explain)) errs.push('explain이 비어 있어요')
  if (errs.length) return errs

  const allowed = blocks
  // 정답
  const solErrs = validateProgram(step.solution, { blocks: allowed, name: 'solution' })
  errs.push(...solErrs)
  if (!solErrs.length) {
    const r = simulate(grid, step.solution)
    if (!r.ok) errs.push(`solution을 실행하면 ${REASON_KO[r.reason] ?? r.reason} (${r.reason}${r.at !== undefined ? `, 블록 ${r.at}` : ''}, 끝 위치 ${r.end.x},${r.end.y})`)
    const n = countBlocks(step.solution)
    if (isInt(max) && n > max) errs.push(`solution이 블록 ${n}개라서 maxBlocks(${max})보다 많아요`)
  }
  // 처음 프로그램 (버그 고치기)
  if (step.program !== undefined) {
    const pErrs = validateProgram(step.program, { blocks: allowed, name: 'program' })
    errs.push(...pErrs)
    if (!pErrs.length) {
      if (!step.program.length) errs.push('program이 비어 있어요 (처음 프로그램이 없으면 빼 주세요)')
      else if (simulate(grid, step.program).ok) errs.push('처음 program이 이미 정답이에요 (고칠 게 없어요)')
      const n = countBlocks(step.program)
      if (isInt(max) && n > max) errs.push(`처음 program이 블록 ${n}개라서 maxBlocks(${max})보다 많아요`)
    }
  }
  return errs
}
