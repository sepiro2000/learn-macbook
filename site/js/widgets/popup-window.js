// 맥 창 모양 팝업: 터미널의 open 명령이나 Finder에서 파일을 열 때 떠요.
//
//   const win = openWindow({ kind:'text'|'browser'|'finder'|'image'|'app'|'url', title, vfs, path, art, name, url, select, foot })
//   win.close()
//   foot: 창 아래 안내 한 줄을 바꿔요(예: '훑어보기로 열었어요.'). 창 요소의 종류 클래스는 'pw-kind-<kind>' 예요
//         (안쪽 칸 클래스 .pw-image · .pw-url 과 겹치지 않게).
//   closeAllWindows()
//   openRequestFor(vfs, info) → { kind, path, … }   (Finder 더블클릭처럼 '기본 앱'을 골라요)
//
// - 제목 막대를 끌어서 옮겨요. 빨간 점, 오른쪽 '닫기 esc' 버튼, esc 키, 창 밖(어두운 곳) 누르기로 닫아요. 창 안에서만 Tab이 돌아요(포커스 가두기).
//   닫으면 열기 전에 포커스가 있던 곳(보통 터미널 입력 줄)으로 돌아가요.
// - text: 텍스트 편집기처럼 읽기 전용 / browser: Safari 모양 + sandbox 페이지로 HTML 실행
//   image: 그림 / finder: 작은 Finder 그림 / app: "실제 맥이라면 ○○ 앱이 열려요" / url: 주소만 보여 줘요(이동 안 함)
// - 파일 이름과 내용은 아이가 만든 것일 수 있어서 늘 textContent로 넣어요.

import { h, clear } from '../core/dom.js'
import { art, hasArt } from '../art/index.js'
import { appIcon, appKindFor, fileIcon } from '../art/kit.js'
import { APPLICATIONS, basename, extname } from '../terminal/vfs.js'
import { FsView, finderName, iconSvg, tildeOf } from './fs-view.js'

const CLOSE_GLYPH = '<svg viewBox="0 0 12 12" aria-hidden="true"><path d="M3.5 3.5l5 5M8.5 3.5l-5 5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></svg>'

const SIZE = {
  text: [580, 440],
  browser: [760, 540],
  image: [560, 470],
  finder: [640, 440],
  app: [440, 0],
  url: [480, 0],
}

/** 앱 영어 이름 → Finder 한국어 이름 (모르면 그대로) */
export function appKorean(name) {
  const n = String(name ?? '').replace(/\.app$/i, '')
  for (const [path, localized] of APPLICATIONS) {
    if (basename(path).replace(/\.app$/, '') === n) return localized
  }
  const extra = { 'Archive Utility': '압축 해제 유틸리티', Finder: 'Finder' }
  return extra[n] ?? n
}

/** Finder에서 두 번 눌렀을 때 열릴 창 종류를 골라요 */
export function openRequestFor(vfs, info) {
  if (!info) return null
  if (info.type === 'dir') {
    if (info.app) return { kind: 'app', name: info.name.replace(/\.app$/, ''), path: info.path }
    return { kind: 'finder', path: info.path }
  }
  const ext = extname(info.name)
  if (ext === 'html' || ext === 'htm') return { kind: 'browser', path: info.path, app: 'Safari' }
  if (info.art || ['png', 'jpg', 'jpeg', 'gif', 'pdf', 'heic'].includes(ext)) return { kind: 'image', path: info.path, art: info.art, app: 'Preview' }
  if (ext === 'mp3' || ext === 'm4a' || ext === 'wav') return { kind: 'app', name: 'Music', path: info.path }
  if (ext === 'mp4' || ext === 'mov') return { kind: 'app', name: 'QuickTime Player', path: info.path }
  if (ext === 'zip') return { kind: 'app', name: 'Archive Utility', path: info.path }
  if (info.exec) return { kind: 'app', name: 'Terminal', path: info.path }
  return { kind: 'text', path: info.path, app: 'TextEdit' }
}

