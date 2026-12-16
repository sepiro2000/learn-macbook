// Shell: 한 줄을 받아 실행하고 결과(출력, 종료 코드, 깜빡이 풀이)를 돌려줘요. (zsh 흉내)
// DOM 없이 node에서도 동작해요. 스스로는 이벤트를 내지 않아요(vfs 가 'change'를 내요).
//
//   const sh = new Shell({ vfs, username:'me', hostname:'MacBook-Air', clock, claudeEnabled })
//   sh.cwd                          지금 위치 (절대 경로, 저장된 대소문자 그대로)
//   sh.prompt()                     { user:'me@MacBook-Air', path:'~', symbol:'%' }
//   await sh.run('ls -la')          결과 객체 (아래 run 설명)
//   await sh.run(line, { interactive: true })   진짜 터미널처럼: 따옴표를 안 닫았으면 실행하지 않고
//                                   result.incomplete('dquote'…) + result.ps2('dquote> ')를 돌려줘요
//   sh.complete(line, cursor)       Tab 자동완성
//   sh.history                      친 줄 배열
import { VFS } from './vfs.js'
import { parseLine, expandWord, globToRegExp, hasGlob, unescapeGlob } from './parser.js'
import {
  COMMANDS, PIPE_TARGETS, NOT_INSTALLED, REAL_BUT_UNSUPPORTED, ERRNO,
  caseInsensitiveExternal, suggestCommand, treeText, shellQuote, commandNames, writeDenied, qj,
} from './commands.js'
import { looksLikeKoreanTypo, hasHangul } from './hangul.js'

const q = (text) => '`' + text + '`'
/**
 * 입력 소스 바꾸는 법. 한국어로 처음 설정한 맥은 보통 caps lock 한/영 전환이 켜져 있고(docs/research/critic.md),
 * control+스페이스 바는 설정과 상관없이 돼요(macos-facts.md). 사이트 공통 한/영 문구(SPEC §2)와 같아요.
 */
const INPUT_SWITCH = '`caps lock` 키를 짧게 눌러 한/영을 바꿔요 (안 되면 `control` + `스페이스 바`). 메뉴 막대의 A/한 표시로 확인해요.'

/**
 * 줄이 덜 끝났을 때(zsh 의 PS2 '%_> ') 보여 줄 이어 받기 상태 → 'dquote' | 'quote' | 'pipe' | 'cmdand' | 'cmdor' | 'backslash' | null
 * (닫지 않은 ${ 나 $( 같은 것은 이어 받지 않고 지금처럼 친절한 오류로 보여 줘요)
 */
export function continuationKind(error) {
  if (!error) return null
  if (error.code === 'unclosed-quote') return error.quote === '"' ? 'dquote' : error.quote === "'" ? 'quote' : null
  if (error.code === 'backslash') return 'backslash'
  if (error.code === 'continuation' && ['pipe', 'cmdand', 'cmdor'].includes(error.kind)) return error.kind
  return null
}

/** 이어 받기 프롬프트 글자: 'dquote' → 'dquote> ', 'backslash' → '> ' (zsh 기본 PS2 와 같아요) */
export function continuationPrompt(kind) {
  return kind === 'backslash' || !kind ? '> ' : `${kind}> `
}

/** 이어 받기 상태를 처음 만났을 때 깜빡이 풀이 (진짜 터미널에는 안 나와요) */
const CONTINUATION_NOTE = {
  dquote: `큰따옴표(${q('"')})를 열고 아직 닫지 않아서, 터미널이 ${q('dquote>')}를 보여 주며 나머지를 기다려요. 여기서 return을 누르면 줄바꿈까지 이름에 들어가 버려요. ${q('control')} + ${q('C')}로 빠져나온 다음, 따옴표를 짝 맞춰 한 줄로 다시 쳐요.`,
  quote: `작은따옴표(${q("'")})를 열고 아직 닫지 않아서, 터미널이 ${q('quote>')}를 보여 주며 나머지를 기다려요. 여기서 return을 누르면 줄바꿈까지 이름에 들어가 버려요. ${q('control')} + ${q('C')}로 빠져나온 다음, 따옴표를 짝 맞춰 한 줄로 다시 쳐요.`,
  pipe: `${q('|')} 뒤에 올 명령을 기다리고 있어요(${q('pipe>')}). 이어서 명령을 치고 return을 누르거나, ${q('control')} + ${q('C')}로 취소해요.`,
  cmdand: `${q('&&')} 뒤에 올 명령을 기다리고 있어요(${q('cmdand>')}). 이어서 명령을 치고 return을 누르거나, ${q('control')} + ${q('C')}로 취소해요.`,
  cmdor: `${q('||')} 뒤에 올 명령을 기다리고 있어요(${q('cmdor>')}). 이어서 명령을 치고 return을 누르거나, ${q('control')} + ${q('C')}로 취소해요.`,
  backslash: `줄 끝의 ${q('\\')}는 "다음 줄에 이어서 칠게요"라는 뜻이라 ${q('>')}가 나왔어요. 이어서 치고 return을 누르거나, ${q('control')} + ${q('C')}로 취소해요.`,
}

