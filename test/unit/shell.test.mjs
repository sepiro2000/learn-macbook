import test from 'node:test'
import assert from 'node:assert/strict'
import { Shell, continuationKind, continuationPrompt } from '../../site/js/terminal/shell.js'
import { VFS } from '../../site/js/terminal/vfs.js'
import { createVfs } from '../../site/js/terminal/presets.js'

const NOW = Date.UTC(2026, 11, 13, 8, 14, 3)

function make(spec = 'home-basic', opts = {}) {
  const vfs = createVfs(spec, { now: () => NOW })
  const sh = new Shell({ vfs, clock: () => NOW, ...opts })
  return { vfs, sh, run: (line) => sh.runSync(line) }
}

test('run is async and returns the full result shape', async () => {
  const { sh } = make()
  const r = await sh.run('pwd')
  assert.equal(r.stdout, '/Users/me\n')
  assert.equal(r.stderr, '')
  assert.equal(r.exitCode, 0)
  assert.deepEqual(r.argv, ['pwd'])
  assert.equal(r.cmd, 'pwd')
  assert.deepEqual(r.notes, [])
  assert.deepEqual(r.output, [{ stream: 'stdout', text: '/Users/me\n' }])
  assert.equal(r.cwd, '/Users/me')
})

test('empty lines do nothing and are not in history', () => {
  const { run, sh } = make()
  const r = run('   ')
  assert.equal(r.exitCode, 0)
  assert.equal(r.cmd, '')
  assert.equal(sh.history.length, 0)
})

test('prompt is zsh %n@%m %1~ %#', () => {
  const { sh, run } = make('school')
  assert.deepEqual(sh.prompt(), { user: 'me@MacBook-Air', path: '~', symbol: '%' })
  assert.equal(sh.promptText(), 'me@MacBook-Air ~ %')
  run('cd Documents/학교/6학년')
  assert.equal(sh.prompt().path, '6학년')
  run('cd /')
  assert.equal(sh.prompt().path, '/')
  run('cd /Users')
  assert.equal(sh.prompt().path, 'Users')
  const custom = new Shell({ vfs: new VFS({ username: 'jiwoo' }), hostname: 'Jiwoo-MacBook-Air' })
  assert.equal(custom.promptText(), 'jiwoo@Jiwoo-MacBook-Air ~ %')
})

test('cwd option and setter canonicalize case', () => {
  const { sh } = make('home-basic')
  sh.cwd = '~/desktop'
  assert.equal(sh.cwd, '/Users/me/Desktop')
  const other = new Shell({ vfs: createVfs('school'), cwd: '~/Documents/학교' })
  assert.equal(other.cwd, '/Users/me/Documents/학교')
})

test('case-insensitive paths: cd desktop works and cwd keeps the stored case', () => {
  const { run, sh } = make()
  run('cd desktop')
  assert.equal(sh.cwd, '/Users/me/Desktop')
  assert.equal(run('pwd').stdout, '/Users/me/Desktop\n')
  assert.equal(run('cat 할일.TXT').exitCode, 0)
})

test('uppercase command names: LS runs (case-insensitive disk), CD does nothing', () => {
  const { run, sh } = make()
  const ls = run('LS')
  assert.equal(ls.exitCode, 0)
  assert.match(ls.stdout, /Desktop/)
  assert.ok(ls.notes.some((n) => n.tone === 'tip'))
  const cd = run('CD Desktop')
  assert.equal(cd.exitCode, 0)
  assert.equal(sh.cwd, '/Users/me', 'CD runs /usr/bin/cd in a subshell: no move')
})

