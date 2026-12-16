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
  let suppressClick = false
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
    const btn = h('button', { class: ['bucket', short && 'is-short'], type: 'button', dataset: { bucket: b.id } },
      h('span', { class: 'bucket-head' },
        h('span', { class: 'bucket-emoji', 'aria-hidden': 'true' }, b.emoji || '📁'),
        h('span', { class: 'bucket-label' }, b.label),
        count,
      ),
      list,
    )
    const state = { b, btn, list, count, need, have: 0 }
    const sync = () => {
      count.textContent = `${state.have}/${need}`
      btn.setAttribute('aria-label', `${b.label} 바구니, ${need}개 중 ${state.have}개 넣었어요`)
    }
    state.sync = sync
    sync()
    btn.addEventListener('click', () => {
      if (done) return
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
      selected = null
      btn.setAttribute('aria-pressed', 'false')
      el.classList.remove('is-armed')
      return
    }
    if (selected) selected.btn.setAttribute('aria-pressed', 'false')
    selected = { item, btn }
    btn.setAttribute('aria-pressed', 'true')
    el.classList.add('is-armed')
    feedback.textContent = `‘${item.label}’${josa(item.label, '을/를')} 골랐어요. 이제 알맞은 곳을 눌러요.`
  }

  function clearSelection() {
    if (selected) selected.btn.setAttribute('aria-pressed', 'false')
    selected = null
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
      flash(target.btn, 'anim-pop', 420)
      ctx.sound?.play('pop')
      placed += 1
      feedback.textContent = `‘${item.label}’${josa(item.label, '을/를')} ‘${target.b.label}’에 넣었어요.`
      if (placed === total) finish()
      else focusNextItem()
    } else {
      flash(btn, 'anim-shake', 520)
      flash(target.btn, 'anim-shake', 520)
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
    const hit = document.elementFromPoint(x, y)?.closest?.('.bucket')
    return hit && el.contains(hit) ? bucketEls.get(hit.dataset.bucket) : null
  }

  // 아이템 만들기 + 끌기
  for (const item of shuffled(items, hashString(ctx.questionKey || 'sort'))) {
    const btn = h('button', { class: 'sort-item', type: 'button', 'aria-pressed': 'false' },
      h('span', { class: 'si-emoji', 'aria-hidden': 'true' }, item.emoji || '📄'),
      h('span', { class: 'si-label' }, item.label),
    )
    btn.addEventListener('click', () => {
      if (suppressClick) {
        suppressClick = false
        return
      }
      if (!done) select(item, btn)
    })
    btn.addEventListener('pointerdown', (e) => {
      if (done || btn.disabled || e.button !== 0) return
      const start = { x: e.clientX, y: e.clientY }
      const rect = btn.getBoundingClientRect()
      const off = { x: e.clientX - rect.left, y: e.clientY - rect.top }
      let ghost = null
      let over = null
      try {
        btn.setPointerCapture(e.pointerId)
      } catch {
        /* 무시 */
      }
      const move = (ev) => {
        if (!ghost && Math.hypot(ev.clientX - start.x, ev.clientY - start.y) > 6) {
          ghost = btn.cloneNode(true)
          ghost.classList.add('sort-ghost')
          ghost.setAttribute('aria-hidden', 'true')
          ghost.style.width = `${rect.width}px`
          document.body.appendChild(ghost)
          btn.classList.add('is-dragging')
          el.classList.add('is-dragging')
          clearSelection()
        }
        if (ghost) {
          ghost.style.left = `${ev.clientX - off.x}px`
          ghost.style.top = `${ev.clientY - off.y}px`
          const b = bucketAt(ev.clientX, ev.clientY)
          if (b !== over) {
            over?.btn.classList.remove('is-over')
            b?.btn.classList.add('is-over')
            over = b
          }
        }
      }
      const end = (ev) => {
        btn.removeEventListener('pointermove', move)
        btn.removeEventListener('pointerup', end)
        btn.removeEventListener('pointercancel', end)
        if (!ghost) return
        suppressClick = true
        setTimeout(() => (suppressClick = false), 0)
        ghost.remove()
        btn.classList.remove('is-dragging')
        el.classList.remove('is-dragging')
        over?.btn.classList.remove('is-over')
        const b = ev.type === 'pointerup' ? bucketAt(ev.clientX, ev.clientY) : null
        if (b) drop(item, btn, b)
        else if (ev.type === 'pointerup') flash(btn, 'anim-shake', 520)
      }
      btn.addEventListener('pointermove', move)
      btn.addEventListener('pointerup', end)
      btn.addEventListener('pointercancel', end)
    })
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
    destroy() {
      document.querySelectorAll('.sort-ghost').forEach((g) => g.remove())
    },
  }
}
