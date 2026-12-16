// 위젯의 순수 도우미 테스트 (DOM 없이)
import test from 'node:test'
import assert from 'node:assert/strict'
import { createVfs } from '../../site/js/terminal/presets.js'
import { Shell } from '../../site/js/terminal/shell.js'
import { gridLayout, splitCode, fixHangulLine, lastLoginLine } from '../../site/js/widgets/term-view.js'
import {
  buildTreeModel, layoutTree, treeWires, finderName, pathCrumbs, tildeOf, iconKind, fitTree, nodesBox, cwdFocusBoxes, TREE, TREE_COMPACT, FIT_MIN,
} from '../../site/js/widgets/fs-view.js'
import { splitName, uniqueName, copyName, checkName, finderSort, UNTITLED_FOLDER } from '../../site/js/widgets/finder-sim.js'
import {
  normalizeKey, normalizeCombo, comboKey, sameCombo, comboLabel, comboWords, codeToKey, comboFromEvent, shouldPrevent, KEY_ROWS,
} from '../../site/js/widgets/mac-keyboard.js'
import { unclosedTags, friendlyError, highlightHtml } from '../../site/js/widgets/html-playground.js'
import { appKorean, openRequestFor } from '../../site/js/widgets/popup-window.js'
import { detectStickers } from '../../site/js/ui/steps/terminal.js'
import { josa, describeAction } from '../../site/js/ui/steps/finder.js'

const NOW = Date.UTC(2026, 11, 13, 0, 41, 2)
const make = (spec = 'home-basic') => {
  const vfs = createVfs(spec, { username: 'me', now: () => NOW })
  const sh = new Shell({ vfs, username: 'me', clock: () => NOW })
  return { vfs, sh }
}

// ───────── term-view ─────────

test('gridLayout: BSD ls 처럼 세로로 채우고 탭(8칸) 폭으로 맞춰요', () => {
  const names = ['Desktop', 'Documents', 'Downloads', 'Library', 'Movies', 'Music', 'Pictures', 'Public', 'practice']
  const g = gridLayout(names.map((n) => n.length), 80)
  assert.deepEqual(g, { numcols: 5, numrows: 2, colwidth: 16 })
  // 79칸이면 4칸씩 → 3줄 → 실제로는 3칸 (BSD ls 와 같은 계산)
  assert.deepEqual(gridLayout(names.map((n) => n.length), 79), { numcols: 3, numrows: 3, colwidth: 16 })
  // 좁으면 한 줄에 하나
  assert.deepEqual(gridLayout([20, 20], 30), { numcols: 1, numrows: 2, colwidth: 24 })
  assert.deepEqual(gridLayout([], 80), { numcols: 0, numrows: 0, colwidth: 0 })
})

test('splitCode: 백틱 부분을 코드로 나눠요', () => {
  assert.deepEqual(splitCode('혹시 `ls` 를 치려던 거예요?'), [
    { code: false, text: '혹시 ' },
    { code: true, text: 'ls' },
    { code: false, text: ' 를 치려던 거예요?' },
  ])
  assert.deepEqual(splitCode('그냥 글'), [{ code: false, text: '그냥 글' }])
  assert.deepEqual(splitCode(''), [])
})

test('fixHangulLine: 한/영 오타 줄을 영어 명령으로 고쳐요', () => {
  assert.equal(fixHangulLine('ㅣㄴ', 'ls'), 'ls')
  assert.equal(fixHangulLine('ㅣㄴ -ㅁ', 'ls'), 'ls -a')
  assert.equal(fixHangulLine('ㅊㅇ 문서', 'cd'), 'cd 문서')
  assert.equal(fixHangulLine('ㅔㅈㅇ'), 'pwd')
})

test('lastLoginLine: 맥 터미널 첫 줄 모양', () => {
  const line = lastLoginLine(new Date(2026, 11, 13, 9, 41, 2))
  assert.equal(line, 'Last login: Sun Dec 13 09:41:02 on ttys000')
  assert.match(lastLoginLine(new Date(2026, 0, 5, 7, 3, 9)), /^Last login: Mon Jan {2}5 07:03:09 on ttys000$/)
})

// ───────── fs-view ─────────

