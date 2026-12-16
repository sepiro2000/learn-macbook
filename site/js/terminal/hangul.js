// 두벌식 한글 ↔ 영문 자판 변환.
// 한/영 전환을 깜빡하고 'ls'를 치면 'ㅣㄴ'이 돼요. 그걸 다시 'ls'로 돌려서 힌트를 주는 데 써요.
// DOM 없이 node에서도 동작해요.

const CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ']
const JUNG = ['ㅏ', 'ㅐ', 'ㅑ', 'ㅒ', 'ㅓ', 'ㅔ', 'ㅕ', 'ㅖ', 'ㅗ', 'ㅘ', 'ㅙ', 'ㅚ', 'ㅛ', 'ㅜ', 'ㅝ', 'ㅞ', 'ㅟ', 'ㅠ', 'ㅡ', 'ㅢ', 'ㅣ']
const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ']

/** 자모 하나 → 자판 글쇠. 쌍자음과 ㅒ·ㅖ는 Shift를 누른 대문자예요. */
export const JAMO_TO_KEY = Object.freeze({
  ㅂ: 'q', ㅈ: 'w', ㄷ: 'e', ㄱ: 'r', ㅅ: 't', ㅛ: 'y', ㅕ: 'u', ㅑ: 'i', ㅐ: 'o', ㅔ: 'p',
  ㅁ: 'a', ㄴ: 's', ㅇ: 'd', ㄹ: 'f', ㅎ: 'g', ㅗ: 'h', ㅓ: 'j', ㅏ: 'k', ㅣ: 'l',
  ㅋ: 'z', ㅌ: 'x', ㅊ: 'c', ㅍ: 'v', ㅠ: 'b', ㅜ: 'n', ㅡ: 'm',
  ㅃ: 'Q', ㅉ: 'W', ㄸ: 'E', ㄲ: 'R', ㅆ: 'T', ㅒ: 'O', ㅖ: 'P',
})

const KEY_TO_JAMO = Object.freeze(
  Object.fromEntries(Object.entries(JAMO_TO_KEY).map(([jamo, key]) => [key, jamo])),
)

/** 겹받침·겹모음 → 두 번 누르는 자모 */
const COMPOUND = Object.freeze({
  ㄳ: 'ㄱㅅ', ㄵ: 'ㄴㅈ', ㄶ: 'ㄴㅎ', ㄺ: 'ㄹㄱ', ㄻ: 'ㄹㅁ', ㄼ: 'ㄹㅂ', ㄽ: 'ㄹㅅ', ㄾ: 'ㄹㅌ', ㄿ: 'ㄹㅍ', ㅀ: 'ㄹㅎ', ㅄ: 'ㅂㅅ',
  ㅘ: 'ㅗㅏ', ㅙ: 'ㅗㅐ', ㅚ: 'ㅗㅣ', ㅝ: 'ㅜㅓ', ㅞ: 'ㅜㅔ', ㅟ: 'ㅜㅣ', ㅢ: 'ㅡㅣ',
})
const JOIN = Object.freeze(Object.fromEntries(Object.entries(COMPOUND).map(([whole, pair]) => [pair, whole])))

const SYLLABLE_FIRST = 0xac00
const SYLLABLE_LAST = 0xd7a3
// 조합형(첫가끝) 자모 → 호환 자모. NFD로 들어온 글자를 다루려고 써요.
const CONJOINING_CHO = 0x1100
const CONJOINING_JUNG = 0x1161
const CONJOINING_JONG = 0x11a8

const HANGUL_RE = /[ᄀ-ᇿ㄰-㆏가-힣]/

/** 글자 안에 한글(자모 또는 완성형)이 있는지 */
export function hasHangul(text) {
  return HANGUL_RE.test(String(text ?? ''))
}