test('; && || chains return the combined output and the last command', () => {
  const { run, sh } = make()
  const r = run('cd Desktop; pwd; ls')
  assert.equal(r.stdout, '/Users/me/Desktop\n고양이.jpg      할일.txt\n')
  assert.equal(r.cmd, 'ls')
  assert.deepEqual(r.argv, ['ls'])
  assert.equal(r.blocks.length, 1)
  const and = run('cd nope && pwd')
  assert.equal(and.stdout, '')
  assert.equal(and.cmd, 'cd')
  assert.equal(and.exitCode, 1)
  const or = run('cd nope || pwd')
  assert.equal(or.stdout, '/Users/me/Desktop\n')
  assert.equal(or.exitCode, 0)
  assert.equal(or.output[0].stream, 'stderr', 'output keeps the real order')
  assert.equal(sh.cwd, '/Users/me/Desktop')
})

test('pipes into grep/head/tail/wc/sort; other targets are explained', () => {
  const { run } = make('practice')
  run('cd practice')
  assert.equal(run('ls | grep 일').stdout, '일기.txt\n')
  assert.equal(run('ls | head -n 2').stdout, '강아지.png\n고양이.jpg\n', 'ls prints one per line into a pipe')
  assert.equal(run('ls | wc -l').stdout, '       8\n')
  assert.equal(run('cat 메모.txt | sort -r').stdout, '줄넘기 100번\n우유 사 오기\n')
  assert.equal(run('echo hello | tail -n 1').stdout, 'hello\n')
  const bad = run('ls | rm')
  assert.equal(bad.exitCode, 1)
  assert.ok(bad.notes.some((n) => n.text.includes('grep')))
})

test('redirects: > truncates first, >> appends, 2> and < work, errors match zsh', () => {
  const { run, vfs } = make()
  run('echo 하나 > a.txt')
  run('echo 둘 >> a.txt')
  assert.equal(vfs.read('~/a.txt'), '하나\n둘\n')
  run('echo 셋 > a.txt')
  assert.equal(vfs.read('~/a.txt'), '셋\n')
  const ls = run('ls > list.txt')
  assert.equal(ls.stdout, '')
  assert.equal(ls.blocks.length, 0)
  assert.match(vfs.read('~/list.txt'), /^Desktop\nDocuments\n/, 'one name per line when not a terminal')
  assert.match(vfs.read('~/list.txt'), /\nlist\.txt\n/, 'zsh creates the file before ls runs')
  const missing = run('cat nope > b.txt')
  assert.equal(missing.stderr, 'cat: nope: No such file or directory\n')
  assert.equal(vfs.read('~/b.txt'), '')
  assert.equal(run('cat nope 2> /dev/null').stderr, '')
  run('cat nope 2> err.txt')
  assert.equal(vfs.read('~/err.txt'), 'cat: nope: No such file or directory\n')
  assert.equal(run('wc -l < a.txt').stdout, '       1\n')
  assert.equal(run('echo x > Desktop').stderr, 'zsh: is a directory: Desktop\n')
  assert.equal(run('echo x > nope/a.txt').stderr, 'zsh: no such file or directory: nope/a.txt\n')
  const ro = run('echo x > /etc/x')
  assert.equal(ro.stderr, 'zsh: permission denied: /etc/x\n')
  assert.deepEqual(ro.argv, ['echo', 'x'])
  assert.equal(run('echo hi >').stderr, "zsh: parse error near `\\n'\n")
})

test('globbing: *, ?, [..], dotfiles hidden, case-sensitive, sorted, no match aborts', () => {
  const { run, vfs } = make({ 'b.png': '@art:b', 'a.png': '@art:a', 'C.PNG': '@art:c', '.h.png': '@art:h', 'x1.txt': '', 'x2.txt': '', 'd/': { 'in.txt': '' } })
  assert.deepEqual(run('echo *.png').argv, ['echo', 'a.png', 'b.png'])
  assert.deepEqual(run('echo .*.png').argv, ['echo', '.h.png'])
  assert.deepEqual(run('echo x?.txt').argv, ['echo', 'x1.txt', 'x2.txt'])
  assert.deepEqual(run('echo x[2].txt').argv, ['echo', 'x2.txt'])
  assert.deepEqual(run('echo d/*').argv, ['echo', 'd/in.txt'])
  assert.deepEqual(run('echo ~/d/*.txt').argv, ['echo', '/Users/me/d/in.txt'])
  assert.deepEqual(run('echo "*.png"').argv, ['echo', '*.png'], 'quoted glob is literal')
  const none = run('rm *.gif')
  assert.equal(none.stderr, 'zsh: no matches found: *.gif\n')
  assert.equal(none.exitCode, 1)
  assert.equal(none.cmd, 'rm')
  assert.ok(vfs.exists('~/a.png'), 'command never ran')
  run('mkdir 사진 && mv *.png 사진')
  assert.ok(vfs.exists('~/사진/a.png') && vfs.exists('~/사진/b.png') && vfs.exists('~/C.PNG'))
})

