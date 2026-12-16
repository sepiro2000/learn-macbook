// 가상 파일 시스템 (macOS 흉내).
// - APFS처럼 이름의 대소문자를 '구별하지 않고 찾지만' 저장할 땐 친 그대로 보관해요(cd desktop → Desktop).
// - 모든 이름은 NFC로 정규화해요(한글 자모가 따로 놀지 않게).
// - 홈 폴더는 /Users/<username>, 표준 폴더(Desktop, Documents …)와 /Applications 앱들이 늘 있어요.
// DOM 없이 node에서도 동작해요.
import { Emitter } from '../core/events.js'

/** 표준 홈 폴더: 영어 실제 이름 → Finder에 보이는 한국어 이름 */
export const STANDARD_FOLDERS = Object.freeze({
  Desktop: '데스크탑',
  Documents: '문서',
  Downloads: '다운로드',
  Library: '라이브러리',
  Movies: '동영상',
  Music: '음악',
  Pictures: '사진',
  Public: '공용',
})

/** 글자로 읽을 수 없는(바이너리) 파일 확장자 */
export const BINARY_EXTENSIONS = Object.freeze(['png', 'jpg', 'jpeg', 'gif', 'pdf', 'mp3', 'mp4', 'mov', 'zip'])
/** 파일 내용이 '@art:<이름>'으로 시작하면 그림 파일이에요 (open 하면 art <이름>을 보여 줘요). */
export const ART_PREFIX = '@art:'
/** 파일 내용이 '@bin'으로 시작하면 실행 파일(프로그램)이에요. */
export const BIN_PREFIX = '@bin'

const ROOT_DIRS = ['Applications', 'Library', 'System', 'Users', 'Volumes', 'bin', 'cores', 'dev', 'etc', 'home', 'opt', 'private', 'sbin', 'tmp', 'usr', 'var']
const ROOT_FINDER_VISIBLE = new Set(['Applications', 'Library', 'System', 'Users'])
const ROOT_LOCALIZED = { Applications: '응용 프로그램', Library: '라이브러리', System: '시스템', Users: '사용자' }
const ROOT_OWNER_GROUP = { Applications: 'admin', Library: 'wheel', Users: 'admin', Volumes: 'wheel' }

/**
 * 앱 묶음(.app 폴더): [절대 경로, Finder 표시 이름]
 * 실제 macOS처럼 Safari만 /Applications 에 있고, Apple 기본 앱은 /System/Applications 에 있어요.
 * (Finder의 '응용 프로그램'은 둘을 합쳐서 보여 줘요 → listApplications)
 */
export const APPLICATIONS = Object.freeze([
  ['/Applications/Safari.app', 'Safari'],
  ['/System/Applications/App Store.app', 'App Store'],
  ['/System/Applications/Books.app', '도서'],
  ['/System/Applications/Calculator.app', '계산기'],
  ['/System/Applications/Calendar.app', '캘린더'],
  ['/System/Applications/Chess.app', '체스'],
  ['/System/Applications/Clock.app', '시계'],
  ['/System/Applications/Contacts.app', '연락처'],
  ['/System/Applications/Dictionary.app', '사전'],
  ['/System/Applications/FaceTime.app', 'FaceTime'],
  ['/System/Applications/Font Book.app', '서체 관리자'],
  ['/System/Applications/Freeform.app', 'Freeform'],
  ['/System/Applications/Mail.app', 'Mail'],
  ['/System/Applications/Maps.app', '지도'],
  ['/System/Applications/Messages.app', '메시지'],
  ['/System/Applications/Music.app', '음악'],
  ['/System/Applications/Notes.app', '메모'],
  ['/System/Applications/Photo Booth.app', 'Photo Booth'],
  ['/System/Applications/Photos.app', '사진'],
  ['/System/Applications/Podcasts.app', '팟캐스트'],
  ['/System/Applications/Preview.app', '미리보기'],
  ['/System/Applications/QuickTime Player.app', 'QuickTime Player'],
  ['/System/Applications/Reminders.app', '미리 알림'],
  ['/System/Applications/Stickies.app', '스티커'],
  ['/System/Applications/System Settings.app', '시스템 설정'],
  ['/System/Applications/TextEdit.app', '텍스트 편집기'],
  ['/System/Applications/Weather.app', '날씨'],
  ['/System/Applications/Utilities/Activity Monitor.app', '활성 상태 보기'],
  ['/System/Applications/Utilities/Disk Utility.app', '디스크 유틸리티'],
  ['/System/Applications/Utilities/Screenshot.app', '스크린샷'],
  ['/System/Applications/Utilities/Terminal.app', '터미널'],
])

