// 명령줄 해석기 (zsh 흉내).
// - 작은따옴표 '..', 큰따옴표 "..", 백슬래시 \ 이스케이프
// - ~ 확장(따옴표 밖, 단어 맨 앞), $변수, {a,b} 중괄호 확장
// - * ? [abc] 글롭 표시(실제 파일 찾기는 셸이 vfs에서 해요)
// - > >> < 2> 2>> 리디렉션, | 파이프, ; && || 이어 쓰기
// DOM 없이 node에서도 동작해요.

const SPACE = /[ \t\n\r]/
const GLOB_CHARS = new Set(['*', '?', '['])
const VAR_START = /[A-Za-z_]/
const VAR_CHAR = /[A-Za-z0-9_]/

/**
 * 한 줄을 토큰으로 나눠요.
 * → { tokens: Array<Word | Op>, error? }
 *   Word = { type:'word', parts: Part[], raw }
 *   Part = { text, quoted } | { var, quoted } | { tilde: true }
 *   Op   = { type:'op', op: ';'|'&&'|'||'|'|'|'&'|'>'|'>>'|'<'|'2>'|'2>>' }
 *   error = { code:'unclosed-quote', quote } | { code:'backslash' } | { code:'subst' }
 */
export function tokenize(line) {
  const src = String(line ?? '').normalize('NFC')
  const tokens = []
  let word = null
  let i = 0

  const startWord = () => {
    if (!word) word = { type: 'word', parts: [], start: i }
    return word
  }
  const endWord = () => {
    if (word) {
      word.raw = src.slice(word.start, i)
      delete word.start
      tokens.push(word)
    }
    word = null
  }
  const pushText = (text, quoted) => {
    const w = startWord()
    const last = w.parts[w.parts.length - 1]
    if (last && 'text' in last && last.quoted === quoted) last.text += text
    else w.parts.push({ text, quoted })
  }
  const pushOp = (op) => {
    endWord()
    tokens.push({ type: 'op', op })
  }
  const readVar = (quoted) => {
    // src[i] === '$'
    const next = src[i + 1]
    if (next === '(') return { error: { code: 'subst' } }
    if (next === '{') {
      const close = src.indexOf('}', i + 2)
      if (close < 0) return { error: { code: 'unclosed-quote', quote: '{' } }
      const name = src.slice(i + 2, close)
      i = close + 1
      return { part: { var: name, quoted } }
    }
    if (next === '?' || next === '$' || next === '#' || (next && /[0-9]/.test(next))) {
      i += 2
      return { part: { var: next, quoted } }
    }
    if (next && VAR_START.test(next)) {
      let j = i + 1
      while (j < src.length && VAR_CHAR.test(src[j])) j++
      const name = src.slice(i + 1, j)
      i = j
      return { part: { var: name, quoted } }
    }
    i++
    return { part: { text: '$', quoted } }
  }

  while (i < src.length) {
    const c = src[i]
    if (SPACE.test(c)) {
      endWord()
      i++
      continue
    }
    if (c === ';') { pushOp(';'); i++; continue }
    if (c === '&') {
      if (src[i + 1] === '&') { pushOp('&&'); i += 2 } else { pushOp('&'); i++ }
      continue
    }
    if (c === '|') {
      if (src[i + 1] === '|') { pushOp('||'); i += 2 } else { pushOp('|'); i++ }
      continue
    }
    if (c === '>') {
      if (src[i + 1] === '>') { pushOp('>>'); i += 2 } else { pushOp('>'); i += src[i + 1] === '|' || src[i + 1] === '!' ? 2 : 1 }
      continue
    }
    if (c === '<') { pushOp('<'); i++; continue }
    if (c === '2' && !word && src[i + 1] === '>') {
      if (src[i + 2] === '>') { pushOp('2>>'); i += 3 } else { pushOp('2>'); i += 2 }
      continue
    }
    if (c === "'") {
      const close = src.indexOf("'", i + 1)
      if (close < 0) return { tokens, error: { code: 'unclosed-quote', quote: "'" } }
      pushText(src.slice(i + 1, close), true)
      startWord()
      i = close + 1
      continue
    }
    if (c === '"') {
      startWord()
      i++
      let closed = false
      while (i < src.length) {
        const d = src[i]
        if (d === '"') { closed = true; i++; break }
        if (d === '\\' && i + 1 < src.length && '$`"\\\n'.includes(src[i + 1])) {
          // \ + 줄바꿈은 '다음 줄에 이어서'라는 뜻이라 둘 다 없어져요 (zsh 와 같아요)
          if (src[i + 1] !== '\n') pushText(src[i + 1], true)
          i += 2
          continue
        }
        if (d === '$') {
          const { part, error } = readVar(true)
          if (error) return { tokens, error }
          if ('text' in part) pushText(part.text, true)
          else word.parts.push(part)
          continue
        }
        if (d === '`') return { tokens, error: { code: 'subst' } }
        pushText(d, true)
        i++
      }
      if (!closed) return { tokens, error: { code: 'unclosed-quote', quote: '"' } }
      continue
    }
    if (c === '\\') {
      if (i + 1 >= src.length) return { tokens, error: { code: 'backslash' } }
      if (src[i + 1] === '\n') {
        // 줄 끝 \ 로 이어 친 줄: \ 와 줄바꿈이 함께 사라져요 (낱말은 이어져요)
        i += 2
        continue
      }
      pushText(src[i + 1], true)
      i += 2
      continue
    }
    if (c === '$') {
      const { part, error } = readVar(false)
      if (error) return { tokens, error }
      if ('text' in part) pushText(part.text, false)
      else startWord().parts.push(part)
      continue
    }
    if (c === '`') return { tokens, error: { code: 'subst' } }
    if (c === '~' && !word) {
      const next = src[i + 1]
      if (next === undefined || next === '/' || SPACE.test(next) || ';&|<>'.includes(next)) {
        startWord().parts.push({ tilde: true })
        i++
        continue
      }
    }
    pushText(c, false)
    i++
  }
  endWord()
  return { tokens }
}

