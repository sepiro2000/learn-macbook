#!/usr/bin/env node
// 콘텐츠 검사기: 모든 유닛·레슨·스텝의 모양을 검사하고,
// 터미널·Finder 미션은 solution을 실제 엔진으로 실행해서 check를 통과하는지 확인해요.
//
//   npm run check            # 전체
//   npm run check -- files   # 특정 유닛 id만
//
// 오류(✗)가 하나라도 있으면 종료 코드 1. 경고(⚠)는 통과.

import { pathToFileURL, fileURLToPath } from 'node:url'
import { resolve } from 'node:path'

const ROOT = resolve(fileURLToPath(new URL('..', import.meta.url)))
const imp = (p) => import(pathToFileURL(resolve(ROOT, p)).href)

const only = process.argv.slice(2).filter((a) => !a.startsWith('-'))
const errors = []
const warnings = []
const err = (where, msg) => errors.push(`✗ ${where}: ${msg}`)
const warn = (where, msg) => warnings.push(`⚠ ${where}: ${msg}`)

const { UNITS } = await imp('site/js/content/index.js')
const presetsMod = await imp('site/js/terminal/presets.js')
const { Shell } = await imp('site/js/terminal/shell.js')
const { basename, dirname, isStandardFolder } = await imp('site/js/terminal/vfs.js')
const createVfs = presetsMod.createVfs
const PRESETS = presetsMod.PRESETS ?? {}

let artApi = null
try {
  artApi = await imp('site/js/art/index.js')
} catch (e) {
  warn('art', `art 레지스트리를 node에서 불러오지 못해 그림 이름 검사를 건너뛰어요 (${e.message})`)
}

let robotMod = null
try {
  robotMod = await imp('site/js/widgets/robot.js')
} catch {
  /* robot 스텝이 아직 없으면 건너뜀 */
}

const STEP_TYPES = new Set(['story', 'quiz', 'terminal', 'finder', 'keyboard', 'code', 'real', 'sort', 'robot'])
const EXPERIMENTS = { weather: 'u8-ai-guess', pixels: 'u5-pixels' }
const QUIZ_KINDS = new Set(['choice', 'ox', 'order', 'input'])
const KEY_NAMES = new Set([
  'meta', 'shift', 'alt', 'ctrl', 'fn', 'capslock', 'space', 'tab', 'enter', 'escape', 'backspace', 'delete',
  'arrowup', 'arrowdown', 'arrowleft', 'arrowright',
  ...'abcdefghijklmnopqrstuvwxyz0123456789'.split(''),
  '`', '-', '=', '[', ']', '\\', ';', "'", ',', '.', '/',
  ...Array.from({ length: 12 }, (_, i) => `f${i + 1}`),
  // widgets/mac-keyboard.js 의 별칭도 받아요
  'cmd', 'command', 'opt', 'option', 'control', 'return', 'esc', 'caps', 'up', 'down', 'left', 'right',
])

const isStr = (v) => typeof v === 'string' && v.trim().length > 0
const isFn = (v) => typeof v === 'function'

function checkArtRef(where, ref) {
  if (!ref || !artApi?.hasArt) return
  const name = typeof ref === 'string' ? ref : ref.name
  if (ref && typeof ref === 'object' && ref.svg) return
  if (!isStr(name)) return err(where, `art 참조가 이상해요: ${JSON.stringify(ref)}`)
  if (!artApi.hasArt(name)) return err(where, `없는 그림 이름: '${name}'`)
  try {
    const svg = artApi.art(ref)
    if (typeof svg !== 'string' || !svg.includes('<svg')) err(where, `그림 '${name}'이 SVG 문자열을 돌려주지 않아요`)
    if (/\son[a-z]+\s*=/i.test(svg) || /<script/i.test(svg)) err(where, `그림 '${name}'에 스크립트/이벤트 속성이 있어요 (CSP 위반)`)
  } catch (e) {
    err(where, `그림 '${name}' 생성 중 오류: ${e.message}`)
  }
}

function checkHtml(where, html) {
  if (typeof html !== 'string') return
  if (/\son[a-z]+\s*=/i.test(html) || /<script/i.test(html)) err(where, '본문 HTML에 스크립트/이벤트 속성이 있어요 (CSP 위반)')
  if (/TODO|TBD|FIXME|lorem/i.test(html)) warn(where, '작성 중 표시(TODO 등)가 남아 있어요')
  if (/claude/i.test(html)) warn(where, 'Claude 언급이 있어요 (범위에서 뺀 내용인지 확인)')
}

