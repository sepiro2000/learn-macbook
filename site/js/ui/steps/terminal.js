// terminal — 터미널 실습 스텝 (SPEC §7.3)
//   왼쪽: 미션 판(제목·설명·깜빡이 말·과제 목록·힌트) + 나무 그림(fs-view)
//   오른쪽: 터미널(term-view). 900px 이하에서는 미션 → 터미널 → 그림(접기 가능) 순서로 쌓여요.
//   스텝마다 새 vfs를 만들고, 명령을 칠 때마다 '지금 과제'의 check(ctx)를 봐요.
//
//   step.showHidden: true 면 그림 패널(나무·Finder)의 '숨김 파일 보기'를 켠 채로 시작해요(아이가 끌 수도 있어요).
//   step.say 는 다른 스텝처럼 아래 깜빡이 말풍선에 보여요(미션 카드 안에 넣으면 첫 과제가 밀려 안 보여요).
//   넓은 화면에서는 그림 머리의 '↔ 그림 크게' 단추로 [나무 그림 | 미션 + 터미널] 배치로 바꿔 그림을 크게 볼 수 있어요
//   (.step-term.is-pic-big). 고른 배치는 페이지를 새로 열 때까지 다음 터미널 스텝에도 이어져요.
//
// 다른 과제형 스텝(finder/keyboard/code)과 놀이터가 함께 쓰는 것도 여기서 내보내요:
//   createTaskPanel(step, ctx, opts)  과제 판 (opts.showSay:false 면 step.say 를 카드 안에 그리지 않아요)
//       잠긴 미션은 '🔒 남은 미션 N개' 한 줄로, 끝낸 미션이 2개 넘으면 '✓ 끝낸 미션 N개' 한 줄로 접어요
//       (opts.collapseLocked / opts.collapseDone 을 false 로 주면 예전처럼 한 줄씩). 카드가 스스로 스크롤될 만큼 길어도
//       맨 위 진행(1 / 5)과 💡 힌트 버튼은 카드 위·아래에 붙어서(sticky) 늘 보여요.
//   detectStickers(result, prev)      명령 결과 → 줄 깜짝 스티커 id 목록 (first-command, typo-fix, hidden-file, talking-mac)
//   giveStickers(store, ids)

import { h, clear, fillName, flash } from '../../core/dom.js'
import { mascotSvg } from '../mascot.js'
import { awardSticker } from '../../content/stickers.js'
import { createVfs } from '../../terminal/presets.js'
import { Shell } from '../../terminal/shell.js'
import { TermView } from '../../widgets/term-view.js'
import { FsView } from '../../widgets/fs-view.js'

const PRAISE = ['잘했어요!', '멋져요!', '바로 그거예요!', '척척이네요!', '좋아요, 정확해요!']
const pick = (list) => list[Math.floor(Math.random() * list.length)]

// ───────────────────────── 깜짝 스티커 ─────────────────────────

/**
 * 명령 결과를 보고 줄 스티커 id 목록을 돌려줘요 (순수 함수).
 * @param {object} r     방금 결과 (shell.run)
 * @param {object|null} prev  바로 앞 결과
 */
export function detectStickers(r, prev) {
  const ids = []
  if (!r || !r.cmd) return ids
  if (r.exitCode === 0) ids.push('first-command')
  if (r.say) ids.push('talking-mac')
  const dotShown = (r.blocks ?? []).some((b) => (b.items ?? b.rows ?? []).some((i) => /^\.[^./]/.test(i.name ?? '')))
  const catDot = r.cmd === 'cat' && r.exitCode === 0 && (r.argv ?? []).slice(1).some((a) => /(^|\/)\.[^./]/.test(a))
  if (dotShown || catDot) ids.push('hidden-file')
  if (prev && prev.exitCode !== 0 && prev.notes?.length && r.exitCode === 0) {
    const sameCmd = prev.cmd === r.cmd
    const typed = String(r.line ?? '').trim()
    const suggested = prev.notes.some((n) => (n.suggestion && n.suggestion === r.cmd) || (n.fix && String(n.fix).trim() === typed))
    if (sameCmd || suggested) ids.push('typo-fix')
  }
  return ids
}

export function giveStickers(store, ids) {
  if (!store) return
  for (const id of ids) {
    try {
      awardSticker(store, id)
    } catch {
      /* 무시 */
    }
  }
}