/** 따옴표만 벗긴, 친 그대로의 단어 (~ 와 * 를 펼치기 전) */
function typedWord(word) {
  return word.parts.map((p) => (p.tilde ? '~' : 'var' in p ? '$' + p.var : p.text)).join('')
}
const byCodepoint = (a, b) => (a < b ? -1 : a > b ? 1 : 0)

export class Shell {
  /**
   * @param {object} opts
   *   vfs           VFS 인스턴스 (없으면 새로 만들어요)
   *   username      프롬프트 이름 (기본: vfs.username)
   *   hostname      기본 'MacBook-Air'
   *   clock         () => number(ms) | Date — date/cal/ls -l 용 (테스트에서 시각 고정)
   *   claudeEnabled true 면 `claude` 가 result.enterMode = 'claude' 를 돌려줘요 (기본 false)
   *   env           추가 환경 변수
   *   cwd           시작 위치 ('~/Desktop' 처럼 써도 돼요)
   */
  constructor({ vfs, username, hostname = 'MacBook-Air', clock, claudeEnabled = false, env = {}, cwd } = {}) {
    this.vfs = vfs ?? new VFS({ username })
    this.username = VFS.cleanUsername(username ?? this.vfs.username)
    this.hostname = hostname
    this.clock = clock ?? (() => Date.now())
    this.claudeEnabled = Boolean(claudeEnabled)
    this.env = { ...env }
    this.history = []
    this.session = {}
    this.lastExit = 0
    this.oldpwd = null
    this._cwd = this.vfs.home
    if (cwd) this.cwd = cwd
  }

  get home() {
    return this.vfs.home
  }

  get cwd() {
    return this._cwd
  }

  set cwd(path) {
    this._cwd = this.vfs.canonical(this.vfs.resolve(path, this._cwd ?? this.vfs.home))
  }

  now() {
    const t = this.clock()
    return t instanceof Date ? t.getTime() : Number(t)
  }

  /** zsh 기본 프롬프트 '%n@%m %1~ %#' → { user, path, symbol } */
  prompt() {
    const cwd = this.cwd
    let path
    if (cwd === this.home) path = '~'
    else if (cwd === '/') path = '/'
    else path = cwd.slice(cwd.lastIndexOf('/') + 1)
    return { user: `${this.username}@${this.hostname}`, path, symbol: '%' }
  }

  /** 'me@MacBook-Air ~ %' */
  promptText() {
    const p = this.prompt()
    return `${p.user} ${p.path} ${p.symbol}`
  }

  /** 환경 변수 읽기 ($HOME, $USER, $PWD, $? …) */
  getenv(name) {
    const base = {
      HOME: this.home, USER: this.username, LOGNAME: this.username, PWD: this.cwd, OLDPWD: this.oldpwd ?? this.cwd,
      SHELL: '/bin/zsh', PATH: '/usr/local/bin:/usr/bin:/bin:/usr/sbin:/sbin', LANG: 'ko_KR.UTF-8',
      TERM: 'xterm-256color', TERM_PROGRAM: 'Apple_Terminal', HOST: this.hostname, '?': String(this.lastExit),
      $: '4242', 0: '-zsh', '#': '0', SHLVL: '1', ZSH_VERSION: '5.9',
    }
    if (Object.hasOwn(this.env, name)) return this.env[name]
    return base[name]
  }

