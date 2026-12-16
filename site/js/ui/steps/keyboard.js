// keyboard — 단축키/자판 연습 스텝 (SPEC §7.5)
//   mode 'combo' (기본): tasks[{ goal, keys:['meta','c'], capture:true|false, hint }]
//       capture:true  → 진짜 키보드 조합을 알아채요.
//       capture:false → 화면 키보드를 눌러서 맞혀요(⌘Q ⌘W처럼 브라우저가 가로채는 조합).
//   mode 'text': initialText 가 든 글상자 + tasks[{ goal, hint, check({ text, events, selection }) }]
//       events = [{ combo:'meta+c', keys, label, copied? }] — ⌘A ⌘C ⌘V ⌘X ⌘Z (⇧⌘Z) 를 기록해요.
//   mode 'typing': tasks[{ goal?, text:'ls' }] — 영어로 그대로 따라 치기(한글이 나오면 한/영 알려 줘요).
//
// 공통: 잠긴(아직 안 열린) 미션은 '🔒 남은 미션 N개' 한 줄로 접혀요 (좁은 화면에서 키보드가 아래로 밀리지 않게).
//       과제 판(terminal.js createTaskPanel)이 terminal·finder·code 스텝과 똑같이 접어요.
// combo 선택 필드 reveal: false (스텝 전체) 또는 과제별 reveal: false
//   → '눌러 볼 키' 키캡을 숨기고 '?'로 보여요. 틀리거나 💡 힌트를 누르면 그때 키캡이 보여요(기억해서 누르는 연습).

import { h, clear, flash, fillName } from '../../core/dom.js'
import { MacKeyboard, normalizeCombo, comboKey, comboLabel, comboWords, capFace, MODS } from '../../widgets/mac-keyboard.js'
import { hasHangul, toQwerty } from '../../terminal/hangul.js'
import { createTaskPanel } from './terminal.js'
import { josa } from './finder.js'
import { INPUT_SOURCE_TEXT } from './quiz.js'

const TRACKED = new Set(['meta+a', 'meta+c', 'meta+v', 'meta+x', 'meta+z', 'meta+shift+z', 'meta+s', 'meta+f', 'meta+b', 'meta+i'])

/** 키 조합 → 키캡 줄 (⌘ + C) */
function capsRow(keys, cls = 'kb-caps') {
  const row = h('span', { class: cls, 'aria-label': comboWords(keys) })
  normalizeCombo(keys).forEach((k, i) => {
    if (i) row.appendChild(h('span', { class: 'kb-plus', 'aria-hidden': 'true' }, '+'))
    row.appendChild(h('kbd', { class: ['kb-cap', MODS.includes(k) && 'is-mod'], 'aria-hidden': 'true' }, capFace(k), MODS.includes(k) ? h('small', {}, { meta: 'command', alt: 'option', ctrl: 'control', shift: 'shift', fn: 'fn' }[k]) : null))
  })
  return row
}

// 사이트 공통 한/영 안내 문구 (SPEC §2)
const INPUT_SOURCE_TIP = INPUT_SOURCE_TEXT

export default function renderKeyboardStep(step, ctx) {
  const mode = step.mode === 'text' || step.mode === 'typing' ? step.mode : 'combo'
  if (mode === 'text') return renderText(step, ctx)
  if (mode === 'typing') return renderTyping(step, ctx)
  return renderCombo(step, ctx)
}

// ───────────────────────── combo ─────────────────────────

