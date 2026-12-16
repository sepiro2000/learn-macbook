// finder — Finder 흉내 실습 스텝 (SPEC §7.4)
//   왼쪽: 미션 판, 오른쪽: FinderSim(진짜 맥 Finder처럼 생긴 창).
//   조작할 때마다(perform → onAction) '지금 과제'의 check({ action, cwd, vfs, home, selection })를 봐요.
//   스텝 필드(선택): tools: ['quicklook','duplicate','info'] → 도구 막대에 그 버튼도 보여요(단축키는 늘 돼요).
//                    tips: [['⌘ D', '복제'], …] → 왼쪽 'Finder 손놀림' 카드 내용 (false 면 카드 숨김), tipsFoot: 카드 아래 한 줄.

import { h } from '../../core/dom.js'
import { createVfs } from '../../terminal/presets.js'
import { basename } from '../../terminal/vfs.js'
import { FinderSim } from '../../widgets/finder-sim.js'
import { closeAllWindows } from '../../widgets/popup-window.js'
import { finderName } from '../../widgets/fs-view.js'
import { createTaskPanel } from './terminal.js'

/** 받침이 있으면 a, 없으면 b ('을/를', '이/가', '이라고/라고'). '으로/로'는 ㄹ 받침도 '로'예요. */
export function josa(word, a, b) {
  const w = String(word ?? '').trim()
  const ch = w.charCodeAt(w.length - 1)
  if (!(ch >= 0xac00 && ch <= 0xd7a3)) {
    // 한글이 아니면 읽는 소리로 어림해요: 숫자 1·3·6·7·8·0, 영어 l·m·n 은 받침이 있어요
    const last = w.slice(-1).toLowerCase()
    if (a === '으로' && last === 'l') return b
    return '136780lmn'.includes(last) ? a : b
  }
  const jong = (ch - 0xac00) % 28
  if (a === '으로') return jong === 0 || jong === 8 ? b : a
  return jong ? a : b
}

/** FinderAction → 아이에게 보여 줄 한국어 설명 (힌트의 마지막 단계) */
export function describeAction(action, vfs) {
  const nameOf = (p) => {
    if (!p) return ''
    try {
      const info = vfs?.stat(vfs.resolve(String(p)))
      if (info) return finderName(info, { home: vfs.home })
    } catch {
      /* 그냥 이름으로 */
    }
    return p === '~' ? '홈 폴더' : basename(String(p))
  }
  const q = (s) => `‘${s}’`
  const obj = (p) => `${q(nameOf(p))}${josa(nameOf(p), '을', '를')}`
  const a = action ?? {}
  switch (a.op) {
    case 'open': {
      let isDir = true
      try {
        isDir = vfs ? vfs.exists(vfs.resolve(String(a.path)), 'dir') : true
      } catch {
        /* 폴더로 생각해요 */
      }
      return isDir
        ? `${q(nameOf(a.path))} 폴더를 두 번 클릭해서 열어요. 왼쪽 사이드바에 있으면 한 번만 눌러도 돼요.`
        : `${q(nameOf(a.path))} 파일을 두 번 클릭해서 열어요.`
    }
    case 'select':
      return `${obj(a.path)} 한 번 클릭해서 골라요.`
    case 'newFolder': {
      const n = a.name ?? '무제 폴더'
      return `${q('새로운 폴더')} 버튼(⇧⌘N)을 누르고, 이름 칸에 ${q(n)}${josa(n, '이라고', '라고')} 쓴 다음 return 키를 눌러요.`
    }
    case 'rename':
      return `${obj(a.path)} 한 번 클릭하고 return 키를 눌러요. 그다음 ${q(a.to)}${josa(a.to, '이라고', '라고')} 쓰고 다시 return!`
    case 'move':
      return `${obj(a.path)} ${q(nameOf(a.to))} 폴더 위로 끌어다 놓아요. 끌기가 어려우면 고른 다음 ${q('이동')} 버튼을 눌러요.`
    case 'trash':
      return `${obj(a.path)} 고르고 ⌘ + delete를 눌러요. ${q('휴지통으로')} 버튼도 돼요.`
    case 'duplicate':
      return `${obj(a.path)} 한 번 클릭해서 고르고 ⌘ + D를 눌러요. ${q('복제')} 버튼이 보이면 그걸 눌러도 돼요.`
    case 'copy':
      return a.to
        ? `option(⌥) 키를 누른 채로 ${obj(a.path)} ${q(nameOf(a.to))} 폴더 위로 끌어다 놓아요. 아니면 ⌘ + D로 복제한 다음 복사본을 옮겨요.`
        : `${obj(a.path)} 고르고 ⌘ + D를 눌러 복제해요.`
    case 'quicklook':
      return `${obj(a.path)} 한 번 클릭해서 고르고 스페이스 바를 눌러요. 닫을 때는 스페이스 바를 한 번 더!`
    case 'info':
      return `${obj(a.path)} 한 번 클릭해서 고르고 ⌘ + I를 눌러요. ${q('정보')} 버튼이 보이면 그걸 눌러도 돼요.`
    case 'forward':
      return '왼쪽 위의 › (앞으로) 버튼을 눌러요.'
    case 'showHidden':
      return '⇧ + ⌘ + . (마침표)를 눌러 숨은 항목을 보여 줘요.'
    case 'putBack':
      return `휴지통에서 ${obj(a.path)} 고르고 ${q('되돌려 놓기')}를 눌러요.`
    case 'emptyTrash':
      return `휴지통을 열고 ${q('비우기')} 버튼을 눌러요.`
    case 'back':
      return '왼쪽 위의 ‹ (뒤로) 버튼을 눌러요.'
    case 'up':
      return '⌘ + ↑ 를 눌러 한 단계 위 폴더로 가요.'
    default:
      return '이 미션은 직접 해 봐요!'
  }
}

