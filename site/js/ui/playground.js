// 놀이터 (#/playground): 마음껏 명령을 쳐 보는 큰 터미널 + 나무 그림 + 명령 모음.
//   renderPlayground(container, env) → 정리 함수
// - 프리셋(홈 폴더, 학교, 보물찾기, 쿠키 미스터리, 어지러운 데스크탑, 빈 프로젝트)마다 따로 저장해요.
// - 놀이터 파일은 localStorage('learn-macbook.playground.v1')에 남아서 새로 고침해도 그대로예요.
//   '처음 상태로'를 누르면 지금 프리셋만 처음으로 돌아가요.

import { h, clear } from '../core/dom.js'
import { createVfs, PRESETS, PRESET_INFO } from '../terminal/presets.js'
import { VFS } from '../terminal/vfs.js'
import { Shell } from '../terminal/shell.js'
import { TermView } from '../widgets/term-view.js'
import { FsView, tildeOf } from '../widgets/fs-view.js'
import { closeAllWindows } from '../widgets/popup-window.js'
import { detectStickers, giveStickers } from './steps/terminal.js'

export const PLAYGROUND_KEY = 'learn-macbook.playground.v1'

const RESET_SVG = '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v4.2h4.2" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>'

const CHOICES = [
  { id: 'home-basic', label: '홈 폴더', emoji: '🏠' },
  { id: 'school', label: '학교', emoji: '🏫' },
  { id: 'treasure', label: '보물찾기', emoji: '🏝️' },
  { id: 'cookie-mystery', label: '쿠키 미스터리', emoji: '🍪' },
  { id: 'home-messy', label: '어지러운 데스크탑', emoji: '🌀' },
  { id: 'empty-project', label: '빈 프로젝트', emoji: '📦' },
]

const CHEATS = [
  { title: '👀 둘러보기', cmds: [
    ['pwd', '지금 어디인지 보기'],
    ['ls', '폴더 안에 뭐가 있는지 보기'],
    ['ls -a', '숨김 파일까지 보기'],
    ['ls -l', '자세히 보기'],
    ['cd Desktop', '폴더로 들어가기'],
    ['cd ..', '부모 폴더로 나가기'],
    ['cd ~', '홈 폴더로 돌아가기'],
  ] },
  { title: '✏️ 만들기', cmds: [
    ['mkdir 탐험대', '새 폴더 만들기'],
    ['touch 메모.txt', '빈 파일 만들기'],
    ['echo 안녕 > 인사.txt', '글을 파일에 쓰기'],
    ['echo 또 안녕 >> 인사.txt', '파일 끝에 덧붙이기'],
  ] },
  { title: '📖 읽기 · 찾기', cmds: [
    ['cat 인사.txt', '파일 내용 보기'],
    ['head -n 3 파일', '앞 3줄만 보기'],
    ['grep 쿠키 파일', '글자가 든 줄 찾기'],
    ['wc -l 파일', '몇 줄인지 세기'],
  ] },
  { title: '📦 옮기기 · 복사 · 지우기', cmds: [
    ['cp 인사.txt 복사본.txt', '복사하기'],
    ['mv 복사본.txt 탐험대', '폴더로 옮기기'],
    ['mv 옛이름 새이름', '이름 바꾸기'],
    ['rm 메모.txt', '파일 지우기 (휴지통 없이!)'],
    ['rmdir 빈폴더', '빈 폴더 지우기'],
  ] },
  { title: '✨ 재미있는 것', cmds: [
    ['open .', '지금 폴더를 Finder로 열기'],
    ['say 안녕하세요', '맥이 소리 내어 읽기'],
    ['cal', '이번 달 달력'],
    ['date', '지금 날짜와 시각'],
    ['history', '지금까지 친 명령'],
    ['clear', '화면 지우기'],
  ] },
]

function load(storage) {
  try {
    const raw = storage?.getItem(PLAYGROUND_KEY)
    const data = raw ? JSON.parse(raw) : null
    if (data && typeof data === 'object' && data.version === 1 && data.saves && typeof data.saves === 'object') return data
  } catch {
    /* 깨졌으면 새로 */
  }
  return { version: 1, current: 'home-basic', saves: {} }
}

