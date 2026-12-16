import test from 'node:test'
import assert from 'node:assert/strict'
import { parse, parseLine, tokenize, expandWord, expandBraces, globToRegExp, hasGlob } from '../../site/js/terminal/parser.js'

const opts = { home: '/Users/me', env: { HOME: '/Users/me', USER: 'me' } }
const argv = (line) => parse(line, opts).argv

test('words split on spaces: "mkdir 내 게임" is TWO names', () => {
  assert.deepEqual(argv('mkdir 내 게임'), ['mkdir', '내', '게임'])
  assert.deepEqual(argv('  ls   -la  '), ['ls', '-la'])
})

test('quotes and backslash keep spaces inside one name', () => {
  assert.deepEqual(argv('mkdir "내 게임"'), ['mkdir', '내 게임'])
  assert.deepEqual(argv("mkdir '내 게임'"), ['mkdir', '내 게임'])
  assert.deepEqual(argv('mkdir 내\\ 게임'), ['mkdir', '내 게임'])
  assert.deepEqual(argv('echo "a"b\'c\''), ['echo', 'abc'])
  assert.deepEqual(argv('echo ""'), ['echo', ''])
  assert.deepEqual(argv('echo "say \\"hi\\""'), ['echo', 'say "hi"'])
  assert.deepEqual(argv("echo '$HOME'"), ['echo', '$HOME'])
})

test('tilde only expands unquoted at the start of a word', () => {
  assert.deepEqual(argv('cd ~'), ['cd', '/Users/me'])
  assert.deepEqual(argv('cd ~/Desktop'), ['cd', '/Users/me/Desktop'])
  assert.deepEqual(argv('echo "~" a~b'), ['echo', '~', 'a~b'])
})

test('variables expand (no word splitting, like zsh)', () => {
  assert.deepEqual(argv('echo $HOME "$USER"'), ['echo', '/Users/me', 'me'])
  assert.deepEqual(argv('echo ${USER}님'), ['echo', 'me님'])
  assert.deepEqual(argv('echo $NOPE x'), ['echo', 'x'])
  assert.deepEqual(argv('echo 10$'), ['echo', '10$'])
})

test('brace expansion', () => {
  assert.deepEqual(argv('mkdir -p p/{css,js}'), ['mkdir', '-p', 'p/css', 'p/js'])
  assert.deepEqual(expandBraces('a{1..3}'), ['a1', 'a2', 'a3'])
  assert.deepEqual(expandBraces('{a,b}{x,y}'), ['ax', 'ay', 'bx', 'by'])
  assert.deepEqual(expandBraces('{solo}'), ['{solo}'])
  assert.deepEqual(argv('echo "{a,b}"'), ['echo', '{a,b}'])
})

test('redirects', () => {
  assert.deepEqual(parse('echo hi > a.txt', opts), { argv: ['echo', 'hi'], redirect: { op: '>', target: 'a.txt' } })
  assert.deepEqual(parse('echo hi >> "내 메모.txt"', opts).redirect, { op: '>>', target: '내 메모.txt' })
  assert.deepEqual(parse('cat a>b', opts), { argv: ['cat', 'a'], redirect: { op: '>', target: 'b' } })
  const { list } = parseLine('ls 2> /dev/null < in.txt')
  assert.deepEqual(list[0].pipeline[0].redirects.map((r) => r.op), ['2>', '<'])
})

test('sequences and pipes', () => {
  const { list } = parseLine('cd Desktop; ls | grep a && pwd || echo no')
  assert.deepEqual(list.map((i) => i.sep), [null, ';', '&&', '||'])
  assert.equal(list[1].pipeline.length, 2)
  assert.equal(parseLine('ls ;').list.length, 1, 'trailing ; is fine')
})

test('errors: unclosed quotes, continuation, parse errors', () => {
  assert.deepEqual(parse('echo "hi', opts).error, { code: 'unclosed-quote', quote: '"' })
  assert.deepEqual(parse("echo 'hi", opts).error, { code: 'unclosed-quote', quote: "'" })
  assert.deepEqual(parse('echo hi\\', opts).error, { code: 'backslash' })
  assert.deepEqual(parseLine('ls |').error, { code: 'continuation', kind: 'pipe' })
  assert.deepEqual(parseLine('ls &&').error, { code: 'continuation', kind: 'cmdand' })
  assert.deepEqual(parseLine('; ls').error, { code: 'parse', near: ';' })
  assert.deepEqual(parseLine('ls >').error, { code: 'parse', near: '\\n' })
  assert.deepEqual(parseLine('ls &').error, { code: 'background' })
  assert.deepEqual(parseLine('echo $(ls)').error, { code: 'subst' })
})

test('glob markers: unquoted * ? [ are globs, quoted ones are literal', () => {
  const field = (line) => expandWord(tokenize(line).tokens[0], opts)[0]
  assert.equal(field('*.png').glob, true)
  assert.equal(field('"*.png"').glob, false)
  assert.equal(field('\\*.png').glob, false)
  assert.equal(field('"내 사진"*').glob, true)
  assert.equal(field('"내 사진"*').pattern, '내 사진*')
  assert.equal(field('a[12].txt').glob, true)
  assert.equal(field('what?').glob, true)
  assert.equal(hasGlob('a\\*'), false)
  assert.equal(hasGlob('[ab'), false)
})

test('globToRegExp (case-sensitive, like zsh)', () => {
  assert.ok(globToRegExp('*.png').test('cat.png'))
  assert.ok(!globToRegExp('*.png').test('cat.PNG'))
  assert.ok(globToRegExp('?.txt').test('a.txt'))
  assert.ok(!globToRegExp('?.txt').test('ab.txt'))
  assert.ok(globToRegExp('[ab]*').test('banana'))
  assert.ok(!globToRegExp('[!ab]*').test('banana'))
  assert.ok(globToRegExp('사진*').test('사진1.jpg'))
  assert.ok(globToRegExp('a\\*b').test('a*b'))
  assert.ok(!globToRegExp('a\\*b').test('axb'))
})

test('raw word text is kept for display', () => {
  const { tokens } = tokenize('cat "내 일기.txt"')
  assert.equal(tokens[1].raw, '"내 일기.txt"')
})