test('spaces in names: two folders vs quotes, and a hint when names were split', () => {
  const { run, vfs } = make()
  run('mkdir 내 게임')
  assert.ok(vfs.exists('~/내') && vfs.exists('~/게임') && !vfs.exists('~/내 게임'))
  run('mkdir "내 게임"')
  run('echo 안녕 > "내 게임/인사.txt"')
  assert.equal(run('cat 내\\ 게임/인사.txt').stdout, '안녕\n')
  const split = run('cat 내 게임/인사.txt')
  assert.equal(split.stderr, 'cat: 내: Is a directory\ncat: 게임/인사.txt: No such file or directory\n')
  assert.ok(split.notes.some((n) => n.text.includes('cat "내 게임/인사.txt"')))
  const r = run('cd 내 게임')
  assert.equal(r.stderr, 'cd: string not in pwd: 내\n')
  assert.ok(r.notes.some((n) => n.text.includes('cd "내 게임"')))
  run('cd "내 게임"')
  assert.equal(run('pwd').stdout, '/Users/me/내 게임\n')
})

test('unclosed quote: friendly error, nothing runs', () => {
  const { run, vfs } = make()
  const r = run('mkdir "내 게임')
  assert.equal(r.stderr, 'zsh: unmatched "\n')
  assert.equal(r.exitCode, 1)
  assert.ok(r.notes.some((n) => n.text.includes('dquote>')))
  assert.ok(!vfs.exists('~/내 게임'))
})

test('Korean-mode typos: command and path suggestions', () => {
  const { run } = make('school')
  const r = run('ㅣㄴ')
  assert.equal(r.stderr, 'zsh: command not found: ㅣㄴ\n')
  assert.equal(r.exitCode, 127)
  const h = r.notes.find((n) => n.kind === 'hangul')
  assert.deepEqual(h, { kind: 'hangul', text: '한/영 전환을 안 했나 봐요. 혹시 `ls`를 치려던 거예요?', suggestion: 'ls' })
  assert.ok(r.notes.some((n) => n.kind === 'explain'))
  for (const [typed, want] of [['ㅊㅇ', 'cd'], ['ㅔㅈㅇ', 'pwd'], ['ㅡㅏ약', 'mkdir'], ['새ㅕ초', 'touch']]) {
    assert.equal(run(typed).notes.find((n) => n.kind === 'hangul')?.suggestion, want, typed)
  }
  // 경로 오타: suggestion(명령 이름용) 대신 path(고친 경로)와 fix(고친 줄 전체)를 줘요
  const arg = run('cd Documents/gkrry')
  assert.equal(arg.stderr, 'cd: no such file or directory: Documents/gkrry\n')
  const argNote = arg.notes.find((n) => n.kind === 'hangul')
  assert.equal(argNote.suggestion, undefined)
  assert.equal(argNote.path, 'Documents/학교')
  assert.equal(argNote.fix, 'cd Documents/학교')
  assert.match(argNote.text, /`cd Documents\/학교`/)
  // ~ 와 따옴표는 친 그대로 두고 틀린 조각만 고쳐요
  assert.equal(run('cd ~/Documents/gkrry').notes.find((n) => n.kind === 'hangul').fix, 'cd ~/Documents/학교')
  assert.equal(run('ls "Documents/gkrry"').notes.find((n) => n.kind === 'hangul').fix, 'ls "Documents/학교"')
  // 대소문자 없이 찾았어도 제안은 진짜 이름 그대로
  assert.equal(run('cd ㅇㅐㅊㅕㅡ둣ㄴ').notes.find((n) => n.kind === 'hangul').fix, 'cd Documents')
  assert.match(run('cd ㅇㅐㅊㅕㅡ둣ㄴ/gkrry').notes.find((n) => n.kind === 'hangul').text, /섞여/)
  run('cd ~/Documents/학교')
  const qwerty = run('cat tlrksvy.txt')
  const qNote = qwerty.notes.find((n) => n.kind === 'hangul')
  assert.equal(qNote.path, '시간표.txt')
  assert.equal(qNote.fix, 'cat 시간표.txt')
  assert.equal(run('ㄷ초ㅐ').notes.find((n) => n.kind === 'hangul').suggestion, 'echo')
})

