// Finder 흉내 (finder 스텝, popup의 작은 Finder와는 달라요: 이건 직접 조작하는 큰 창이에요)
//   const f = new FinderSim(container, { vfs, cwd: '~', onAction(action, ctx) {} })
//   f.perform({ op: 'open', path: '~/Desktop' }) → { ok: true } | { ok: false, error: '…' }
//
// 동작(맥 Finder와 같게):
//   클릭 = 선택, 더블클릭 · ⌘↓ · ⌘O = 열기, 스페이스 = 훑어보기(Quick Look),
//   Return = 이름 바꾸기, ⇧⌘N = 새로운 폴더, ⌘Delete = 휴지통으로 이동, ⌘↑ = 위 폴더, ⌘[ ⌘] = 뒤로/앞으로,
//   ⌘D = 복제, ⇧⌘. = 숨김 파일 보기. 끌어서 폴더(또는 사이드바)에 놓으면 옮겨요.
//   끌기가 어려우면 '선택 → 이동 버튼 → 갈 곳 고르기'로도 옮길 수 있어요(접근성).
//
// FinderAction (perform 과 onAction 이 같은 모양을 써요. 경로는 ~ 나 집 기준 상대 경로도 돼요):
//   { op:'open', path }            폴더 열기(이동) 또는 파일/앱 열기. 뒤로/앞으로/위로/사이드바/경로 막대도 'open'이고 via 가 붙어요.
//   { op:'select', path|null }     선택
//   { op:'newFolder', in, name? }  새로운 폴더 (name 없으면 '무제 폴더')
//   { op:'rename', path, to }      이름 바꾸기 (to = 새 이름)
//   { op:'move', path, to }        to 폴더 안으로 옮기기
//   { op:'trash', path }           휴지통으로 이동
//   { op:'putBack', path }         휴지통에서 되돌려 놓기
//   { op:'emptyTrash' }            휴지통 비우기
//   { op:'duplicate', path }       복제 ('이름 복사본')
//   { op:'copy', path, to }        option(⌥) 누르고 끌어서 다른 폴더에 복사 (to 가 없거나 같은 폴더면 복제와 같아요)
//   { op:'quicklook', path }       훑어보기 (스페이스, 한 번 더 누르면 닫혀요)
//   { op:'info', path }            정보 가져오기 (⌘I: 종류·크기·위치·생성일·수정일 창)
//   { op:'back' } { op:'forward' } { op:'up' }  → 성공하면 onAction 에는 { op:'open', path, via } 로 알려요
// onAction(action, ctx) — ctx = { action, cwd, vfs, home, selection } (action 의 경로는 모두 절대 경로)
//
// opts.tools: ['quicklook', 'duplicate', 'info'] 처럼 주면 도구 막대에 그 버튼도 보여요(기본은 숨김, 단축키는 늘 돼요).

import { h, clear } from '../core/dom.js'
import { basename, dirname, isStandardFolder, listApplications } from '../terminal/vfs.js'
import { iconSvg, finderName, finderLabel, pathCrumbs } from './fs-view.js'
import { openWindow, openRequestFor } from './popup-window.js'
import { icon } from '../art/kit.js'

export const UNTITLED_FOLDER = '무제 폴더'

const svg = (inner, size = 20) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${inner}</svg>`
const FOLDER_D = 'M3.5 7A2 2 0 0 1 5.5 5H9.5L11.5 7H18.5A2 2 0 0 1 20.5 9V17A2 2 0 0 1 18.5 19H5.5A2 2 0 0 1 3.5 17Z'
const TB = {
  back: svg('<path d="M14.5 5.5L8 12L14.5 18.5"/>', 22),
  forward: svg('<path d="M9.5 5.5L16 12L9.5 18.5"/>', 22),
  open: svg('<path d="M13.5 4.5H19.5V10.5 M19.5 4.5L11 13 M17.5 14V18.5A1.5 1.5 0 0 1 16 20H5.5A1.5 1.5 0 0 1 4 18.5V8A1.5 1.5 0 0 1 5.5 6.5H10"/>'),
  newFolder: svg(`<path d="${FOLDER_D}"/><path d="M12 10V16 M9 13H15"/>`),
  rename: svg('<path d="M4.5 19.5H8.5L19 9L15 5L4.5 15.5Z M13 7L17 11"/>'),
  move: svg(`<path d="${FOLDER_D}"/><path d="M8 13H15.5 M13 10.5L15.5 13L13 15.5"/>`),
  trash: svg('<path d="M4.5 6.5H19.5 M9.5 6.5V4.5H14.5V6.5 M6.5 6.5L7.5 20H16.5L17.5 6.5 M10 10V16.5 M14 10V16.5"/>'),
  putBack: svg('<path d="M9 7L4.5 11.5L9 16 M4.5 11.5H15A4.5 4.5 0 0 1 15 20.5H11"/>'),
  empty: svg('<path d="M4.5 6.5H19.5 M9.5 6.5V4.5H14.5V6.5 M6.5 6.5L7.5 20H16.5L17.5 6.5 M9.5 11L14.5 16 M14.5 11L9.5 16"/>'),
  quicklook: svg('<path d="M2.5 12C5 7.5 8.3 5.5 12 5.5S19 7.5 21.5 12C19 16.5 15.7 18.5 12 18.5S5 16.5 2.5 12Z"/><circle cx="12" cy="12" r="3"/>'),
  duplicate: svg('<rect x="8.5" y="8.5" width="11" height="11" rx="2"/><path d="M15.5 8.5V6.5A2 2 0 0 0 13.5 4.5H6.5A2 2 0 0 0 4.5 6.5V13.5A2 2 0 0 0 6.5 15.5H8.5 M14 11.5V16.5 M11.5 14H16.5"/>'),
  info: svg('<circle cx="12" cy="12" r="8.5"/><path d="M12 11V16.5 M12 7.6V7.7"/>'),
  close: svg('<path d="M6 6L18 18 M18 6L6 18"/>', 16),
}
const glyph = (name, size = 18) =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" aria-hidden="true">${icon(name, { x: 12, y: 12, size: 24, color: 'currentColor', sw: 1.9 })}</svg>`

// ───────────────────────── 순수 도우미 (테스트용으로도 내보내요) ─────────────────────────

/** '숙제.txt' → { base: '숙제', ext: '.txt' }. 폴더나 점으로 시작하는 이름은 ext 가 '' 예요. */
export function splitName(name, { dir = false } = {}) {
  const n = String(name ?? '')
  const i = n.lastIndexOf('.')
  if (dir || i <= 0 || i === n.length - 1) return { base: n, ext: '' }
  return { base: n.slice(0, i), ext: n.slice(i) }
}

/** 겹치지 않는 이름: '무제 폴더' → '무제 폴더 2' → '무제 폴더 3' (맥과 같아요). taken(name) → boolean */
export function uniqueName(name, taken, { dir = false } = {}) {
  if (!taken(name)) return name
  const { base, ext } = splitName(name, { dir })
  for (let i = 2; i < 1000; i++) {
    const candidate = `${base} ${i}${ext}`
    if (!taken(candidate)) return candidate
  }
  return `${base} ${Date.now()}${ext}`
}

/** 복제 이름: '숙제.txt' → '숙제 복사본.txt' (겹치면 '숙제 복사본 2.txt') */
export function copyName(name, taken = () => false, { dir = false } = {}) {
  const { base, ext } = splitName(name, { dir })
  return uniqueName(`${base} 복사본${ext}`, taken, { dir })
}

