import { icon } from '../icons.js'
// robot — 격자 위 로봇에게 블록으로 길 알려 주기 (명세: widgets/robot.js 맨 위 주석)
//
//   왼쪽: 판(SVG) + 보는 쪽 안내 + ▶ 실행 / 처음 자리로
//   오른쪽: 블록 상자(누르면 보라색 '넣을 자리'에 들어가요) + 내 프로그램(번호, ↑ ↓ 옮기기, × 빼기, 반복 횟수 − +)
//   실행하면 로봇이 한 블록씩 움직이고, 지금 실행 중인 블록이 빛나요.
//   벽·판 끝에 부딪히면 '쿵!' → 부딪힌 블록을 빨갛게 표시하고 로봇은 잠시 뒤 처음 자리로.
//   깃발(+별 모두)에 닿으면 ctx.complete({ tasks: 1 }).
//   움직임 줄이기 설정이면 부드럽게 움직이지 않고 한 칸씩 바로 옮겨요.
//   자동 테스트: el.__lmTest.solve(step) → solution 을 넣고 애니메이션 없이 실행해요.

import { h, clear, fillName, flash, prefersReducedMotion, showFeedbackInView } from '../../core/dom.js'
import { mascotSvg } from '../mascot.js'
import {
  simulate, countBlocks, blockType, normalizeGrid, BLOCK_META, DIR_KO, DIR_ARROW, DIR_DEG, REPEAT_MIN, REPEAT_MAX, MAX_DEPTH,
} from '../../widgets/robot.js'
import { boardBase, boardStars, boardSize, cellCenter, robotBody, robotShadow, BLOCK_GLYPHS, starShape } from '../../art/u9.js'

const SVG_NS = 'http://www.w3.org/2000/svg'
const PRAISE = ['깃발에 도착했어요!', '프로그램이 계획대로 실행됐어요.', '로봇이 목적지에 도착했어요!']
const pick = (list) => list[Math.floor(Math.random() * list.length)]
let uidSeq = 0

function reducedMotion() {
  return prefersReducedMotion() || document.documentElement.classList.contains('reduced-motion')
}

function glyph(type, size = 22) {
  const d = BLOCK_GLYPHS[type]
  return `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true" focusable="false"><path d="${d}" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`
}

// ───────────────────────── 프로그램 ↔ 편집기 노드 ─────────────────────────

let nodeSeq = 0
function makeNode(type, n) {
  const node = { id: `n${++nodeSeq}`, type }
  if (type === 'repeat') {
    node.n = n ?? 3
    node.body = []
  }
  if (type === 'if-wall') {
    node.then = []
    node.else = []
  }
  return node
}

function fromProgram(program) {
  return (program ?? []).map((p) => {
    const t = blockType(p)
    if (t === 'repeat') return Object.assign(makeNode('repeat', p.repeat), { body: fromProgram(p.body) })
    if (t === 'if-wall') return Object.assign(makeNode('if-wall'), { then: fromProgram(p.ifWall), else: fromProgram(p.else) })
    return makeNode(t)
  })
}

/** 처음 프로그램에 빈 칸(반복 안쪽, '막혔다면' 칸)이 있으면 그 칸이 첫 '넣을 자리'예요 ("빈 칸을 채워 봐요" 미션) */
function firstEmptySlot(list) {
  for (const n of list) {
    for (const part of ['body', 'then', 'else']) {
      if (!n[part]) continue
      if (!n[part].length && part !== 'else') return `${n.id}:${part}`
      const inner = firstEmptySlot(n[part])
      if (inner) return inner
    }
  }
  return null
}

function toProgram(nodes) {
  return nodes.map((n) => {
    if (n.type === 'repeat') return { repeat: n.n, body: toProgram(n.body) }
    if (n.type === 'if-wall') return { ifWall: toProgram(n.then), else: toProgram(n.else) }
    return n.type
  })
}

// ───────────────────────── 렌더러 ─────────────────────────

