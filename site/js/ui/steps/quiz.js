// quiz — 확인 퀴즈 (SPEC §7.2): choice | ox | order | input
// 틀리면 흔들림 + 힌트 + 다시 시도, 맞으면 초록 반짝임 + 설명 + ctx.complete({ firstTry }).
// 키보드: choice는 숫자 1~9, ox는 O/X(또는 1/2), 화살표로 선택지 사이 이동.
// 선택 필드 code: 보기를 코드 글꼴(고정폭)로 보일지. true = 모두, false = 하나도 안, 배열 = 보기마다
//   (true/false, 또는 null이면 자동). 없으면 자동 판단: 보기 전체가 <code>…</code> 이거나,
//   터미널 명령(ls, cd …)·경로(~/ / ./)·옵션(-a)으로 시작하는 보기만 코드로 봐요.
import { h, fillName, flash, clear, showFeedbackInView } from '../../core/dom.js'
import { figure } from '../figure.js'
import { icon } from '../icons.js'
import { art } from '../../art/index.js'
import { hashString } from '../../content/stickers.js'

const KIND_LABEL = { choice: '하나 고르기', ox: 'O / X', order: '순서 맞추기', input: '직접 입력' }
const PRAISE = ['정답이에요!', '맞았어요!', '정확해요!']

// 사이트 공통 한/영 안내 문구 (SPEC §2, docs/research/critic.md). 글자만 쓰는 곳(textContent)은 INPUT_SOURCE_TEXT.
export const INPUT_SOURCE_TEXT = 'caps lock 키를 짧게 눌러 한/영을 바꿔요 (안 되면 control + 스페이스 바). 메뉴 막대의 A/한 표시로 확인해요.'
export const INPUT_SOURCE_TIP = '한글로 써졌어요. <kbd>caps lock</kbd> 키를 짧게 눌러 한/영을 바꿔요 (안 되면 <kbd>control</kbd> + <kbd>스페이스 바</kbd>). 메뉴 막대의 A/한 표시로 확인해요.'
// 맥의 파일·폴더 이름은 보통 대소문자를 같게 보지만(ls pictures도 돼요), 명령 이름과 옵션은 가려요.
export const CASE_TIP = '대문자와 소문자가 달라요. 명령 이름과 옵션(<code>-a</code> 같은 것)은 대문자·소문자를 가려요. 맥의 파일·폴더 이름은 대부분 같게 봐 주지만, 여기서는 보이는 그대로 써 봐요.'

const O_SVG = '<svg viewBox="0 0 60 60" width="64" height="64" aria-hidden="true"><circle cx="30" cy="30" r="20" fill="none" stroke="currentColor" stroke-width="8"/></svg>'
const X_SVG = '<svg viewBox="0 0 60 60" width="64" height="64" aria-hidden="true"><path d="M15 15 L45 45 M45 15 L15 45" stroke="currentColor" stroke-width="8" stroke-linecap="round"/></svg>'

function pick(list) {
  return list[Math.floor(Math.random() * list.length)]
}

export function normalizeAnswer(text) {
  return String(text ?? '').trim().replace(/\s+/g, ' ')
}