test('buildTreeModel: 지금 위치까지 가는 길은 늘 펼치고, 깊은 곳은 접어요', () => {
  const { vfs } = make()
  const cwd = vfs.home + '/Documents'
  const model = buildTreeModel(vfs, { root: vfs.home, cwd })
  assert.equal(model.root.path, vfs.home)
  const docs = model.nodes.find((n) => n.path === cwd)
  assert.ok(docs.isCwd && docs.onPath)
  assert.ok(model.root.onPath)
  // 점 파일은 기본으로 숨겨요
  assert.ok(!model.nodes.some((n) => n.name.startsWith('.')))
  const withHidden = buildTreeModel(vfs, { root: vfs.home, cwd, showHidden: true })
  assert.ok(withHidden.nodes.some((n) => n.name === '.Trash'))
})

test('layoutTree + treeWires: 겹치지 않게 자리 잡고 선을 그려요', () => {
  const { vfs } = make()
  const model = buildTreeModel(vfs, { root: vfs.home, cwd: vfs.home + '/Desktop' })
  const size = layoutTree(model.root)
  assert.ok(size.width > 0 && size.height > 0)
  const boxes = model.nodes.filter((n) => !n.row && Number.isFinite(n.x))
  for (let i = 0; i < boxes.length; i++) {
    for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i]
      const b = boxes[j]
      if (a.y !== b.y) continue
      assert.ok(Math.abs(a.x - b.x) >= 90, `${a.name} 와 ${b.name} 가 겹쳐요`)
    }
  }
  const wires = treeWires(model.root)
  assert.match(wires.base, /^<path d="M/)
  assert.match(wires.hot, /^<path d="M/)
})

const boxesOf = (model, M) => model.nodes.filter((n) => Number.isFinite(n.x)).map((n) => ({
  name: n.name,
  l: n.row ? n.x : n.x - M.NODE_W / 2,
  r: n.row ? n.x + n.w : n.x + M.NODE_W / 2,
  t: n.y,
  b: n.y + (n.row ? M.ROW_H : M.NODE_H),
}))
const overlap = (a, b) => a.l < b.r - 1 && b.l < a.r - 1 && a.t < b.b - 1 && b.t < a.b - 1

test('layoutTree pack: 여러 칸 목록·작은 목록 덩어리도 서로 겹치지 않고 나무 안에 들어가요', () => {
  for (const spec of ['home-basic', 'school', 'treasure', 'home-messy', 'practice']) {
    const { vfs } = make(spec)
    for (const opts of [{ metrics: TREE, pack: true, maxRows: 4 }, { metrics: TREE_COMPACT, pack: true, maxRows: 3 }]) {
      const model = buildTreeModel(vfs, { root: vfs.home, cwd: vfs.home })
      const size = layoutTree(model.root, opts)
      const boxes = boxesOf(model, opts.metrics)
      for (const b of boxes) {
        assert.ok(b.l >= 0 && b.r <= size.width && b.b <= size.height, `${spec}: ${b.name} 가 그림 밖으로 나가요`)
      }
      for (let i = 0; i < boxes.length; i++) {
        for (let j = i + 1; j < boxes.length; j++) {
          assert.ok(!overlap(boxes[i], boxes[j]), `${spec}: ${boxes[i].name} 와 ${boxes[j].name} 가 겹쳐요`)
        }
      }
      // 목록 줄은 maxRows 줄을 넘지 않아요(넘치면 옆 칸으로)
      const perSpine = new Map()
      for (const n of model.nodes.filter((x) => x.row)) perSpine.set(n.spineX, (perSpine.get(n.spineX) ?? 0) + 1)
      for (const count of perSpine.values()) assert.ok(count <= opts.maxRows, `${spec}: 한 칸에 ${count}줄`)
      const wires = treeWires(model.root, opts)
      assert.ok(!/NaN|undefined/.test(wires.base + wires.hot))
    }
  }
})

test('fitTree: 홈 폴더 나무는 좁은 그림 칸(720·1280 화면)에도 통째로 들어가요', () => {
  for (const spec of ['home-basic', 'school', 'treasure', 'cookie-mystery', 'practice', 'empty-project']) {
    const { vfs } = make(spec)
    for (const avail of [{ w: 578, h: 209 }, { w: 676, h: 283 }]) {
      const pick = fitTree(vfs, { root: vfs.home, cwd: vfs.home }, avail)
      assert.ok(pick.whole, `${spec} @${avail.w}x${avail.h}: 전체가 안 보여요`)
      assert.ok(pick.scale >= FIT_MIN && pick.scale <= 1)
      assert.ok(pick.size.width * pick.scale <= avail.w + 1 && pick.size.height * pick.scale <= avail.h + 1, `${spec} 가 칸보다 커요`)
    }
  }
  // 넓은 칸이면 줄이지 않아요
  const { vfs } = make('home-basic')
  assert.equal(fitTree(vfs, { root: vfs.home, cwd: vfs.home }, { w: 2000, h: 900 }).scale, 1)
})

