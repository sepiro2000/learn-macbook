// HTML 놀이터: 왼쪽 코드 편집기 + 오른쪽 미리보기(격리된 sandbox/frame.html) + 아래 콘솔/오류 판.
//   const pg = new HtmlPlayground(container, { starter, onChange({ code, dom }) {} })
//   pg.setCode(code) · pg.getCode() · pg.focus() · pg.destroy()
// - 편집기: 줄 번호, 색칠(태그/속성/글자), tab = 빈칸 2개(실행 취소 가능), return = 들여쓰기 유지,
//   esc 다음 tab = 편집기 밖으로 나가기.
// - 미리보기는 sandbox="allow-scripts" iframe 두 장을 번갈아 써서(다 그려진 뒤 바꿔 끼움) 깜빡이지 않아요.
//   아이 코드는 이 페이지와 완전히 떨어진 불투명 출처에서 돌아요(쿠키/저장소/네트워크 없음).
// - onChange 는 300ms 쉬었다가 { code, dom(DOMParser 결과) } 로 불러요.

import { h, clear, escapeHtml } from '../core/dom.js'

let uid = 0
const VOID = new Set(['area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'source', 'track', 'wbr'])
const RAW = new Set(['script', 'style', 'textarea', 'title'])

/**
 * 태그 짝 검사 (부드러운 도움말용).
 * @returns {{ unclosed: string[], stray: string[] }} 열고 안 닫은 태그 / 연 적 없이 닫은 태그
 */
export function unclosedTags(code) {
  const src = String(code ?? '').replace(/<!--[\s\S]*?(-->|$)/g, '')
  const stack = []
  const stray = []
  const re = /<\/?([a-zA-Z][a-zA-Z0-9-]*)\b[^>]*?(\/?)>/g
  let m
  let rawUntil = null
  while ((m = re.exec(src))) {
    const whole = m[0]
    const name = m[1].toLowerCase()
    const closing = whole.startsWith('</')
    if (rawUntil) {
      if (closing && name === rawUntil) {
        rawUntil = null
        const i = stack.lastIndexOf(name)
        if (i >= 0) stack.splice(i, 1)
      }
      continue
    }
    if (closing) {
      const i = stack.lastIndexOf(name)
      if (i >= 0) stack.splice(i)
      else if (!VOID.has(name)) stray.push(name)
      continue
    }
    if (VOID.has(name) || m[2] === '/') continue
    stack.push(name)
    if (RAW.has(name)) rawUntil = name
  }
  const skip = new Set(['html', 'head', 'body', 'li', 'option', 'tr', 'td', 'th', 'thead', 'tbody'])
  return { unclosed: [...new Set(stack.filter((t) => !skip.has(t)))], stray: [...new Set(stray)] }
}

/** 자바스크립트 오류 → 아이용 한국어 도움말 */
export function friendlyError(text) {
  const t = String(text ?? '')
  let m
  if ((m = /([\w$]+) is not defined/.exec(t))) return `‘${m[1]}’ 라는 이름을 찾을 수 없어요. 철자가 맞는지, 먼저 만들었는지 확인해 봐요.`
  if ((m = /([\w$.]+) is not a function/.exec(t))) return `‘${m[1]}’ 는 함수가 아니에요. 이름과 괄호를 다시 봐요.`
  if (/Cannot read propert(y|ies) of (null|undefined)/.test(t) || /null is not an object/.test(t)) return '찾으려는 요소가 없어요. id 이름이 맞는지, <script>가 그 요소보다 아래에 있는지 확인해 봐요.'
  if (/Unexpected end of input|missing \) |Unexpected token|Invalid or unexpected token|Unterminated string/.test(t)) return '괄호 ( ) { } 나 따옴표 " " 의 짝이 안 맞는 것 같아요.'
  if (/Assignment to constant/.test(t)) return 'const 로 만든 값은 바꿀 수 없어요. 바꾸려면 let 으로 만들어요.'
  return '코드를 한 줄씩 천천히 다시 읽어 봐요. 오타가 숨어 있을 거예요.'
}

/** HTML 색칠 (모든 글자는 escapeHtml 을 거쳐요) */
export function highlightHtml(code) {
  const src = String(code ?? '')
  let out = ''
  const re = /(<!--[\s\S]*?(?:-->|$))|(<\/?)([a-zA-Z][a-zA-Z0-9-]*)((?:[^>"']|"[^"]*"?|'[^']*'?)*)(\/?>)?|(&[a-zA-Z#0-9]+;)/g
  let last = 0
  let m
  while ((m = re.exec(src))) {
    out += escapeHtml(src.slice(last, m.index))
    if (m[1]) out += `<span class="hl-com">${escapeHtml(m[1])}</span>`
    else if (m[6]) out += `<span class="hl-ent">${escapeHtml(m[6])}</span>`
    else {
      out += `<span class="hl-punc">${escapeHtml(m[2])}</span><span class="hl-tag">${escapeHtml(m[3])}</span>`
      out += (m[4] ?? '').replace(/([^\s=]+)(\s*=\s*)?("[^"]*"?|'[^']*'?|[^\s"']+)?|([\s\S])/g, (all, name, eq, val, other) => {
        if (other !== undefined) return escapeHtml(other)
        if (!name) return escapeHtml(all)
        let s = `<span class="hl-attr">${escapeHtml(name)}</span>`
        if (eq) s += `<span class="hl-punc">${escapeHtml(eq)}</span>`
        if (val) s += `<span class="hl-val">${escapeHtml(val)}</span>`
        return s
      })
      if (m[5]) out += `<span class="hl-punc">${escapeHtml(m[5])}</span>`
    }
    last = re.lastIndex
    if (m[0] === '') re.lastIndex++
  }
  out += escapeHtml(src.slice(last))
  return out + '\n'
}

function sandboxUrl() {
  try {
    return new URL('sandbox/frame.html', document.baseURI).href
  } catch {
    return 'sandbox/frame.html'
  }
}

export class HtmlPlayground {
  /**
   * @param {HTMLElement} container
   * @param {{ starter?: string, onChange?: (s: { code: string, dom: Document }) => void, label?: string, fileName?: string, autofocus?: boolean }} opts
   */
  constructor(container, opts = {}) {
    this.onChange = opts.onChange ?? null
    this.destroyed = false
    this.renderTimer = 0
    this.changeTimer = 0
    this.tabEscape = false
    this.msgs = []
    this.#build(container, opts)
    this.setCode(opts.starter ?? '', { silent: true })
    this.onMessage = (e) => this.#onMessage(e)
    window.addEventListener('message', this.onMessage)
    this.#render()
    if (opts.autofocus) queueMicrotask(() => this.focus())
  }

  getCode() {
    return this.ta.value
  }

  setCode(code, { silent = false } = {}) {
    this.ta.value = String(code ?? '')
    this.#paint()
    if (!silent) this.#changed(true)
  }

  focus() {
    this.ta.focus({ preventScroll: true })
  }

  destroy() {
    this.destroyed = true
    clearTimeout(this.renderTimer)
    clearTimeout(this.changeTimer)
    window.removeEventListener('message', this.onMessage)
    this.el.remove()
  }

  // ───────── 화면 ─────────

  #build(container, opts) {
    const file = opts.fileName ?? 'index.html'
    const helpId = `hp-help-${++uid}`
    this.gutter = h('div', { class: 'hp-gutter', 'aria-hidden': 'true' })
    this.hl = h('pre', { class: 'hp-hl', 'aria-hidden': 'true' })
    this.ta = h('textarea', {
      class: 'hp-ta',
      spellcheck: 'false',
      autocapitalize: 'off',
      autocomplete: 'off',
      wrap: 'off',
      'aria-label': `${file} 코드 편집기`,
      'aria-describedby': helpId,
    })
    this.tips = h('div', { class: 'hp-tips', 'aria-live': 'polite' })
    const editor = h('section', { class: 'hp-editor', 'aria-label': '코드' },
      h('div', { class: 'hp-bar' },
        h('span', { class: 'hp-tab' }, h('span', { class: 'hp-tab-ico', 'aria-hidden': 'true' }, '<>'), file),
        h('span', { class: 'hp-bar-sub' }, '여기에 코드를 써요'),
      ),
      h('div', { class: 'hp-code' }, this.gutter, h('div', { class: 'hp-area' }, this.hl, this.ta)),
      this.tips,
      h('p', { class: 'sr-only', id: helpId }, 'tab 키는 빈칸 두 개를 넣어요. 편집기에서 나가려면 esc 다음 tab을 눌러요.'),
    )

    this.frames = [0, 1].map((i) => h('iframe', { class: ['hp-frame', i === 0 && 'is-front'], sandbox: 'allow-scripts', title: '미리보기', referrerpolicy: 'no-referrer', tabindex: i === 0 ? '0' : '-1' }))
    this.front = 0
    this.status = h('span', { class: 'hp-status' }, '그리는 중…')
    const preview = h('section', { class: 'hp-preview', 'aria-label': '미리보기' },
      h('div', { class: 'hp-bar hp-bar-safari' },
        h('span', { class: 'mac-lights', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')),
        h('span', { class: 'hp-address' }, h('span', { 'aria-hidden': 'true' }, '📄 '), `file:///Users/me/${file}`),
        this.status,
      ),
      h('div', { class: 'hp-frames' }, this.frames),
    )
    this.consoleList = h('ol', { class: 'hp-console-list' })
    this.consoleBox = h('section', { class: 'hp-console', 'aria-label': '콘솔', 'aria-live': 'polite' },
      h('div', { class: 'hp-console-head' }, h('span', {}, '콘솔'), h('span', { class: 'hp-console-sub' }, 'console.log 나 오류가 여기에 나와요')),
      this.consoleList,
    )
    this.consoleBox.hidden = true
    this.el = h('div', { class: 'hp', role: 'group', 'aria-label': opts.label ?? 'HTML 놀이터' },
      editor,
      h('div', { class: 'hp-right' }, preview, this.consoleBox),
    )
    container.appendChild(this.el)

    this.ta.addEventListener('input', () => {
      this.#paint()
      this.#changed()
    })
    this.ta.addEventListener('scroll', () => this.#syncScroll())
    this.ta.addEventListener('keydown', (e) => this.#onKey(e))
  }

  #paint() {
    const code = this.ta.value
    this.hl.innerHTML = highlightHtml(code)
    const lines = code.split('\n').length
    if (this.gutter.childElementCount !== lines) {
      clear(this.gutter)
      for (let i = 1; i <= lines; i++) this.gutter.appendChild(h('span', {}, String(i)))
    }
    this.#syncScroll()
  }

  #syncScroll() {
    this.hl.scrollTop = this.ta.scrollTop
    this.hl.scrollLeft = this.ta.scrollLeft
    this.gutter.scrollTop = this.ta.scrollTop
  }

  #insert(text) {
    // execCommand 로 넣어야 ⌘Z(실행 취소)가 돼요. 안 되면 직접 넣어요.
    this.ta.focus()
    let ok = false
    try {
      ok = document.execCommand('insertText', false, text)
    } catch {
      ok = false
    }
    if (!ok) {
      const { selectionStart: s, selectionEnd: e, value } = this.ta
      this.ta.value = value.slice(0, s) + text + value.slice(e)
      this.ta.selectionStart = this.ta.selectionEnd = s + text.length
      this.ta.dispatchEvent(new Event('input'))
    }
  }

  #onKey(e) {
    if (e.isComposing || e.keyCode === 229) return
    if (e.key === 'Escape') {
      this.tabEscape = true
      return
    }
    if (e.key === 'Tab' && !e.metaKey && !e.ctrlKey && !e.altKey) {
      if (this.tabEscape || e.shiftKey) {
        this.tabEscape = false
        return
      }
      e.preventDefault()
      this.#insert('  ')
      return
    }
    this.tabEscape = false
    if (e.key === 'Enter' && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
      const { selectionStart: s, value } = this.ta
      const lineStart = value.lastIndexOf('\n', s - 1) + 1
      const indent = /^[ \t]*/.exec(value.slice(lineStart, s))[0]
      const before = value.slice(lineStart, s)
      const after = value.slice(s, value.indexOf('\n', s) === -1 ? value.length : value.indexOf('\n', s))
      // <div>|</div> 사이에서 Return → 한 칸 더 들여쓴 빈 줄
      if (/<([a-zA-Z][\w-]*)[^>]*>\s*$/.test(before) && /^\s*<\//.test(after) && !VOID.has((/<([a-zA-Z][\w-]*)[^>]*>\s*$/.exec(before)[1] || '').toLowerCase())) {
        e.preventDefault()
        this.#insert(`\n${indent}  \n${indent}`)
        const pos = this.ta.selectionStart - indent.length - 1
        this.ta.setSelectionRange(pos, pos)
        return
      }
      if (indent) {
        e.preventDefault()
        this.#insert('\n' + indent)
      }
    }
  }

  #changed(now = false) {
    clearTimeout(this.renderTimer)
    clearTimeout(this.changeTimer)
    this.status.textContent = '쓰는 중…'
    const run = () => {
      this.#render()
      this.#notify()
    }
    if (now) run()
    else this.renderTimer = setTimeout(run, 300)
  }

  #notify() {
    if (!this.onChange) return
    const code = this.ta.value
    let dom = null
    try {
      dom = new DOMParser().parseFromString(code, 'text/html')
    } catch {
      dom = null
    }
    try {
      this.onChange({ code, dom })
    } catch (err) {
      console.error('[html-playground] onChange', err)
    }
  }

  #render() {
    if (this.destroyed) return
    this.msgs = []
    this.#renderConsole()
    this.#renderTips()
    // 뒤쪽 창이 아직 불러오는 중이면 src 를 또 바꾸지 않아요(불러오기가 중간에 끊겨요). 준비되면 마지막 글로 그리고,
    // 이미 그리라고 보냈으면 다 그린 뒤 한 번 더 그려요. 3초 넘게 대답이 없으면(멈춘 창) 새로 불러와요.
    const p = this.pending
    if (p && Date.now() - p.at < 3000) {
      if (!p.posted) p.html = this.ta.value
      else p.again = true
      return
    }
    const back = this.frames[1 - this.front]
    this.pending = { frame: back, html: this.ta.value, id: (p?.id ?? 0) + 1, at: Date.now(), posted: false, again: false }
    back.src = sandboxUrl() + '?r=' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
  }

  #onMessage(e) {
    if (this.destroyed) return
    const data = e.data
    if (!data || typeof data !== 'object') return
    const pending = this.pending
    const fromBack = pending && e.source === pending.frame.contentWindow
    const fromFront = e.source === this.frames[this.front].contentWindow
    if (!fromBack && !fromFront) return
    if (data.type === 'ready' && fromBack) {
      pending.posted = true
      pending.frame.contentWindow.postMessage({ type: 'render', html: pending.html }, '*')
    } else if (data.type === 'rendered' && fromBack) {
      const old = this.frames[this.front]
      this.front = 1 - this.front
      const now = this.frames[this.front]
      now.classList.add('is-front')
      now.tabIndex = 0
      old.classList.remove('is-front')
      old.tabIndex = -1
      this.pending = null
      this.status.textContent = '✓ 그렸어요'
      // 뒤쪽 페이지는 비워서 스크립트가 계속 돌지 않게 (그새 다음 그림을 불러오기 시작했으면 그대로 둬요 — 비우면 불러오기가 끊겨요)
      setTimeout(() => {
        if (!old.classList.contains('is-front') && this.pending?.frame !== old) old.removeAttribute('src')
      }, 50)
      // 그리는 동안 글이 또 바뀌었으면 마지막 글로 한 번 더
      if (pending.again && pending.html !== this.ta.value) this.#render()
    } else if (data.type === 'console' && (fromBack || fromFront)) {
      if (this.msgs.length >= 50) return
      this.msgs.push({ level: String(data.level ?? 'log'), text: String(data.text ?? '').slice(0, 500) })
      this.#renderConsole()
    }
  }

  #renderConsole() {
    clear(this.consoleList)
    this.consoleBox.hidden = this.msgs.length === 0
    this.consoleBox.classList.toggle('has-error', this.msgs.some((m) => m.level === 'error'))
    for (const m of this.msgs) {
      const isErr = m.level === 'error'
      const li = h('li', { class: ['hp-msg', `is-${m.level}`] },
        isErr ? h('span', { class: 'hp-msg-tag' }, '오류') : m.level === 'warn' ? h('span', { class: 'hp-msg-tag is-warn' }, '주의') : h('span', { class: 'hp-msg-tag is-log' }, '›'),
        h('span', { class: 'hp-msg-text' }, m.text),
      )
      if (isErr) li.appendChild(h('span', { class: 'hp-msg-hint' }, '💡 ', friendlyError(m.text)))
      this.consoleList.appendChild(li)
    }
  }

  #renderTips() {
    clear(this.tips)
    const { unclosed, stray } = unclosedTags(this.ta.value)
    const items = []
    for (const t of unclosed.slice(0, 2)) items.push(['<' + t + '>', ' 를 열었는데 닫지 않았어요. 끝에 ', '</' + t + '>', ' 를 붙여 봐요.'])
    for (const t of stray.slice(0, 2)) items.push(['</' + t + '>', ' 로 닫았는데 여는 ', '<' + t + '>', ' 가 없어요.'])
    if (!items.length) return
    for (const [a, b, c, d] of items) {
      this.tips.appendChild(h('p', { class: 'hp-tip' }, h('span', { 'aria-hidden': 'true' }, '🧩 '), h('code', {}, a), b, h('code', {}, c), d))
    }
  }
}

export default HtmlPlayground