test('command not found: typo suggestion and "you typed a folder name" help', () => {
  const { run } = make()
  const sl = run('sl')
  assert.equal(sl.notes[0].suggestion, 'ls')
  const desk = run('Desktop')
  assert.equal(desk.stderr, 'zsh: command not found: Desktop\n')
  assert.ok(desk.notes[0].text.includes('cd Desktop'))
})

test('running by path: /bin/ls works, plain files are not programs', () => {
  const { run } = make()
  assert.match(run('/bin/ls').stdout, /Desktop/)
  const notProgram = run('./Desktop/할일.txt')
  assert.equal(notProgram.stderr, 'zsh: permission denied: ./Desktop/할일.txt\n')
  assert.equal(run('./nope').stderr, 'zsh: no such file or directory: ./nope\n')
})

test('variables: $HOME $USER $PWD $? are expanded per command', () => {
  const { run } = make()
  assert.equal(run('echo $HOME $USER').stdout, '/Users/me me\n')
  assert.equal(run('cd Desktop; echo $PWD').stdout, '/Users/me/Desktop\n')
  run('ls nope')
  assert.equal(run('echo $?').stdout, '1\n')
})

test('words keep what the child typed (before ~ and * expansion)', () => {
  const { run } = make()
  const r = run('cd ~')
  assert.deepEqual(r.argv, ['cd', '/Users/me'])
  assert.deepEqual(r.words, ['cd', '~'])
  assert.deepEqual(run('ls "내 폴더" D*').words, ['ls', '내 폴더', 'D*'])
})

test('history keeps every line in order', () => {
  const { run, sh } = make()
  run('pwd')
  run('ls -a')
  run('cd nope')
  assert.deepEqual(sh.history, ['pwd', 'ls -a', 'cd nope'])
})

test('tab completion: commands, unique paths, ambiguous prefixes, quoting', () => {
  const { sh, vfs } = make('practice')
  vfs.mkdir('~/practice/내 게임')
  sh.cwd = '~/practice'
  assert.deepEqual(sh.complete('mk'), { line: 'mkdir ', cursor: 6, options: [], completed: 'mkdir ' })
  assert.deepEqual(sh.complete('c').options, ['cal', 'cat', 'cd', 'clear', 'cp'])
  assert.equal(sh.complete('cd 빈').line, 'cd 빈폴더/')
  assert.equal(sh.complete('cat 일').line, 'cat 일기.txt ')
  assert.equal(sh.complete('cd 내').line, 'cd 내\\ 게임/')
  assert.equal(sh.complete('cat "내').line, 'cat "내 게임/"')
  const amb = sh.complete('cd ~/D')
  assert.equal(amb.line, 'cd ~/D')
  assert.deepEqual(amb.options, ['Desktop/', 'Documents/', 'Downloads/'])
  assert.equal(sh.complete('cd ~/Doc').line, 'cd ~/Documents/')
  assert.equal(sh.complete('cd ~/desk').line, 'cd ~/Desktop/', 'falls back to case-insensitive like the Mac disk')
  assert.equal(sh.complete('cat .').line, 'cat .숨은파일 ')
  assert.deepEqual(sh.complete('cd ').options, ['내 게임/', '빈폴더/', '사진/'], 'cd only offers folders')
  const mid = sh.complete('cat 메 > x.txt', 5)
  assert.equal(mid.line, 'cat 메모.txt  > x.txt')
  assert.equal(mid.cursor, 11)
  assert.deepEqual(sh.complete('zzz').options, [])
})

