// 명령 구현 (macOS의 zsh 내장 명령 + BSD 도구 흉내).
// 오류 문구는 실제 macOS와 똑같이 쓰고, 그 뒤에 깜빡이의 쉬운 한국어 풀이(notes)를 붙여요.
// DOM 없이 node에서도 동작해요.
//
// 명령 함수는 ctx 를 받아 종료 코드(숫자)를 돌려줘요. ctx 는 shell.js 가 만들어요:
//   ctx.args  ctx.argv  ctx.name  ctx.vfs  ctx.sh  ctx.cwd  ctx.home  ctx.username
//   ctx.stdin(문자열|null)  ctx.isTTY  ctx.line
//   ctx.out(text, block?)  ctx.err(text)  ctx.explain(text, tone?)  ctx.hangul(text, suggestion?, extra?)
//   ctx.set(key, value)  ctx.abs(path)  ctx.now()  ctx.session(한 번만 알려 줄 것 기록)
import { STANDARD_FOLDERS, APPLICATIONS, basename, dirname, extname, isStandardFolder } from './vfs.js'
import { hasHangul, toQwerty, toHangul } from './hangul.js'

/** VfsError 코드 → macOS 오류 문구 */
export const ERRNO = Object.freeze({
  ENOENT: 'No such file or directory',
  EEXIST: 'File exists',
  ENOTDIR: 'Not a directory',
  EISDIR: 'Is a directory',
  ENOTEMPTY: 'Directory not empty',
  EINVAL: 'Invalid argument',
  EACCES: 'Permission denied',
  EPERM: 'Operation not permitted',
  EROFS: 'Read-only file system',
})

/** 파이프(|) 뒤에 올 수 있는 명령 */
export const PIPE_TARGETS = Object.freeze(['grep', 'head', 'tail', 'wc', 'sort', 'cat'])

/** 연습장에서 쓰는 터미널 폭 (80×24) */
export const TERM_WIDTH = 80

// ───────────────────────── 글자 폭 ─────────────────────────

function isWide(c) {
  return (c >= 0x1100 && c <= 0x115f) || (c >= 0x2e80 && c <= 0x303e) || (c >= 0x3041 && c <= 0x33ff) ||
    (c >= 0x3400 && c <= 0x4dbf) || (c >= 0x4e00 && c <= 0x9fff) || (c >= 0xa000 && c <= 0xa4cf) ||
    (c >= 0xac00 && c <= 0xd7a3) || (c >= 0xf900 && c <= 0xfaff) || (c >= 0xfe30 && c <= 0xfe4f) ||
    (c >= 0xff00 && c <= 0xff60) || (c >= 0xffe0 && c <= 0xffe6) || (c >= 0x1f300 && c <= 0x1f64f) ||
    (c >= 0x1f900 && c <= 0x1f9ff) || (c >= 0x20000 && c <= 0x3fffd)
}

/** 터미널에서 차지하는 칸 수 (한글·전각 = 2칸) */
export function displayWidth(text) {
  let w = 0
  for (const ch of String(text ?? '')) {
    const c = ch.codePointAt(0)
    if (c < 32 || (c >= 0x7f && c < 0xa0)) continue
    if ((c >= 0x300 && c <= 0x36f) || (c >= 0x200b && c <= 0x200f) || c === 0xfe0f) continue
    w += isWide(c) ? 2 : 1
  }
  return w
}

function padEndW(text, width) {
  return text + ' '.repeat(Math.max(0, width - displayWidth(text)))
}

// ───────────────────────── 등록부 ─────────────────────────

/** 이름 → { name, path, builtin, summary, run(ctx) } */
export const COMMANDS = new Map()

function def(name, meta, run) {
  COMMANDS.set(name, { name, builtin: false, ...meta, run })
}

export function getCommand(name) {
  return COMMANDS.get(name) ?? null
}

/** 진짜 맥에는 있지만 이 연습장에선 못 쓰는 명령: 이름 → [경로, 한 줄 설명] */
export const REAL_BUT_UNSUPPORTED = Object.freeze({
  vi: ['/usr/bin/vi', '글자 편집기'],
  vim: ['/usr/bin/vim', '글자 편집기'],
  nano: ['/usr/bin/nano', '글자 편집기'],
  less: ['/usr/bin/less', '긴 글을 한 화면씩 보기'],
  more: ['/usr/bin/more', '긴 글을 한 화면씩 보기'],
  top: ['/usr/bin/top', '지금 돌아가는 프로그램 보기'],
  ps: ['/bin/ps', '지금 돌아가는 프로그램 목록'],
  kill: ['/bin/kill', '프로그램 끄기'],
  killall: ['/usr/bin/killall', '프로그램 끄기'],
  ping: ['/sbin/ping', '다른 컴퓨터에 신호 보내 보기'],
  curl: ['/usr/bin/curl', '인터넷에서 파일 받기'],
  ssh: ['/usr/bin/ssh', '다른 컴퓨터에 접속하기'],
  chmod: ['/bin/chmod', '파일 권한 바꾸기'],
  chown: ['/usr/sbin/chown', '파일 주인 바꾸기'],
  ln: ['/bin/ln', '바로 가기(링크) 만들기'],
  find: ['/usr/bin/find', '파일 찾기'],
  diff: ['/usr/bin/diff', '두 파일 비교하기'],
  du: ['/usr/bin/du', '폴더 크기 보기'],
  df: ['/bin/df', '디스크 남은 공간 보기'],
  zip: ['/usr/bin/zip', '압축하기'],
  unzip: ['/usr/bin/unzip', '압축 풀기'],
  tar: ['/usr/bin/tar', '묶기/풀기'],
  uname: ['/usr/bin/uname', '운영체제 이름 보기'],
  hostname: ['/bin/hostname', '컴퓨터 이름 보기'],
  printf: ['/usr/bin/printf', '글자 찍기'],
  env: ['/usr/bin/env', '환경 변수 보기'],
  export: [null, '환경 변수 정하기'],
  alias: [null, '명령 별명 만들기'],
  source: [null, '설정 파일 다시 읽기'],
  caffeinate: ['/usr/bin/caffeinate', '맥이 잠들지 않게 하기'],
  pbcopy: ['/usr/bin/pbcopy', '클립보드로 복사'],
  pbpaste: ['/usr/bin/pbpaste', '클립보드에서 붙여 넣기'],
  screencapture: ['/usr/sbin/screencapture', '화면 찍기'],
  defaults: ['/usr/bin/defaults', '설정 바꾸기'],
  diskutil: ['/usr/sbin/diskutil', '디스크 관리'],
  afplay: ['/usr/bin/afplay', '소리 파일 틀기'],
  mdfind: ['/usr/bin/mdfind', 'Spotlight로 찾기'],
  sw_vers: ['/usr/bin/sw_vers', 'macOS 버전 보기'],
  uptime: ['/usr/bin/uptime', '켜진 지 얼마나 됐는지 보기'],
  ifconfig: ['/sbin/ifconfig', '네트워크 정보 보기'],
  awk: ['/usr/bin/awk', '글자 처리'],
  sed: ['/usr/bin/sed', '글자 바꾸기'],
  tr: ['/usr/bin/tr', '글자 바꾸기'],
  cut: ['/usr/bin/cut', '글자 자르기'],
  uniq: ['/usr/bin/uniq', '같은 줄 합치기'],
  tee: ['/usr/bin/tee', '출력 나눠 담기'],
  xargs: ['/usr/bin/xargs', '명령에 인자 넘기기'],
  zsh: ['/bin/zsh', '새 셸 열기'],
  bash: ['/bin/bash', '다른 셸 열기'],
  sh: ['/bin/sh', '셸 열기'],
  sleep: ['/bin/sleep', '잠깐 기다리기'],
  ditto: ['/usr/bin/ditto', '복사하기'],
  stat: ['/usr/bin/stat', '파일 정보 보기'],
})

const ZSH_RESERVED = new Set(['if', 'then', 'else', 'elif', 'fi', 'for', 'while', 'until', 'do', 'done', 'case', 'esac', 'function', 'select', 'repeat', 'time', '{', '}', '!', '[[', ']]', 'coproc', 'foreach', 'end', 'nocorrect'])

// ───────────────────────── 공통 도우미 ─────────────────────────

/**
 * BSD getopt 흉내: 옵션은 이름보다 앞에 와야 해요(첫 일반 인자에서 멈춰요). '--' 다음은 모두 이름.
 * spec: 'alF' 처럼, 값이 필요한 옵션은 'n:'
 * → { opts, operands, bad, missing }
 */
export function getopts(args, spec) {
  const takesValue = new Set()
  const allowed = new Set()
  for (let i = 0; i < spec.length; i++) {
    allowed.add(spec[i])
    if (spec[i + 1] === ':') {
      takesValue.add(spec[i])
      i++
    }
  }
  const opts = {}
  let i = 0
  for (; i < args.length; i++) {
    const a = args[i]
    if (a === '--') {
      i++
      break
    }
    if (!a.startsWith('-') || a === '-') break
    for (let j = 1; j < a.length; j++) {
      const ch = a[j]
      if (!allowed.has(ch)) return { opts, operands: [], bad: ch }
      if (takesValue.has(ch)) {
        const value = a.slice(j + 1) || args[++i]
        if (value === undefined) return { opts, operands: [], missing: ch }
        opts[ch] = value
        break
      }
      opts[ch] = true
    }
  }
  return { opts, operands: args.slice(i) }
}

function q(text) {
  return '`' + text + '`'
}

// ───────────────────────── 조사 ─────────────────────────

// 영어 낱말을 소리 나는 대로 읽었을 때 받침: 'b' = 받침 있음, 'r' = ㄹ 받침, '' = 없음
const SOUND = {
  cat: 'b', grep: 'b', git: 'b', file: 'r', clear: '', python3: '', exit: 'b', top: 'b', zip: 'b', vim: 'b', tar: '',
  desktop: 'b', music: 'b', public: 'b', tree: '', help: '', sudo: '', open: 'b', touch: '', echo: '', date: '',
}

function finalSound(text) {
  const t = String(text ?? '').trim()
  const last = t[t.length - 1] ?? ''
  const code = last.codePointAt(0) ?? 0
  if (code >= 0xac00 && code <= 0xd7a3) {
    const jong = (code - 0xac00) % 28
    return jong === 0 ? '' : jong === 8 ? 'r' : 'b'
  }
  if (/[0-9]/.test(last)) return { 0: 'b', 1: 'r', 3: 'b', 6: 'b', 7: 'r', 8: 'r' }[last] ?? ''
  if (last === '~') return 'r'
  if (last === '.') return 'b'
  const word = (t.split(/[^A-Za-z0-9]+/).filter(Boolean).pop() ?? '').toLowerCase()
  if (Object.hasOwn(SOUND, word)) return SOUND[word]
  if (/[a-z]/i.test(last)) return { l: 'r', r: 'r', m: 'b', n: 'b' }[last.toLowerCase()] ?? ''
  return ''
}

/** 받침에 맞는 조사: josa('사진', '을') → '을', josa('ls', '을') → '를', josa('~', '으로') → '로' */
export function josa(text, type) {
  const s = finalSound(text)
  switch (type) {
    case '을': return s ? '을' : '를'
    case '이': return s ? '이' : '가'
    case '은': return s ? '은' : '는'
    case '과': return s ? '과' : '와'
    case '으로': return s && s !== 'r' ? '으로' : '로'
    case '이에요': return s ? '이에요' : '예요'
    case '이라는': return s ? '이라는' : '라는'
    default: return ''
  }
}

/** `코드` + 알맞은 조사 */
export function qj(text, type) {
  return '`' + text + '`' + josa(text, type)
}

/** 경로를 따옴표가 필요하면 감싸서 보여 줘요 (예시 명령에 쓰려고) */
export function shellQuote(text) {
  return /^[\p{L}\p{N}._\/~+-]+$/u.test(text) ? text : `"${text.replace(/(["\\$`])/g, '\\$1')}"`
}

/** 홈 폴더를 ~ 로 줄인 경로 */
export function tildePath(home, abs) {
  if (abs === home) return '~'
  if (abs.startsWith(home + '/')) return '~' + abs.slice(home.length)
  return abs
}

/**
 * 한/영 전환을 잘못해서 친 경로를 고쳐 봐요 (경로 조각마다). 고친 경로가 실제로 있으면 그 경로, 아니면 null
 *   'Documents/gkrry' → 'Documents/학교',  'ㅖㅗ새ㅐ' → 'photo'
 */
export function fixKoreanTypoPath(vfs, cwd, operand) {
  return koreanTypoFix(vfs, cwd, operand)?.path ?? null
}

/** fixKoreanTypoPath 와 같고, 바꾼 조각들도 알려 줘요 → { path, changes: [[친 조각, 고친 조각]] } | null */
function koreanTypoFix(vfs, cwd, operand) {
  const parts = operand.split('/')
  let base = operand.startsWith('/') ? '/' : cwd
  const changes = []
  const out = []
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]
    if (part === '' || part === '.' || part === '..' || (i === 0 && part === '~')) {
      out.push(part)
      if (part) base = vfs.resolve(part, base)
      continue
    }
    const candidates = [part]
    const dot = part.lastIndexOf('.')
    const stem = dot > 0 ? part.slice(0, dot) : null
    const ext = dot > 0 ? part.slice(dot) : ''
    if (hasHangul(part)) {
      candidates.push(toQwerty(part))
      if (stem && hasHangul(stem)) candidates.push(toQwerty(stem) + ext)
    } else if (/[a-zA-Z]/.test(part)) {
      // 확장자(.txt)는 영어 그대로 두고 이름만 바꿔 보기도 해요
      for (const c of [toHangul(part), stem ? toHangul(stem) + ext : null]) if (c && hasHangul(c)) candidates.push(c)
    }
    const found = candidates.find((c) => vfs.exists(vfs.resolve(c, base)))
    if (found === undefined) return null
    // 맥처럼 대소문자를 가리지 않고 찾았으면, 제안은 진짜 이름 그대로 ('ㅇㅐㅊㅕㅡ둣ㄴ' → 'Documents')
    const real = vfs.canonical(vfs.resolve(found, base))
    const hit = found === part ? part : real.slice(real.lastIndexOf('/') + 1) || found
    if (hit !== part) changes.push([part, hit])
    out.push(hit)
    base = vfs.resolve(hit, base)
  }
  return changes.length ? { path: out.join('/'), changes } : null
}

