// 터미널 화면 (macOS 터미널 앱 흉내). 실제 실행은 terminal/shell.js가 하고, 여기선 보여 주기만 해요.
//
//   const tv = new TermView(container, { shell, onCommand(result, line), onEnterMode(mode, api), autofocus })
//   await tv.type('ls')      입력 줄을 채우고 실행 (테스트·데모용) → result
//   tv.focus()  tv.clear()  tv.reset(shell?)  tv.destroy()  tv.el  tv.shell
//   tv.enterMode(handler)    일반 모드 훅 (예: 다른 프로그램 흉내)
//       handler = { prompt(): { text }, onLine(line, io): Promise|void, onKey?(e, io): boolean|void, onExit?(), title? }
//       io = { print(text, cls?), printNode(el), clear(), exit(), setBusy(bool), focus() }
//
// 규칙
// - 명령의 출력은 늘 텍스트 노드로만 넣어요(innerHTML 금지). 색은 span 클래스로.
// - 입력은 진짜 <input class="term-input"> 이라 한글 IME도 돼요. 조합 중(isComposing)의 Enter는 무시해요.
// - 깜빡이 풀이(result.notes)는 출력 아래에 따로 보여 주고 "진짜 터미널에는 안 나와요"라고 알려 줘요.
// - Tab = 자동 완성이라, 터미널에서 빠져나갈 땐 Shift+Tab 을 써요(안내문 있음).
// - 따옴표를 안 닫고 return 을 치면 진짜 zsh 처럼 'dquote> ' 이어 받기 프롬프트가 나와요(shell.run(…, { interactive: true })).
//   다음 줄은 '\n'으로 이어 붙여 다시 실행하고, control+C 는 이어 받던 줄을 버리고 ^C 뒤 새 프롬프트로 돌아가요.
// - 여러 줄 명령(echo "가⏎나")을 ↑ 로 다시 부르면 입력 칸(한 줄)에는 줄바꿈 자리를 ⏎(NEWLINE_MARK)로 보여 주고,
//   return 을 치면 ⏎ 를 다시 줄바꿈으로 바꿔 똑같은 명령을 실행해요. 화면에 찍히는 줄은 진짜 zsh 처럼 여러 줄이에요.
// - 깜빡이 풀이에 fix(고친 줄 전체)나 suggestion(고친 명령 이름)이 있으면 '다시 치기' 버튼을 달아요.

import { h, clear, prefersReducedMotion } from '../core/dom.js'
import { displayWidth } from '../terminal/commands.js'
import { toQwerty } from '../terminal/hangul.js'
import { speech as defaultSpeech } from '../core/speech.js'
import { mascotSvg } from '../ui/mascot.js'
import { openWindow } from './popup-window.js'

// ───────────────────────── 순수 도우미 (테스트 가능) ─────────────────────────

/** 여러 줄 명령을 한 줄 입력 칸에 보일 때 줄바꿈 자리에 쓰는 표시 (return 키 모양) */
export const NEWLINE_MARK = '⏎'

/** 명령 글 → 입력 칸에 넣을 한 줄 ('\n' → ⏎). <input> 은 줄바꿈을 지워 버려서 이렇게 보여 줘요. */
export function toInputLine(text) {
  return String(text ?? '').replace(/\r?\n/g, NEWLINE_MARK)
}

/** 입력 칸 한 줄 → 실행할 명령 글 (⏎ → '\n') */
export function fromInputLine(text) {
  return String(text ?? '').split(NEWLINE_MARK).join('\n')
}

/**
 * BSD ls 의 여러 칸 배치(세로로 먼저 채우기)를 계산해요.
 * @param {number[]} widths   각 이름의 화면 폭(칸)
 * @param {number} cols        터미널 폭(칸)
 * @param {{ tabs?: boolean, typeChar?: boolean, bareWidths?: number[] }} o
 * @returns {{ numcols: number, numrows: number, colwidth: number }}
 */
export function gridLayout(widths, cols = 80, { tabs = true, typeChar = false, bareWidths = null } = {}) {
  if (!widths.length) return { numcols: 0, numrows: 0, colwidth: 0 }
  const tab = tabs ? 8 : 1
  let colwidth = typeChar && bareWidths?.length ? Math.max(...bareWidths) + 1 : Math.max(...widths)
  colwidth = (colwidth + tab) & ~(tab - 1)
  if (cols < 2 * colwidth) return { numcols: 1, numrows: widths.length, colwidth }
  const numcols = Math.max(1, Math.floor(cols / colwidth))
  const numrows = Math.ceil(widths.length / numcols)
  return { numcols: Math.ceil(widths.length / numrows), numrows, colwidth }
}

