// 아트 갤러리 (개발용, 배포 제외): 등록된 모든 그림을 640px·360px 카드로 그려 보고 자동 점검해요.
//   ?only=macbook,keyboard   이 이름들만
//   ?kit=0                    키트 부품 견본 숨기기
//   ?size=640                 한 크기만
// 점검: SVG 문법 오류 · id 중복 · <script>/on*= 금지 · <title> 유무 · 글자가 viewBox 밖으로 넘치는지 → console.error
import { art, listArt, hasArt } from '../js/art/index.js'
import common from '../js/art/common.js'
import * as K from '../js/art/kit.js'

const q = new URLSearchParams(location.search)
const only = q.get('only') ? q.get('only').split(',').map((s) => s.trim()) : null
const showKit = q.get('kit') !== '0' && !only
const sizes = q.get('size') ? [Number(q.get('size'))] : [640, 360]
if (q.get('free') === '1') document.body.classList.add('g-free')

// 이름별 추가 견본 (기본 opts {}는 언제나 먼저 그려요)
const VARIANTS = {
  macbook: [{ labels: true }, { highlight: 'trackpad' }, { highlight: 'camera' }, { highlight: 'port-left' }, { highlight: 'port-right' }, { highlight: 'touchid' }, { highlight: 'speaker' }, { highlight: 'keyboard' }, { highlight: 'screen' }],
  keyboard: [{ highlight: ['cmd', 'c'] }, { highlight: ['shift', 'cmd', 'z'], compact: true }, { highlight: ['control', 'space'], theme: 'light' }],
  combo: [{ keys: ['⌘', '⇧', '4'], caption: '화면 일부 찍기' }, { keys: ['control', 'space'], caption: '입력 소스 바꾸기', sub: '한 ↔ A' }, { keys: ['⌥', '⌘', 'esc'], caption: '강제 종료' }],
  gesture: ['click', 'secondary-click', 'scroll', 'zoom', 'zoom-out', 'swipe-pages', 'mission-control', 'app-expose'].map((kind) => ({ kind })),
  desktop: [{ labels: true }, { highlight: 'dock' }, { highlight: 'menubar' }, { highlight: 'apple-menu' }, { highlight: 'control-center' }, { highlight: 'window' }, { highlight: 'desktop' }],
  'window-buttons': [{ highlight: 'close' }, { highlight: 'zoom' }],
  finder: [{ path: ['Macintosh HD', '사용자', 'me'], title: 'me', items: ['데스크탑', '문서', '다운로드', '사진', '음악', '동영상'].map((n) => ({ name: n, kind: 'folder' })), selected: '문서' }, { highlight: '숙제.txt', pathbar: false }],
  terminal: [{ lines: [{ prompt: true, text: 'cd 숙제' }, { text: 'cd: no such file or directory: 숙제', cls: 'err' }, { text: '깜빡이: 그런 폴더가 없어요. ls로 이름을 확인해 봐요!', cls: 'hint' }, { prompt: true, text: '' }] }, { lines: [{ prompt: 'Desktop', text: 'ls -a' }, '.        ..       .secret  숙제.txt  사진', { prompt: 'Desktop', text: '' }] }],
  'file-types': [{ files: ['a.txt', 'b.md', 'c.rtf', 'd.pdf', 'e.png', 'f.jpg', 'g.gif', 'h.mp3', 'i.wav', 'j.mp4', 'k.mov', 'l.html', 'm.css', 'n.js', 'o.py', 'p.zip', { name: 'Terminal.app', app: 'terminal' }, 'q.unknown'], cols: 6 }],
  'folder-rooms': [{ here: '사진', highlight: '사진' }],
  tree: [
    { here: '/Users/me/Desktop', highlight: '/Users/me/Desktop/숙제.txt' },
    { localize: true, spec: { name: '~', label: 'me (홈)', children: [{ name: 'Desktop/' }, { name: 'Documents', children: [{ name: '학교', children: [{ name: '6학년', children: [{ name: '수학.txt' }] }] }] }, { name: 'Downloads/' }, { name: 'Pictures', children: [{ name: '고양이.jpg' }, { name: '.숨김' }] }] }, here: '~/Documents/학교', hereLabel: '여기!' },
  ],
  address: [{ parts: ['대한민국', '서울시', '행복구', '나무동'], path: ['/', 'Users', 'me', 'Desktop'], say: '맨 앞 / 는 뿌리(맨 꼭대기)예요' }],
  mascot: ['think', 'wow', 'oops', 'cheer', 'sleep'].map((mood) => ({ mood })),
  spotlight: [{ query: '계산기', app: 'calculator' }],
  'placeholder-photo': ['dog', 'beach', 'cake', 'space', 'mountain', 'robot', 'cookie'].map((subject) => ({ subject })),
}

