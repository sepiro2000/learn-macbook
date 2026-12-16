// 터미널 연습실 (#/playground): 마음껏 명령을 쳐 보는 큰 터미널 + 나무 그림 + 명령 모음.
//   renderPlayground(container, env) → 정리 함수
// - 프리셋(홈 폴더, 학교, 보물찾기, 쿠키 미스터리, 어지러운 데스크탑, 빈 프로젝트)마다 따로 저장해요.
// - 연습실 파일은 localStorage('learn-macbook.playground.v1')에 남아서 새로 고침해도 그대로예요.
//   '처음 상태로'를 누르면 지금 프리셋만 처음으로 돌아가요.

import { icon } from './icons.js'
import { pixel } from './pixels.js'
import { dialogPanel } from './dialog.js'
import { h, clear } from '../core/dom.js'
import { createVfs, PRESET_INFO } from '../terminal/presets.js'
import { VFS } from '../terminal/vfs.js'
import { Shell } from '../terminal/shell.js'
import { TermView } from '../widgets/term-view.js'
import { FsView, tildeOf } from '../widgets/fs-view.js'
import { closeAllWindows } from '../widgets/popup-window.js'
import { detectStickers, giveStickers } from './steps/terminal.js'

export const PLAYGROUND_KEY = 'learn-macbook.playground.v1'

const CHOICES = [
  { id: 'home-basic', label: '홈 폴더', try: 'pwd', goal: '현재 폴더의 위치를 확인해 보세요.' },
  { id: 'school', label: '학교', try: 'ls ~/Documents/학교', goal: '학교 폴더에서 시간표를 찾아 읽어 보세요.' },
  { id: 'treasure', label: '보물찾기', try: 'cat ~/보물섬/시작.txt', goal: '보물섬의 단서를 따라 보물상자를 찾아보세요.' },
  { id: 'cookie-mystery', label: '쿠키 미스터리', try: 'cat ~/practice/쿠키사건/사건개요.txt', goal: '사라진 쿠키의 단서를 모아 보세요.' },
  { id: 'home-messy', label: '데스크탑 정리', try: 'ls ~/Desktop', goal: '사진과 숙제 파일을 폴더별로 정리해 보세요.' },
  { id: 'empty-project', label: '빈 프로젝트', try: 'touch index.html', goal: '내 웹 페이지를 담을 파일을 만들어 보세요.' },
]

