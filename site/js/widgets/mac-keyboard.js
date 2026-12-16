// 화면 키보드: 한국어 맥북 에어 배열 (SPEC §7.5)
//   const kb = new MacKeyboard(container, { mode: 'capture' | 'click' | 'display', onCombo({ keys, label, source, partial }) {} })
//   - 글자 키에는 영어와 한글 자모를 같이 써요 (R ㄱ).
//   - 조합 키는 기호와 이름을 같이 써요 (⌘ command, ⌥ option, ⌃ control, ⇧ shift, fn 🌐).
//   - 진짜 키보드로 누르면 그 키가 실시간으로 빛나요 (event.code 기준이라 한글 모드여도 같아요).
//   - capture: 진짜 키 조합을 알아채요. 위험하지 않은 조합만 preventDefault 해요(⌘S 저장 창, ⌘R 새로 고침 같은 것).
//   - click: 조합 키를 눌러 켜 두고(다시 누르면 꺼져요) 글자 키를 누르면 조합이 돼요. 브라우저가 가로채는 ⌘Q ⌘W 같은 걸 연습할 때.
//   - display: 빛나기만 하고 알리지 않아요 (text 모드 옆 그림용).
//
// 조합 이름: 'meta' 'alt' 'ctrl' 'shift' 'fn' + 'a'..'z' '0'..'9' 'space' 'enter' 'tab' 'escape' 'backspace'
//            'capslock' 'arrowleft' … 'f1' … 와 기호 키 ',' '.' '/' 등.

import { h, clear, flash } from '../core/dom.js'
import { icon, KEY_GLYPH } from '../art/kit.js'

export const MODS = Object.freeze(['ctrl', 'alt', 'shift', 'meta', 'fn'])
const MOD_ORDER = { fn: 0, ctrl: 1, alt: 2, shift: 3, meta: 4 }

const ALIAS = {
  cmd: 'meta', command: 'meta', '⌘': 'meta', meta: 'meta', super: 'meta',
  opt: 'alt', option: 'alt', '⌥': 'alt', alt: 'alt',
  control: 'ctrl', '⌃': 'ctrl', ctrl: 'ctrl',
  '⇧': 'shift', shift: 'shift',
  fn: 'fn', globe: 'fn', '🌐': 'fn',
  return: 'enter', '↩': 'enter', '⏎': 'enter', enter: 'enter',
  delete: 'backspace', '⌫': 'backspace', backspace: 'backspace',
  esc: 'escape', '⎋': 'escape', escape: 'escape',
  ' ': 'space', spacebar: 'space', space: 'space', '스페이스': 'space',
  '⇥': 'tab', tab: 'tab',
  '⇪': 'capslock', capslock: 'capslock', caps: 'capslock', '한/영': 'capslock',
  up: 'arrowup', down: 'arrowdown', left: 'arrowleft', right: 'arrowright',
  '↑': 'arrowup', '↓': 'arrowdown', '←': 'arrowleft', '→': 'arrowright',
}

/** 'Cmd' '⌘' 'command' → 'meta', 'C' → 'c' */
export function normalizeKey(name) {
  const raw = String(name ?? '')
  const low = raw.toLowerCase()
  if (ALIAS[raw]) return ALIAS[raw]
  if (ALIAS[low]) return ALIAS[low]
  return low
}

/** 조합을 정리: 별칭 풀기 + 중복 없애기 + 조합 키는 ⌃ ⌥ ⇧ ⌘ 순서로 앞에 */
export function normalizeCombo(keys) {
  const set = [...new Set((keys ?? []).map(normalizeKey).filter(Boolean))]
  const mods = set.filter((k) => k in MOD_ORDER).sort((a, b) => MOD_ORDER[a] - MOD_ORDER[b])
  const rest = set.filter((k) => !(k in MOD_ORDER)).sort()
  return [...mods, ...rest]
}

/** ['cmd','C'] → 'meta+c' */
export function comboKey(keys) {
  return normalizeCombo(keys).join('+')
}

/** 같은 조합인지 (순서·별칭 상관없이) */
export function sameCombo(a, b) {
  return comboKey(a) === comboKey(b)
}