test('cd - prints the new directory with ~, OLDPWD works', () => {
  const { run } = make()
  run('cd Desktop')
  run('cd /tmp')
  assert.equal(run('cd -').stdout, '~/Desktop\n')
  assert.equal(run('cd -').stdout, '/tmp\n')
})

test('glob(): direct API', () => {
  const { sh } = make({ 'Desktop/': { 'a.txt': '', 'b.txt': '' } })
  assert.deepEqual(sh.glob('Desktop/*.txt'), ['Desktop/a.txt', 'Desktop/b.txt'])
  assert.deepEqual(sh.glob('/Users/me/Desk*/'), ['/Users/me/Desktop/'])
  assert.deepEqual(sh.glob('nope/*'), [])
})

test('no endless copies: a folder cannot be copied or moved into itself', () => {
  const { run, vfs } = make()
  assert.equal(run('cp -r / x').stderr, 'cp: x: Invalid argument\n')
  assert.equal(run('cp -r ~ ~/backup').exitCode, 1)
  assert.ok(!vfs.exists('~/backup') && !vfs.exists('~/x'))
  assert.equal(run('mv practice practice/x').stderr, 'mv: rename practice to practice/x: Invalid argument\n')
})

test('when the current folder is deleted, ls shows nothing and a note says how to get home', () => {
  const { run, sh } = make()
  run('mkdir -p a/b && cd a/b')
  const r = run('rm -r ~/a')
  assert.ok(r.notes.some((n) => n.text.includes('cd ~')))
  const ls = run('ls')
  assert.equal(ls.stdout + ls.stderr, '')
  assert.equal(ls.exitCode, 0)
  run('cd')
  assert.equal(sh.cwd, '/Users/me')
})

test('Finder names (데스크탑, 사진 …) get a "use the real name" hint with a fixed line', () => {
  const { run } = make('school')
  const r = run('cd 데스크탑')
  assert.equal(r.stderr, 'cd: no such file or directory: 데스크탑\n')
  assert.equal(r.exitCode, 1)
  const tip = r.notes.find((n) => n.tone === 'tip')
  assert.match(tip.text, /Finder/)
  assert.match(tip.text, /`Desktop`/)
  assert.equal(tip.fix, 'cd Desktop')
  assert.equal(tip.path, 'Desktop')
  assert.equal(run('ls 사진').notes.find((n) => n.tone === 'tip')?.fix, 'ls Pictures')
  assert.equal(run('cd 문서/학교').notes.find((n) => n.tone === 'tip')?.fix, 'cd Documents/학교')
  assert.equal(run('ls ~/다운로드').notes.find((n) => n.tone === 'tip')?.fix, 'ls ~/Downloads')
  assert.equal(run('cd 바탕화면').notes.find((n) => n.tone === 'tip')?.fix, 'cd Desktop')
  assert.equal(run('cd /사용자').notes.find((n) => n.tone === 'tip')?.fix, 'cd /Users')
  // 별명이 아닌 이름은 원래 안내 그대로
  const other = run('cd 숙제')
  assert.ok(!other.notes.some((n) => n.fix))
  assert.match(other.notes[0].text, /`ls`로 지금 있는 것들을/)
})

test('Korean-mode notes teach caps lock (as unit 1 does) and control + space', () => {
  const { run } = make()
  for (const line of ['ㅣㄴ', 'ㄴㅇ', '안녕']) {
    const text = run(line).notes.map((n) => n.text).join(' ')
    assert.match(text, /`caps lock` 키를 짧게/, line)
    assert.match(text, /`control` \+ `스페이스 바`/, line)
    assert.match(text, /한\/영을 바꿔요 \(안 되면 `control` \+ `스페이스 바`\)\. 메뉴 막대의 A\/한 표시로 확인해요/, line) // 사이트 공통 문구 (SPEC §2)
    assert.ok(!text.includes('🌐'), line)
  }
})