/**
 * 한 줄 전체를 해석해요.
 * → { list: [{ sep: null|';'|'&&'|'||', pipeline: Simple[] }], error? }
 *   Simple = { words: Word[], redirects: [{ op, word }] }
 *   error = { code, ... } — 'unclosed-quote' | 'backslash' | 'subst' | 'continuation'(kind: pipe|cmdand|cmdor)
 *           | 'parse'(near) | 'background'
 */
export function parseLine(line) {
  const { tokens, error } = tokenize(line)
  if (error) return { list: [], error }
  const list = []
  let pipeline = []
  let simple = { words: [], redirects: [] }
  let sep = null
  let lastOp = null

  const finishSimple = (op) => {
    if (!simple.words.length && !simple.redirects.length) return { code: 'parse', near: op }
    pipeline.push(simple)
    simple = { words: [], redirects: [] }
    return null
  }

  for (let t = 0; t < tokens.length; t++) {
    const tok = tokens[t]
    if (tok.type === 'word') {
      simple.words.push(tok)
      lastOp = null
      continue
    }
    const { op } = tok
    if (op === '>' || op === '>>' || op === '<' || op === '2>' || op === '2>>') {
      const target = tokens[t + 1]
      if (!target || target.type !== 'word') return { list: [], error: { code: 'parse', near: target ? target.op : '\\n' } }
      simple.redirects.push({ op, word: target })
      t++
      lastOp = null
      continue
    }
    if (op === '&') return { list: [], error: { code: 'background' } }
    if (op === '|') {
      const err = finishSimple('|')
      if (err) return { list: [], error: err }
      lastOp = '|'
      continue
    }
    // ; && ||
    const err = finishSimple(op)
    if (err) return { list: [], error: err }
    list.push({ sep, pipeline })
    pipeline = []
    sep = op
    lastOp = op
  }

  if (simple.words.length || simple.redirects.length) pipeline.push(simple)
  if (lastOp === '|') return { list: [], error: { code: 'continuation', kind: 'pipe' } }
  if (lastOp === '&&') return { list: [], error: { code: 'continuation', kind: 'cmdand' } }
  if (lastOp === '||') return { list: [], error: { code: 'continuation', kind: 'cmdor' } }
  if (pipeline.length) list.push({ sep, pipeline })
  return { list }
}

/** 글롭 문자를 글자 그대로 쓰도록 \ 를 붙여요. */
export function escapeGlob(text) {
  return String(text).replace(/[*?[\]\\]/g, (c) => '\\' + c)
}

/** \ 이스케이프를 풀어 글자로 돌려요. */
export function unescapeGlob(pattern) {
  return String(pattern).replace(/\\(.)/g, '$1')
}

/** 이스케이프되지 않은 글롭 문자가 있는지 */
export function hasGlob(pattern) {
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i]
    if (c === '\\') { i++; continue }
    if (c === '*' || c === '?') return true
    if (c === '[' && pattern.indexOf(']', i + 2) > i) return true
  }
  return false
}

/** 경로 한 조각의 글롭 패턴 → 정규식 (zsh처럼 대소문자를 구별해요) */
export function globToRegExp(pattern) {
  let re = '^'
  for (let i = 0; i < pattern.length; i++) {
    const c = pattern[i]
    if (c === '\\' && i + 1 < pattern.length) {
      re += escapeRe(pattern[++i])
    } else if (c === '*') {
      re += '[^/]*'
    } else if (c === '?') {
      re += '[^/]'
    } else if (c === '[') {
      const close = pattern.indexOf(']', i + 2)
      if (close < 0) { re += '\\['; continue }
      let body = pattern.slice(i + 1, close)
      let negate = false
      if (body[0] === '!' || body[0] === '^') { negate = true; body = body.slice(1) }
      body = body.replace(/\\/g, '\\\\').replace(/\]/g, '\\]').replace(/\^/g, '\\^')
      re += `[${negate ? '^' : ''}${body}]`
      i = close
    } else {
      re += escapeRe(c)
    }
  }
  return new RegExp(re + '$', 'u')
}