// 실제 맥의 /bin 목록 (그대로)
const BIN_FILES = ['[', 'bash', 'cat', 'chmod', 'cp', 'csh', 'dash', 'date', 'dd', 'df', 'echo', 'ed', 'expr', 'hostname', 'kill', 'ksh', 'launchctl', 'link', 'ln', 'ls', 'mkdir', 'mv', 'pax', 'ps', 'pwd', 'realpath', 'rm', 'rmdir', 'sh', 'sleep', 'stty', 'sync', 'tcsh', 'test', 'unlink', 'wait4path', 'zsh']
// /usr/bin 은 실제로는 1000개가 넘어요. 여기선 연습장에 나오는 것만 둬요.
const USR_BIN_FILES = ['cal', 'cd', 'clear', 'file', 'git', 'grep', 'head', 'man', 'open', 'python3', 'say', 'sort', 'sudo', 'tail', 'touch', 'uname', 'wc', 'which', 'whoami']

export class VfsError extends Error {
  constructor(code, path, message) {
    super(message ?? `${code}: ${path}`)
    this.name = 'VfsError'
    this.code = code
    this.path = path
  }
}

const nfc = (s) => String(s ?? '').normalize('NFC')
const keyOf = (name) => nfc(name).toLowerCase()
const byName = (a, b) => (a.name < b.name ? -1 : a.name > b.name ? 1 : 0)

/** 'a/b/c.txt' → 'c.txt' */
export function basename(path) {
  const p = String(path).replace(/\/+$/, '')
  return p === '' ? '/' : p.slice(p.lastIndexOf('/') + 1)
}

/** '/a/b/c.txt' → '/a/b' */
export function dirname(path) {
  const p = String(path).replace(/\/+$/, '')
  const i = p.lastIndexOf('/')
  if (i < 0) return '.'
  return i === 0 ? '/' : p.slice(0, i)
}

/** 'photo.JPG' → 'jpg', '.secret' → '' */
export function extname(name) {
  const i = name.lastIndexOf('.')
  return i > 0 ? name.slice(i + 1).toLowerCase() : ''
}

export function isBinaryName(name) {
  return BINARY_EXTENSIONS.includes(extname(String(name)))
}

/** 파일 내용에서 그림 이름을 꺼내요. '@art:cat' → 'cat' */
export function artOf(content) {
  const text = String(content ?? '')
  if (!text.startsWith(ART_PREFIX)) return null
  return text.slice(ART_PREFIX.length).split(/\s/)[0] || null
}

/** Finder에 보일 이름 (표준 폴더는 한국어, 앱은 .app 없이) */
export function displayName(node) {
  if (!node) return ''
  if (node.localized) return node.localized
  if (node.app && node.name.endsWith('.app')) return node.name.slice(0, -4)
  return node.name
}

/** b 가 a 와 같거나 a 안에 있는지 (대소문자 무시) */
function isInside(a, b) {
  const ka = keyOf(a)
  const kb = keyOf(b)
  return ka === '/' || kb === ka || kb.startsWith(ka + '/')
}

function splitParts(abs) {
  return abs.split('/').filter(Boolean)
}

const utf8 = new TextEncoder()
function byteLength(text) {
  return utf8.encode(text).length
}