test('interactive: an unclosed quote waits with dquote> instead of failing (like real zsh)', () => {
  const { sh, vfs } = make({ 'Documents/': { '내 폴더/': {} } })
  const first = sh.runSync('cd "Documents/내 폴더', { interactive: true })
  assert.equal(first.incomplete, 'dquote')
  assert.equal(first.ps2, 'dquote> ')
  assert.equal(first.stdout + first.stderr, '')
  assert.deepEqual(first.output, [])
  assert.deepEqual(sh.history, [], 'nothing runs or enters history yet')
  assert.ok(first.notes.some((n) => n.text.includes('dquote>') && n.text.includes('control')), 'first time: 깜빡이 explains dquote> and control+C')
  const again = sh.runSync('echo "또', { interactive: true })
  assert.equal(again.incomplete, 'dquote')
  assert.deepEqual(again.notes, [], 'the note shows only the first time')
  assert.equal(sh.runSync("echo 'a", { interactive: true }).incomplete, 'quote')
  // return 을 눌러 이어 친 줄: 줄바꿈이 이름에 들어가서 cd 가 실패해요 (진짜 zsh 와 같아요)
  const joined = sh.runSync('cd "Documents/내 폴더\n"', { interactive: true })
  assert.equal(joined.incomplete, undefined)
  assert.equal(joined.exitCode, 1)
  assert.equal(joined.stderr, 'cd: no such file or directory: Documents/내 폴더\n\n')
  assert.equal(joined.notes.length, 1)
  assert.equal(joined.notes[0].fix, 'cd "Documents/내 폴더"')
  assert.equal(sh.cwd, vfs.home)
  assert.deepEqual(sh.history, ['cd "Documents/내 폴더\n"'])
  // 한 줄로 닫으면 그냥 돼요
  assert.equal(sh.runSync('cd "Documents/내 폴더"', { interactive: true }).exitCode, 0)
  assert.equal(sh.cwd, `${vfs.home}/Documents/내 폴더`)
})

test('interactive: pipe>, cmdand>, cmdor> and a trailing backslash also wait; joined lines run', () => {
  const { sh } = make()
  for (const [line, kind, ps2] of [['ls |', 'pipe', 'pipe> '], ['cd Desktop &&', 'cmdand', 'cmdand> '], ['pwd ||', 'cmdor', 'cmdor> '], ['echo a \\', 'backslash', '> ']]) {
    const r = sh.runSync(line, { interactive: true })
    assert.equal(r.incomplete, kind, line)
    assert.equal(r.ps2, ps2, line)
  }
  assert.equal(sh.runSync('ls |\ngrep Do', { interactive: true }).stdout, 'Documents\nDownloads\n')
  assert.equal(sh.runSync('echo a \\\nb', { interactive: true }).stdout, 'a b\n', 'backslash-newline disappears')
  assert.equal(sh.runSync('echo "a\\\nb"', { interactive: true }).stdout, 'ab\n', 'inside double quotes too')
  assert.equal(sh.runSync('echo "첫 줄\n둘째 줄"', { interactive: true }).stdout, '첫 줄\n둘째 줄\n')
})

test('non-interactive runs (content checks) keep the one-line error', () => {
  const { sh } = make()
  const r = sh.runSync('echo "hi')
  assert.equal(r.incomplete, undefined)
  assert.equal(r.stderr, 'zsh: unmatched "\n')
  assert.equal(continuationKind({ code: 'unclosed-quote', quote: '{' }), null, '${ stays a friendly error')
  assert.equal(continuationKind(null), null)
  assert.equal(continuationPrompt('dquote'), 'dquote> ')
  assert.equal(continuationPrompt('backslash'), '> ')
})
