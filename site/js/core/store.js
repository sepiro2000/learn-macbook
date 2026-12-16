// 학습 진도 저장소. DOM에 의존하지 않아서 node 테스트에서도 쓸 수 있어요.
// 브라우저:  createStore({ storage: window.localStorage })
// 테스트:    createStore({ storage: memoryStorage(), now: () => fixedTime })

import { Emitter } from './events.js'
import { isPixelIcon } from './bitmap.js'

export const STORAGE_KEY = 'learn-macbook.v1'
export const SCHEMA_VERSION = 1

export const XP = Object.freeze({
  story: 5,
  quizFirstTry: 10,
  quizRetry: 4,
  task: 10, // terminal / finder / keyboard / code 미션 하나
  sort: 10,
  real: 20,
  lesson: 20,
  unit: 50,
})

// 단계는 지도 순서(맥북 → 파일·경로 → 터미널1 → 컴퓨터 → 터미널2 → 웹 → 안전 → 알고리즘)에 맞췄어요.
// 문턱은 각 유닛을 끝냈을 때 받을 수 있는 누적 XP의 약 85%예요 (다시 풀기·힌트로 조금 덜 받아도 닿게).
// 레슨을 고치면 scripts/check-content.mjs 가 유닛별 누적 XP를 보여 줘요.
export const LEVELS = Object.freeze([
  { xp: 0, title: '맥북 입문자', emoji: '🌱' },
  { xp: 300, title: '단축키 탐험가', emoji: '🖱️' },
  { xp: 1150, title: '폴더 탐험가', emoji: '📁' },
  { xp: 2400, title: '터미널 견습생', emoji: '⌨️' },
  { xp: 3200, title: '컴퓨터 박사', emoji: '🧠' },
  { xp: 3800, title: '터미널 전문가', emoji: '🪄' },
  { xp: 4700, title: '인터넷 항해사', emoji: '🌐' },
  { xp: 5400, title: '디지털 지킴이', emoji: '🛡️' },
  { xp: 6300, title: '맥북 마스터', emoji: '🚀' },
])

const DEFAULT_SETTINGS = Object.freeze({ sound: true, unlockAll: false, reducedMotion: false, speech: true, listView: false })

export function memoryStorage(initial = {}) {
  const data = new Map(Object.entries(initial))
  return {
    getItem: (k) => (data.has(k) ? data.get(k) : null),
    setItem: (k, v) => data.set(k, String(v)),
    removeItem: (k) => data.delete(k),
  }
}

function freshState(now) {
  return {
    version: SCHEMA_VERSION,
    profile: { nickname: '', username: 'me', createdAt: now, pixelIcon: null },
    xp: 0,
    lessons: {},
    lastLesson: null,
    answers: {},
    badges: {},
    settings: { ...DEFAULT_SETTINGS },
    streak: { days: 0, lastDay: null },
  }
}

const isRecord = (value) => Boolean(value && typeof value === 'object' && !Array.isArray(value))
const count = (value) => Number.isSafeInteger(value) && value >= 0 ? value : 0

/** 예전 진도는 유지하고 잘못된 필드만 기본값으로 돌려요. */
function normalize(raw, now) {
  const base = freshState(now)
  if (!isRecord(raw) || raw.version !== SCHEMA_VERSION) return base
  const records = (v) => Object.entries(isRecord(v) ? v : {}).filter(([, entry]) => isRecord(entry))
  const { nickname, username, createdAt, pixelIcon } = raw.profile ?? {}
  if (isPixelIcon(pixelIcon)) base.profile.pixelIcon = pixelIcon
  if (typeof nickname === 'string') base.profile.nickname = nickname.trim().slice(0, 20)
  if (typeof username === 'string' && USERNAME_RE.test(username)) base.profile.username = username
  if (Number.isFinite(createdAt)) base.profile.createdAt = createdAt
  base.xp = count(raw.xp)
  base.lastLesson = typeof raw.lastLesson === 'string' ? raw.lastLesson : null
  base.lessons = Object.fromEntries(records(raw.lessons).map(([id, l]) => [id, {
    step: count(l.step), pos: l.pos == null ? null : count(l.pos), done: l.done === true,
    stars: Math.min(3, count(l.stars)), completedAt: count(l.completedAt) || null,
    rewarded: isRecord(l.rewarded) ? l.rewarded : {},
  }]))
  base.answers = Object.fromEntries(records(raw.answers).map(([key, a]) => [key, {
    box: Math.min(5, count(a.box) || 1), seen: count(a.seen), correct: count(a.correct),
    firstTry: typeof a.firstTry === 'boolean' ? a.firstTry : null, last: count(a.last) || null,
  }]))
  if (isRecord(raw.badges)) base.badges = raw.badges
  for (const key of Object.keys(DEFAULT_SETTINGS)) {
    if (typeof raw.settings?.[key] === 'boolean') base.settings[key] = raw.settings[key]
  }
  if (typeof raw.streak?.lastDay === 'string') {
    base.streak = { days: count(raw.streak.days), lastDay: raw.streak.lastDay }
  }
  return base
}