// ui/steps/terminal.js 가 check 에 넘기는 ctx 와 같은 모양이에요.
function makeCtx(sh, vfs, line, result) {
  return {
    line: result?.line ?? line,
    argv: result?.argv ?? [],
    cmd: result?.cmd ?? (result?.argv?.[0] ?? ''),
    words: result?.words ?? [],
    exitCode: result?.exitCode ?? 0,
    stdout: result?.stdout ?? '',
    stderr: result?.stderr ?? '',
    cwd: sh.cwd,
    vfs,
    history: [...(sh.history ?? [])],
    home: vfs.home,
    result,
  }
}

// ui/steps/terminal.js 처럼 시작 위치를 new Shell({ cwd }) 로 정해요 (cd 를 치면 history 에 남아서 달라져요).
async function freshTerminal(step) {
  const vfs = createVfs(step.fs ?? 'home-basic', { username: 'me' })
  let cwd = vfs.home
  if (step.cwd && step.cwd !== '~') {
    cwd = vfs.canonical(vfs.resolve(step.cwd))
    if (!vfs.exists(cwd, 'dir')) throw new Error(`시작 위치 cwd '${step.cwd}' 폴더가 프리셋에 없어요 (화면에서는 홈 폴더에서 시작해 버려요)`)
  }
  const sh = new Shell({ vfs, username: 'me', hostname: 'MacBook-Air', cwd })
  return { vfs, sh }
}

async function runTerminalStep(where, step) {
  if (typeof step.fs === 'string' && !PRESETS[step.fs]) return err(where, `없는 프리셋 '${step.fs}' (있는 것: ${Object.keys(PRESETS).join(', ')})`)
  let vfs, sh
  try {
    ;({ vfs, sh } = await freshTerminal(step))
  } catch (e) {
    return err(where, `터미널 준비 실패: ${e.stack ?? e.message}`)
  }
  const executed = [] // 지금까지 실제로 실행한 줄 (약한 check 검사용 재현)
  const tasks = step.tasks ?? []
  for (let t = 0; t < tasks.length; t++) {
    const task = tasks[t]
    const tw = `${where} 과제${t + 1}`
    if (!isStr(task.goal)) err(tw, 'goal이 없어요')
    checkHtml(tw, task.goal)
    if (!isFn(task.check)) {
      err(tw, 'check 함수가 없어요')
      continue
    }
    if (!Array.isArray(task.solution) || !task.solution.length || !task.solution.every(isStr)) {
      err(tw, 'solution(명령 문자열 배열)이 없어요')
      continue
    }
    // 너무 약한 check 경고: 같은 상태를 새로 만들고 상관없는 명령(whoami)을 쳐도 통과한다면?
    // 정답 자체가 whoami 인 과제(term1-1)는 다른 상관없는 명령(date …)으로 시험해요.
    try {
      const solNames = new Set(task.solution.map((l) => l.trim().split(/\s+/)[0]))
      const probeCmd = ['whoami', 'date', 'cal'].find((c) => !solNames.has(c)) ?? 'whoami'
      const probe = await freshTerminal(step)
      for (const l of executed) await probe.sh.run(l)
      const r = await probe.sh.run(probeCmd)
      if (task.check(makeCtx(probe.sh, probe.vfs, probeCmd, r))) {
        warn(tw, `check가 '${probeCmd}' 같은 아무 명령에도 통과해요 (의도한 것인지 확인): ${task.solution[0]}`)
      }
    } catch {
      /* 무시 */
    }
    let passed = false
    for (const line of task.solution) {
      const result = await sh.run(line)
      executed.push(line)
      let ok = false
      try {
        ok = Boolean(task.check(makeCtx(sh, vfs, line, result)))
      } catch (e) {
        err(tw, `check 실행 중 오류: ${e.message}`)
      }
      if (ok) {
        passed = true
        break
      }
    }
    if (!passed) {
      err(tw, `solution ${JSON.stringify(task.solution)}을 실행해도 check를 통과하지 못해요 (cwd=${sh.cwd})`)
      break // 다음 과제들은 이 상태에 의존하므로 중단
    }
  }
}