/** 한 글자를 자모 배열로 쪼개요. '각' → ['ㄱ','ㅏ','ㄱ'], 'ㅘ' → ['ㅗ','ㅏ'] */
export function decompose(ch) {
  const code = ch.codePointAt(0)
  if (code >= SYLLABLE_FIRST && code <= SYLLABLE_LAST) {
    const index = code - SYLLABLE_FIRST
    const cho = CHO[Math.floor(index / 588)]
    const jung = JUNG[Math.floor((index % 588) / 28)]
    const jong = JONG[index % 28]
    return [cho, ...splitCompound(jung), ...(jong ? splitCompound(jong) : [])]
  }
  if (code >= CONJOINING_CHO && code < CONJOINING_CHO + CHO.length) return [CHO[code - CONJOINING_CHO]]
  if (code >= CONJOINING_JUNG && code < CONJOINING_JUNG + JUNG.length) return splitCompound(JUNG[code - CONJOINING_JUNG])
  if (code >= CONJOINING_JONG && code < CONJOINING_JONG + JONG.length - 1) return splitCompound(JONG[code - CONJOINING_JONG + 1])
  if (COMPOUND[ch]) return splitCompound(ch)
  return [ch]
}

function splitCompound(jamo) {
  return COMPOUND[jamo] ? [...COMPOUND[jamo]] : [jamo]
}

/**
 * 한글로 잘못 친 글자를 영문 자판 글자로 바꿔요.
 *   toQwerty('ㅣㄴ') → 'ls'    toQwerty('ㅡㅏ약') → 'mkdir'    toQwerty('새ㅕ초') → 'touch'
 * 한글이 아닌 글자는 그대로 둬요.
 */
export function toQwerty(text) {
  let out = ''
  for (const ch of String(text ?? '').normalize('NFC')) {
    for (const jamo of decompose(ch)) out += JAMO_TO_KEY[jamo] ?? jamo
  }
  return out
}

/**
 * 명령 자리에 한글이 들어왔을 때, 영어로 바꾸면 무엇이었을지 돌려줘요.
 * 한글이 없거나, 바꿔도 영문 글자가 아니면 null.
 */
export function looksLikeKoreanTypo(word) {
  const text = String(word ?? '')
  if (!hasHangul(text)) return null
  const converted = toQwerty(text)
  return /^[\x21-\x7e]+$/.test(converted) ? converted : null
}

const isVowel = (jamo) => JUNG.includes(jamo)
const CAN_BE_JONG = new Set(JONG.filter(Boolean))

/**
 * 영문 자판으로 친 글자를 두벌식 한글로 조합해요. (반대 방향 힌트용)
 *   toHangul('tkwls') → '사진'    toHangul('answj') → '문서'
 * 대문자 Q W E R T O P는 쌍자음·ㅒ·ㅖ, 나머지 대문자는 소문자와 같아요.
 */
export function toHangul(text) {
  let out = ''
  let cho = ''
  let jung = ''
  let jong = ''

  const flush = () => {
    if (cho && jung) out += compose(cho, jung, jong)
    else out += cho + jung + jong
    cho = jung = jong = ''
  }

  for (const ch of String(text ?? '')) {
    const key = KEY_TO_JAMO[ch] ? ch : ch.toLowerCase()
    const jamo = /[a-zA-Z]/.test(ch) ? KEY_TO_JAMO[key] : undefined
    if (!jamo) {
      flush()
      out += ch
      continue
    }
    if (!isVowel(jamo)) {
      if (cho && jung && !jong && CAN_BE_JONG.has(jamo)) jong = jamo
      else if (cho && jung && jong && JOIN[jong + jamo]) jong = JOIN[jong + jamo]
      else {
        flush()
        cho = jamo
      }
      continue
    }
    // 모음
    if (jong) {
      // 받침이 다음 글자의 첫소리로 넘어가요: '각' + ㅏ → '가가'
      const parts = splitCompound(jong)
      const moved = parts.pop()
      jong = parts.length ? JOIN[parts.join('')] ?? parts[0] : ''
      flush()
      cho = moved
      jung = jamo
    } else if (jung) {
      if (JOIN[jung + jamo]) jung = JOIN[jung + jamo]
      else {
        flush()
        jung = jamo
      }
    } else {
      jung = jamo
    }
  }
  flush()
  return out
}

function compose(cho, jung, jong) {
  const l = CHO.indexOf(cho)
  const v = JUNG.indexOf(jung)
  const t = JONG.indexOf(jong)
  if (l < 0 || v < 0 || t < 0) return cho + jung + jong
  return String.fromCharCode(SYLLABLE_FIRST + (l * 21 + v) * 28 + t)
}