function renderCombo(step, ctx) {
  let kb = null
  // 힌트의 마지막 단계에 '정답 조합'이 나오도록 solution 을 keys 로 채워요 (원본은 그대로 둬요)
  const tasks = (step.tasks ?? []).map((t) => (t.solution === undefined && Array.isArray(t.keys) ? { ...t, solution: [comboLabel(t.keys)] } : t))
  const panel = createTaskPanel({ ...step, tasks }, ctx, {
    kicker: '⌨️ 키보드 미션',
    solutionView: (sol, task) => h('div', { class: 'kb-sol' }, capsRow(task.keys ?? [])),
    useLabel: '키 위치 보여 주기',
    onUseSolution: (sol, task) => {
      kb?.highlight(task.keys)
      setTimeout(() => kb?.highlight(null), 3000)
    },
  })

  const target = h('div', { class: 'kb-target' })
  const how = h('p', { class: 'kb-how' })
  const result = h('div', { class: 'kb-result', role: 'status', 'aria-live': 'polite' })
  const host = h('div', { class: 'kb-host' })
  const stage = h('section', { class: 'kb-stage card', 'aria-label': '키보드 연습' }, h('div', { class: 'kb-head' }, target, how), host, result)
  const el = h('div', { class: 'step-kb' }, panel.el, stage)

  // reveal:false → 키캡을 숨겨요. 틀리거나 힌트를 누르면 보여요 (과제가 바뀌면 다시 숨겨요)
  let revealed = false
  const hidesKeys = (t) => (t?.reveal ?? step.reveal) === false
  const revealKeys = () => {
    const t = panel.current()
    if (revealed || !hidesKeys(t)) return
    revealed = true
    syncTask()
  }
  panel.el.querySelector('.tp-hint-btn')?.addEventListener('click', revealKeys)
  panel.onChange(() => {
    revealed = false
  })

  function syncTask() {
    const t = panel.current()
    clear(target)
    if (!t) {
      target.append(h('span', { class: 'kb-target-done' }, '🎉 다 했어요!'))
      how.textContent = '키보드를 더 눌러 봐도 좋아요.'
      kb?.setMode('capture')
      return
    }
    const keys = t.keys ?? []
    const capture = t.capture !== false
    if (hidesKeys(t) && !revealed) {
      target.append(
        h('span', { class: 'kb-target-label' }, '어떤 키일까요?'),
        h('span', { class: 'kb-caps kb-caps-big kb-caps-hidden', 'aria-label': '숨겨진 키 — 기억해서 눌러 봐요' },
          h('kbd', { class: 'kb-cap is-mystery', 'aria-hidden': 'true' }, '?')),
      )
      how.textContent = capture
        ? '진짜 키보드로 눌러요. 기억나는 키를 눌러 보세요! (모르면 💡 힌트)'
        : keys.length > 1
          ? '화면 키보드를 눌러요. 조합 키를 먼저 누르고(켜져요), 그다음 글자 키! (모르면 💡 힌트)'
          : '화면 키보드에서 기억나는 키를 눌러 보세요. (모르면 💡 힌트)'
      kb?.setMode(capture ? 'capture' : 'click')
      kb?.highlight(null)
      return
    }
    target.append(h('span', { class: 'kb-target-label' }, '눌러 볼 키'), capsRow(keys, 'kb-caps kb-caps-big'))
    if (capture) {
      how.textContent = keys.length > 1
        ? `진짜 키보드로 눌러요. ${comboWords(keys.filter((k) => MODS.includes(k)))} 키를 누른 채로 ${comboWords(keys.filter((k) => !MODS.includes(k)))}!`
        : '진짜 키보드에서 이 키를 찾아 눌러 보세요.'
    } else {
      how.textContent = keys.length > 1
        ? '화면 키보드를 눌러요. 조합 키를 먼저 누르고(켜져요), 그다음 글자 키!'
        : '화면 키보드에서 이 키를 찾아 눌러 보세요.'
    }
    kb?.setMode(capture ? 'capture' : 'click')
    kb?.highlight(null)
  }

  kb = new MacKeyboard(host, {
    mode: 'capture',
    onCombo: (combo) => {
      const t = panel.current()
      if (!t) return
      const want = t.keys ?? []
      let ok = comboKey(combo.keys) === comboKey(want)
      if (!ok && typeof t.check === 'function') {
        try {
          ok = Boolean(t.check({ keys: combo.keys, combo: comboKey(combo.keys), source: combo.source }))
        } catch {
          ok = false
        }
      }
      if (ok) {
        kb.flash(combo.keys, true)
        showResult(combo.keys, true)
        panel.pass()
        syncTask()
        return
      }
      if (combo.partial) return
      // 조합 키만 톡 누른 건 '틀림'으로 치지 않아요(조합을 만드는 중일 수 있어요)
      if (combo.keys.every((k) => MODS.includes(k)) && want.length > 1) return
      kb.flash(combo.keys, false)
      showResult(combo.keys, false, want)
      panel.miss()
      revealKeys()
    },
  })

  function showResult(keys, ok, want) {
    clear(result)
    if (ok) {
      result.append(h('span', { class: 'kb-res kb-res-ok' }, '✅ ', capsRow(keys), ' 맞아요!'))
    } else {
      const onlyMods = want?.filter((k) => MODS.includes(k)) ?? []
      const missing = onlyMods.filter((k) => !keys.includes(k))
      const tip = missing.length ? `${comboWords(missing)} 키를 같이 눌러야 해요.` : '다른 키였어요. 한 번 더!'
      result.append(h('span', { class: 'kb-res kb-res-bad' }, '방금 누른 건 ', capsRow(keys), ` 예요. ${tip}`))
    }
    flash(result, 'anim-pop', 400)
  }

  syncTask()
  el.__lmTest = {
    combo: (keys) => {
      const k = normalizeCombo(keys)
      kb.onCombo({ keys: k, label: comboLabel(k), source: 'test' })
      return panel.tasksDone()
    },
    setText: () => false,
    tasksDone: () => panel.tasksDone(),
  }
  return {
    el,
    ownsSay: true,
    destroy() {
      kb?.destroy()
    },
  }
}