// ---- Finder: widgets/finder-sim.js 의 perform(#do) 과 같은 규칙으로 vfs 를 바꾸는 작은 시뮬레이터 ----
//   - 경로는 ~ · 절대 경로 · '집 기준' 상대 경로 (finder-sim · checks.js 와 같아요)
//   - check 에는 위젯이 onAction 으로 보내는 것과 같은 '정리된' 동작을 넘겨요 (경로는 절대 경로,
//     back/forward/up 은 { op:'open', path, via }, 다른 폴더로의 copy 는 { op:'copy', path, to, name })
//   - 위젯이 거절하는 동작(표준 폴더 이름 바꾸기 등)은 여기서도 실패해요
//   - 위젯이 onAction 을 부르지 않는 경우(같은 이름으로 rename)는 check 도 하지 않아요 (emit: null)
//   - 이름 짓기(무제 폴더 2, 이름 복사본, 이름 검사)는 finder-sim.js 의 함수를 그대로 써요
let finderNames = null
try {
  finderNames = await imp('site/js/widgets/finder-sim.js')
} catch (e) {
  warn('finder', `finder-sim.js 를 node에서 불러오지 못해 이름 규칙을 흉내 내요 (${e.message})`)
}
const UNTITLED_FOLDER = finderNames?.UNTITLED_FOLDER ?? '무제 폴더'
const splitName = (name, { dir = false } = {}) => {
  const n = String(name ?? '')
  const i = n.lastIndexOf('.')
  if (dir || i <= 0 || i === n.length - 1) return { base: n, ext: '' }
  return { base: n.slice(0, i), ext: n.slice(i) }
}
const uniqueName = finderNames?.uniqueName ?? ((name, taken, { dir = false } = {}) => {
  if (!taken(name)) return name
  const { base, ext } = splitName(name, { dir })
  for (let i = 2; i < 1000; i++) if (!taken(`${base} ${i}${ext}`)) return `${base} ${i}${ext}`
  return `${base} ${Date.now()}${ext}`
})
const copyName = finderNames?.copyName ?? ((name, taken, { dir = false } = {}) => {
  const { base, ext } = splitName(name, { dir })
  return uniqueName(`${base} 복사본${ext}`, taken, { dir })
})
const checkName = finderNames?.checkName ?? ((name) => {
  const n = String(name ?? '')
  if (!n.trim()) return '이름이 비어 있어요'
  if (n.includes('/') || n.includes(':')) return '이름에 / 나 : 기호는 쓸 수 없어요'
  if (n.startsWith('.')) return '점(.)으로 시작하는 이름은 쓸 수 없어요'
  if (n.length > 255) return '이름이 너무 길어요'
  return null
})

function finderStart(vfs, cwd) {
  let start = vfs.home
  if (cwd && cwd !== '~') {
    start = vfs.canonical(vfs.resolve(cwd))
    if (!vfs.exists(start, 'dir')) throw new Error(`시작 위치 cwd '${cwd}' 폴더가 없어요`)
  }
  return { cwd: start, selection: null, hist: [start], hi: 0, trashFrom: new Map(), showHidden: false }
}