function render(name, opts) {
  if (hasArt(name)) return art(name, opts)
  const fn = common[name]
  return typeof fn === 'function' ? fn(opts) : String(fn ?? '')
}

const problems = []
function problem(where, msg) {
  problems.push(`${where}: ${msg}`)
  console.error(`[gallery] ${where}: ${msg}`)
}

function staticCheck(where, str) {
  if (!str.startsWith('<svg')) problem(where, 'SVG로 시작하지 않아요')
  if (/<script/i.test(str)) problem(where, '<script> 금지')
  if (/\son[a-z]+\s*=/i.test(str)) problem(where, '이벤트 속성(on*=) 금지')
  if (!/<title[\s>]/.test(str)) problem(where, '<title> 없음')
  if (/NaN|undefined/.test(str)) problem(where, 'NaN/undefined 값이 들어 있어요')
  const doc = new DOMParser().parseFromString(str, 'image/svg+xml')
  const err = doc.querySelector('parsererror')
  if (err) problem(where, 'SVG 문법 오류: ' + err.textContent.slice(0, 160))
}

function overflowCheck(where, svgEl) {
  const vb = svgEl.viewBox.baseVal
  if (!vb || !vb.width) return
  const tol = 2
  for (const t of svgEl.querySelectorAll('text')) {
    if (t.closest('svg') !== svgEl) continue // 깜빡이 같은 안쪽 svg는 건너뛰기
    let b
    try { b = t.getBBox() } catch { continue }
    if (!b.width) continue
    // 변환(transform)이 있는 조상까지 고려: 화면 좌표로 바꿔서 비교
    const m = t.getCTM()
    const root = svgEl.getCTM()
    if (!m || !root) continue
    const inv = root.inverse().multiply(m)
    const pts = [[b.x, b.y], [b.x + b.width, b.y], [b.x, b.y + b.height], [b.x + b.width, b.y + b.height]].map(([x, y]) => {
      const p = new DOMPoint(x, y).matrixTransform(inv)
      return [p.x, p.y]
    })
    const minX = Math.min(...pts.map((p) => p[0]))
    const maxX = Math.max(...pts.map((p) => p[0]))
    const minY = Math.min(...pts.map((p) => p[1]))
    const maxY = Math.max(...pts.map((p) => p[1]))
    if (minX < vb.x - tol || maxX > vb.x + vb.width + tol || minY < vb.y - tol || maxY > vb.y + vb.height + tol) {
      problem(where, `글자가 그림 밖으로 넘쳐요: "${t.textContent.slice(0, 30)}" (${Math.round(minX)},${Math.round(minY)})–(${Math.round(maxX)},${Math.round(maxY)}) / viewBox ${vb.width}×${vb.height}`)
    }
  }
}

function el(tag, attrs = {}, ...kids) {
  const e = document.createElement(tag)
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'text') e.textContent = v
    else if (k === 'html') e.innerHTML = v
    else e.setAttribute(k, v)
  }
  for (const c of kids) if (c) e.append(c)
  return e
}

