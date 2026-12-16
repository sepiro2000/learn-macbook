// 깜짝 스티커 목록. 예고 없이 찾아와요(미리 알려 주지 않아요).
// 받은 기록은 store.awardBadge('sticker-<id>')로 배지와 같은 곳에 저장해요(별도 XP 없음).
//
// kind:
//   'event'  — 어떤 일을 했을 때 (예: 첫 명령, 오타 극복). 다른 화면이 awardSticker(store, id)로 줘요.
//   'random' — 레슨을 끝냈을 때 가끔(레슨 id로 정해지는 약 3번에 1번) 받는 스티커.
//   'legacy' — 예전에 받은 스티커만 보관한다. 특정 시간대 학습을 유도하지 않는다.
// how: 받은 뒤에만 보여 주는 '어떻게 받았는지' 설명.

export const STICKERS = Object.freeze([
  { id: 'first-step', emoji: '👣', name: '첫 걸음', kind: 'event', how: '첫 레슨을 끝냈어요' },
  { id: 'first-command', emoji: '⌨️', name: '첫 명령', kind: 'event', how: '터미널에 처음으로 명령을 쳤어요' },
  { id: 'typo-fix', emoji: '🩹', name: '오타 극복', kind: 'event', how: '오류를 읽고 스스로 고쳤어요' },
  { id: 'hidden-file', emoji: '🔍', name: '숨김 파일 발견', kind: 'event', how: '점(.)으로 시작하는 숨김 파일을 찾았어요' },
  { id: 'talking-mac', emoji: '🗣️', name: '말하는 맥', kind: 'event', how: 'say 명령으로 맥이 말하게 했어요' },
  { id: 'sharp-shooter', emoji: '🎯', name: '첫 시도 성공', kind: 'event', how: '레슨 퀴즈를 모두 한 번에 맞혔어요' },
  { id: 'review', emoji: '🗓️', name: '다시 풀기', kind: 'event', how: '처음으로 오늘의 복습을 마쳤어요' },
  { id: 'take-action', emoji: '🧭', name: '실습 탐험가', kind: 'event', how: '직접 맥을 쓰는 실습이 든 레슨을 마쳤어요' },
  { id: 'night-explorer', emoji: '🦉', name: '밤 탐험가', kind: 'legacy', how: '저녁에 레슨을 끝냈어요' },
  { id: 'early-bird', emoji: '🐤', name: '아침 탐험가', kind: 'legacy', how: '아침 일찍 레슨을 끝냈어요' },
  { id: 'rocket', emoji: '🚀', name: '발사 준비 완료', kind: 'random', how: '레슨을 끝내고 깜짝 선물로 받았어요' },
  { id: 'rainbow', emoji: '🌈', name: '무지개 픽셀', kind: 'random', how: '레슨을 끝내고 깜짝 선물로 받았어요' },
  { id: 'cookie', emoji: '🍪', name: '쿠키 한 입', kind: 'random', how: '레슨을 끝내고 깜짝 선물로 받았어요' },
  { id: 'cat', emoji: '🐱', name: '키보드 고양이', kind: 'random', how: '레슨을 끝내고 깜짝 선물로 받았어요' },
  { id: 'ghost', emoji: '👻', name: '버그 유령', kind: 'random', how: '레슨을 끝내고 깜짝 선물로 받았어요' },
  { id: 'dino', emoji: '🦖', name: '공룡 친구', kind: 'random', how: '레슨을 끝내고 깜짝 선물로 받았어요' },
  { id: 'star', emoji: '🌟', name: '반짝 별', kind: 'random', how: '레슨을 끝내고 깜짝 선물로 받았어요' },
  { id: 'pizza', emoji: '🍕', name: '피자 파티', kind: 'random', how: '레슨을 끝내고 깜짝 선물로 받았어요' },
  { id: 'planet', emoji: '🪐', name: '우주 탐험', kind: 'random', how: '레슨을 끝내고 깜짝 선물로 받았어요' },
  { id: 'octopus', emoji: '🐙', name: '여덟 손 문어', kind: 'random', how: '레슨을 끝내고 깜짝 선물로 받았어요' },
])

export const RANDOM_STICKERS = STICKERS.filter((s) => s.kind === 'random')

export function stickerBadgeId(id) {
  return `sticker-${id}`
}

export function findSticker(id) {
  const key = String(id ?? '').replace(/^sticker-/, '')
  return STICKERS.find((s) => s.id === key) ?? null
}

/** 스티커를 줘요. 새로 받았으면 스티커 정의를, 이미 있었으면 null을 돌려줘요. */
export function awardSticker(store, id) {
  const def = findSticker(id)
  if (!def || !store) return null
  return store.awardBadge(stickerBadgeId(def.id)) ? def : null
}

/** 문자열 → 32비트 해시 (레슨마다 늘 같은 결과) */
export function hashString(text) {
  let h = 2166136261
  for (const ch of String(text)) {
    h ^= ch.codePointAt(0)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/**
 * 이 레슨을 끝내면 받을 '랜덤' 스티커 (약 3번에 1번). 이미 다 가진 경우 null.
 * owned(id) → boolean 으로 이미 가진 스티커를 건너뛰어요.
 */
export function surpriseStickerFor(lessonId, owned = () => false) {
  const h = hashString(lessonId)
  if (h % 3 !== 0) return null
  const n = RANDOM_STICKERS.length
  const start = Math.floor(h / 3) % n
  for (let i = 0; i < n; i++) {
    const s = RANDOM_STICKERS[(start + i) % n]
    if (!owned(s.id)) return s
  }
  return null
}