// ───────────────────────── text ─────────────────────────

function renderText(step, ctx) {
  const events = []
  const panel = createTaskPanel(step, ctx, { kicker: '✂️ 단축키 미션' })
  const ta = h('textarea', {
    class: 'kb-text',
    rows: '6',
    spellcheck: 'false',
    'aria-label': '연습 글상자',
  })
  ta.value = fillName(step.initialText ?? '', ctx.nickname)
  const log = h('div', { class: 'kb-log', 'aria-live': 'polite' })
  const host = h('div', { class: 'kb-host kb-host-small' })
  const stage = h('section', { class: 'kb-stage card', 'aria-label': '단축키 연습' },
    h('div', { class: 'kb-editor' },
      h('div', { class: 'kb-editor-bar' }, h('span', { class: 'mac-lights', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')), h('span', { class: 'kb-editor-title' }, '연습장.txt — 텍스트 편집기')),
      ta,
    ),
    h('div', { class: 'kb-log-row' }, h('span', { class: 'kb-log-label' }, '방금 쓴 단축키'), log),
    host,
  )
  const el = h('div', { class: 'step-kb is-text' }, panel.el, stage)
  const kb = new MacKeyboard(host, { mode: 'display', fnRow: false })

  let timer = 0
  function check() {
    clearTimeout(timer)
    timer = setTimeout(() => {
      const t = panel.current()
      if (!t) return
      let ok = false
      try {
        ok = typeof t.check === 'function' && Boolean(t.check({ text: ta.value, events: [...events], selection: { start: ta.selectionStart, end: ta.selectionEnd, text: ta.value.slice(ta.selectionStart, ta.selectionEnd) } }))
      } catch (err) {
        console.warn('[keyboard] check 오류', err)
      }
      if (ok) panel.pass()
    }, 60)
  }

  function record(keys, extra = {}) {
    const combo = comboKey(keys)
    if (!TRACKED.has(combo)) return
    const ev = { combo, keys: normalizeCombo(keys), label: comboLabel(normalizeCombo(keys)), ...extra }
    events.push(ev)
    clear(log)
    for (const e of events.slice(-6)) log.appendChild(capsRow(e.keys, 'kb-caps kb-caps-small'))
    check()
  }

  ta.addEventListener('keydown', (e) => {
    if (e.isComposing) return
    const cmd = e.metaKey || e.ctrlKey
    if (!cmd) return
    const k = e.code?.startsWith('Key') ? e.code.slice(3).toLowerCase() : e.key.toLowerCase()
    const keys = ['meta', ...(e.shiftKey ? ['shift'] : []), k]
    if (k === 'c' || k === 'x') {
      const copied = ta.value.slice(ta.selectionStart, ta.selectionEnd)
      setTimeout(() => record(keys, { copied }), 0)
    } else if (k === 's' || k === 'f' || k === 'b' || k === 'i') {
      e.preventDefault() // 저장 창/찾기 막대가 뜨지 않게
      record(keys)
    } else setTimeout(() => record(keys), 0)
  })
  ta.addEventListener('input', check)
  ta.addEventListener('select', check)
  ta.addEventListener('keyup', check)

  el.__lmTest = {
    combo: (keys) => {
      record(keys)
      return panel.tasksDone()
    },
    setText: (text) => {
      ta.value = String(text)
      check()
      return true
    },
    tasksDone: () => panel.tasksDone(),
  }
  return {
    el,
    ownsSay: true,
    destroy() {
      clearTimeout(timer)
      kb.destroy()
    },
  }
}

// ───────────────────────── typing ─────────────────────────

function renderTyping(step, ctx) {
  // tasks:[{ text, goal? }] 또는 짧게 words:['ls','cd'] (scripts/check-content.mjs 도 둘 다 받아요)
  const source = Array.isArray(step.tasks) && step.tasks.length ? step.tasks : (step.words ?? []).map((w) => ({ text: String(w) }))
  const tasks = source.map((t) => ({ ...t, goal: t.goal ?? `<code>${String(t.text ?? '').replace(/[<>&]/g, '')}</code>${josa(String(t.text ?? ''), '을', '를')} 쳐 보세요` }))
  const panel = createTaskPanel({ ...step, tasks }, ctx, { kicker: '🔤 영어 타자' })
  const word = h('div', { class: 'kb-word', 'aria-live': 'polite' })
  const input = h('input', { class: 'kb-type-input', type: 'text', autocomplete: 'off', autocapitalize: 'off', spellcheck: 'false', 'aria-label': '따라 치기' })
  const note = h('p', { class: 'kb-type-note', role: 'status' })
  const host = h('div', { class: 'kb-host kb-host-small' })
  const stage = h('section', { class: 'kb-stage card' }, h('div', { class: 'kb-type' }, word, input, note), host)
  const el = h('div', { class: 'step-kb is-typing' }, panel.el, stage)
  const kb = new MacKeyboard(host, { mode: 'display', fnRow: false })

  function show() {
    const t = tasks[panel.index()]
    clear(word)
    if (!t) {
      word.append(h('span', { class: 'kb-word-done' }, '🎉 다 쳤어요!'))
      input.disabled = true
      return
    }
    const typed = input.value
    ;[...String(t.text)].forEach((ch, i) => {
      const state = i < typed.length ? (typed[i] === ch ? 'ok' : 'bad') : i === typed.length ? 'next' : ''
      word.appendChild(h('span', { class: ['kb-ch', state && `is-${state}`] }, ch === ' ' ? '␣' : ch))
    })
  }
  input.addEventListener('input', () => {
    const t = tasks[panel.index()]
    if (!t) return
    const v = input.value
    if (hasHangul(v)) {
      note.textContent = `한글이 나왔어요! ${INPUT_SOURCE_TIP} (영어였다면: ${toQwerty(v)})`
      note.className = 'kb-type-note is-warn'
    } else {
      note.textContent = ''
      note.className = 'kb-type-note'
    }
    show()
  })
  input.addEventListener('keydown', (e) => {
    if (e.key !== 'Enter' || e.isComposing) return
    e.preventDefault()
    const t = tasks[panel.index()]
    if (!t) return
    if (input.value === String(t.text)) {
      panel.pass()
      input.value = ''
      note.textContent = ''
    } else {
      panel.miss()
      flash(input, 'anim-shake', 500)
    }
    show()
  })
  show()
  queueMicrotask(() => input.focus({ preventScroll: true }))
  el.__lmTest = {
    combo: () => panel.tasksDone(),
    setText: (text) => {
      input.value = String(text)
      input.dispatchEvent(new Event('input'))
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }))
      return true
    },
    tasksDone: () => panel.tasksDone(),
  }
  return { el, ownsSay: true, destroy: () => kb.destroy() }
}