function hashString(text) {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

export class VFS extends Emitter {
  /**
   * @param {{ username?: string, now?: () => number, skeleton?: boolean }} opts
   *   skeleton: false 면 빈 루트만 만들어요(복원용).
   */
  constructor({ username = 'me', now = () => Date.now(), skeleton = true } = {}) {
    super()
    this.username = VFS.cleanUsername(username)
    this.home = `/Users/${this.username}`
    this.now = now
    this.version = 0
    this.silent = false
    this.root = this.#makeNode('dir', '', null)
    if (skeleton) this.#buildSkeleton()
  }

  /** 터미널 프롬프트에 쓸 영문 소문자 사용자 이름 (아니면 'me') */
  static cleanUsername(name) {
    const u = String(name ?? '').trim().toLowerCase()
    return /^[a-z][a-z0-9._-]{0,31}$/.test(u) ? u : 'me'
  }

  // ───────────────────────── 경로 ─────────────────────────

  /** 경로 → 절대 경로. ~, ., .., 연속 / 를 처리해요. 실제로 있는지는 보지 않아요. */
  resolve(path, cwd = this.home) {
    let p = nfc(path)
    if (p === '~' || p.startsWith('~/')) p = this.home + p.slice(1)
    else if (!p.startsWith('/')) p = `${cwd || this.home}/${p}`
    const out = []
    for (const part of p.split('/')) {
      if (!part || part === '.') continue
      if (part === '..') out.pop()
      else out.push(part)
    }
    return '/' + out.join('/')
  }

  /** 대소문자를 저장된 그대로 맞춘 경로. 없는 부분은 친 그대로 둬요. */
  canonical(path, cwd) {
    const parts = splitParts(this.resolve(path, cwd))
    let node = this.root
    const out = []
    for (let i = 0; i < parts.length; i++) {
      const child = node?.type === 'dir' ? node.children.get(keyOf(parts[i])) : null
      if (!child) return '/' + [...out, ...parts.slice(i)].join('/')
      out.push(child.name)
      node = child
    }
    return '/' + out.join('/')
  }

  #get(path) {
    let node = this.root
    for (const part of splitParts(this.resolve(path))) {
      if (node.type !== 'dir') return null
      node = node.children.get(keyOf(part))
      if (!node) return null
    }
    return node
  }

  /** 부모 폴더 노드를 찾아요. 없거나 파일이면 오류. */
  #parentOf(abs) {
    const parts = splitParts(abs)
    if (!parts.length) throw new VfsError('EINVAL', abs)
    let node = this.root
    for (let i = 0; i < parts.length - 1; i++) {
      const child = node.children.get(keyOf(parts[i]))
      if (!child) throw new VfsError('ENOENT', abs)
      if (child.type !== 'dir') throw new VfsError('ENOTDIR', abs)
      node = child
    }
    return { parent: node, name: nfc(parts[parts.length - 1]) }
  }

  #pathOf(node) {
    const parts = []
    for (let n = node; n && n.parent; n = n.parent) parts.unshift(n.name)
    return '/' + parts.join('/')
  }

  // ───────────────────────── 읽기 ─────────────────────────

  /** 정보 { type, name, path, size, mtime, hidden, localized?, app?, exec?, binary, art, nlink, mode, owner, group } 또는 null */
  stat(path) {
    const node = this.#get(path)
    return node ? this.#info(node) : null
  }

  exists(path, type) {
    const node = this.#get(path)
    return Boolean(node) && (!type || node.type === type)
  }

  /** 폴더 안 목록(이름순 = macOS ls 정렬). all 이면 .으로 시작하는 것도 포함해요. */
  list(path, { all = false } = {}) {
    const abs = this.resolve(path)
    const node = this.#get(abs)
    if (!node) throw new VfsError('ENOENT', abs)
    if (node.type !== 'dir') throw new VfsError('ENOTDIR', abs)
    return [...node.children.values()]
      .filter((child) => all || !child.name.startsWith('.'))
      .sort(byName)
      .map((child) => this.#info(child))
  }

  read(path) {
    const abs = this.resolve(path)
    const node = this.#get(abs)
    if (!node) throw this.#missing(abs)
    if (node.type === 'dir') throw new VfsError('EISDIR', abs)
    return node.content
  }

  /** 없는 경로가 '파일을 지나가는' 경로라면 ENOTDIR, 아니면 ENOENT */
  #missing(abs) {
    const parts = splitParts(abs)
    let node = this.root
    for (let i = 0; i < parts.length; i++) {
      if (node.type !== 'dir') return new VfsError('ENOTDIR', abs)
      node = node.children.get(keyOf(parts[i]))
      if (!node) return new VfsError('ENOENT', abs)
    }
    return new VfsError('ENOENT', abs)
  }

  /** 없는 경로의 오류 코드 ('ENOENT' | 'ENOTDIR'), 있으면 null */
  whyMissing(path) {
    const abs = this.resolve(path)
    return this.#get(abs) ? null : this.#missing(abs).code
  }

  /**
   * 나무 그림용 트리. { name, path, type, hidden, localized?, app?, exec?, children? }
   * opts: all(점 파일 포함, 기본 true), depth(기본 무한)
   */
  walk(path = this.home, { all = true, depth = Infinity } = {}) {
    const node = this.#get(path)
    if (!node) return null
    const build = (n, level) => {
      const info = this.#info(n)
      const out = { name: info.name, path: info.path, type: info.type, hidden: info.hidden, dot: info.dot }
      if (info.localized) out.localized = info.localized
      if (info.app) out.app = true
      if (info.exec) out.exec = true
      if (n.type === 'dir') {
        out.children = level >= depth ? [] : [...n.children.values()]
          .filter((c) => all || !c.name.startsWith('.'))
          .sort(byName)
          .map((c) => build(c, level + 1))
      }
      return out
    }
    return build(node, 0)
  }

  /**
   * 이름으로 찾기. query: 문자열(대소문자 무시, 정확히 같은 이름) | RegExp | (stat) => boolean
   * → 절대 경로 배열 (나무 순서)
   */
  find(query, from = this.home) {
    const start = this.#get(from)
    if (!start) return []
    const test = typeof query === 'function'
      ? query
      : query instanceof RegExp
        ? (info) => query.test(info.name)
        : (info) => keyOf(info.name) === keyOf(query)
    const out = []
    const visit = (node) => {
      for (const child of [...node.children.values()].sort(byName)) {
        const info = this.#info(child)
        if (test(info)) out.push(info.path)
        if (child.type === 'dir') visit(child)
      }
    }
    if (start.type === 'dir') visit(start)
    return out
  }

  // ───────────────────────── 쓰기 ─────────────────────────

  /** 파일 쓰기(없으면 만들기). append: true 면 뒤에 붙이기 */
  write(path, text, { append = false } = {}) {
    const abs = this.resolve(path)
    const { parent, name } = this.#parentOf(abs)
    const existing = parent.children.get(keyOf(name))
    if (existing?.type === 'dir') throw new VfsError('EISDIR', abs)
    const content = nfc(text)
    if (existing) {
      existing.content = append ? existing.content + content : content
      existing.mtime = this.now()
      this.#emit({ op: 'write', path: this.#pathOf(existing), created: false })
      return
    }
    const node = this.#makeNode('file', name, parent)
    node.content = content
    this.#emit({ op: 'write', path: this.#pathOf(node), created: true })
  }

  /** 파일이 있으면 시간만 바꾸고, 없으면 빈 파일을 만들어요. */
  touch(path) {
    const abs = this.resolve(path)
    const node = this.#get(abs)
    if (node) {
      node.mtime = this.now()
      this.#emit({ op: 'touch', path: this.#pathOf(node) })
      return
    }
    this.write(abs, '')
  }

  /** 폴더 만들기. parents: true 면 중간 폴더도 만들고, 이미 있어도 괜찮아요. */
  mkdir(path, { parents = false } = {}) {
    const abs = this.resolve(path)
    const existing = this.#get(abs)
    if (existing) {
      if (parents && existing.type === 'dir') return false
      throw new VfsError('EEXIST', abs)
    }
    if (parents) {
      let node = this.root
      for (const part of splitParts(abs)) {
        let child = node.children.get(keyOf(part))
        if (!child) {
          child = this.#makeNode('dir', nfc(part), node)
          this.#emit({ op: 'mkdir', path: this.#pathOf(child) })
        } else if (child.type !== 'dir') {
          throw new VfsError('ENOTDIR', abs)
        }
        node = child
      }
      return true
    }
    const { parent, name } = this.#parentOf(abs)
    const node = this.#makeNode('dir', name, parent)
    this.#emit({ op: 'mkdir', path: this.#pathOf(node) })
    return true
  }

  /** 지우기. 폴더는 비어 있거나 recursive 여야 해요. */
  remove(path, { recursive = false } = {}) {
    const abs = this.resolve(path)
    if (abs === '/') throw new VfsError('EINVAL', abs)
    const node = this.#get(abs)
    if (!node) throw this.#missing(abs)
    if (node.type === 'dir' && node.children.size && !recursive) throw new VfsError('ENOTEMPTY', abs)
    const at = this.#pathOf(node)
    node.parent.children.delete(keyOf(node.name))
    node.parent.mtime = this.now()
    this.#emit({ op: 'remove', path: at, type: node.type })
  }

  /** 복사. dst 는 '최종 경로'예요(폴더 안으로 넣는 판단은 명령 쪽에서). */
  copy(src, dst, { recursive = false } = {}) {
    const from = this.resolve(src)
    const to = this.resolve(dst)
    const node = this.#get(from)
    if (!node) throw this.#missing(from)
    if (node.type === 'dir' && !recursive) throw new VfsError('EISDIR', from)
    if (node.type === 'dir' && isInside(from, to)) throw new VfsError('EINVAL', to)
    const { parent, name } = this.#parentOf(to)
    const target = parent.children.get(keyOf(name))
    if (target === node) throw new VfsError('EINVAL', to)
    if (target && target.type === 'dir' && node.type === 'file') throw new VfsError('EISDIR', to)
    if (target && target.type === 'file' && node.type === 'dir') throw new VfsError('ENOTDIR', to)
    if (target && target.type === 'dir') this.#merge(node, target)
    else {
      if (target) parent.children.delete(keyOf(name))
      this.#clone(node, parent, name)
    }
    this.#emit({ op: 'copy', path: this.#pathOf(parent.children.get(keyOf(name))), from: this.#pathOf(node), to: this.#pathOf(parent.children.get(keyOf(name))) })
  }

  /** 옮기기/이름 바꾸기. dst 는 '최종 경로'예요. 대소문자만 바꾸는 것도 돼요(a.txt → A.txt). */
  move(src, dst) {
    const from = this.resolve(src)
    const to = this.resolve(dst)
    const node = this.#get(from)
    if (!node) throw this.#missing(from)
    if (from === '/') throw new VfsError('EINVAL', from)
    if (node.type === 'dir' && to !== from && isInside(from, to) && keyOf(to) !== keyOf(from)) throw new VfsError('EINVAL', to)
    const { parent, name } = this.#parentOf(to)
    const target = parent.children.get(keyOf(name))
    const oldPath = this.#pathOf(node)
    if (target === node) {
      if (node.name === name) return
      node.name = name
    } else {
      if (target) {
        if (target.type === 'dir' && node.type === 'file') throw new VfsError('EISDIR', to)
        if (target.type === 'file' && node.type === 'dir') throw new VfsError('ENOTDIR', to)
        if (target.type === 'dir' && target.children.size) throw new VfsError('ENOTEMPTY', to)
        parent.children.delete(keyOf(name))
      }
      node.parent.children.delete(keyOf(node.name))
      node.parent.mtime = this.now()
      node.name = name
      node.parent = parent
      parent.children.set(keyOf(name), node)
    }
    parent.mtime = this.now()
    const newPath = this.#pathOf(node)
    this.#emit({ op: 'move', path: newPath, from: oldPath, to: newPath })
  }

  // ───────────────────────── 저장/복원 ─────────────────────────

  /** 통째로 저장 (VFS.fromSpec 이나 VFS.fromJSON 으로 되살려요) */
  toJSON() {
    const dump = (node) => {
      const out = { name: node.name, type: node.type, mtime: node.mtime }
      if (node.type === 'file') out.content = node.content
      else out.children = [...node.children.values()].sort(byName).map(dump)
      for (const key of ['localized', 'app', 'exec', 'finderHidden', 'mode', 'owner', 'group']) {
        if (node[key] !== undefined) out[key] = node[key]
      }
      return out
    }
    return { __vfs: 1, username: this.username, root: dump(this.root) }
  }

  static fromJSON(json, { now } = {}) {
    const vfs = new VFS({ username: json.username, now, skeleton: false })
    const load = (data, parent) => {
      const node = parent ? vfs.#makeNode(data.type, nfc(data.name), parent) : vfs.root
      node.mtime = data.mtime ?? node.mtime
      for (const key of ['localized', 'app', 'exec', 'finderHidden', 'mode', 'owner', 'group']) {
        if (data[key] !== undefined) node[key] = data[key]
      }
      if (data.type === 'file') node.content = nfc(data.content ?? '')
      else for (const child of data.children ?? []) load(child, node)
    }
    load(json.root, null)
    return vfs
  }

  /**
   * FsSpec(홈 폴더 기준 중첩 객체)로 만들기.
   *   { 'Desktop/': { '숙제.txt': '수학 숙제: 34쪽', '사진/': {} }, '.secret': '쉿!' }
   * '/'로 끝나는 키 = 폴더, 문자열 값 = 파일 내용. '/'로 시작하는 키는 절대 경로예요.
   * 파일 값으로 { content, exec } 객체도 쓸 수 있어요.
   * toJSON() 결과를 넣어도 돼요.
   */
  static fromSpec(spec, { username, now } = {}) {
    if (spec && spec.__vfs) return VFS.fromJSON(spec, { now })
    const vfs = new VFS({ username, now })
    if (spec) vfs.load(spec)
    return vfs
  }

  /** FsSpec을 base 폴더(기본: 집) 아래에 조용히(이벤트 없이) 풀어 놓아요. */
  load(spec, base = this.home) {
    const wasSilent = this.silent
    this.silent = true
    try {
      this.#loadInto(spec, this.resolve(base))
    } finally {
      this.silent = wasSilent
    }
    this.version++
  }

  #loadInto(spec, base) {
    for (const [rawKey, value] of Object.entries(spec ?? {})) {
      const key = nfc(rawKey)
      const isDir = key.endsWith('/') || (value && typeof value === 'object' && !('content' in value))
      const abs = key.startsWith('/') ? this.resolve(key) : this.resolve(key, base)
      if (isDir) {
        this.mkdir(abs, { parents: true })
        if (value && typeof value === 'object') this.#loadInto(value, abs)
      } else {
        this.mkdir(dirname(abs), { parents: true })
        const content = typeof value === 'string' ? value : String(value?.content ?? '')
        this.write(abs, content)
        const node = this.#get(abs)
        if (value && typeof value === 'object') {
          if (value.exec) node.exec = true
          if (value.mtime) node.mtime = value.mtime
        }
      }
    }
  }

  // ───────────────────────── 내부 ─────────────────────────

  #makeNode(type, name, parent) {
    const node = { type, name, mtime: this.now(), parent }
    if (type === 'dir') node.children = new Map()
    else node.content = ''
    if (parent) {
      parent.children.set(keyOf(name), node)
      parent.mtime = node.mtime
    }
    return node
  }

  #clone(node, parent, name) {
    const copy = this.#makeNode(node.type, name, parent)
    for (const key of ['localized', 'app', 'exec']) if (node[key] !== undefined) copy[key] = node[key]
    if (node.type === 'file') copy.content = node.content
    else for (const child of [...node.children.values()]) this.#clone(child, copy, child.name)
    return copy
  }

  #merge(src, dstDir) {
    for (const child of [...src.children.values()]) {
      const existing = dstDir.children.get(keyOf(child.name))
      if (existing && existing.type === 'dir' && child.type === 'dir') this.#merge(child, existing)
      else {
        if (existing) dstDir.children.delete(keyOf(child.name))
        this.#clone(child, dstDir, child.name)
      }
    }
  }

  #emit(event) {
    this.version++
    if (!this.silent) this.emit('change', event)
  }

  #size(node) {
    if (node.type === 'dir') return (node.children.size + 2) * 32 // APFS: 항목 수 × 32
    const content = node.content
    if (content.startsWith(BIN_PREFIX)) return 100000 + (hashString(node.name) % 900000)
    if (content.startsWith(ART_PREFIX) || (content && isBinaryName(node.name))) {
      return 180000 + (hashString(node.name + content) % 2800000)
    }
    return byteLength(content)
  }

  #info(node) {
    const path = this.#pathOf(node)
    const dot = node.name.startsWith('.')
    const binary = node.type === 'file' && (node.content.startsWith(ART_PREFIX) || node.content.startsWith(BIN_PREFIX) || (node.content !== '' && isBinaryName(node.name)))
    const inHome = path === this.home || path.startsWith(this.home + '/')
    const info = {
      type: node.type,
      name: node.name,
      path,
      size: this.#size(node),
      mtime: node.mtime,
      hidden: dot || Boolean(node.finderHidden),
      dot,
      binary,
      art: node.type === 'file' ? artOf(node.content) : null,
      nlink: node.type === 'dir' ? node.children.size + 2 : 1,
      mode: node.mode ?? (node.type === 'dir' ? 'drwxr-xr-x' : node.exec ? '-rwxr-xr-x' : '-rw-r--r--'),
      owner: node.owner ?? (inHome || path.startsWith('/Users/Shared') ? this.username : 'root'),
      group: node.group ?? (inHome ? 'staff' : 'wheel'),
    }
    if (node.localized) info.localized = node.localized
    if (node.app) info.app = true
    if (node.exec) info.exec = true
    return info
  }

  #buildSkeleton() {
    const old = this.now() - 1000 * 60 * 60 * 24 * 40
    const sys = (path, extra = {}) => {
      this.mkdir(path, { parents: true })
      const node = this.#get(path)
      Object.assign(node, extra)
      node.mtime = old
      return node
    }
    this.silent = true
    this.root.localized = 'Macintosh HD'
    for (const name of ROOT_DIRS) {
      sys('/' + name, {
        finderHidden: !ROOT_FINDER_VISIBLE.has(name) || undefined,
        localized: ROOT_LOCALIZED[name],
        group: ROOT_OWNER_GROUP[name] ?? 'wheel',
        mode: name === 'Applications' ? 'drwxrwxr-x' : name === 'tmp' ? 'drwxrwxrwt' : undefined,
      })
    }
    for (const name of ['lib', 'libexec', 'local', 'sbin', 'share']) sys('/usr/' + name)
    sys('/usr/bin')
    const bin = (dir, name) => {
      this.write(`${dir}/${name}`, BIN_PREFIX)
      const node = this.#get(`${dir}/${name}`)
      node.exec = true
      node.mtime = old
    }
    for (const name of BIN_FILES) bin('/bin', name)
    for (const name of USR_BIN_FILES) bin('/usr/bin', name)
    sys('/Applications/Utilities', { localized: '유틸리티', group: 'admin', mode: 'drwxr-xr-x' })
    sys('/System/Applications/Utilities', { localized: '유틸리티' })
    sys('/System/Library')
    for (const [path, localized] of APPLICATIONS) {
      const name = basename(path).replace(/\.app$/, '')
      sys(path, { app: true, localized: localized === name ? undefined : localized })
      sys(`${path}/Contents`)
    }
    sys('/Users/Shared', { localized: '공유', mode: 'drwxrwxrwt' })
    this.#get('/Users/Shared').owner = 'root'
    sys(this.home, { mode: 'drwxr-x---', owner: this.username, group: 'staff', localized: undefined })
    this.#get(this.home).mtime = this.now()
    for (const [name, localized] of Object.entries(STANDARD_FOLDERS)) {
      const node = sys(`${this.home}/${name}`, { localized, mode: name === 'Public' ? 'drwxr-xr-x' : 'drwx------' })
      node.mtime = this.now()
      if (name === 'Library') node.finderHidden = true
    }
    sys(`${this.home}/.Trash`, { mode: 'drwx------' })
    this.write(`${this.home}/.zsh_history`, '')
    this.#get(`${this.home}/.zsh_history`).mode = '-rw-------'
    this.silent = false
  }
}

/**
 * Finder의 '응용 프로그램'처럼 /Applications 와 /System/Applications 를 합친 목록.
 * → stat 정보 배열 (앱 묶음 + '유틸리티' 폴더), Finder 표시 이름 순
 */
export function listApplications(vfs) {
  const seen = new Map()
  for (const dir of ['/Applications', '/System/Applications']) {
    if (!vfs.exists(dir, 'dir')) continue
    for (const info of vfs.list(dir)) {
      if (!info.app && info.type !== 'dir') continue
      const key = info.name.toLowerCase()
      if (!seen.has(key)) seen.set(key, info)
    }
  }
  return [...seen.values()].sort((a, b) => displayName(a).localeCompare(displayName(b), 'ko'))
}

/** 표준 홈 폴더(Desktop 등) 경로인지 */
export function isStandardFolder(vfs, path) {
  const abs = vfs.canonical(path)
  return dirname(abs) === vfs.home && Object.hasOwn(STANDARD_FOLDERS, basename(abs))
}