function plain(html) {
  return String(html ?? '').replace(/<[^>]*>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').trim()
}

// 코드 글꼴로 보일 만한 터미널 명령 이름 (보기의 첫 낱말이 이것이면 코드로 봐요)
const COMMANDS = new Set(['ls', 'cd', 'pwd', 'mkdir', 'touch', 'cat', 'echo', 'rm', 'rmdir', 'cp', 'mv', 'open', 'say', 'clear',
  'history', 'whoami', 'date', 'cal', 'man', 'help', 'which', 'tree', 'head', 'tail', 'wc', 'grep', 'sort', 'file', 'exit', 'sudo',
  'python3', 'node', 'git', 'brew', 'code', 'claude', 'zsh', 'bash', 'ping', 'curl', 'nano', 'vim', 'less', 'find', 'chmod', 'ssh',
  'top', 'kill', 'uptime', 'hostname', 'sl', 'pwdd', 'ㅣㄴ'])

/**
 * 보기를 코드 글꼴로 보일지 자동 판단 (사람 말 같은 보기는 코드로 보지 않아요).
 * 코드: 전체가 <code>…</code> · 첫 낱말이 터미널 명령(ls, cd -a …) · 경로/옵션(~/, /, ./, ../, -a, --help)으로 시작 ·
 *       한글 없는 파일 이름(hello.txt)이나 * / 가 든 낱말.
 * 코드 아님: 'me (홈 폴더)', 'return 키가 고장 났어요', 'command + C', '~요/다'로 끝나는 문장.
 */
export function looksLikeCode(html) {
  const raw = String(html ?? '').trim()
  if (/^<code>[^<]*<\/code>$/i.test(raw)) return true
  const t = plain(raw)
  if (!t) return false
  const words = t.split(/\s+/)
  const first = words[0]
  const sentence = /(요|다|까|죠|네)[.!?…)]*$/.test(t) // '~해요/~다'로 끝나는 문장
  if (/^[a-z][\w.-]*: [\x21-\x7E]/.test(t)) return true // 'zsh: command not found: sl' 같은 터미널 출력
  // 명령으로 시작해도 'ls 명령을 써요'처럼 문장이면 빼요 ('cd 바다', 'say 안녕하세요'는 명령)
  if (COMMANDS.has(first)) return !(sentence && words.length >= 3)
  if (sentence) return false
  if (/^(~|\.{1,2}\/|\/|--?[A-Za-z])/.test(first)) return true
  if (words.length === 1 && /^[\x21-\x7E]+$/.test(first) && (/[/*]/.test(first) || /^[\w-]+\.[A-Za-z0-9]{1,5}$/.test(first))) return true
  return false
}

/** step.code(true|false|배열)와 자동 판단을 합쳐 보기 i가 코드인지 */
function codeFor(step, choice, i) {
  const c = step.code
  if (typeof c === 'boolean') return c
  if (Array.isArray(c) && typeof c[i] === 'boolean') return c[i]
  return looksLikeCode(choice)
}

/**
 * order 보기마다 코드 글꼴인지 → boolean[].
 *  - step.code 가 true/false 면 모두 그대로, 배열이면 보기마다(그 칸이 null 이면 아래 자동 규칙).
 *  - 자동: 보기의 절반 이상이 코드면 경로 조각('학교/')처럼 짧은 보기도 코드 글꼴로 맞춰요.
 *    단 낱말 3개 이상인 사람 말('지울 이름이 맞는지 두 번 확인하기')은 그대로 둬요.
 */
export function orderCodeFlags(step) {
  const choices = step?.choices ?? []
  const own = choices.map((c, i) => codeFor(step ?? {}, c, i))
  if (typeof step?.code === 'boolean') return own
  const majority = own.filter(Boolean).length >= Math.ceil(choices.length / 2)
  return choices.map((c, i) => {
    if (Array.isArray(step.code) && typeof step.code[i] === 'boolean') return step.code[i]
    if (own[i]) return true
    return majority && plain(c).split(/\s+/).filter(Boolean).length < 3
  })
}

/** 화면에서 보이는 글 폭(한글·전각 1, 영문·숫자 약 0.55) */
function visualLength(str) {
  let n = 0
  for (const ch of String(str)) n += /[\u1100-\u11FF\u3000-\u9FFF\uAC00-\uD7AF\uFF00-\uFFEF]/.test(ch) ? 1 : ch.codePointAt(0) > 0x2000 ? 1.1 : 0.55
  return n
}

/**
 * 보기 배치를 정해요 → 'cols-2' | 'cols-2-wide' | 'cols-3' | 'cols-3-wide' | 'is-list'
 *  - 5개 이상이거나 긴 보기(22자 넘게)가 있으면 한 줄에 하나(is-list)
 *  - 3개: 아주 짧을 때만(보기 ≤ 6칸, 가장 긴 낱말 ≤ 4칸 — 한글 1칸, 영문 약 0.55칸) 어느 폭에서나 3칸(cols-3).
 *         조금 짧으면(보기 ≤ 11칸, 낱말 ≤ 6칸) 넓은 화면(900px 넘게)에서만 3칸(cols-3-wide), 좁으면 한 줄에 하나.
 *         그보다 길면 한 줄에 하나 → 좁은 칸에서 한국어 낱말이 중간에 쪼개지지 않아요.
 *  - 그 밖(2·4개)은 2칸. 단 띄어쓰기 없는 긴 낱말('www.example.com'처럼 7.5칸 넘게, / 가 든 경로는 / 에서 줄이 바뀌니 빼고)이
 *    있으면 넓은 화면(900px 넘게)에서만 2칸(cols-2-wide, 720px 화면의 2칸은 한글 약 8자 폭), 12칸 넘으면 한 줄에 하나.
 */
export function choiceLayout(choices) {
  const texts = (choices ?? []).map((c) => plain(c))
  const lens = texts.map(visualLength)
  const longestWord = Math.max(0, ...texts.flatMap((t) => t.split(/\s+/)).map(visualLength))
  if (texts.length > 4 || texts.some((t) => t.length > 22)) return 'is-list'
  if (texts.length === 3) {
    if (Math.max(...lens) <= 6 && longestWord <= 4) return 'cols-3'
    if (Math.max(...lens) <= 11 && longestWord <= 6) return 'cols-3-wide'
    return 'is-list'
  }
  const longestUnbroken = Math.max(0, ...texts.flatMap((t) => t.split(/\s+/)).filter((w) => !w.includes('/')).map(visualLength))
  if (longestUnbroken > 12) return 'is-list'
  if (longestUnbroken > 7.5) return 'cols-2-wide'
  return 'cols-2'
}

/** SVG 문자열의 가로:세로 비율 (viewBox 또는 width/height, 모르면 1.6) */
export function artAspect(svg) {
  const s = String(svg ?? '')
  const vb = /viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)/i.exec(s)
  const wh = /<svg\b[^>]*?\bwidth\s*=\s*["']([\d.]+)["'][^>]*?\bheight\s*=\s*["']([\d.]+)["']/i.exec(s)
  const [w, hh] = (vb ? [vb[1], vb[2]] : wh ? [wh[1], wh[2]] : []).map(Number)
  return w > 0 && hh > 0 ? w / hh : 1.6
}

/** 늘 같은 결과가 나오는 섞기. 정답 순서와 똑같아지면 한 칸 돌려요. */
function shuffledOrder(n, seed, avoid) {
  const idx = Array.from({ length: n }, (_, i) => i)
  let s = seed || 1
  for (let i = n - 1; i > 0; i--) {
    s = (Math.imul(s, 1103515245) + 12345) >>> 0
    const j = s % (i + 1)
    ;[idx[i], idx[j]] = [idx[j], idx[i]]
  }
  if (avoid && n > 1 && idx.every((v, i) => v === avoid[i])) idx.push(idx.shift())
  return idx
}

function isTypingTarget(el) {
  return Boolean(el && (el.matches?.('input, textarea, select, [contenteditable], [contenteditable] *, .term-input')))
}

export default function renderQuizStep(step, ctx) {
  const name = ctx.nickname
  const kind = KIND_LABEL[step.kind] ? step.kind : 'choice'
  const qid = `q-${hashString(ctx.questionKey || String(Math.random()))}`
  let attempts = ctx.retrying ? 1 : 0
  let solved = false
  const cleanups = []

  const feedback = h('div', { class: 'quiz-feedback', role: 'status', 'aria-live': 'polite' })
  const body = h('div', { class: 'quiz-body' })
  const svg = step.art ? art(step.art) : ''

  // 그림이 있는 긴 보기나 경로 만들기는 넓은 카드에서 그림을 왼쪽, 문제를 오른쪽에 놓아요.
  const artEl = figure(svg, 'quiz-art')
  const sideArt = Boolean(svg) && (step.joinPath || (kind === 'choice' && choiceLayout(step.choices ?? []) === 'is-list')) && artAspect(svg) < 2.2
  const main = [
    h('h2', { class: 'quiz-q', id: qid, html: fillName(step.question, name) }),
    step.body ? h('div', { class: 'prose quiz-extra', html: fillName(step.body, name) }) : null,
    body,
    feedback,
  ]
  const el = h('section', { class: ['step-quiz', 'card', `kind-${kind}`, svg && 'has-art', sideArt && 'art-side'], 'aria-labelledby': qid },
    h('div', { class: 'quiz-kicker' },
      h('span', { class: 'quiz-badge' }, ctx.mode === 'review' ? '복습 퀴즈' : '확인 퀴즈'),
      h('span', { class: 'quiz-kind' }, KIND_LABEL[kind]),
      ctx.alreadyDone && ctx.mode !== 'review' ? h('span', { class: 'quiz-again' }, '이미 푼 문제예요. 다시 풀어도 좋아요.') : null,
    ),
    sideArt ? h('div', { class: 'quiz-split' }, artEl, h('div', { class: 'quiz-main' }, main)) : [artEl, ...main],
  )

  function showFeedback(tone, title, html) {
    clear(feedback)
    const box = h('div', { class: `fb fb-${tone}` },
      h('span', { class: 'fb-ico', 'aria-hidden': 'true' }, tone === 'ok' ? icon('check', 24) : icon('light', 22)),
      h('div', { class: 'fb-text' }, title ? h('strong', {}, title) : null, html ? h('div', { html }) : null),
    )
    feedback.appendChild(box)
    showFeedbackInView(box)
  }

  function wrong(target, extraHint) {
    if (!attempts) ctx.missed?.()
    attempts += 1
    ctx.sound?.play('wrong')
    flash(target, 'anim-shake', 520)
    const hint = extraHint || (step.hint ? fillName(step.hint, name) : '')
    showFeedback('bad', kind === 'order' ? '순서가 조금 달라요.' : '한 번 더 생각해 봐요.', hint || '앞에서 확인한 내용을 떠올려 보세요.')
    ctx.say?.('', 'oops')
  }

  function right(target) {
    if (solved) return
    solved = true
    el.classList.add('is-solved')
    ctx.sound?.play('correct')
    flash(target, 'anim-glow', 950)
    const praise = attempts === 0 ? pick(PRAISE) : '다시 풀어서 맞혔어요!'
    showFeedback('ok', praise, step.explain ? fillName(step.explain, name) : '')
    ctx.say?.('', 'cheer')
    ctx.complete({ firstTry: attempts === 0 })
  }

  // ---------------- choice / ox: 라디오 그룹 ----------------
  function radioGroup(buttons, onChoose) {
    const group = h('div', { class: 'choices', role: 'radiogroup', 'aria-labelledby': qid })
    buttons.forEach((btn, i) => {
      btn.setAttribute('role', 'radio')
      btn.setAttribute('aria-checked', 'false')
      btn.tabIndex = i === 0 ? 0 : -1
      btn.addEventListener('click', () => onChoose(i))
      btn.addEventListener('keydown', (e) => {
        const keys = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }
        if (!(e.key in keys)) return
        e.preventDefault()
        const next = (i + keys[e.key] + buttons.length) % buttons.length
        buttons.forEach((b, j) => (b.tabIndex = j === next ? 0 : -1))
        buttons[next].focus()
      })
      group.appendChild(btn)
    })
    return group
  }

  function choose(buttons, i, correct) {
    if (solved) return
    const btn = buttons[i]
    if (btn.getAttribute('aria-disabled') === 'true') return
    buttons.forEach((b, j) => {
      b.setAttribute('aria-checked', String(j === i))
      b.tabIndex = j === i ? 0 : -1
    })
    if (correct) {
      btn.classList.add('is-right')
      buttons.forEach((b) => b.setAttribute('aria-disabled', 'true')) // 다 풀었어요: Return 키가 '다음'으로 가요
      right(btn)
    } else {
      btn.classList.add('is-wrong')
      btn.setAttribute('aria-disabled', 'true')
      btn.setAttribute('aria-checked', 'false')
      wrong(btn)
    }
  }

  function onKeys(handler) {
    const fn = (e) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || solved) return
      if (isTypingTarget(document.activeElement)) return
      if (!el.isConnected || document.querySelector('dialog[open]')) return
      handler(e)
    }
    document.addEventListener('keydown', fn)
    cleanups.push(() => document.removeEventListener('keydown', fn))
  }

  if (kind === 'choice') {
    const choices = step.choices ?? []
    const buttons = choices.map((c, i) => h('button', { class: ['choice', codeFor(step, c, i) && 'is-code'], type: 'button' },
      h('span', { class: 'choice-key', 'aria-hidden': 'true' }, String(i + 1)),
      h('span', { class: 'choice-text', html: fillName(c, name) }),
      h('span', { class: 'choice-mark', 'aria-hidden': 'true' }),
    ))
    const group = radioGroup(buttons, (i) => choose(buttons, i, i === step.answer))
    const layout = choiceLayout(choices)
    if (layout !== 'cols-2') group.classList.add(layout)
    body.appendChild(group)
    body.appendChild(h('p', { class: 'quiz-help' }, '숫자 키 ', h('kbd', {}, '1'), '~', h('kbd', {}, String(Math.max(1, choices.length))), '로도 고를 수 있어요.'))
    onKeys((e) => {
      const n = Number(e.key)
      if (Number.isInteger(n) && n >= 1 && n <= buttons.length) {
        e.preventDefault()
        buttons[n - 1].focus()
        choose(buttons, n - 1, n - 1 === step.answer)
      }
    })
  }

  if (kind === 'ox') {
    const yes = h('button', { class: 'ox ox-o', type: 'button', 'aria-label': 'O, 맞아요' }, h('span', { class: 'ox-mark', html: O_SVG }), h('span', { class: 'ox-label' }, '맞아요'))
    const no = h('button', { class: 'ox ox-x', type: 'button', 'aria-label': 'X, 아니에요' }, h('span', { class: 'ox-mark', html: X_SVG }), h('span', { class: 'ox-label' }, '아니에요'))
    const buttons = [yes, no]
    const group = radioGroup(buttons, (i) => choose(buttons, i, (i === 0) === Boolean(step.answer)))
    group.classList.add('ox-row')
    body.appendChild(group)
    body.appendChild(h('p', { class: 'quiz-help' }, h('kbd', {}, 'O'), ' 또는 ', h('kbd', {}, 'X'), ' 키로도 고를 수 있어요.'))
    onKeys((e) => {
      const k = e.key.toLowerCase()
      const i = k === 'o' || k === '1' ? 0 : k === 'x' || k === '2' ? 1 : -1
      if (i < 0) return
      e.preventDefault()
      buttons[i].focus()
      choose(buttons, i, (i === 0) === Boolean(step.answer))
    })
  }

  if (kind === 'order') {
    const choices = step.choices ?? []
    const answer = Array.isArray(step.answer) ? step.answer : []
    const seed = ctx.questionKey || step.question
    const order = shuffledOrder(choices.length, hashString(ctx.mode === 'review' ? seed + '#' + ctx.reviewRound : seed), answer)
    const picked = []
    const codeFlags = orderCodeFlags(step)

    const slots = step.joinPath
      ? h('output', { class: 'path-preview', 'aria-label': '내가 만든 경로', 'aria-live': 'polite' })
      : h('ol', { class: 'order-slots', 'aria-label': '내가 고른 순서' })
    const count = h('span', { class: 'order-count' })
    const pool = h('div', { class: 'order-pool', role: 'group', 'aria-label': '고를 수 있는 것들' })
    const undoBtn = h('button', { class: 'btn btn-sm', type: 'button' })
    const resetBtn = h('button', { class: 'btn btn-sm btn-ghost', type: 'button' }, '처음부터')
    const checkBtn = h('button', { class: 'btn btn-primary', type: 'button' }, '확인하기')

    let redoFrom = -1
    const poolButtons = new Map()
    for (const i of order) {
      const b = h('button', { class: ['order-item', codeFlags[i] && 'is-code'], type: 'button', html: fillName(choices[i], name) })
      b.addEventListener('click', () => {
        if (solved || picked.includes(i)) return
        picked.push(i)
        ctx.sound?.play('click')
        renderOrder()
        if (picked.length === choices.length) {
          checkBtn.focus({ preventScroll: true })
          showFeedbackInView(checkBtn)
        }
      })
      poolButtons.set(i, b)
      pool.appendChild(b)
    }

    function renderOrder(wrongAt = -1) {
      clear(slots)
      redoFrom = wrongAt
      count.textContent = `${picked.length} / ${choices.length}`
      if (step.joinPath) {
        slots.classList.toggle('is-empty', !picked.length)
        slots.classList.toggle('is-right', solved)
        if (!picked.length) slots.textContent = '조각을 눌러 경로를 이어 보세요.'
        picked.forEach((i, s) => slots.appendChild(h('span', { class: s === wrongAt && 'is-wrong' }, choices[i])))
      } else {
        for (let s = 0; s < choices.length; s++) {
          const i = picked[s]
          slots.appendChild(h('li', { class: ['order-slot', i === undefined && 'is-empty', s === wrongAt && 'is-wrong', solved && 'is-right'] },
            h('span', { class: 'slot-no', 'aria-hidden': 'true' }, String(s + 1)),
            i === undefined
              ? h('span', { class: 'slot-empty' }, s === picked.length ? '다음 선택이 여기에 와요' : '')
              : h('span', { class: ['slot-text', codeFlags[i] && 'is-code'], html: fillName(choices[i], name) }),
          ))
        }
      }
      for (const [i, b] of poolButtons) {
        const used = picked.includes(i)
        b.disabled = used || solved
        b.classList.toggle('is-used', used)
      }
      undoBtn.replaceChildren(icon('back', 16), wrongAt >= 0 ? '틀린 곳부터 다시' : '하나 빼기')
      undoBtn.disabled = solved || picked.length === 0
      resetBtn.disabled = solved || picked.length === 0
      checkBtn.disabled = solved || wrongAt >= 0 || picked.length !== choices.length
      checkBtn.classList.toggle('is-ready', !checkBtn.disabled)
    }

    function rewind(length) {
      picked.length = length
      clear(feedback)
      renderOrder()
      pool.querySelector('button:enabled')?.focus({ preventScroll: true })
      if (pool.getBoundingClientRect().top < 96) pool.scrollIntoView({ block: 'center' })
    }
    undoBtn.addEventListener('click', () => rewind(redoFrom >= 0 ? redoFrom : picked.length - 1))
    resetBtn.addEventListener('click', () => rewind(0))
    checkBtn.addEventListener('click', () => {
      if (picked.length !== choices.length || solved) return
      const firstBad = picked.findIndex((v, k) => v !== answer[k])
      if (firstBad === -1) {
        right(slots)
        renderOrder() // solved 상태로 초록색 칸을 그려요
      } else {
        renderOrder(firstBad)
        undoBtn.focus({ preventScroll: true })
        const okCount = firstBad
        const where = okCount > 0 ? `앞에서부터 ${okCount}개는 맞았어요. ${firstBad + 1}번째를 다시 생각해 봐요.` : '첫 번째부터 다시 생각해 봐요.'
        wrong(slots, [where, step.hint ? fillName(step.hint, name) : ''].filter(Boolean).join(' '))
      }
    })

    renderOrder()
    body.appendChild(h('div', { class: ['order', step.joinPath && 'build-path'] },
      h('div', { class: 'order-source' }, h('p', { class: 'order-label' }, '순서대로 눌러 보세요'), pool),
      h('div', { class: 'order-result' }, h('p', { class: 'order-label' }, step.joinPath ? '내가 만든 경로' : '내가 고른 순서', count), slots),
      h('div', { class: 'order-tools' }, undoBtn, resetBtn, h('span', { class: 'spacer' }), checkBtn),
    ))
  }

  if (kind === 'input') {
    const answers = [].concat(step.answer ?? []).map(normalizeAnswer)
    const asciiAnswers = answers.every((a) => /^[\x20-\x7E]*$/.test(a))
    const input = h('input', {
      class: 'input mono quiz-text', type: 'text', autocomplete: 'off', autocapitalize: 'none', autocorrect: 'off',
      spellcheck: 'false', 'aria-labelledby': qid, placeholder: step.placeholder || '여기에 답을 써요',
    })
    const submit = h('button', { class: 'btn btn-primary', type: 'button' }, '확인하기')
    const check = () => {
      if (solved) return
      const value = normalizeAnswer(input.value)
      if (!value) {
        showFeedback('info', '먼저 답을 써 주세요.', '')
        input.focus()
        return
      }
      if (answers.includes(value)) {
        input.readOnly = true
        submit.disabled = true
        input.classList.add('is-right')
        right(input)
        return
      }
      let smart = ''
      if (asciiAnswers && /[ㄱ-ㆎ가-힣]/.test(value)) smart = INPUT_SOURCE_TIP
      else if (answers.some((a) => a.toLowerCase() === value.toLowerCase())) smart = CASE_TIP
      else if (answers.some((a) => a.replace(/ /g, '') === value.replace(/ /g, ''))) smart = '띄어쓰기를 확인해 봐요. 명령 이름 뒤에는 빈칸이 하나 있어요.'
      const hint = [smart, step.hint ? fillName(step.hint, name) : ''].filter(Boolean).join(' ')
      input.classList.add('is-bad')
      wrong(input, hint)
      input.focus()
      input.select()
    }
    input.addEventListener('input', () => input.classList.remove('is-bad'))
    input.addEventListener('keydown', (e) => {
      if (!solved && e.key === 'Enter' && !e.isComposing && e.keyCode !== 229) {
        e.preventDefault()
        check()
      }
    })
    submit.addEventListener('click', check)
    body.appendChild(h('div', { class: 'quiz-input-row' }, input, submit))
    // 정답이 return/enter 키 이름이면 안내 줄이 답을 알려 주게 되니 빼요
    if (!answers.some((a) => /^(return|enter|리턴|엔터)( 키)?$/i.test(a))) {
      body.appendChild(h('p', { class: 'quiz-help' }, '다 쓰면 ', h('kbd', {}, 'return'), ' 키를 눌러도 돼요.'))
    }
    if (ctx.mode !== 'review') requestAnimationFrame(() => el.isConnected && input.focus({ preventScroll: true }))
  }

  return {
    el,
    stageClass: sideArt || (kind === 'order' && !step.joinPath) ? 'is-quiz-wide' : null,
    destroy() {
      cleanups.forEach((fn) => fn())
    },
  }
}