export const USERNAME_RE = /^[a-z][a-z0-9._-]{0,19}$/

function dayKey(ts) {
  const d = new Date(ts)
  const pad = (n) => String(n).padStart(2, '0')
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`
}

function daysBetween(a, b) {
  const [ay, am, ad] = a.split('-').map(Number)
  const [by, bm, bd] = b.split('-').map(Number)
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000)
}

function encodeBase64(text) {
  const bytes = new TextEncoder().encode(text)
  let bin = ''
  for (const b of bytes) bin += String.fromCharCode(b)
  return btoa(bin)
}

function decodeBase64(b64) {
  const bin = atob(b64)
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0))
  return new TextDecoder().decode(bytes)
}

export function createStore({ storage, now = () => Date.now(), key = STORAGE_KEY } = {}) {
  const events = new Emitter()
  let canSave = Boolean(storage)
  let state = load()

  function load() {
    try {
      const text = storage?.getItem(key)
      return normalize(text ? JSON.parse(text) : null, now())
    } catch {
      return freshState(now())
    }
  }

  function save(reason) {
    const before = canSave
    try {
      storage?.setItem(key, JSON.stringify(state))
      canSave = Boolean(storage)
    } catch {
      canSave = false
    }
    if (before !== canSave) events.emit('storage', canSave)
    events.emit('change', { reason, state })
  }

  function touchStreak() {
    const today = dayKey(now())
    const last = state.streak.lastDay
    if (last === today) return
    const gap = last ? daysBetween(last, today) : null
    state.streak = { days: gap === 1 ? state.streak.days + 1 : 1, lastDay: today }
  }

  function lesson(id) {
    if (!state.lessons[id]) state.lessons[id] = { step: 0, done: false, stars: 0, completedAt: null, rewarded: {} }
    const l = state.lessons[id]
    if (!l.rewarded || typeof l.rewarded !== 'object') l.rewarded = {}
    return l
  }

  function levelFor(xp) {
    let idx = 0
    for (let i = 0; i < LEVELS.length; i++) if (xp >= LEVELS[i].xp) idx = i
    const cur = LEVELS[idx]
    const next = LEVELS[idx + 1] ?? null
    return {
      level: idx + 1,
      title: cur.title,
      emoji: cur.emoji,
      xp,
      floor: cur.xp,
      next: next ? next.xp : null,
      nextTitle: next ? next.title : null,
      progress: next ? (xp - cur.xp) / (next.xp - cur.xp) : 1,
    }
  }

  const api = {
    on: (type, fn) => events.on(type, fn),

    get state() {
      return structuredClone(state)
    },

    get canSave() {
      return canSave
    },

    get profile() {
      return { ...state.profile }
    },

    get settings() {
      return { ...state.settings }
    },

    hasProfile() {
      return Boolean(state.profile.nickname)
    },

    setProfile({ nickname, username, pixelIcon } = {}) {
      if (pixelIcon === null || isPixelIcon(pixelIcon)) state.profile.pixelIcon = pixelIcon
      if (typeof nickname === 'string') state.profile.nickname = nickname.trim().slice(0, 20)
      if (typeof username === 'string') {
        const u = username.trim().toLowerCase()
        if (USERNAME_RE.test(u)) state.profile.username = u
      }
      save('profile')
    },

    setSetting(name, value) {
      if (!(name in DEFAULT_SETTINGS)) return
      state.settings[name] = value
      save('settings')
    },

    addXp(n, reason = 'xp') {
      const before = levelFor(state.xp).level
      state.xp += Math.max(0, Math.floor(n))
      touchStreak()
      const after = levelFor(state.xp)
      save(reason)
      if (after.level > before) events.emit('levelup', after)
      return after
    },

    /**
     * 스텝 하나를 끝냈어요. 같은 스텝으로는 XP를 한 번만 받아요.
     * 반환: 이번에 실제로 받은 XP
     */
    stepDone(lessonId, stepIndex, { xp = 0 } = {}) {
      const l = lesson(lessonId)
      l.step = Math.max(l.step, stepIndex + 1)
      let gained = 0
      if (!l.rewarded[stepIndex]) {
        l.rewarded[stepIndex] = true
        gained = Math.max(0, Math.floor(xp))
      }
      if (gained) api.addXp(gained, 'step')
      else save('step')
      return gained
    },

    /** 이어서 할 위치 (레슨을 다시 열면 여기서 시작) */
    setPosition(lessonId, stepIndex) {
      const l = lesson(lessonId)
      l.pos = stepIndex
      state.lastLesson = lessonId
      save('position')
    },

    recordAnswer(questionKey, correct, firstTry) {
      const a = state.answers[questionKey] ?? { box: 1, seen: 0, correct: 0, firstTry: null, last: null }
      a.seen += 1
      if (correct) a.correct += 1
      if (a.firstTry === null && typeof firstTry === 'boolean') a.firstTry = firstTry
      // Leitner 상자: 첫 시도에 맞히면 한 칸 위로, 틀리면 1번 상자로
      a.box = firstTry ? Math.min(5, a.box + 1) : 1
      a.last = now()
      state.answers[questionKey] = a
      save('answer')
    },

    /** 복습할 문제 키 목록 (상자 번호가 낮고 오래된 것부터) */
    reviewQueue(limit = 10) {
      return Object.entries(state.answers)
        .filter(([, a]) => a && typeof a === 'object')
        .sort(([, a], [, b]) => a.box - b.box || (a.last ?? 0) - (b.last ?? 0))
        .slice(0, limit)
        .map(([k]) => k)
    },

    completeLesson(lessonId, { stars = 1 } = {}) {
      const l = lesson(lessonId)
      const first = !l.done
      l.done = true
      l.stars = Math.max(l.stars || 0, Math.min(3, Math.max(1, Math.round(stars))))
      l.completedAt = l.completedAt ?? now()
      if (first) api.addXp(XP.lesson, 'lesson')
      else save('lesson')
      return first
    },

    lessonState(lessonId) {
      const l = state.lessons[lessonId]
      return l
        ? { step: l.step, pos: l.pos ?? null, done: Boolean(l.done), stars: l.stars || 0 }
        : { step: 0, pos: null, done: false, stars: 0 }
    },

    isLessonDone(lessonId) {
      return Boolean(state.lessons[lessonId]?.done)
    },

    isUnitDone(unit) {
      return unit.lessons.length > 0 && unit.lessons.every((l) => api.isLessonDone(l.id))
    },

    /** 순서대로 열되 안전 단원은 언제든 시작하고, 이미 끝낸 레슨은 다시 볼 수 있어요. */
    isUnlocked(units, unitIndex, lessonIndex = 0) {
      const unit = units[unitIndex]
      if (state.settings.unlockAll || api.isLessonDone(unit.lessons[lessonIndex].id)) return true
      if (lessonIndex > 0) return api.isLessonDone(unit.lessons[lessonIndex - 1].id)
      if (unitIndex === 0 || unit.openFromStart) return true
      return api.isUnitDone(units[unitIndex - 1])
    },

    awardBadge(id) {
      if (state.badges[id]) return false
      state.badges[id] = now()
      // 깜짝 스티커('sticker-…')는 별도 XP가 없어요(SPEC §5). 유닛 배지만 +50.
      if (String(id).startsWith('sticker-')) save('badge')
      else api.addXp(XP.unit, 'badge')
      events.emit('badge', { id })
      return true
    },

    hasBadge(id) {
      return Boolean(state.badges[id])
    },

    level() {
      return levelFor(state.xp)
    },

    levelFor,

    streak() {
      const s = state.streak
      if (!s.lastDay) return 0
      const gap = daysBetween(s.lastDay, dayKey(now()))
      return gap <= 1 ? s.days : 0
    },

    exportCode() {
      return encodeBase64(JSON.stringify(state))
    },

    importCode(code) {
      const parsed = JSON.parse(decodeBase64(String(code).trim()))
      if (parsed?.version !== SCHEMA_VERSION || !Number.isSafeInteger(parsed.xp) || parsed.xp < 0 ||
          ![parsed.profile, parsed.lessons, parsed.answers, parsed.settings, parsed.badges].every(isRecord) ||
          !Object.values(parsed.lessons).every(isRecord) || !Object.values(parsed.answers).every(isRecord)) {
        throw new Error('알 수 없는 진도 코드예요')
      }
      state = normalize(parsed, now())
      save('import')
    },

    reset() {
      state = freshState(now())
      save('reset')
    },
  }
  return api
}
