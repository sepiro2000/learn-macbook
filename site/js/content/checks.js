// 미션 판정 헬퍼. 모두 (ctx) => boolean 을 돌려줘요.
//
// terminal 스텝의 ctx:
//   { line, argv, cmd, exitCode, stdout, stderr, cwd, vfs, history, home }
// finder 스텝의 ctx:
//   { action, cwd, vfs, home, selection }
// keyboard(text 모드)의 ctx: { text, events }
// code 스텝의 ctx: { code, dom }
//
// 경로 인자는 '~/Documents' 처럼 ~ 를 써도 돼요. 상대 경로는 집 폴더 기준이에요.

export function abs(ctx, path) {
  const home = ctx.home ?? ctx.vfs?.home ?? '/'
  if (path === '~') return home
  if (path.startsWith('~/')) return home + path.slice(1)
  if (path.startsWith('/')) return path
  return home + '/' + path
}

function norm(p) {
  const out = []
  for (const part of p.split('/')) {
    if (!part || part === '.') continue
    if (part === '..') out.pop()
    else out.push(part)
  }
  return '/' + out.join('/')
}

function sameArgs(actual, expected) {
  if (!expected.length) return true
  if (actual.length !== expected.length) return false
  return expected.every((e, i) => (e instanceof RegExp ? e.test(actual[i]) : e === actual[i]))
}

/** 명령 이름(과 인자)이 같은지. 인자를 생략하면 이름만 봐요. ran('cd', '..') */
export const ran = (cmd, ...args) => (ctx) =>
  ctx.cmd === cmd && sameArgs((ctx.argv ?? []).slice(1), args)

/** ran 과 같고, 오류 없이(exitCode 0) 끝났는지 */
export const ranOk = (cmd, ...args) => (ctx) => ran(cmd, ...args)(ctx) && ctx.exitCode === 0

/** 친 줄 전체가 같은지 (앞뒤 공백, 연속 공백 무시) */
export const lineIs = (expected) => (ctx) => {
  const line = String(ctx.line ?? '').trim().replace(/\s+/g, ' ')
  return expected instanceof RegExp ? expected.test(line) : line === expected
}

/** 지금 위치가 path 인지 */
export const cwdIs = (path) => (ctx) => norm(ctx.cwd ?? '') === norm(abs(ctx, path))

/** path 가 있는지. type: 'file' | 'dir' (생략하면 아무거나) */
export const exists = (path, type) => (ctx) => Boolean(ctx.vfs?.exists(norm(abs(ctx, path)), type))

/** path 가 없는지 */
export const missing = (path) => (ctx) => !ctx.vfs?.exists(norm(abs(ctx, path)))

/** 파일 내용에 text(또는 정규식)가 들어 있는지 */
export const fileHas = (path, text) => (ctx) => {
  const p = norm(abs(ctx, path))
  if (!ctx.vfs?.exists(p, 'file')) return false
  const content = ctx.vfs.read(p)
  return text instanceof RegExp ? text.test(content) : content.includes(text)
}

/** 방금 명령의 출력에 text(또는 정규식)가 있는지 */
export const stdoutHas = (text) => (ctx) => {
  const out = String(ctx.stdout ?? '')
  return text instanceof RegExp ? text.test(out) : out.includes(text)
}

/** finder 스텝: 방금 한 동작이 op 인지 (그리고 조건이 맞는지) */
export const did = (op, match = {}) => (ctx) => {
  const a = ctx.action
  if (!a || a.op !== op) return false
  return Object.entries(match).every(([k, v]) => {
    const actual = a[k]
    if (k === 'path' || k === 'in' || k === 'to') {
      if (op === 'rename' && k === 'to') return actual === v
      return typeof actual === 'string' && norm(abs(ctx, actual)) === norm(abs(ctx, v))
    }
    return actual === v
  })
}

export const all = (...checks) => (ctx) => checks.every((c) => c(ctx))
export const any = (...checks) => (ctx) => checks.some((c) => c(ctx))
export const not = (check) => (ctx) => !check(ctx)
