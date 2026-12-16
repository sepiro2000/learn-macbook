// 5단원의 설명 그림, 편집기, 프로필이 같은 크기와 비트 순서를 쓴다.
export const HEART = Object.freeze([
  '011000110',
  '111101111',
  '111111111',
  '111111111',
  '011111110',
  '001111100',
  '000111000',
  '000010000',
])
export const COLUMNS = HEART[0].length
export const ROWS = HEART.length

export function isPixelIcon(bits) {
  return typeof bits === 'string' && bits.length === COLUMNS * ROWS && /^[01]+$/.test(bits) && bits.includes('1')
}
