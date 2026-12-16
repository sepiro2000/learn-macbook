import test from 'node:test'
import assert from 'node:assert/strict'
import {
  VFS, VfsError, STANDARD_FOLDERS, displayName, listApplications, isStandardFolder, basename, dirname, artOf,
} from '../../site/js/terminal/vfs.js'
import { createVfs, PRESETS, PRESET_INFO, presetArtNames } from '../../site/js/terminal/presets.js'

const NOW = Date.UTC(2026, 11, 13, 8, 14, 3)
const make = (spec, username = 'me') => VFS.fromSpec(spec, { username, now: () => NOW })

function throwsCode(fn, code) {
  assert.throws(fn, (e) => e instanceof VfsError && e.code === code, `expected ${code}`)
}

test('home and standard folders always exist, with Finder names', () => {
  const vfs = make({})
  assert.equal(vfs.home, '/Users/me')
  for (const [name, ko] of Object.entries(STANDARD_FOLDERS)) {
    const st = vfs.stat(`/Users/me/${name}`)
    assert.equal(st.type, 'dir', name)
    assert.equal(st.localized, ko)
  }
  assert.equal(STANDARD_FOLDERS.Desktop, '데스크탑')
  assert.equal(STANDARD_FOLDERS.Pictures, '사진')
  // Library 는 Finder에선 숨김이지만 ls 에는 보여요
  assert.equal(vfs.stat('~/Library').hidden, true)
  assert.ok(vfs.list('~').some((e) => e.name === 'Library'))
  assert.ok(vfs.exists('~/.Trash', 'dir'))
  assert.ok(!vfs.list('~').some((e) => e.name === '.Trash'), 'dotfiles need { all }')
  assert.ok(vfs.list('~', { all: true }).some((e) => e.name === '.Trash'))
})

test('username is cleaned for the prompt', () => {
  assert.equal(make({}, 'Jiwoo').home, '/Users/jiwoo')
  assert.equal(make({}, '한글이름').home, '/Users/me')
})

test('root layout matches macOS', () => {
  const vfs = make({})
  const names = vfs.list('/').map((e) => e.name)
  assert.deepEqual(names, ['Applications', 'Library', 'System', 'Users', 'Volumes', 'bin', 'cores', 'dev', 'etc', 'home', 'opt', 'private', 'sbin', 'tmp', 'usr', 'var'])
  assert.equal(vfs.stat('/bin').hidden, true)
  assert.equal(vfs.stat('/Applications').hidden, false)
  assert.equal(vfs.stat('/bin/ls').exec, true)
})

test('apps: Safari in /Applications, Apple apps in /System/Applications, merged for Finder', () => {
  const vfs = make({})
  const safari = vfs.stat('/Applications/Safari.app')
  assert.equal(safari.app, true)
  assert.equal(safari.type, 'dir')
  assert.equal(vfs.stat('/System/Applications/Calculator.app').localized, '계산기')
  assert.equal(vfs.stat('/System/Applications/Utilities/Terminal.app').localized, '터미널')
  assert.equal(displayName(vfs.stat('/System/Applications/Calculator.app')), '계산기')
  assert.equal(displayName(safari), 'Safari')
  assert.equal(displayName(vfs.walk('/', { depth: 0 })), 'Macintosh HD')
  const merged = listApplications(vfs).map(displayName)
  assert.ok(merged.includes('Safari') && merged.includes('계산기') && merged.includes('텍스트 편집기') && merged.includes('유틸리티'))
})

test('resolve handles ~ . .. and repeated slashes without touching the disk', () => {
  const vfs = make({})
  assert.equal(vfs.resolve('~'), '/Users/me')
  assert.equal(vfs.resolve('~/Desktop//사진/'), '/Users/me/Desktop/사진')
  assert.equal(vfs.resolve('../..', '/Users/me/Desktop'), '/Users')
  assert.equal(vfs.resolve('./a/../b', '/tmp'), '/tmp/b')
  assert.equal(vfs.resolve('/../..'), '/')
  assert.equal(vfs.resolve('nope/x', '/Users/me'), '/Users/me/nope/x')
})

test('APFS-like: case-insensitive lookup, case-preserving names, canonical paths', () => {
  const vfs = make({ 'Desktop/': { 'Photo.JPG': '@art:cat' } })
  assert.ok(vfs.exists('/users/ME/desktop/photo.jpg'))
  assert.equal(vfs.stat('~/desktop/PHOTO.jpg').name, 'Photo.JPG')
  assert.equal(vfs.canonical('/users/me/DESKTOP'), '/Users/me/Desktop')
  assert.equal(vfs.canonical('/users/me/desktop/새폴더'), '/Users/me/Desktop/새폴더')
  throwsCode(() => vfs.mkdir('~/desktop'), 'EEXIST')
  vfs.write('~/DESKTOP/photo.jpg', 'x')
  assert.equal(vfs.list('~/Desktop').length, 1, 'writing with other case reuses the same file')
})