  /**
   * 한 줄 실행.
   * → { line, stdout, stderr, exitCode, argv, cmd, cwd, words,
   *     notes: [{ kind:'explain', text, tone:'error'|'tip'|'info'|'danger' }
   *             | { kind:'hangul', text, suggestion }            // 명령 이름 오타: suggestion = 고친 명령 이름 ('ㅣㄴ' → 'ls')
   *             | { kind:'hangul', text, path, fix? }],          // 경로 오타: path = 고친 경로, fix = 고친 줄 전체 ('cd Documents/학교')
   *     output: [{ stream:'stdout'|'stderr', text, block? }]   ← 순서대로 (block 이 있으면 그 text 대신 그려도 돼요)
   *     blocks: [block…]  (grid | long | calendar | tree)
   *     colorize?, clear?, open?, opens?, say?, sayVoice?, exit?, enterMode?, claudeArgs? }
   * ';' '&&' 로 이어진 줄은 출력을 합치고, argv/cmd/exitCode 는 마지막으로 실행한 명령 것이에요.
   */
  async run(line, opts) {
    return this.runSync(line, opts)
  }

  /**
   * run 과 같지만 동기로 돌려줘요 (콘텐츠 검사·테스트용).
   * opts.interactive: true 면 진짜 터미널처럼 덜 끝난 줄(닫지 않은 따옴표, 끝에 | && || \\)을 실행하지 않고
   *   { incomplete: 'dquote'|'quote'|'pipe'|'cmdand'|'cmdor'|'backslash', ps2: 'dquote> ' } 를 돌려줘요(출력 없음, 기록 안 함).
   *   화면은 ps2 프롬프트를 보여 주고, 다음 줄을 '\n'으로 이어 붙여 다시 run 해요. control+C 면 버려요.
   *   기본(false)은 zsh -c 처럼 'zsh: unmatched "' 오류예요 (콘텐츠 검사의 solution 은 늘 한 줄로 끝나요).
   */
  runSync(line, { interactive = false } = {}) {
    const text = String(line ?? '').replace(/[\r\n]+$/, '')
    const result = { line: text, stdout: '', stderr: '', exitCode: 0, argv: [], cmd: '', words: [], cwd: this.cwd, notes: [], output: [], blocks: [] }
    if (!text.trim()) return result
    const parsed = parseLine(text)
    const waiting = interactive ? continuationKind(parsed.error) : null
    if (waiting) {
      result.incomplete = waiting
      result.ps2 = continuationPrompt(waiting)
      const seen = (this.session.continuationNotes ??= new Set())
      if (!seen.has(waiting)) {
        seen.add(waiting)
        this.#explain(result, CONTINUATION_NOTE[waiting], 'info')
      }
      return result
    }
    this.history.push(text)
    if (parsed.error) {
      this.#parseError(result, parsed.error)
      this.lastExit = result.exitCode
    } else {
      for (const item of parsed.list) {
        if (item.sep === '&&' && this.lastExit !== 0) continue
        if (item.sep === '||' && this.lastExit === 0) continue
        const code = this.#pipeline(item.pipeline, result)
        this.lastExit = code
        result.exitCode = code
        if (result.exit) break
      }
    }
    // dquote> 에서 return 을 눌러 이름에 줄바꿈이 들어갔을 때
    if (result.exitCode !== 0 && (result.argv ?? []).some((a) => a.includes('\n'))) {
      const fix = text.replace(/\n/g, '')
      // 다른 풀이(이름 찾기 등)는 줄바꿈 때문에 헷갈리기만 해서 이 풀이 하나만 보여 줘요
      result.notes = [{ kind: 'explain', tone: 'error', text: `따옴표 안에서 return을 누르면 줄바꿈도 이름의 한 글자가 돼요. 그래서 끝에 줄바꿈이 붙은 다른 이름이 되었어요. 따옴표는 한 줄 안에서 닫아요: ${q(fix)}`, fix }]
    }
    if (!this.vfs.exists(this.cwd, 'dir') && !result.exit) {
      this.#explain(result, `지금 있던 폴더가 지워졌어요. ${q('cd ~')}를 쳐서 홈 폴더로 돌아가요.`, 'info')
    }
    result.stdout = result.output.filter((s) => s.stream === 'stdout').map((s) => s.text).join('')
    result.stderr = result.output.filter((s) => s.stream === 'stderr').map((s) => s.text).join('')
    result.blocks = result.output.filter((s) => s.block).map((s) => s.block)
    result.cwd = this.cwd
    return result
  }

  // ───────────────────────── 실행 ─────────────────────────