/** 깜빡이 풀이 글의 `코드` 부분을 나눠요 → [{ code, text }] */
export function splitCode(text) {
  const out = []
  const s = String(text ?? '')
  let i = 0
  let code = false
  while (i <= s.length) {
    const j = s.indexOf('`', i)
    const end = j < 0 ? s.length : j
    if (end > i) out.push({ code, text: s.slice(i, end) })
    if (j < 0) break
    code = !code
    i = j + 1
  }
  return out
}

const JAMO_ONLY = /^[ㄱ-ㆎ]+$/

/**
 * 한/영 오타 줄을 고쳐요: 첫 낱말은 제안 명령으로, 나머지는 '-ㅁ' 같은 옵션이나 자모만 있는 낱말만 영어로.
 *   fixHangulLine('ㅣㄴ -ㅁ', 'ls') → 'ls -a'      fixHangulLine('ㅊㅇ 문서', 'cd') → 'cd 문서'
 */
export function fixHangulLine(line, suggestion) {
  const parts = String(line ?? '').trim().split(/(\s+)/)
  if (!parts.length || !parts[0]) return suggestion ?? ''
  parts[0] = suggestion ?? toQwerty(parts[0])
  for (let i = 2; i < parts.length; i += 2) {
    const w = parts[i]
    if (/^-[ㄱ-ㆎ가-힣]+$/.test(w)) parts[i] = toQwerty(w)
    else if (JAMO_ONLY.test(w)) parts[i] = toQwerty(w)
  }
  return parts.join('')
}

const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const MONTH = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** 'Last login: Sat Dec 13 09:41:02 on ttys000' */
export function lastLoginLine(date = new Date()) {
  const d = date instanceof Date ? date : new Date(date)
  const p = (n) => String(n).padStart(2, '0')
  return `Last login: ${WEEK[d.getDay()]} ${MONTH[d.getMonth()]} ${String(d.getDate()).padStart(2, ' ')} ${p(d.getHours())}:${p(d.getMinutes())}:${p(d.getSeconds())} on ttys000`
}

// ───────────────────────── 위젯 ─────────────────────────

const TONE = {
  error: { mood: 'think', ico: '💡' },
  tip: { mood: 'happy', ico: '✨' },
  info: { mood: 'happy', ico: 'ℹ️' },
  danger: { mood: 'oops', ico: '⚠️' },
  hangul: { mood: 'wow', ico: '⌨️' },
}

function reduced() {
  return prefersReducedMotion() || document.documentElement.classList.contains('reduced-motion')
}