test('names are normalized to NFC (no split Hangul)', () => {
  const vfs = make({})
  const nfd = '사진'.normalize('NFD')
  vfs.mkdir('~/' + nfd)
  assert.ok(vfs.exists('~/사진'))
  assert.equal(vfs.stat('~/사진').name, '사진')
  assert.equal(vfs.stat('~/사진').name.length, 2)
})

test('mkdir: EEXIST, ENOENT, ENOTDIR and parents', () => {
  const vfs = make({ 'a.txt': 'hi' })
  throwsCode(() => vfs.mkdir('~/x/y'), 'ENOENT')
  throwsCode(() => vfs.mkdir('~/a.txt'), 'EEXIST')
  throwsCode(() => vfs.mkdir('~/a.txt/b'), 'ENOTDIR')
  assert.equal(vfs.mkdir('~/x/y/z', { parents: true }), true)
  assert.ok(vfs.exists('~/x/y/z', 'dir'))
  assert.equal(vfs.mkdir('~/x/y', { parents: true }), false, 'existing dir is fine with parents')
})

test('read/write/append and errors', () => {
  const vfs = make({})
  vfs.write('~/note.txt', '안녕\n')
  vfs.write('~/note.txt', '또\n', { append: true })
  assert.equal(vfs.read('~/note.txt'), '안녕\n또\n')
  throwsCode(() => vfs.read('~/Desktop'), 'EISDIR')
  throwsCode(() => vfs.read('~/nope'), 'ENOENT')
  throwsCode(() => vfs.read('~/note.txt/x'), 'ENOTDIR')
  throwsCode(() => vfs.write('~/Desktop', 'x'), 'EISDIR')
  throwsCode(() => vfs.write('~/nope/a.txt', 'x'), 'ENOENT')
  assert.equal(vfs.whyMissing('~/note.txt/x'), 'ENOTDIR')
  assert.equal(vfs.whyMissing('~/nope'), 'ENOENT')
  assert.equal(vfs.whyMissing('~/note.txt'), null)
})

test('remove: files, empty dirs, ENOTEMPTY, recursive, never root', () => {
  const vfs = make({ 'd/': { 'f.txt': '1', 'e/': {} } })
  throwsCode(() => vfs.remove('~/d'), 'ENOTEMPTY')
  vfs.remove('~/d/e')
  assert.ok(!vfs.exists('~/d/e'))
  vfs.remove('~/d', { recursive: true })
  assert.ok(!vfs.exists('~/d'))
  throwsCode(() => vfs.remove('/', { recursive: true }), 'EINVAL')
  throwsCode(() => vfs.remove('~/nope'), 'ENOENT')
})

test('copy and move', () => {
  const vfs = make({ 'src/': { 'a.txt': 'A', 'sub/': { 'b.txt': 'B' } }, 'one.txt': '1' })
  throwsCode(() => vfs.copy('~/src', '~/dst'), 'EISDIR')
  vfs.copy('~/src', '~/dst', { recursive: true })
  assert.equal(vfs.read('~/dst/sub/b.txt'), 'B')
  throwsCode(() => vfs.copy('~/src', '~/src/sub/x', { recursive: true }), 'EINVAL')
  vfs.copy('~/one.txt', '~/two.txt')
  assert.equal(vfs.read('~/two.txt'), '1')

  vfs.move('~/one.txt', '~/src/one.txt')
  assert.ok(!vfs.exists('~/one.txt') && vfs.exists('~/src/one.txt'))
  vfs.move('~/two.txt', '~/TWO.txt')
  assert.equal(vfs.stat('~/two.txt').name, 'TWO.txt', 'case-only rename works')
  throwsCode(() => vfs.move('~/src', '~/src/sub/inside'), 'EINVAL')
  throwsCode(() => vfs.move('~/dst', '~/src'), 'ENOTEMPTY')
  throwsCode(() => vfs.move('~/nope', '~/x'), 'ENOENT')
})

test('change events carry op and path', () => {
  const vfs = make({})
  const seen = []
  vfs.on('change', (e) => seen.push(`${e.op} ${e.path}`))
  vfs.mkdir('~/게임')
  vfs.write('~/게임/a.txt', 'x')
  vfs.move('~/게임/a.txt', '~/게임/b.txt')
  vfs.remove('~/게임', { recursive: true })
  assert.deepEqual(seen, ['mkdir /Users/me/게임', 'write /Users/me/게임/a.txt', 'move /Users/me/게임/b.txt', 'remove /Users/me/게임'])
})