  #note(result, note) {
    if (!result.notes.some((n) => n.text === note.text)) result.notes.push(note)
  }

  #explain(result, text, tone = 'error') {
    this.#note(result, { kind: 'explain', text, tone })
  }

  #parseError(result, error) {
    result.exitCode = 1
    const say = (text, tone) => this.#explain(result, text, tone)
    if (error.code === 'unclosed-quote') {
      if (error.quote === '{') {
        say(`${qj('${', '을')} 열고 ${qj('}', '으로')} 닫지 않았어요. 짝을 맞춰 주세요.`)
        return
      }
      const kind = error.quote === '"' ? 'dquote' : 'quote'
      result.output.push({ stream: 'stderr', text: `zsh: unmatched ${error.quote}\n` })
      say(`따옴표(${error.quote})를 열고 닫지 않았어요. 진짜 터미널에서는 ${qj(kind + '>', '이')} 나타나서 나머지를 계속 기다려요(${q('control')} + ${q('C')}로 빠져나와요). 따옴표를 짝으로 닫고 다시 쳐 보세요.`)
    } else if (error.code === 'backslash') {
      say(`줄 끝의 ${qj('\\', '은')} "다음 줄에 이어서 칠게요"라는 뜻이에요. 진짜 터미널은 ${qj('>', '을')} 보여 주며 기다려요. ${qj('\\', '을')} 지우고 다시 쳐 보세요.`)
    } else if (error.code === 'continuation') {
      const sym = { pipe: '|', cmdand: '&&', cmdor: '||' }[error.kind]
      say(`${q(sym)} 뒤에 명령이 없어요. 진짜 터미널은 ${qj(error.kind + '>', '을')} 보여 주며 다음 명령을 기다려요. ${q(sym)} 뒤에 명령을 이어서 써 보세요.`)
    } else if (error.code === 'parse') {
      const near = error.near === '\\n' ? '\\n' : error.near
      result.output.push({ stream: 'stderr', text: `zsh: parse error near \`${near}'\n` })
      if (error.near === '\\n') say(`${q('>')} 뒤에 파일 이름이 없어요. 예: ${q('echo 안녕 > 인사.txt')}`)
      else say(`${q(error.near)} 앞에 명령이 없어요. 기호 앞뒤에 명령을 써 주세요.`)
    } else if (error.code === 'background') {
      say(`${q('&')} 하나는 "뒤에서 몰래 실행"이라는 뜻인데, 이 연습장에서는 안 돼요. 두 명령을 차례로 하려면 ${q('&&')}처럼 두 번 써요.`, 'info')
    } else if (error.code === 'subst') {
      say(`${q('$( )')}나 백틱 기호로 명령 결과를 끼워 넣는 기능은 이 연습장에서는 안 돼요.`, 'info')
    }
  }

  #pipeline(pipeline, result) {
    let stdin = null
    let code = 0
    for (let k = 0; k < pipeline.length; k++) {
      const simple = pipeline[k]
      const last = k === pipeline.length - 1
      // 1) 단어 펼치기 (~, $변수, {a,b}, 글롭)
      const argv = []
      for (const word of simple.words) {
        for (const field of expandWord(word, { home: this.home, env: (n) => this.getenv(n) })) {
          if (!field.glob) {
            argv.push(field.text)
            continue
          }
          const matches = this.glob(field.pattern)
          if (!matches.length) {
            result.argv = argv.length ? [...argv, field.text] : [field.text]
            result.cmd = result.argv[0]
            result.words = simple.words.map(typedWord)
            result.output.push({ stream: 'stderr', text: `zsh: no matches found: ${field.text}\n` })
            this.#explain(result, `${q(field.text)}에 맞는 이름이 하나도 없어서, 명령을 아예 실행하지 않았어요. ${qj('ls', '으로')} 이름을 먼저 확인해 보세요.`)
            return 1
          }
          argv.push(...matches)
        }
      }
      if (argv.length) {
        result.argv = argv
        result.cmd = argv[0]
        result.words = simple.words.map(typedWord)
      }
      // 2) 리디렉션 준비 (zsh 는 명령보다 먼저 파일을 열어요)
      let stdout = null // { abs, append } | 'null'
      let stderrTo = null
      for (const r of simple.redirects) {
        const target = expandWord(r.word, { home: this.home, env: (n) => this.getenv(n) }).map((f) => f.text).join(' ')
        if (r.op === '<') {
          const info = this.vfs.stat(this.vfs.resolve(target, this.cwd))
          if (!info || info.type === 'dir') {
            result.output.push({ stream: 'stderr', text: `zsh: ${info ? 'is a directory' : 'no such file or directory'}: ${target}\n` })
            this.#explain(result, `${q('<')} 뒤의 파일 ${qj(target, '을')} 읽을 수 없어요. 이름을 확인해 보세요.`)
            return 1
          }
          stdin = info.binary ? '' : this.vfs.read(info.path)
          continue
        }
        const opened = this.#openForWrite(result, target, r.op === '>>' || r.op === '2>>')
        if (opened === false) return 1
        if (r.op === '>' || r.op === '>>') stdout = opened
        else stderrTo = opened
      }
      if (!argv.length) {
        if (stdout && stdout !== 'null') {
          this.#explain(result, `명령 없이 ${q('>')}만 쓰면 진짜 zsh는 키보드로 칠 글을 기다려요(${q('control')} + ${q('D')}로 끝내요). 빈 파일을 만들 땐 보통 ${qj('touch', '을')} 써요.`, 'info')
        }
        result.argv = []
        result.cmd = ''
        code = 0
        continue
      }
      // 3) 파이프 뒤에 올 수 있는 명령인지
      if (k > 0 && !PIPE_TARGETS.includes(argv[0])) {
        this.#explain(result, `이 연습장에서는 ${q('|')} 뒤에 ${PIPE_TARGETS.filter((n) => n !== 'cat').map(q).join(', ')}만 쓸 수 있어요.`, 'info')
        return 1
      }
      // 4) 실행
      const toTerminal = last && !stdout
      const run = this.#exec(argv, { stdin, isTTY: toTerminal, result, line: result.line })
      code = run.code
      const outText = run.events.filter((e) => e.stream === 'stdout').map((e) => e.text).join('')
      for (const e of run.events) {
        if (e.stream === 'stderr') {
          if (stderrTo === 'null') continue
          if (stderrTo) this.vfs.write(stderrTo.abs, e.text, { append: true })
          else result.output.push(e)
        } else if (toTerminal) result.output.push(e)
      }
      if (stdout && stdout !== 'null') this.vfs.write(stdout.abs, outText, { append: true })
      stdin = last ? null : outText
      if (result.exit) break
    }
    return code
  }

  /** > 대상 파일을 열어요(> 이면 비워요). 실패하면 false */
  #openForWrite(result, target, append) {
    if (target === '/dev/null') return 'null'
    const abs = this.vfs.resolve(target, this.cwd)
    const fail = (msg) => {
      result.output.push({ stream: 'stderr', text: `zsh: ${msg}: ${target}\n` })
      return false
    }
    const info = this.vfs.stat(abs)
    if (info?.type === 'dir') {
      this.#explain(result, `${qj(target, '은')} 폴더라서 글을 담을 수 없어요. ${q('>')} 뒤에는 파일 이름을 써요. 예: ${q('> ' + shellQuote(target.replace(/\/+$/, '') + '/메모.txt'))}`)
      return fail('is a directory')
    }
    const denied = writeDenied(this.vfs, abs)
    if (denied) {
      this.#explain(result, `홈 폴더(${q('~')}) 밖은 맥이 지키는 곳이라 파일을 만들 수 없어요. ${qj('cd ~', '으로')} 홈 폴더에 돌아와서 해 보세요.`)
      return fail(ERRNO[denied].toLowerCase())
    }
    try {
      if (!info || !append) this.vfs.write(abs, '', { append: Boolean(info) && append })
    } catch (e) {
      if (e.code === 'ENOTDIR') {
        this.#explain(result, '경로 중간에 폴더가 아니라 파일이 있어요.')
        return fail('not a directory')
      }
      this.#explain(result, `파일을 담을 폴더가 없어요. 먼저 ${qj('mkdir', '으로')} 폴더를 만들거나, 이름을 다시 확인해 보세요.`)
      return fail('no such file or directory')
    }
    return { abs, append }
  }

  #exec(argv, { stdin, isTTY, result, line }) {
    const events = []
    const name = argv[0]
    const shell = this
    const ctx = {
      name,
      argv,
      args: argv.slice(1),
      line,
      sh: this,
      vfs: this.vfs,
      home: this.home,
      username: this.username,
      hostname: this.hostname,
      get cwd() {
        return shell.cwd
      },
      stdin,
      isTTY,
      session: this.session,
      flags: {},
      out: (text, block) => {
        if (text === '' && !block) return
        events.push(block ? { stream: 'stdout', text, block } : { stream: 'stdout', text })
      },
      err: (text) => events.push({ stream: 'stderr', text }),
      explain: (text, tone = 'error', extra = {}) => this.#note(result, { kind: 'explain', text, tone, ...extra }),
      hangul: (text, suggestion, extra = {}) => this.#note(result, { kind: 'hangul', text, ...(suggestion ? { suggestion } : {}), ...extra }),
      set: (key, value) => {
        if (key === 'clear' && value) {
          result.output = []
          events.length = 0
        }
        result[key] = value
      },
      abs: (path) => this.vfs.resolve(path, this.cwd),
      now: () => this.now(),
    }

    let cmd = COMMANDS.get(name)
    if (!cmd && name.toLowerCase() === 'cd') {
      // 맥에는 /usr/bin/cd 가 있어서 'CD'는 오류 없이 끝나지만, 위치는 그대로예요.
      this.#explain(result, `${qj(name, '은')} 아무 일도 하지 않아요. 폴더 이동은 소문자 ${q('cd')}로 해요.`, 'tip')
      return { code: 0, events }
    }
    if (!cmd) {
      const ci = caseInsensitiveExternal(name)
      if (ci) {
        cmd = ci
        this.#explain(result, `맥의 디스크는 대문자와 소문자를 구별하지 않아서 ${q(name)}도 ${q(ci.name)}로 실행됐어요. 그래도 명령은 소문자로 쓰는 게 약속이에요.`, 'tip')
      }
    }
    if (!cmd && name.includes('/')) return { code: this.#runPath(ctx, name), events }
    if (!cmd) return { code: this.#notFound(ctx, name, result, events), events }
    let code
    try {
      code = cmd.run(ctx) ?? 0
    } catch (e) {
      events.push({ stream: 'stderr', text: `${name}: ${e?.message ?? e}\n` })
      code = 1
    }
    return { code, events }
  }

  /** '/bin/ls' 나 './a.txt' 처럼 경로로 실행했을 때 → 종료 코드 */
  #runPath(ctx, name) {
    const abs = this.vfs.resolve(name, this.cwd)
    const info = this.vfs.stat(abs)
    if (!info) {
      ctx.err(`zsh: no such file or directory: ${name}\n`)
      ctx.explain(`이름이 ${q(name)}인 파일을 찾지 못했어요. 이름을 확인해 보세요.`)
      return 127
    }
    const base = info.name
    if (info.type === 'file' && info.exec && COMMANDS.has(base) && (info.path.startsWith('/bin/') || info.path.startsWith('/usr/bin/'))) {
      return COMMANDS.get(base).run({ ...ctx, name: base, argv: [base, ...ctx.args] }) ?? 0
    }
    ctx.err(`zsh: permission denied: ${name}\n`)
    if (info.type === 'dir') ctx.explain(`${qj(name, '은')} 폴더라서 실행할 수 없어요. 폴더로 들어가려면 ${qj('cd ' + shellQuote(name), '이에요')}.`)
    else ctx.explain(`이 파일은 실행하는 프로그램이 아니에요. 내용을 보려면 ${q('cat ' + shellQuote(name))}, 열려면 ${qj('open ' + shellQuote(name), '이에요')}.`)
    return 126
  }

  #notFound(ctx, name, result, events) {
    const err = () => events.push({ stream: 'stderr', text: `zsh: command not found: ${name}\n` })
    if (name === 'claude' && this.claudeEnabled) {
      result.enterMode = 'claude'
      result.claudeArgs = ctx.args
      return 0
    }
    if (Object.hasOwn(NOT_INSTALLED, name)) {
      err()
      this.#explain(result, NOT_INSTALLED[name], 'info')
      if (name === 'tree') {
        const label = ctx.args.find((a) => !a.startsWith('-'))
        const abs = label ? this.vfs.resolve(label, this.cwd) : this.cwd
        if (this.vfs.exists(abs, 'dir')) {
          const text = treeText(this.vfs, abs, label ?? '.', { all: ctx.args.includes('-a') })
          result.siteBlocks = [...(result.siteBlocks ?? []), { type: 'tree', path: this.vfs.canonical(abs), text, siteOnly: true }]
        }
      }
      return 127
    }
    if (Object.hasOwn(REAL_BUT_UNSUPPORTED, name)) {
      const [, what] = REAL_BUT_UNSUPPORTED[name]
      result.unsupported = true
      this.#explain(result, `${q(name)}(${what})은 진짜 맥에는 있는 명령이지만, 이 연습 터미널에서는 쓸 수 없어요. ${qj('help', '을')} 치면 여기서 쓸 수 있는 명령이 나와요.`, 'info')
      return 127
    }
    err()
    const typo = looksLikeKoreanTypo(name)
    const fixed = typo && (COMMANDS.has(typo) ? typo : COMMANDS.has(typo.toLowerCase()) ? typo.toLowerCase() : null)
    if (fixed) {
      this.#explain(result, `터미널은 영어 명령만 알아들어요. ${INPUT_SWITCH}`)
      this.#note(result, { kind: 'hangul', text: `한/영 전환을 안 했나 봐요. 혹시 ${qj(fixed, '을')} 치려던 거예요?`, suggestion: fixed })
      return 127
    }
    const here = this.vfs.stat(this.vfs.resolve(name, this.cwd))
    if (here) {
      if (here.type === 'dir') this.#explain(result, `${qj(name, '은')} 폴더 이름이에요. 터미널에서는 맨 앞에 명령을 써야 해요. 폴더로 들어가려면 ${qj('cd ' + shellQuote(name), '이에요')}.`)
      else this.#explain(result, `${qj(name, '은')} 파일 이름이에요. 터미널에서는 맨 앞에 명령을 써야 해요. 내용을 보려면 ${q('cat ' + shellQuote(name))}, 열려면 ${qj('open ' + shellQuote(name), '이에요')}.`)
      return 127
    }
    if (/^[\u3131-\u318e]+$/.test(name)) {
      this.#explain(result, `한/영 전환을 안 했나 봐요. 터미널 명령은 영어로 써요. ${INPUT_SWITCH} 바꾼 다음 다시 쳐 보세요.`)
      return 127
    }
    if (hasHangul(name)) {
      this.#explain(result, `터미널 명령은 영어로 써요. ${INPUT_SWITCH} 한글 이름의 폴더로 가려면 ${q('cd ' + shellQuote(name))}처럼 앞에 명령을 붙여요.`)
      return 127
    }
    const suggestion = suggestCommand(name)
    if (suggestion) {
      this.#note(result, { kind: 'explain', text: `이름이 ${q(name)}인 명령은 없어요. 혹시 ${qj(suggestion, '을')} 치려던 거예요? 철자를 한 글자씩 확인해 보세요.`, tone: 'error', suggestion })
      return 127
    }
    this.#explain(result, `이름이 ${q(name)}인 명령은 없어요. 철자를 한 글자씩 다시 확인해 보세요. ${qj('help', '을')} 치면 쓸 수 있는 명령이 나와요.`)
    return 127
  }

  // ───────────────────────── 글롭 ─────────────────────────

  /**
   * 글롭 패턴을 vfs에서 펼쳐요 (zsh 처럼 대소문자 구별, 점 파일은 패턴이 .으로 시작할 때만).
   * pattern 의 \ 는 그 글자를 글자 그대로 쓰라는 뜻이에요. → 친 모양 그대로의 경로 배열 (정렬됨)
   */
  glob(pattern) {
    const isAbs = pattern.startsWith('/')
    const trailing = /\/$/.test(pattern)
    const comps = pattern.split('/').filter(Boolean)
    let cands = [{ shown: isAbs ? '/' : '', abs: isAbs ? '/' : this.cwd }]
    for (const comp of comps) {
      const next = []
      for (const c of cands) {
        const join = (name) => ({
          shown: c.shown === '' ? name : c.shown.endsWith('/') ? c.shown + name : `${c.shown}/${name}`,
          abs: c.abs === '/' ? `/${name}` : `${c.abs}/${name}`,
        })
        if (!hasGlob(comp)) {
          const lit = unescapeGlob(comp)
          const j = join(lit)
          if (lit === '.' || lit === '..') j.abs = this.vfs.resolve(lit, c.abs)
          if (this.vfs.exists(j.abs)) next.push(j)
          continue
        }
        if (!this.vfs.exists(c.abs, 'dir')) continue
        const re = globToRegExp(comp)
        const dotOk = comp.startsWith('.') || comp.startsWith('\\.')
        for (const entry of this.vfs.list(c.abs, { all: true })) {
          if (entry.name.startsWith('.') && !dotOk) continue
          if (re.test(entry.name)) next.push(join(entry.name))
        }
      }
      cands = next
    }
    if (trailing) cands = cands.filter((c) => this.vfs.exists(c.abs, 'dir')).map((c) => ({ ...c, shown: c.shown + '/' }))
    if (!comps.length) return isAbs ? ['/'] : []
    return cands.map((c) => c.shown).sort(byCodepoint)
  }

  // ───────────────────────── 자동완성 ─────────────────────────

  /**
   * Tab 자동완성 (zsh 비슷하게): 하나면 끝까지 채우고(폴더는 '/', 파일은 ' '),
   * 여러 개면 겹치는 앞부분까지 채우고 후보(options)를 돌려줘요.
   * 대소문자가 맞는 게 없으면 대소문자를 무시하고 찾아요(맥 디스크처럼).
   * → { line, cursor, options[], completed }  (completed === line, SPEC 호환)
   */
  complete(line, cursor = String(line ?? '').length) {
    const src = String(line ?? '')
    const before = src.slice(0, cursor)
    const after = src.slice(cursor)
    const same = { line: src, cursor, options: [], completed: src }

    let wordStart = 0
    let words = 0
    let quote = null
    let firstWord = null
    for (let i = 0; i < before.length; i++) {
      const c = before[i]
      if (quote) {
        if (c === quote) quote = null
        else if (c === '\\' && quote === '"') i++
        continue
      }
      if (c === '\\') {
        i++
        continue
      }
      if (c === '"' || c === "'") {
        quote = c
        continue
      }
      if (/\s/.test(c) || ';|&<>'.includes(c)) {
        const w = before.slice(wordStart, i)
        if (w.trim()) {
          if (words === 0) firstWord = w
          words++
        }
        if (';|&'.includes(c)) {
          words = 0
          firstWord = null
        }
        wordStart = i + 1
      }
    }
    const raw = before.slice(wordStart)
    const openQuote = raw.startsWith('"') || raw.startsWith("'") ? raw[0] : null
    const prefix = raw.replace(/\\(.)/g, '$1').replace(/["']/g, '')

    const finish = (replacement, options) => {
      const newBefore = before.slice(0, wordStart) + replacement
      const out = newBefore + after
      return { line: out, cursor: newBefore.length, options, completed: out }
    }
    const lcp = (names) => {
      let p = names[0]
      for (const n of names) {
        let k = 0
        while (k < p.length && k < n.length && p[k].toLowerCase() === n[k].toLowerCase()) k++
        p = p.slice(0, k)
      }
      return p
    }

    // 명령 이름
    if (words === 0 && !prefix.includes('/') && !openQuote) {
      if (!prefix) return same
      const names = commandNames().filter((n) => n.startsWith(prefix))
      if (!names.length) return same
      if (names.length === 1) return finish(names[0] + ' ', [])
      const common = lcp(names)
      return finish(common.length > prefix.length ? common : raw, names)
    }

    // 경로
    const slash = prefix.lastIndexOf('/')
    const dirPart = slash >= 0 ? prefix.slice(0, slash + 1) : ''
    const basePart = slash >= 0 ? prefix.slice(slash + 1) : prefix
    const dirAbs = dirPart ? this.vfs.resolve(dirPart, this.cwd) : this.cwd
    if (!this.vfs.exists(dirAbs, 'dir')) return same
    const onlyDirs = ['cd', 'rmdir', 'pushd'].includes(firstWord)
    let entries = this.vfs.list(dirAbs, { all: basePart.startsWith('.') })
    if (onlyDirs) entries = entries.filter((e) => e.type === 'dir')
    let matches = entries.filter((e) => e.name.startsWith(basePart))
    if (!matches.length) matches = entries.filter((e) => e.name.toLowerCase().startsWith(basePart.toLowerCase()))
    if (!matches.length) return same

    const escape = (text) => text.replace(/([ \t"'\\()&;|<>*?[\]$`!{}#])/g, '\\$1')
    const render = (name, suffix, close) => {
      if (openQuote) return `${openQuote}${dirPart}${name}${close ? openQuote : ''}${close ? suffix : ''}`
      const dir = dirPart.startsWith('~') ? '~' + escape(dirPart.slice(1)) : escape(dirPart)
      return dir + escape(name) + suffix
    }
    if (matches.length === 1) {
      const m = matches[0]
      if (m.type === 'dir') return finish(openQuote ? `${openQuote}${dirPart}${m.name}/${openQuote}` : render(m.name, '/', false), [])
      return finish(render(m.name, ' ', true), [])
    }
    const options = matches.map((m) => m.name + (m.type === 'dir' ? '/' : ''))
    const common = lcp(matches.map((m) => m.name))
    if (common.length > basePart.length || common !== basePart) return finish(render(common, '', false), options)
    return { ...same, options }
  }
}
