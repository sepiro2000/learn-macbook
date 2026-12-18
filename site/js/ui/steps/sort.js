import { icon } from '../icons.js'
// sort — 분류 게임 (SPEC §7.8): 끌어다 놓기(포인터) 또는 '파일 누르기 → 바구니 누르기'.
// 맞으면 바구니에 쏙(pop), 틀리면 흔들리며 제자리로. 모두 맞히면 explain을 보여 주고 complete.
import { h, fillName, flash, clear } from '../../core/dom.js'
import { hashString } from '../../content/stickers.js'
import { josa } from '../layout.js'

let uid = 0

function shuffled(list, seed) {
  const out = list.slice()
  let s = seed || 7
  for (let i = out.length - 1; i > 0; i--) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0
    const j = s % (i + 1)
    ;[out[i], out[j]] = [out[j], out[i]]
  }
  return out
}

/** 화면에서 보이는 글 폭 어림(한글·전각 1칸, 영문·숫자 약 0.55칸) */
function labelWidth(str) {
  let n = 0
  for (const ch of String(str ?? '')) n += /[\u1100-\u11FF\u3000-\u9FFF\uAC00-\uD7AF\uFF00-\uFFEF]/.test(ch) ? 1 : 0.55
  return n
}

export default function renderSortStep(step, ctx) {
  const name = ctx.nickname
  const id = `sort-${++uid}`
  const buckets = step.buckets ?? []
  const items = (step.items ?? []).map((it, i) => ({ ...it, i }))
  const total = items.length
  let placed = 0
  let selected = null // { item, btn }
  let cancelDrag = null
  let dragged = null // 드래그 직후 같은 카드에 따라오는 클릭은 선택으로 처리하지 않아요.
  let done = false

  const feedback = h('div', { class: 'sort-feedback', role: 'status', 'aria-live': 'polite' })
  const explain = h('div', { class: 'sort-explain', hidden: true })
  const pool = h('div', { class: 'sort-pool', role: 'group', 'aria-label': '분류할 것들' })

  const bucketEls = new Map()
  // 바구니 수(n-2, n-3, n-4…)로 CSS가 줄 수를 정해요: 4개는 넓으면 4칸, 좁으면 2×2 (낱말이 안 쪼개지게)
  const bucketRow = h('div', { class: ['sort-buckets', `n-${Math.min(buckets.length, 5)}`], style: `--cols:${Math.min(buckets.length, 4)}` })
  for (const b of buckets) {
    const count = h('span', { class: 'bucket-count' })
    const list = h('span', { class: 'bucket-items' })
    const need = items.filter((it) => it.bucket === b.id).length
    // 짧은 이름(한글 4자 안팎)은 개수 표시와 한 줄에, 긴 이름은 개수가 아랫줄로 내려가며 이름 칸을 넓게 써요
    const short = labelWidth(b.label) <= 4.5
    const head = h('span', { class: 'bucket-head' },
      h('span', { class: 'bucket-emoji', 'aria-hidden': 'true' }, b.emoji || '📁'),
      h('span', { class: 'bucket-label' }, b.label),
      count,
    )
    const btn = h('button', { class: ['bucket', short && 'is-short'], type: 'button', dataset: { bucket: b.id } }, head, list)
    const state = { b, btn, head, list, count, need, have: 0 }
    const sync = () => {
      count.textContent = `${state.have}/${need}`
      btn.setAttribute('aria-label', `${b.label} 바구니, ${need}개 중 ${state.have}개 넣었어요`)
    }
    state.sync = sync
    sync()
    btn.addEventListener('click', () => {
      if (done || cancelDrag) return
      if (!selected) {
        feedback.textContent = '위에서 카드를 하나 골라 주세요.'
        flash(pool, 'anim-pop', 400)
        return
      }
      drop(selected.item, selected.btn, state)
    })
    bucketEls.set(b.id, state)
    bucketRow.appendChild(btn)
  }

  function select(item, btn) {
    if (selected?.btn === btn) {
      clearSelection()
      return
    }
    if (selected) selected.btn.setAttribute('aria-pressed', 'false')
    selected = { item, btn }
    btn.setAttribute('aria-pressed', 'true')
    el.classList.add('is-armed')
    feedback.textContent = `‘${item.label}’${josa(item.label, '을/를')} 골랐어요. 이제 알맞은 곳을 눌러요.`
  }

  function clearSelection() {
    if (!selected) return
    selected.btn.setAttribute('aria-pressed', 'false')
    selected = null
    feedback.textContent = ''
    el.classList.remove('is-armed')
  }

  function drop(item, btn, target) {
    if (done || btn.disabled) return
    clearSelection()
    if (item.bucket === target.b.id) {
      btn.disabled = true
      btn.classList.add('is-placed')
      btn.setAttribute('aria-hidden', 'true')
      btn.tabIndex = -1
      const chip = h('span', { class: 'bucket-chip' }, h('span', { 'aria-hidden': 'true' }, item.emoji || '📄'), ' ', item.label)
      target.list.appendChild(chip)
      target.have += 1
      target.sync()
      flash(target.count, 'anim-pop', 420)
      ctx.sound?.play('pop')
      placed += 1
      feedback.textContent = `‘${item.label}’${josa(item.label, '을/를')} ‘${target.b.label}’에 넣었어요.`
      if (placed === total) finish()
      else {
        ctx.say?.('')
        focusNextItem()
      }
    } else {
      flash(btn, 'anim-shake', 520)
      flash(target.head, 'anim-shake', 520)
      ctx.sound?.play('wrong')
      const hint = item.hint ? ` 힌트 · ${item.hint}` : ''
      feedback.textContent = `‘${item.label}’${josa(item.label, '은/는')} ${target.b.label}에 들어가지 않아요.${hint}`
      ctx.say?.('다른 곳에 넣어 보세요.', 'oops')
      btn.focus({ preventScroll: true })
    }
  }

  function focusNextItem() {
    const next = [...pool.querySelectorAll('.sort-item')].find((b) => !b.disabled)
    next?.focus({ preventScroll: true })
  }

  function finish() {
    done = true
    el.classList.add('is-done')
    feedback.textContent = '모두 알맞게 분류했어요!'
    if (step.explain) {
      explain.hidden = false
      clear(explain)
      explain.appendChild(h('span', { class: 'fb-ico', 'aria-hidden': 'true' }, icon('light', 21)))
      explain.appendChild(h('div', { html: fillName(step.explain, name) }))
    }
    ctx.sound?.play('correct')
    ctx.say?.('분류를 마쳤어요.', 'cheer')
    ctx.complete({})
  }

  function bucketAt(x, y) {
    const hit = document.elementFromPoint(x, y)?.closest('.bucket')
    return hit && bucketRow.contains(hit) ? bucketEls.get(hit.dataset.bucket) : null
  }

  function startDrag(item, btn, start) {
    if (done || btn.disabled || cancelDrag || !start.isPrimary || start.button !== 0) return
    dragged = null
    const rect = btn.getBoundingClientRect()
    const offsetX = start.clientX - rect.left
    const offsetY = start.clientY - rect.top
    const topBar = document.querySelector('.player-top')
    const bottomBar = document.querySelector('.player-bottom')
    const controller = new AbortController()
    const { signal } = controller
    const options = { capture: true, signal }
    let ghost = null
    let over = null
    let frame = 0
    let point = start

    // 칸 위의 포인터를 우선하고, 카드 끝을 잡고 끌 때는 카드 중심도 인정해요.
    // 강조할 때와 놓을 때 같은 좌표로 판단해요. 고정 메뉴 뒤의 칸은 제외해요.
    function targetAt({ clientX: x, clientY: y }) {
      if (x < 0 || x >= innerWidth || y < (topBar?.getBoundingClientRect().bottom ?? 0) ||
          y >= (bottomBar?.getBoundingClientRect().top ?? innerHeight)) return null
      return bucketAt(x, y) ?? bucketAt(x - offsetX + rect.width / 2, y - offsetY + rect.height / 2)
    }

    function highlight() {
      const target = targetAt(point)
      if (target === over) return
      over?.btn.classList.remove('is-over')
      target?.btn.classList.add('is-over')
      over = target
    }

    // 작은 창에서 포인터를 가장자리에 멈춰도 가려진 분류 칸까지 끌 수 있게 해요.
    function scrollAtEdge() {
      frame = 0
      const top = topBar?.getBoundingClientRect().bottom ?? 0
      const bottom = bottomBar?.getBoundingClientRect().top ?? innerHeight
      const row = bucketRow.getBoundingClientRect()
      let dy = 0
      if (point.clientY > bottom - 36 && row.bottom > bottom) dy = Math.min(12, row.bottom - bottom + 1)
      if (point.clientY < top + 36 && row.top < top) dy = Math.max(-12, row.top - top - 1)
      if (!dy) return
      const before = window.scrollY
      window.scrollBy(0, dy)
      if (window.scrollY !== before) frame = requestAnimationFrame(scrollAtEdge)
    }

    function moved(ev) {
      return Math.hypot(ev.clientX - start.clientX, ev.clientY - start.clientY) > 6
    }

    function move(ev) {
      if (ev.pointerId !== start.pointerId) return
      if (!ghost) {
        if (!moved(ev)) return
        dragged = btn
        clearSelection()
        ghost = btn.cloneNode(true)
        ghost.className = 'sort-item sort-ghost'
        ghost.setAttribute('aria-hidden', 'true')
        ghost.inert = true
        ghost.style.width = `${rect.width}px`
        ghost.style.height = `${rect.height}px`
        document.body.appendChild(ghost)
        btn.classList.add('is-dragging')
        el.classList.add('is-dragging')
        window.addEventListener('scroll', highlight, options)
      }
      point = ev
      ghost.style.left = `${ev.clientX - offsetX}px`
      ghost.style.top = `${ev.clientY - offsetY}px`
      highlight()
      if (!frame) frame = requestAnimationFrame(scrollAtEdge)
    }

    function cleanup() {
      controller.abort()
      cancelAnimationFrame(frame)
      cancelDrag = null
      ghost?.remove()
      btn.classList.remove('is-dragging')
      el.classList.remove('is-dragging')
      over?.btn.classList.remove('is-over')
      if (btn.hasPointerCapture?.(start.pointerId)) btn.releasePointerCapture(start.pointerId)
    }

    function end(ev) {
      if (ev.pointerId !== start.pointerId) return
      // 빠르게 놓으면 pointermove 없이 pointerup만 올 수도 있어요.
      const dropping = ev.type === 'pointerup' && (ghost !== null || moved(ev))
      const target = dropping && targetAt(ev)
      cleanup()
      if (!dropping) return
      dragged = btn
      if (target) drop(item, btn, target)
      else {
        clearSelection()
        flash(btn, 'anim-shake', 520)
        feedback.textContent = '분류 칸에 카드를 놓아 보세요. 카드와 칸을 차례로 눌러도 돼요.'
        ctx.say?.('칸에 파란 테두리가 보이면 놓아 보세요.')
      }
    }

    cancelDrag = cleanup
    try {
      btn.setPointerCapture(start.pointerId)
    } catch {
      // 포인터를 잡을 수 없는 환경에서도 창 안의 이동과 놓기를 추적해요.
    }
    window.addEventListener('pointermove', move, options)
    window.addEventListener('pointerup', end, options)
    window.addEventListener('pointercancel', end, options)
    btn.addEventListener('lostpointercapture', end, options)
    window.addEventListener('blur', cleanup, { signal })
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) cleanup()
    }, { signal })
    window.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') cleanup()
    }, options)
  }

  for (const item of shuffled(items, hashString(ctx.questionKey || 'sort'))) {
    const btn = h('button', { class: 'sort-item', type: 'button', 'aria-pressed': 'false' },
      h('span', { class: 'si-emoji', 'aria-hidden': 'true' }, item.emoji || '📄'),
      h('span', { class: 'si-label' }, item.label),
    )
    btn.addEventListener('click', (ev) => {
      if (done || cancelDrag || (dragged === btn && ev.detail)) return
      select(item, btn)
    })
    btn.addEventListener('pointerdown', (ev) => startDrag(item, btn, ev))
    pool.appendChild(btn)
  }

  const el = h('section', { class: 'step-sort card', 'aria-labelledby': `${id}-t` },
    h('div', { class: 'quiz-kicker' }, h('span', { class: 'quiz-badge sort-badge' }, icon('grid', 16), '분류하기'), h('span', { class: 'quiz-kind' }, `${total}개를 알맞은 곳에`)),
    h('h2', { class: 'step-title', id: `${id}-t`, html: fillName(step.title || '알맞은 곳에 넣어요', name) }),
    step.body ? h('div', { class: 'prose', html: fillName(step.body, name) }) : null,
    pool,
    h('p', { class: 'sort-help' }, '카드를 끌어서 넣거나, 카드와 넣을 곳을 차례로 눌러요.'),
    bucketRow,
    feedback,
    explain,
  )

  return {
    el,
    stageClass: 'is-sort',
    destroy() {
      cancelDrag?.()
    },
  }
}