test('list sorts like macOS ls (codepoint: upper < lower < Hangul)', () => {
  const vfs = make({ 'b.txt': '', 'B.md': '', 'a/': {}, '가.txt': '', 'Z/': {} })
  const names = vfs.list('~').map((e) => e.name).filter((n) => ['b.txt', 'B.md', 'a', '가.txt', 'Z'].includes(n))
  assert.deepEqual(names, ['B.md', 'Z', 'a', 'b.txt', '가.txt'])
})

test('stat: APFS-like sizes, link counts, modes, owners', () => {
  const vfs = make({ 'Desktop/': { 'a.txt': 'abc', 'b.txt': '안녕', 'c/': {} } })
  const desk = vfs.stat('~/Desktop')
  assert.equal(desk.nlink, 5)
  assert.equal(desk.size, 160)
  assert.equal(desk.mode, 'drwx------')
  assert.equal(desk.owner, 'me')
  assert.equal(desk.group, 'staff')
  assert.equal(vfs.stat('~/Desktop/a.txt').size, 3)
  assert.equal(vfs.stat('~/Desktop/b.txt').size, 6, 'UTF-8 bytes')
  assert.equal(vfs.stat('/Applications').owner, 'root')
})

test('picture files: @art content, binary flag, realistic size', () => {
  const vfs = make({ '고양이.jpg': '@art:photo-cat', 'song.mp3': 'ID3', 'empty.png': '' })
  const st = vfs.stat('~/고양이.jpg')
  assert.equal(st.art, 'photo-cat')
  assert.equal(st.binary, true)
  assert.ok(st.size > 100000)
  assert.equal(vfs.stat('~/song.mp3').binary, true)
  assert.equal(vfs.stat('~/empty.png').binary, false)
  assert.equal(artOf('@art:sea'), 'sea')
  assert.equal(artOf('plain'), null)
})

test('toJSON / fromSpec round trip keeps content and metadata', () => {
  const vfs = make({ 'Desktop/': { '숙제.txt': '수학 숙제: 34쪽', '사진/': {} }, '.secret': '쉿!' })
  const copy = VFS.fromSpec(JSON.parse(JSON.stringify(vfs.toJSON())))
  assert.equal(copy.read('~/Desktop/숙제.txt'), '수학 숙제: 34쪽')
  assert.equal(copy.read('~/.secret'), '쉿!')
  assert.equal(copy.stat('~/Documents').localized, '문서')
  assert.equal(copy.stat('/Applications/Safari.app').app, true)
})

test('walk and find build tree views', () => {
  const vfs = make({ 'Desktop/': { '숙제.txt': 'x', '사진/': { 'a.png': '@art:a' } } })
  const tree = vfs.walk('~/Desktop')
  assert.equal(tree.type, 'dir')
  assert.deepEqual(tree.children.map((c) => c.name), ['사진', '숙제.txt'])
  assert.equal(tree.children[0].children[0].name, 'a.png')
  assert.deepEqual(vfs.find('A.PNG'), ['/Users/me/Desktop/사진/a.png'])
  assert.deepEqual(vfs.find(/\.txt$/, '~/Desktop'), ['/Users/me/Desktop/숙제.txt'])
})

test('helpers', () => {
  const vfs = make({})
  assert.equal(basename('/a/b/c.txt'), 'c.txt')
  assert.equal(dirname('/a/b/c.txt'), '/a/b')
  assert.equal(dirname('/a'), '/')
  assert.ok(isStandardFolder(vfs, '~/desktop'))
  assert.ok(!isStandardFolder(vfs, '~/practice'))
})

test('presets build and include ~/practice', () => {
  for (const name of Object.keys(PRESETS)) {
    const vfs = createVfs(name, { now: () => NOW })
    assert.ok(vfs.exists('~/practice', 'dir'), name)
    assert.ok(PRESET_INFO[name], `info for ${name}`)
    assert.ok(vfs.exists(vfs.resolve(PRESET_INFO[name].start), 'dir'), `start of ${name}`)
  }
  const treasure = createVfs('treasure')
  assert.ok(treasure.exists('~/보물섬/.비밀'))
  assert.ok(treasure.exists('~/보물섬/등대/1층/2층/꼭대기/보물상자', 'dir'))
  const cookie = createVfs('cookie-mystery')
  assert.ok(cookie.exists('~/practice/쿠키사건/증거/.숨은쪽지'))
  assert.match(cookie.read('~/practice/쿠키사건/기록/cctv.log'), /쿠키/)
  const school = createVfs('school')
  assert.ok(school.exists('~/Documents/학교/6학년/과학/실험보고서.txt'))
  assert.ok(createVfs('home-messy').list('~/Desktop').length >= 10)
  assert.throws(() => createVfs('nope'), /알 수 없는 프리셋/)
  assert.ok(createVfs({ 'x.txt': 'hi' }).exists('~/x.txt'))
  assert.ok(presetArtNames().includes('photo-cat'))
})