const SYMBOL = {
  meta: '⌘', alt: '⌥', ctrl: '⌃', shift: '⇧', fn: 'fn',
  enter: '↩', backspace: '⌫', escape: 'esc', tab: '⇥', space: 'space', capslock: '⇪',
  arrowup: '↑', arrowdown: '↓', arrowleft: '←', arrowright: '→',
}
/** 기호로: comboLabel(['meta','shift','4']) → '⌘ ⇧ 4' (준 순서 그대로) */
export function comboLabel(keys) {
  return (keys ?? []).map((k) => {
    const n = normalizeKey(k)
    if (SYMBOL[n]) return SYMBOL[n]
    if (/^f\d{1,2}$/.test(n)) return n.toUpperCase()
    return n.length === 1 ? n.toUpperCase() : n
  }).join(' ')
}

const WORD = { meta: 'command', alt: 'option', ctrl: 'control', shift: 'shift', fn: 'fn', enter: 'return', backspace: 'delete', escape: 'esc', space: '스페이스 바', capslock: 'caps lock', tab: 'tab' }
/** 읽기용: ['meta','c'] → 'command + C' */
export function comboWords(keys) {
  return (keys ?? []).map((k) => {
    const n = normalizeKey(k)
    return WORD[n] ?? (n.length === 1 ? n.toUpperCase() : comboLabel([n]))
  }).join(' + ')
}

const CODE_KEY = {
  Backquote: '`', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']', Backslash: '\\', IntlBackslash: '\\',
  Semicolon: ';', Quote: "'", Comma: ',', Period: '.', Slash: '/',
  Space: 'space', Enter: 'enter', NumpadEnter: 'enter', Tab: 'tab', Escape: 'escape', Backspace: 'backspace', Delete: 'backspace',
  CapsLock: 'capslock', Lang1: 'capslock', Lang2: 'capslock', KanaMode: 'capslock',
  ArrowUp: 'arrowup', ArrowDown: 'arrowdown', ArrowLeft: 'arrowleft', ArrowRight: 'arrowright',
  MetaLeft: 'meta', MetaRight: 'meta', OSLeft: 'meta', OSRight: 'meta',
  AltLeft: 'alt', AltRight: 'alt', ControlLeft: 'ctrl', ControlRight: 'ctrl', ShiftLeft: 'shift', ShiftRight: 'shift', Fn: 'fn',
}
/** event.code → 조합 이름 ('KeyC' → 'c'). 모르면 null */
export function codeToKey(code) {
  const c = String(code ?? '')
  if (/^Key[A-Z]$/.test(c)) return c.slice(3).toLowerCase()
  if (/^Digit\d$/.test(c)) return c.slice(5)
  if (/^Numpad\d$/.test(c)) return c.slice(6)
  if (/^F\d{1,2}$/.test(c)) return c.toLowerCase()
  return CODE_KEY[c] ?? null
}

/** keydown 이벤트 → 조합 (조합 키만 눌렀으면 그 조합 키들만) */
export function comboFromEvent(e) {
  const keys = []
  if (e.ctrlKey) keys.push('ctrl')
  if (e.altKey) keys.push('alt')
  if (e.shiftKey) keys.push('shift')
  if (e.metaKey) keys.push('meta')
  const k = codeToKey(e.code) ?? normalizeKey(e.key)
  if (k && !keys.includes(k)) keys.push(k)
  return normalizeCombo(keys)
}