function item(title, cases, { kit = false, id = `art-${title}` } = {}) {
  const box = el('section', { class: 'g-item', id }, el('h3', { text: title }))
  for (const c of cases) {
    const optsText = kit ? c.label : JSON.stringify(c.opts)
    box.append(el('div', { class: 'g-opts', text: optsText }))
    const row = el('div', { class: 'g-row' })
    let str = ''
    try {
      str = c.make()
    } catch (err) {
      problem(`${title} ${optsText}`, '그리기 실패: ' + err.message)
      console.error(err)
      continue
    }
    staticCheck(`${title} ${optsText}`, str)
    for (const [i, w] of sizes.entries()) {
      // 크기마다 새로 그려요 (같은 문자열을 두 번 넣으면 그라디언트 id가 겹쳐요)
      const frame = el('div', { class: `g-frame story-art${kit ? ' g-kitframe' : ''}`, html: i === 0 ? str : c.make() })
      const cardEl = el('div', { class: `g-card w${w}` }, frame)
      row.append(cardEl)
    }
    row.dataset.where = `${title} ${optsText}`
    row.dataset.bytes = String(str.length)
    box.append(row)
    box.append(el('div', { class: 'g-meta', text: `${(str.length / 1024).toFixed(1)} KB` }))
  }
  return box
}

const main = document.getElementById('g-main')
const nav = document.getElementById('g-nav')

// 1) 등록된 그림
const names = [...new Set([...listArt(), ...Object.keys(common)])].sort()
const aliasOf = (name) => {
  const m = /^photo-(.+)$/.exec(name)
  return m ? 'placeholder-photo' : null
}
main.append(el('h2', { class: 'g-section', text: `등록된 그림 (${names.length})` }))
for (const name of names) {
  if (only && !only.includes(name)) continue
  if (!only && aliasOf(name)) continue // photo-* 는 placeholder-photo 견본으로 대신
  nav.append(el('a', { href: `#art-${name}`, text: name }))
  const cases = [{ opts: {} }, ...(VARIANTS[name] ?? [])].map((opts) => ({ opts: opts.opts ? opts.opts : opts, make: () => render(name, opts.opts ? opts.opts : opts) }))
  main.append(item(name, cases))
}
if (!only) {
  const aliases = names.filter(aliasOf)
  main.append(el('p', { class: 'g-note', text: `별명(같은 그림): ${aliases.join(', ')} → placeholder-photo` }))
  for (const a of aliases) staticCheck(a, render(a, {}))
}