const CHEATS = [
  { title: '둘러보기', cmds: [
    ['pwd', '지금 어디인지 보기'],
    ['ls', '폴더 안에 뭐가 있는지 보기'],
    ['ls -a', '숨김 파일까지 보기'],
    ['ls -l', '자세히 보기'],
    ['cd Desktop', '폴더로 들어가기'],
    ['cd ..', '부모 폴더로 나가기'],
    ['cd ~', '홈 폴더로 돌아가기'],
  ] },
  { title: '만들기', cmds: [
    ['mkdir 과제', '새 폴더 만들기'],
    ['touch 메모.txt', '빈 파일 만들기'],
    ['echo 안녕 > 인사.txt', '새로 쓰기 (기존 내용은 사라져요)'],
    ['echo 또 안녕 >> 인사.txt', '파일 끝에 덧붙이기'],
  ] },
  { title: '읽기 · 찾기', cmds: [
    ['cat 인사.txt', '파일 내용 보기'],
    ['head -n 3 파일', '앞 3줄만 보기'],
    ['grep 쿠키 파일', '글자가 든 줄 찾기'],
    ['wc -l 파일', '몇 줄인지 세기'],
  ] },
  { title: '옮기기 · 복사 · 지우기', cmds: [
    ['cp 인사.txt 복사본.txt', '복사하기'],
    ['mv 복사본.txt 과제', '폴더로 옮기기'],
    ['mv 옛이름 새이름', '이름 바꾸기'],
    ['rm 메모.txt', '파일 즉시 삭제 (연습실 전용)'],
    ['rmdir 빈폴더', '빈 폴더 삭제 (연습실 전용)'],
  ] },
  { title: '도구와 기록', cmds: [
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
  if (!CHOICES.some((c) => c.id === data.current)) data.current = 'home-basic'

  let vfs = null
  let shell = null
  let saveTimer = 0
  let offChange = null
  let prev = null

  // ───────── 상태 만들기 / 저장 ─────────
  // 연습 이름을 바꿔도 기존 파일과 명령 기록은 원래 이름으로 다시 볼 수 있다.
  // 기존 프리셋 키는 처음 저장한 이름이 그대로 사용한다.
  function saveKey(id) {
    const owner = data.saves[id]?.vfs?.username
    return !owner || owner === username ? id : username + ':' + id
  }
  function build(presetId, { fresh = false } = {}) {
    const save = fresh ? null : data.saves[saveKey(presetId)]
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
    if (!storage || !vfs) {
      savedNote.textContent = '자동 저장 꺼짐'
      return
    }
    data.saves[saveKey(data.current)] = { vfs: vfs.toJSON(), cwd: shell.cwd, history: shell.history.slice(-200), at: Date.now() }
    try {
      storage.setItem(PLAYGROUND_KEY, JSON.stringify(data))
      savedNote.textContent = '기기에 저장됨'
    } catch {
      savedNote.textContent = '저장 공간이 꽉 찼어요'
    }
  }

  // ───────── 화면 ─────────
  const presetBtns = CHOICES.map((c) => {
    const b = h('button', { class: 'pg-preset', type: 'button', 'aria-pressed': 'false', title: c.goal }, c.label)
    b.addEventListener('click', () => switchTo(c.id))
    return b
  })
  const resetBtn = h('button', { class: 'btn btn-sm', type: 'button', 'aria-haspopup': 'dialog' }, icon('reset', 17), '처음 상태로')
  const savedNote = h('span', { class: 'pg-saved', role: 'status' })
  const challenge = h('span', {})
  const sample = h('code', {})
  const tryBtn = h('button', { type: 'button', title: '입력 줄에 넣기', onclick: () => insert(sample.textContent) }, sample, icon('arrow', 17))
  const termHost = h('div', { class: 'pg-term' })
  const treeBody = h('div', { class: 'pg-tree-body' })
  const cheatBody = h('div', { class: 'pg-cheat-body' },
    h('p', { class: 'pg-cheat-tip' }, '명령을 누르면 터미널 입력 줄에 들어가요. 고친 다음 return 키를 눌러요.'),
  )
  function insert(cmd) {
    term.input.value = cmd
    term.focus()
    term.input.setSelectionRange(cmd.length, cmd.length)
    term.input.dispatchEvent(new Event('input'))
    const bounds = term.input.getBoundingClientRect()
    if (bounds.top < 105 || bounds.bottom > innerHeight - 15) term.input.scrollIntoView({ block: 'center' })
  }

  for (const g of CHEATS) {
    const list = h('div', { class: 'pg-cmds' })
    for (const [cmd, what] of g.cmds) {
      const b = h('button', { class: 'pg-cmd', type: 'button', title: '눌러서 터미널에 넣기' }, h('code', {}, cmd), h('span', {}, what))
      b.addEventListener('click', () => insert(cmd))
      list.appendChild(b)
    }
    cheatBody.appendChild(h('div', { class: 'pg-group' }, h('h3', {}, g.title), list))
  }

  // 오른쪽: [나무 그림 | 명령 모음] 탭
  const tabs = [
    { id: 'tree', label: '폴더 구조', icon: 'tree', panel: treeBody },
    { id: 'cheat', label: '명령 모음', icon: 'list', panel: cheatBody },
  ]
  const tabBtns = tabs.map((t, i) => {
    t.panel.id = `pg-panel-${t.id}`
    t.panel.setAttribute('role', 'tabpanel')
    t.panel.setAttribute('aria-labelledby', `pg-tab-${t.id}`)
    const b = h('button', { class: 'pg-tab', type: 'button', role: 'tab', id: `pg-tab-${t.id}`, 'aria-controls': t.panel.id, 'aria-selected': String(i === 0), tabindex: i === 0 ? '0' : '-1' },
      icon(t.icon, 18), t.label)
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
    h('div', { class: 'pg-tabs' }, h('div', { class: 'pg-tablist', role: 'tablist', 'aria-label': '터미널 연습 도구' }, tabBtns), toolsHost),
    treeBody,
    cheatBody,
  )

  const page = h('section', { class: 'pg' },
    h('header', { class: 'pg-head' },
      h('div', {},
        h('h1', {}, pixel('term1', 46), '터미널 연습실'),
        h('p', { class: 'lead' }, '연습용 파일로 명령어를 실험해 보세요. 내 맥의 파일은 바뀌지 않아요.'),
      ),
      h('div', { class: 'pg-save' }, savedNote, resetBtn),
    ),
    h('div', { class: 'pg-bar' },
      h('div', { class: 'pg-presets', role: 'group', 'aria-label': '연습 주제 고르기' }, presetBtns),
    ),
    h('div', { class: 'pg-grid' },
      h('div', { class: 'pg-work' },
        h('div', { class: 'pg-try' }, icon('light', 20), challenge, tryBtn),
        termHost,
      ),
      side,
    ),
    h('p', { class: 'pg-note' }, icon('shield', 18), '입력한 명령과 연습 파일이 이 브라우저에 저장돼요. 개인정보는 입력하지 마세요.'),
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
    const choice = CHOICES.find((c) => c.id === data.current)
    challenge.textContent = choice.goal
    sample.textContent = choice.try
    for (const [i, c] of CHOICES.entries()) presetBtns[i].setAttribute('aria-pressed', String(c.id === data.current))
  }
  markPreset()
  if (data.saves[saveKey(data.current)]) savedNote.textContent = '기기에 저장됨'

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
    env.layout?.toast?.({ title: info?.title ?? '새 연습', text: `시작 위치 · ${tildeOf(vfs.home, shell.cwd)}`, tone: 'info', timeout: 2600 })
  }

  resetBtn.addEventListener('click', () => {
    const choice = CHOICES.find((c) => c.id === data.current)
    const cancel = h('button', { type: 'button', class: 'btn', autofocus: true, onclick: () => panel.close() }, '취소')
    const reset = h('button', { type: 'button', class: 'btn btn-danger-solid', onclick: () => {
      swapIn(build(data.current, { fresh: true }))
      saveNow()
      panel.close()
      term.focus()
    } }, '초기화')
    const panel = dialogPanel('reset', h('h2', {}, '처음 상태로 되돌릴까요?'),
      h('p', {}, `이 연습실의 ‘${choice.label}’에서 만든 파일과 명령 기록이 지워져요. 다른 주제와 레슨 진도는 그대로 남아요.`),
      h('div', { class: 'panel-actions' }, cancel, reset))
    panel.addEventListener('close', () => panel.remove(), { once: true })
    page.appendChild(panel)
    panel.showModal()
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
