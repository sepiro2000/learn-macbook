// speechSynthesis 래퍼 — 스토리 카드 '읽어 주기'와 터미널 say 명령이 함께 써요.
//   isSupported() → boolean
//   speak(text, { lang:'ko-KR', rate, pitch, onend, force }) → SpeechSynthesisUtterance | null
//       text의 HTML 태그는 지워요. 설정에서 '읽어 주기'를 끄면(setEnabled(false)) force 없이는 말하지 않아요.
//   cancel()   stripHtml(html)   setEnabled(bool)   isEnabled()
// 맥에서는 한국어 목소리 'Yuna'를 먼저 골라요.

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

function pickVoice(lang) {
  if (!isSupported()) return null
  const voices = window.speechSynthesis.getVoices() || []
  if (!voices.length) return null
  const base = lang.slice(0, 2).toLowerCase()
  return (
    voices.find((v) => /yuna/i.test(v.name)) ||
    voices.find((v) => v.lang === lang && v.localService) ||
    voices.find((v) => v.lang === lang) ||
    voices.find((v) => String(v.lang).toLowerCase().startsWith(base)) ||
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