// 막아도 괜찮은(막는 게 더 좋은) 조합: 저장 창, 인쇄, 찾기, 새로 고침, 북마크, 확대/축소…
// ⌘Q ⌘W ⌘T ⌘N ⌘Tab ⌘Space ⌘H ⌘M 은 브라우저/맥이 먼저 가져가서 막을 수 없어요 → click 모드로 연습해요.
const SAFE_LETTERS = new Set('abcdefgijklopqrsuvxyz0123456789'.split('').concat(['=', '-', '[', ']', ',', '.', '/', ';', "'", 'enter', 'backspace', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright']))
const NEVER = new Set(['meta+q', 'meta+w', 'meta+t', 'meta+n', 'meta+h', 'meta+m', 'meta+tab', 'meta+space', 'ctrl+space'])
/** capture 모드에서 이 조합의 기본 동작을 막아도 되는지 */
export function shouldPrevent(keys) {
  const combo = normalizeCombo(keys)
  const key = combo.join('+')
  if (NEVER.has(key)) return false
  const main = combo.filter((k) => !MODS.includes(k))
  if (!main.length) return false
  if (combo.includes('meta') || combo.includes('ctrl')) return main.every((k) => SAFE_LETTERS.has(k) || /^f\d+$/.test(k))
  if (main.includes('tab') || main.includes('space') || main.includes('backspace') || main[0]?.startsWith('arrow')) return true
  return false
}

// ───────────────────────── 배열 (맥북 에어, 한국어) ─────────────────────────
// [code, 위 글자, 아래 글자(한글 자모/이름), 넓이(u), 종류]
const L = (code, main, jamo, shiftCh) => ({ code, main, jamo, shiftCh, w: 1 })
export const KEY_ROWS = Object.freeze([
  [
    { code: 'Escape', main: 'esc', w: 1.5, kind: 'fnrow' },
    ...Array.from({ length: 12 }, (_, i) => ({ code: `F${i + 1}`, main: `F${i + 1}`, w: 1, kind: 'fnrow' })),
    { code: 'TouchID', main: '', w: 1, kind: 'touchid' },
  ],
  [
    L('Backquote', '`', '₩', '~'), L('Digit1', '1', '', '!'), L('Digit2', '2', '', '@'), L('Digit3', '3', '', '#'), L('Digit4', '4', '', '$'),
    L('Digit5', '5', '', '%'), L('Digit6', '6', '', '^'), L('Digit7', '7', '', '&'), L('Digit8', '8', '', '*'), L('Digit9', '9', '', '('),
    L('Digit0', '0', '', ')'), L('Minus', '-', '', '_'), L('Equal', '=', '', '+'),
    { code: 'Backspace', main: 'delete', sym: '⌫', w: 1.5, kind: 'mod-r' },
  ],
  [
    { code: 'Tab', main: 'tab', sym: '⇥', w: 1.5, kind: 'mod-l' },
    L('KeyQ', 'Q', 'ㅂ'), L('KeyW', 'W', 'ㅈ'), L('KeyE', 'E', 'ㄷ'), L('KeyR', 'R', 'ㄱ'), L('KeyT', 'T', 'ㅅ'), L('KeyY', 'Y', 'ㅛ'),
    L('KeyU', 'U', 'ㅕ'), L('KeyI', 'I', 'ㅑ'), L('KeyO', 'O', 'ㅐ'), L('KeyP', 'P', 'ㅔ'),
    L('BracketLeft', '[', '', '{'), L('BracketRight', ']', '', '}'), L('Backslash', '\\', '', '|'),
  ],
  [
    { code: 'CapsLock', main: 'caps lock', sym: '⇪', sub: '한/영', w: 1.8, kind: 'mod-l' },
    L('KeyA', 'A', 'ㅁ'), L('KeyS', 'S', 'ㄴ'), L('KeyD', 'D', 'ㅇ'), L('KeyF', 'F', 'ㄹ'), L('KeyG', 'G', 'ㅎ'), L('KeyH', 'H', 'ㅗ'),
    L('KeyJ', 'J', 'ㅓ'), L('KeyK', 'K', 'ㅏ'), L('KeyL', 'L', 'ㅣ'), L('Semicolon', ';', '', ':'), L('Quote', "'", '', '"'),
    { code: 'Enter', main: 'return', sym: '↩', w: 1.7, kind: 'mod-r' },
  ],
  [
    { code: 'ShiftLeft', main: 'shift', sym: '⇧', w: 2.3, kind: 'mod-l' },
    L('KeyZ', 'Z', 'ㅋ'), L('KeyX', 'X', 'ㅌ'), L('KeyC', 'C', 'ㅊ'), L('KeyV', 'V', 'ㅍ'), L('KeyB', 'B', 'ㅠ'), L('KeyN', 'N', 'ㅜ'), L('KeyM', 'M', 'ㅡ'),
    L('Comma', ',', '', '<'), L('Period', '.', '', '>'), L('Slash', '/', '', '?'),
    { code: 'ShiftRight', main: 'shift', sym: '⇧', w: 2.2, kind: 'mod-r' },
  ],
  [
    { code: 'Fn', main: 'fn', sym: '🌐', w: 1, kind: 'mod-fn' },
    { code: 'ControlLeft', main: 'control', sym: '⌃', w: 1, kind: 'mod-l' },
    { code: 'AltLeft', main: 'option', sym: '⌥', w: 1, kind: 'mod-l' },
    { code: 'MetaLeft', main: 'command', sym: '⌘', w: 1.25, kind: 'mod-l' },
    { code: 'Space', main: '', w: 5, kind: 'space' },
    { code: 'MetaRight', main: 'command', sym: '⌘', w: 1.25, kind: 'mod-r' },
    { code: 'AltRight', main: 'option', sym: '⌥', w: 1, kind: 'mod-r' },
    { code: 'Arrows', w: 3, kind: 'arrows' },
  ],
])

const KEY_NAME_KO = {
  meta: 'command', alt: 'option', ctrl: 'control', shift: 'shift', fn: 'fn 지구본', capslock: 'caps lock 한/영', enter: 'return',
  backspace: 'delete', tab: 'tab', escape: 'esc', space: '스페이스 바', arrowup: '위쪽 화살표', arrowdown: '아래쪽 화살표',
  arrowleft: '왼쪽 화살표', arrowright: '오른쪽 화살표',
}

// ───────────────────────── MacKeyboard ─────────────────────────

export class MacKeyboard {
  /**
   * @param {HTMLElement} container
   * @param {{ mode?: 'capture'|'click'|'display', onCombo?: (combo: { keys: string[], label: string, source: string, partial?: boolean }) => void,
   *           fnRow?: boolean, label?: string }} opts
   */
  constructor(container, opts = {}) {
    this.mode = opts.mode ?? 'capture'
    this.onCombo = opts.onCombo ?? null
    this.latched = new Set()
    this.down = new Map() // code → key name
    this.usedWhileDown = false
    this.keyEls = new Map() // code → [el]
    this.nameEls = new Map() // key name → [el]
    this.destroyed = false
    this.#build(container, opts)
    this.onKeyDown = (e) => this.#keyDown(e)
    this.onKeyUp = (e) => this.#keyUp(e)
    this.onBlur = () => this.#releaseAll()
    window.addEventListener('keydown', this.onKeyDown, true)
    window.addEventListener('keyup', this.onKeyUp, true)
    window.addEventListener('blur', this.onBlur)
    this.setMode(this.mode)
  }

  setMode(mode) {
    this.mode = mode === 'click' || mode === 'display' ? mode : 'capture'
    this.el.dataset.mode = this.mode
    this.latched.clear()
    this.#paintLatched()
    const clickable = this.mode === 'click'
    for (const els of this.keyEls.values()) {
      for (const el of els) {
        if (el.tagName !== 'BUTTON') continue
        el.tabIndex = clickable ? 0 : -1
        el.setAttribute('aria-disabled', String(!clickable))
      }
    }
    this.board.setAttribute('aria-label', clickable ? '화면 키보드: 키를 눌러서 조합을 만들어요' : '화면 키보드: 진짜 키보드로 누르면 여기서 빛나요')
  }

  /** 힌트: 이 키들을 반짝이게 (null 이면 끄기) */
  highlight(keys) {
    for (const els of this.nameEls.values()) for (const el of els) el.classList.remove('is-hint')
    if (!keys) return
    for (const k of normalizeCombo(keys)) for (const el of this.nameEls.get(k) ?? []) el.classList.add('is-hint')
  }

  /** 맞았을 때/틀렸을 때 키를 초록/빨강으로 잠깐 */
  flash(keys, ok = true) {
    for (const k of normalizeCombo(keys)) {
      for (const el of this.nameEls.get(k) ?? []) flash(el, ok ? 'is-good' : 'is-bad', 700)
    }
  }

  destroy() {
    this.destroyed = true
    window.removeEventListener('keydown', this.onKeyDown, true)
    window.removeEventListener('keyup', this.onKeyUp, true)
    window.removeEventListener('blur', this.onBlur)
    this.el.remove()
  }

  // ───────── 그리기 ─────────

  #build(container, opts) {
    this.readout = h('div', { class: 'mk-readout', 'aria-hidden': 'true' })
    this.live = h('p', { class: 'sr-only', 'aria-live': 'polite' })
    this.board = h('div', { class: 'mk-board', role: 'group' })
    const rows = opts.fnRow === false ? KEY_ROWS.slice(1) : KEY_ROWS
    rows.forEach((row, ri) => {
      const rowEl = h('div', { class: ['mk-row', ri === 0 && opts.fnRow !== false && 'mk-row-fn'] })
      for (const k of row) rowEl.appendChild(this.#keyEl(k))
      this.board.appendChild(rowEl)
    })
    this.el = h('div', { class: 'mk', role: 'group', 'aria-label': opts.label ?? '맥북 키보드' },
      h('div', { class: 'mk-frame' }, this.board),
      this.readout,
      this.live,
    )
    this.#renderReadout([])
    container.appendChild(this.el)
  }

  #register(code, name, el) {
    if (!this.keyEls.has(code)) this.keyEls.set(code, [])
    this.keyEls.get(code).push(el)
    if (name) {
      if (!this.nameEls.has(name)) this.nameEls.set(name, [])
      this.nameEls.get(name).push(el)
    }
  }

  #keyEl(k) {
    if (k.kind === 'arrows') {
      const mk = (code, sym, cls) => {
        const b = h('button', { class: ['mk-key', 'mk-arrow', cls], type: 'button', 'data-code': code, 'aria-label': KEY_NAME_KO[codeToKey(code)] }, h('span', { class: 'mk-sym' }, sym))
        b.addEventListener('click', () => this.#click(code))
        this.#register(code, codeToKey(code), b)
        return b
      }
      return h('div', { class: 'mk-arrows', style: `--w:${k.w}` },
        mk('ArrowLeft', '◀', 'pos-left'),
        h('div', { class: 'mk-updown' }, mk('ArrowUp', '▲', 'pos-up'), mk('ArrowDown', '▼', 'pos-down')),
        mk('ArrowRight', '▶', 'pos-right'),
      )
    }
    if (k.kind === 'touchid') {
      return h('div', { class: 'mk-key mk-touchid', style: `--w:${k.w}`, 'aria-hidden': 'true' }, h('span', { class: 'mk-touchid-ring' }))
    }
    const name = codeToKey(k.code)
    const label = KEY_NAME_KO[name] ?? (k.main ? `${k.main}${k.jamo ? ' ' + k.jamo : ''}` : name)
    let inner
    if (k.kind === 'fnrow') inner = [h('span', { class: 'mk-small' }, k.main)]
    else if (k.kind === 'space') inner = [h('span', { class: 'mk-space-label', 'aria-hidden': 'true' }, '')]
    else if (k.kind === 'mod-fn') inner = [h('span', { class: 'mk-sym mk-tr' }, 'fn'), h('span', { class: 'mk-globe mk-bl', html: GLOBE })]
    else if (k.code === 'CapsLock') {
      inner = [h('span', { class: 'mk-led mk-tl' }), h('span', { class: 'mk-sub mk-tr' }, k.sub), h('span', { class: 'mk-word mk-bl' }, k.main)]
    } else if (k.kind?.startsWith('mod')) {
      inner = [
        h('span', { class: ['mk-sym', k.kind === 'mod-r' ? 'mk-tl' : 'mk-tr'] }, symNode(k.sym ?? '')),
        h('span', { class: ['mk-word', k.kind === 'mod-r' ? 'mk-br' : 'mk-bl'] }, k.main),
      ]
    } else {
      inner = [
        k.shiftCh ? h('span', { class: 'mk-shift-ch' }, k.shiftCh) : null,
        h('span', { class: 'mk-main' }, k.main),
        k.jamo ? h('span', { class: ['mk-jamo', k.code === 'Backquote' && 'is-won'] }, k.jamo) : null,
      ]
    }
    const b = h('button', {
      class: ['mk-key', `mk-${k.kind ?? 'char'}`, name in MOD_ORDER && 'is-mod'],
      type: 'button',
      style: `--w:${k.w}`,
      'data-code': k.code,
      'aria-label': label,
    }, inner)
    b.addEventListener('click', () => this.#click(k.code))
    this.#register(k.code, name, b)
    return b
  }

  // ───────── 진짜 키보드 ─────────

  #keyDown(e) {
    if (this.destroyed) return
    const name = codeToKey(e.code)
    if (name) {
      this.down.set(e.code, name)
      this.#paint(e.code, true)
    }
    if (this.mode === 'display') return
    // 다른 입력칸에 쓰는 중이면 조합을 가로채지 않아요
    const t = e.target
    if (t && t !== document.body && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName)) && !this.el.contains(t)) return
    if (e.repeat) return
    const keys = comboFromEvent(e)
    const main = keys.filter((k) => !MODS.includes(k))
    this.#renderReadout(keys)
    if (!main.length) {
      this.usedWhileDown = false
      return
    }
    this.usedWhileDown = true
    if (this.mode === 'capture' && shouldPrevent(keys)) {
      e.preventDefault()
      e.stopPropagation()
    }
    this.#emit(keys, 'key')
  }

  #keyUp(e) {
    if (this.destroyed) return
    const name = codeToKey(e.code)
    if (name) {
      // 맥에서는 ⌘를 누른 채 다른 키를 떼면 keyup이 안 와요 → ⌘를 뗄 때 모두 꺼요
      if (name === 'meta') {
        for (const [code, n] of [...this.down]) if (!MODS.includes(n)) {
          this.down.delete(code)
          this.#paint(code, false)
        }
      }
      const wasDown = this.down.has(e.code)
      this.down.delete(e.code)
      this.#paint(e.code, false)
      // 조합 키 하나만 '톡' 눌렀다 뗀 경우
      if (wasDown && MODS.includes(name) && !this.usedWhileDown && this.mode !== 'display') {
        const held = [...this.down.values()].filter((n) => MODS.includes(n))
        if (!held.length) this.#emit([name], 'key')
      }
      // 맥은 caps lock을 끌 때 keyup만 보내기도 해요
      if (name === 'capslock' && !wasDown && this.mode !== 'display') this.#emit(['capslock'], 'key')
    }
    if (!this.down.size) {
      this.usedWhileDown = false
      setTimeout(() => !this.down.size && this.#renderReadout([...this.latched]), 700)
    }
  }

  #releaseAll() {
    for (const code of [...this.down.keys()]) this.#paint(code, false)
    this.down.clear()
  }

  #paint(code, on) {
    for (const el of this.keyEls.get(code) ?? []) el.classList.toggle('is-down', on)
  }

  // ───────── 화면 키보드 누르기 ─────────

  #click(code) {
    if (this.mode !== 'click') return
    const name = codeToKey(code)
    if (!name) return
    if (MODS.includes(name)) {
      if (this.latched.has(name)) this.latched.delete(name)
      else this.latched.add(name)
      this.#paintLatched()
      const keys = normalizeCombo([...this.latched])
      this.#renderReadout(keys)
      if (keys.length) this.#emit(keys, 'click', true)
      return
    }
    const keys = normalizeCombo([...this.latched, name])
    for (const el of this.keyEls.get(code) ?? []) flash(el, 'is-down', 220)
    this.latched.clear()
    this.#paintLatched()
    this.#renderReadout(keys)
    this.#emit(keys, 'click')
  }

  #paintLatched() {
    for (const [name, els] of this.nameEls) {
      if (!MODS.includes(name)) continue
      for (const el of els) {
        el.classList.toggle('is-latched', this.latched.has(name))
        if (this.mode === 'click') el.setAttribute('aria-pressed', String(this.latched.has(name)))
        else el.removeAttribute('aria-pressed')
      }
    }
  }

  #renderReadout(keys) {
    clear(this.readout)
    if (!keys.length) {
      this.readout.appendChild(h('span', { class: 'mk-readout-empty' }, this.mode === 'click' ? '화면의 키를 눌러 보세요' : this.mode === 'display' ? '' : '키보드를 눌러 보세요'))
      return
    }
    keys.forEach((k, i) => {
      if (i) this.readout.appendChild(h('span', { class: 'mk-plus' }, '+'))
      this.readout.appendChild(h('kbd', { class: 'mk-cap' }, capFace(k), MODS.includes(k) || WORD[k] ? h('small', {}, WORD[k] ?? '') : null))
    })
  }

  #emit(keys, source, partial = false) {
    const combo = { keys, label: comboLabel(keys), source }
    if (partial) combo.partial = true
    if (!partial) this.live.textContent = `${comboWords(keys)} 눌렀어요`
    try {
      this.onCombo?.(combo)
    } catch (err) {
      console.error('[mac-keyboard] onCombo', err)
    }
  }
}

/** 키 기호 → SVG(글꼴에 ⌥ ⌃ ⌫ 같은 글자가 없어도 똑같이 보이게) 또는 글자 */
export function symNode(sym) {
  const g = KEY_GLYPH[sym]
  if (!g) return document.createTextNode(sym)
  return h('span', { class: 'mk-glyph', 'aria-hidden': 'true', html: `<svg viewBox="0 0 24 24" width="1em" height="1em">${icon(g, { x: 12, y: 12, size: 22, color: 'currentColor', sw: 2.1 })}</svg>` })
}

/** 키캡 겉모습: ['meta'] → ⌘ 그림, 'c' → 'C', 'space' → '스페이스 바'(Apple 한국어 이름) */
export function capFace(key) {
  if (normalizeKey(key) === 'space') return document.createTextNode('스페이스 바')
  const label = comboLabel([key])
  return symNode(label)
}

const GLOBE = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.7" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><ellipse cx="12" cy="12" rx="3.6" ry="8.5"/><path d="M3.5 12H20.5 M5.3 7.6H18.7 M5.3 16.4H18.7"/></svg>'

export default MacKeyboard
