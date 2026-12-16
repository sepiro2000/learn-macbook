// speechSynthesis 래퍼 — 스토리 카드 '읽어 주기'와 터미널 say 명령이 함께 써요.
//   isSupported() → boolean
//   speak(text, { lang:'ko-KR', rate, pitch, onend, force }) → SpeechSynthesisUtterance | null
//       text의 HTML 태그는 지워요. 설정에서 '읽어 주기'를 끄면(setEnabled(false)) force 없이는 말하지 않아요.
//   cancel()   stripHtml(html)   setEnabled(bool)   isEnabled()
// 같은 언어라면 기기에 있는 목소리를 우선하고, 한국어는 그중 Yuna를 먼저 찾아요.

let enabled = true
let cachedVoice = null

export function isSupported() {
  return typeof window !== 'undefined' && 'speechSynthesis' in window && typeof window.SpeechSynthesisUtterance === 'function'
}

const ENTITIES = { '&lt;': '<', '&gt;': '>', '&amp;': '&', '&quot;': '"', '&#39;': "'", '&nbsp;': ' ' }

/** HTML 문자열 → 읽을 글자 (DOM 없이) */
export function stripHtml(html) {
  return String(html ?? '')
    .replace(/<(br|\/p|\/li|\/h\d|\/div)\s*\/?>/gi, '. ')
    .replace(/<[^>]*>/g, '')
    .replace(/&(lt|gt|amp|quot|#39|nbsp);/g, (m) => ENTITIES[m])
    .replace(/\s*\.\s*(\.\s*)+/g, '. ')
    .replace(/\s+/g, ' ')
    .trim()
}

const KEY_NAMES = {
  '⌘': '커맨드', '⌥': '옵션', '⌃': '컨트롤', '⇧': '시프트',
  '←': '왼쪽 화살표', '→': '오른쪽 화살표', '↑': '위쪽 화살표', '↓': '아래쪽 화살표',
}
const CODE_NAMES = {
  '..': '점 두 개', '.': '점', '/': '슬래시', '~': '물결표', '*': '별표',
  '>>': '꺾쇠 두 개', '>': '꺾쇠 한 개', '`': '백틱',
}

// 말할 때만 기호를 풀어 준다. 점 두 개가 문장 끝으로 처리되거나 태그가 사라지지 않게 한다.
function readCode(markup) {
  const text = markup.replace(/&(lt|gt|amp|quot|#39|nbsp);/g, (m) => ENTITIES[m])
  return text
    .replace(/<(\/?)(h1|p)>/gi, (_, close, tag) => `${tag} ${close ? '닫는' : '여는'} 태그`)
    .replace(/\.{1,2}(?=\/|$)|>>?|[~/*`]/g, (s) => ' ' + CODE_NAMES[s] + ' ')
    .replace(/(^|\s)-([a-zA-Z])(?=\s|$)/g, '$1마이너스 $2')
    .trim()
}

/** 설명 원문만 넘긴다. 브라우저의 음성 서비스에 프로필 별명을 보내지 않는다. */
export function narrationFor(step) {
  const html = [step.title, step.body, step.tip && '팁. ' + step.tip, step.say].filter(Boolean).join('. ')
  return stripHtml(html
    .replaceAll('{name}', '탐험가')
    .replace(/<code>(?:\.{1,2}|`)<\/code>\(([^)]+)\)/g, '$1')
    .replace(/<code>(.*?)<\/code>/gi, (_, text) => readCode(text))
    .replace(/ (?:→|&gt;) /g, ', ')
    .replace(/(?:⌘ command|⌥ option|⌃ control|⇧ shift)/gi, text => KEY_NAMES[text[0]])
    .replace(/[⌘⌥⌃⇧←→↑↓]/g, (symbol, i, src) => KEY_NAMES[symbol] + (/[A-Za-z0-9⌘⌥⌃⇧]/.test(src[i + 1] ?? '') ? ' ' : ''))
    .replace(/\s*\+\s*/g, ' 플러스 '))
}

function pickVoice(lang) {
  if (!isSupported()) return null
  const voices = window.speechSynthesis.getVoices() || []
  if (!voices.length) return null
  const base = lang.slice(0, 2).toLowerCase()
  const matching = voices.filter(v => String(v.lang).toLowerCase().split(/[-_]/)[0] === base)
  const local = matching.filter(v => v.localService)
  return (
    (base === 'ko' && local.find(v => /yuna/i.test(v.name))) ||
    local.find(v => v.lang === lang) || local[0] ||
    matching.find(v => v.lang === lang) || matching[0] ||
    null
  )
}

if (isSupported()) {
  try {
    window.speechSynthesis.addEventListener?.('voiceschanged', () => {
      cachedVoice = null
    })
  } catch {
    /* 오래된 브라우저 */
  }
}

export function speak(text, { lang = 'ko-KR', rate = 0.95, pitch = 1.05, onend, force = false } = {}) {
  if (!isSupported() || (!enabled && !force)) return null
  const words = stripHtml(text)
  if (!words) return null
  cancel()
  const u = new window.SpeechSynthesisUtterance(words)
  u.lang = lang
  u.rate = rate
  u.pitch = pitch
  if (lang.startsWith('ko')) {
    cachedVoice = cachedVoice || pickVoice(lang)
    if (cachedVoice) u.voice = cachedVoice
  } else {
    const v = pickVoice(lang)
    if (v) u.voice = v
  }
  if (typeof onend === 'function') {
    u.addEventListener('end', () => onend())
    u.addEventListener('error', () => onend())
  }
  window.speechSynthesis.speak(u)
  return u
}

export function cancel() {
  if (isSupported()) {
    try {
      window.speechSynthesis.cancel()
    } catch {
      /* 무시 */
    }
  }
}

export function setEnabled(on) {
  enabled = Boolean(on)
  if (!enabled) cancel()
}

export function isEnabled() {
  return enabled
}

export const speech = { speak, cancel, isSupported, stripHtml, setEnabled, isEnabled }
export default speech