/** finder-sim.js perform 과 같아요 → onAction 에 갈 동작 (null 이면 위젯도 onAction 을 부르지 않아요). 거절이면 throw */
function finderApply(vfs, state, a) {
  const home = vfs.home
  const trash = `${home}/.Trash`
  const abs = (p) => (p === null || p === undefined ? null : vfs.canonical(vfs.resolve(String(p), home)))
  const isProtected = (p) => p === '/' || p === home || p === trash || isStandardFolder(vfs, p) ||
    dirname(p) === '/' || p.startsWith('/System') || p.startsWith('/Applications') || p === '/Users'
  const taken = (dir) => (name) => vfs.exists(`${dir}/${name}`)
  const go = (p) => {
    if (p === state.cwd) return
    state.hist = state.hist.slice(0, state.hi + 1)
    state.hist.push(p)
    state.hi = state.hist.length - 1
    state.cwd = p
    state.selection = null
  }
  const need = (p, what) => {
    const info = p && vfs.stat(p)
    if (!info) throw new Error(`${what}: '${p}' 항목이 없어요`)
    return info
  }
  switch (a.op) {
    case 'select': {
      const p = a.path == null ? null : abs(a.path)
      if (p) need(p, 'select')
      state.selection = p
      return { op: 'select', path: p }
    }
    case 'open':
    case 'quicklook': {
      const info = need(abs(a.path ?? state.selection), a.op)
      if (info.type === 'dir' && !info.app && a.op === 'open') {
        go(info.path)
        return { op: 'open', path: info.path, ...(a.via ? { via: a.via } : {}) }
      }
      state.selection = info.path
      return { op: a.op, path: info.path }
    }
    case 'info': {
      const info = need(abs(a.path ?? state.selection), 'info')
      if (dirname(info.path) === state.cwd) state.selection = info.path
      return { op: 'info', path: info.path }
    }
    case 'back':
    case 'forward': {
      const step = a.op === 'back' ? -1 : 1
      let i = state.hi + step
      while (i >= 0 && i < state.hist.length && !vfs.exists(state.hist[i], 'dir')) i += step
      if (i < 0 || i >= state.hist.length) throw new Error(a.op === 'back' ? '더 뒤로 갈 곳이 없어요' : '앞으로 갈 곳이 없어요')
      const from = state.cwd
      state.hi = i
      state.cwd = state.hist[i]
      state.selection = a.op === 'back' && dirname(from) === state.cwd ? from : null
      return { op: 'open', path: state.cwd, via: a.op }
    }
    case 'up': {
      if (state.cwd === '/') throw new Error('맨 위(Macintosh HD)예요')
      const from = state.cwd
      go(dirname(state.cwd))
      state.selection = from
      return { op: 'open', path: state.cwd, via: 'up' }
    }
    case 'newFolder': {
      const dir = abs(a.in ?? state.cwd)
      if (!vfs.exists(dir, 'dir')) throw new Error(`newFolder: 폴더 '${dir}'가 없어요`)
      if (dir === trash) throw new Error('newFolder: 휴지통 안에는 새 폴더를 만들 수 없어요')
      const name = a.name ?? uniqueName(UNTITLED_FOLDER, taken(dir), { dir: true })
      const bad = checkName(name)
      if (bad) throw new Error(`newFolder: 쓸 수 없는 이름 '${name}' (${bad})`)
      if (vfs.exists(`${dir}/${name}`)) throw new Error(`newFolder: '${name}' 이름이 이미 있어요`)
      vfs.mkdir(`${dir}/${name}`)
      const made = basename(vfs.canonical(`${dir}/${name}`))
      if (dir === state.cwd) state.selection = `${dir}/${made}`
      return { op: 'newFolder', in: dir, name: made }
    }
    case 'rename': {
      const p = abs(a.path ?? state.selection)
      const info = need(p, 'rename')
      if (isProtected(p)) throw new Error(`rename: '${p}'는 맥이 쓰는 특별한 폴더라서 Finder 연습장에서 이름을 바꿀 수 없어요`)
      const to = String(a.to ?? '').normalize('NFC')
      const bad = checkName(to)
      if (bad) throw new Error(`rename: 쓸 수 없는 이름 '${to}' (${bad})`)
      if (to === info.name) return null // 위젯은 아무 일도 없었다고 보고 onAction 을 부르지 않아요
      const dst = `${dirname(p)}/${to}`
      const same = vfs.stat(dst)
      if (same && same.path !== info.path) throw new Error(`rename: '${to}' 이름이 이미 있어요`)
      vfs.move(p, dst)
      if (state.selection === p) state.selection = vfs.canonical(dst)
      return { op: 'rename', path: p, to }
    }
    case 'move': {
      const p = abs(a.path ?? state.selection)
      const info = need(p, 'move')
      const to = abs(a.to)
      if (!to || !vfs.exists(to, 'dir')) throw new Error(`move: 옮길 곳 '${a.to}'은 폴더여야 해요`)
      if (to === trash) return finderApply(vfs, state, { op: 'trash', path: p })
      if (isProtected(p)) throw new Error(`move: '${p}'는 특별한 폴더라서 옮길 수 없어요`)
      if (to === p || to.startsWith(p + '/')) throw new Error('move: 폴더를 자기 안으로 옮길 수 없어요')
      if (dirname(p) === to) throw new Error('move: 이미 그 폴더 안에 있어요')
      if (vfs.exists(`${to}/${info.name}`)) throw new Error(`move: 옮길 곳에 '${info.name}'이 이미 있어요`)
      vfs.move(p, `${to}/${info.name}`)
      if (state.selection === p) state.selection = to === state.cwd ? `${to}/${info.name}` : null
      return { op: 'move', path: p, to }
    }
    case 'trash': {
      const p = abs(a.path ?? state.selection)
      const info = need(p, 'trash')
      if (p.startsWith(trash + '/')) throw new Error('trash: 이미 휴지통에 있어요')
      if (isProtected(p)) throw new Error(`trash: '${p}'는 맥에 꼭 필요해서 휴지통에 넣을 수 없어요`)
      if (!vfs.exists(trash, 'dir')) vfs.mkdir(trash, { parents: true })
      const dst = `${trash}/${uniqueName(info.name, taken(trash), { dir: info.type === 'dir' })}`
      vfs.move(p, dst)
      state.trashFrom.set(dst, p)
      if (state.selection === p) state.selection = null
      return { op: 'trash', path: p }
    }
    case 'putBack': {
      const p = abs(a.path ?? state.selection)
      const info = need(p, 'putBack')
      if (!p.startsWith(trash + '/')) throw new Error('putBack: 휴지통 안의 항목이 아니에요')
      let back = state.trashFrom.get(p) ?? `${home}/${info.name}`
      if (!vfs.exists(dirname(back), 'dir')) back = `${home}/${basename(back)}`
      if (vfs.exists(back)) back = `${dirname(back)}/${uniqueName(basename(back), taken(dirname(back)), { dir: info.type === 'dir' })}`
      vfs.move(p, back)
      state.trashFrom.delete(p)
      if (state.selection === p) state.selection = null
      return { op: 'putBack', path: p, to: back }
    }
    case 'emptyTrash': {
      if (!vfs.exists(trash, 'dir')) return { op: 'emptyTrash', count: 0 }
      const items = vfs.list(trash, { all: true })
      for (const it of items) vfs.remove(it.path, { recursive: true })
      state.trashFrom.clear()
      if (state.selection?.startsWith(trash + '/')) state.selection = null
      return { op: 'emptyTrash', count: items.length }
    }
    case 'duplicate':
    case 'copy': {
      const p = abs(a.path ?? state.selection)
      const info = need(p, a.op)
      if (info.app || p.startsWith('/System')) throw new Error(`${a.op}: 복제할 수 없는 항목이에요`)
      // option 누르고 다른 폴더로 끌기 = 그 폴더에 같은 이름으로 복사 (to 가 없거나 같은 폴더면 복제와 같아요)
      const to = a.op === 'copy' && a.to != null ? abs(a.to) : null
      if (to && to !== dirname(p)) {
        if (!vfs.exists(to, 'dir')) throw new Error(`copy: 복사할 곳 '${a.to}'은 폴더여야 해요`)
        if (to === trash || to.startsWith(trash + '/')) throw new Error('copy: 휴지통에는 복사할 수 없어요')
        if (to === p || to.startsWith(p + '/')) throw new Error('copy: 폴더를 자기 자신 안으로 복사할 수 없어요')
        if (vfs.exists(`${to}/${info.name}`)) throw new Error(`copy: 복사할 곳에 '${info.name}' 이름이 이미 있어요`)
        vfs.copy(p, `${to}/${info.name}`, { recursive: true })
        return { op: 'copy', path: p, to, name: info.name }
      }
      const dir = dirname(p)
      const name = copyName(info.name, taken(dir), { dir: info.type === 'dir' })
      vfs.copy(p, `${dir}/${name}`, { recursive: true })
      if (dir === state.cwd) state.selection = `${dir}/${name}`
      return { op: 'duplicate', path: p, name }
    }
    case 'showHidden':
      state.showHidden = a.value ?? !state.showHidden
      return { op: 'showHidden', value: state.showHidden }
    default:
      throw new Error(`모르는 동작 op '${a.op}'`)
  }
}