/** 새 이름 검사. 괜찮으면 null, 아니면 아이에게 보여 줄 한국어 문장. */
export function checkName(name) {
  const n = String(name ?? '')
  if (!n.trim()) return '이름이 비어 있어요. 한 글자 이상 써 주세요.'
  if (n.includes('/') || n.includes(':')) return '이름에 / 나 : 기호는 쓸 수 없어요.'
  if (n.startsWith('.')) return '점(.)으로 시작하는 이름은 맥이 숨김 파일에 써요. 다른 이름을 골라 주세요.'
  if (n.length > 255) return '이름이 너무 길어요. 조금 줄여 주세요.'
  return null
}

// 정보 가져오기 창의 '종류' (연습장용 쉬운 표기)
const KIND_LABEL = {
  txt: '일반 텍스트 문서', md: '마크다운 문서', rtf: '서식 있는 텍스트 문서', pdf: 'PDF 문서', html: 'HTML 문서', htm: 'HTML 문서',
  css: 'CSS 문서', js: 'JavaScript 문서', py: 'Python 스크립트', png: 'PNG 이미지', jpg: 'JPEG 이미지', jpeg: 'JPEG 이미지',
  gif: 'GIF 이미지', heic: 'HEIF 이미지', mp3: 'MP3 오디오', m4a: 'MPEG-4 오디오', wav: 'WAV 오디오', mp4: 'MPEG-4 동영상',
  mov: 'QuickTime 동영상', zip: 'ZIP 압축 파일', log: '로그 파일',
}

/** 정보 가져오기의 '종류' */
export function kindLabel(info) {
  if (!info) return ''
  if (info.app) return '응용 프로그램'
  if (info.type === 'dir') return '폴더'
  const { ext } = splitName(info.name)
  const e = ext.slice(1).toLowerCase()
  if (KIND_LABEL[e]) return KIND_LABEL[e]
  if (info.exec) return 'Unix 실행 파일'
  return e ? `${e.toUpperCase()} 문서` : '문서'
}

/** 바이트 → '2.3MB' 처럼 (맥 Finder처럼 1KB = 1000바이트) */
export function formatSize(bytes) {
  const n = Math.max(0, Number(bytes) || 0)
  if (n < 1000) return `${n}바이트`
  const units = ['KB', 'MB', 'GB', 'TB']
  let v = n
  let i = -1
  while (v >= 1000 && i < units.length - 1) {
    v /= 1000
    i += 1
  }
  const shown = v >= 100 ? Math.round(v) : Math.round(v * 10) / 10
  return `${shown}${units[i]}`
}

/** 날짜 → '2026년 12월 13일 일요일 오후 3:14' */
export function formatInfoDate(ms) {
  const d = new Date(Number(ms) || 0)
  try {
    return new Intl.DateTimeFormat('ko-KR', { year: 'numeric', month: 'long', day: 'numeric', weekday: 'long', hour: 'numeric', minute: '2-digit' }).format(d)
  } catch {
    return d.toLocaleString()
  }
}

/** Finder 순서: 표시 이름 가나다/ABC 순 (숫자는 크기순) */
export function finderSort(items, { home } = {}) {
  const coll = new Intl.Collator('ko', { numeric: true, sensitivity: 'base' })
  return [...items].sort((a, b) => coll.compare(finderName(a, { home }), finderName(b, { home })))
}

// ───────────────────────── FinderSim ─────────────────────────

export class FinderSim {
  /**
   * @param {HTMLElement} container
   * @param {{ vfs: import('../terminal/vfs.js').VFS, cwd?: string, onAction?: (action: object, ctx: object) => void,
   *           label?: string, autofocus?: boolean }} opts
   */
  constructor(container, opts = {}) {
    this.vfs = opts.vfs
    this.home = this.vfs.home
    this.onAction = opts.onAction ?? null
    this.cwd = this.#abs(opts.cwd ?? '~')
    if (!this.vfs.exists(this.cwd, 'dir')) this.cwd = this.home
    this.hist = [this.cwd]
    this.hi = 0
    this.sel = null
    this.showHidden = false
    this.editing = null
    this.trashFrom = new Map()
    this.lastPaths = new Set()
    this.lastCwd = null
    this.drag = null
    this.destroyed = false
    this.tools = new Set(Array.isArray(opts.tools) ? opts.tools : [])
    this.#build(container, opts)
    this.render()
    this.offChange = this.vfs.on('change', (ev) => this.#onVfs(ev))
    if (opts.autofocus) queueMicrotask(() => this.focus())
  }

  // ───────── 공개 API ─────────

  get selection() {
    return this.sel
  }

  focus() {
    const cur = this.grid.querySelector('.fs-item[tabindex="0"]')
    ;(cur ?? this.grid).focus({ preventScroll: true })
  }

  /** UI와 테스트가 함께 쓰는 단 하나의 입구 */
  perform(action = {}) {
    if (this.destroyed) return { ok: false, error: '창이 닫혔어요.' }
    let out
    this.busy = true
    try {
      out = this.#do(action)
    } catch (err) {
      out = { ok: false, error: this.#errText(err) }
    } finally {
      this.busy = false
    }
    if (!out.ok) {
      if (out.error && !action.silent) this.#alert(out.error)
      return { ok: false, error: out.error }
    }
    this.render()
    if (out.emit) this.#emit(out.emit)
    return { ok: true }
  }

  /** 힌트용: 그 항목(또는 사이드바/경로 막대의 그 폴더)을 잠깐 반짝여요. 보이는 곳이 없으면 false */
  spotlight(path) {
    const abs = this.#abs(path)
    if (!abs) return false
    const parent = dirname(abs)
    const targets = [
      ...[...this.grid.querySelectorAll('.fs-item')].filter((o) => o.dataset.path === abs || (o.dataset.path !== this.cwd && abs.startsWith(o.dataset.path + '/'))),
      ...this.sideBtns.filter((s) => s.path === abs || s.path === parent).map((s) => s.b),
    ]
    if (!targets.length && parent !== this.cwd) {
      const crumb = [...this.pathbar.querySelectorAll('.fs-crumb')].find((c) => c.dataset.drop && abs.startsWith(c.dataset.drop))
      if (crumb) targets.push(crumb)
    }
    for (const t of targets.slice(0, 2)) {
      t.classList.remove('is-spot')
      void t.offsetWidth
      t.classList.add('is-spot')
      setTimeout(() => t.classList.remove('is-spot'), 2600)
    }
    targets[0]?.scrollIntoView?.({ block: 'nearest' })
    return targets.length > 0
  }

  /** 힌트용: 그 동작의 도구 막대 버튼을 잠깐 반짝여요 (보이는 버튼이 없으면 false) */
  spotlightTool(op) {
    const key = { emptyTrash: 'empty', copy: 'duplicate' }[op] ?? op
    const b = this.btn?.[key]
    if (!b || b.hidden || !b.isConnected) return false
    b.classList.remove('is-spot')
    void b.offsetWidth
    b.classList.add('is-spot')
    setTimeout(() => b.classList.remove('is-spot'), 2600)
    return true
  }

  destroy() {
    this.destroyed = true
    this.pathObs?.disconnect()
    this.#endDrag(null)
    this.quickLook?.close()
    this.offChange?.()
    clearTimeout(this.alertTimer)
    this.el.remove()
  }

  // ───────── 동작 ─────────

  #abs(p) {
    if (p === null || p === undefined) return null
    return this.vfs.canonical(this.vfs.resolve(String(p), this.home))
  }

  #protected(abs) {
    return abs === '/' || abs === this.home || abs === this.trash || isStandardFolder(this.vfs, abs) ||
      dirname(abs) === '/' || abs.startsWith('/System') || abs.startsWith('/Applications') || abs === '/Users'
  }