/**
 * 친 줄에서 틀린 조각만 고친 줄 (따옴표·~·다른 낱말은 그대로). 명령 이름 뒤에서부터 찾아요.
 *   fixTypedLine('cd Documents/gkrry', [['gkrry', '학교']]) → 'cd Documents/학교'
 */
export function fixTypedLine(line, changes, name = '') {
  let out = String(line ?? '')
  const start = name && out.trimStart().startsWith(name) ? out.indexOf(name) + name.length : 0
  let from = start
  for (const [bad, good] of changes) {
    const at = out.indexOf(bad, from)
    if (at < 0) return null
    out = out.slice(0, at) + good + out.slice(at + bad.length)
    from = at + good.length
  }
  return out.trim()
}

/**
 * Finder에 보이는 한국어 이름(별명) → 진짜 폴더 이름. 터미널에서는 진짜 이름을 써야 해요.
 * (데스크톱·바탕화면은 아이들이 흔히 쓰는 다른 말)
 */
export const FINDER_ALIASES = Object.freeze({
  ...Object.fromEntries(Object.entries(STANDARD_FOLDERS).map(([real, ko]) => [ko, real])),
  데스크톱: 'Desktop', 바탕화면: 'Desktop', '바탕 화면': 'Desktop',
  '응용 프로그램': 'Applications', 사용자: 'Users', 시스템: 'System',
})

/** 경로 조각 중 Finder 별명을 진짜 이름으로 바꾸면 실제로 있는 경로가 되는지 → { path, changes } | null */
export function finderAliasFix(vfs, cwd, operand) {
  const parts = operand.split('/')
  let base = operand.startsWith('/') ? '/' : cwd
  const changes = []
  const out = []
  for (let i = 0; i < parts.length; i++) {
    const part = parts[i]
    if (part === '' || part === '.' || part === '..' || (i === 0 && part === '~')) {
      out.push(part)
      if (part) base = vfs.resolve(part, base)
      continue
    }
    let name = part
    if (!vfs.exists(vfs.resolve(part, base))) {
      const real = FINDER_ALIASES[part.normalize('NFC')]
      if (!real || !vfs.exists(vfs.resolve(real, base), 'dir')) return null
      name = real
      changes.push([part, real])
    }
    out.push(name)
    base = vfs.resolve(name, base)
  }
  return changes.length ? { path: out.join('/'), changes } : null
}

/** 한/영 전환 실수 또는 띄어쓰기 때문에 못 찾은 이름이면 힌트를 붙여요. 힌트를 붙였으면 true */
function pathHints(ctx, operand, operands = [], missing = null) {
  const typo = koreanTypoFix(ctx.vfs, ctx.cwd, operand)
  if (typo) {
    if (missing) ctx.explain(missing)
    const toEnglish = typo.changes.some(([bad, good]) => hasHangul(bad) && !hasHangul(good))
    const toKorean = typo.changes.some(([bad, good]) => !hasHangul(bad) && hasHangul(good))
    const mode = toEnglish && toKorean ? '한/영 전환이 섞여 있었나 봐요.' : `한/영 전환이 ${toEnglish ? '한글' : '영어'}로 되어 있었나 봐요.`
    // fix = 고친 줄 전체 (버튼으로 다시 치기), path = 고친 경로. suggestion 은 '명령 이름'용이라 여기선 안 써요.
    const fix = fixTypedLine(ctx.line, typo.changes, ctx.name)
    ctx.hangul(`${mode} 혹시 ${qj(fix ?? typo.path, '을')} 치려던 거예요?`, undefined, { path: typo.path, ...(fix ? { fix } : {}) })
    return true
  }
  const alias = finderAliasFix(ctx.vfs, ctx.cwd, operand)
  if (alias) {
    if (missing) ctx.explain(missing)
    const [ko, real] = alias.changes[0]
    const fix = fixTypedLine(ctx.line, alias.changes, ctx.name)
    ctx.explain(`${qj(ko, '은')} Finder가 보여 주는 이름(별명)이에요. 터미널에서는 진짜 이름 ${qj(real, '을')} 써요.${fix ? ` ${q(fix)}처럼 쳐 보세요.` : ''}`, 'tip', { path: alias.path, ...(fix ? { fix } : {}) })
    return true
  }
  const joined = spaceJoin(ctx, operands)
  if (joined && joined.parts.includes(operand)) {
    if (ctx.flags.spaceHinted) return true
    ctx.flags.spaceHinted = true
    if (missing) ctx.explain(missing)
    const example = `${ctx.name} ${shellQuote(joined.name)}`
    ctx.explain(`이름에 띄어쓰기가 있어서 ${joined.parts.map(q).join(', ')}처럼 여러 개로 나뉘었어요. 띄어쓰기가 있는 이름은 ${q(example)}처럼 따옴표로 감싸요.`, 'tip')
    return true
  }
  return false
}

/** 이어 붙이면 실제로 있는 이름이 되는 이웃 인자들 → { name, parts } */
function spaceJoin(ctx, operands) {
  for (let i = 0; i < operands.length - 1; i++) {
    for (let j = operands.length; j > i + 1; j--) {
      const parts = operands.slice(i, j)
      const name = parts.join(' ')
      if (ctx.vfs.exists(ctx.abs(name))) return { name, parts }
    }
  }
  return null
}

function notFound(ctx, operand, operands, what = '파일이나 폴더') {
  if (ctx.flags.notFound) return
  ctx.flags.notFound = true
  const missing = `이름이 ${q(operand)}인 ${what}${josa(what, '을')} 찾지 못했어요.`
  // 힌트(한/영, 띄어쓰기)가 있으면 짧게, 없으면 고치는 방법까지
  if (pathHints(ctx, operand, operands, missing)) return
  ctx.explain(`${missing} ${qj('ls', '으로')} 지금 있는 것들을 먼저 보고, 이름을 똑같이 써 보세요.`)
}

function badOption(ctx, name, ch, usage) {
  ctx.err(`${name}: invalid option -- ${ch}\n${usage}\n`)
  ctx.explain(`${q(name)}에는 ${qj('-' + ch, '이라는')} 옵션이 없어요. 옵션 글자를 다시 확인해 보세요. (${qj('man ' + name, '으로')} 설명서를 볼 수 있어요)`)
}

function usageError(ctx, usage, explain, code = 64) {
  ctx.err(usage + '\n')
  ctx.explain(explain)
  return code
}

/** 홈 폴더 밖은 macOS가 지켜요. 쓸 수 없으면 오류 코드를, 쓸 수 있으면 null */
export function writeDenied(vfs, abs) {
  const p = vfs.canonical(abs)
  const inside = (base) => p === base || p.startsWith(base + '/')
  if (inside(vfs.home) || inside('/tmp') || inside('/private/tmp') || inside('/Users/Shared') || inside('/Volumes')) return null
  if (p === '/' || dirname(p) === '/' || inside('/System') || inside('/bin') || inside('/sbin') || (inside('/usr') && !inside('/usr/local'))) return 'EROFS'
  return 'EACCES'
}

function deniedNote(ctx) {
  ctx.explain(`홈 폴더(${q('~')}) 밖은 맥이 지키는 시스템 공간이라 바꿀 수 없어요. ${qj('cd ~', '으로')} 홈 폴더에 돌아와서 해 보세요.`)
}

/** rm -r 로 지우면 큰일 나는 곳 */
function dangerKind(vfs, abs) {
  const p = vfs.canonical(abs)
  if (p === '/') return 'root'
  if (p === vfs.home) return 'home'
  if (vfs.home.startsWith(p + '/')) return 'home'
  if (isStandardFolder(vfs, p)) return 'standard'
  return null
}

function opName(operand) {
  return basename(operand.replace(/\/+$/, '') || '/')
}

function err(e) {
  return ERRNO[e?.code] ?? String(e?.message ?? e)
}

// 바이너리 파일을 cat 하면 나오는 알아볼 수 없는 글자
const MAGIC = {
  png: '\uFFFDPNG', jpg: '\uFFFD\uFFFD\uFFFD\uFFFDJFIF', jpeg: '\uFFFD\uFFFD\uFFFD\uFFFDJFIF', gif: 'GIF89a',
  pdf: '%PDF-1.7 %\uFFFD\uFFFD\uFFFD\uFFFD', mp3: 'ID3\u0004', mp4: 'ftypisom', mov: 'ftypqt', zip: 'PK\u0003\u0004', bin: '\uFFFD\uFFFD\uFFFD\uFFFD __PAGEZERO __TEXT',
}
const NOISE = '\uFFFD\u00C0\u00CF\u00D7\u00D8\u00DE\u00DF\u00E6\u00E7\u00BF\u00A1\u00B6\u00A7\u00A4\u00A5\u00A9\u00AE\u00B0\u00B1\u00B5\u00B8\u00BA\u00BB\u00BC\u00BD\u00BEIDATx^'

function garble(info) {
  const kind = info.art ? (MAGIC[extname(info.name)] ? extname(info.name) : 'png') : info.exec ? 'bin' : extname(info.name)
  let seed = 0
  for (const ch of info.name) seed = (seed * 31 + ch.codePointAt(0)) >>> 0
  let noise = ''
  for (let i = 0; i < 48; i++) {
    seed = (seed * 1103515245 + 12345) >>> 0
    noise += NOISE[seed % NOISE.length]
    if (seed % 7 === 0) noise += ' '
  }
  return `${MAGIC[kind] ?? '\uFFFD\uFFFD'}${noise}\n`
}

function binaryNote(ctx, info) {
  if (ctx.session.binaryNoted === info.path) return
  ctx.session.binaryNoted = info.path
  if (info.exec) ctx.explain('이 파일은 사람이 읽는 글이 아니라, 컴퓨터가 실행하는 프로그램이에요. 그래서 알 수 없는 글자로 보여요.', 'info')
  else if (info.art || ['png', 'jpg', 'jpeg', 'gif'].includes(extname(info.name))) {
    ctx.explain(`사진 파일은 글자가 아니라 색깔을 나타내는 숫자로 되어 있어요. 그래서 글자로 읽으면 알 수 없는 글자가 나와요. 사진은 ${qj('open ' + shellQuote(info.name), '으로')} 열어서 봐요.`, 'info')
  } else {
    ctx.explain(`이 파일은 글자 파일이 아니에요. 그래서 글자로 읽으면 알 수 없는 글자가 나와요. ${qj('open ' + shellQuote(info.name), '으로')} 알맞은 앱에서 열어 봐요.`, 'info')
  }
}

/** 파일 내용을 글자로 (바이너리면 알 수 없는 글자) */
function readText(ctx, info) {
  if (info.binary) {
    binaryNote(ctx, info)
    return garble(info)
  }
  return ctx.vfs.read(info.path)
}

function splitLines(text) {
  if (text === '') return []
  const lines = text.split('\n')
  if (lines[lines.length - 1] === '') lines.pop()
  return lines
}

function joinLines(lines) {
  return lines.length ? lines.join('\n') + '\n' : ''
}

// ───────────────────────── 날짜 (KST) ─────────────────────────

const KST = 9 * 60 * 60 * 1000
const WEEKDAYS = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일']
const pad2 = (n) => String(n).padStart(2, '0')

function kstParts(ms) {
  const d = new Date(ms + KST)
  return {
    year: d.getUTCFullYear(), month: d.getUTCMonth() + 1, day: d.getUTCDate(), wday: d.getUTCDay(),
    hour: d.getUTCHours(), min: d.getUTCMinutes(), sec: d.getUTCSeconds(),
  }
}

/** macOS ko_KR 의 date 기본 모양: '2026년 12월 13일 일요일 17시 14분 03초 KST' */
export function formatKoreanDate(ms) {
  const t = kstParts(ms)
  return `${t.year}년 ${t.month}월 ${t.day}일 ${WEEKDAYS[t.wday]} ${pad2(t.hour)}시 ${pad2(t.min)}분 ${pad2(t.sec)}초 KST`
}

function strftime(format, ms) {
  const t = kstParts(ms)
  const start = Date.UTC(t.year, 0, 1)
  const yday = Math.floor((Date.UTC(t.year, t.month - 1, t.day) - start) / 86400000) + 1
  const map = {
    Y: t.year, y: pad2(t.year % 100), m: pad2(t.month), d: pad2(t.day), e: String(t.day).padStart(2), H: pad2(t.hour),
    I: pad2(((t.hour + 11) % 12) + 1), M: pad2(t.min), S: pad2(t.sec), A: WEEKDAYS[t.wday], a: WEEKDAYS[t.wday][0],
    B: `${t.month}월`, b: `${t.month}월`, j: String(yday).padStart(3, '0'), p: t.hour < 12 ? '오전' : '오후', Z: 'KST',
    n: '\n', t: '\t', '%': '%', F: `${t.year}-${pad2(t.month)}-${pad2(t.day)}`, T: `${pad2(t.hour)}:${pad2(t.min)}:${pad2(t.sec)}`,
    s: Math.floor(ms / 1000), u: t.wday === 0 ? 7 : t.wday, w: t.wday,
  }
  return format.replace(/%(.)/g, (m, ch) => (ch in map ? String(map[ch]) : m))
}

/** ls -l 의 날짜 칸: '12 13 09:41' (6개월보다 오래되면 '12 13  2025') */
function lsDate(mtime, now) {
  const t = kstParts(mtime)
  const head = `${String(t.month).padStart(2)} ${String(t.day).padStart(2)}`
  const halfYear = 182 * 24 * 60 * 60 * 1000
  if (mtime > now + 60000 || now - mtime > halfYear) return `${head}  ${t.year}`
  return `${head} ${pad2(t.hour)}:${pad2(t.min)}`
}

// ───────────────────────── pwd ─────────────────────────

def('pwd', { builtin: true, path: '/bin/pwd', summary: '지금 내 위치(폴더 경로) 보기' }, (ctx) => {
  const { operands, bad } = getopts(ctx.args, 'LP')
  if (bad) {
    ctx.err(`pwd: bad option: -${bad}\n`)
    ctx.explain(`${qj('pwd', '은')} 옵션 없이 ${q('pwd')}만 쳐요.`)
    return 1
  }
  if (operands.length) {
    ctx.err('pwd: too many arguments\n')
    ctx.explain(`${qj('pwd', '은')} 뒤에 아무것도 붙이지 않아요. ${q('pwd')}만 쳐 보세요.`)
    return 1
  }
  ctx.out(ctx.cwd + '\n')
  return 0
})

// ───────────────────────── cd ─────────────────────────