// ⇧⌘N 은 브라우저가 먼저 가져가요(새 시크릿/개인 정보 보호 창). 연습장에서는 '새로운 폴더' 버튼을 눌러요.
export const TIPS = [
  ['두 번 클릭', '열기'],
  ['클릭 → return', '이름 바꾸기'],
  ['⇧ ⌘ N', '새로운 폴더 (여기선 버튼)'],
  ['⌘ delete', '휴지통으로'],
  ['스페이스 바', '훑어보기'],
  ['⌘ ↑', '위 폴더로'],
]

/** step.tips: false(숨김) | [['⌘ D', '복제'], …](이 스텝만의 손놀림) | 없으면 기본 */
function finderTips(tips, foot) {
  const list = Array.isArray(tips) && tips.length ? tips : TIPS
  return h('section', { class: 'sf-tips card', 'aria-label': 'Finder 손놀림' },
    h('h3', { class: 'sf-tips-title' }, '🖱️ Finder 손놀림'),
    h('dl', { class: 'sf-tips-list' }, list.map(([k, v]) => h('div', { class: 'sf-tip' }, h('dt', {}, h('kbd', {}, k)), h('dd', {}, v)))),
    h('p', { class: 'sf-tips-foot' }, foot || '파일을 폴더 위로 끌어다 놓으면 옮겨져요.'),
  )
}

export default function renderFinderStep(step, ctx) {
  const username = ctx.username || 'me'
  let vfs
  try {
    vfs = createVfs(step.fs ?? 'home-basic', { username })
  } catch (err) {
    console.error('[finder] 파일 시스템을 만들지 못했어요', err)
    vfs = createVfs('home-basic', { username })
  }

  let finder = null
  const passes = (task, actx) => {
    try {
      return typeof task.check === 'function' ? Boolean(task.check(actx)) : false
    } catch (err) {
      console.warn('[finder] check 오류', err)
      return false
    }
  }
  const absPath = (p) => {
    try {
      return p == null ? null : vfs.canonical(vfs.resolve(String(p), vfs.home))
    } catch {
      return null
    }
  }
  /** 이 동작이 아직 남은 과제 solution 의 한 걸음과 같은지 (같은 op, 같은 대상) */
  const isProgress = (action) => (step.tasks ?? []).slice(panel.tasksDone()).some((t) => (t.solution ?? []).some((sol) => {
    if (!sol || sol.op !== action.op) return false
    if (sol.op === 'newFolder') return sol.name == null || String(sol.name).normalize('NFC') === String(action.name ?? '').normalize('NFC')
    if (sol.op === 'emptyTrash') return true
    return sol.path != null && absPath(sol.path) === absPath(action.path)
  }))
  const panel = createTaskPanel(step, ctx, {
    kicker: '🗂️ Finder 미션',
    solutionView: (sol) => h('p', { class: 'tp-sol-text' }, describeAction(sol, vfs)),
    useLabel: '어디인지 보여 주기',
    onUseSolution: (sol) => {
      const shown = finder?.spotlight(sol?.path ?? sol?.in ?? null)
      if (['newFolder', 'duplicate', 'quicklook', 'info', 'emptyTrash', 'putBack'].includes(sol?.op) || !shown) finder?.spotlightTool(sol?.op)
    },
  })

  const host = h('div', { class: 'sf-host' })
  const tipsEl = step.tips === false ? null : finderTips(step.tips, step.tipsFoot)
  const left = h('div', { class: 'sf-left' }, panel.el, tipsEl)
  const el = h('div', { class: 'step-finder' }, left, host)
  // 좁은 화면(한 줄로 쌓일 때)에서는 손놀림 카드를 Finder 창 아래로 내려서, 미션 바로 밑에 Finder가 보이게 해요.
  const narrow = typeof matchMedia === 'function' ? matchMedia('(max-width: 900px)') : null
  const placeTips = () => {
    if (!tipsEl) return
    if (narrow?.matches) el.appendChild(tipsEl)
    else left.appendChild(tipsEl)
  }
  placeTips()
  narrow?.addEventListener?.('change', placeTips)

  finder = new FinderSim(host, {
    vfs,
    cwd: step.cwd ?? '~',
    tools: step.tools,
    autofocus: true,
    onAction: (action, actx) => {
      const task = panel.current()
      if (!task) return
      if (passes(task, actx)) {
        panel.pass()
        // 아이가 순서를 바꿔 먼저 해 둔 과제는 바로 이어서 통과시켜요 (예: 노래부터 옮긴 경우)
        for (let next = panel.current(); next && passes(next, actx); next = panel.current()) panel.pass()
      } else if (['newFolder', 'rename', 'move', 'trash', 'duplicate', 'copy', 'emptyTrash'].includes(action.op) && !isProgress(action)) {
        // 그림 세 장 중 한 장을 옮긴 것처럼 '남은 과제의 한 걸음'이면 헛손질로 세지 않아요
        panel.miss()
      }
    },
  })

  el.__lmTest = {
    // 자동 테스트용: 동작 뒤에 떠 있는 가짜 창(파일 열기·훑어보기)은 아이가 esc로 닫듯 닫아 줘요
    perform: (action) => {
      const r = finder.perform(action)
      closeAllWindows()
      return r
    },
    tasksDone: () => panel.tasksDone(),
  }

  return {
    el,
    ownsSay: true,
    destroy() {
      narrow?.removeEventListener?.('change', placeTips)
      finder?.destroy()
    },
  }
}