function storageOrNull() {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function renderPlayground(container, env = {}) {
  const storage = storageOrNull()
  const username = env.store?.profile?.username || 'me'
  const data = load(storage)
  if (!PRESETS[data.current]) data.current = 'home-basic'

  let vfs = null
  let shell = null
  let saveTimer = 0
  let offChange = null
  let prev = null

  // ───────── 상태 만들기 / 저장 ─────────
  function build(presetId, { fresh = false } = {}) {
    const save = fresh ? null : data.saves[presetId]
    let v = null
    if (save?.vfs) {
      try {
        v = VFS.fromJSON(save.vfs)
        if (v.username !== username) v = null // 이름이 바뀌었으면 새로
      } catch {
        v = null
      }
    }
    if (!v) v = createVfs(presetId, { username })
    const start = save?.cwd ?? PRESET_INFO[presetId]?.start ?? '~'
    const sh = new Shell({ vfs: v, username })
    try {
      const abs = v.canonical(v.resolve(start))
      sh.cwd = v.exists(abs, 'dir') ? abs : v.home
    } catch {
      sh.cwd = v.home
    }
    if (Array.isArray(save?.history)) sh.history.push(...save.history.slice(-200))
    return { v, sh }
  }

  function persist() {
    clearTimeout(saveTimer)
    saveTimer = setTimeout(saveNow, 250)
  }
  function saveNow() {
    clearTimeout(saveTimer)
    if (!storage || !vfs) return
    data.saves[data.current] = { vfs: vfs.toJSON(), cwd: shell.cwd, history: shell.history.slice(-200), at: Date.now() }
    try {
      storage.setItem(PLAYGROUND_KEY, JSON.stringify(data))
      savedNote.textContent = '✓ 자동 저장됨'
    } catch {
      savedNote.textContent = '저장 공간이 꽉 찼어요'
    }
  }

  // ───────── 화면 ─────────
  const presetBtns = CHOICES.map((c) => {
    const b = h('button', { class: 'pg-preset', type: 'button', 'aria-pressed': 'false', title: PRESET_INFO[c.id]?.about ?? '' },
      h('span', { 'aria-hidden': 'true' }, c.emoji), c.label)
    b.addEventListener('click', () => switchTo(c.id))
    return b
  })
  const resetBtn = h('button', { class: 'btn btn-sm btn-danger', type: 'button', title: '지금 세계를 처음 모습으로 되돌려요' }, h('span', { class: 'pg-ico', 'aria-hidden': 'true', html: RESET_SVG }), '처음 상태로')
  const savedNote = h('span', { class: 'pg-saved', role: 'status' })
  const termHost = h('div', { class: 'pg-term' })
  const treeBody = h('div', { class: 'pg-tree-body' })
  const cheatBody = h('div', { class: 'pg-cheat-body' },
    h('p', { class: 'pg-cheat-tip' }, '명령을 누르면 터미널 입력 줄에 들어가요. 고친 다음 return 키를 눌러요.'),
  )
  for (const g of CHEATS) {
    const list = h('div', { class: 'pg-cmds' })
    for (const [cmd, what] of g.cmds) {
      const b = h('button', { class: 'pg-cmd', type: 'button', title: '눌러서 터미널에 넣기' }, h('code', {}, cmd), h('span', {}, what))
      b.addEventListener('click', () => {
        term.input.value = cmd
        term.focus()
        const n = cmd.length
        term.input.setSelectionRange(n, n)
        term.input.dispatchEvent(new Event('input'))
      })
      list.appendChild(b)
    }
    cheatBody.appendChild(h('div', { class: 'pg-group' }, h('h3', {}, g.title), list))
  }

  // 오른쪽: [나무 그림 | 명령 모음] 탭
  const tabs = [
    { id: 'tree', label: '나무 그림', emoji: '🌳', panel: treeBody },
    { id: 'cheat', label: '명령 모음', emoji: '📋', panel: cheatBody },
  ]
  const tabBtns = tabs.map((t, i) => {
    t.panel.id = `pg-panel-${t.id}`
    t.panel.setAttribute('role', 'tabpanel')
    t.panel.setAttribute('aria-labelledby', `pg-tab-${t.id}`)
    const b = h('button', { class: 'pg-tab', type: 'button', role: 'tab', id: `pg-tab-${t.id}`, 'aria-controls': t.panel.id, 'aria-selected': String(i === 0), tabindex: i === 0 ? '0' : '-1' },
      h('span', { 'aria-hidden': 'true' }, t.emoji), t.label)
    b.addEventListener('click', () => selectTab(i))
    b.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
      e.preventDefault()
      const j = (i + (e.key === 'ArrowRight' ? 1 : -1) + tabs.length) % tabs.length
      selectTab(j)
      tabBtns[j].focus()
    })
    return b
  })
  function selectTab(i) {
    tabs.forEach((t, j) => {
      tabBtns[j].setAttribute('aria-selected', String(i === j))
      tabBtns[j].tabIndex = i === j ? 0 : -1
      t.panel.hidden = i !== j
    })
    toolsHost.hidden = tabs[i].id !== 'tree'
    if (tabs[i].id === 'tree') fs?.refresh()
  }
  cheatBody.hidden = true
  const toolsHost = h('span', { class: 'pg-tools' })
  const side = h('section', { class: 'pg-side card' },
    h('div', { class: 'pg-tabs' }, h('div', { class: 'pg-tablist', role: 'tablist', 'aria-label': '놀이터 도우미' }, tabBtns), toolsHost),
    treeBody,
    cheatBody,
  )

  const page = h('section', { class: 'pg' },
    h('header', { class: 'pg-head' },
      h('div', {},
        h('h1', {}, h('span', { 'aria-hidden': 'true' }, '🖥️'), '터미널 놀이터'),
        h('p', { class: 'lead' }, '마음껏 명령을 쳐 보세요. 여기서는 무엇을 지워도 진짜 맥은 안전해요.'),
      ),
    ),
    h('div', { class: 'pg-bar' },
      h('div', { class: 'pg-presets', role: 'group', 'aria-label': '연습 세계 고르기' }, presetBtns),
      h('span', { class: 'spacer' }),
      savedNote,
      resetBtn,
    ),
    h('div', { class: 'pg-grid' }, termHost, side),
  )
  container.appendChild(page)

  // ───────── 터미널 · 그림 ─────────
  ;({ v: vfs, sh: shell } = build(data.current))
  let fs = null
  const term = new TermView(termHost, {
    shell,
    autofocus: true,
    onCommand: (result) => {
      fs?.refresh()
      giveStickers(env.store, detectStickers(result, prev))
      prev = result
      persist()
    },
  })
  fs = new FsView(treeBody, { vfs, root: '~', getCwd: () => shell.cwd, mode: 'tree', toolsHost })
  offChange = vfs.on('change', persist)

  function markPreset() {
    for (const [i, c] of CHOICES.entries()) presetBtns[i].setAttribute('aria-pressed', String(c.id === data.current))
  }
  markPreset()

  function swapIn(next) {
    offChange?.()
    vfs = next.v
    shell = next.sh
    prev = null
    closeAllWindows()
    term.reset(shell)
    fs.setVfs(vfs)
    offChange = vfs.on('change', persist)
    term.focus()
  }

  function switchTo(id) {
    if (id === data.current) {
      term.focus()
      return
    }
    saveNow()
    data.current = id
    markPreset()
    swapIn(build(id))
    saveNow()
    const info = PRESET_INFO[id]
    env.layout?.toast?.({ emoji: CHOICES.find((c) => c.id === id)?.emoji ?? '🖥️', title: info?.title ?? '새 세계', text: `시작 위치: ${tildeOf(vfs.home, shell.cwd)}`, tone: 'info', timeout: 2600 })
  }

  resetBtn.addEventListener('click', () => {
    delete data.saves[data.current]
    swapIn(build(data.current, { fresh: true }))
    saveNow()
    savedNote.textContent = '처음 상태로 돌아갔어요'
  })

  const onUnload = () => saveNow()
  window.addEventListener('pagehide', onUnload)

  return () => {
    saveNow()
    window.removeEventListener('pagehide', onUnload)
    offChange?.()
    closeAllWindows()
    term.destroy()
    fs.destroy()
    clear(container)
  }
}

export default renderPlayground