// ───────────────────────── 과제 판 ─────────────────────────

/**
 * @param {object} step
 * @param {object} ctx   렌더러 ctx
 * @param {{ kicker?: string, solutionView?: (sol: any, task: object) => Node|null, onUseSolution?: (sol: any, task: object) => void,
 *           useLabel?: string, emptyText?: string, showSay?: boolean, collapseLocked?: boolean, collapseDone?: boolean }} opts
 *   collapseLocked (기본 true)  아직 안 열린 미션들을 '🔒 남은 미션 N개' 한 줄로 접어요.
 *   collapseDone   (기본 true)  끝낸 미션이 2개 이상이면 '✓ 끝낸 미션 N개' 한 줄(눌러서 펼치기)로 접어요.
 * @returns {{ el, current(): object|null, index(): number, pass(): boolean, miss(): void, tasksDone(): number,
 *             total: number, isComplete(): boolean, onChange(fn), setFeedback(tone, html) }}
 */
export function createTaskPanel(step, ctx, opts = {}) {
  const name = ctx.nickname
  const tasks = Array.isArray(step.tasks) ? step.tasks : []
  const total = tasks.length
  let idx = 0
  let misses = 0
  let hintLevel = 0
  let showDone = false
  const listeners = []
  const collapseLocked = opts.collapseLocked !== false
  const collapseDone = opts.collapseDone !== false

  const feedback = h('div', { class: 'tp-feedback', role: 'status', 'aria-live': 'polite' })
  const count = h('span', { class: 'tp-count' })
  const list = h('ol', { class: 'tp-tasks' })
  const hintBox = h('div', { class: 'tp-hints', hidden: true })
  const hintBtn = h('button', { class: 'btn btn-sm tp-hint-btn', type: 'button' })
  const done = h('div', { class: 'tp-done', hidden: true })

  const el = h('section', { class: 'tp card', 'aria-label': '미션' },
    h('div', { class: 'tp-kicker' },
      h('span', { class: 'tp-badge' }, opts.kicker ?? '🎯 미션'),
      total ? count : h('span', { class: 'tp-count' }, '자유 연습'),
      ctx.alreadyDone && ctx.mode !== 'review' ? h('span', { class: 'tp-again' }, '이미 끝냈어요 · 또 해도 좋아요') : null,
    ),
    step.title ? h('h2', { class: 'tp-title', html: fillName(step.title, name) }) : null,
    step.body ? h('div', { class: 'tp-body prose', html: fillName(step.body, name) }) : null,
    step.say && opts.showSay !== false ? h('div', { class: 'tp-say' },
      h('span', { class: 'tp-say-face', html: mascotSvg({ mood: step.mood || 'happy', size: 40 }) }),
      h('div', { class: 'tp-say-bubble', html: fillName(step.say, name) }),
    ) : null,
    total ? list : h('p', { class: 'tp-free' }, opts.emptyText ?? '정해진 미션이 없어요. 마음껏 해 보고, 준비되면 다음으로 가요.'),
    // 칭찬(feedback)은 목록 바로 아래, 💡 힌트 줄 위에 둬요 — 넓은 화면에서 힌트 줄이 카드 아래에 붙어도 가리지 않게
    feedback,
    total ? h('div', { class: 'tp-tools' }, hintBtn) : null,
    hintBox,
    done,
  )

  // 끝낸 미션 접기 줄 (목록 맨 앞) · 남은 미션 한 줄 (힌트 버튼 옆)
  const doneBtn = h('button', { class: 'tp-done-btn', type: 'button', 'aria-expanded': 'false' })
  const doneSum = collapseDone ? h('li', { class: 'tp-done-sum', hidden: true }, doneBtn) : null
  if (doneSum) list.appendChild(doneSum)
  doneBtn.addEventListener('click', () => {
    showDone = !showDone
    render()
  })
  const items = tasks.map((t, i) => {
    const num = h('span', { class: 'tp-num', 'aria-hidden': 'true' })
    const goal = h('div', { class: 'tp-goal' })
    const li = h('li', { class: 'tp-task' }, num, goal)
    list.appendChild(li)
    return { li, num, goal, task: t, i }
  })
  // 남은 미션 줄은 💡 힌트 버튼 옆에 둬요(판이 짧아져서 나무 그림·키보드가 덜 밀려요)
  const more = collapseLocked ? h('span', { class: 'tp-more', hidden: true }) : null
  if (more) {
    el.querySelector('.tp-tools')?.appendChild(more)
    el.classList.add('tp-collapse-locked')
  }
  /** 끝낸 미션들이 한 줄로 접혀 있는지 */
  const doneFolded = () => collapseDone && Math.min(idx, total) >= 2 && !showDone

  function hintsOf(task) {
    if (!task) return []
    const raw = Array.isArray(task.hint) ? task.hint : task.hint ? [task.hint] : []
    return raw.map((x) => fillName(x, name))
  }
  function solutionOf(task) {
    if (!task) return null
    if (Array.isArray(task.solution)) return task.solution.length ? task.solution[0] : null
    return task.solution ?? null
  }
  function levels(task) {
    return hintsOf(task).length + (solutionOf(task) !== null ? 1 : 0)
  }

  function render() {
    for (const it of items) {
      const state = it.i < idx ? 'done' : it.i === idx ? 'current' : 'locked'
      it.li.className = `tp-task is-${state}`
      if (state === 'current') it.li.setAttribute('aria-current', 'step')
      else it.li.removeAttribute('aria-current')
      clear(it.num)
      it.num.append(state === 'done' ? '✓' : String(it.i + 1))
      clear(it.goal)
      if (state === 'locked') it.goal.append(h('span', { class: 'tp-locked' }, h('span', { 'aria-hidden': 'true' }, '🔒 '), '앞 미션을 하면 열려요'))
      else it.goal.innerHTML = fillName(it.task.goal ?? '', name)
    }
    count.textContent = idx >= total ? `${total}개 모두 완료` : `${idx + 1} / ${total}`
    // 접기 줄
    const doneN = Math.min(idx, total)
    if (doneSum) {
      const fold = doneN >= 2
      doneSum.hidden = !fold
      el.classList.toggle('tp-fold-done', fold && !showDone)
      doneBtn.setAttribute('aria-expanded', String(fold && showDone))
      clear(doneBtn)
      doneBtn.append(h('span', { class: 'tp-done-check', 'aria-hidden': 'true' }, '✓'), ` 끝낸 미션 ${doneN}개`,
        h('small', {}, showDone ? ' · 접기' : ' · 펼쳐 보기'))
    }
    if (more) {
      const left = Math.max(0, total - idx - 1)
      more.hidden = left === 0
      clear(more)
      more.append(h('span', { 'aria-hidden': 'true' }, '🔒 '), `남은 미션 ${left}개`, h('small', {}, ' · 하나씩 열려요'))
    }
    const t = tasks[idx]
    const n = levels(t)
    hintBtn.hidden = !t || n === 0
    hintBtn.disabled = hintLevel >= n
    clear(hintBtn)
    hintBtn.append(h('span', { 'aria-hidden': 'true' }, '💡'))
    if (hintLevel === 0) hintBtn.append(' 힌트 보기')
    else if (hintLevel < n) hintBtn.append(` 힌트 더 보기 (${hintLevel}/${n})`)
    else hintBtn.append(' 힌트를 다 봤어요')
    renderHints()
  }

  function renderHints() {
    clear(hintBox)
    const t = tasks[idx]
    if (!t || hintLevel === 0) {
      hintBox.hidden = true
      el.classList.remove('is-hinting')
      return
    }
    hintBox.hidden = false
    el.classList.add('is-hinting') // 넓은 화면: 옆(아래) 그림이 잠깐 양보해요 (.tp.is-hinting ~ .st-pic)
    const hs = hintsOf(t)
    const sol = solutionOf(t)
    const ol = h('ol', { class: 'tp-hint-list' })
    for (let i = 0; i < Math.min(hintLevel, hs.length); i++) ol.appendChild(h('li', { html: hs[i] }))
    if (ol.childNodes.length) hintBox.appendChild(ol)
    if (hintLevel > hs.length && sol !== null) {
      const view = opts.solutionView ? opts.solutionView(sol, t) : defaultSolutionView(sol)
      const box = h('div', { class: 'tp-solution' }, h('div', { class: 'tp-solution-label' }, '이렇게 해 봐요'), view)
      if (opts.onUseSolution) {
        const use = h('button', { class: 'btn btn-sm btn-primary tp-use', type: 'button' }, opts.useLabel ?? '넣어 보기')
        use.addEventListener('click', () => opts.onUseSolution(sol, t))
        box.appendChild(use)
      }
      hintBox.appendChild(box)
    }
  }

  hintBtn.addEventListener('click', () => {
    const t = tasks[idx]
    if (!t) return
    hintLevel = Math.min(levels(t), hintLevel + 1)
    hintBtn.classList.remove('is-pulse')
    ctx.sound?.play('click')
    render()
    requestAnimationFrame(() => reveal(hintBox, items[idx]?.li))
  })

  /** 붙어(sticky) 있는 머리·도구 줄 높이 — 그 밑에 가려지는 곳은 '보인다'고 치지 않아요 */
  function stuck(part) {
    const node = el.querySelector(`:scope > ${part}`)
    return node && getComputedStyle(node).position === 'sticky' ? node.getBoundingClientRect().height : 0
  }

  /**
   * 카드가 스스로 스크롤될 때(넓은 화면) target 이 보이게 카드 안만 굴려요. 페이지는 움직이지 않아요(터미널이 화면 밖으로 가지 않게).
   * keep 을 주면(지금 미션 줄) 그 줄이 위로 밀려 가려지지 않는 만큼만 굴려요.
   */
  function reveal(target, keep = null) {
    if (!target || target.hidden || !el.isConnected) return
    if (el.scrollHeight <= el.clientHeight + 1) return
    const box = el.getBoundingClientRect()
    const top = box.top + stuck('.tp-kicker') + 8
    // 도구 줄 앞에 있는 것(미션 줄·칭찬)은 아래에 붙은 도구 줄에 가려질 수 있어요
    const tools = el.querySelector(':scope > .tp-tools')
    const before = tools && (target.compareDocumentPosition(tools) & Node.DOCUMENT_POSITION_FOLLOWING)
    const bottom = box.bottom - (before ? stuck('.tp-tools') : 0) - 8
    const r = target.getBoundingClientRect()
    if (r.top < top) el.scrollTop -= top - r.top
    else if (r.bottom > bottom) {
      let by = Math.min(r.bottom - bottom, r.top - top)
      if (keep && !keep.hidden) by = Math.min(by, keep.getBoundingClientRect().top - top)
      if (by > 0) el.scrollTop += by
    }
  }

  /**
   * 판(또는 판을 담은 칸)이 스스로 스크롤되면, 위에 가려진 게 있을 때 tp-more-above, 아래에 더 있을 때 tp-more-below —
   * 붙어 있는 진행·힌트 줄에 그림자를 줘서 '더 있어요'를 알려요.
   */
  let cueBox = null
  function syncScrollCue() {
    if (!el.isConnected) return
    const scrolls = (box) => box && box.scrollHeight > box.clientHeight + 1 && /(auto|scroll)/.test(getComputedStyle(box).overflowY)
    const box = scrolls(el) ? el : scrolls(el.parentElement) ? el.parentElement : null
    if (box && box !== cueBox && box !== el) box.addEventListener('scroll', syncScrollCue, { passive: true })
    cueBox = box ?? cueBox
    let above = false
    let below = false
    if (box === el) {
      above = el.scrollTop > 2
      below = el.scrollTop + el.clientHeight < el.scrollHeight - 2
    } else if (box) {
      // 칸이 스크롤돼도 판 자체가 다 보이면 그림자는 필요 없어요
      const b = box.getBoundingClientRect()
      const r = el.getBoundingClientRect()
      above = r.top < b.top - 2
      below = r.bottom > b.bottom + 2
    }
    el.classList.toggle('tp-more-above', above)
    el.classList.toggle('tp-more-below', below)
  }
  el.addEventListener('scroll', syncScrollCue, { passive: true })
  if (typeof ResizeObserver === 'function') {
    const ro = new ResizeObserver(() => syncScrollCue())
    for (const box of [el, list, hintBox, feedback, done]) ro.observe(box)
  }

  function setFeedback(tone, html) {
    clear(feedback)
    if (!html) return
    feedback.appendChild(h('div', { class: `tp-fb tp-fb-${tone}`, html }))
  }

  const api = {
    el,
    total,
    current: () => tasks[idx] ?? null,
    index: () => idx,
    tasksDone: () => Math.min(idx, total),
    isComplete: () => idx >= total,
    onChange(fn) {
      listeners.push(fn)
    },
    /** 지금 과제를 끝냈어요 → 다 끝났으면 true */
    pass() {
      if (idx >= total) return true
      const t = tasks[idx]
      const praise = t.praise ? fillName(t.praise, name) : pick(PRAISE)
      const li = items[idx]?.li
      idx += 1
      misses = 0
      hintLevel = 0
      render()
      const shown = doneFolded() ? doneSum : li
      if (shown) flash(shown, 'anim-pop', 450)
      requestAnimationFrame(() => reveal(idx >= total ? done : items[idx]?.li))
      ctx.sound?.play('correct')
      if (idx >= total) {
        setFeedback('', '')
        el.classList.add('is-complete')
        clear(done)
        done.append(
          h('span', { class: 'tp-done-ico', 'aria-hidden': 'true' }, '🎉'),
          h('span', {}, h('b', {}, '미션 완료! '), h('span', { html: praise }), h('span', { class: 'tp-done-next' }, ' 이제 다음으로 가요.')),
        )
        done.hidden = false
        ctx.say?.(`${praise} 미션을 모두 끝냈어요. <b>다음</b>을 눌러요!`, 'cheer')
        ctx.complete?.({ tasks: total })
      } else {
        setFeedback('ok', `✅ ${praise} 다음 미션이에요.`)
        ctx.say?.(praise, 'cheer')
      }
      for (const fn of listeners) fn(idx)
      return idx >= total
    },
    /** 과제와 맞지 않는 시도 (3번 연속이면 힌트 버튼이 반짝여요) */
    miss() {
      if (idx >= total) return
      misses += 1
      if (misses >= 3 && levels(tasks[idx]) > hintLevel) {
        hintBtn.classList.remove('is-pulse')
        void hintBtn.offsetWidth
        hintBtn.classList.add('is-pulse')
        if (misses === 3) ctx.say?.('막혔나요? 💡 <b>힌트</b>를 눌러 봐요.', 'think')
      }
    },
    setFeedback,
  }

  render()
  requestAnimationFrame(() => reveal(items[idx]?.li))
  if (!total) {
    el.classList.add('is-complete', 'is-free')
    queueMicrotask(() => ctx.complete?.({ tasks: 0 }))
  }
  return api
}