function runFinderStep(where, step) {
  let vfs, state
  try {
    vfs = createVfs(step.fs ?? 'home-basic', { username: 'me' })
    state = finderStart(vfs, step.cwd)
  } catch (e) {
    return err(where, `Finder 준비 실패: ${e.message}`)
  }
  const tasks = step.tasks ?? []
  const passes = (task, ctx) => {
    try {
      return Boolean(task.check(ctx))
    } catch (e) {
      throw new Error(`check 실행 중 오류: ${e.message}`)
    }
  }
  let done = 0 // ui/steps/finder.js 처럼, 한 동작이 다음 과제까지 끝내면 그 과제는 이미 통과예요
  for (const [t, task] of tasks.entries()) {
    const tw = `${where} 과제${t + 1}`
    if (!isStr(task.goal)) err(tw, 'goal이 없어요')
    checkHtml(tw, task.goal)
    if (!isFn(task.check)) {
      err(tw, 'check 함수가 없어요')
      continue
    }
    if (!Array.isArray(task.solution) || !task.solution.length) {
      err(tw, 'solution(FinderAction 배열)이 없어요')
      continue
    }
    if (done > t) continue
    let failed = false
    for (const action of task.solution) {
      let emitted
      try {
        emitted = finderApply(vfs, state, action)
      } catch (e) {
        err(tw, `동작 ${JSON.stringify(action)} 실패: ${e.message}`)
        failed = true
        break
      }
      if (!emitted) continue
      const ctx = { action: emitted, cwd: state.cwd, vfs, home: vfs.home, selection: state.selection }
      try {
        if (passes(task, ctx)) {
          done = t + 1
          while (done < tasks.length && isFn(tasks[done].check) && passes(tasks[done], ctx)) done++
          break
        }
      } catch (e) {
        err(tw, e.message)
        failed = true
        break
      }
    }
    if (done <= t) {
      if (!failed) err(tw, `solution을 실행해도 check를 통과하지 못해요 (cwd=${state.cwd})`)
      break
    }
  }
}