export class TermView {
  /**
   * @param {HTMLElement} container
   * @param {{ shell: object, onCommand?: Function, onEnterMode?: Function, autofocus?: boolean, banner?: boolean,
   *           speech?: object, popups?: boolean, label?: string }} opts
   */
  constructor(container, opts = {}) {
    this.shell = opts.shell
    this.opts = opts
    this.speech = opts.speech ?? defaultSpeech
    this.mode = null
    this.busy = false
    this.exited = false
    this.histIndex = null
    this.draft = null
    this.queue = Promise.resolve()
    this.windows = []
    this.cols = 80
    this.rows = 24
    this.modeHistory = []
    this.destroyed = false
    /** 이어 받는 중인 줄 (dquote> 등): { text, kind, ps2 } | null */
    this.pending = null
    /** 입력 칸의 ⏎ 가 여러 줄 명령의 줄바꿈 자리인지 (기록·type() 으로 넣었을 때만 true) */
    this.multiline = false

    this.title = h('span', { class: 'tv-title-text' })
    const bar = h('div', { class: 'tv-bar' },
      h('span', { class: 'mac-lights', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
      h('span', { class: 'tv-title' }, h('span', { class: 'tv-title-ico', 'aria-hidden': 'true', html: HOME_GLYPH }), this.title),
    )
    this.log = h('div', { class: 'tv-log', role: 'log', 'aria-live': 'polite', 'aria-label': '터미널 출력' })
    this.promptEl = h('span', { class: 'tv-prompt' })
    const helpId = `tv-help-${Math.random().toString(36).slice(2, 8)}`
    this.input = h('input', {
      class: 'term-input', type: 'text', autocomplete: 'off', autocapitalize: 'off', autocorrect: 'off', spellcheck: 'false',
      'aria-label': opts.label ?? '터미널 명령 입력', 'aria-describedby': helpId, enterkeyhint: 'send',
    })
    this.cursor = h('span', { class: 'tv-cursor', 'aria-hidden': 'true' })
    this.measure = h('span', { class: 'tv-measure', 'aria-hidden': 'true' })
    this.field = h('span', { class: 'tv-field' }, this.input, this.cursor, this.measure)
    this.inputLine = h('div', { class: 'tv-inputline' }, this.promptEl, this.field)
    this.compList = h('div', { class: 'tv-complist', hidden: true })
    this.busyEl = h('div', { class: 'tv-busy', hidden: true, 'aria-hidden': 'true' }, h('span'), h('span'), h('span'))
    this.exitBox = h('div', { class: 'tv-exit', hidden: true })
    this.screen = h('div', { class: 'tv-screen', tabindex: '-1' }, this.log, this.inputLine, this.compList, this.busyEl, this.exitBox)
    this.help = h('p', { class: 'sr-only', id: helpId }, 'return 키로 실행해요. 위아래 화살표는 지난 명령, tab 키는 자동 완성이에요. 터미널에서 빠져나가려면 shift + tab을 눌러요.')
    this.el = h('div', { class: 'tv', role: 'group', 'aria-label': '터미널 창' }, bar, this.screen, this.help)
    this.charMeasure = h('span', { class: 'tv-charm', 'aria-hidden': 'true' }, '0000000000')
    this.screen.appendChild(this.charMeasure)
    container.appendChild(this.el)

    this.#bind()
    this.#renderPrompt()
    if (opts.banner !== false) this.#line(lastLoginLine(new Date(this.#now() - 1000 * 60 * 7)), 'tv-banner')
    this.#measure()
    if (opts.autofocus) requestAnimationFrame(() => this.focus())
  }

  // ───────── 공개 API ─────────

  /** 입력 줄을 채우고 Return 을 누른 것처럼 실행해요 → result */
  type(line) {
    const run = async () => {
      if (this.exited) this.#newSession()
      this.#setInput(line)
      this.#updateCursor()
      return this.#submit()
    }
    this.queue = this.queue.then(run, run)
    return this.queue
  }

  focus() {
    if (this.exited) this.screen.focus({ preventScroll: true })
    else this.input.focus({ preventScroll: true })
  }

  clear() {
    clear(this.log)
    this.#hideCompletions()
  }

  /** 셸을 바꾸거나(놀이터 프리셋) 새 창처럼 다시 시작해요 */
  reset(shell) {
    if (shell) this.shell = shell
    this.exitMode()
    this.exited = false
    this.exitBox.hidden = true
    this.inputLine.hidden = false
    this.histIndex = null
    this.pending = null
    this.multiline = false
    this.input.value = ''
    this.clear()
    if (this.opts.banner !== false) this.#line(lastLoginLine(new Date(this.#now() - 1000 * 60 * 3)), 'tv-banner')
    this.#renderPrompt()
    this.#updateCursor()
  }

  /** 일반 모드 훅: 셸 대신 handler가 줄을 받아요 */
  enterMode(handler) {
    if (!handler || typeof handler.onLine !== 'function') return false
    this.mode = handler
    this.el.classList.add('is-mode')
    this.#renderPrompt()
    this.#updateTitle()
    return true
  }

  exitMode() {
    if (!this.mode) return
    const m = this.mode
    this.mode = null
    this.el.classList.remove('is-mode')
    this.#setBusy(false)
    try {
      m.onExit?.()
    } catch (err) {
      console.error('[term-view] onExit 실패', err)
    }
    this.#renderPrompt()
    this.#updateTitle()
  }

  destroy() {
    this.destroyed = true
    this.exitMode()
    for (const w of this.windows) w.close()
    this.windows = []
    this.resizeObs?.disconnect()
    this.el.remove()
  }

  // ───────── 입력 ─────────

  #bind() {
    const inp = this.input
    inp.addEventListener('keydown', (e) => this.#onKey(e))
    for (const ev of ['input', 'keyup', 'click', 'select', 'focus', 'compositionupdate', 'compositionend']) {
      inp.addEventListener(ev, () => this.#updateCursor(ev === 'input' || ev === 'compositionupdate'))
    }
    inp.addEventListener('input', () => {
      this.#hideCompletions()
      if (!inp.value) this.multiline = false
    })
    inp.addEventListener('focus', () => this.el.classList.add('is-focused'))
    inp.addEventListener('blur', () => this.el.classList.remove('is-focused'))
    inp.addEventListener('scroll', () => this.#updateCursor())
    this.screen.addEventListener('focus', () => this.el.classList.add('is-focused'))
    this.screen.addEventListener('blur', () => this.el.classList.remove('is-focused'))
    // 화면 아무 데나 누르면 입력 줄로 (글자를 고르는 중이 아니면)
    this.el.addEventListener('mouseup', (e) => {
      if (e.button !== 0) return
      if (e.target.closest('button, a, input, .tv-note')) return
      const sel = window.getSelection?.()
      if (sel && !sel.isCollapsed && this.el.contains(sel.anchorNode)) return
      if (this.exited) {
        this.#newSession()
        return
      }
      this.focus()
    })
    this.screen.addEventListener('keydown', (e) => {
      if (!this.exited || e.target !== this.screen) return
      if (e.metaKey || e.ctrlKey || e.altKey || e.key === 'Shift' || e.key === 'Tab') return
      e.preventDefault()
      this.#newSession()
    })
    if (typeof ResizeObserver === 'function') {
      this.resizeObs = new ResizeObserver(() => this.#measure())
      this.resizeObs.observe(this.screen)
    }
  }

  #onKey(e) {
    if (e.isComposing || e.keyCode === 229) return
    const io = this.#io()
    if (this.mode?.onKey) {
      try {
        if (this.mode.onKey(e, io) === true) return
      } catch (err) {
        console.error('[term-view] onKey 실패', err)
      }
    }
    const key = e.key
    const ctrl = e.ctrlKey && !e.metaKey && !e.altKey
    if (key === 'Enter' && !e.shiftKey && !e.altKey && !e.metaKey && !e.ctrlKey) {
      e.preventDefault()
      if (this.busy) return
      this.queue = this.queue.then(() => this.#submit(), () => this.#submit())
      return
    }
    if (key === 'Tab' && !e.shiftKey && !e.metaKey && !e.ctrlKey && !e.altKey) {
      e.preventDefault()
      if (!this.mode && !this.busy) this.#complete()
      return
    }
    if (key === 'ArrowUp' && !e.metaKey && !e.altKey) {
      e.preventDefault()
      this.#history(-1)
      return
    }
    if (key === 'ArrowDown' && !e.metaKey && !e.altKey) {
      e.preventDefault()
      this.#history(1)
      return
    }
    if (ctrl && (e.code === 'KeyC' || key === 'c')) {
      e.preventDefault()
      this.#interrupt()
      return
    }
    if ((ctrl && (e.code === 'KeyL' || key === 'l')) || (e.metaKey && !e.ctrlKey && (e.code === 'KeyK' || key === 'k'))) {
      e.preventDefault()
      this.clear()
      return
    }
    if (ctrl && (e.code === 'KeyU' || key === 'u')) {
      e.preventDefault()
      this.input.value = this.input.value.slice(this.input.selectionStart ?? 0)
      this.input.setSelectionRange(0, 0)
      this.#updateCursor(true)
      return
    }
    if (ctrl && (e.code === 'KeyA' || key === 'a')) {
      e.preventDefault()
      this.input.setSelectionRange(0, 0)
      this.#updateCursor()
      return
    }
    if (ctrl && (e.code === 'KeyE' || key === 'e')) {
      e.preventDefault()
      const n = this.input.value.length
      this.input.setSelectionRange(n, n)
      this.#updateCursor()
    }
  }

  #history(dir) {
    const list = this.mode ? this.modeHistory : (this.shell?.history ?? [])
    if (!list.length) return
    if (this.histIndex === null) {
      if (dir > 0) return
      this.draft = { value: this.input.value, multiline: this.multiline }
      this.histIndex = list.length
    }
    const next = this.histIndex + dir
    if (next < 0) return
    if (next >= list.length) {
      this.histIndex = null
      this.input.value = this.draft?.value ?? ''
      this.multiline = Boolean(this.draft?.multiline)
    } else {
      this.histIndex = next
      this.#setInput(list[next])
    }
    const n = this.input.value.length
    this.input.setSelectionRange(n, n)
    this.#updateCursor(true)
  }

  /** 입력 칸에 명령 글을 넣어요. 줄바꿈이 있으면 ⏎ 로 보여 주고 실행할 때 되돌려요. */
  #setInput(text) {
    const v = String(text ?? '')
    this.multiline = /\n/.test(v)
    this.input.value = this.multiline ? toInputLine(v) : v
  }

  /** 입력 칸의 글 → 실행할 명령 글 */
  #inputText() {
    const v = this.input.value
    return this.multiline ? fromInputLine(v) : v
  }

  #interrupt() {
    const echo = this.#echo(this.#inputText())
    echo.appendChild(h('span', { class: 'tv-ctrlc' }, '^C'))
    this.multiline = false
    this.input.value = ''
    this.histIndex = null
    this.#hideCompletions()
    if (this.pending) {
      // dquote> 같은 이어 받기를 그만두고 처음 프롬프트로 (친 줄들은 실행하지 않아요)
      this.pending = null
      this.#renderPrompt()
    }
    if (this.mode && this.busy) {
      try {
        this.mode.onKey?.({ key: 'c', code: 'KeyC', ctrlKey: true, type: 'interrupt', preventDefault() {} }, this.#io())
      } catch {
        /* 무시 */
      }
    }
    this.#updateCursor()
    this.#scroll()
  }

  #complete() {
    const sh = this.shell
    if (!sh?.complete) return
    const value = this.input.value
    const cursor = this.input.selectionStart ?? value.length
    let res
    try {
      res = sh.complete(value, cursor)
    } catch {
      return
    }
    if (!res) return
    if (res.line !== value) {
      this.input.value = res.line
      const c = res.cursor ?? res.line.length
      this.input.setSelectionRange(c, c)
      this.#updateCursor(true)
    }
    if (res.options?.length > 1) this.#showCompletions(res.options)
    else this.#hideCompletions()
  }

  #showCompletions(options) {
    clear(this.compList)
    const widths = options.map((o) => displayWidth(o))
    const lay = gridLayout(widths, this.cols, { tabs: false })
    this.compList.style.gridTemplateRows = `repeat(${lay.numrows}, auto)`
    this.compList.style.gridTemplateColumns = `repeat(${lay.numcols}, minmax(${lay.colwidth}ch, max-content))`
    for (const o of options) this.compList.appendChild(h('span', { class: o.endsWith('/') ? 'is-dir' : '' }, o))
    this.compList.hidden = false
    this.#scroll()
  }