def('cd', { builtin: true, path: '/usr/bin/cd', summary: '다른 폴더로 이동하기' }, (ctx) => {
  const { sh, vfs } = ctx
  let args = ctx.args
  if (args[0] === '--') args = args.slice(1)
  if (args.length > 2) {
    ctx.err('cd: too many arguments\n')
    const say = `${q('cd')} 뒤에는 폴더 이름을 하나만 써요.`
    if (!pathHints(ctx, args[0], args, say)) ctx.explain(`${say} 예: ${q('cd Desktop')}`)
    return 1
  }
  if (args.length === 2) {
    // zsh: cd 옛글자 새글자 → 지금 경로에서 글자를 바꿔 이동
    const [from, to] = args
    if (!ctx.cwd.includes(from)) {
      ctx.err(`cd: string not in pwd: ${from}\n`)
      const say = `${q('cd')} 뒤에 이름을 두 개 썼어요. ${qj('cd', '은')} 폴더 하나로만 이동해요.`
      if (!pathHints(ctx, from, args, say)) ctx.explain(`${say} 예: ${q('cd ' + shellQuote(from))}`)
      return 1
    }
    const target = ctx.cwd.replace(from, to)
    return go(ctx, target, target, true)
  }
  const operand = args[0]
  if (operand === undefined) return go(ctx, vfs.home, '~', false)
  if (operand === '-') {
    return go(ctx, sh.oldpwd ?? ctx.cwd, '-', true)
  }
  return go(ctx, ctx.abs(operand), operand, false)
})

function go(ctx, abs, operand, print) {
  const { vfs, sh } = ctx
  const info = vfs.stat(abs)
  if (!info) {
    if (vfs.whyMissing(abs) === 'ENOTDIR') {
      ctx.err(`cd: not a directory: ${operand}\n`)
      ctx.explain(`경로 중간에 폴더가 아니라 파일이 있어요. ${q('cd')}로는 폴더 안에만 들어갈 수 있어요.`)
    } else {
      ctx.err(`cd: no such file or directory: ${operand}\n`)
      notFound(ctx, operand, ctx.args, '폴더')
    }
    return 1
  }
  if (info.type !== 'dir') {
    ctx.err(`cd: not a directory: ${operand}\n`)
    ctx.explain(`${q(operand)} 파일은 폴더가 아니라서 들어갈 수 없어요. ${q('cd')}로는 폴더 안에만 들어가요. 파일 내용은 ${qj('cat ' + shellQuote(operand), '으로')} 볼 수 있어요.`)
    return 1
  }
  sh.oldpwd = ctx.cwd
  sh.cwd = info.path
  if (print) ctx.out(tildePath(vfs.home, info.path) + '\n')
  return 0
}

// ───────────────────────── ls ─────────────────────────

const LS_USAGE = 'usage: ls [-@ABCFGHILOPRSTUWXabcdefghiklmnopqrstuvwxy1%,] [--color=when] [-D format] [file ...]'
const LS_OPTS = '@ABCFGHILOPRSTUWXabcdefghiklmnopqrstuvwxy1%,'

function lsKind(info) {
  const special = info.name === '.' || info.name === '..'
  if (info.dot && !special) return 'hidden'
  if (info.app) return 'app'
  if (info.type === 'dir') return 'dir'
  if (info.exec) return 'exec'
  return 'file'
}

function lsSuffix(info, opts) {
  if (opts.F) return info.type === 'dir' ? '/' : info.exec ? '*' : ''
  if (opts.p) return info.type === 'dir' ? '/' : ''
  return ''
}

/** BSD ls 의 여러 칸 출력(세로로 먼저 채워요). tabs: true 면 8칸 탭 위치에 맞춰요(공백으로 채워요). */
export function lsColumns(names, { width = TERM_WIDTH, tabs = true, typeChar = false, bare = null } = {}) {
  if (!names.length) return ''
  const widths = names.map(displayWidth)
  const tab = tabs ? 8 : 1
  let colwidth = typeChar && bare ? Math.max(...bare.map(displayWidth)) + 1 : Math.max(...widths)
  colwidth = (colwidth + tab) & ~(tab - 1)
  if (width < 2 * colwidth) return names.join('\n') + '\n'
  const numcols = Math.floor(width / colwidth)
  const numrows = Math.ceil(names.length / numcols)
  let out = ''
  for (let row = 0; row < numrows; row++) {
    let endcol = colwidth
    let chcnt = 0
    let line = ''
    for (let base = row, col = 0; col < numcols; col++) {
      line += names[base]
      chcnt += widths[base]
      base += numrows
      if (base >= names.length) break
      let cnt
      while ((cnt = (chcnt + tab) & ~(tab - 1)) <= endcol) {
        line += ' '.repeat(cnt - chcnt)
        chcnt = cnt
      }
      endcol += colwidth
    }
    out += line + '\n'
  }
  return out
}

function humanSize(n) {
  if (n < 1024) return `${n}B`
  const units = ['K', 'M', 'G', 'T']
  let v = n
  let u = -1
  do {
    v /= 1024
    u++
  } while (v >= 1024 && u < units.length - 1)
  return v < 10 ? `${v.toFixed(1)}${units[u]}` : `${Math.round(v)}${units[u]}`
}

function blocksOf(info) {
  return info.type === 'dir' ? 0 : Math.ceil(info.size / 4096) * 8
}