function defaultSolutionView(sol) {
  const text = typeof sol === 'string' ? sol : JSON.stringify(sol)
  const code = h('code', { class: 'tp-code' }, text)
  const copy = h('button', { class: 'btn btn-sm tp-copy', type: 'button', 'aria-label': `${text} 복사하기` }, '복사')
  copy.addEventListener('click', async () => {
    try {
      await navigator.clipboard?.writeText(text)
      copy.textContent = '복사했어요!'
    } catch {
      copy.textContent = '직접 써 봐요'
    }
    setTimeout(() => (copy.textContent = '복사'), 1500)
  })
  return h('div', { class: 'tp-code-row' }, h('span', { class: 'tp-code-prompt', 'aria-hidden': 'true' }, '%'), code, copy)
}

// ───────────────────────── terminal 스텝 ─────────────────────────

/** '↔ 그림 크게'로 그림을 크게 본 채인지 (이 페이지에 있는 동안 다음 터미널 스텝에도 이어져요) */
let bigPicture = false

/** '~/Desktop' 같은 시작 위치 → 있는 폴더의 절대 경로 (없으면 집) */
function resolveStart(vfs, path) {
  try {
    const abs = vfs.canonical(vfs.resolve(path || '~'))
    return vfs.exists(abs, 'dir') ? abs : vfs.home
  } catch {
    return vfs.home
  }
}