  #hideCompletions() {
    if (!this.compList.hidden) {
      this.compList.hidden = true
      clear(this.compList)
    }
  }

  // ───────── 실행 ─────────

  async #submit() {
    if (this.destroyed) return null
    const line = this.#inputText()
    this.multiline = false
    this.input.value = ''
    this.histIndex = null
    this.draft = null
    this.#hideCompletions()
    this.#updateCursor()

    if (this.mode) {
      this.#echo(line)
      if (line.trim()) this.modeHistory.push(line)
      const m = this.mode
      this.#setBusy(true)
      try {
        await m.onLine(line, this.#io())
      } catch (err) {
        console.error('[term-view] 모드 실행 실패', err)
        this.#line('앗, 문제가 생겼어요. 다시 해 볼까요?', 'tv-err')
      }
      if (this.mode === m) this.#setBusy(false)
      this.#renderPrompt()
      this.#scroll()
      return null
    }

    this.#echo(line)
    const full = this.pending ? `${this.pending.text}\n${line}` : line
    if (!full.trim()) {
      this.#scroll()
      return { line, stdout: '', stderr: '', exitCode: 0, argv: [], cmd: '', notes: [], output: [], blocks: [], empty: true }
    }
    let result
    try {
      result = await this.shell.run(full, { interactive: true })
    } catch (err) {
      console.error('[term-view] 실행 실패', err)
      this.pending = null
      this.#renderPrompt()
      this.#line(`zsh: ${err?.message ?? err}`, 'tv-err')
      return null
    }
    if (result?.incomplete) {
      // 진짜 zsh 처럼 아직 실행하지 않고 'dquote> ' 프롬프트로 다음 줄을 기다려요 (onCommand 도 아직 안 불러요)
      this.pending = { text: full, kind: result.incomplete, ps2: result.ps2 || `${result.incomplete}> ` }
      if (result.notes?.length) this.log.appendChild(this.#notes(result))
      this.#renderPrompt()
      this.#scroll()
      return result
    }
    this.pending = null
    await this.#render(result)
    this.#renderPrompt()
    this.#scroll()
    try {
      this.opts.onCommand?.(result, line)
    } catch (err) {
      console.error('[term-view] onCommand 실패', err)
    }
    return result
  }

  async #render(r) {
    if (r.clear) this.clear()
    const out = h('div', { class: 'tv-out' })
    let cur = null
    const newLine = (cls) => {
      cur = h('div', { class: ['tv-l', cls] })
      out.appendChild(cur)
      return cur
    }
    let endsWithNewline = true
    for (const seg of r.output ?? []) {
      const block = seg.block
      if (block && (block.type === 'grid' || block.type === 'long' || block.type === 'calendar')) {
        cur = null
        out.appendChild(this.#block(block, r))
        endsWithNewline = true
        continue
      }
      const cls = seg.stream === 'stderr' ? 'tv-err' : ''
      const pieces = String(seg.text ?? '').split('\n')
      pieces.forEach((piece, i) => {
        if (i > 0) cur = null
        if (i === pieces.length - 1 && piece === '') return
        if (!cur) newLine()
        if (piece) cur.appendChild(cls ? h('span', { class: cls }, piece) : document.createTextNode(piece))
      })
      if (seg.text) endsWithNewline = seg.text.endsWith('\n')
    }
    // zsh는 줄바꿈 없이 끝난 출력 뒤에 반전된 % 를 붙여요
    if (!endsWithNewline && cur) cur.appendChild(h('span', { class: 'tv-eol', title: '줄바꿈 없이 끝났다는 표시예요' }, '%'))
    if (out.childNodes.length) this.log.appendChild(out)

    for (const sb of r.siteBlocks ?? []) this.log.appendChild(this.#siteBlock(sb))
    if (r.say) this.#say(r)
    if (r.notes?.length) this.log.appendChild(this.#notes(r))
    if (r.opens?.length || r.open) this.#openWindows(r.opens?.length ? r.opens : [r.open])
    if (r.enterMode) await this.#enterModeFromShell(r)
    if (r.exit) this.#exit()
  }

  #block(block, r) {
    const color = Boolean(r.colorize)
    if (block.type === 'grid') {
      const items = block.items ?? []
      const widths = items.map((i) => displayWidth(i.text))
      const typeChar = items.some((i) => i.text !== i.name)
      const lay = gridLayout(widths, this.cols, { tabs: !color, typeChar, bareWidths: items.map((i) => displayWidth(i.name)) })
      const grid = h('div', { class: ['tv-grid', color && 'is-color'], style: `grid-template-rows:repeat(${lay.numrows},auto);grid-template-columns:repeat(${lay.numcols},minmax(${lay.colwidth}ch,max-content))` })
      for (const it of items) grid.appendChild(h('span', { class: color ? `k-${it.kind}` : '' }, it.text))
      return grid
    }
    if (block.type === 'long') {
      const box = h('div', { class: ['tv-long', color && 'is-color'] })
      if (block.total) box.appendChild(h('div', { class: 'tv-l' }, block.total))
      for (const row of block.rows ?? []) {
        const prefix = row.text.slice(0, row.text.length - row.name.length)
        box.appendChild(h('div', { class: 'tv-l' }, prefix, color ? h('span', { class: `k-${row.kind}` }, row.name) : row.name))
      }
      return box
    }
    // calendar: 한글 요일 폭이 글꼴마다 달라서 칸(grid)으로 그려요
    const cal = h('div', { class: 'tv-cal', role: 'table', 'aria-label': `${block.year}년 ${block.month}월 달력` })
    cal.appendChild(h('div', { class: 'tv-cal-title' }, `${block.month}월 ${block.year}`))
    const grid = h('div', { class: 'tv-cal-grid' })
    for (const d of ['일', '월', '화', '수', '목', '금', '토']) grid.appendChild(h('span', { class: 'tv-cal-wd' }, d))
    const first = new Date(Date.UTC(block.year, block.month - 1, 1)).getUTCDay()
    const days = new Date(Date.UTC(block.year, block.month, 0)).getUTCDate()
    for (let i = 0; i < first; i++) grid.appendChild(h('span'))
    for (let d = 1; d <= days; d++) grid.appendChild(h('span', { class: d === block.today ? 'tv-cal-today' : '' }, String(d)))
    cal.appendChild(grid)
    return cal
  }

  #siteBlock(sb) {
    const box = h('div', { class: 'tv-site' },
      h('div', { class: 'tv-site-label' }, h('span', { class: 'tv-note-face', html: mascotSvg({ mood: 'wow', size: 20 }) }), '깜빡이 그림 · 진짜 맥에는 tree 명령이 없어요'),
      h('pre', { class: 'tv-site-pre' }, sb.text ?? ''),
    )
    return box
  }

  #notes(r) {
    const box = h('div', { class: 'tv-notes', role: 'note' })
    const head = h('div', { class: 'tv-notes-head' },
      h('span', { class: 'tv-note-face', html: mascotSvg({ mood: TONE[r.notes[0].kind === 'hangul' ? 'hangul' : r.notes[0].tone]?.mood ?? 'think', size: 22 }) }),
      h('b', {}, '깜빡이 풀이'),
      h('span', { class: 'tv-notes-sub' }, '진짜 터미널에는 안 나와요'),
    )
    box.appendChild(head)
    for (const n of r.notes) {
      const tone = n.kind === 'hangul' ? 'hangul' : TONE[n.tone] ? n.tone : 'info'
      const text = h('p', { class: 'tv-note-text' })
      for (const part of splitCode(n.text)) text.appendChild(part.code ? h('code', {}, part.text) : document.createTextNode(part.text))
      const row = h('div', { class: ['tv-note', `tone-${tone}`] }, h('span', { class: 'tv-note-ico', 'aria-hidden': 'true' }, TONE[tone].ico), text)
      if (n.fix || n.suggestion) {
        // fix = 엔진이 고친 줄 전체(경로 오타·Finder 이름), suggestion = 고친 명령 이름
        const fixed = n.fix ? String(n.fix) : n.kind === 'hangul' ? fixHangulLine(r.line, n.suggestion) : this.#replaceFirstWord(r.line, n.suggestion)
        const btn = h('button', { class: 'tv-note-btn', type: 'button' },
          h('span', { 'aria-hidden': 'true' }, '↩'),
          n.kind === 'hangul' ? '이 명령으로 다시 치기' : '이걸로 다시 치기',
          h('code', {}, fixed),
        )
        btn.addEventListener('click', () => {
          if (this.exited) this.#newSession()
          this.input.value = fixed
          this.focus()
          const len = fixed.length
          this.input.setSelectionRange(len, len)
          this.#updateCursor(true)
        })
        row.appendChild(btn)
      }
      box.appendChild(row)
    }
    return box
  }

  #replaceFirstWord(line, word) {
    const m = /^(\s*)(\S+)(.*)$/s.exec(String(line ?? ''))
    return m ? `${word}${m[3]}` : word
  }

  #say(r) {
    const can = this.speech?.isSupported?.() && this.speech?.isEnabled?.() !== false
    const chip = h('div', { class: ['tv-say', can && 'is-on'] },
      h('span', { class: 'tv-say-ico', 'aria-hidden': 'true' }, can ? '🔊' : '🔇'),
      h('span', {}, can ? '맥이 소리 내어 읽어요: ' : '소리 읽기가 꺼져 있어서 글로만 보여 줘요: '),
      h('q', {}, r.say),
    )
    this.log.appendChild(chip)
    if (can) {
      const rate = Number.isFinite(r.sayRate) && r.sayRate > 0 ? Math.min(2, Math.max(0.5, r.sayRate / 175)) : 0.95
      const lang = /[가-힣]/.test(r.say) ? 'ko-KR' : (r.sayVoice ? 'en-US' : 'ko-KR')
      try {
        this.speech.speak(r.say, { lang, rate, onend: () => chip.classList.remove('is-on') })
      } catch {
        chip.classList.remove('is-on')
      }
    }
  }

  #openWindows(reqs) {
    if (this.opts.popups === false) return
    for (const req of reqs.slice(-3)) {
      if (!req) continue
      try {
        const w = openWindow({ ...req, vfs: this.shell.vfs })
        this.windows.push(w)
      } catch (err) {
        console.error('[term-view] 창을 열지 못했어요', err)
      }
    }
    this.windows = this.windows.slice(-6)
  }

  async #enterModeFromShell(r) {
    let attached = false
    try {
      const ret = this.opts.onEnterMode?.(r.enterMode, this)
      if (ret && typeof ret.then === 'function') {
        this.#setBusy(true)
        attached = await ret
        this.#setBusy(false)
      } else attached = ret
    } catch (err) {
      console.error('[term-view] 모드를 열지 못했어요', err)
    }
    // onEnterMode 가 true 를 돌려주거나 enterMode() 를 불렀으면 붙은 거예요. 문자열이면 그 글을 풀이로 보여 줘요.
    if (!this.mode && attached !== true) {
      const text = typeof attached === 'string' && attached ? attached : '이 체험은 아직 준비 중이에요. 다른 명령을 쳐 봐요!'
      this.log.appendChild(this.#notes({ line: r.line, notes: [{ kind: 'explain', tone: 'info', text }] }))
    }
  }

  #exit() {
    this.exited = true
    this.exitMode()
    this.inputLine.hidden = true
    clear(this.exitBox)
    const btn = h('button', { class: 'tv-exit-btn', type: 'button' }, '새 터미널 창 열기')
    btn.addEventListener('click', () => this.#newSession())
    this.exitBox.append(h('span', {}, '터미널이 끝났어요. 아무 키나 누르거나 '), btn)
    this.exitBox.hidden = false
    this.screen.focus({ preventScroll: true })
  }

  #newSession() {
    if (!this.exited) return
    this.exited = false
    this.pending = null
    this.exitBox.hidden = true
    this.inputLine.hidden = false
    try {
      this.shell.cwd = this.shell.home
    } catch {
      /* 무시 */
    }
    this.clear()
    this.#line(lastLoginLine(new Date(this.#now())), 'tv-banner')
    this.#renderPrompt()
    this.focus()
  }

  // ───────── 그리기 도우미 ─────────

  #io() {
    return {
      print: (text, cls) => {
        for (const piece of String(text ?? '').replace(/\n$/, '').split('\n')) this.#line(piece, cls)
        this.#scroll()
      },
      printNode: (el) => {
        if (el instanceof Node) this.log.appendChild(el)
        this.#scroll()
      },
      clear: () => this.clear(),
      exit: () => this.exitMode(),
      setBusy: (b) => this.#setBusy(b),
      focus: () => this.focus(),
    }
  }

  #setBusy(on) {
    this.busy = Boolean(on)
    this.inputLine.hidden = this.busy || this.exited
    this.busyEl.hidden = !this.busy
    if (!this.busy && !this.exited) requestAnimationFrame(() => this.focus())
  }

  #line(text, cls) {
    const el = h('div', { class: ['tv-l', cls] }, text)
    this.log.appendChild(el)
    return el
  }

  #promptNodes() {
    if (this.mode) {
      let text = '>'
      try {
        text = this.mode.prompt?.()?.text ?? '>'
      } catch {
        /* 무시 */
      }
      return [h('span', { class: 'tv-p-mode' }, text), ' ']
    }
    if (this.pending) return [h('span', { class: 'tv-p-cont' }, this.pending.ps2.trimEnd()), ' ']
    const p = this.shell?.prompt?.() ?? { user: 'me@MacBook-Air', path: '~', symbol: '%' }
    return [h('span', { class: 'tv-p-user' }, p.user), ' ', h('span', { class: 'tv-p-path' }, p.path), ' ', h('span', { class: 'tv-p-sym' }, p.symbol), ' ']
  }

  #renderPrompt() {
    clear(this.promptEl)
    this.promptEl.append(...this.#promptNodes())
    this.#updateTitle()
  }

  #echo(line) {
    const el = h('div', { class: 'tv-l tv-cmd' }, ...this.#promptNodes(), h('span', { class: 'tv-typed' }, line))
    this.log.appendChild(el)
    return el
  }

  #updateTitle() {
    const user = this.shell?.username ?? 'me'
    const what = this.mode?.title ?? '-zsh'
    this.title.textContent = `${user} — ${what} — ${this.cols}×${this.rows}`
  }

  #measure() {
    const cw = this.charMeasure.getBoundingClientRect().width / 10
    if (!cw) return
    const style = getComputedStyle(this.log)
    const lh = parseFloat(style.lineHeight) || 22
    const padX = 32
    const cols = Math.max(20, Math.floor((this.screen.clientWidth - padX) / cw))
    const rows = Math.max(5, Math.floor((this.screen.clientHeight - 24) / lh))
    if (cols !== this.cols || rows !== this.rows) {
      this.cols = cols
      this.rows = rows
      this.#updateTitle()
    }
    this.#updateCursor()
  }

  #updateCursor(typing = false) {
    const inp = this.input
    const v = inp.value
    const start = inp.selectionStart ?? v.length
    const end = inp.selectionEnd ?? start
    this.cursor.hidden = start !== end
    this.measure.textContent = v.slice(0, start)
    const x = this.measure.getBoundingClientRect().width
    const ch = v.slice(start, start + 1)
    this.measure.textContent = ch && ch !== ' ' ? ch : '0'
    const w = this.measure.getBoundingClientRect().width
    this.cursor.style.transform = `translateX(${Math.max(0, x - inp.scrollLeft)}px)`
    this.cursor.style.width = `${Math.max(6, w)}px`
    if (typing) {
      this.cursor.classList.add('is-typing')
      clearTimeout(this.typingTimer)
      this.typingTimer = setTimeout(() => this.cursor.classList.remove('is-typing'), 600)
    }
  }

  #scroll() {
    const sc = this.screen
    if (reduced()) sc.scrollTop = sc.scrollHeight
    else requestAnimationFrame(() => {
      sc.scrollTop = sc.scrollHeight
    })
    sc.scrollTop = sc.scrollHeight
  }

  #now() {
    try {
      return this.shell?.now?.() ?? Date.now()
    } catch {
      return Date.now()
    }
  }
}

const HOME_GLYPH = '<svg viewBox="0 0 24 24" width="14" height="14"><path d="M4 11.2L12 4.2L20 11.2M6.5 9.5V19.5H17.5V9.5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>'

export default TermView