  get trash() {
    return `${this.home}/.Trash`
  }

  #taken(dir) {
    return (name) => this.vfs.exists(`${dir}/${name}`)
  }

  #do(a) {
    const vfs = this.vfs
    switch (a.op) {
      case 'select': {
        const p = a.path == null ? null : this.#abs(a.path)
        if (p && !vfs.exists(p)) return { ok: false, error: '그런 항목이 없어요.' }
        this.sel = p
        return { ok: true, emit: { op: 'select', path: p } }
      }
      case 'open':
      case 'quicklook': {
        const p = this.#abs(a.path ?? this.sel)
        if (!p) return { ok: false, error: '먼저 열 항목을 골라 주세요.' }
        const info = vfs.stat(p)
        if (!info) return { ok: false, error: `'${basename(p)}' 항목을 찾을 수 없어요.` }
        if (info.type === 'dir' && !info.app && a.op === 'open') {
          this.#go(info.path)
          return { ok: true, emit: { op: 'open', path: info.path, ...(a.via ? { via: a.via } : {}) } }
        }
        this.sel = info.path
        this.#preview(info, { quick: a.op === 'quicklook' })
        return { ok: true, emit: { op: a.op, path: info.path } }
      }
      case 'info': {
        const p = this.#abs(a.path ?? this.sel)
        const info = p && vfs.stat(p)
        if (!info) return { ok: false, error: '정보를 볼 항목을 먼저 골라 주세요.' }
        if (dirname(info.path) === this.cwd) this.sel = info.path
        this.#showInfo(info)
        return { ok: true, emit: { op: 'info', path: info.path } }
      }
      case 'back':
      case 'forward': {
        const step = a.op === 'back' ? -1 : 1
        let i = this.hi + step
        while (i >= 0 && i < this.hist.length && !vfs.exists(this.hist[i], 'dir')) i += step
        if (i < 0 || i >= this.hist.length) return { ok: false, error: a.op === 'back' ? '더 뒤로 갈 곳이 없어요.' : '앞으로 갈 곳이 없어요.' }
        const from = this.cwd
        this.hi = i
        this.cwd = this.hist[i]
        this.sel = a.op === 'back' && dirname(from) === this.cwd ? from : null
        return { ok: true, emit: { op: 'open', path: this.cwd, via: a.op } }
      }
      case 'up': {
        if (this.cwd === '/') return { ok: false, error: '여기가 맨 위(Macintosh HD)예요.' }
        const from = this.cwd
        this.#go(dirname(this.cwd))
        this.sel = from
        return { ok: true, emit: { op: 'open', path: this.cwd, via: 'up' } }
      }
      case 'newFolder': {
        const dir = this.#abs(a.in ?? this.cwd)
        if (!vfs.exists(dir, 'dir')) return { ok: false, error: '그 폴더를 찾을 수 없어요.' }
        if (dir === this.trash) return { ok: false, error: '휴지통 안에는 새 폴더를 만들 수 없어요.' }
        let name = a.name ?? uniqueName(UNTITLED_FOLDER, this.#taken(dir), { dir: true })
        const bad = checkName(name)
        if (bad) return { ok: false, error: bad }
        if (vfs.exists(`${dir}/${name}`)) return { ok: false, error: `'${name}' 이름은 이미 있어요. 다른 이름을 골라 주세요.` }
        vfs.mkdir(`${dir}/${name}`)
        name = basename(vfs.canonical(`${dir}/${name}`))
        if (dir === this.cwd) this.sel = `${dir}/${name}`
        return { ok: true, emit: { op: 'newFolder', in: dir, name } }
      }
      case 'rename': {
        const p = this.#abs(a.path ?? this.sel)
        const info = p && vfs.stat(p)
        if (!info) return { ok: false, error: '이름을 바꿀 항목을 먼저 골라 주세요.' }
        if (this.#protected(p)) return { ok: false, error: `'${finderName(info, { home: this.home })}' 폴더는 맥이 쓰는 특별한 폴더라서 이름을 바꿀 수 없어요.` }
        const to = String(a.to ?? '').normalize('NFC')
        const bad = checkName(to)
        if (bad) return { ok: false, error: bad }
        if (to === info.name) return { ok: true }
        const dst = `${dirname(p)}/${to}`
        const same = vfs.stat(dst)
        if (same && same.path !== info.path) return { ok: false, error: `'${to}' 이름은 이미 사용 중이에요. 다른 이름을 골라 주세요.` }
        vfs.move(p, dst)
        const now = vfs.canonical(dst)
        if (this.sel === p) this.sel = now
        return { ok: true, emit: { op: 'rename', path: p, to } }
      }
      case 'move': {
        const p = this.#abs(a.path ?? this.sel)
        const info = p && vfs.stat(p)
        if (!info) return { ok: false, error: '옮길 항목을 먼저 골라 주세요.' }
        const to = this.#abs(a.to)
        if (!to || !vfs.exists(to, 'dir')) return { ok: false, error: '옮길 곳은 폴더여야 해요.' }
        if (to === this.trash) return this.#do({ op: 'trash', path: p })
        if (this.#protected(p)) return { ok: false, error: `'${finderName(info, { home: this.home })}' 폴더는 맥이 쓰는 특별한 폴더라서 옮길 수 없어요.` }
        if (to === p || to.startsWith(p + '/')) return { ok: false, error: '폴더를 자기 자신 안으로 옮길 수는 없어요.' }
        if (dirname(p) === to) return { ok: false, error: '이미 그 폴더 안에 있어요.' }
        if (vfs.exists(`${to}/${info.name}`)) return { ok: false, error: `옮길 곳에 '${info.name}' 이름이 이미 있어요. 이름을 먼저 바꿔 주세요.` }
        vfs.move(p, `${to}/${info.name}`)
        if (this.sel === p) this.sel = to === this.cwd ? `${to}/${info.name}` : null
        return { ok: true, emit: { op: 'move', path: p, to } }
      }
      case 'trash': {
        const p = this.#abs(a.path ?? this.sel)
        const info = p && vfs.stat(p)
        if (!info) return { ok: false, error: '휴지통에 넣을 항목을 먼저 골라 주세요.' }
        if (p.startsWith(this.trash + '/')) return { ok: false, error: '이미 휴지통에 있어요.' }
        if (this.#protected(p)) return { ok: false, error: `'${finderName(info, { home: this.home })}' 항목은 맥에 꼭 필요해서 휴지통에 넣을 수 없어요.` }
        if (!vfs.exists(this.trash, 'dir')) vfs.mkdir(this.trash, { parents: true })
        const name = uniqueName(info.name, this.#taken(this.trash), { dir: info.type === 'dir' })
        const dst = `${this.trash}/${name}`
        vfs.move(p, dst)
        this.trashFrom.set(dst, p)
        if (this.sel === p) this.sel = null
        return { ok: true, emit: { op: 'trash', path: p } }
      }
      case 'putBack': {
        const p = this.#abs(a.path ?? this.sel)
        const info = p && vfs.stat(p)
        if (!info || !p.startsWith(this.trash + '/')) return { ok: false, error: '휴지통 안의 항목을 골라 주세요.' }
        let back = this.trashFrom.get(p) ?? `${this.home}/${info.name}`
        if (!vfs.exists(dirname(back), 'dir')) back = `${this.home}/${basename(back)}`
        if (vfs.exists(back)) back = `${dirname(back)}/${uniqueName(basename(back), this.#taken(dirname(back)), { dir: info.type === 'dir' })}`
        vfs.move(p, back)
        this.trashFrom.delete(p)
        if (this.sel === p) this.sel = null
        return { ok: true, emit: { op: 'putBack', path: p, to: back } }
      }
      case 'emptyTrash': {
        if (!vfs.exists(this.trash, 'dir')) return { ok: true, emit: { op: 'emptyTrash', count: 0 } }
        const items = vfs.list(this.trash, { all: true })
        for (const it of items) vfs.remove(it.path, { recursive: true })
        this.trashFrom.clear()
        if (this.sel?.startsWith(this.trash + '/')) this.sel = null
        return { ok: true, emit: { op: 'emptyTrash', count: items.length } }
      }
      case 'duplicate':
      case 'copy': {
        const p = this.#abs(a.path ?? this.sel)
        const info = p && vfs.stat(p)
        if (!info) return { ok: false, error: '복제할 항목을 먼저 골라 주세요.' }
        if (info.app || p.startsWith('/System')) return { ok: false, error: '이 항목은 여기서 복제할 수 없어요.' }
        // option(⌥) 누르고 다른 폴더로 끌기 = 그 폴더에 같은 이름으로 복사 (맥 Finder와 같아요)
        const to = a.op === 'copy' && a.to != null ? this.#abs(a.to) : null
        if (to && to !== dirname(p)) {
          if (!vfs.exists(to, 'dir')) return { ok: false, error: '복사할 곳은 폴더여야 해요.' }
          if (to === this.trash || to.startsWith(this.trash + '/')) return { ok: false, error: '휴지통에는 복사할 수 없어요.' }
          if (to === p || to.startsWith(p + '/')) return { ok: false, error: '폴더를 자기 자신 안으로 복사할 수는 없어요.' }
          if (vfs.exists(`${to}/${info.name}`)) return { ok: false, error: `복사할 곳에 '${info.name}' 이름이 이미 있어요.` }
          vfs.copy(p, `${to}/${info.name}`, { recursive: true })
          return { ok: true, emit: { op: 'copy', path: p, to, name: info.name } }
        }
        const dir = dirname(p)
        const name = copyName(info.name, this.#taken(dir), { dir: info.type === 'dir' })
        vfs.copy(p, `${dir}/${name}`, { recursive: true })
        if (dir === this.cwd) this.sel = `${dir}/${name}`
        return { ok: true, emit: { op: 'duplicate', path: p, name } }
      }
      case 'showHidden': {
        this.showHidden = a.value ?? !this.showHidden
        return { ok: true, emit: { op: 'showHidden', value: this.showHidden } }
      }
      default:
        return { ok: false, error: `모르는 동작이에요: ${a.op}` }
    }
  }

  #go(path) {
    if (path === this.cwd) return
    this.hist = this.hist.slice(0, this.hi + 1)
    this.hist.push(path)
    this.hi = this.hist.length - 1
    this.cwd = path
    this.sel = null
    this.#closeInfo()
  }

  #preview(info, { quick = false } = {}) {
    const req = openRequestFor(this.vfs, info)
    if (!req) return
    // 훑어보기는 앱을 열지 않아요: 창 아래 글자가 '훑어보기로 열었어요.'가 돼요 (.txt 는 기본이 '텍스트 편집기로 열었어요…')
    const win = openWindow({ ...req, vfs: this.vfs, ...(quick ? { foot: '훑어보기로 열었어요.' } : {}) })
    if (!quick || !win?.el) return
    // 훑어보기는 스페이스 바를 한 번 더 누르면 닫혀요 (맥과 같아요)
    this.quickLook?.close()
    this.quickLook = win
    win.el.addEventListener('keydown', (e) => {
      if (e.key !== ' ' || e.isComposing || e.target.closest?.('input, textarea, iframe')) return
      e.preventDefault()
      e.stopPropagation()
      win.close()
    })
  }

  // ───────── 정보 가져오기 (⌘I) ─────────

  #showInfo(info) {
    this.#closeChooser()
    const vfs = this.vfs
    const home = this.home
    let size = info.size
    let count = null
    if (info.type === 'dir' && !info.app) {
      const inside = vfs.find(() => true, info.path)
      count = inside.length
      size = inside.reduce((sum, p) => {
        const st = vfs.stat(p)
        return sum + (st && st.type === 'file' ? st.size : 0)
      }, 0)
    }
    const where = pathCrumbs(vfs, dirname(info.path)).map((c) => c.label).join(' › ')
    const sizeText = count === null
      ? `${formatSize(size)}${size >= 1000 ? ` (${size.toLocaleString('ko-KR')}바이트)` : ''}`
      : `${formatSize(size)} (항목 ${count}개)`
    const rows = [
      ['종류', kindLabel(info)],
      ['크기', sizeText],
      ['위치', where],
      ['생성일', formatInfoDate(info.mtime)],
      ['수정일', formatInfoDate(info.mtime)],
    ]
    const name = finderName(info, { home })
    const close = h('button', { class: 'btn btn-sm btn-primary', type: 'button', 'data-autofocus': '' }, '닫기')
    close.addEventListener('click', () => {
      this.#closeInfo()
      this.focus()
    })
    const dl = h('dl', { class: 'fs-info-list', style: 'display:grid;grid-template-columns:auto minmax(0,1fr);gap:7px 12px;margin:0;padding:4px 18px 4px;font-size:14.5px;line-height:1.4' },
      rows.flatMap(([k, v]) => [
        h('dt', { style: 'margin:0;text-align:right;color:#6B7080;font-weight:700;white-space:nowrap' }, `${k}:`),
        h('dd', { style: 'margin:0;font-weight:600;color:#1F2330;word-break:keep-all;overflow-wrap:anywhere' }, v),
      ]))
    clear(this.infoBox)
    this.infoBox.append(
      h('div', { class: 'fs-ch-sheet fs-info-sheet', role: 'dialog', 'aria-label': `${name} 정보` },
        h('div', { class: 'fs-info-head', style: 'display:flex;align-items:center;gap:12px;padding:16px 18px 10px' },
          h('span', { class: 'fs-info-ico', style: 'flex:none;display:inline-grid;width:52px;height:52px', html: iconSvg(info, { home, cls: 'fs-svg' }).replace('<svg ', '<svg width="52" height="52" ') }),
          h('span', { style: 'min-width:0;display:grid;gap:2px' },
            h('b', { style: 'font-size:16.5px;overflow-wrap:anywhere' }, name),
            h('span', { style: 'font-size:13px;color:#6B7080;font-weight:700' }, `정보 가져오기 · ${formatSize(size)}`),
          ),
        ),
        h('p', { style: 'margin:4px 18px 6px;font-size:13px;font-weight:800;color:#6B7080' }, '일반:'),
        dl,
        h('div', { class: 'fs-ch-foot' }, close),
      ),
    )
    this.infoBox.hidden = false
    this.#say(`${name} 정보: ${rows.map(([k, v]) => `${k} ${v}`).join(', ')}`)
    requestAnimationFrame(() => close.focus({ preventScroll: true }))
  }

  #closeInfo() {
    if (!this.infoBox || this.infoBox.hidden) return
    this.infoBox.hidden = true
    clear(this.infoBox)
  }

  #emit(action) {
    try {
      this.onAction?.(action, { action, cwd: this.cwd, vfs: this.vfs, home: this.home, selection: this.sel })
    } catch (err) {
      console.error('[finder-sim] onAction', err)
    }
  }

  #errText(err) {
    const code = err?.code
    if (code === 'EEXIST') return '같은 이름이 이미 있어요.'
    if (code === 'ENOENT') return '그 항목을 찾을 수 없어요.'
    if (code === 'ENOTEMPTY') return '그 자리에 같은 이름의 폴더가 있어요.'
    if (code === 'EINVAL') return '그렇게는 옮길 수 없어요.'
    return '앗, 그건 할 수 없어요.'
  }

  #onVfs() {
    if (this.destroyed || this.editing || this.busy) return
    // 다른 곳(터미널 등)에서 바뀌어도 화면을 맞춰요
    if (!this.vfs.exists(this.cwd, 'dir')) this.cwd = this.home
    if (this.sel && !this.vfs.exists(this.sel)) this.sel = null
    clearTimeout(this.rt)
    this.rt = setTimeout(() => !this.destroyed && !this.editing && this.render(), 0)
  }

  // ───────── 화면 만들기 ─────────

  #build(container, opts) {
    this.btn = {}
    const tb = (key, label, kbd) => {
      const b = h('button', { class: `fs-tb fs-tb-${key}`, type: 'button', 'aria-label': kbd ? `${label} (${kbd})` : label, title: kbd ? `${label}  ${kbd}` : label },
        h('span', { class: 'fs-tb-ico', html: TB[key] }), h('span', { class: 'fs-tb-label', 'aria-hidden': 'true' }, label))
      this.btn[key] = b
      return b
    }
    const back = h('button', { class: 'fs-nav-btn', type: 'button', 'aria-label': '뒤로 (⌘[)', title: '뒤로', html: TB.back })
    const fwd = h('button', { class: 'fs-nav-btn', type: 'button', 'aria-label': '앞으로 (⌘])', title: '앞으로', html: TB.forward })
    back.addEventListener('click', () => this.perform({ op: 'back' }))
    fwd.addEventListener('click', () => this.perform({ op: 'forward' }))
    this.btn.back = back
    this.btn.forward = fwd

    this.titleIco = h('span', { class: 'fs-title-ico', 'aria-hidden': 'true' })
    this.titleText = h('span', { class: 'fs-title-text' })
    const actions = h('div', { class: 'fs-actions' },
      tb('open', '열기', '⌘↓'),
      tb('quicklook', '훑어보기', '스페이스 바'),
      tb('newFolder', '새로운 폴더', '⇧⌘N'),
      tb('rename', '이름 변경', 'return'),
      tb('duplicate', '복제', '⌘D'),
      tb('move', '이동', ''),
      tb('trash', '휴지통으로', '⌘delete'),
      tb('info', '정보', '⌘I'),
      tb('putBack', '되돌려 놓기', ''),
      tb('empty', '비우기', ''),
    )
    this.btn.open.addEventListener('click', () => this.perform({ op: 'open', path: this.sel }))
    this.btn.quicklook.addEventListener('click', () => this.sel && this.perform({ op: 'quicklook', path: this.sel }))
    this.btn.duplicate.addEventListener('click', () => this.sel && this.perform({ op: 'duplicate', path: this.sel }))
    this.btn.info.addEventListener('click', () => this.perform({ op: 'info', path: this.sel ?? this.cwd }))
    this.btn.newFolder.addEventListener('click', () => this.#newFolderUI())
    this.btn.rename.addEventListener('click', () => this.sel && this.#startRename(this.sel))
    this.btn.move.addEventListener('click', () => this.sel && this.#openChooser())
    this.btn.trash.addEventListener('click', () => this.perform({ op: 'trash', path: this.sel }))
    this.btn.putBack.addEventListener('click', () => this.perform({ op: 'putBack', path: this.sel }))
    this.btn.empty.addEventListener('click', () => this.perform({ op: 'emptyTrash' }))

    const title = h('div', { class: 'fs-title' }, this.titleIco, this.titleText)
    this.toolbar = h('div', { class: 'fs-toolbar' },
      h('div', { class: 'fs-nav' }, back, fwd),
      title,
      actions,
    )
    // 버튼이 많아(opts.tools) 폴더 이름이 '데…'처럼 잘리면, 버튼 줄이 다음 줄로 내려가요(오른쪽 정렬).
    this.toolbar.style.flexWrap = 'wrap'
    title.style.minWidth = 'min(8em, 100%)'
    actions.style.marginLeft = 'auto'

    // 사이드바
    const home = this.home
    this.places = [
      { section: '즐겨찾기' },
      { path: `${home}/Desktop`, label: '데스크탑', glyph: 'desktop' },
      { path: `${home}/Documents`, label: '문서', glyph: 'doc' },
      { path: `${home}/Downloads`, label: '다운로드', glyph: 'download' },
      { path: '/Applications', label: '응용 프로그램', glyph: 'apps' },
      { path: home, label: this.vfs.username ?? basename(home), glyph: 'house' },
      { section: '위치' },
      { path: '/', label: 'Macintosh HD', glyph: 'hd' },
      { path: this.trash, label: '휴지통', glyph: 'trash', trash: true },
    ]
    const side = h('nav', { class: 'fs-side', 'aria-label': 'Finder 사이드바' }, h('div', { class: 'fs-side-top' }, h('span', { class: 'mac-lights', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'))))
    this.sideBtns = []
    let group = null
    for (const p of this.places) {
      if (p.section) {
        group = h('ul', { class: 'fs-side-list', role: 'list' })
        side.append(h('div', { class: 'fs-side-head' }, p.section), group)
        continue
      }
      const b = h('button', { class: 'fs-side-item', type: 'button', 'data-drop': p.path, title: p.label },
        h('span', { class: 'fs-side-ico', html: glyph(p.glyph) }), h('span', { class: 'fs-side-label' }, p.label))
      b.addEventListener('click', () => this.perform({ op: 'open', path: p.path, via: 'sidebar' }))
      this.sideBtns.push({ b, path: p.path })
      group.appendChild(h('li', {}, b))
    }

    // 아이콘 보기
    this.grid = h('div', { class: 'fs-grid', role: 'listbox', tabindex: '0', 'aria-label': '폴더 안 항목', 'aria-orientation': 'horizontal' })
    this.alertBox = h('div', { class: 'fs-alert', role: 'alert', hidden: true })
    this.chooser = h('div', { class: 'fs-chooser', hidden: true })
    this.infoBox = h('div', { class: 'fs-chooser fs-info', hidden: true })
    this.infoBox.addEventListener('click', (e) => {
      if (e.target === this.infoBox) {
        this.#closeInfo()
        this.focus()
      }
    })
    this.content = h('div', { class: 'fs-content' }, this.grid, this.alertBox, this.chooser, this.infoBox)
    this.pathbar = h('div', { class: 'fs-pathbar', 'aria-label': '경로 막대' })
    this.statusEl = h('div', { class: 'fs-status', 'aria-live': 'polite' })
    this.live = h('p', { class: 'sr-only', 'aria-live': 'polite' })

    this.el = h('div', { class: 'fs-sim', role: 'group', 'aria-label': opts.label ?? 'Finder 창 연습' },
      h('div', { class: 'fs-win' },
        side,
        h('div', { class: 'fs-main' }, this.toolbar, this.content, this.pathbar, this.statusEl),
      ),
      this.live,
    )
    container.appendChild(this.el)

    // 경로 막대는 지금 폴더(맨 오른쪽)가 보이게 끝까지 굴려요. 처음 그릴 때는 아직 화면에 붙기 전(폭 0)이라서,
    // 크기가 정해지거나 바뀔 때(ResizeObserver)와 다음 프레임에 한 번 더 굴려요.
    if (typeof ResizeObserver === 'function') {
      this.pathObs = new ResizeObserver(() => this.#pathToEnd())
      this.pathObs.observe(this.pathbar)
    }

    // 이벤트
    this.el.addEventListener('keydown', (e) => this.#onKey(e))
    this.grid.addEventListener('click', (e) => {
      if (this.dragged) return
      const item = e.target.closest('.fs-item')
      if (!item) {
        if (e.target === this.grid && this.sel) this.perform({ op: 'select', path: null })
        return
      }
      if (this.editing) return
      if (item.dataset.path !== this.sel) this.perform({ op: 'select', path: item.dataset.path })
      this.focus()
    })
    this.grid.addEventListener('dblclick', (e) => {
      const item = e.target.closest('.fs-item')
      if (!item || this.editing) return
      this.perform({ op: 'open', path: item.dataset.path })
    })
    this.grid.addEventListener('pointerdown', (e) => this.#pointerDown(e))
  }

  render() {
    if (this.destroyed) return
    const vfs = this.vfs
    const home = this.home
    const cwdInfo = vfs.stat(this.cwd) ?? vfs.stat(home)
    this.cwd = cwdInfo.path
    const inTrash = this.cwd === this.trash

    // 제목
    const title = finderName(cwdInfo, { home })
    this.titleText.textContent = title
    this.titleIco.innerHTML = inTrash ? glyph('trash', 18) : iconSvg(cwdInfo, { home, cls: 'fs-svg' })

    // 버튼 상태
    const selInfo = this.sel ? vfs.stat(this.sel) : null
    const prot = selInfo ? this.#protected(selInfo.path) : true
    const set = (b, on) => {
      b.disabled = !on
    }
    set(this.btn.back, this.hi > 0)
    set(this.btn.forward, this.hi < this.hist.length - 1)
    set(this.btn.open, Boolean(selInfo))
    set(this.btn.newFolder, !inTrash && !this.cwd.startsWith('/System') && this.cwd !== '/' && this.cwd !== '/Applications')
    set(this.btn.rename, Boolean(selInfo) && !prot && !inTrash)
    set(this.btn.move, Boolean(selInfo) && !prot && !inTrash)
    set(this.btn.trash, Boolean(selInfo) && !prot && !inTrash)
    this.btn.trash.hidden = inTrash
    this.btn.move.hidden = inTrash
    this.btn.rename.hidden = inTrash
    this.btn.newFolder.hidden = inTrash
    this.btn.putBack.hidden = !inTrash
    this.btn.empty.hidden = !inTrash
    set(this.btn.putBack, Boolean(selInfo) && inTrash)
    // 단원에서 고른 도구만 보여요 (단축키는 늘 돼요)
    this.btn.quicklook.hidden = !this.tools.has('quicklook')
    this.btn.duplicate.hidden = !this.tools.has('duplicate') || inTrash
    this.btn.info.hidden = !this.tools.has('info')
    set(this.btn.quicklook, Boolean(selInfo))
    set(this.btn.duplicate, Boolean(selInfo) && !selInfo.app && !selInfo.path.startsWith('/System') && !inTrash)
    set(this.btn.info, true)

    // 사이드바
    for (const { b, path } of this.sideBtns) {
      const on = path === this.cwd
      b.classList.toggle('is-active', on)
      if (on) b.setAttribute('aria-current', 'location')
      else b.removeAttribute('aria-current')
    }

    // 항목
    let items
    if (this.cwd === '/Applications') items = listApplications(vfs)
    else if (this.cwd === '/Applications/Utilities' && vfs.exists('/System/Applications/Utilities', 'dir')) {
      const seen = new Map()
      for (const d of ['/Applications/Utilities', '/System/Applications/Utilities']) for (const it of vfs.list(d)) if (!seen.has(it.name)) seen.set(it.name, it)
      items = [...seen.values()]
    } else items = vfs.list(this.cwd, { all: true })
    if (!this.showHidden) items = items.filter((it) => !it.hidden)
    items = finderSort(items, { home })

    const sameDir = this.lastCwd === this.cwd
    const prevPaths = this.lastPaths
    const hadFocus = this.grid.contains(document.activeElement) && document.activeElement !== this.grid
    clear(this.grid)
    if (!items.length) {
      this.grid.appendChild(h('div', { class: 'fs-empty' },
        h('span', { class: 'fs-empty-ico', html: inTrash ? glyph('trash', 40) : glyph('folder', 40) }),
        h('span', {}, inTrash ? '휴지통이 비어 있어요' : '이 폴더는 비어 있어요'),
      ))
    }
    let focusIdx = -1
    items.forEach((info, i) => {
      const selected = info.path === this.sel
      if (selected) focusIdx = i
      const isNew = sameDir && !prevPaths.has(info.path)
      const item = h('div', {
        class: ['fs-item', info.type === 'dir' && !info.app ? 'is-folder' : 'is-file', info.hidden && 'is-dot', selected && 'is-selected', isNew && 'is-new'],
        role: 'option',
        tabindex: '-1',
        'aria-selected': String(selected),
        'data-path': info.path,
        'data-drop': info.type === 'dir' && !info.app ? info.path : null,
      },
      h('span', { class: 'fs-ico', html: iconSvg(info, { home, cls: 'fs-svg' }) }),
      h('span', { class: 'fs-label', title: finderName(info, { home }) }, finderLabel(finderName(info, { home }))))
      item.setAttribute('aria-label', `${finderName(info, { home })}, ${info.type === 'dir' && !info.app ? '폴더' : info.app ? '응용 프로그램' : '파일'}`)
      this.grid.appendChild(item)
    })
    const opts = [...this.grid.querySelectorAll('.fs-item')]
    const focusEl = opts[focusIdx] ?? null
    if (focusEl) focusEl.tabIndex = 0
    this.grid.tabIndex = focusEl ? -1 : 0
    if (focusIdx >= 0) opts[focusIdx].scrollIntoView?.({ block: 'nearest' })
    if (hadFocus) (focusEl ?? this.grid).focus({ preventScroll: true })
    this.lastPaths = new Set(items.map((it) => it.path))
    this.lastCwd = this.cwd

    // 경로 막대
    clear(this.pathbar)
    const crumbs = pathCrumbs(vfs, this.cwd)
    crumbs.forEach((c, i) => {
      if (i) this.pathbar.appendChild(h('span', { class: 'fs-crumb-sep', 'aria-hidden': 'true', html: svg('<path d="M9.5 6L15.5 12L9.5 18"/>', 12) }))
      const b = h('button', { class: ['fs-crumb', i === crumbs.length - 1 && 'is-here'], type: 'button', 'data-drop': c.info?.type === 'dir' ? c.path : null },
        h('span', { class: 'fs-crumb-ico', html: c.info ? (c.path === this.trash ? glyph('trash', 14) : iconSvg(c.info, { home, cls: 'fs-svg' })) : '' }),
        h('span', {}, c.label))
      b.addEventListener('click', () => this.perform({ op: 'open', path: c.path, via: 'pathbar' }))
      this.pathbar.appendChild(b)
    })
    this.#pathToEnd()
    if (typeof requestAnimationFrame === 'function') requestAnimationFrame(() => this.#pathToEnd())

    // 상태 줄
    this.statusEl.textContent = selInfo && items.some((it) => it.path === selInfo.path)
      ? `항목 ${items.length}개 중 1개 선택됨`
      : `항목 ${items.length}개`
  }

  /** 경로 막대를 끝(지금 폴더)까지 굴려요 */
  #pathToEnd() {
    const pb = this.pathbar
    if (!pb || this.destroyed) return
    const end = pb.scrollWidth - pb.clientWidth
    if (end > 0 && Math.abs(pb.scrollLeft - end) > 1) pb.scrollLeft = end
  }

  // ───────── 키보드 ─────────

  #onKey(e) {
    if (this.editing || e.defaultPrevented) return
    if (e.target.closest?.('.fs-chooser')) {
      if (e.key === 'Escape') {
        e.preventDefault()
        if (e.target.closest('.fs-info')) this.#closeInfo()
        else this.#closeChooser()
        this.focus()
      }
      return
    }
    if (e.isComposing || e.keyCode === 229) return
    const cmd = e.metaKey || e.ctrlKey
    const k = e.key
    const done = () => {
      e.preventDefault()
      e.stopPropagation()
    }
    if (cmd && e.shiftKey && (k === 'N' || k === 'n' || e.code === 'KeyN')) return done(), this.#newFolderUI()
    if (cmd && e.shiftKey && (k === '.' || k === '>')) return done(), this.perform({ op: 'showHidden' })
    if (cmd && k === 'ArrowDown') return done(), this.sel && this.perform({ op: 'open', path: this.sel })
    if (cmd && (k === 'o' || k === 'O' || e.code === 'KeyO')) return done(), this.sel && this.perform({ op: 'open', path: this.sel })
    if (cmd && k === 'ArrowUp') return done(), this.perform({ op: 'up' })
    if (cmd && k === '[') return done(), this.perform({ op: 'back' })
    if (cmd && k === ']') return done(), this.perform({ op: 'forward' })
    if (cmd && (k === 'Backspace' || k === 'Delete')) {
      done()
      if (!this.sel) return
      if (this.cwd === this.trash) return this.#alert('휴지통 안의 항목은 ‘되돌려 놓기’ 하거나 ‘비우기’로 지워요.')
      return this.perform({ op: 'trash', path: this.sel })
    }
    if (cmd && (k === 'd' || k === 'D' || e.code === 'KeyD')) return done(), this.sel && this.perform({ op: 'duplicate', path: this.sel })
    if (cmd && (k === 'i' || k === 'I' || e.code === 'KeyI')) return done(), this.perform({ op: 'info', path: this.sel ?? this.cwd })
    if (!e.target.closest?.('.fs-grid')) return
    if (k === 'Enter' && !cmd) {
      done()
      if (this.sel) this.#startRename(this.sel)
      return
    }
    if (k === ' ' && !cmd) {
      done()
      if (this.sel) this.perform({ op: 'quicklook', path: this.sel })
      return
    }
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', 'End'].includes(k) && !cmd) {
      done()
      this.#moveSel(k)
    }
  }

  #moveSel(key) {
    const opts = [...this.grid.querySelectorAll('.fs-item')]
    if (!opts.length) return
    let i = opts.findIndex((o) => o.dataset.path === this.sel)
    if (i < 0) i = key === 'End' ? opts.length - 1 : 0
    else {
      const top = opts[0].offsetTop
      const cols = Math.max(1, opts.filter((o) => o.offsetTop === top).length)
      if (key === 'ArrowLeft') i = Math.max(0, i - 1)
      else if (key === 'ArrowRight') i = Math.min(opts.length - 1, i + 1)
      else if (key === 'ArrowUp') i = i - cols >= 0 ? i - cols : i
      else if (key === 'ArrowDown') i = i + cols < opts.length ? i + cols : i
      else if (key === 'Home') i = 0
      else if (key === 'End') i = opts.length - 1
    }
    this.perform({ op: 'select', path: opts[i].dataset.path })
    this.focus()
  }

  // ───────── 새 폴더 · 이름 바꾸기 ─────────

  #newFolderUI() {
    if (this.btn.newFolder.disabled) return
    const dir = this.cwd
    const name = uniqueName(UNTITLED_FOLDER, this.#taken(dir), { dir: true })
    this.busy = true
    try {
      this.vfs.mkdir(`${dir}/${name}`)
    } catch (err) {
      this.#alert(this.#errText(err))
      return
    } finally {
      this.busy = false
    }
    this.sel = `${dir}/${name}`
    this.render()
    this.#startRename(this.sel, { isNew: true, dir, name })
  }

  #startRename(path, { isNew = false, dir = null, name = null } = {}) {
    const info = this.vfs.stat(path)
    if (!info) return
    if (!isNew && this.#protected(path)) {
      this.#alert(`'${finderName(info, { home: this.home })}' 폴더는 맥이 쓰는 특별한 폴더라서 이름을 바꿀 수 없어요.`)
      return
    }
    const item = [...this.grid.querySelectorAll('.fs-item')].find((o) => o.dataset.path === path)
    if (!item) return
    const label = item.querySelector('.fs-label')
    const input = h('input', { class: 'fs-rename', type: 'text', value: info.name, 'aria-label': '새 이름', spellcheck: 'false', autocomplete: 'off' })
    const tip = h('span', { class: 'fs-rename-tip', 'aria-hidden': 'true' }, 'return 확인 · esc 취소')
    label.replaceWith(input)
    item.appendChild(tip)
    item.classList.add('is-editing')
    this.editing = { path, input, isNew, dir, name }
    const { base } = splitName(info.name, { dir: info.type === 'dir' })
    input.focus()
    input.setSelectionRange(0, base.length)
    let finished = false
    const finish = (commit) => {
      if (finished) return
      const value = input.value.normalize('NFC').trim()
      if (commit && value && value !== info.name) {
        const bad = checkName(value) ?? (this.vfs.exists(`${dirname(path)}/${value}`) && value.toLowerCase() !== info.name.toLowerCase() ? `'${value}' 이름은 이미 사용 중이에요. 다른 이름을 골라 주세요.` : null)
        if (bad) {
          this.#alert(bad)
          input.focus()
          input.select()
          return
        }
      }
      finished = true
      this.editing = null
      if (isNew) {
        let final = name
        if (commit && value && value !== name) {
          this.busy = true
          try {
            this.vfs.move(path, `${dir}/${value}`)
            final = basename(this.vfs.canonical(`${dir}/${value}`))
          } finally {
            this.busy = false
          }
        }
        this.sel = `${dir}/${final}`
        this.render()
        this.#emit({ op: 'newFolder', in: dir, name: final })
        this.#say(`'${final}' 폴더를 만들었어요.`)
      } else if (commit && value && value !== info.name) {
        this.perform({ op: 'rename', path, to: value })
        this.#say(`이름을 '${value}'(으)로 바꿨어요.`)
      } else this.render()
      this.focus()
    }
    input.addEventListener('keydown', (e) => {
      e.stopPropagation()
      if (e.isComposing || e.keyCode === 229) return
      if (e.key === 'Enter') {
        e.preventDefault()
        finish(true)
      } else if (e.key === 'Escape') {
        e.preventDefault()
        finish(false)
      }
    })
    input.addEventListener('blur', () => setTimeout(() => finish(true), 0))
    input.addEventListener('click', (e) => e.stopPropagation())
    input.addEventListener('dblclick', (e) => e.stopPropagation())
    input.addEventListener('pointerdown', (e) => e.stopPropagation())
  }

  // ───────── 옮길 곳 고르기 (끌기 대신) ─────────

  #openChooser() {
    const src = this.sel
    const info = src && this.vfs.stat(src)
    if (!info) return
    clear(this.chooser)
    const list = h('ul', { class: 'fs-ch-list', role: 'list' })
    const add = (path, depth, label) => {
      const dInfo = this.vfs.stat(path)
      if (!dInfo) return
      const disabled = path === dirname(src) || path === src || path.startsWith(src + '/')
      const b = h('button', { class: 'fs-ch-item', type: 'button', disabled, style: `--d:${depth}` },
        h('span', { class: 'fs-ch-ico', html: iconSvg(dInfo, { home: this.home, cls: 'fs-svg' }) }),
        h('span', { class: 'fs-ch-name' }, label ?? finderName(dInfo, { home: this.home })),
        path === dirname(src) ? h('span', { class: 'fs-ch-here' }, '지금 있는 곳') : null)
      b.addEventListener('click', () => {
        this.#closeChooser()
        this.perform({ op: 'move', path: src, to: path })
        this.focus()
      })
      list.appendChild(h('li', {}, b))
    }
    add(this.home, 0, `${this.vfs.username ?? basename(this.home)} (홈 폴더)`)
    const walk = (dir, depth) => {
      if (depth > 4) return
      for (const it of finderSort(this.vfs.list(dir), { home: this.home })) {
        if (it.type !== 'dir' || it.hidden || it.app) continue
        add(it.path, depth)
        walk(it.path, depth + 1)
      }
    }
    walk(this.home, 1)
    const cancel = h('button', { class: 'btn btn-sm', type: 'button' }, '취소')
    cancel.addEventListener('click', () => {
      this.#closeChooser()
      this.focus()
    })
    this.chooser.append(
      h('div', { class: 'fs-ch-sheet', role: 'dialog', 'aria-label': '옮길 곳 고르기' },
        h('p', { class: 'fs-ch-title' }, '‘', h('b', {}, finderName(info, { home: this.home })), '’ 항목을 어디로 옮길까요?'),
        list,
        h('div', { class: 'fs-ch-foot' }, cancel),
      ),
    )
    this.chooser.hidden = false
    ;(list.querySelector('button:not([disabled])') ?? cancel).focus()
  }

  #closeChooser() {
    this.chooser.hidden = true
    clear(this.chooser)
  }

  // ───────── 끌어서 놓기 ─────────

  #pointerDown(e) {
    if (e.button !== 0 || this.editing) return
    const item = e.target.closest('.fs-item')
    if (!item) return
    this.dragged = false
    this.drag = { x: e.clientX, y: e.clientY, path: item.dataset.path, item, started: false, id: e.pointerId }
    const move = (ev) => this.#pointerMove(ev)
    const up = (ev) => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
      this.#endDrag(ev.type === 'pointerup' ? ev : null)
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    window.addEventListener('pointercancel', up)
    this.drag.cleanup = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      window.removeEventListener('pointercancel', up)
    }
  }

  #pointerMove(e) {
    const d = this.drag
    if (!d) return
    if (!d.started) {
      if (Math.hypot(e.clientX - d.x, e.clientY - d.y) < 6) return
      const info = this.vfs.stat(d.path)
      if (!info || this.#protected(d.path)) {
        this.drag = null
        d.cleanup()
        if (info) this.#alert(`'${finderName(info, { home: this.home })}' 폴더는 맥이 쓰는 특별한 폴더라서 옮길 수 없어요.`)
        return
      }
      d.started = true
      if (this.sel !== d.path) this.perform({ op: 'select', path: d.path })
      d.ghost = h('div', { class: 'fs-ghost', 'aria-hidden': 'true' },
        h('span', { class: 'fs-ico', html: iconSvg(info, { home: this.home, cls: 'fs-svg' }) }),
        h('span', { class: 'fs-label' }, finderLabel(finderName(info, { home: this.home }))))
      document.body.appendChild(d.ghost)
      this.el.classList.add('is-dragging')
      const src = [...this.grid.querySelectorAll('.fs-item')].find((o) => o.dataset.path === d.path)
      src?.classList.add('is-drag-src')
      d.src = src
    }
    e.preventDefault()
    d.ghost.style.translate = `${e.clientX - 40}px ${e.clientY - 34}px`
    // option(⌥)을 누르고 끌면 복사: 맥처럼 초록 + 표시를 붙여요
    if (Boolean(e.altKey) !== Boolean(d.copying)) {
      d.copying = Boolean(e.altKey)
      d.badge ??= h('span', { 'aria-hidden': 'true', style: 'position:absolute;top:2px;right:8px;display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#28C840;color:#fff;font:800 17px/1 var(--font);box-shadow:0 0 0 2px #fff' }, '+')
      if (d.copying) d.ghost.appendChild(d.badge)
      else d.badge.remove()
    }
    const under = document.elementFromPoint(e.clientX, e.clientY)
    const target = under?.closest?.('[data-drop]')
    const ok = target && this.el.contains(target) && target.dataset.drop !== d.path && !target.dataset.drop.startsWith(d.path + '/') && target.dataset.drop !== dirname(d.path)
    const next = ok ? target : null
    if (d.target !== next) {
      d.target?.classList.remove('is-drop')
      next?.classList.add('is-drop')
      d.target = next
    }
  }

  #endDrag(e) {
    const d = this.drag
    if (!d) return
    this.drag = null
    d.cleanup?.()
    if (!d.started) return
    this.dragged = true
    setTimeout(() => {
      this.dragged = false
    }, 0)
    d.ghost?.remove()
    d.src?.classList.remove('is-drag-src')
    this.el.classList.remove('is-dragging')
    d.target?.classList.remove('is-drop')
    if (e && d.target) {
      const to = d.target.dataset.drop
      const copy = Boolean(e.altKey) && to !== this.trash
      const r = to === this.trash
        ? this.perform({ op: 'trash', path: d.path })
        : copy ? this.perform({ op: 'copy', path: d.path, to }) : this.perform({ op: 'move', path: d.path, to })
      if (r.ok) this.#say(to === this.trash ? '휴지통으로 옮겼어요.' : copy ? '복사했어요.' : '옮겼어요.')
    }
  }

  // ───────── 알림 ─────────

  #alert(text) {
    clearTimeout(this.alertTimer)
    clear(this.alertBox)
    const close = h('button', { class: 'fs-alert-x', type: 'button', 'aria-label': '알림 닫기', html: TB.close })
    close.addEventListener('click', () => {
      this.alertBox.hidden = true
      this.focus()
    })
    this.alertBox.append(h('span', { class: 'fs-alert-ico', 'aria-hidden': 'true' }, '⚠️'), h('span', { class: 'fs-alert-text' }, text), close)
    this.alertBox.hidden = false
    this.alertBox.classList.remove('is-in')
    void this.alertBox.offsetWidth
    this.alertBox.classList.add('is-in')
    this.alertTimer = setTimeout(() => {
      this.alertBox.hidden = true
    }, 5200)
  }

  #say(text) {
    this.live.textContent = ''
    setTimeout(() => {
      this.live.textContent = text
    }, 30)
  }
}

export default FinderSim