// ---- 렌더러가 읽지 않는(화면에 안 보이는) 스텝 키 경고 ----
// ui/steps/*.js · lesson-player.js 가 실제로 쓰는 키예요. 렌더러에 새 필드를 더하면 여기도 더해요.
const COMMON_KEYS = ['type', 'title', 'body', 'say', 'mood'] // say·mood 는 lesson-player(또는 ownsSay 렌더러)가 보여 줘요
const STEP_KEYS = {
  story: ['art', 'tip', 'experiment'],
  quiz: ['kind', 'question', 'choices', 'answer', 'explain', 'hint', 'art', 'placeholder', 'code', 'fixedOrder', 'joinPath'],
  terminal: ['fs', 'cwd', 'view', 'viewRoot', 'showHidden', 'tasks'],
  finder: ['fs', 'cwd', 'tasks', 'tips', 'tipsFoot', 'tools'],
  keyboard: ['mode', 'tasks', 'words', 'initialText', 'reveal'],
  code: ['starter', 'tasks', 'fileName'],
  real: ['art', 'steps', 'typeIt', 'typeItIn', 'checkAfter', 'copy', 'checklist', 'verify', 'pair', 'sideBySide', 'tip'],
  sort: ['buckets', 'items', 'explain'],
  robot: ['grid', 'blocks', 'solution', 'hint', 'explain', 'maxBlocks', 'program'],
}
const TASK_KEYS = {
  terminal: ['goal', 'hint', 'check', 'solution', 'praise'],
  finder: ['goal', 'hint', 'check', 'solution', 'praise'],
  code: ['goal', 'hint', 'check', 'solution', 'praise'],
  keyboard: ['goal', 'hint', 'check', 'solution', 'praise', 'keys', 'capture', 'text', 'reveal'],
}
function checkKeys(where, step) {
  const known = STEP_KEYS[step.type]
  if (!known) return
  const ok = new Set([...COMMON_KEYS, ...known])
  const unknown = Object.keys(step).filter((k) => !ok.has(k))
  if (unknown.length) warn(where, `${step.type} 스텝은 ${unknown.map((k) => `'${k}'`).join(', ')}를 화면에 쓰지 않아요 (안 보여요). 지원되는 키: ${[...known].join(', ')}`)
  const taskKeys = TASK_KEYS[step.type]
  if (!taskKeys || !Array.isArray(step.tasks)) return
  const tset = new Set(taskKeys)
  for (const [t, task] of step.tasks.entries()) {
    const extra = Object.keys(task ?? {}).filter((k) => !tset.has(k))
    if (extra.length) warn(`${where} 과제${t + 1}`, `과제의 ${extra.map((k) => `'${k}'`).join(', ')}는 화면에 쓰지 않아요. 지원되는 키: ${taskKeys.join(', ')}`)
  }
}

function checkQuiz(where, s) {
  if (!QUIZ_KINDS.has(s.kind)) return err(where, `quiz kind '${s.kind}'를 몰라요`)
  if (!isStr(s.question)) err(where, 'question이 없어요')
  if (!isStr(s.hint)) warn(where, 'hint(다시 풀 때 참고할 단서)가 없어요')
  if (!isStr(s.explain)) err(where, 'explain(정답 풀이)이 없어요')
  checkHtml(where, s.question)
  checkHtml(where, s.hint)
  checkHtml(where, s.explain)
  if (s.kind === 'choice') {
    if (!Array.isArray(s.choices) || s.choices.length < 2) return err(where, 'choices가 2개 이상 필요해요')
    if (!Number.isInteger(s.answer) || s.answer < 0 || s.answer >= s.choices.length) err(where, `answer ${s.answer}가 choices 범위를 벗어나요`)
    if (new Set(s.choices).size !== s.choices.length) err(where, '같은 보기가 두 번 있어요')
  } else if (s.kind === 'ox') {
    if (typeof s.answer !== 'boolean') err(where, 'ox의 answer는 true/false')
  } else if (s.kind === 'order') {
    const n = s.choices?.length ?? 0
    if (n < 2) return err(where, 'order는 choices가 2개 이상')
    const a = s.answer
    if (!Array.isArray(a) || a.length !== n || new Set(a).size !== n || !a.every((i) => Number.isInteger(i) && i >= 0 && i < n)) {
      err(where, `order의 answer는 0..${n - 1}의 순열이어야 해요: ${JSON.stringify(a)}`)
    } else if (a.every((v, i) => v === i)) {
      warn(where, 'order 문제의 보기가 이미 정답 순서대로예요 (섞어 주세요)')
    } else if (s.joinPath && !/^\/(?:[^/<>]+\/)+[^/<>]+$/.test(a.map((i) => s.choices[i]).join(''))) {
      err(where, '경로 조각을 이으면 파일의 절대 경로가 되어야 해요')
    }
  } else if (s.kind === 'input') {
    if (!Array.isArray(s.answer) || !s.answer.length || !s.answer.every(isStr)) err(where, 'input의 answer는 문자열 배열')
  }
}

// 테스트(test/unit/check-content.test.mjs)는 이 파일을 import 해서 finderApply 같은 것만 써요. 검사는 직접 실행할 때만.
export { finderApply, finderStart, runFinderStep, checkKeys, warnings, errors }