// ───────────────────────── 창 층(layer) ─────────────────────────

const open = []
let layer = null
let zTop = 10
let keyBound = false

function ensureLayer() {
  if (layer && document.body.contains(layer)) return layer
  layer = h('div', { class: 'pw-layer' }, h('div', { class: 'pw-backdrop' }))
  layer.firstChild.addEventListener('pointerdown', (e) => {
    if (e.target === layer.firstChild) open[open.length - 1]?.close()
  })
  document.body.appendChild(layer)
  if (!keyBound) {
    document.addEventListener('keydown', onKey, true)
    keyBound = true
  }
  return layer
}

function onKey(e) {
  const top = open[open.length - 1]
  if (!top) return
  if (e.key === 'Escape' && !e.isComposing) {
    e.preventDefault()
    e.stopPropagation()
    top.close()
    return
  }
  if (e.key === 'Tab') {
    const items = focusables(top.el)
    if (!items.length) {
      e.preventDefault()
      top.el.focus()
      return
    }
    const first = items[0]
    const last = items[items.length - 1]
    const active = document.activeElement
    if (!top.el.contains(active)) {
      e.preventDefault()
      first.focus()
    } else if (e.shiftKey && active === first) {
      e.preventDefault()
      last.focus()
    } else if (!e.shiftKey && active === last) {
      e.preventDefault()
      first.focus()
    }
  }
}

function focusables(root) {
  return [...root.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), textarea:not([disabled]), iframe, [tabindex]:not([tabindex="-1"])')]
    .filter((el) => !el.hidden && el.offsetParent !== null)
}

export function closeAllWindows() {
  for (const w of [...open].reverse()) w.close()
}

// ───────────────────────── openWindow ─────────────────────────

let uid = 0

/**
 * @param {{ kind: string, title?: string, vfs?: object, path?: string, art?: string, name?: string, url?: string,
 *           select?: string, app?: string, html?: string }} req
 * @returns {{ el: HTMLElement, close: () => void }}
 */