test('fitTree: 깊은 곳에 있으면 글자가 읽히는 크기로, 지금 위치와 그 안의 항목이 칸에 들어가요', () => {
  const { vfs } = make('school')
  const cwd = vfs.home + '/Documents/학교/6학년/과학'
  const avail = { w: 578, h: 209 }
  const pick = fitTree(vfs, { root: vfs.home, cwd }, avail)
  assert.equal(pick.whole, false)
  assert.ok(pick.scale >= 0.8, `너무 작아요: ${pick.scale}`)
  const M = pick.opts.metrics
  const here = pick.model.nodes.find((n) => n.isCwd)
  assert.equal(here.path, cwd)
  const [, withKids] = cwdFocusBoxes(pick.model, M)
  assert.ok((withKids.r - withKids.l) * pick.scale <= avail.w && (withKids.b - withKids.t) * pick.scale <= avail.h, '지금 위치 + 안의 항목이 칸보다 커요')
  // 지금 위치로 가는 길은 늘 펼쳐져 있어요
  for (const n of pick.model.nodes.filter((x) => x.onPath && x !== here)) assert.ok(!n.collapsed, `${n.name} 가 접혀 있어요`)
  // 뿌리(/)부터 보는 나무도 마찬가지
  const fromRoot = fitTree(vfs, { root: '/', cwd: vfs.home }, avail)
  const [, rootFocus] = cwdFocusBoxes(fromRoot.model, fromRoot.opts.metrics)
  assert.ok((rootFocus.b - rootFocus.t) * fromRoot.scale <= avail.h)
})

test('nodesBox · cwdFocusBoxes: 큰 상자(부모까지)부터 작은 상자 순서', () => {
  const { vfs } = make('school')
  const cwd = vfs.home + '/Documents/학교'
  const model = buildTreeModel(vfs, { root: vfs.home, cwd })
  layoutTree(model.root)
  const boxes = cwdFocusBoxes(model, TREE)
  assert.equal(boxes.length, 3)
  const area = (b) => (b.r - b.l) * (b.b - b.t)
  assert.ok(area(boxes[0]) >= area(boxes[1]) && area(boxes[1]) >= area(boxes[2]))
  assert.equal(nodesBox([], TREE), null)
  assert.deepEqual(cwdFocusBoxes(model, TREE, '/없는/곳'), [])
})

test('finderName · pathCrumbs · tildeOf: Finder 에 보이는 한국어 이름', () => {
  const { vfs } = make()
  assert.equal(finderName(vfs.stat('/'), { home: vfs.home }), 'Macintosh HD')
  assert.equal(finderName(vfs.stat(vfs.home + '/Desktop'), { home: vfs.home }), '데스크탑')
  assert.equal(finderName(vfs.stat(vfs.home + '/.Trash'), { home: vfs.home }), '휴지통')
  const crumbs = pathCrumbs(vfs, vfs.home + '/Desktop').map((c) => c.label)
  assert.deepEqual(crumbs, ['Macintosh HD', '사용자', 'me', '데스크탑'])
  assert.equal(tildeOf(vfs.home, vfs.home + '/Desktop'), '~/Desktop')
  assert.equal(tildeOf(vfs.home, vfs.home), '~')
  assert.equal(iconKind(vfs.stat(vfs.home), { home: vfs.home }), 'home')
})

// ───────── finder-sim ─────────