export default function renderTerminalStep(step, ctx) {
  const username = ctx.username || 'me'
  let vfs
  try {
    vfs = createVfs(step.fs ?? 'home-basic', { username })
  } catch (err) {
    console.error('[terminal] 파일 시스템을 만들지 못했어요', err)
    vfs = createVfs('home-basic', { username })
  }
  const shell = new Shell({ vfs, username, cwd: resolveStart(vfs, step.cwd) })
  const view = step.view === 'finder' || step.view === 'none' ? step.view : 'tree'

  let term = null
  const panel = createTaskPanel(step, ctx, {
    kicker: '⌨️ 터미널 미션',
    showSay: false, // step.say 는 아래 깜빡이가 말해요 (ownsSay: false)
    useLabel: '터미널에 넣기',
    onUseSolution: (sol) => {
      if (!term) return
      term.input.value = String(sol)
      term.focus()
      const n = term.input.value.length
      term.input.setSelectionRange(n, n)
      term.input.dispatchEvent(new Event('input'))
    },
  })

  const termHost = h('div', { class: 'st-term-host' })
  const left = h('div', { class: 'st-left' }, panel.el)
  let fs = null
  let wideBtn = null
  if (view !== 'none') {
    const pictureBody = h('div', { class: 'st-pic-body' })
    const label = h('span', {}, '접기')
    const toggle = h('button', { class: 'st-pic-toggle', type: 'button', 'aria-expanded': 'true' }, h('span', { class: 'st-pic-caret', 'aria-hidden': 'true' }), label)
    const toolsHost = h('span', { class: 'st-pic-tools' })
    wideBtn = h('button', { class: 'st-pic-wide', type: 'button', 'aria-pressed': 'false' })
    wideBtn.addEventListener('click', () => {
      setBig(!bigPicture)
      ctx.sound?.play('click')
    })
    const picture = h('section', { class: 'st-pic card', 'aria-label': view === 'finder' ? 'Finder 그림' : '나무 그림' },
      h('div', { class: 'st-pic-head' },
        h('span', { class: 'st-pic-title' }, view === 'finder' ? '🗂️ Finder로 보면' : '🌳 나무 그림'),
        toolsHost,
        wideBtn,
        toggle,
      ),
      pictureBody,
    )
    toggle.addEventListener('click', () => {
      const open = toggle.getAttribute('aria-expanded') !== 'true'
      toggle.setAttribute('aria-expanded', String(open))
      label.textContent = open ? '접기' : '펼치기'
      picture.classList.toggle('is-collapsed', !open)
      if (open) fs?.refresh()
    })
    left.appendChild(picture)
    fs = new FsView(pictureBody, { vfs, root: step.viewRoot ?? '~', getCwd: () => shell.cwd, mode: view, toolsHost, showHidden: Boolean(step.showHidden) })
  }

  const el = h('div', { class: ['step-term', view === 'none' && 'no-pic'] }, left, termHost)

  /** 넓은 화면 배치: 보통 [미션 + 그림 | 터미널] ↔ 넓게 [그림 | 미션 + 터미널] */
  function setBig(on) {
    bigPicture = Boolean(on)
    if (!wideBtn) return
    el.classList.toggle('is-pic-big', bigPicture)
    wideBtn.setAttribute('aria-pressed', String(bigPicture))
    wideBtn.title = bigPicture ? '원래 배치로 (미션 아래에 그림)' : '그림을 왼쪽에 크게, 미션은 터미널 위로'
    clear(wideBtn)
    wideBtn.append(h('span', { 'aria-hidden': 'true' }, bigPicture ? '↩ ' : '↔ '), bigPicture ? '원래대로' : '그림 크게')
  }
  setBig(bigPicture)

  let prev = null
  term = new TermView(termHost, {
    shell,
    autofocus: true,
    onCommand: (result) => {
      fs?.refresh()
      giveStickers(ctx.store, detectStickers(result, prev))
      prev = result
      const task = panel.current()
      if (!task) return
      const checkCtx = {
        line: result.line, argv: result.argv, cmd: result.cmd, words: result.words, exitCode: result.exitCode,
        stdout: result.stdout, stderr: result.stderr, cwd: shell.cwd, vfs, history: [...shell.history], home: vfs.home, result,
      }
      let ok = false
      try {
        ok = typeof task.check === 'function' ? Boolean(task.check(checkCtx)) : false
      } catch (err) {
        console.warn('[terminal] check 오류', err)
        ok = false
      }
      if (ok) panel.pass()
      else {
        panel.miss()
        if (result.exitCode !== 0 && result.notes?.length) ctx.say?.('괜찮아요. 터미널 아래 <b>깜빡이 풀이</b>를 읽어 봐요.', 'think')
      }
    },
  })

  el.__lmTest = {
    type: (line) => term.type(line),
    finder: null,
    tasksDone: () => panel.tasksDone(),
  }

  return {
    el,
    ownsSay: false, // 플레이어가 step.say 를 아래 깜빡이 말풍선에 띄워요
    destroy() {
      term?.destroy()
      fs?.destroy()
    },
  }
}