// 2) 키트 부품 견본
if (showKit) {
  main.append(el('h2', { class: 'g-section', text: '키트 부품 (kit.js)' }))
  const kitCases = [
    { label: 'icon() — ICON_NAMES 전체', make: () => {
      const n = K.ICON_NAMES.length
      const cols = 10
      const body = K.ICON_NAMES.map((name, i) => K.icon(name, { x: 32 + (i % cols) * 64, y: 30 + Math.floor(i / cols) * 62, size: 28 }) + K.text(name, { x: 32 + (i % cols) * 64, y: 62 + Math.floor(i / cols) * 62, size: 10, weight: 600, fill: K.PALETTE.inkSoft })).join('')
      return K.svg({ w: 640, h: Math.ceil(n / cols) * 62 + 10, title: '아이콘 모음', body })
    } },
    { label: 'folderIcon / fileIcon / driveIcon (+ highlight, selected, open, glyph, dim)', make: () => {
      let b = K.folderIcon({ x: 60, y: 60, size: 72, label: '문서', sublabel: 'Documents', glyph: 'auto' })
      b += K.folderIcon({ x: 170, y: 60, size: 72, label: '열린 폴더', open: true })
      b += K.folderIcon({ x: 280, y: 60, size: 72, label: '선택됨', selected: true })
      b += K.folderIcon({ x: 390, y: 60, size: 72, label: '강조', highlight: true })
      b += K.folderIcon({ x: 500, y: 60, size: 72, label: '.숨김', dim: true })
      b += K.driveIcon({ x: 590, y: 60, size: 64, label: 'Macintosh HD' })
      b += K.folderIcon({ x: 60, y: 200, size: 72, label: '홈', glyph: 'house', color: '#7DB8FF' })
      b += K.fileIcon({ x: 170, y: 200, size: 72, ext: 'txt', label: '숙제.txt', highlight: true })
      b += K.fileIcon({ x: 280, y: 200, size: 72, ext: 'png', label: '선택.png', selected: true })
      b += K.fileIcon({ x: 390, y: 200, size: 72, ext: 'app', app: 'terminal', label: 'Terminal' })
      b += K.fileIcon({ x: 500, y: 200, size: 72, ext: 'html', label: '아주아주 긴 파일 이름이에요.html' })
      b += K.fileIcon({ x: 590, y: 200, size: 48, ext: 'mp3' })
      return K.svg({ w: 640, h: 290, title: '폴더·파일 아이콘', body: b })
    } },
    { label: 'appIcon — APP_KINDS 전체 (running 점, label)', make: () => {
      const body = K.APP_KINDS.map((kind, i) => K.appIcon({ x: 44 + (i % 9) * 69, y: 50 + Math.floor(i / 9) * 104, size: 52, kind, label: kind, labelSize: 11, running: i % 4 === 0 })).join('')
      return K.svg({ w: 640, h: 220, title: '앱 아이콘 모음', body })
    } },
    { label: 'keycap / comboKeys / keyRow', make: () => {
      let b = K.keycap({ x: 20, y: 20, w: 70, h: 64, symbol: '⌘', label: 'command' })
      b += K.keycap({ x: 104, y: 20, w: 70, h: 64, symbol: '⌘', label: 'command', pressed: true })
      b += K.keycap({ x: 188, y: 20, w: 64, h: 64, label: 'Q', sub: 'ㅂ' })
      b += K.keycap({ x: 266, y: 20, w: 64, h: 64, label: 'Q', sub: 'ㅂ', theme: 'dark' })
      b += K.keycap({ x: 344, y: 20, w: 64, h: 64, label: 'fn', layout: 'fn', theme: 'dark' })
      b += K.keycap({ x: 422, y: 20, w: 100, h: 64, label: 'return', pressed: true, color: K.PALETTE.ok })
      b += K.keycap({ x: 536, y: 20, w: 84, h: 64, label: 'esc', theme: 'dark', pressed: true, color: K.PALETTE.bad })
      b += K.comboKeys(['⌘', 'shift', '5'], { x: 320, y: 110, h: 64 })
      b += K.keyRow({ x: 20, y: 200, unit: 44, keys: 'asdfg'.split('').map((c) => ({ label: c.toUpperCase(), sub: K.HANGUL_JAMO[c] })), theme: 'dark' })
      return K.svg({ w: 640, h: 260, title: '키캡 견본', body: b })
    } },
    { label: 'hand() — 모든 motion (fingers 1/2/3/4)', make: () => {
      const motions = [['tap', 1], ['click', 1], ['up', 2], ['down', 3], ['left', 2], ['right', 4], ['pinch-in', 2], ['pinch-out', 2]]
      const body = motions.map(([m, f], i) => K.trackpad({ x: 6 + (i % 4) * 158, y: 16 + Math.floor(i / 4) * 250, w: 148, h: 150 }) + K.hand({ x: 80 + (i % 4) * 158, y: 70 + Math.floor(i / 4) * 250, fingers: f, motion: m, scale: 0.62 }) + K.text(`${m} · ${f}`, { x: 80 + (i % 4) * 158, y: 230 + Math.floor(i / 4) * 250, size: 14 })).join('')
      return K.svg({ w: 640, h: 500, title: '손 제스처 견본', body })
    } },
    { label: 'arrow / callout / pill / badge / numberBubble / speechBubble / mascot', make: () => {
      let b = K.arrow({ from: [30, 40], to: [200, 40], label: '이동' })
      b += K.arrow({ from: [30, 110], to: [200, 110], curve: 40, dashed: true, color: K.PALETTE.brand, label: '복사' })
      b += K.arrow({ from: [230, 40], to: [230, 140], head: 'both', color: K.PALETTE.ok })
      b += K.callout({ x: 340, y: 40, text: '보통 이름표', to: [440, 110] })
      b += K.callout({ x: 520, y: 40, text: '강조 이름표', to: [470, 120], active: true })
      b += K.pill({ x: 330, y: 160, text: '알약 라벨', fill: K.PALETTE.brandSoft, color: K.PALETTE.brandDark, icon: 'folder' })
      b += K.badge({ x: 450, y: 160, text: 'NEW', color: K.PALETTE.pink })
      b += K.numberBubble({ x: 530, y: 160, n: 1 }) + K.numberBubble({ x: 570, y: 160, n: 2, color: K.PALETTE.ok })
      b += K.speechBubble({ x: 140, y: 200, w: 300, text: '안녕! 나는 깜빡이야. 말풍선 글은 알아서 줄이 바뀌어요.', tail: 'left' })
      b += K.mascot({ x: 80, y: 300, size: 90, mood: 'wow' })
      b += K.speechBubble({ x: 470, y: 210, w: 150, text: '꼬리 아래', tail: 'bottom-left', size: 16 })
      return K.svg({ w: 640, h: 320, title: '라벨·화살표 견본', body: b })
    } },
    { label: 'macWindow / terminalWindow / finderWindow', make: () => {
      let b = K.macWindow({ x: 14, y: 14, w: 290, h: 160, title: '메모', body: K.text('창 안의 글', { x: 145, y: 64, size: 18 }) })
      b += K.macWindow({ x: 320, y: 14, w: 300, h: 160, title: '비활성 창', active: false, body: K.textLines(['active=false면', '버튼이 회색'], { x: 150, y: 50, size: 16 }) })
      b += K.terminalWindow({ x: 14, y: 194, w: 606, lines: [{ prompt: true, text: 'echo "안녕" > 인사.txt' }, { prompt: true, text: 'cat 인사.txt' }, '안녕', { prompt: { path: 'practice' }, text: 'rm 없는파일' }, { text: 'rm: 없는파일: No such file or directory', cls: 'err' }, { prompt: { path: 'practice' }, text: '' }] })
      return K.svg({ w: 640, h: 420, title: '창 견본', body: b })
    } },
    { label: 'house / room / chipRow / envelope', make: () => {
      let b = K.house({ x: 10, y: 10, w: 330, h: 280, label: '우리 집', rooms: [{ label: '부엌', items: ['쿠키.jpg'] }, { label: '거실', items: [{ name: '장난감', kind: 'folder' }] }] })
      b += K.chipRow({ x: 490, y: 60, parts: ['Users', 'me', 'Desktop'], sep: '/', mono: true, size: 16 })
      b += K.chipRow({ x: 490, y: 120, parts: ['시', '구', '동'], sep: '›', solid: true })
      b += K.envelope({ x: 490, y: 200, size: 90 })
      return K.svg({ w: 640, h: 310, title: '집·방·조각 견본', body: b })
    } },
    { label: 'menuBar / dock / wallpaper', make: () => {
      let b = K.wallpaper({ x: 0, y: 0, w: 640, h: 200, r: 16, tone: 'sunset' })
      b += K.menuBar({ x: 0, y: 0, w: 640, h: 28, app: '터미널', menus: ['셸', '편집', '보기', '윈도우', '도움말'], input: 'A' })
      b += K.dock({ cx: 320, y: 130, size: 40 })
      return K.svg({ w: 640, h: 200, title: '메뉴 막대와 Dock 견본', body: b })
    } },
  ]
  kitCases.forEach((c, i) => main.append(item('kit', [{ opts: c.label, make: c.make, label: c.label }], { kit: true, id: `kit-${i + 1}` })))
}

// 3) 렌더 뒤 점검: 넘침 + id 중복
requestAnimationFrame(() => {
  for (const row of document.querySelectorAll('.g-row')) {
    const first = row.querySelector('.g-frame > svg')
    if (first) overflowCheck(row.dataset.where, first)
  }
  const ids = new Map()
  for (const e of document.querySelectorAll('[id]')) ids.set(e.id, (ids.get(e.id) ?? 0) + 1)
  const dup = [...ids].filter(([, n]) => n > 1)
  if (dup.length) problem('page', `id 중복 ${dup.length}개: ${dup.slice(0, 8).map(([id]) => id).join(', ')}`)
  const total = document.querySelectorAll('.g-frame > svg').length
  const sum = document.getElementById('g-summary')
  sum.textContent = `그림 ${names.length}개 · 렌더 ${total}장 · 문제 ${problems.length}개`
  if (problems.length) {
    sum.classList.add('g-problem')
    sum.textContent += ' — 콘솔을 확인하세요'
  }
  document.documentElement.dataset.galleryDone = String(problems.length)
})