export default function renderRobotStep(step, ctx) {
  const name = ctx.nickname
  const id = `rb-${++uidSeq}`
  const grid = step.grid
  const g = normalizeGrid(grid)
  const allowed = (Array.isArray(step.blocks) && step.blocks.length ? step.blocks : ['forward', 'left', 'right']).filter((b) => BLOCK_META[b])
  const maxBlocks = Number.isInteger(step.maxBlocks) ? step.maxBlocks : null
  const hints = (Array.isArray(step.hint) ? step.hint : step.hint ? [step.hint] : []).map((x) => fillName(x, name))

  let nodes = fromProgram(step.program)
  let target = firstEmptySlot(nodes) ?? 'root' // 다음 블록이 들어갈 줄: 'root' | '<노드id>:body' | ':then' | ':else'
  let cursor = null // 그 줄의 몇 번째 자리에 넣을지 (null = 맨 끝). × 로 뺀 자리에 바로 새 블록을 넣을 수 있어요
  let running = false
  let runToken = 0
  let solved = false
  let fails = 0
  let hintLevel = 0
  let resetTimer = null
  const keyRows = new Map() // 'at' 열쇠 → 블록 줄 요소
  const keyNum = new Map() // 'at' 열쇠 → 번호

  // ---------- 판 ----------
  const { W, H } = boardSize(g)
  const boardWrap = h('div', { class: 'rb-board' })
  boardWrap.innerHTML = `<svg class="rb-svg" viewBox="0 0 ${W} ${H}" width="100%" xmlns="${SVG_NS}" role="img" aria-labelledby="${id}-bt">` +
    `<title id="${id}-bt"></title>` +
    boardBase(grid, { wave: true }) +
    `<g class="rb-trail"></g>${boardStars(grid)}` +
    `<g class="rb-bot"><g class="rb-shadow">${robotShadow()}</g><g class="rb-bot-rot"><g class="rb-bot-inner">${robotBody({ all: true })}</g></g></g>` +
    '<g class="rb-fx"></g>' +
    '</svg>'
  const svgEl = boardWrap.querySelector('svg')
  const titleEl = svgEl.querySelector('title')
  const botEl = svgEl.querySelector('.rb-bot')
  const rotEl = svgEl.querySelector('.rb-bot-rot')
  const innerEl = svgEl.querySelector('.rb-bot-inner')
  const trailEl = svgEl.querySelector('.rb-trail')
  const fxEl = svgEl.querySelector('.rb-fx')
  const starEls = new Map([...svgEl.querySelectorAll('.rb-star')].map((s) => [s.dataset.star, s]))

  // 로봇 상태 (그림)
  const pose = { x: g.start.x, y: g.start.y, deg: DIR_DEG[g.start.dir], dir: g.start.dir }
  function drawPose(p = pose) {
    const [cx, cy] = cellCenter(p.x, p.y)
    botEl.setAttribute('transform', `translate(${cx.toFixed(2)} ${cy.toFixed(2)})`)
    rotEl.setAttribute('transform', `rotate(${p.deg.toFixed(2)})`)
  }
  function setMood(m) {
    svgEl.classList.remove('mood-happy', 'mood-oops', 'mood-cheer')
    svgEl.classList.add(`mood-${m}`)
  }

  const statusDir = h('span', { class: 'rb-dir' })
  const statusStars = g.stars.length ? h('span', { class: 'rb-stars' }) : null
  function describe(stars = 0) {
    clear(statusDir)
    statusDir.append(h('span', { class: 'rb-dir-ico', 'aria-hidden': 'true' }, DIR_ARROW[pose.dir]), ` 로봇이 보는 쪽: 화면의 ${DIR_KO[pose.dir]}`)
    if (statusStars) statusStars.textContent = `⭐ ${stars} / ${g.stars.length}`
    titleEl.textContent = `로봇 판 ${g.w}칸×${g.h}칸. 로봇은 왼쪽에서 ${pose.x + 1}번째, 위에서 ${pose.y + 1}번째 칸에서 ${DIR_KO[pose.dir]}을 보고 있어요. ` +
      `깃발은 왼쪽에서 ${g.goal.x + 1}번째, 위에서 ${g.goal.y + 1}번째 칸이에요.${g.walls.size ? ` 벽이 ${g.walls.size}칸 있어요.` : ''}${g.stars.length ? ` 별이 ${g.stars.length}개 있어요.` : ''}`
  }

  function resetBoard({ keepTrail = false } = {}) {
    clearTimeout(resetTimer)
    pose.x = g.start.x
    pose.y = g.start.y
    pose.dir = g.start.dir
    pose.deg = DIR_DEG[g.start.dir]
    innerEl.removeAttribute('transform')
    drawPose()
    setMood('happy')
    svgEl.classList.remove('is-win')
    for (const s of starEls.values()) s.classList.remove('is-got')
    if (!keepTrail) {
      clear(trailEl)
      clear(fxEl)
    } else {
      trailEl.classList.add('is-old')
    }
    describe(0)
  }

  // ---------- 블록 상자 ----------
  const countEl = h('span', { class: 'tp-count rb-count' })
  const paletteNote = h('p', { class: 'rb-palette-note', role: 'status', 'aria-live': 'polite' })
  const palette = h('div', { class: 'rb-palette', role: 'group', 'aria-label': '블록 상자' })
  const paletteBtns = allowed.map((type) => {
    const m = BLOCK_META[type]
    const label = type === 'repeat' ? `반복하기` : m.label
    const b = h('button', { class: `rb-pal rb-t-${type}`, type: 'button', style: `--bc:${m.color};--be:${m.edge}`, 'aria-label': `${label} 블록 넣기` },
      h('span', { class: 'rb-ico', html: glyph(type) }),
      h('span', { class: 'rb-pal-label' }, label),
    )
    b.addEventListener('click', () => addBlock(type))
    palette.appendChild(b)
    return { type, b }
  })

  // ---------- 내 프로그램 ----------
  const listRoot = h('div', { class: 'rb-code', role: 'group', 'aria-label': '내 프로그램' })
  const clearBtn = h('button', { class: 'btn btn-sm btn-ghost rb-clear', type: 'button' }, '모두 빼기')
  const restoreBtn = step.program?.length ? h('button', { class: 'btn btn-sm btn-ghost rb-restore', type: 'button' }, '↩ 처음 프로그램') : null
  clearBtn.addEventListener('click', () => {
    if (running || !nodes.length) return
    nodes = []
    target = 'root'
    cursor = null
    edited()
    ctx.sound?.play('click')
  })
  restoreBtn?.addEventListener('click', () => {
    if (running) return
    nodes = fromProgram(step.program)
    target = firstEmptySlot(nodes) ?? 'root'
    cursor = null
    edited()
    ctx.sound?.play('click')
  })

  // ---------- 실행 ----------
  const runBtn = h('button', { class: 'btn btn-primary rb-run', type: 'button' })
  const homeBtn = h('button', { class: 'btn btn-sm rb-home', type: 'button' },
    h('span', { class: 'rb-home-ico', 'aria-hidden': 'true', html: '<svg viewBox="0 0 24 24" width="18" height="18" focusable="false"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4v4.5H9" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>' }),
    '처음 자리로')
  runBtn.addEventListener('click', () => (running ? stop() : run()))
  homeBtn.addEventListener('click', () => {
    if (running) return
    clearMarks()
    resetBoard()
  })
  function syncRunBtn() {
    clear(runBtn)
    if (running) runBtn.append(h('span', { 'aria-hidden': 'true' }, '⏹'), ' 멈추기')
    else runBtn.append(h('span', { 'aria-hidden': 'true' }, '▶'), ' 실행')
    runBtn.classList.toggle('is-stop', running)
  }

  // ---------- 힌트 ----------
  const hintBtn = h('button', { class: 'btn btn-sm tp-hint-btn rb-hint-btn', type: 'button' })
  const hintBox = h('div', { class: 'tp-hints rb-hints', hidden: true })
  const levels = hints.length + (step.solution ? 1 : 0)
  hintBtn.addEventListener('click', () => {
    hintLevel = Math.min(levels, hintLevel + 1)
    hintBtn.classList.remove('is-pulse')
    ctx.sound?.play('click')
    renderHints()
    showFeedbackInView(hintBox)
  })
  function renderHints() {
    clear(hintBtn)
    hintBtn.append(icon('light', 18))
    if (hintLevel === 0) hintBtn.append(' 힌트 보기')
    else if (hintLevel < levels) hintBtn.append(` 힌트 더 보기 (${hintLevel}/${levels})`)
    else hintBtn.append(' 힌트를 다 봤어요')
    hintBtn.disabled = hintLevel >= levels
    hintBtn.hidden = levels === 0
    clear(hintBox)
    hintBox.hidden = hintLevel === 0
    if (!hintLevel) return
    const ol = h('ol', { class: 'tp-hint-list' })
    for (let i = 0; i < Math.min(hintLevel, hints.length); i++) ol.appendChild(h('li', { html: hints[i] }))
    if (ol.childNodes.length) hintBox.appendChild(ol)
    if (hintLevel > hints.length && step.solution) {
      const use = h('button', { class: 'btn btn-sm btn-primary tp-use', type: 'button' }, '이 프로그램 넣기')
      use.addEventListener('click', () => {
        if (running) return
        nodes = fromProgram(step.solution)
        target = 'root'
        cursor = null
        edited()
        runBtn.focus({ preventScroll: true })
        setFeedback('info', '프로그램을 넣었어요. <b>▶ 실행</b>을 눌러 로봇이 어떻게 가는지 봐요.')
      })
      hintBox.appendChild(h('div', { class: 'tp-solution' },
        h('div', { class: 'tp-solution-label' }, '이렇게 해 봐요'),
        renderList(fromProgram(step.solution), { readonly: true, prefix: '', depth: 1 }),
        use,
      ))
    }
  }

  // ---------- 피드백 ----------
  const feedback = h('div', { class: 'rb-feedback', role: 'status', 'aria-live': 'polite' })
  function setFeedback(tone, html, title = '') {
    clear(feedback)
    if (!html && !title) return
    feedback.appendChild(h('div', { class: `fb fb-${tone}` },
      h('span', { class: 'fb-ico', 'aria-hidden': 'true' }, icon(tone === 'ok' ? 'check' : 'light', 20)),
      h('div', { class: 'fb-text' }, title ? h('strong', {}, title) : null, html ? h('div', { html }) : null),
    ))
    showFeedbackInView(feedback.firstChild)
  }

  // ---------- 편집 ----------
  function listById(listId) {
    if (listId === 'root') return nodes
    const [nid, part] = listId.split(':')
    const n = findNode(nodes, nid)
    return n ? n[part] : null
  }
  function findNode(list, nid) {
    for (const n of list) {
      if (n.id === nid) return n
      for (const part of ['body', 'then', 'else']) {
        if (n[part]) {
          const f = findNode(n[part], nid)
          if (f) return f
        }
      }
    }
    return null
  }
  function depthOf(listId, list = nodes, d = 1) {
    if (listId === 'root') return 1
    for (const n of list) {
      for (const part of ['body', 'then', 'else']) {
        if (!n[part]) continue
        if (`${n.id}:${part}` === listId) return d + 1
        const inner = depthOf(listId, n[part], d + 1)
        if (inner) return inner
      }
    }
    return 0
  }
  function total() {
    return countBlocks(toProgram(nodes))
  }

  function addBlock(type) {
    if (running) return
    if (maxBlocks !== null && total() >= maxBlocks) {
      paletteNote.textContent = `블록은 ${maxBlocks}개까지만 쓸 수 있어요. × 로 빼거나 반복을 써 봐요!`
      flash(countEl, 'anim-shake', 520)
      ctx.sound?.play('wrong')
      return
    }
    let list = listById(target)
    if (!list) {
      target = 'root'
      cursor = null
      list = nodes
    }
    const container = type === 'repeat' || type === 'if-wall'
    if (container && depthOf(target) >= MAX_DEPTH) {
      paletteNote.textContent = '이 안에는 반복·조건 블록을 더 넣을 수 없어요.'
      ctx.sound?.play('wrong')
      return
    }
    const node = makeNode(type)
    if (cursor !== null && cursor < list.length) {
      list.splice(cursor, 0, node)
      cursor += 1
    } else {
      list.push(node)
      cursor = null
    }
    if (container) {
      target = `${node.id}:${type === 'repeat' ? 'body' : 'then'}`
      cursor = null
    }
    ctx.sound?.play('pop')
    edited({ focusNode: null, flashId: node.id })
  }

  function moveNode(list, i, delta) {
    if (running) return
    const j = i + delta
    if (j < 0 || j >= list.length) return
    ;[list[i], list[j]] = [list[j], list[i]]
    cursor = null
    edited({ focusTool: { id: list[j].id, which: delta < 0 ? 'up' : 'down' } })
  }
  function removeNode(list, i, listId) {
    if (running) return
    list.splice(i, 1)
    // 뺀 자리가 곧 다음 블록이 들어갈 자리예요 (블록 바꾸기 = × 누르고 새 블록 누르기)
    target = listId
    cursor = i < list.length ? i : null
    edited({ focusAfterRemove: true })
  }

  function edited(o = {}) {
    if (running) return
    clearMarks()
    resetBoard()
    if (!solved) setFeedback('', '')
    renderProgram(o)
  }

  function clearMarks() {
    for (const row of listRoot.querySelectorAll('.is-now, .is-crash')) row.classList.remove('is-now', 'is-crash')
    clearBadges()
  }
  function clearBadges() {
    for (const b of listRoot.querySelectorAll('.rb-iter, .rb-check')) b.textContent = ''
  }

  /** 실행 중에는 잠그고, 원래 못 쓰는 버튼(맨 위 블록의 ↑ 등)은 늘 꺼 둬요 */
  function lockable(btn, off) {
    if (off) btn.dataset.off = '1'
    btn.disabled = Boolean(off) || running
    return btn
  }

  function syncControls() {
    const n = total()
    const full = maxBlocks !== null && n >= maxBlocks
    const deep = depthOf(target) >= MAX_DEPTH
    for (const { type, b } of paletteBtns) b.disabled = running || full || ((type === 'repeat' || type === 'if-wall') && deep)
    for (const b of listRoot.querySelectorAll('button')) b.disabled = running || b.dataset.off === '1'
    clearBtn.disabled = running || !nodes.length
    if (restoreBtn) restoreBtn.disabled = running
    homeBtn.disabled = running
    countEl.textContent = maxBlocks !== null ? `블록 ${n} / ${maxBlocks}개` : `블록 ${n}개`
    countEl.classList.toggle('is-full', full)
    paletteNote.textContent = full && !running ? `블록을 ${maxBlocks}개 모두 썼어요. 더 넣으려면 × 로 하나 빼요.` : ''
  }

  function renderList(list, { readonly = false, prefix = '', depth = 1, listId = 'root', counter = { n: 0 } } = {}) {
    const ol = h('ol', { class: ['rb-list', depth > 1 && 'rb-inner'], 'data-list': listId })
    const marker = !readonly && target === listId && cursor !== null && cursor < list.length ? cursor : -1
    list.forEach((node, i) => {
      if (i === marker) {
        ol.appendChild(h('li', { class: 'rb-slot is-target is-cursor' },
          lockable(h('button', { class: 'rb-slot-btn', type: 'button', 'aria-pressed': 'true', 'data-slot': `${listId}@${i}` }, '⤵ 다음 블록이 여기에 들어가요'), false)))
      }
      const at = `${prefix}${i}`
      counter.n += 1
      const num = counter.n
      const m = BLOCK_META[node.type]
      const li = h('li', { class: `rb-item rb-t-${node.type}`, style: `--bc:${m.color};--be:${m.edge};--bs:${m.soft}` })
      const row = h('div', { class: 'rb-row', 'data-at': at })
      if (!readonly) {
        keyRows.set(at, row)
        keyNum.set(at, num)
      }
      row.append(h('span', { class: 'rb-num', 'aria-hidden': 'true' }, String(num)), h('span', { class: 'rb-ico', html: glyph(node.type) }))
      if (node.type === 'repeat') {
        const minus = lockable(h('button', { class: 'rb-step', type: 'button', 'aria-label': `${num}번 블록 반복 횟수 줄이기` }, '−'), readonly || node.n <= REPEAT_MIN)
        const plus = lockable(h('button', { class: 'rb-step', type: 'button', 'aria-label': `${num}번 블록 반복 횟수 늘리기` }, '+'), readonly || node.n >= REPEAT_MAX)
        const val = h('span', { class: 'rb-n', 'aria-label': `반복 ${node.n}번` }, String(node.n))
        minus.addEventListener('click', () => {
          if (running) return
          node.n = Math.max(REPEAT_MIN, node.n - 1)
          edited({ focusTool: { id: node.id, which: 'minus' } })
        })
        plus.addEventListener('click', () => {
          if (running) return
          node.n = Math.min(REPEAT_MAX, node.n + 1)
          edited({ focusTool: { id: node.id, which: 'plus' } })
        })
        row.append(
          readonly ? h('span', { class: 'rb-n is-ro' }, String(node.n)) : h('span', { class: 'rb-stepper', role: 'group', 'aria-label': '반복 횟수' }, minus, val, plus),
          h('span', { class: 'rb-label' }, '번 반복하기'),
          h('span', { class: 'rb-iter', 'aria-hidden': 'true' }),
        )
        plus.dataset.tool = `${node.id}:plus`
        minus.dataset.tool = `${node.id}:minus`
      } else {
        row.append(h('span', { class: 'rb-label' }, m.label))
        if (node.type === 'if-wall') row.append(h('span', { class: 'rb-check', 'aria-hidden': 'true' }))
      }
      if (!readonly) {
        const tools = h('span', { class: 'rb-tools' })
        const up = lockable(h('button', { class: 'rb-tool', type: 'button', 'aria-label': `${num}번 블록 위로 옮기기`, title: '위로' }, '↑'), i === 0)
        const down = lockable(h('button', { class: 'rb-tool', type: 'button', 'aria-label': `${num}번 블록 아래로 옮기기`, title: '아래로' }, '↓'), i === list.length - 1)
        const del = lockable(h('button', { class: 'rb-tool rb-del', type: 'button', 'aria-label': `${num}번 블록 빼기`, title: '빼기' }, '×'), false)
        up.dataset.tool = `${node.id}:up`
        down.dataset.tool = `${node.id}:down`
        del.dataset.tool = `${node.id}:del`
        up.addEventListener('click', () => moveNode(list, i, -1))
        down.addEventListener('click', () => moveNode(list, i, 1))
        del.addEventListener('click', () => removeNode(list, i, listId))
        tools.append(up, down, del)
        row.append(tools)
      }
      li.appendChild(row)
      if (node.type === 'repeat') {
        li.appendChild(renderList(node.body, { readonly, prefix: `${at}.`, depth: depth + 1, listId: `${node.id}:body`, counter }))
        li.appendChild(h('div', { class: 'rb-foot', 'aria-hidden': 'true' }))
      } else if (node.type === 'if-wall') {
        li.appendChild(renderList(node.then, { readonly, prefix: `${at}.t`, depth: depth + 1, listId: `${node.id}:then`, counter }))
        li.appendChild(h('div', { class: 'rb-else' }, m.elseLabel))
        li.appendChild(renderList(node.else, { readonly, prefix: `${at}.e`, depth: depth + 1, listId: `${node.id}:else`, counter }))
        li.appendChild(h('div', { class: 'rb-foot', 'aria-hidden': 'true' }))
      }
      ol.appendChild(li)
    })
    if (!readonly) {
      const on = target === listId && marker < 0
      const empty = !list.length
      const slot = h('li', { class: ['rb-slot', on && 'is-target'] },
        lockable(h('button', { class: 'rb-slot-btn', type: 'button', 'aria-pressed': String(on), 'data-slot': listId },
          on ? (listId === 'root' && empty ? '블록 상자에서 쓸 블록을 골라요.' : '⤵ 다음 블록이 여기에 들어가요') : '+ 여기에 넣기'), false),
      )
      slot.firstChild.addEventListener('click', () => {
        if (running) return
        target = listId
        cursor = null
        ctx.sound?.play('click')
        renderProgram({ focusSlot: listId })
      })
      ol.appendChild(slot)
    } else if (!list.length) {
      ol.appendChild(h('li', { class: 'rb-empty' }, '(비어 있음)'))
    }
    return ol
  }

  function renderProgram(o = {}) {
    keyRows.clear()
    keyNum.clear()
    if (listById(target) === null) {
      target = 'root'
      cursor = null
    }
    if (cursor !== null && cursor >= listById(target).length) cursor = null
    clear(listRoot)
    listRoot.appendChild(renderList(nodes, { listId: 'root' }))
    syncControls()
    if (o.flashId) {
      const row = listRoot.querySelector(`[data-tool="${o.flashId}:del"]`)?.closest('.rb-row')
      if (row) flash(row, 'anim-pop', 420)
    }
    if (o.focusTool) {
      const btn = listRoot.querySelector(`[data-tool="${o.focusTool.id}:${o.focusTool.which}"]`)
      ;(btn && !btn.disabled ? btn : btn?.closest('.rb-row')?.querySelector('.rb-tool:not(:disabled)'))?.focus({ preventScroll: true })
    }
    if (o.focusSlot) listRoot.querySelector(`[data-slot="${o.focusSlot}"]`)?.focus({ preventScroll: true })
    if (o.focusAfterRemove) listRoot.querySelector('.rb-slot.is-target .rb-slot-btn')?.focus({ preventScroll: true })
  }

  // ---------- 애니메이션 ----------
  const sleep = (ms, token) => new Promise((ok) => setTimeout(() => ok(token === runToken), ms))
  function tween(ms, fn, token) {
    if (ms <= 0) {
      fn(1)
      return Promise.resolve(token === runToken)
    }
    return new Promise((ok) => {
      const t0 = performance.now()
      const frame = (now) => {
        if (token !== runToken) return ok(false)
        const t = Math.min(1, (now - t0) / ms)
        fn(t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)
        if (t < 1) requestAnimationFrame(frame)
        else ok(true)
      }
      requestAnimationFrame(frame)
    })
  }

  function dropTrail(x, y) {
    const [cx, cy] = cellCenter(x, y)
    const c = document.createElementNS(SVG_NS, 'circle')
    c.setAttribute('cx', String(cx))
    c.setAttribute('cy', String(cy))
    c.setAttribute('r', '7')
    c.setAttribute('class', 'rb-dot')
    trailEl.appendChild(c)
  }

  function crashFx(x, y, to) {
    const [ax, ay] = cellCenter(x, y)
    const [bx, by] = cellCenter(to[0], to[1])
    const mx = (ax + bx) / 2
    const my = (ay + by) / 2
    const pts = []
    for (let i = 0; i < 16; i++) {
      const a = (i * 22.5 * Math.PI) / 180
      const r = i % 2 ? 17 : 30
      pts.push(`${(mx + Math.cos(a) * r).toFixed(1)} ${(my + Math.sin(a) * r).toFixed(1)}`)
    }
    const gEl = document.createElementNS(SVG_NS, 'g')
    gEl.setAttribute('class', 'rb-bonk')
    gEl.innerHTML = `<path d="M${pts.join('L')}Z" fill="#F0506E" stroke="#fff" stroke-width="4" stroke-linejoin="round"/>` +
      `<text x="${mx}" y="${my + 7}" text-anchor="middle" font-size="19" font-weight="900" fill="#fff">쿵!</text>`
    fxEl.appendChild(gEl)
  }

  function winFx() {
    const [cx, cy] = cellCenter(g.goal.x, g.goal.y)
    const gEl = document.createElementNS(SVG_NS, 'g')
    gEl.setAttribute('class', 'rb-sparkles')
    let s = ''
    for (let i = 0; i < 6; i++) {
      const a = (i * 60 * Math.PI) / 180
      s += `<g class="rb-spark" style="--i:${i}">${starShape(cx + Math.cos(a) * 54, cy + Math.sin(a) * 54, 11)}</g>`
    }
    gEl.innerHTML = s
    fxEl.appendChild(gEl)
  }

  function markRow(at, cls) {
    const row = keyRows.get(at)
    if (!row) return
    for (const r of listRoot.querySelectorAll('.rb-row.is-now')) r.classList.remove('is-now')
    if (cls) row.classList.add(cls)
    if (cls === 'is-now' && typeof row.scrollIntoView === 'function') {
      const box = listRoot.getBoundingClientRect()
      const rr = row.getBoundingClientRect()
      // 편집기 안에서만 옮겨서 실행 중인 로봇이 화면 밖으로 사라지지 않게 해요.
      if (rr.top < box.top) listRoot.scrollTop -= box.top - rr.top
      else if (rr.bottom > box.bottom) listRoot.scrollTop += rr.bottom - box.bottom
    }
  }

  async function play(sim, { instant = false } = {}) {
    const token = ++runToken
    const reduced = instant || reducedMotion()
    const longRun = sim.path.length > 28
    const speed = longRun ? 0.7 : 1
    const T = instant ? { move: 0, turn: 0, mark: 0, gap: 0 }
      : reduced ? { move: 0, turn: 0, mark: 160, gap: 240 * speed }
        : { move: 420 * speed, turn: 340 * speed, mark: 230 * speed, gap: 90 * speed }
    dropTrail(pose.x, pose.y)
    for (const p of sim.path.slice(1)) {
      if (token !== runToken) return false
      markRow(p.at, 'is-now')
      if (p.act === 'loop') {
        const badge = keyRows.get(p.at)?.querySelector('.rb-iter')
        if (badge) badge.textContent = `${p.n}/${p.of}번째`
        if (!(await sleep(T.mark, token))) return false
        continue
      }
      if (p.act === 'check') {
        const badge = keyRows.get(p.at)?.querySelector('.rb-check')
        if (badge) {
          badge.textContent = p.wall ? '막혔어요!' : '안 막혔어요'
          badge.classList.toggle('is-wall', p.wall)
        }
        if (!(await sleep(T.mark, token))) return false
        continue
      }
      if (p.act === 'forward') {
        const from = [...cellCenter(pose.x, pose.y)]
        const to = cellCenter(p.x, p.y)
        if (!(await tween(T.move, (t) => {
          const x = from[0] + (to[0] - from[0]) * t
          const y = from[1] + (to[1] - from[1]) * t
          botEl.setAttribute('transform', `translate(${x.toFixed(2)} ${y.toFixed(2)})`)
        }, token))) return false
        pose.x = p.x
        pose.y = p.y
        dropTrail(p.x, p.y)
        if (p.star) {
          starEls.get(`${p.x},${p.y}`)?.classList.add('is-got')
          ctx.sound?.play('pop')
        }
        describe(p.stars)
      } else if (p.act === 'left' || p.act === 'right') {
        const from = pose.deg
        const to = from + (p.act === 'left' ? -90 : 90)
        if (!(await tween(T.turn, (t) => rotEl.setAttribute('transform', `rotate(${(from + (to - from) * t).toFixed(2)})`), token))) return false
        pose.deg = to
        pose.dir = p.dir
        describe(p.stars)
      } else if (p.act === 'crash') {
        setMood('oops')
        crashFx(p.x, p.y, p.to)
        // 앞으로 살짝 '콩' 부딪히고 돌아와요 (로봇 몸 기준 위쪽 = 앞)
        await tween(reduced ? 0 : 380, (t) => innerEl.setAttribute('transform', `translate(0 ${(-Math.sin(t * Math.PI) * 16).toFixed(2)})`), token)
        innerEl.removeAttribute('transform')
        markRow(p.at, null)
        keyRows.get(p.at)?.classList.add('is-crash')
        return true
      }
      if (!(await sleep(T.gap, token))) return false
    }
    return true
  }

  async function run({ instant = false } = {}) {
    if (running) return false
    clearTimeout(resetTimer)
    const program = toProgram(nodes)
    if (!program.length) {
      setFeedback('info', '먼저 <b>블록 상자</b>에서 블록을 눌러 프로그램을 만들어요.')
      flash(palette, 'anim-shake', 520)
      return false
    }
    clearMarks()
    resetBoard()
    const sim = simulate(grid, program)
    // 좁은 화면(한 줄 배치)에서는 판이 화면 밖일 수 있어요 → 판이 보이게
    if (!instant && typeof boardWrap.scrollIntoView === 'function') {
      const r = boardWrap.getBoundingClientRect()
      if (r.top < 96 || r.bottom > window.innerHeight - 90) boardWrap.scrollIntoView({ block: 'nearest', behavior: reducedMotion() ? 'auto' : 'smooth' })
    }
    running = true
    el.classList.add('is-running')
    syncRunBtn()
    syncControls()
    setFeedback('', '')
    const finished = await play(sim, { instant })
    if (!finished) return false
    running = false
    el.classList.remove('is-running')
    syncRunBtn()
    syncControls() // 빛나는 표시는 그대로 두어 어디서 틀렸는지 보이게
    for (const r of listRoot.querySelectorAll('.rb-row.is-now')) r.classList.remove('is-now')
    return finish(sim)
  }

  function stop() {
    if (!running) return
    runToken += 1
    running = false
    el.classList.remove('is-running')
    syncRunBtn()
    clearMarks()
    resetBoard()
    renderProgram()
    setFeedback('info', '멈췄어요. 프로그램을 고치고 다시 <b>▶ 실행</b>해 봐요.')
  }

  function finish(sim) {
    const numOf = (at) => keyNum.get(at)
    if (sim.ok) {
      setMood('cheer')
      svgEl.classList.add('is-win')
      winFx()
      if (!reducedMotion()) {
        tween(700, (t) => innerEl.setAttribute('transform', `rotate(${(360 * t).toFixed(1)}) scale(${(1 + Math.sin(t * Math.PI) * 0.18).toFixed(3)})`), runToken)
          .then(() => innerEl.removeAttribute('transform'))
      }
      const n = total()
      const praise = pick(PRAISE)
      clearBadges()
      const extra = step.explain ? fillName(step.explain, name) : ''
      setFeedback('ok', `블록 ${n}개로 깃발에 도착했어요.${maxBlocks !== null ? ` (최대 ${maxBlocks}개)` : ''}${extra ? `<br>${extra}` : ''}`, praise)
      ctx.sound?.play('correct')
      const first = !solved
      solved = true
      el.classList.add('is-solved')
      if (first) {
        ctx.say?.(`${praise} <b>다음</b>을 눌러요!`, 'cheer')
        ctx.complete?.({ tasks: 1 })
      }
      return true
    }
    fails += 1
    ctx.sound?.play('wrong')
    const n = sim.at !== undefined ? numOf(sim.at) : null
    let title = ''
    let msg = ''
    if (sim.reason === 'wall') {
      title = '벽에 부딪혔어요.'
      msg = `${n ? `<b>${n}번 블록</b>(빨간 블록)에서 ` : ''}앞이 벽이었어요. 로봇이 그때 어느 쪽을 보고 있었는지 생각해 봐요.`
    } else if (sim.reason === 'edge') {
      title = '판의 끝에 닿았어요.'
      msg = `${n ? `<b>${n}번 블록</b>(빨간 블록)에서 ` : ''}더 갈 칸이 없었어요. 앞으로 가기 개수나 도는 방향을 살펴봐요.`
    } else if (sim.reason === 'stars') {
      title = '깃발에 왔지만 별이 남았어요.'
      msg = `별을 ${sim.stars}/${sim.starsTotal}개 주웠어요. 별을 모두 주운 다음 깃발로 가요!`
    } else if (sim.reason === 'limit') {
      title = '너무 오래 움직였어요.'
      msg = '반복 횟수를 줄여 봐요.'
    } else {
      title = '아직 깃발에 못 갔어요.'
      msg = `로봇이 마지막 블록까지 했는데 깃발이 아니에요.${sim.starsTotal ? ` (별 ${sim.stars}/${sim.starsTotal})` : ''} 블록이 더 필요하거나 방향이 달라요.`
    }
    if (fails >= 3 && hintLevel < levels) msg += ' 막히면 <b>힌트</b>를 눌러 봐요.'
    setFeedback('bad', msg, title)
    if (fails === 3 && hintLevel < levels) {
      hintBtn.classList.remove('is-pulse')
      void hintBtn.offsetWidth
      hintBtn.classList.add('is-pulse')
      ctx.say?.('막혔나요? <b>힌트</b>를 눌러 봐요.', 'think')
    } else {
      ctx.say?.(sim.reason === 'wall' || sim.reason === 'edge' ? '괜찮아요! 어디서 부딪혔는지 보고 고쳐 봐요.' : '거의 다 왔어요. 한 번 더!', 'oops')
    }
    // 잠깐 보여 준 뒤 로봇은 처음 자리로 (지나간 길은 흐리게 남겨요)
    const token = runToken
    resetTimer = setTimeout(() => {
      if (token !== runToken || running) return
      resetBoard({ keepTrail: true })
      clearBadges()
    }, reducedMotion() ? 900 : 1500)
    return false
  }

  // ---------- 조립 ----------
  const kicker = h('div', { class: 'quiz-kicker' },
    h('span', { class: 'quiz-badge rb-badge' }, '로봇 미션'),
    countEl,
    ctx.alreadyDone && ctx.mode !== 'review' ? h('span', { class: 'quiz-again' }, '이미 끝냈어요 · 또 해도 좋아요') : null,
  )
  const sayEl = step.say ? h('div', { class: 'tp-say rb-say' },
    h('span', { class: 'tp-say-face', html: mascotSvg({ mood: step.mood || 'happy', size: 40 }) }),
    h('div', { class: 'tp-say-bubble', html: fillName(step.say, name) }),
  ) : null

  const el = h('section', { class: ['step-robot', 'card'], 'aria-labelledby': `${id}-t` },
    h('div', { class: 'rb-brief' },
      h('div', {},
        h('div', { class: 'rb-heading' },
          h('h2', { class: 'step-title', id: `${id}-t`, html: fillName(step.title || '로봇에게 길을 알려 줘요', name) }),
          kicker,
        ),
        step.body ? h('div', { class: 'prose rb-body', html: fillName(step.body, name) }) : null,
      ),
      sayEl,
    ),
    h('div', { class: 'rb-main' },
      h('div', { class: 'rb-stage' },
        boardWrap,
        h('div', { class: 'rb-status' }, statusDir, statusStars),
        h('div', { class: 'rb-run-row' }, runBtn, homeBtn, hintBtn),
        feedback,
      ),
      h('div', { class: 'rb-side' },
        h('div', { class: 'rb-box rb-box-palette' },
          h('h3', { class: 'rb-h' }, '블록 상자', h('span', { class: 'rb-h-sub' }, '누르면 ⤵ 자리에 들어가요')),
          palette,
          paletteNote,
        ),
        h('div', { class: 'rb-box rb-box-code' },
          h('div', { class: 'rb-code-head' }, h('h3', { class: 'rb-h' }, '내 프로그램'), h('span', { class: 'spacer' }), restoreBtn, clearBtn),
          listRoot,
        ),
      ),
    ),
    hintBox,
  )

  syncRunBtn()
  resetBoard()
  renderProgram()
  renderHints()

  el.__lmTest = {
    /** 자동 테스트: solution 을 넣고 애니메이션 없이 실행해요 */
    solve: async (s = step) => {
      if (running) stop()
      nodes = fromProgram(s.solution ?? step.solution)
      target = 'root'
      cursor = null
      renderProgram()
      return run({ instant: true })
    },
    setProgram: (program) => {
      if (running) stop()
      nodes = fromProgram(program)
      target = 'root'
      cursor = null
      edited()
      return countBlocks(toProgram(nodes))
    },
    program: () => toProgram(nodes),
    run: () => run({ instant: true }),
    tasksDone: () => (solved ? 1 : 0),
  }

  return {
    el,
    stageClass: 'is-robot',
    ownsSay: true,
    destroy() {
      runToken += 1
      clearTimeout(resetTimer)
    },
  }
}