export function openWindow(req = {}) {
  const kind = SIZE[req.kind] ? req.kind : 'text'
  const vfs = req.vfs
  const id = `pw-${++uid}`
  const restore = document.activeElement
  const host = ensureLayer()
  const info = vfs && req.path ? vfs.stat(req.path) : null
  const fileName = info?.name ?? (req.path ? basename(req.path) : '')

  let title = req.title
  if (!title) {
    if (kind === 'finder') title = info ? finderName(info, { home: vfs.home }) : 'Finder'
    else if (kind === 'app') title = appKorean(req.name)
    else if (kind === 'url') title = 'Safari'
    else title = fileName || '제목 없음'
  }

  const cleanups = []
  const closeBtn = h('button', { class: 'pw-light pw-close', type: 'button', 'aria-label': '창 닫기', title: '닫기 (esc)', html: CLOSE_GLYPH })
  // 아이에게는 작은 빨간 점만으로는 잘 안 보여요: 오른쪽 끝에 글자로 된 닫기 버튼도 둬요 (연습장에만 있어요)
  const doneBtn = h('button', { class: 'pw-done', type: 'button', title: 'esc 키로도 닫혀요' }, '닫기', h('kbd', { 'aria-hidden': 'true' }, 'esc'))
  const bar = h('div', { class: 'pw-bar' },
    h('span', { class: 'pw-lights' }, closeBtn, h('span', { class: 'pw-light pw-min', 'aria-hidden': 'true' }), h('span', { class: 'pw-light pw-max', 'aria-hidden': 'true' })),
    h('span', { class: 'pw-title', id: `${id}-t` }, kind === 'text' || kind === 'image' ? h('span', { class: 'pw-title-ico', html: info ? iconSvg(info, { home: vfs?.home }) : '' }) : null, h('span', {}, title)),
    doneBtn,
  )
  const content = h('div', { class: 'pw-content' })
  // 종류 클래스는 pw-kind-* 예요. 'pw-image' 처럼 쓰면 안쪽 그림 칸의 .pw-image 규칙이 창 전체에 걸려서 창이 깨져요.
  const win = h('div', { class: ['pw-win', `pw-kind-${kind}`], role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': `${id}-t`, tabindex: '-1' }, bar, content)

  // 내용
  if (kind === 'text') buildText(content, { vfs, info, req })
  else if (kind === 'browser') buildBrowser(content, bar, { vfs, info, req, cleanups })
  else if (kind === 'image') buildImage(content, { info, req, fileName })
  else if (kind === 'finder') buildFinder(content, { vfs, info, req, cleanups })
  else if (kind === 'app') buildApp(content, { req, fileName })
  else if (kind === 'url') buildUrl(content, { req })
  if (typeof req.foot === 'string' && req.foot) {
    const foot = content.querySelector('.pw-foot')
    if (foot) foot.textContent = req.foot
    else content.appendChild(h('p', { class: 'pw-foot' }, req.foot))
  }

  // 자리: 가운데 + 열린 창마다 조금씩 비켜서
  const [w0, h0] = SIZE[kind]
  const vw = window.innerWidth
  const vh = window.innerHeight
  const w = Math.min(w0, vw - 24)
  win.style.width = `${w}px`
  if (h0) win.style.height = `${Math.min(h0, vh - 40)}px`
  const offset = (open.length % 5) * 26
  host.appendChild(win)
  const rect = win.getBoundingClientRect()
  let left = Math.max(12, Math.round((vw - rect.width) / 2) + offset)
  let top = Math.max(12, Math.round((vh - rect.height) / 2.4) + offset)
  win.style.left = `${left}px`
  win.style.top = `${top}px`
  win.style.zIndex = String(++zTop)
  host.classList.add('is-open')

  // 끌기
  bar.addEventListener('pointerdown', (e) => {
    if (e.button !== 0 || e.target.closest('button, input, a')) return
    e.preventDefault()
    const sx = e.clientX
    const sy = e.clientY
    const ox = left
    const oy = top
    win.style.zIndex = String(++zTop)
    bar.setPointerCapture?.(e.pointerId)
    win.classList.add('is-dragging')
    const move = (ev) => {
      left = Math.min(Math.max(ev.clientX - sx + ox, 40 - win.offsetWidth), window.innerWidth - 60)
      top = Math.min(Math.max(ev.clientY - sy + oy, 0), window.innerHeight - 40)
      win.style.left = `${left}px`
      win.style.top = `${top}px`
    }
    const up = () => {
      win.classList.remove('is-dragging')
      bar.removeEventListener('pointermove', move)
      bar.removeEventListener('pointerup', up)
      bar.removeEventListener('pointercancel', up)
    }
    bar.addEventListener('pointermove', move)
    bar.addEventListener('pointerup', up)
    bar.addEventListener('pointercancel', up)
  })
  win.addEventListener('pointerdown', () => {
    win.style.zIndex = String(++zTop)
  })

  let closed = false
  const handle = {
    el: win,
    close() {
      if (closed) return
      closed = true
      for (const fn of cleanups) {
        try {
          fn()
        } catch {
          /* 무시 */
        }
      }
      const i = open.indexOf(handle)
      if (i >= 0) open.splice(i, 1)
      win.classList.add('is-closing')
      const done = () => {
        win.remove()
        if (!open.length && layer) layer.classList.remove('is-open')
      }
      if (document.documentElement.classList.contains('reduced-motion')) done()
      else setTimeout(done, 160)
      if (!open.length) layer?.classList.remove('is-open')
      // 닫히는 동안(0.16초)에도 뒤의 '다음' 버튼 같은 것을 바로 누를 수 있게 해요
      win.style.pointerEvents = 'none'
      const back = open[open.length - 1]
      if (back) back.el.focus({ preventScroll: true })
      else if (restore && typeof restore.focus === 'function' && document.contains(restore)) restore.focus({ preventScroll: true })
    },
  }
  closeBtn.addEventListener('click', () => handle.close())
  doneBtn.addEventListener('click', () => handle.close())
  open.push(handle)
  requestAnimationFrame(() => {
    const target = win.querySelector('[data-autofocus]') ?? closeBtn
    target.focus({ preventScroll: true })
  })
  return handle
}

// ───────────────────────── 종류별 내용 ─────────────────────────

function buildText(content, { vfs, info }) {
  content.classList.add('pw-doc')
  if (!info) {
    content.appendChild(h('p', { class: 'pw-empty' }, '파일을 찾지 못했어요.'))
    return
  }
  if (info.type === 'dir') {
    content.appendChild(h('p', { class: 'pw-empty' }, '폴더는 글로 볼 수 없어요.'))
    return
  }
  if (info.binary) {
    content.appendChild(h('div', { class: 'pw-binary' },
      h('div', { class: 'pw-binary-ico', html: iconSvg(info, { home: vfs.home }) }),
      h('p', {}, '이 파일은 글자가 아니라 그림·소리 같은 데이터라서 텍스트 편집기로 읽을 수 없어요.'),
    ))
    return
  }
  const text = vfs.read(info.path)
  const page = h('pre', { class: 'pw-page', tabindex: '0', 'data-autofocus': '', 'aria-label': `${info.name} 내용` })
  page.textContent = text || ''
  if (!text) page.appendChild(h('span', { class: 'pw-placeholder' }, '(빈 파일이에요)'))
  content.appendChild(page)
  // '미리보기'는 그림을 여는 앱 이름(Preview)과 헷갈려서 쓰지 않아요 (finder-sim 과 같은 말)
  content.appendChild(h('p', { class: 'pw-foot' }, '텍스트 편집기로 열었어요. 연습장이라 고칠 수는 없어요.'))
}

function sandboxUrl() {
  try {
    return new URL('sandbox/frame.html', document.baseURI).href
  } catch {
    return 'sandbox/frame.html'
  }
}

/** sandbox 페이지에 HTML을 그려요. → 정리 함수 */
export function renderInSandbox(frame, html, { onMessage } = {}) {
  const listener = (e) => {
    if (e.source !== frame.contentWindow) return
    const data = e.data
    if (!data || typeof data !== 'object') return
    if (data.type === 'ready') frame.contentWindow.postMessage({ type: 'render', html }, '*')
    onMessage?.(data)
  }
  window.addEventListener('message', listener)
  frame.src = sandboxUrl() + '?r=' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6)
  return () => window.removeEventListener('message', listener)
}

function buildBrowser(content, bar, { vfs, info, req, cleanups }) {
  const url = info ? `file://${encodeURI(info.path)}` : 'file:///'
  const field = h('div', { class: 'pw-address', title: url },
    h('span', { class: 'pw-address-ico', 'aria-hidden': 'true' }, '📄'),
    h('span', { class: 'pw-address-text' }, info ? `file://${info.path}` : '주소 없음'),
  )
  const nav = h('span', { class: 'pw-nav', 'aria-hidden': 'true' }, h('span', {}, '‹'), h('span', {}, '›'))
  const titleEl = bar.querySelector('.pw-title')
  bar.classList.add('is-safari')
  bar.insertBefore(nav, titleEl)
  titleEl.classList.add('pw-safari-title')
  clear(titleEl)
  titleEl.append(h('span', { class: 'sr-only' }, `Safari: ${info?.name ?? ''}`), field)
  content.classList.add('pw-web')
  if (!info || info.type !== 'file') {
    content.appendChild(h('p', { class: 'pw-empty' }, '페이지를 찾지 못했어요.'))
    return
  }
  const html = req.html ?? vfs.read(info.path)
  const frame = h('iframe', { class: 'pw-frame', sandbox: 'allow-scripts', title: `${info.name} 미리보기`, referrerpolicy: 'no-referrer' })
  content.appendChild(frame)
  cleanups.push(renderInSandbox(frame, html))
  content.appendChild(h('p', { class: 'pw-foot' }, `${tildeOf(vfs.home, info.path)} 파일을 Safari가 웹페이지로 그렸어요.`))
}

function buildImage(content, { info, req, fileName }) {
  content.classList.add('pw-viewer')
  const name = req.art ?? info?.art
  let svg = ''
  if (name && hasArt(name)) svg = art(name)
  if (!svg) {
    svg = `<svg viewBox="-70 -70 140 140" aria-hidden="true">${fileIcon({ x: 0, y: -6, size: 110, ext: extname(fileName) || 'png' })}</svg>`
  }
  content.appendChild(h('div', { class: 'pw-image', role: 'img', 'aria-label': `${fileName} 그림`, html: svg }))
  content.appendChild(h('p', { class: 'pw-foot' }, `${appKorean(req.app ?? 'Preview')}로 열었어요.`))
}

function buildFinder(content, { vfs, info, req, cleanups }) {
  content.classList.add('pw-finder-body')
  if (!info) {
    content.appendChild(h('p', { class: 'pw-empty' }, '폴더를 찾지 못했어요.'))
    return
  }
  const view = new FsView(content, { vfs, root: info.path, getCwd: () => info.path, mode: 'finder', toolbar: false, select: req.select })
  cleanups.push(() => view.destroy())
}

function buildApp(content, { req, fileName }) {
  content.classList.add('pw-app-card')
  const ko = appKorean(req.name)
  let kind = appKindFor(req.name)
  if (kind === 'generic') kind = appKindFor(ko)
  content.appendChild(h('div', { class: 'pw-app-ico', html: `<svg viewBox="-60 -60 120 120" aria-hidden="true">${appIcon({ x: 0, y: -2, size: 100, kind })}</svg>` }))
  content.appendChild(h('p', { class: 'pw-app-lead' }, '실제 맥이라면 ', h('b', {}, ko), ' 앱이 열려요.'))
  if (fileName) content.appendChild(h('p', { class: 'pw-app-sub' }, h('span', {}, `‘${fileName}’ 파일을 `), h('b', {}, ko), h('span', {}, '(으)로 여는 거예요.')))
  else content.appendChild(h('p', { class: 'pw-app-sub' }, '이 연습장에서는 앱을 진짜로 실행하지는 않아요.'))
  const ok = h('button', { class: 'btn btn-primary btn-sm', type: 'button', 'data-autofocus': '' }, '알겠어요')
  ok.addEventListener('click', () => content.closest('.pw-win')?.querySelector('.pw-close')?.click())
  content.appendChild(ok)
}

function buildUrl(content, { req }) {
  content.classList.add('pw-app-card')
  content.appendChild(h('div', { class: 'pw-app-ico', html: `<svg viewBox="-60 -60 120 120" aria-hidden="true">${appIcon({ x: 0, y: -2, size: 100, kind: 'safari' })}</svg>` }))
  content.appendChild(h('p', { class: 'pw-app-lead' }, '실제 맥에서는 ', h('b', {}, 'Safari'), '가 이 주소를 열어요.'))
  content.appendChild(h('code', { class: 'pw-url' }, String(req.url ?? '')))
  content.appendChild(h('p', { class: 'pw-app-sub' }, '이 연습장은 인터넷에 나가지 않아요. 안전하게 주소만 보여 줘요.'))
  const ok = h('button', { class: 'btn btn-primary btn-sm', type: 'button', 'data-autofocus': '' }, '알겠어요')
  ok.addEventListener('click', () => content.closest('.pw-win')?.querySelector('.pw-close')?.click())
  content.appendChild(ok)
}

export default openWindow