test('finder-sim 이름 도우미: 무제 폴더 2, 복사본, 이름 검사', () => {
  const taken = new Set([UNTITLED_FOLDER, `${UNTITLED_FOLDER} 2`, '숙제.txt', '숙제 복사본.txt'])
  const has = (n) => taken.has(n)
  assert.equal(uniqueName(UNTITLED_FOLDER, has, { dir: true }), `${UNTITLED_FOLDER} 3`)
  assert.equal(uniqueName('새것', has), '새것')
  assert.equal(copyName('숙제.txt', has), '숙제 복사본 2.txt')
  assert.equal(copyName('사진첩', () => false, { dir: true }), '사진첩 복사본')
  assert.deepEqual(splitName('a.b.txt'), { base: 'a.b', ext: '.txt' })
  assert.deepEqual(splitName('.zshrc'), { base: '.zshrc', ext: '' })
  assert.deepEqual(splitName('v1.2', { dir: true }), { base: 'v1.2', ext: '' })
  assert.equal(checkName('좋은 이름'), null)
  assert.match(checkName(''), /비어/)
  assert.match(checkName('a/b'), /\//)
  assert.match(checkName('.비밀'), /점/)
})

test('finderSort: 표시 이름 가나다순, 숫자는 크기순', () => {
  const { vfs } = make()
  const sorted = finderSort(vfs.list(vfs.home), { home: vfs.home }).map((i) => finderName(i, { home: vfs.home }))
  assert.deepEqual(sorted.slice(0, 3), ['공용', '다운로드', '데스크탑'])
  const files = [{ name: '사진10.png', path: '/a/사진10.png' }, { name: '사진2.png', path: '/a/사진2.png' }]
  assert.deepEqual(finderSort(files).map((f) => f.name), ['사진2.png', '사진10.png'])
})

test('describeAction · josa: 마지막 힌트 문장', () => {
  const { vfs } = make()
  assert.equal(josa('데스크탑', '을', '를'), '을')
  assert.equal(josa('문서', '을', '를'), '를')
  assert.equal(josa('사진첩', '이라고', '라고'), '이라고')
  assert.equal(josa('파일', '으로', '로'), '로')
  assert.match(describeAction({ op: 'open', path: '~/Desktop' }, vfs), /‘데스크탑’ 폴더를 두 번 클릭/)
  assert.match(describeAction({ op: 'newFolder', in: '~/Desktop', name: '사진첩' }, vfs), /‘사진첩’이라고/)
  assert.match(describeAction({ op: 'trash', path: '~/Desktop/할일.txt' }, vfs), /⌘ \+ delete/i)
})

// ───────── mac-keyboard ─────────

test('키 조합 이름 정리: 별칭·순서 상관없이 같아요', () => {
  assert.equal(normalizeKey('Cmd'), 'meta')
  assert.equal(normalizeKey('⌥'), 'alt')
  assert.equal(normalizeKey('control'), 'ctrl')
  assert.equal(normalizeKey('Return'), 'enter')
  assert.deepEqual(normalizeCombo(['c', 'command', 'shift']), ['shift', 'meta', 'c'])
  assert.equal(comboKey(['C', 'cmd']), 'meta+c')
  assert.ok(sameCombo(['meta', 'shift', 'z'], ['shift', '⌘', 'Z']))
  assert.ok(!sameCombo(['meta', 'z'], ['meta', 'shift', 'z']))
})

test('comboLabel · comboWords', () => {
  assert.equal(comboLabel(['meta', 'shift', '4']), '⌘ ⇧ 4')
  assert.equal(comboLabel(['ctrl', 'space']), '⌃ space')
  assert.equal(comboLabel(['meta', 'backspace']), '⌘ ⌫')
  assert.equal(comboWords(['meta', 'c']), 'command + C')
})

test('codeToKey · comboFromEvent: 한글 모드여도 event.code 로 알아봐요', () => {
  assert.equal(codeToKey('KeyC'), 'c')
  assert.equal(codeToKey('Digit4'), '4')
  assert.equal(codeToKey('MetaLeft'), 'meta')
  assert.equal(codeToKey('Lang1'), 'capslock')
  assert.equal(codeToKey('Unknown'), null)
  const e = { metaKey: true, shiftKey: false, altKey: false, ctrlKey: false, code: 'KeyC', key: 'ㅊ' }
  assert.deepEqual(comboFromEvent(e), ['meta', 'c'])
  assert.deepEqual(comboFromEvent({ metaKey: true, code: 'MetaLeft', key: 'Meta' }), ['meta'])
})

test('shouldPrevent: 막아도 되는 조합만 막아요', () => {
  assert.equal(shouldPrevent(['meta', 's']), true)
  assert.equal(shouldPrevent(['meta', 'r']), true)
  assert.equal(shouldPrevent(['meta', 'c']), true)
  assert.equal(shouldPrevent(['meta', 'q']), false)
  assert.equal(shouldPrevent(['meta', 'w']), false)
  assert.equal(shouldPrevent(['meta']), false)
  assert.equal(shouldPrevent(['a']), false)
})

test('KEY_ROWS: 줄마다 폭이 14.5u 로 같아요 (맥북 에어 배열)', () => {
  for (const row of KEY_ROWS) {
    const w = row.reduce((s, k) => s + k.w, 0)
    assert.ok(Math.abs(w - 14.5) < 0.001, `줄 폭 ${w}`)
  }
  const letters = KEY_ROWS.flat().filter((k) => /^Key[A-Z]$/.test(k.code))
  assert.equal(letters.length, 26)
  assert.ok(letters.every((k) => k.jamo), '글자 키마다 한글 자모가 있어요')
  assert.equal(KEY_ROWS.flat().find((k) => k.code === 'KeyR').jamo, 'ㄱ')
})

// ───────── html-playground ─────────

test('unclosedTags: 안 닫은 태그와 짝 없는 닫는 태그', () => {
  assert.deepEqual(unclosedTags('<h1>안녕</h1>\n<p>반가워요'), { unclosed: ['p'], stray: [] })
  assert.deepEqual(unclosedTags('<p>a</p></div>'), { unclosed: [], stray: ['div'] })
  assert.deepEqual(unclosedTags('<img src="a.png"><br><input>'), { unclosed: [], stray: [] })
  assert.deepEqual(unclosedTags('<script>if (a < b) { x = "<p>" }</script>'), { unclosed: [], stray: [] })
  assert.deepEqual(unclosedTags('<!-- <div> -->'), { unclosed: [], stray: [] })
  assert.deepEqual(unclosedTags('<ul><li>하나<li>둘</ul>'), { unclosed: [], stray: [] })
})

test('friendlyError: 자바스크립트 오류를 쉬운 말로', () => {
  assert.match(friendlyError('Uncaught ReferenceError: consol is not defined'), /‘consol’/)
  assert.match(friendlyError("TypeError: Cannot read properties of null (reading 'textContent')"), /id/)
  assert.match(friendlyError('SyntaxError: Unexpected end of input'), /짝/)
  assert.ok(friendlyError('뭔가 이상해요').length > 0)
})

test('highlightHtml: 모든 글자를 이스케이프하고 태그만 색칠해요', () => {
  const out = highlightHtml('<p class="a">안녕 & <b>"</b></p><img src=x onerror=alert(1)>')
  assert.ok(!/<p class/.test(out), '아이 코드가 그대로 HTML 이 되면 안 돼요')
  assert.ok(!/<img/.test(out))
  assert.match(out, /<span class="hl-tag">p<\/span>/)
  assert.match(out, /<span class="hl-attr">class<\/span>/)
  assert.match(out, /&amp;/)
  // 태그를 빼면 원래 글자와 같아요
  const text = out.replace(/<[^>]+>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&')
  assert.equal(text, '<p class="a">안녕 & <b>"</b></p><img src=x onerror=alert(1)>\n')
})

// ───────── popup-window ─────────

test('openRequestFor · appKorean: 파일 종류에 맞는 창', () => {
  const { vfs } = make()
  assert.equal(appKorean('TextEdit'), '텍스트 편집기')
  assert.equal(appKorean('Safari.app'), 'Safari')
  assert.equal(openRequestFor(vfs, vfs.stat(vfs.home + '/Desktop')).kind, 'finder')
  assert.equal(openRequestFor(vfs, vfs.stat('/Applications/Safari.app')).kind, 'app')
  vfs.write(vfs.home + '/a.html', '<h1>hi</h1>')
  assert.equal(openRequestFor(vfs, vfs.stat(vfs.home + '/a.html')).kind, 'browser')
  vfs.write(vfs.home + '/a.txt', 'hi')
  assert.equal(openRequestFor(vfs, vfs.stat(vfs.home + '/a.txt')).kind, 'text')
})

// ───────── 깜짝 스티커 ─────────

test('detectStickers: 첫 명령, 숨김 파일, 말하는 맥, 오타 고치기', () => {
  const { sh } = make()
  const bad = sh.runSync('sl')
  assert.deepEqual(detectStickers(bad, null), [])
  const good = sh.runSync('ls')
  assert.ok(detectStickers(good, bad).includes('first-command'))
  assert.ok(detectStickers(good, bad).includes('typo-fix'), 'sl → ls 로 고쳤어요')
  assert.ok(detectStickers(sh.runSync('ls -a'), null).includes('hidden-file'))
  assert.ok(detectStickers(sh.runSync('say 안녕'), null).includes('talking-mac'))
  const typo = sh.runSync('ㅣㄴ')
  assert.ok(detectStickers(sh.runSync('ls'), typo).includes('typo-fix'))
  assert.deepEqual(detectStickers(sh.runSync(''), null), [])
})