function lsSort(infos, opts) {
  const list = [...infos]
  if (opts.f) return list
  if (opts.t) list.sort((a, b) => b.mtime - a.mtime || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
  else if (opts.S) list.sort((a, b) => b.size - a.size || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
  else list.sort((a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0))
  if (opts.r) list.reverse()
  return list
}

function lsLong(ctx, infos, opts) {
  const now = ctx.now()
  const sizeText = (i) => (opts.h ? humanSize(i.size) : String(i.size))
  const linkW = Math.max(...infos.map((i) => String(i.nlink).length))
  const ownerW = Math.max(...infos.map((i) => i.owner.length))
  const groupW = Math.max(...infos.map((i) => i.group.length))
  const sizeW = Math.max(...infos.map((i) => sizeText(i).length))
  return infos.map((i) => {
    const prefix = `${i.mode}  ${String(i.nlink).padStart(linkW)} ${i.owner.padEnd(ownerW)}  ${i.group.padEnd(groupW)}  ${sizeText(i).padStart(sizeW)} ${lsDate(i.mtime, now)} `
    const name = i.name + lsSuffix(i, opts)
    return { text: prefix + name, name, kind: lsKind(i), dir: i.type === 'dir' }
  })
}

/** 한 묶음(폴더 하나 또는 파일 이름들)을 찍어요 */
function lsPrint(ctx, infos, opts, { total = false, title = null } = {}) {
  const sorted = lsSort(infos, opts)
  if (opts.l || opts.n || opts.o || opts.g) {
    let text = ''
    if (total) text += `total ${sorted.reduce((sum, i) => sum + blocksOf(i), 0)}\n`
    if (!sorted.length) {
      ctx.out(text)
      return
    }
    const rows = lsLong(ctx, sorted, opts)
    text += rows.map((r) => r.text).join('\n') + '\n'
    ctx.out(text, { type: 'long', title, total: total ? text.split('\n')[0] : null, rows })
    return
  }
  if (!sorted.length) return
  const names = sorted.map((i) => i.name + lsSuffix(i, opts))
  const oneLine = opts['1'] || (!ctx.isTTY && !opts.C)
  if (oneLine) {
    ctx.out(names.join('\n') + '\n')
    return
  }
  const text = lsColumns(names, { tabs: !opts.G, typeChar: Boolean(opts.F || opts.p), bare: sorted.map((i) => i.name) })
  const items = sorted.map((i, k) => ({ text: names[k], name: i.name, kind: lsKind(i), dir: i.type === 'dir', hidden: i.dot && i.name !== '.' && i.name !== '..' }))
  ctx.out(text, { type: 'grid', title, items })
}

function lsDirEntries(ctx, info, opts) {
  const all = opts.a || opts.A
  let entries = ctx.vfs.list(info.path, { all: Boolean(all) })
  if (opts.a && !opts.A) {
    const self = { ...info, name: '.', dot: true }
    const parentInfo = ctx.vfs.stat(dirname(info.path)) ?? info
    entries = [self, { ...parentInfo, name: '..', dot: true }, ...entries]
  }
  return entries
}

def('ls', { path: '/bin/ls', summary: '폴더 안에 뭐가 있는지 보기' }, (ctx) => {
  const { vfs } = ctx
  const { opts, operands, bad } = getopts(ctx.args, LS_OPTS)
  if (bad) {
    badOption(ctx, 'ls', bad, LS_USAGE)
    return 1
  }
  if (opts.G) ctx.set('colorize', true)
  const given = operands.length ? operands : ['.']
  const missing = []
  const files = []
  const dirs = []
  for (const operand of given) {
    const abs = ctx.abs(operand)
    const info = vfs.stat(abs)
    // 지금 있던 폴더가 지워졌어도 진짜 맥의 ls 는 빈 목록을 보여 줘요
    if (!info && abs === ctx.cwd) continue
    if (!info) missing.push(operand)
    else if (info.type === 'dir' && !opts.d) dirs.push({ operand, info })
    else files.push({ ...info, name: operand })
  }
  missing.sort()
  for (const m of missing) {
    const why = vfs.whyMissing(ctx.abs(m))
    ctx.err(`ls: ${m}: ${ERRNO[why] ?? ERRNO.ENOENT}\n`)
  }
  if (missing.length) {
    if (missing[0].startsWith('-') && operands.indexOf(missing[0]) > 0) {
      ctx.explain(`맥에서는 옵션(${q(missing[0])} 같은 것)을 이름보다 앞에 써야 해요. 예: ${q('ls ' + missing[0] + ' ' + operands[0])}`)
    } else notFound(ctx, missing[0], operands)
  }
  // BSD ls 와 같은 순서: 없는 것 오류 → 파일들 → 폴더들(여러 개면 '이름:' 제목)
  let output = false
  if (files.length) {
    lsPrint(ctx, files, opts)
    output = true
  }
  const multi = given.length > 1
  const visit = (info, label) => {
    if (output) ctx.out(`\n${label}:\n`)
    else if (multi) {
      ctx.out(`${label}:\n`)
      output = true
    }
    const entries = lsDirEntries(ctx, info, opts)
    lsPrint(ctx, entries, opts, { total: true, title: label })
    if (entries.length || opts.l) output = true
    if (!opts.R) return
    const base = label.replace(/\/+$/, '')
    for (const child of lsSort(entries, opts)) {
      if (child.type !== 'dir' || child.name === '.' || child.name === '..') continue
      if (child.dot && !opts.a && !opts.A) continue
      visit(vfs.stat(child.path), `${base}/${child.name}`)
    }
  }
  // 이름으로 준 폴더들은 '친 그대로의 이름'으로 정렬해요 (BSD fts 와 같게)
  const sortedDirs = lsSort(dirs.map((d) => ({ ...d.info, name: d.operand, realName: d.info.name })), opts)
  for (const d of sortedDirs) visit({ ...d, name: d.realName }, d.name)
  return missing.length ? 1 : 0
})

// ───────────────────────── mkdir / touch ─────────────────────────

const MKDIR_USAGE = 'usage: mkdir [-pv] [-m mode] directory_name ...'

function spacesTip(ctx, cmd, operands) {
  if (operands.length < 2 || /["'\\{]/.test(ctx.line ?? '')) return
  const what = cmd === 'mkdir' ? '폴더' : '파일'
  const joined = operands.join(' ')
  ctx.explain(`${what}${josa(what, '이')} ${operands.length}개 생겼어요: ${operands.map(q).join(', ')}. 띄어쓰기는 '다음 이름'이라는 뜻이거든요. 이름 안에 띄어쓰기를 넣고 싶으면 ${q(`${cmd} "${joined}"`)}처럼 따옴표로 감싸요.`, 'tip')
}

/** POSIX dirname(3): 'a/b/' → 'a', 'a' → '.', '/a' → '/' (BSD 도구가 오류에 쓰는 모양 그대로) */
export function posixDirname(path) {
  const p = String(path ?? '').replace(/\/+$/, '')
  if (!p) return String(path ?? '').startsWith('/') ? '/' : '.'
  const i = p.lastIndexOf('/')
  if (i < 0) return '.'
  return p.slice(0, i).replace(/\/+$/, '') || '/'
}

/**
 * mkdir 오류에 찍을 이름 (macOS file_cmds mkdir.c 와 같게).
 * - -p 없이 ENOENT/ENOTDIR: dirname(인자)  → 'mkdir 학교/6학년' 은 'mkdir: 학교: No such file or directory'
 * - -p 로 중간에 파일이 있으면(ENOTDIR): 그 파일까지의 앞부분 → 'mkdir -p a.txt/b' 는 'mkdir: a.txt: Not a directory'
 * - 그 밖: 친 인자 그대로
 */
export function mkdirErrorName(ctx, operand, code, parents) {
  if (!parents) return code === 'ENOENT' || code === 'ENOTDIR' ? posixDirname(operand) : operand
  if (code !== 'ENOTDIR') return operand
  const parts = String(operand).split('/')
  for (let k = 1; k <= parts.length; k++) {
    const prefix = parts.slice(0, k).join('/')
    if (!prefix || /^\/+$/.test(prefix)) continue
    const info = ctx.vfs.stat(ctx.abs(prefix))
    if (info && info.type !== 'dir') return prefix
  }
  return operand
}

def('mkdir', { path: '/bin/mkdir', summary: '새 폴더 만들기' }, (ctx) => {
  const { vfs } = ctx
  const { opts, operands, bad, missing } = getopts(ctx.args, 'pvm:')
  if (bad || missing) {
    if (bad) ctx.err(`mkdir: invalid option -- ${bad}\n`)
    return usageError(ctx, MKDIR_USAGE, `${q('mkdir')}에 없는 옵션이에요. 중간 폴더까지 만들 땐 ${qj('mkdir -p', '을')} 써요.`)
  }
  if (!operands.length) return usageError(ctx, MKDIR_USAGE, `만들 폴더 이름을 붙여 주세요. 예: ${q('mkdir 숙제')}`)
  let code = 0
  let made = 0
  for (const operand of operands) {
    const abs = ctx.abs(operand)
    // 부모 폴더가 없으면(그리고 -p 가 없으면) 맥은 '막힘'보다 먼저 'No such file or directory'를 알려요
    const denied = !vfs.exists(abs) && (opts.p || vfs.exists(dirname(abs), 'dir')) && writeDenied(vfs, abs)
    if (denied) {
      ctx.err(`mkdir: ${operand}: ${ERRNO[denied]}\n`)
      deniedNote(ctx)
      code = 1
      continue
    }
    try {
      if (vfs.mkdir(abs, { parents: Boolean(opts.p) }) && opts.v) ctx.out(operand + '\n')
      made++
    } catch (e) {
      code = 1
      ctx.err(`mkdir: ${mkdirErrorName(ctx, operand, e.code, Boolean(opts.p))}: ${err(e)}\n`)
      if (e.code === 'EEXIST') {
        const isDir = vfs.exists(abs, 'dir')
        ctx.explain(`이름이 ${q(operand)}인 ${isDir ? '폴더가' : '파일이'} 이미 있어요. 같은 곳에 같은 이름은 둘 수 없어요. 다른 이름으로 만들어 보세요.`)
      } else if (e.code === 'ENOENT') {
        ctx.explain(`${q(dirname(operand))} 폴더가 아직 없어서 그 안에 만들 수 없어요. ${q('mkdir -p ' + shellQuote(operand))}처럼 ${qj('-p', '을')} 붙이면 중간 폴더까지 한 번에 만들어요.`)
      } else if (e.code === 'ENOTDIR') {
        ctx.explain('경로 중간에 폴더가 아니라 파일이 있어요. 파일 안에는 폴더를 만들 수 없어요.')
      }
    }
  }
  if (made === operands.length) spacesTip(ctx, 'mkdir', operands)
  return code
})

const TOUCH_USAGE = 'usage:\ntouch [-A [-][[hh]mm]SS] [-achm] [-r file] [-t [[CC]YY]MMDDhhmm[.SS]]\n       [-d YYYY-MM-DDThh:mm:SS[.frac][tz]] file ...'

def('touch', { path: '/usr/bin/touch', summary: '빈 파일 만들기 (있으면 시간만 바꾸기)' }, (ctx) => {
  const { vfs } = ctx
  const { opts, operands, bad } = getopts(ctx.args, 'acmfhA:r:t:d:')
  if (bad) {
    ctx.err(`touch: invalid option -- ${bad}\n`)
    return usageError(ctx, TOUCH_USAGE, `${qj('touch', '은')} 보통 옵션 없이 ${q('touch 이름.txt')}처럼 써요.`, 1)
  }
  if (!operands.length) return usageError(ctx, TOUCH_USAGE, `만들 파일 이름을 붙여 주세요. 예: ${q('touch 메모.txt')}`, 1)
  let code = 0
  let made = 0
  for (const operand of operands) {
    const abs = ctx.abs(operand)
    if (opts.c && !vfs.exists(abs)) continue
    const denied = writeDenied(vfs, abs)
    if (denied) {
      ctx.err(`touch: ${operand}: ${ERRNO[denied]}\n`)
      deniedNote(ctx)
      code = 1
      continue
    }
    try {
      vfs.touch(abs)
      made++
    } catch (e) {
      code = 1
      ctx.err(`touch: ${operand}: ${err(e)}\n`)
      if (e.code === 'ENOENT') ctx.explain(`${q(dirname(operand))} 폴더가 아직 없어요. 먼저 ${qj('mkdir ' + shellQuote(dirname(operand)), '으로')} 폴더를 만들어요.`)
      else ctx.explain('경로 중간에 폴더가 아니라 파일이 있어요. 파일 안에는 파일을 만들 수 없어요.')
    }
  }
  if (made === operands.length) spacesTip(ctx, 'touch', operands)
  return code
})

// ───────────────────────── cat / echo ─────────────────────────

def('cat', { path: '/bin/cat', summary: '파일 내용 보기' }, (ctx) => {
  const { vfs } = ctx
  const { opts, operands, bad } = getopts(ctx.args, 'benstuv')
  if (bad) {
    ctx.err(`cat: illegal option -- ${bad}\nusage: cat [-belnstuv] [file ...]\n`)
    ctx.explain(`${q('cat')}에는 그런 옵션이 없어요. 줄 번호를 붙이려면 ${qj('cat -n 파일', '이에요')}.`)
    return 1
  }
  const number = opts.n || opts.b
  let lineNo = 0
  const emit = (text) => {
    if (!number) return ctx.out(text)
    const lines = text.split('\n')
    const endsWithNewline = lines[lines.length - 1] === ''
    if (endsWithNewline) lines.pop()
    ctx.out(lines.map((l) => (opts.b && l === '' ? l : `${String(++lineNo).padStart(6)}\t${l}`)).join('\n') + (endsWithNewline ? '\n' : ''))
  }
  if (!operands.length) {
    if (ctx.stdin !== null) {
      emit(ctx.stdin)
      return 0
    }
    ctx.explain(`진짜 터미널에서 ${q('cat')}만 치면 키보드로 칠 글을 계속 기다려요. 그럴 땐 ${q('control')} + ${q('C')}로 빠져나와요. 파일을 보려면 ${q('cat 파일이름')}처럼 써요.`, 'info')
    return 0
  }
  let code = 0
  for (const operand of operands) {
    if (operand === '-') {
      if (ctx.stdin !== null) emit(ctx.stdin)
      continue
    }
    const abs = ctx.abs(operand)
    const info = vfs.stat(abs)
    if (!info) {
      code = 1
      ctx.err(`cat: ${operand}: ${ERRNO[vfs.whyMissing(abs)] ?? ERRNO.ENOENT}\n`)
      notFound(ctx, operand, operands, '파일')
      continue
    }
    if (info.type === 'dir') {
      code = 1
      ctx.err(`cat: ${operand}: Is a directory\n`)
      ctx.explain(`폴더는 ${qj('cat', '으로')} 읽을 수 없어요. 폴더 안을 보려면 ${qj('ls ' + shellQuote(operand), '을')} 쳐요.`)
      continue
    }
    emit(readText(ctx, info))
  }
  return code
})

function echoEscapes(text) {
  let out = ''
  for (let i = 0; i < text.length; i++) {
    const c = text[i]
    if (c !== '\\' || i + 1 >= text.length) {
      out += c
      continue
    }
    const n = text[++i]
    if (n === 'n') out += '\n'
    else if (n === 't') out += '\t'
    else if (n === '\\') out += '\\'
    else if (n === 'a' || n === 'b' || n === 'f' || n === 'v' || n === 'r' || n === 'e') out += ''
    else if (n === 'c') return { text: out, stop: true }
    else out += '\\' + n
  }
  return { text: out, stop: false }
}

def('echo', { builtin: true, path: '/bin/echo', summary: '글자를 그대로 찍기' }, (ctx) => {
  let args = ctx.args
  let newline = true
  let escapes = true
  while (args.length && /^-[neE]+$/.test(args[0])) {
    if (args[0].includes('n')) newline = false
    if (args[0].includes('E')) escapes = false
    if (args[0].includes('e')) escapes = true
    args = args.slice(1)
  }
  if (args[0] === '-') args = args.slice(1)
  let text = args.join(' ')
  if (escapes) {
    const r = echoEscapes(text)
    text = r.text
    if (r.stop) newline = false
  }
  ctx.out(text + (newline ? '\n' : ''))
  return 0
})

// ───────────────────────── rm / rmdir ─────────────────────────

const RM_USAGE = 'usage: rm [-f | -i] [-dIPRrvWx] file ...\n       unlink [--] file'

function dangerNote(ctx, kind, operand) {
  if (kind === 'root') {
    ctx.explain(`${qj('/', '은')} 컴퓨터 전체의 맨 꼭대기 폴더예요. 여기를 지우면 맥이 망가져요. 그래서 진짜 맥의 ${q('rm')}도 이건 거절해요. ${q('rm -rf')}에는 휴지통도, 되돌리기도 없다는 걸 꼭 기억해요.`, 'danger')
  } else if (kind === 'home') {
    const isHome = ctx.vfs.canonical(ctx.abs(operand)) === ctx.home
    const what = isHome ? `그건 내 홈 폴더(${q(ctx.home)}, 줄여서 ${q('~')})예요.` : `${q(operand)} 안에는 내 홈 폴더가 들어 있어요.`
    ctx.explain(`멈춰요! ${what} 사진, 숙제, 모든 파일이 여기 있어요. 진짜 맥에서 이걸 ${q('rm -rf')}로 지우면 전부 휴지통도 거치지 않고 영영 사라져요. 그래서 이 연습장에서는 막았어요. 진짜 맥에서는 절대 치지 마세요.`, 'danger')
  } else {
    const name = basename(ctx.vfs.canonical(ctx.abs(operand)))
    ctx.explain(`${q(name)}(${STANDARD_FOLDERS[name]})은 맥이 쓰는 기본 폴더예요. 진짜 맥에서 ${qj('rm -r', '으로')} 지우면 안에 든 것이 휴지통도 거치지 않고 몽땅 사라져요. 그래서 이 연습장에서는 막았어요. 지울 것은 하나씩, 이름을 확인하고 지워요.`, 'danger')
  }
}

def('rm', { path: '/bin/rm', summary: '파일 지우기 (휴지통 없이 바로!)' }, (ctx) => {
  const { vfs } = ctx
  const { opts, operands, bad } = getopts(ctx.args, 'dfiIPRrvWx')
  if (bad) {
    ctx.err(`rm: invalid option -- ${bad}\n`)
    return usageError(ctx, RM_USAGE, `${q('rm')}에 없는 옵션이에요. 파일은 ${q('rm 이름')}, 폴더는 ${qj('rm -r 이름', '으로')} 지워요.`)
  }
  const recursive = opts.r || opts.R
  if (!operands.length) {
    if (opts.f) return 0
    return usageError(ctx, RM_USAGE, `지울 파일 이름을 붙여 주세요. 예: ${q('rm 낙서.txt')}`)
  }
  if (opts.i || opts.I) {
    ctx.explain(`진짜 맥에서 ${qj('rm -i', '은')} 하나씩 지울 때마다 "지울까요?" 하고 물어봐요(y는 예, n은 아니요). 이 연습장은 묻고 답하기를 못 해서 아무것도 지우지 않았어요. ${q('-i')} 없이 해 보세요.`, 'info')
    return 1
  }
  // 1) 위험한 곳은 하나라도 있으면 아무것도 지우지 않아요.
  for (const operand of operands) {
    const name = opName(operand)
    if (name === '.' || name === '..') continue
    const abs = ctx.abs(operand)
    const kind = dangerKind(vfs, abs)
    if (kind === 'root') {
      ctx.err('rm: "/" may not be removed\n')
      dangerNote(ctx, 'root', operand)
      return 1
    }
    if (kind && recursive && vfs.exists(abs)) {
      dangerNote(ctx, kind, operand)
      return 1
    }
  }
  let code = 0
  let removed = 0
  for (const operand of operands) {
    const name = opName(operand)
    if (name === '.' || name === '..') {
      ctx.err('rm: "." and ".." may not be removed\n')
      ctx.explain(`${qj('.', '은')} '지금 폴더', ${qj('..', '은')} '부모 폴더'라는 뜻의 특별한 이름이라 지울 수 없어요.`)
      code = 1
      continue
    }
    const abs = ctx.abs(operand)
    const info = vfs.stat(abs)
    if (!info) {
      if (opts.f) continue
      code = 1
      ctx.err(`rm: ${operand}: ${ERRNO[vfs.whyMissing(abs)] ?? ERRNO.ENOENT}\n`)
      if (operand.startsWith('-')) ctx.explain(`맥에서는 옵션(${q(operand)} 같은 것)을 이름보다 앞에 써야 해요. 예: ${q('rm ' + operand + ' ' + operands[0])}`)
      else notFound(ctx, operand, operands)
      continue
    }
    if (info.type === 'dir' && !recursive && !opts.d) {
      code = 1
      ctx.err(`rm: ${operand}: is a directory\n`)
      ctx.explain(`${q('rm')}만으로는 폴더를 지울 수 없어요. 빈 폴더는 ${q('rmdir ' + shellQuote(operand))}, 안에 든 것까지 지우려면 ${qj('rm -r ' + shellQuote(operand), '이에요')}. 휴지통 없이 바로 사라지니 조심해요!`)
      continue
    }
    const denied = writeDenied(vfs, abs)
    if (denied) {
      code = 1
      ctx.err(`rm: ${operand}: ${ERRNO[denied]}\n`)
      deniedNote(ctx)
      continue
    }
    try {
      vfs.remove(abs, { recursive: Boolean(recursive) })
      removed++
      if (opts.v) ctx.out(operand + '\n')
    } catch (e) {
      code = 1
      ctx.err(`rm: ${operand}: ${err(e)}\n`)
      if (e.code === 'ENOTEMPTY') ctx.explain(`폴더 안에 아직 뭔가 있어요. ${qj('ls ' + shellQuote(operand), '으로')} 안을 확인해 보세요.`)
    }
  }
  if (removed && !ctx.session.rmTrashNoted) {
    ctx.session.rmTrashNoted = true
    ctx.explain(`알아 두기: ${qj('rm', '으로')} 지운 건 휴지통에 가지 않고 바로 사라져요. 되돌리기(⌘Z)도 안 돼요. 그래서 지우기 전에 이름을 꼭 두 번 확인해요.`, 'tip')
  }
  return code
})

def('rmdir', { path: '/bin/rmdir', summary: '빈 폴더 지우기' }, (ctx) => {
  const { vfs } = ctx
  const { operands, bad } = getopts(ctx.args, 'pv')
  if (bad) {
    ctx.err(`rmdir: invalid option -- ${bad}\n`)
    return usageError(ctx, 'usage: rmdir [-p] directory ...', `${qj('rmdir', '은')} 보통 옵션 없이 ${q('rmdir 폴더')}처럼 써요.`)
  }
  if (!operands.length) return usageError(ctx, 'usage: rmdir [-p] directory ...', `지울 빈 폴더 이름을 붙여 주세요. 예: ${q('rmdir 빈폴더')}`)
  let code = 0
  for (const operand of operands) {
    const abs = ctx.abs(operand)
    const info = vfs.stat(abs)
    if (!info) {
      code = 1
      ctx.err(`rmdir: ${operand}: ${ERRNO[vfs.whyMissing(abs)] ?? ERRNO.ENOENT}\n`)
      notFound(ctx, operand, operands, '폴더')
      continue
    }
    if (info.type !== 'dir') {
      code = 1
      ctx.err(`rmdir: ${operand}: Not a directory\n`)
      ctx.explain(`${qj('rmdir', '은')} 빈 폴더만 지워요. 파일은 ${qj('rm ' + shellQuote(operand), '으로')} 지워요.`)
      continue
    }
    const kind = dangerKind(vfs, abs)
    if (kind) {
      code = 1
      ctx.err(`rmdir: ${operand}: ${kind === 'root' ? 'Resource busy' : ERRNO.EACCES}\n`)
      ctx.explain('맥이 늘 쓰는 기본 폴더라서 지울 수 없게 지켜져 있어요.')
      continue
    }
    if (vfs.list(abs, { all: true }).length) {
      code = 1
      ctx.err(`rmdir: ${operand}: Directory not empty\n`)
      ctx.explain(`폴더 안에 아직 뭔가 있어서 못 지워요. ${qj('ls -a ' + shellQuote(operand), '으로')} 안을 확인해 보세요. 숨김 파일이 있을 수도 있어요.`)
      continue
    }
    const denied = writeDenied(vfs, abs)
    if (denied) {
      code = 1
      ctx.err(`rmdir: ${operand}: ${ERRNO[denied]}\n`)
      deniedNote(ctx)
      continue
    }
    vfs.remove(abs)
  }
  return code
})

// ───────────────────────── cp / mv ─────────────────────────

const CP_USAGE = 'usage: cp [-R [-H | -L | -P]] [-fi | -n] [-aclpSsvXx] source_file target_file\n       cp [-R [-H | -L | -P]] [-fi | -n] [-aclpSsvXx] source_file ... target_directory'
const MV_USAGE = 'usage: mv [-f | -i | -n] [-hv] source target\n       mv [-f | -i | -n] [-v] source ... directory'

function joinPath(dir, name) {
  return dir.endsWith('/') ? dir + name : `${dir}/${name}`
}

def('cp', { path: '/bin/cp', summary: '파일 복사하기' }, (ctx) => {
  const { vfs } = ctx
  const { opts, operands, bad } = getopts(ctx.args, 'RrHLPfinaclpSsvXx')
  if (bad) {
    ctx.err(`cp: invalid option -- ${bad}\n`)
    return usageError(ctx, CP_USAGE, `${q('cp')}에 없는 옵션이에요. 폴더를 복사할 땐 ${qj('cp -r', '을')} 써요.`)
  }
  if (operands.length < 2) {
    return usageError(ctx, CP_USAGE, `${q('cp')} 뒤에는 이름이 두 개 필요해요: 무엇을, 어디로. 예: ${q('cp 일기.txt 일기-복사.txt')}`)
  }
  const recursive = opts.R || opts.r || opts.a
  const target = operands[operands.length - 1]
  const sources = operands.slice(0, -1)
  const targetAbs = ctx.abs(target)
  const targetInfo = vfs.stat(targetAbs)
  const intoDir = targetInfo?.type === 'dir'
  if (sources.length > 1 && !intoDir) {
    ctx.err(`cp: ${target} is not a directory\n`)
    ctx.explain(`여러 개를 복사할 땐 마지막 이름이 폴더여야 해요. 그 폴더 안으로 복사돼요.`)
    return 1
  }
  let code = 0
  for (const src of sources) {
    const srcAbs = ctx.abs(src)
    const info = vfs.stat(srcAbs)
    if (!info) {
      code = 1
      ctx.err(`cp: ${src}: ${ERRNO[vfs.whyMissing(srcAbs)] ?? ERRNO.ENOENT}\n`)
      notFound(ctx, src, operands)
      continue
    }
    if (info.type === 'dir' && !recursive) {
      code = 1
      ctx.err(`cp: ${src} is a directory (not copied).\n`)
      ctx.explain(`폴더를 통째로 복사하려면 ${qj('-r', '을')} 붙여요. 예: ${q(`cp -r ${shellQuote(src)} ${shellQuote(target)}`)}`)
      continue
    }
    const contentsOnly = info.type === 'dir' && /\/$/.test(src) && intoDir
    const destAbs = contentsOnly ? targetAbs : intoDir ? joinPath(targetAbs, info.name) : targetAbs
    const destShown = intoDir && !contentsOnly ? joinPath(target, info.name) : target
    if (vfs.canonical(destAbs) === info.path) {
      code = 1
      ctx.err(`cp: ${src} and ${destShown} are identical (not copied).\n`)
      ctx.explain('같은 자리에 같은 이름으로는 복사할 수 없어요. 새 이름을 붙여 주세요.')
      continue
    }
    const denied = writeDenied(vfs, destAbs)
    if (denied) {
      code = 1
      ctx.err(`cp: ${destShown}: ${ERRNO[denied]}\n`)
      deniedNote(ctx)
      continue
    }
    try {
      if (contentsOnly) for (const child of vfs.list(srcAbs, { all: true })) vfs.copy(child.path, joinPath(destAbs, child.name), { recursive: true })
      else vfs.copy(srcAbs, destAbs, { recursive: Boolean(recursive) })
      if (opts.v) ctx.out(`${src} -> ${destShown}\n`)
    } catch (e) {
      code = 1
      ctx.err(`cp: ${destShown}: ${err(e)}\n`)
      if (e.code === 'ENOENT') ctx.explain(`복사할 곳의 폴더 ${qj(dirname(target), '이')} 없어요. 먼저 ${qj('mkdir', '으로')} 만들어요.`)
      else if (e.code === 'EINVAL') ctx.explain('폴더를 자기 자신 안으로는 복사할 수 없어요.')
    }
  }
  return code
})

def('mv', { path: '/bin/mv', summary: '옮기기 또는 이름 바꾸기' }, (ctx) => {
  const { vfs } = ctx
  const { opts, operands, bad } = getopts(ctx.args, 'finhv')
  if (bad) {
    ctx.err(`mv: invalid option -- ${bad}\n`)
    return usageError(ctx, MV_USAGE, `${qj('mv', '은')} 보통 옵션 없이 ${q('mv 무엇을 어디로')}처럼 써요.`)
  }
  if (operands.length < 2) {
    return usageError(ctx, MV_USAGE, `${q('mv')} 뒤에는 이름이 두 개 필요해요: 무엇을, 어디로(또는 새 이름). 예: ${q('mv 메모.txt Documents')}`)
  }
  const target = operands[operands.length - 1]
  const sources = operands.slice(0, -1)
  const targetAbs = ctx.abs(target)
  const targetInfo = vfs.stat(targetAbs)
  if (sources.length > 1 && targetInfo?.type !== 'dir') {
    return usageError(ctx, MV_USAGE, `여러 개를 옮길 땐 마지막 이름이 '있는 폴더'여야 해요. ${q(target)} 폴더가 없다면 먼저 ${qj('mkdir ' + shellQuote(target), '으로')} 만들어요.`)
  }
  let code = 0
  for (const src of sources) {
    const srcAbs = ctx.abs(src)
    const info = vfs.stat(srcAbs)
    const sameNode = info && targetInfo && info.path === targetInfo.path
    const intoDir = targetInfo?.type === 'dir' && !sameNode
    const name = info ? info.name : opName(src)
    const destAbs = intoDir ? joinPath(targetAbs, name) : targetAbs
    const destShown = intoDir ? joinPath(target, opName(src)) : target
    const fail = (errCode, explain) => {
      ctx.err(`mv: rename ${src} to ${destShown}: ${ERRNO[errCode] ?? errCode}\n`)
      if (explain) ctx.explain(explain)
    }
    if (!info) {
      code = 1
      fail(vfs.whyMissing(srcAbs) ?? 'ENOENT')
      notFound(ctx, src, operands)
      continue
    }
    if (dangerKind(vfs, srcAbs)) {
      code = 1
      fail('EACCES', '맥이 늘 쓰는 기본 폴더라서 옮기거나 이름을 바꿀 수 없게 지켜져 있어요.')
      continue
    }
    const denied = writeDenied(vfs, srcAbs) || writeDenied(vfs, destAbs)
    if (denied) {
      code = 1
      fail(denied)
      deniedNote(ctx)
      continue
    }
    if (opts.n && vfs.exists(destAbs) && !sameNode) continue
    try {
      vfs.move(srcAbs, destAbs)
      if (opts.v) ctx.out(`${src} -> ${destShown}\n`)
    } catch (e) {
      code = 1
      if (e.code === 'ENOENT') fail('ENOENT', `옮길 곳의 폴더 ${qj(dirname(destShown), '이')} 없어요. 먼저 ${qj('mkdir ' + shellQuote(dirname(destShown)), '으로')} 만들거나, 이름을 다시 확인해 보세요.`)
      else if (e.code === 'EINVAL') fail('EINVAL', '폴더를 자기 자신 안으로는 옮길 수 없어요.')
      else if (e.code === 'ENOTEMPTY') fail('ENOTEMPTY', `옮길 곳에 같은 이름의 폴더가 이미 있고, 안이 비어 있지 않아요. 다른 이름을 써 보세요.`)
      else fail(e.code, '옮길 곳에 같은 이름이 이미 있는데 종류(파일/폴더)가 달라요. 다른 이름을 써 보세요.')
    }
  }
  return code
})

// ───────────────────────── open ─────────────────────────

/** vfs 에는 없지만 진짜 맥에 기본으로 있는 앱들 (open -a 로 열 수 있는 이름) */
const KNOWN_APPS = { Finder: 'Finder', 'Archive Utility': '압축 해제 유틸리티', Home: '홈', Shortcuts: '단축어', Stocks: '주식', TV: 'TV', 'Find My': '나의 찾기', 'Voice Memos': '음성 메모', Siri: 'Siri', 'Time Machine': 'Time Machine' }

/** open -a 이름 → 진짜 앱 이름 (영어 이름, Finder 한국어 이름 모두 받아요) 또는 null */
export function findApp(vfs, query) {
  const want = String(query).replace(/\.app$/i, '').toLowerCase()
  for (const [path, localized] of APPLICATIONS) {
    const name = basename(path).replace(/\.app$/, '')
    if ((name.toLowerCase() === want || localized.toLowerCase() === want) && vfs.exists(path)) return name
  }
  for (const dir of ['/Applications', '/Applications/Utilities']) {
    if (!vfs.exists(dir, 'dir')) continue
    for (const info of vfs.list(dir)) {
      if (info.app && (info.name.replace(/\.app$/, '').toLowerCase() === want || (info.localized ?? '').toLowerCase() === want)) return info.name.replace(/\.app$/, '')
    }
  }
  for (const [name, localized] of Object.entries(KNOWN_APPS)) {
    if (name.toLowerCase() === want || localized.toLowerCase() === want) return name
  }
  return null
}

function openRequest(ctx, info, { app, editor, reveal }) {
  if (reveal) return { kind: 'finder', path: dirname(info.path), select: info.path }
  if (info.type === 'dir') {
    if (info.app) return { kind: 'app', name: info.name.replace(/\.app$/, ''), path: info.path }
    return { kind: 'finder', path: info.path }
  }
  const ext = extname(info.name)
  if (editor || app === 'TextEdit') return { kind: 'text', path: info.path, app: 'TextEdit' }
  if (app === 'Safari' || (!app && (ext === 'html' || ext === 'htm'))) return { kind: 'browser', path: info.path, app: 'Safari' }
  if (info.art || ['png', 'jpg', 'jpeg', 'gif', 'pdf'].includes(ext) || app === 'Preview') {
    return { kind: 'image', path: info.path, art: info.art, app: app ?? 'Preview' }
  }
  if (app) return { kind: 'app', name: app, path: info.path }
  if (ext === 'mp3') return { kind: 'app', name: 'Music', path: info.path }
  if (ext === 'mp4' || ext === 'mov') return { kind: 'app', name: 'QuickTime Player', path: info.path }
  if (ext === 'zip') return { kind: 'app', name: 'Archive Utility', path: info.path }
  return { kind: 'text', path: info.path, app: 'TextEdit' }
}

const OPEN_USAGE = 'Usage: open [-e] [-t] [-f] [-W] [-R] [-n] [-g] [-h] [-s <partial SDK name>][-b <bundle identifier>] [-a <application>] [-u URL] [filenames] [--args arguments]\nHelp: Open opens files from a shell.\n      By default, opens each file using the default application for that file.\n      If the file is in the form of a URL, the file will be opened as a URL.'

def('open', { path: '/usr/bin/open', summary: '파일·폴더·앱 열기 (두 번 클릭과 같아요)' }, (ctx) => {
  const { vfs } = ctx
  const { opts, operands, bad, missing } = getopts(ctx.args, 'a:b:u:etfWRngjFhs:')
  if (bad || missing) {
    ctx.err(`open: invalid option -- ${bad ?? missing}\n${OPEN_USAGE}\n`)
    ctx.explain(`${q('open')}에 없는 옵션이에요. 앱으로 열 땐 ${qj('open -a 앱이름', '이에요')}.`)
    return 1
  }
  let app = null
  if (opts.a) {
    app = findApp(vfs, opts.a)
    if (!app) {
      ctx.err(`Unable to find application named '${opts.a}'\n`)
      ctx.explain(`이름이 ${q(opts.a)}인 앱을 찾지 못했어요. 앱 이름은 영어로 써요. 예: ${q('open -a Calculator')}, ${q('open -a TextEdit')}`)
      return 1
    }
  }
  const items = opts.u ? [opts.u, ...operands] : operands
  if (!items.length) {
    if (app) {
      const req = { kind: 'app', name: app }
      ctx.set('open', req)
      ctx.set('opens', [req])
      return 0
    }
    ctx.err(OPEN_USAGE + '\n')
    ctx.explain(`무엇을 열지 붙여 주세요. 예: ${q('open .')}(지금 폴더를 Finder로), ${q('open 사진.jpg')}, ${q('open -a Calculator')}`)
    return 1
  }
  const opens = []
  let code = 0
  for (const item of items) {
    if (/^[a-z][a-z0-9+.-]*:/i.test(item) && !vfs.exists(ctx.abs(item))) {
      opens.push({ kind: 'url', url: item })
      continue
    }
    const abs = ctx.abs(item)
    const info = vfs.stat(abs)
    if (!info) {
      code = 1
      ctx.err(`The file ${abs} does not exist.\n`)
      if (/^(www\.)?[a-z0-9-]+(\.[a-z0-9-]+)*\.(com|net|org|kr|io|dev|app)(\/.*)?$/i.test(item)) {
        ctx.explain(`웹 주소는 ${q('https://')}부터 써야 해요. 예: ${q('open https://' + item)}`)
      } else notFound(ctx, item, operands, '파일이나 폴더')
      continue
    }
    opens.push(openRequest(ctx, info, { app, editor: opts.e || opts.t, reveal: opts.R }))
  }
  if (opens.length) {
    ctx.set('open', opens[opens.length - 1])
    ctx.set('opens', opens)
  }
  return code
})

// ───────────────────────── say / clear / exit ─────────────────────────

def('say', { path: '/usr/bin/say', summary: '글자를 소리 내어 읽기' }, (ctx) => {
  const { opts, operands, bad, missing } = getopts(ctx.args, 'v:r:f:o:i')
  if (bad || missing) {
    ctx.err(`say: invalid option -- ${bad ?? missing}\n`)
    ctx.explain(`${q('say')} 뒤에 읽을 글을 써요. 예: ${q('say 안녕하세요')}`)
    return 1
  }
  let text = operands.join(' ')
  if (opts.f) {
    const info = ctx.vfs.stat(ctx.abs(opts.f))
    if (!info || info.type !== 'file') {
      ctx.err(`Error reading file: ${opts.f}\n`)
      notFound(ctx, opts.f, [], '파일')
      return 1
    }
    text = info.binary ? '' : ctx.vfs.read(info.path)
  } else if (!text && ctx.stdin !== null) text = ctx.stdin
  if (!text.trim()) {
    ctx.explain(`읽을 글을 붙여 주세요. 예: ${q('say 안녕하세요')}. (진짜 터미널에서 ${q('say')}만 치면 글을 기다려요. ${q('control')} + ${q('C')}로 빠져나와요.)`, 'info')
    return 0
  }
  ctx.set('say', text.trim())
  if (opts.v) ctx.set('sayVoice', opts.v)
  if (opts.r) ctx.set('sayRate', Number(opts.r))
  return 0
})

def('clear', { path: '/usr/bin/clear', summary: '화면 깨끗하게 지우기' }, (ctx) => {
  ctx.set('clear', true)
  return 0
})

def('exit', { builtin: true, path: null, summary: '터미널 끝내기' }, (ctx) => {
  ctx.out('\n[프로세스 완료됨]\n')
  ctx.set('exit', true)
  return 0
})
COMMANDS.set('logout', { ...COMMANDS.get('exit'), name: 'logout' })

// ───────────────────────── history / whoami / date / cal ─────────────────────────

def('history', { builtin: true, path: null, summary: '지금까지 친 명령 목록 보기' }, (ctx) => {
  const all = ctx.sh.history.slice(0, -1) // 지금 친 history 자신은 빼요 (zsh 와 같게)
  const { operands, bad } = getopts(ctx.args, 'nrdDfEi')
  if (bad) {
    ctx.err(`history: bad option: -${bad}\n`)
    ctx.explain(`${qj('history', '은')} 옵션 없이 쳐요.`)
    return 1
  }
  let start = Math.max(0, all.length - 16)
  if (operands[0] !== undefined) {
    const n = Number(operands[0])
    if (!Number.isInteger(n)) {
      ctx.err(`history: event not found: ${operands[0]}\n`)
      ctx.explain(`${qj('history', '은')} 그냥 치거나, 뒤에 숫자만 붙여요. 예: ${q('history')}, ${q('history 1')}`)
      return 1
    }
    start = n > 0 ? n - 1 : Math.max(0, all.length + n)
  }
  const lines = []
  for (let i = start; i < all.length; i++) lines.push(`${String(i + 1).padStart(5)}  ${all[i]}`)
  if (!lines.length) {
    ctx.explain('아직 친 명령이 없어요. 명령을 몇 개 친 다음에 다시 해 보세요.', 'info')
    return 0
  }
  ctx.out(joinLines(lines))
  return 0
})

def('whoami', { path: '/usr/bin/whoami', summary: '내 계정 이름 보기' }, (ctx) => {
  ctx.out(ctx.username + '\n')
  return 0
})

def('date', { path: '/bin/date', summary: '오늘 날짜와 시각 보기' }, (ctx) => {
  const format = ctx.args.find((a) => a.startsWith('+'))
  const other = ctx.args.find((a) => !a.startsWith('+') && a !== '-u')
  if (other !== undefined) {
    ctx.err(other.startsWith('-') ? `date: illegal option -- ${other[1] ?? ''}\n` : `date: settimeofday (timeval): Operation not permitted\n`)
    ctx.explain(`${qj('date', '은')} 뒤에 아무것도 안 붙이고 쳐요. 날짜를 바꾸는 건 관리자만 할 수 있어요.`)
    return 1
  }
  ctx.out((format ? strftime(format.slice(1), ctx.now()) : formatKoreanDate(ctx.now())) + '\n')
  return 0
})

/** 달력 (macOS cal, ko_KR) */
export function calendar(year, month, todayDay = null) {
  const title = `${month}월 ${year}`
  const width = 20
  const left = Math.floor((width - displayWidth(title)) / 2)
  const lines = [' '.repeat(left) + title, '일 월 화 수 목 금 토']
  const first = new Date(Date.UTC(year, month - 1, 1)).getUTCDay()
  const days = new Date(Date.UTC(year, month, 0)).getUTCDate()
  let line = '   '.repeat(first)
  for (let d = 1; d <= days; d++) {
    line += String(d).padStart(2) + ' '
    if ((first + d) % 7 === 0 || d === days) {
      lines.push(line.replace(/\s+$/, ''))
      line = ''
    }
  }
  return { text: lines.join('\n') + '\n', today: todayDay }
}

def('cal', { path: '/usr/bin/cal', summary: '이번 달 달력 보기' }, (ctx) => {
  const now = kstParts(ctx.now())
  const nums = ctx.args.filter((a) => !a.startsWith('-'))
  let year = now.year
  let month = now.month
  if (nums.length === 2) {
    month = Number(nums[0])
    year = Number(nums[1])
  } else if (nums.length === 1) {
    ctx.explain(`이 연습장의 ${qj('cal', '은')} 한 달씩만 보여 줘요. 예: ${q('cal')} 또는 ${q('cal 3 2027')}`, 'info')
    month = 1
    year = Number(nums[0])
  }
  if (!(month >= 1 && month <= 12) || !(year >= 1 && year <= 9999)) {
    ctx.err(`cal: ${nums.join(' ')} is neither a month number (1..12) nor a name\n`)
    ctx.explain(`달은 1부터 12까지 숫자로 써요. 예: ${q('cal 3 2027')}`)
    return 1
  }
  const { text } = calendar(year, month)
  const today = year === now.year && month === now.month ? now.day : null
  ctx.out(text, { type: 'calendar', year, month, today })
  return 0
})

// ───────────────────────── man / help / which ─────────────────────────

/** 짧은 한국어 설명서 */
export const MAN = {
  pwd: { name: 'pwd – return working directory name', ko: '지금 내가 있는 폴더의 전체 경로를 보여 줘요.', syn: 'pwd', ex: [['pwd', '지금 위치 보기']] },
  ls: {
    name: 'ls – list directory contents', ko: '폴더 안에 있는 파일과 폴더 목록을 보여 줘요.', syn: 'ls [-alFGR1] [file ...]',
    opts: [['-a', '점(.)으로 시작하는 숨김 파일도 보여 줘요'], ['-l', '자세히: 권한, 주인, 크기, 날짜'], ['-F', '폴더 뒤에 / 를 붙여 줘요'], ['-G', '종류별로 색을 입혀요'], ['-R', '안쪽 폴더까지 모두 보여 줘요'], ['-1', '한 줄에 하나씩']],
    ex: [['ls', '지금 폴더 목록'], ['ls Desktop', '데스크탑 안 보기'], ['ls -la', '숨김 파일까지 자세히']],
  },
  cd: { name: 'cd – change the working directory (zsh 내장 명령)', ko: '다른 폴더로 내 위치를 옮겨요.', syn: 'cd [폴더]', opts: [['(없음)', '홈 폴더(~)로'], ['..', '부모 폴더로'], ['-', '바로 전에 있던 폴더로']], ex: [['cd Desktop', '데스크탑으로'], ['cd ..', '한 칸 위로'], ['cd', '홈 폴더로']] },
  mkdir: { name: 'mkdir – make directories', ko: '새 폴더를 만들어요.', syn: 'mkdir [-p] directory_name ...', opts: [['-p', '중간 폴더도 한꺼번에 만들어요']], ex: [['mkdir 숙제', '숙제 폴더 만들기'], ['mkdir -p 학교/6학년', '중간 폴더까지']] },
  touch: { name: 'touch – change file access and modification times', ko: '빈 파일을 만들어요. 이미 있으면 바뀐 시각만 지금으로 고쳐요.', syn: 'touch file ...', ex: [['touch 메모.txt', '빈 파일 만들기']] },
  cat: { name: 'cat – concatenate and print files', ko: '파일 내용을 화면에 보여 줘요. 여러 파일을 이어서 보여 줄 수도 있어요.', syn: 'cat [-n] [file ...]', opts: [['-n', '줄 번호를 붙여요']], ex: [['cat 일기.txt', '파일 읽기'], ['cat -n 일기.txt', '줄 번호와 함께']] },
  echo: { name: 'echo – write arguments to the standard output', ko: '쓴 글자를 그대로 다시 보여 줘요. > 와 함께 쓰면 파일에 글을 넣어요.', syn: 'echo [-n] [string ...]', opts: [['-n', '끝에 줄바꿈을 하지 않아요']], ex: [['echo 안녕', '안녕 찍기'], ['echo 안녕 > 인사.txt', '파일에 쓰기'], ['echo 또 >> 인사.txt', '파일 끝에 덧붙이기']] },
  rm: { name: 'rm, unlink – remove directory entries', ko: '파일을 지워요. 휴지통을 거치지 않고 바로 사라져요!', syn: 'rm [-f | -i] [-dRrv] file ...', opts: [['-r', '폴더와 그 안의 모든 것을 지워요'], ['-f', '없는 파일이어도 오류를 내지 않아요'], ['-i', '지우기 전에 하나씩 물어봐요']], ex: [['rm 낙서.txt', '파일 지우기'], ['rm -r 연습', '폴더째 지우기 (조심!)']] },
  rmdir: { name: 'rmdir – remove directories', ko: '빈 폴더를 지워요. 안에 뭔가 있으면 지우지 않아요.', syn: 'rmdir directory ...', ex: [['rmdir 빈폴더', '빈 폴더 지우기']] },
  cp: { name: 'cp – copy files', ko: '파일을 복사해요. 폴더를 복사할 땐 -r 을 붙여요.', syn: 'cp [-r] source_file target_file\n     cp [-r] source_file ... target_directory', opts: [['-r', '폴더를 통째로 복사해요']], ex: [['cp 일기.txt 일기2.txt', '복사본 만들기'], ['cp 일기.txt Documents', '문서 폴더에 복사']] },
  mv: { name: 'mv – move files', ko: '파일이나 폴더를 옮기거나 이름을 바꿔요.', syn: 'mv source target\n     mv source ... directory', ex: [['mv 메모.txt Documents', '문서 폴더로 옮기기'], ['mv 메모.txt 할일.txt', '이름 바꾸기']] },
  open: { name: 'open – open files and directories', ko: 'Finder에서 두 번 클릭한 것처럼 파일, 폴더, 앱, 웹 주소를 열어요.', syn: 'open [-a application] [-e] [-R] file ...', opts: [['-a 앱', '그 앱으로 열어요'], ['-e', '텍스트 편집기로 열어요'], ['-R', 'Finder에서 위치를 보여 줘요']], ex: [['open .', '지금 폴더를 Finder로'], ['open 사진.jpg', '사진 보기'], ['open -a Calculator', '계산기 켜기']] },
  say: { name: 'say – Convert text to audible speech', ko: '쓴 글을 맥이 소리 내어 읽어 줘요.', syn: 'say [-v voice] [-r rate] [string ...]', opts: [['-v 목소리', '목소리를 골라요 (예: Yuna)'], ['-r 빠르기', '말하는 빠르기']], ex: [['say 안녕하세요', '소리 내어 읽기']] },
  clear: { name: 'clear – clear the terminal screen', ko: '터미널 화면을 깨끗하게 지워요. 파일은 지우지 않아요.', syn: 'clear', ex: [['clear', '화면 지우기']] },
  history: { name: 'history – list command history (zsh 내장 명령)', ko: '지금까지 친 명령들을 번호와 함께 보여 줘요.', syn: 'history', ex: [['history', '친 명령 목록']] },
  whoami: { name: 'whoami – display effective user id', ko: '지금 맥을 쓰고 있는 계정 이름을 보여 줘요.', syn: 'whoami', ex: [['whoami', '내 이름 보기']] },
  date: { name: 'date – display or set date and time', ko: '오늘 날짜와 지금 시각을 보여 줘요.', syn: 'date [+format]', ex: [['date', '날짜와 시각'], ['date +%Y', '올해 연도만']] },
  cal: { name: 'cal, ncal – displays a calendar and the date of Easter', ko: '달력을 보여 줘요.', syn: 'cal [[month] year]', ex: [['cal', '이번 달'], ['cal 3 2027', '2027년 3월']] },
  man: { name: 'man – display online manual documentation pages', ko: '명령의 설명서를 보여 줘요.', syn: 'man command', ex: [['man ls', 'ls 설명서']] },
  which: { name: 'which – locate a program file in the user\'s path (zsh 내장 명령)', ko: '명령이 어디에 있는 프로그램인지 알려 줘요.', syn: 'which name ...', ex: [['which ls', '/bin/ls']] },
  head: { name: 'head – display first lines of a file', ko: '파일의 앞부분(기본 10줄)만 보여 줘요.', syn: 'head [-n count] [file ...]', opts: [['-n 숫자', '보여 줄 줄 수']], ex: [['head 일기.txt', '앞 10줄'], ['head -n 3 일기.txt', '앞 3줄']] },
  tail: { name: 'tail – display the last part of a file', ko: '파일의 뒷부분(기본 10줄)만 보여 줘요.', syn: 'tail [-n count] [file ...]', opts: [['-n 숫자', '보여 줄 줄 수']], ex: [['tail 기록.log', '끝 10줄'], ['tail -n 3 기록.log', '끝 3줄']] },
  wc: { name: 'wc – word, line, character, and byte count', ko: '줄 수, 낱말 수, 바이트 수를 세어 줘요.', syn: 'wc [-clmw] [file ...]', opts: [['-l', '줄 수만'], ['-w', '낱말 수만'], ['-c', '바이트 수만']], ex: [['wc 일기.txt', '모두 세기'], ['wc -l 일기.txt', '줄 수만']] },
  grep: { name: 'grep, egrep, fgrep, rgrep – file pattern searcher', ko: '파일에서 어떤 글자가 들어 있는 줄만 찾아서 보여 줘요.', syn: 'grep [-inrvc] pattern [file ...]', opts: [['-i', '대소문자를 무시해요'], ['-n', '줄 번호를 붙여요'], ['-r', '폴더 안 파일을 모두 뒤져요'], ['-v', '그 글자가 없는 줄만'], ['-c', '찾은 줄 수만']], ex: [['grep 쿠키 기록.txt', '쿠키가 들어간 줄'], ['grep -rn 쿠키 .', '여기 모든 파일에서']] },
  sort: { name: 'sort – sort or merge records (lines) of text and binary files', ko: '줄들을 가나다(ABC) 순서로 늘어놓아요.', syn: 'sort [-nru] [file ...]', opts: [['-r', '거꾸로'], ['-n', '숫자 크기 순서로'], ['-u', '같은 줄은 한 번만']], ex: [['sort 이름.txt', '순서대로']] },
  file: { name: 'file – determine file type', ko: '파일이 어떤 종류(글, 사진, 폴더 …)인지 알려 줘요.', syn: 'file file ...', ex: [['file 고양이.jpg', '사진인지 확인']] },
  exit: { name: 'exit – exit the shell (zsh 내장 명령)', ko: '터미널(셸)을 끝내요.', syn: 'exit', ex: [['exit', '끝내기']] },
  sudo: { name: 'sudo, sudoedit – execute a command as another user', ko: '관리자(root) 권한으로 명령을 실행해요. 맥 전체를 바꿀 수 있는 아주 센 힘이라 비밀번호를 물어봐요.', syn: 'sudo command', ex: [['sudo …', '보호자와 함께할 때만']] },
}

function renderMan(name, page) {
  const upper = `${name.toUpperCase()}(1)`
  const mid = 'General Commands Manual'
  const gap = Math.max(1, Math.floor((TERM_WIDTH - upper.length * 2 - mid.length) / 2))
  const lines = [`${upper}${' '.repeat(gap)}${mid}${' '.repeat(gap)}${upper}`, '', 'NAME', `     ${page.name}`, `     (${page.ko})`, '', 'SYNOPSIS', `     ${page.syn}`]
  if (page.opts?.length) {
    lines.push('', '설명')
    const w = Math.max(...page.opts.map(([o]) => displayWidth(o)))
    for (const [o, d] of page.opts) lines.push(`     ${padEndW(o, w)}   ${d}`)
  }
  if (page.ex?.length) {
    lines.push('', '예시')
    const w = Math.max(...page.ex.map(([e]) => displayWidth(e)))
    for (const [e, d] of page.ex) lines.push(`     ${padEndW(e, w)}   ${d}`)
  }
  lines.push('', 'macOS')
  return lines.join('\n') + '\n'
}

def('man', { path: '/usr/bin/man', summary: '명령 설명서 보기' }, (ctx) => {
  const names = ctx.args.filter((a) => !a.startsWith('-'))
  if (!names.length) {
    ctx.err("What manual page do you want?\nFor example, try 'man man'.\n")
    ctx.explain(`어떤 명령의 설명서를 볼지 붙여 주세요. 예: ${q('man ls')}`)
    return 1
  }
  let code = 0
  for (const name of names) {
    const page = MAN[name] ?? (name === 'logout' ? MAN.exit : null)
    if (page) {
      ctx.out(renderMan(name, page))
      continue
    }
    if (REAL_BUT_UNSUPPORTED[name] || ['python3', 'git', 'tree', 'help'].includes(name)) {
      ctx.explain(`${q(name)} 설명서는 이 연습장에 없어요. 진짜 맥에서 ${qj('man ' + name, '을')} 쳐 보세요.`, 'info')
      code = 1
      continue
    }
    code = 1
    ctx.err(`No manual entry for ${name}\n`)
    ctx.explain(`이름이 ${q(name)}인 설명서가 없어요. 명령 이름을 다시 확인해 보세요.`)
  }
  if (code === 0 && !ctx.session.manNoted) {
    ctx.session.manNoted = true
    ctx.explain(`진짜 맥의 ${qj('man', '은')} 긴 설명서를 한 화면씩 보여 줘요. 스페이스바로 넘기고, ${qj('q', '을')} 누르면 빠져나와요. 여기서는 짧게 줄여서 보여 줘요.`, 'tip')
  }
  return code
})

const HELP_LIST = [
  ['어디에 있지?', ['pwd', 'ls', 'cd']],
  ['만들기', ['mkdir', 'touch', 'echo']],
  ['보기', ['cat', 'head', 'tail', 'open', 'file']],
  ['옮기기·복사·지우기', ['mv', 'cp', 'rm', 'rmdir']],
  ['찾기·세기·정렬', ['grep', 'wc', 'sort']],
  ['그 밖에', ['say', 'date', 'cal', 'whoami', 'history', 'which', 'man', 'clear', 'exit']],
]

def('help', { path: null, builtin: true, siteOnly: true, summary: '이 연습 터미널의 명령 목록' }, (ctx) => {
  const lines = ['이 연습 터미널에서 쓸 수 있는 명령이에요.', '']
  for (const [group, names] of HELP_LIST) {
    lines.push(`[${group}]`)
    for (const name of names) lines.push(`  ${name.padEnd(8)} ${COMMANDS.get(name)?.summary ?? ''}`)
    lines.push('')
  }
  lines.push('자세한 설명: man 명령이름   (예: man ls)')
  ctx.out(lines.join('\n') + '\n')
  ctx.explain(`이 ${q('help')} 목록은 연습장에만 있어요. 진짜 맥의 zsh에는 ${q('help')} 명령이 없어서 ${qj('zsh: command not found: help', '이')} 나와요. 진짜 맥에서는 ${qj('man 명령이름', '으로')} 설명서를 봐요.`, 'info')
  return 0
})

/** 연습장 밖 명령의 경로 (which 용) */
const EXTERNAL_PATHS = { python3: '/usr/bin/python3', git: '/usr/bin/git', sudo: '/usr/bin/sudo' }

def('which', { builtin: true, path: '/usr/bin/which', summary: '명령이 어디 있는 프로그램인지 보기' }, (ctx) => {
  const { operands, bad } = getopts(ctx.args, 'as')
  if (bad) {
    ctx.err(`which: bad option: -${bad}\n`)
    ctx.explain(`${qj('which', '은')} 옵션 없이 ${q('which ls')}처럼 써요.`)
    return 1
  }
  if (!operands.length) {
    ctx.explain(`찾을 명령 이름을 붙여 주세요. 예: ${q('which ls')}`, 'info')
    return 1
  }
  let code = 0
  for (const name of operands) {
    const cmd = COMMANDS.get(name)
    if (ZSH_RESERVED.has(name)) ctx.out(`${name}: shell reserved word\n`)
    else if (cmd && !cmd.siteOnly && cmd.builtin) ctx.out(`${name}: shell built-in command\n`)
    else if (cmd && !cmd.siteOnly && cmd.path) ctx.out(cmd.path + '\n')
    else if (EXTERNAL_PATHS[name]) ctx.out(EXTERNAL_PATHS[name] + '\n')
    else if (name === 'claude' && ctx.sh.claudeEnabled) ctx.out(`${ctx.home}/.local/bin/claude\n`)
    else if (REAL_BUT_UNSUPPORTED[name]?.[0]) ctx.out(REAL_BUT_UNSUPPORTED[name][0] + '\n')
    else if (REAL_BUT_UNSUPPORTED[name]) ctx.out(`${name}: shell built-in command\n`)
    else {
      code = 1
      ctx.out(`${name} not found\n`)
    }
  }
  return code
})

// ───────────────────────── tree (맥에 기본으로 없음) ─────────────────────────

/** tree 명령처럼 그린 글자 그림 (사이트 전용 그림용) */
export function treeText(vfs, abs, label = '.', { all = false } = {}) {
  const root = vfs.walk(abs, { all })
  if (!root) return ''
  let dirs = 0
  let files = 0
  const lines = [label]
  const draw = (node, prefix) => {
    const kids = node.children ?? []
    kids.forEach((child, i) => {
      const last = i === kids.length - 1
      lines.push(`${prefix}${last ? '└── ' : '├── '}${child.name}`)
      if (child.type === 'dir') {
        dirs++
        if (!child.app) draw(child, prefix + (last ? '    ' : '│   '))
      } else files++
    })
  }
  draw(root, '')
  lines.push('', `${dirs} director${dirs === 1 ? 'y' : 'ies'}, ${files} file${files === 1 ? '' : 's'}`)
  return lines.join('\n') + '\n'
}

// ───────────────────────── head / tail / wc / sort / grep / file ─────────────────────────

/** 파일 이름들(없으면 stdin)에서 { name, text } 를 모아요. 오류는 바로 찍어요. */
function gatherInputs(ctx, cmd, operands, { what = '파일' } = {}) {
  const inputs = []
  let code = 0
  if (!operands.length) {
    if (ctx.stdin !== null) inputs.push({ name: null, text: ctx.stdin })
    else ctx.explain(`읽을 파일 이름을 붙여 주세요. 예: ${q(cmd + ' 일기.txt')}. (진짜 터미널에서 이름 없이 치면 키보드 입력을 기다려요. ${q('control')} + ${q('C')}로 빠져나와요.)`, 'info')
    return { inputs, code }
  }
  for (const operand of operands) {
    if (operand === '-' && ctx.stdin !== null) {
      inputs.push({ name: '-', text: ctx.stdin })
      continue
    }
    const abs = ctx.abs(operand)
    const info = ctx.vfs.stat(abs)
    if (!info) {
      code = 1
      ctx.err(`${cmd}: ${operand}: ${ERRNO[ctx.vfs.whyMissing(abs)] ?? ERRNO.ENOENT}\n`)
      notFound(ctx, operand, operands, what)
      continue
    }
    if (info.type === 'dir') {
      code = 1
      ctx.err(`${cmd}: ${operand}: Is a directory\n`)
      ctx.explain(`폴더는 글처럼 읽을 수 없어요. 폴더 안을 보려면 ${qj('ls ' + shellQuote(operand), '을')} 쳐요.`)
      continue
    }
    inputs.push({ name: operand, text: readText(ctx, info), info })
  }
  return { inputs, code }
}

function headTail(ctx, which) {
  // 옛날 방식 head -5 도 받아요
  const args = ctx.args.map((a) => (/^-\d+$/.test(a) ? `-n${a.slice(1)}` : a))
  const { opts, operands, bad, missing } = getopts(args, which === 'head' ? 'n:c:q' : 'n:c:qrfF')
  const usage = which === 'head' ? 'usage: head [-n lines | -c bytes] [file ...]' : 'usage: tail [-F | -f | -r] [-q] [-b # | -c # | -n #] [file ...]'
  if (bad || missing) {
    ctx.err(`${which}: ${bad ? 'invalid option -- ' + bad : 'option requires an argument -- ' + missing}\n${usage}\n`)
    ctx.explain(`줄 수는 ${q(which + ' -n 3 파일')}처럼 써요.`)
    return 1
  }
  if (opts.f || opts.F) {
    ctx.explain(`진짜 맥에서 ${qj('tail -f', '은')} 파일이 늘어나는 걸 계속 지켜봐요(${q('control')} + ${q('C')}로 멈춰요). 이 연습장에서는 끝부분만 한 번 보여 줘요.`, 'info')
  }
  const count = opts.n !== undefined ? Number(String(opts.n).replace(/^[+-]/, '')) : 10
  if (!Number.isFinite(count)) {
    ctx.err(`${which}: illegal line count -- ${opts.n}\n`)
    ctx.explain(`${q('-n')} 뒤에는 숫자를 써요. 예: ${q(which + ' -n 3 파일')}`)
    return 1
  }
  const { inputs, code } = gatherInputs(ctx, which, operands)
  inputs.forEach((input, i) => {
    if (inputs.length > 1 && !opts.q) ctx.out(`${i ? '\n' : ''}==> ${input.name} <==\n`)
    if (opts.c) {
      const n = Number(opts.c)
      ctx.out(which === 'head' ? input.text.slice(0, n) : input.text.slice(-n))
      return
    }
    const lines = splitLines(input.text)
    let pick = which === 'head' ? lines.slice(0, count) : count === 0 ? [] : lines.slice(-count)
    if (opts.r) pick = [...pick].reverse()
    ctx.out(joinLines(pick))
  })
  return code
}

def('head', { path: '/usr/bin/head', summary: '파일 앞부분 보기', pipe: true }, (ctx) => headTail(ctx, 'head'))
def('tail', { path: '/usr/bin/tail', summary: '파일 뒷부분 보기', pipe: true }, (ctx) => headTail(ctx, 'tail'))

def('wc', { path: '/usr/bin/wc', summary: '줄·낱말·글자 수 세기', pipe: true }, (ctx) => {
  const { opts, operands, bad } = getopts(ctx.args, 'clmwL')
  if (bad) {
    ctx.err(`wc: illegal option -- ${bad}\nusage: wc [-Lclmw] [file ...]\n`)
    ctx.explain(`${q('wc -l')}(줄 수), ${q('wc -w')}(낱말 수), ${q('wc -c')}(바이트 수) 중에서 골라요.`)
    return 1
  }
  const which = []
  if (opts.l) which.push('l')
  if (opts.w) which.push('w')
  if (opts.c) which.push('c')
  if (opts.m) which.push('m')
  if (!which.length) which.push('l', 'w', 'c')
  const { inputs, code } = gatherInputs(ctx, 'wc', operands)
  const totals = { l: 0, w: 0, c: 0, m: 0 }
  const line = (counts, name) => which.map((k) => ' ' + String(counts[k]).padStart(7)).join('') + (name ? ` ${name}` : '') + '\n'
  for (const input of inputs) {
    const t = input.text
    const counts = {
      l: (t.match(/\n/g) ?? []).length,
      w: t.split(/\s+/).filter(Boolean).length,
      c: input.info ? input.info.size : new TextEncoder().encode(t).length,
      m: [...t].length,
    }
    for (const k of Object.keys(totals)) totals[k] += counts[k]
    ctx.out(line(counts, input.name))
  }
  if (inputs.length > 1) ctx.out(line(totals, 'total'))
  return code
})

def('sort', { path: '/usr/bin/sort', summary: '줄을 순서대로 늘어놓기', pipe: true }, (ctx) => {
  const { opts, operands, bad } = getopts(ctx.args, 'rnufbdo:')
  if (bad) {
    ctx.err(`sort: invalid option -- ${bad}\n`)
    ctx.explain(`${q('sort -r')}(거꾸로), ${q('sort -n')}(숫자 순서) 처럼 써요.`)
    return 2
  }
  let lines = []
  let code = 0
  if (!operands.length) {
    if (ctx.stdin === null) {
      ctx.explain(`정렬할 파일 이름을 붙여 주세요. 예: ${q('sort 이름.txt')}`, 'info')
      return 0
    }
    lines = splitLines(ctx.stdin)
  }
  for (const operand of operands) {
    const info = ctx.vfs.stat(ctx.abs(operand))
    if (!info || info.type === 'dir') {
      ctx.err(`sort: cannot read: ${operand}: ${info ? 'Is a directory' : 'No such file or directory'}\n`)
      if (!info) notFound(ctx, operand, operands, '파일')
      return 2
    }
    lines.push(...splitLines(readText(ctx, info)))
  }
  const key = (s) => (opts.f ? s.toLowerCase() : s)
  const cmp = opts.n
    ? (a, b) => (parseFloat(a) || 0) - (parseFloat(b) || 0) || (a < b ? -1 : a > b ? 1 : 0)
    : (a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0)
  lines.sort(cmp)
  if (opts.r) lines.reverse()
  if (opts.u) lines = lines.filter((l, i) => i === 0 || cmp(l, lines[i - 1]) !== 0)
  ctx.out(joinLines(lines))
  return code
})

const GREP_USAGE = 'usage: grep [-abcdDEFGHhIiJLlMmnOopqRSsUVvwXxZz] [-A num] [-B num] [-C[num]]\n\t[-e pattern] [-f file] [--binary-files=value] [--color=when]\n\t[--context[=num]] [--directories=action] [--label] [--line-buffered]\n\t[--null] [pattern] [file ...]'

/** 기본 정규식(BRE) → 자바스크립트 정규식 */
function breToJs(p) {
  let out = ''
  for (let i = 0; i < p.length; i++) {
    const c = p[i]
    if (c === '\\' && i + 1 < p.length) {
      const n = p[++i]
      out += '(){}|+?'.includes(n) ? n : '\\' + n
    } else if ('(){}|+?'.includes(c)) out += '\\' + c
    else out += c
  }
  return out
}

def('grep', { path: '/usr/bin/grep', summary: '파일에서 글자 찾기', pipe: true }, (ctx) => {
  const { vfs } = ctx
  const { opts, operands, bad, missing } = getopts(ctx.args, 'iInrRvclLwxEFhHsqoe:')
  if (bad || missing) {
    ctx.err(`grep: ${bad ? 'invalid option -- ' + bad : 'option requires an argument -- ' + missing}\n${GREP_USAGE}\n`)
    ctx.explain(`자주 쓰는 옵션은 ${q('-i')}(대소문자 무시), ${q('-n')}(줄 번호), ${q('-r')}(폴더 안 모두)예요.`)
    return 2
  }
  const args = [...operands]
  const pattern = opts.e ?? args.shift()
  if (pattern === undefined) {
    ctx.err(GREP_USAGE + '\n')
    ctx.explain(`찾을 글자와 파일 이름을 붙여요. 예: ${q('grep 쿠키 기록.txt')}`)
    return 2
  }
  let source = opts.F ? pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') : opts.E ? pattern : breToJs(pattern)
  if (opts.w) source = `(?<![\\p{L}\\p{N}_])(?:${source})(?![\\p{L}\\p{N}_])`
  if (opts.x) source = `^(?:${source})$`
  let re
  try {
    re = new RegExp(source, opts.i ? 'iu' : 'u')
  } catch {
    try {
      re = new RegExp(source, opts.i ? 'i' : '')
    } catch {
      ctx.err('grep: brackets ([ ]) not balanced\n')
      ctx.explain(`찾을 글자에 ${q('[')}, ${q('(')} 같은 특수 문자가 있으면 따옴표로 감싸고 ${qj('grep -F', '을')} 써요.`)
      return 2
    }
  }
  const recursive = opts.r || opts.R
  const inputs = []
  let code = 0
  if (!args.length) {
    if (recursive) args.push('.')
    else if (ctx.stdin !== null) inputs.push({ name: '(standard input)', text: ctx.stdin })
    else {
      ctx.explain(`어느 파일에서 찾을지 붙여 주세요. 예: ${q('grep ' + shellQuote(pattern) + ' 파일이름')}. (진짜 터미널에서 이름 없이 치면 키보드 입력을 기다려요. ${q('control')} + ${q('C')}로 빠져나와요.)`, 'info')
      return 2
    }
  }
  const addFile = (shown, info) => inputs.push({ name: shown, text: info.binary ? null : vfs.read(info.path), info })
  for (const operand of args) {
    const abs = ctx.abs(operand)
    const info = vfs.stat(abs)
    if (!info) {
      code = 2
      if (!opts.s) ctx.err(`grep: ${operand}: ${ERRNO[vfs.whyMissing(abs)] ?? ERRNO.ENOENT}\n`)
      notFound(ctx, operand, args, '파일')
      continue
    }
    if (info.type === 'dir') {
      if (!recursive) {
        code = 2
        ctx.err(`grep: ${operand}: Is a directory\n`)
        ctx.explain(`폴더 안의 파일을 모두 뒤지려면 ${qj('-r', '을')} 붙여요. 예: ${q(`grep -r ${shellQuote(pattern)} ${shellQuote(operand)}`)}`)
        continue
      }
      const prefix = operand === '.' && !operands.includes('.') ? '' : operand.replace(/\/+$/, '') + '/'
      const visit = (dirAbs, shown) => {
        for (const child of vfs.list(dirAbs, { all: true })) {
          const childShown = shown + child.name
          if (child.type === 'dir') visit(child.path, childShown + '/')
          else addFile(childShown, child)
        }
      }
      visit(info.path, prefix)
      continue
    }
    addFile(operand, info)
  }
  const showName = !opts.h && (opts.H || recursive || inputs.length > 1)
  let matchedAny = false
  for (const input of inputs) {
    if (input.text === null) continue // 사진·프로그램 같은 바이너리 파일은 글자로 찾지 않아요
    const lines = splitLines(input.text)
    const hits = []
    lines.forEach((l, k) => {
      if (re.test(l) !== Boolean(opts.v)) hits.push({ l, n: k + 1 })
    })
    if (hits.length) matchedAny = true
    if (opts.q) continue
    if (opts.l) {
      if (hits.length) ctx.out(input.name + '\n')
      continue
    }
    if (opts.L) {
      if (!hits.length) ctx.out(input.name + '\n')
      continue
    }
    if (opts.c) {
      ctx.out(`${showName ? input.name + ':' : ''}${hits.length}\n`)
      continue
    }
    for (const h of hits) {
      const shown = opts.o ? (h.l.match(re)?.[0] ?? h.l) : h.l
      ctx.out(`${showName ? input.name + ':' : ''}${opts.n ? h.n + ':' : ''}${shown}\n`)
    }
  }
  if (!matchedAny && code === 0) {
    code = 1
    if (!ctx.session.grepNoMatchNoted) {
      ctx.session.grepNoMatchNoted = true
      ctx.explain(`찾는 글자가 들어 있는 줄이 없어서 아무것도 안 나왔어요. 오류가 아니에요! 글자를 바꿔 보거나 ${q('-i')}(대소문자 무시)를 붙여 보세요.`, 'info')
    }
  }
  return matchedAny && code !== 2 ? 0 : code
})

const FILE_TYPES = {
  png: 'PNG image data, 1024 x 768, 8-bit/color RGBA, non-interlaced',
  jpg: 'JPEG image data, JFIF standard 1.01, aspect ratio, density 72x72, segment length 16, baseline, precision 8, 1024x768, components 3',
  jpeg: 'JPEG image data, JFIF standard 1.01, aspect ratio, density 72x72, segment length 16, baseline, precision 8, 1024x768, components 3',
  gif: 'GIF image data, version 89a, 480 x 360',
  pdf: 'PDF document, version 1.7',
  mp3: 'Audio file with ID3 version 2.4.0, contains: MPEG ADTS, layer III, v1, 192 kbps, 44.1 kHz, JntStereo',
  mp4: 'ISO Media, MP4 v2 [ISO 14496-14]',
  mov: 'ISO Media, Apple QuickTime movie, Apple QuickTime (.MOV/QT)',
  zip: 'Zip archive data, at least v2.0 to extract, compression method=deflate',
}

def('file', { path: '/usr/bin/file', summary: '파일 종류 알아보기' }, (ctx) => {
  const { vfs } = ctx
  const { operands } = getopts(ctx.args, 'bhiLz')
  if (!operands.length) {
    ctx.err('Usage: file [-bcCdEhikLlNnprsSvzZ0] [--apple] [--extension] [--mime-encoding]\n            [--mime-type] [-e <testname>] [-F <separator>] [-f <namefile>]\n            [-m <magicfiles>] [-P <parameter=value>] [--exclude-quiet]\n            <file> ...\n       file -C [-m <magicfiles>]\n       file [--help]\n')
    ctx.explain(`알아볼 파일 이름을 붙여 주세요. 예: ${q('file 고양이.jpg')}`)
    return 1
  }
  for (const operand of operands) {
    const info = vfs.stat(ctx.abs(operand))
    let kind
    if (!info) {
      kind = `cannot open \`${operand}' (No such file or directory)`
      notFound(ctx, operand, operands)
    } else if (info.type === 'dir') kind = 'directory'
    else if (info.exec && info.binary) kind = 'Mach-O universal binary with 2 architectures: [x86_64:Mach-O 64-bit executable x86_64] [arm64e:Mach-O 64-bit executable arm64e]'
    else if (info.binary) kind = FILE_TYPES[extname(info.name)] ?? (info.art ? FILE_TYPES.png : 'data')
    else {
      const text = vfs.read(info.path)
      if (text === '') kind = 'empty'
      else {
        const ascii = /^[\x00-\x7f]*$/.test(text)
        const enc = ascii ? 'ASCII text' : 'Unicode text, UTF-8 text'
        const ext = extname(info.name)
        if (/^#!.*\b(sh|zsh|bash)\b/.test(text)) kind = `POSIX shell script text executable, ${enc}`
        else if (ext === 'html' || ext === 'htm' || /^\s*<(!doctype|html)/i.test(text)) kind = `HTML document text, ${enc}`
        else kind = enc
      }
    }
    ctx.out(`${operand}: ${kind}\n`)
  }
  return 0
})

// ───────────────────────── 설치가 필요한 명령들 ─────────────────────────

const XCODE_SELECT_NOTE = 'xcode-select: note: No developer tools were found, requesting install.\nIf developer tools are located at a non-default location on disk, use `sudo xcode-select --switch path`, specifying the Xcode that you wish to use for command line developer tools, and cancel the installation dialog.\nSee `man xcode-select` for more details.\n'

function needsDevTools(name) {
  return (ctx) => {
    ctx.err(XCODE_SELECT_NOTE)
    ctx.explain(`처음 산 맥에서 ${qj(name, '을')} 치면 "명령어 라인 개발자 도구를 설치하겠습니까?"라는 창이 떠요. 프로그램을 만드는 도구 모음이 아직 없어서 그래요. 설치는 보호자와 함께, 필요할 때 해요.`, 'info')
    return 1
  }
}

def('python3', { path: '/usr/bin/python3', summary: '파이썬 (개발자 도구 필요)', hidden: true }, needsDevTools('python3'))
def('git', { path: '/usr/bin/git', summary: 'git (개발자 도구 필요)', hidden: true }, needsDevTools('git'))

def('sudo', { path: '/usr/bin/sudo', summary: '관리자 권한으로 실행', hidden: true }, (ctx) => {
  ctx.explain(`${qj('sudo', '은')} "관리자 권한으로 실행해 줘"라는 뜻이에요. 맥 전체를 바꿀 수 있는 아주 센 힘이라, 진짜 맥에서는 비밀번호를 물어봐요. 이 연습장에서는 ${qj('sudo', '을')} 쓰지 않아요. 꼭 필요하면 보호자와 함께 써요.`, 'danger')
  return 1
})

/** 설치해야 생기는 명령: 이름 → 풀이 */
export const NOT_INSTALLED = Object.freeze({
  node: '자바스크립트를 실행하는 프로그램이에요. 맥에 처음부터 들어 있지 않아서, 나중에 필요할 때 보호자와 함께 설치해요.',
  npm: '프로그램 조각을 받아 오는 도구예요. Node.js를 설치하면 같이 생겨요. 지금은 없어요.',
  npx: 'Node.js를 설치하면 같이 생기는 도구예요. 지금은 없어요.',
  brew: 'Homebrew라는 프로그램 설치 도우미예요. 맥에 처음부터 들어 있지 않아서, 나중에 보호자와 함께 설치해요.',
  code: 'Visual Studio Code라는 코드 편집기를 여는 명령이에요. 그 앱을 설치하고 따로 설정해야 생겨요.',
  claude: '이 맥에는 이름이 claude인 프로그램이 설치되어 있지 않아요. 설치하지 않은 프로그램의 명령은 터미널이 몰라요.',
  tree: '폴더를 나무 모양으로 보여 주는 프로그램인데, 맥에 처음부터 들어 있지는 않아요. 나중에 Homebrew 같은 도구로 설치할 수 있어요. 대신 아래에 나무 그림으로 보여 줄게요.',
})

/** 대소문자를 구별하지 않는 맥 디스크 덕분에 'LS'도 /bin/ls 를 찾아 실행돼요. */
export function caseInsensitiveExternal(name) {
  const lower = name.toLowerCase()
  if (lower === name) return null
  const cmd = COMMANDS.get(lower)
  if (cmd && cmd.path && lower !== 'cd' && (cmd.path.startsWith('/bin/') || cmd.path.startsWith('/usr/bin/'))) return cmd
  return null
}

/** 명령 이름 후보 (자동완성·오타 추천용) */
export function commandNames() {
  return [...COMMANDS.values()].filter((c) => !c.hidden && c.name !== 'logout').map((c) => c.name).sort()
}

/** 오타 추천: 한 글자 차이(바뀜/빠짐/더함/자리바꿈)인 명령 */
export function suggestCommand(word) {
  const w = String(word).toLowerCase()
  if (w.length < 2) return null
  let best = null
  for (const name of commandNames()) {
    const d = damerau(w, name)
    if (d === 1 || (d === 2 && name.length >= 5)) {
      if (!best || d < best.d) best = { name, d }
    }
  }
  return best?.name ?? null
}

function damerau(a, b) {
  const d = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)])
  for (let j = 1; j <= b.length; j++) d[0][j] = j
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1
      d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + cost)
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i][j] = Math.min(d[i][j], d[i - 2][j - 2] + 1)
    }
  }
  return d[a.length][b.length]
}
