// real — "진짜 맥에서 해 보기" 미션 카드 (SPEC §7.7)
// 체크리스트를 모두 체크하고(verify가 있으면 답도 맞으면) complete.
// 선택 필드:
//   tip            팁 상자(HTML 문자열 또는 배열 — 여러 개면 상자도 여러 개)
//   sideBySide     '브라우저와 터미널을 나란히 놓는 법' 접는 안내. 기본은 터미널을 쓰는 미션(typeIt이 있거나
//                  제목·본문·순서·체크리스트에 '터미널'이 나올 때)에서만 보여요. true = 늘 보여요, false = 늘 숨겨요.
//   verify.emptyText / verify.placeholder   빈 칸으로 '확인하기'를 눌렀을 때 글 / 입력 칸 안내 글.
//                  사용자가 입력해야 하는 범위를 구체적으로 적어 주세요.
//   typeItIn       typeIt 을 어디에 칠지: 'terminal'(기본) | 'finder' | 짧은 이름표('폴더로 이동 칸', 'Spotlight' 등).
//                  터미널이 아니면 안내 글이 '<이름>에 … 직접 쳐 보세요'로 바뀌고 % 프롬프트 없이 밝은 입력 칸 모양으로 보여요.
//                  이때는 typeIt 이 있어도 '터미널을 쓰는 미션'으로 치지 않아요(verify 기본 문구·나란히 놓기 안내).
//   checkAfter     특정 명령 뒤에 직접 확인하는 단계. 다음 명령과 완료 체크리스트는 확인 후 표시한다.
import { h, fillName, flash, clear } from '../../core/dom.js'
import { figure } from '../figure.js'
import { icon } from '../icons.js'
import { art } from '../../art/index.js'

let uid = 0

const TYPE_TARGET = { terminal: '터미널', finder: 'Finder' }

/**
 * typeItIn → { terminal, label }  (순수 함수)
 *   없음/'terminal' → { terminal: true, label: '터미널' } · 'finder' → { terminal: false, label: 'Finder' } · '폴더로 이동 칸' → 그대로
 */
export function typeTarget(typeItIn) {
  const raw = typeof typeItIn === 'string' ? typeItIn.trim() : ''
  if (!raw || raw.toLowerCase() === 'terminal' || raw === '터미널') return { terminal: true, label: '터미널' }
  return { terminal: false, label: TYPE_TARGET[raw.toLowerCase()] ?? raw }
}

/** 붙여 넣은 글의 아무 줄이나 정규식에 맞으면 통과 (앞뒤 공백 무시) */
export function verifyText(pattern, text) {
  let re
  try {
    re = new RegExp(pattern)
  } catch {
    return false
  }
  return String(text ?? '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean)
    .some((l) => re.test(l))
}

async function copyText(text, codeEl) {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    /* 아래 방법으로 */
  }
  try {
    const ta = h('textarea', { 'aria-hidden': 'true', style: 'position:fixed;left:-9999px;top:0;opacity:0' })
    ta.value = text
    document.body.appendChild(ta)
    ta.select()
    const ok = document.execCommand('copy')
    ta.remove()
    if (ok) return true
  } catch {
    /* 아래 방법으로 */
  }
  // 마지막 방법: 글자를 선택해 두고 ⌘C 안내
  const range = document.createRange()
  range.selectNodeContents(codeEl)
  const sel = getSelection()
  sel.removeAllRanges()
  sel.addRange(range)
  return false
}