function escapeRe(c) {
  return c.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&')
}

/** {a,b,c} 와 {1..3} 중괄호 확장 (따옴표 없는 단어만) */
export function expandBraces(text) {
  let depth = 0
  let start = -1
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c === '{') {
      if (depth === 0) start = i
      depth++
    } else if (c === '}' && depth > 0) {
      depth--
      if (depth === 0) {
        const inner = text.slice(start + 1, i)
        const pre = text.slice(0, start)
        const post = text.slice(i + 1)
        const range = inner.match(/^(-?\d+)\.\.(-?\d+)$/) || inner.match(/^([a-zA-Z])\.\.([a-zA-Z])$/)
        let items = null
        if (range) items = expandRange(range[1], range[2])
        else {
          const alts = splitTopLevel(inner)
          if (alts.length > 1) items = alts
        }
        if (!items) continue
        const out = []
        for (const item of items) for (const tail of expandBraces(post)) out.push(...expandBraces(pre + item).map((h) => h + tail))
        return out
      }
    }
  }
  return [text]
}

function expandRange(a, b) {
  const isNum = /^-?\d+$/.test(a)
  const from = isNum ? Number(a) : a.charCodeAt(0)
  const to = isNum ? Number(b) : b.charCodeAt(0)
  const step = from <= to ? 1 : -1
  const out = []
  for (let n = from; step > 0 ? n <= to : n >= to; n += step) {
    out.push(isNum ? String(n) : String.fromCharCode(n))
    if (out.length > 1000) break
  }
  return out
}

function splitTopLevel(inner) {
  const out = []
  let depth = 0
  let cur = ''
  for (const c of inner) {
    if (c === '{') depth++
    if (c === '}') depth--
    if (c === ',' && depth === 0) {
      out.push(cur)
      cur = ''
    } else cur += c
  }
  out.push(cur)
  return out
}

/**
 * 단어 하나를 펼쳐요 (~, $변수, {a,b}). 글롭은 표시만 해 두고 셸이 vfs에서 찾아요.
 * → Field[]  ({ text, pattern, glob })
 *   text: 최종 글자, pattern: 글롭용(따옴표 안 글자는 \ 로 보호), glob: 펼칠 글롭이 있는지
 * opts: { home, env: object | (name) => string|undefined }
 */
export function expandWord(word, { home = '~', env = {} } = {}) {
  const lookup = typeof env === 'function' ? env : (name) => env[name]
  const onlyBareVars = word.parts.length > 0 && word.parts.every((p) => 'var' in p && !p.quoted)
  const braceable = word.parts.every((p) => 'text' in p && !p.quoted)
  if (braceable) {
    const raw = word.parts.map((p) => p.text).join('')
    const variants = expandBraces(raw)
    if (variants.length > 1 || variants[0] !== raw) {
      return variants.map((v) => ({ text: unescapeGlob(v), pattern: v, glob: hasGlob(v) }))
    }
  }
  let text = ''
  let pattern = ''
  for (const part of word.parts) {
    if (part.tilde) {
      text += home
      pattern += escapeGlob(home)
    } else if ('var' in part) {
      const value = String(lookup(part.var) ?? '')
      text += value
      pattern += escapeGlob(value)
    } else if (part.quoted) {
      text += part.text
      pattern += escapeGlob(part.text)
    } else {
      text += part.text
      pattern += part.text.replace(/\\/g, '\\\\')
    }
  }
  if (onlyBareVars && text === '') return []
  const glob = hasGlob(pattern)
  return [{ text: glob ? text : text, pattern, glob }]
}

/**
 * (SPEC 8.2) 간단 버전: 첫 번째 명령만 돌려줘요. 글롭은 펼치지 않아요.
 * parse(line, { home, env }) → { argv, redirect?: { op, target }, error? }
 */
export function parse(line, opts = {}) {
  const { list, error } = parseLine(line)
  if (error) return { argv: [], error }
  const simple = list[0]?.pipeline[0]
  if (!simple) return { argv: [] }
  const argv = simple.words.flatMap((w) => expandWord(w, opts).map((f) => f.text))
  const out = { argv }
  const r = simple.redirects.find((x) => x.op === '>' || x.op === '>>')
  if (r) out.redirect = { op: r.op, target: expandWord(r.word, opts).map((f) => f.text).join(' ') }
  return out
}
