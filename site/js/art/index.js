// 아트 레지스트리: 이름 → SVG 문자열.
//   art('macbook')                       이름
//   art({ name: 'tree', opts: { … } })   이름 + 옵션 (그림이 함수일 때 opts를 넘겨요)
//   art({ svg: '<svg …>' })               SVG를 바로
//   art('tree', { … })                   SPEC §10 모양도 돼요
// 모르는 이름은 눈에 띄는 점선 자리표시 상자를 그리고 console.warn 해요(이름마다 한 번).
// 각 모듈은 `export default { 이름: '<svg…>' | (opts) => '<svg…>' }` 모양이에요.

import mac from './mac.js'
import files from './files.js'
import terminal from './terminal.js'
import computer from './computer.js'
import code from './code.js'
import ai from './ai.js'
import misc from './misc.js'
// 공용 그림(kit.js 부품으로 그림) + 유닛 전용 그림('u<N>-' 이름). 안내: docs/ART.md
import common from './common.js'
import u1 from './u1.js'
import u2 from './u2.js'
import u3 from './u3.js'
import u4 from './u4.js'
import u5 from './u5.js'
import u6 from './u6.js'
import u7 from './u7.js'
import u8 from './u8.js'
import u9 from './u9.js'

const MODULES = { mac, files, terminal, computer, code, ai, misc, common, u1, u2, u3, u4, u5, u6, u7, u8, u9 }
const REGISTRY = Object.create(null)

for (const [modName, map] of Object.entries(MODULES)) {
  for (const [name, value] of Object.entries(map ?? {})) {
    if (name in REGISTRY) console.warn(`[art] '${name}' 이름이 두 번 있어요 (${modName}.js가 덮어씀)`)
    REGISTRY[name] = value
  }
}

const warned = new Set()

function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c])
}

function placeholder(name) {
  if (!warned.has(name)) {
    warned.add(name)
    console.warn(`[art] 그림이 아직 없어요: '${name}'`)
  }
  const label = esc(name || '(이름 없음)')
  return `<svg class="art-placeholder" viewBox="0 0 400 240" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="그림 준비 중: ${label}">
  <rect x="6" y="6" width="388" height="228" rx="22" fill="#FFF1F3" stroke="#F0506E" stroke-width="4" stroke-dasharray="14 10"/>
  <g transform="translate(200 98)" fill="none" stroke="#F0506E" stroke-width="5" stroke-linecap="round" stroke-linejoin="round">
    <rect x="-34" y="-26" width="68" height="52" rx="8"/><circle cx="-12" cy="-6" r="7"/><path d="M-30 20 l20 -18 l14 12 l10 -8 l18 14"/>
  </g>
  <text x="200" y="168" text-anchor="middle" font-family="-apple-system, 'Noto Sans KR', 'Noto Sans CJK KR', sans-serif" font-size="20" font-weight="700" fill="#C7304F">그림 준비 중</text>
  <text x="200" y="198" text-anchor="middle" font-family="'SF Mono', ui-monospace, Menlo, monospace" font-size="17" fill="#C7304F">${label}</text>
</svg>`
}

/**
 * @param {string | { name?: string, opts?: object, svg?: string }} ref
 * @param {object} [opts]
 * @returns {string} SVG 문자열 (ref가 비어 있으면 '')
 */
export function art(ref, opts) {
  if (!ref) return ''
  if (typeof ref === 'object' && typeof ref.svg === 'string') return ref.svg
  const name = typeof ref === 'string' ? ref : ref.name
  const options = { ...(typeof ref === 'object' ? ref.opts : null), ...opts }
  const entry = name ? REGISTRY[name] : undefined
  if (entry === undefined || entry === null) return placeholder(name)
  if (typeof entry === 'function') {
    try {
      return String(entry(options) ?? '')
    } catch (err) {
      console.warn(`[art] '${name}' 그리기 실패`, err)
      return placeholder(name)
    }
  }
  return String(entry)
}

export function hasArt(name) {
  return typeof name === 'string' && name in REGISTRY
}

export function listArt() {
  return Object.keys(REGISTRY).sort()
}

export default art