export default function renderRealStep(step, ctx) {
  const name = ctx.nickname
  const id = `real-${++uid}`
  const svg = step.art ? art(step.art) : ''
  const pair = Boolean(step.pair || ctx.lesson?.pair)
  // 터미널을 쓰는 미션인지: 명령을 직접 치거나(typeIt, 터미널에 칠 때) 글에 '터미널'이 나와요 → 기본 문구·'나란히 놓기' 안내에 써요
  const target = typeTarget(step.typeIt?.length ? step.typeItIn : undefined)
  const typesCommands = (step.typeIt ?? []).length > 0 && target.terminal
  const mentionsTerminal = /터미널/.test([step.title, step.body, ...(step.steps ?? []), ...(step.checklist ?? [])].join(' '))
  const usesTerminal = typesCommands || mentionsTerminal
  let verified = !step.verify || ctx.alreadyDone
  let finished = false

  const status = h('div', { class: 'real-status', role: 'status' })

  // 순서
  const steps = (step.steps ?? []).length
    ? h('ol', { class: 'real-steps' }, step.steps.map((s, i) => h('li', {},
      h('span', { class: 'rs-no', 'aria-hidden': 'true' }, String(i + 1)),
      h('div', { class: 'rs-text', html: fillName(s, name) }),
    )))
    : null

  // 터미널에서 명령을 읽고 한 줄씩 확인할 수 있도록 복사 버튼을 두지 않는다.
  //   typeItIn 이 터미널이 아니면(Finder의 '폴더로 이동' 칸 등) % 프롬프트 없이 밝은 입력 칸 모양으로 보여요.
  const asciiOnly = (step.typeIt ?? []).every((t) => /^[\x20-\x7E]*$/.test(String(t)))
  const typeNote = target.terminal
    ? `% 뒤의 명령만 한 줄씩 직접 입력하고 return을 눌러요. ${asciiOnly ? '영어 입력 상태를 확인하세요.' : '한글 부분에서만 한/영을 바꿔요.'}`
    : `복사하지 말고 ${target.label}에 한 글자씩 직접 쳐 보세요.${asciiOnly ? ' (메뉴 막대의 입력 소스가 A인지 먼저 확인!)' : ''}`
  const commands = step.typeIt ?? []
  const typeList = commands.length
    ? h('div', { class: ['copy-list', 'type-it-list', !target.terminal && 'is-field'] },
      h('p', { class: 'type-it-note' }, typeNote))
    : null
  const boxes = []
  const gates = []
  let group = typeList
  for (const cmd of commands) {
    group.appendChild(h('div', { class: ['copy-block', 'type-it-block', !target.terminal && 'is-field'] },
      target.terminal ? h('span', { class: 'copy-prompt', 'aria-hidden': 'true' }, '%') : null,
      h('code', { class: 'copy-code' }, cmd),
    ))
    const instruction = step.checkAfter?.[cmd]
    if (!instruction) continue

    // 위치를 확인한 뒤에만 파일을 만드는 명령을 보여 준다. 복습할 때도 먼저 확인한다.
    const rest = h('div', { class: 'after-check', hidden: true, id: `${id}-after-${boxes.length}` })
    const box = h('input', { type: 'checkbox', 'aria-controls': rest.id })
    box.addEventListener('change', () => {
      rest.hidden = !box.checked
      showChecks()
      update()
    })
    gates.push(box)
    boxes.push(box)
    group.append(h('div', { class: 'location-check' },
      h('p', {}, instruction),
      h('label', { class: 'check' }, box,
        h('span', { class: 'check-box', 'aria-hidden': 'true' }),
        h('span', {}, '위치를 확인했어요. 다음 명령 보기'))), rest)
    group = rest
  }

  // 복사 블록 (명령이 아닌 글·주소처럼 복사해도 되는 것만)
  const copies = (step.copy ?? []).length
    ? h('div', { class: 'copy-list' }, step.copy.map((cmd) => {
      const code = h('code', { class: 'copy-code' }, cmd)
      const btn = h('button', { class: 'btn btn-sm copy-btn', type: 'button', 'aria-label': `${cmd} 복사하기` }, '복사')
      btn.addEventListener('click', async () => {
        const ok = await copyText(cmd, code)
        btn.textContent = ok ? '복사했어요' : '⌘C를 눌러요'
        ctx.sound?.play('click')
        setTimeout(() => {
          if (btn.isConnected) btn.textContent = '복사'
        }, 1800)
      })
      return h('div', { class: 'copy-block' },
        h('span', { class: 'copy-prompt', 'aria-hidden': 'true' }, '%'),
        code,
        btn,
      )
    }))
    : null

  // 체크리스트
  const checklist = (step.checklist ?? []).length
    ? h('fieldset', { class: 'checklist' },
      h('legend', {}, '직접 해 본 항목을 체크하세요'),
      step.checklist.map((item, i) => {
        const box = h('input', { type: 'checkbox', id: `${id}-c${i}` })
        if (ctx.alreadyDone) box.checked = true
        box.addEventListener('change', () => {
          if (box.checked) ctx.sound?.play('pop')
          box.closest('.check')?.classList.toggle('is-checked', box.checked)
          update()
        })
        boxes.push(box)
        return h('label', { class: ['check', box.checked && 'is-checked'], for: `${id}-c${i}` },
          box,
          h('span', { class: 'check-box', 'aria-hidden': 'true' }),
          h('span', { class: 'check-text', html: fillName(item, name) }),
        )
      }),
    )
    : null

  // 필요한 답만 한 줄로 입력한다. 사용자가 쓴 글은 저장하지 않는다.
  let verifyBox = null
  if (step.verify) {
    const v = step.verify
    const area = h('textarea', {
      class: 'textarea verify-input', id: `${id}-v`, rows: '1', spellcheck: 'false', autocomplete: 'off',
      placeholder: v.placeholder ?? '질문에서 요청한 부분만 적어 주세요.',
    })
    const msg = h('div', { class: 'verify-msg', role: 'status' })
    const btn = h('button', { class: 'btn btn-primary', type: 'button' }, '확인하기')
    const check = () => {
      if (!area.value.trim()) {
        clear(msg)
        const empty = v.emptyText
          ? fillName(v.emptyText, name)
          : '확인할 답만 위 칸에 입력해 주세요.'
        msg.appendChild(h('span', { html: empty }))
        msg.className = 'verify-msg is-info'
        return
      }
      if (verifyText(v.pattern, area.value)) {
        verified = true
        msg.className = 'verify-msg is-ok'
        msg.textContent = '입력한 내용이 맞아요.'
        area.readOnly = true
        btn.disabled = true
        ctx.sound?.play('correct')
        flash(verifyBox, 'anim-glow', 950)
        update()
      } else {
        msg.className = 'verify-msg is-bad'
        clear(msg)
        const fail = v.explainFail
          ? fillName(v.explainFail, name)
          : '입력한 답을 다시 확인해 봐요.'
        msg.appendChild(h('div', { html: `조금 달라요. ${fail}` }))
        ctx.sound?.play('wrong')
        flash(area, 'anim-shake', 520)
      }
    }
    btn.addEventListener('click', check)
    area.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.isComposing && e.keyCode !== 229 && !e.shiftKey && !btn.disabled) {
        e.preventDefault()
        check()
      }
    })
    if (ctx.alreadyDone) {
      msg.className = 'verify-msg is-ok'
      msg.textContent = '이미 확인했어요. 다시 해 봐도 좋아요.'
    }
    verifyBox = h('div', { class: 'verify' },
      h('label', { class: 'field-label', for: `${id}-v`, html: fillName(v.label || '답을 확인해 보세요', name) }),
      area,
      h('div', { class: 'verify-row' }, btn),
      msg,
    )
  }

  // 팁 상자 (story와 같은 모양). 문자열 또는 배열
  const tipList = (Array.isArray(step.tip) ? step.tip : step.tip ? [step.tip] : []).filter(Boolean)
  const tips = tipList.length
    ? tipList.map((t) => h('div', { class: 'tip real-tip' },
      h('span', { class: 'tip-ico', 'aria-hidden': 'true' }, icon('light', 21)),
      h('div', { class: 'tip-text', html: fillName(t, name) }),
    ))
    : null

  // '나란히 놓기' 안내는 터미널을 함께 쓰는 미션(typeIt이 있거나 글에 '터미널'이 나올 때)에서만 기본으로 보여요
  const showSide = step.sideBySide === true || (step.sideBySide !== false && usesTerminal)
  const sideTip = !showSide ? null : h('details', { class: 'side-tip' },
    h('summary', {}, '브라우저와 터미널을 나란히 놓는 법'),
    h('ol', {},
      h('li', {}, '창 왼쪽 위의 ', h('b', {}, '초록색 동그라미'), ' 위에 마우스를 잠깐 올려요.'),
      h('li', {}, '나오는 메뉴에서 화면 ', h('b', {}, '왼쪽 절반'), '이나 ', h('b', {}, '오른쪽 절반'), ' 모양을 눌러요.'),
      h('li', {}, '메뉴가 다르거나 기능이 꺼져 있으면 창의 모서리를 직접 끌어서 크기를 조절해요.'),
    ),
  )

  // 터미널 실습에서는 안내와 입력할 명령을 나란히 배치한다.
  const picture = figure(svg, 'real-art')
  const split = typesCommands && commands.length > 1
  const el = h('section', { class: ['step-real', 'card', pair && 'is-pair'], 'aria-labelledby': `${id}-t` },
    h('div', { class: 'real-ribbon' },
      h('span', { class: 'real-badge' }, icon('laptop', 21), '내 맥에서 실습하기'),
      pair ? h('span', { class: 'tag tag-pair' }, icon('users', 16), '보호자와 함께') : null,
    ),
    h('div', { class: ['real-grid', (svg || split) && 'has-art', split && 'command-layout'] },
      !split && picture,
      h('div', { class: 'real-main' },
        h('h2', { class: 'step-title', id: `${id}-t`, html: fillName(step.title || '진짜 맥에서 해 봐요', name) }),
        step.body ? h('div', { class: 'prose', html: fillName(step.body, name) }) : null,
        steps,
        !split && typeList,
        copies,
        tips,
        split && picture,
      ),
      split && typeList,
    ),
    checklist,
    verifyBox,
    status,
    sideTip,
  )

  function showChecks() {
    const pending = gates.some((box) => !box.checked)
    if (checklist) checklist.hidden = pending
    if (verifyBox) verifyBox.hidden = pending
  }
  showChecks()

  function update() {
    const allChecked = boxes.every((b) => b.checked)
    if (allChecked && verified && !finished) {
      finished = true
      el.classList.add('is-done')
      status.textContent = '실습을 마쳤어요.'
      ctx.sound?.play('correct')
      ctx.say?.('내 맥에서 직접 해 봤어요.', 'cheer')
      ctx.complete({})
    } else if (!finished) {
      const left = boxes.filter((b) => !b.checked).length
      status.textContent = left ? '' : !verified ? '마지막으로 입력한 답을 확인해요.' : ''
    }
  }

  if (ctx.alreadyDone) {
    // 이미 한 미션: 체크된 채로 보여 주고 바로 '다음'이 가능해요 (플레이어가 처리).
    finished = true
    el.classList.add('is-done')
  } else if (!boxes.length && verified) {
    queueMicrotask(update)
  }

  return { el, stageClass: svg || split ? 'is-real-art' : null }
}