async function main() {
  const seenUnit = new Set()
  const seenLesson = new Set()
  const seenBadge = new Set()
  let stepCount = 0
  let taskCount = 0

  for (const unit of UNITS) {
    if (only.length && !only.includes(unit.id)) continue
    const uw = `유닛 ${unit.id ?? '?'}`
    if (!isStr(unit.id)) err(uw, 'id가 없어요')
    if (seenUnit.has(unit.id)) err(uw, 'id 중복')
    seenUnit.add(unit.id)
    for (const f of ['title', 'subtitle', 'emoji', 'color']) if (!isStr(unit[f])) err(uw, `${f}가 없어요`)
    if (!Number.isInteger(unit.no)) err(uw, 'no(번호)가 없어요')
    if (!unit.badge || !isStr(unit.badge.id) || !isStr(unit.badge.name) || !isStr(unit.badge.desc)) err(uw, 'badge {id,name,emoji,desc}가 불완전해요')
    else if (seenBadge.has(unit.badge.id)) err(uw, 'badge id 중복')
    else seenBadge.add(unit.badge.id)
    if (!Array.isArray(unit.lessons) || !unit.lessons.length) {
      err(uw, '레슨이 없어요')
      continue
    }
    for (const lesson of unit.lessons) {
      const lw = `${unit.id}/${lesson.id ?? '?'}`
      if (!isStr(lesson.id)) err(lw, 'id가 없어요')
      if (seenLesson.has(lesson.id)) err(lw, '레슨 id 중복')
      seenLesson.add(lesson.id)
      if (!isStr(lesson.title)) err(lw, 'title이 없어요')
      if (!isStr(lesson.summary)) err(lw, 'summary가 없어요')
      if (!Number.isFinite(lesson.minutes) || lesson.minutes < 3 || lesson.minutes > 12) warn(lw, `minutes=${lesson.minutes} (5~8분 권장)`)
      const steps = lesson.steps ?? []
      if (steps.length < 3) err(lw, `스텝이 ${steps.length}개뿐이에요`)
      if (steps.length > 16) warn(lw, `스텝이 ${steps.length}개로 많아요 (5~8분 레슨)`)
      const hasPractice = steps.some((s) => ['quiz', 'terminal', 'finder', 'keyboard', 'code', 'real', 'sort', 'robot'].includes(s.type))
      if (!hasPractice) warn(lw, '직접 해 보기/퀴즈 스텝이 없어요')
      for (const [i, step] of steps.entries()) {
        stepCount++
        const sw = `${lw} 스텝${i + 1}(${step.type})`
        if (!STEP_TYPES.has(step.type)) {
          err(sw, `모르는 스텝 type '${step.type}'`)
          continue
        }
        checkArtRef(sw, step.art)
        checkKeys(sw, step)
        checkHtml(sw, step.body)
        checkHtml(sw, step.say)
        checkHtml(sw, step.tip)
        if (typeof step.body === 'string' && step.body.replace(/<[^>]+>/g, '').length > 420) warn(sw, `본문이 길어요 (${step.body.replace(/<[^>]+>/g, '').length}자, 3문장 안팎 권장)`)
        switch (step.type) {
          case 'story':
            if (step.experiment && (!Object.hasOwn(EXPERIMENTS, step.experiment) || EXPERIMENTS[step.experiment] !== step.art)) err(sw, '그림과 맞지 않는 활동이에요')
            if (!isStr(step.body) && !step.art) err(sw, 'body나 art가 필요해요')
            break
          case 'quiz':
            checkQuiz(sw, step)
            break
          case 'terminal':
            taskCount += step.tasks?.length ?? 0
            await runTerminalStep(sw, step)
            break
          case 'finder':
            taskCount += step.tasks?.length ?? 0
            runFinderStep(sw, step)
            break
          case 'keyboard': {
            const mode = step.mode ?? 'combo' // 렌더러 기본값과 같아요
            if (!['combo', 'text', 'typing'].includes(mode)) err(sw, `keyboard mode '${step.mode}'?`)
            if (mode === 'typing') {
              // 따라 치기: words:['ls','cd'] 또는 tasks:[{ text:'ls', goal? }]
              const words = Array.isArray(step.tasks) && step.tasks.length ? step.tasks.map((t) => t.text) : step.words
              if (!Array.isArray(words) || !words.length || !words.every(isStr)) err(sw, 'typing 모드에는 words 배열(또는 tasks[{ text }])이 필요해요')
              else if (words.some((w) => /[^\x20-\x7E]/.test(w))) err(sw, 'typing 모드 낱말은 영어 자판 글자만 써요')
              break
            }
            if (!(step.tasks ?? []).length) err(sw, 'tasks가 없어요')
            for (const [t, task] of (step.tasks ?? []).entries()) {
              const tw = `${sw} 과제${t + 1}`
              if (!isStr(task.goal)) err(tw, 'goal이 없어요')
              if (mode === 'combo') {
                if (!Array.isArray(task.keys) || !task.keys.length) err(tw, 'keys가 없어요')
                else for (const k of task.keys) if (!KEY_NAMES.has(String(k).toLowerCase())) err(tw, `모르는 키 이름 '${k}'`)
              }
              if (mode === 'text') {
                if (!isFn(task.check)) err(tw, 'text 모드 과제에는 check 함수가 필요해요')
                // e2e(test/e2e/driver.mjs)가 자동으로 풀 수 있게: solution { text?, combos?:[['meta','c']] }
                const sol = task.solution
                if (!sol || typeof sol !== 'object' || (typeof sol.text !== 'string' && !Array.isArray(sol.combos))) {
                  warn(tw, 'text 모드 과제에 solution { text?, combos? }이 없어서 자동 완주 테스트가 풀 수 없어요')
                }
              }
            }
            break
          }
          case 'code':
            if (typeof step.starter !== 'string') err(sw, 'starter 코드가 없어요')
            for (const [t, task] of (step.tasks ?? []).entries()) {
              if (!isFn(task.check)) err(`${sw} 과제${t + 1}`, 'check 함수가 없어요')
              if (!isStr(task.solution)) err(`${sw} 과제${t + 1}`, 'solution(전체 코드)이 없어요')
            }
            break
          case 'real':
            if (!Array.isArray(step.steps) || !step.steps.length) err(sw, 'steps가 없어요')
            if (!Array.isArray(step.checklist) || !step.checklist.length) err(sw, 'checklist가 없어요')
            ;(step.steps ?? []).forEach((s) => checkHtml(sw, s))
            for (const [cmd, text] of Object.entries(step.checkAfter || {})) {
              if (!step.typeIt?.includes(cmd) || !isStr(text)) err(sw, '확인 안내와 연결된 명령이 없어요')
            }
            if (step.verify) {
              try {
                const re = new RegExp(step.verify.pattern)
                if (!isStr(step.verify.example)) err(sw, 'verify.example이 필요해요')
                else if (!step.verify.example.split('\n').some((l) => re.test(l.trim()))) err(sw, `verify.example이 pattern에 안 맞아요: ${step.verify.example}`)
              } catch (e) {
                err(sw, `verify.pattern 정규식 오류: ${e.message}`)
              }
            }
            break
          case 'sort': {
            const ids = new Set((step.buckets ?? []).map((b) => b.id))
            if (ids.size < 2) err(sw, '바구니(buckets)가 2개 이상 필요해요')
            if (!Array.isArray(step.items) || step.items.length < 3) err(sw, 'items가 3개 이상 필요해요')
            for (const it of step.items ?? []) if (!ids.has(it.bucket)) err(sw, `'${it.label}'의 bucket '${it.bucket}'이 없어요`)
            break
          }
          case 'robot':
            if (robotMod?.validateRobotStep) {
              for (const m of robotMod.validateRobotStep(step) ?? []) err(sw, m)
            } else warn(sw, 'robot 검사기(widgets/robot.js의 validateRobotStep)가 아직 없어요')
            break
        }
      }
    }
  }

  // XP 곡선: 지도 순서대로 다 맞혔을 때의 누적 최대 XP와 레벨 문턱 비교 (전체 검사일 때만)
  if (!only.length) {
    const { XP, LEVELS } = await imp('site/js/core/store.js')
    const TASK = new Set(['terminal', 'finder', 'keyboard', 'code'])
    const stepXp = (st) => st.type === 'story' ? XP.story : st.type === 'quiz' ? XP.quizFirstTry
      : TASK.has(st.type) ? XP.task * (st.tasks ?? []).length : st.type === 'robot' ? XP.task
        : st.type === 'sort' ? XP.sort : st.type === 'real' ? XP.real : 0
    let cum = 0
    const line = UNITS.map((u) => {
      cum += XP.unit + u.lessons.reduce((a, l) => a + XP.lesson + l.steps.reduce((b, st) => b + stepXp(st), 0), 0)
      return `${u.id} ${cum}`
    })
    console.log(`XP 누적 최대(유닛 끝): ${line.join(' · ')}`)
    const top = LEVELS[LEVELS.length - 1].xp
    if (top > cum * 0.92 || top < cum * 0.7) warn('레벨', `마지막 레벨 문턱 ${top} XP가 전체 최대 ${cum} XP의 70~92% 밖이에요 (core/store.js LEVELS 조정)`)
  }

  for (const w of warnings) console.log(w)
  for (const e of errors) console.log(e)
  console.log(`\n유닛 ${seenUnit.size}개 · 레슨 ${seenLesson.size}개 · 스텝 ${stepCount}개 · 실행 검사한 미션 ${taskCount}개`)
  console.log(errors.length ? `✗ 오류 ${errors.length}개, 경고 ${warnings.length}개` : `✓ 오류 없음 (경고 ${warnings.length}개)`)
  process.exit(errors.length ? 1 : 0)
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) await main()
