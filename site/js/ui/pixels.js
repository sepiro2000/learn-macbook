// 32칸 격자에 그린 단원 삽화. 크기가 달라도 픽셀의 모서리를 유지한다.
import { h } from '../core/dom.js'
import { COLUMNS, ROWS } from '../core/bitmap.js'

const navy = '#152954'
const path = (fill, d) => `<path fill="${fill}" d="${d}"/>`
const shine = (x, y) => `<g transform="translate(${x} ${y})">
  ${path('#ffab23', 'M2 0h1v2h2v1H3v2H2V3H0V2h2z')}
  ${path('#ffde55', 'M2 1h1v3H2zM1 2h3v1H1z')}
</g>`
const laptop = [
  path(navy, 'M5 5h22v1h1v16h1v2h1v1h1v3h-2v1H3v-1H1v-3h1v-1h1v-2h1V6h1z'),
  path('#bccaea', 'M5 6h22v16H5z'),
  path('#f4fbff', 'M5 6h22v1H6v14H5z'),
  path('#283c71', 'M6 7h20v14H6z'),
  path('#326dff', 'M7 8h18v12H7z'),
  path('#83dfff', 'M7 8h14v1h-2v1h-2v2h-2v1h-2v1h-3v1H7z'),
  path('#4eaaff', 'M7 15h3v-1h3v-1h2v-1h2v-2h2V9h2V8h4v2h-3v1h-2v2h-2v2h-3v1h-2v1H9v1H7z'),
  path('#254bda', 'M13 20v-1h4v-1h3v-1h2v-2h3v5z'),
  path('#e8fcff', 'M8 9h4v1h-2v1H8zm5 0h1v1h-1z'),
  path('#778db4', 'M5 21h22v1H5zm-1 2h24v2h2v2h-2v1H4v-1H2v-2h2z'),
  path('#e5f1ff', 'M4 22h24v2h1v1h1v1H2v-1h1v-1h1z'),
  path('#52688e', 'M6 22h20v1h1v1H5v-1h1z'),
  path('#91a6c9', 'M12 25h8v2h-8zM9 22h1v2H9zm4 0h1v2h-1zm5 0h1v2h-1zm4 0h1v2h-1z'),
  path('#fff', 'M2 25h10v1H2zm18 0h10v1H20z'),
  shine(26, 1),
].join('')

const folder = [
  path('#5e371e', 'M3 6h10v1h1v1h1v1h13v1h1v5h2v8h-1v4h-1v1H3v-1H2V7h1z'),
  path('#ffa11e', 'M3 7h10v1h1v1h1v1h13v15H3z'),
  path('#ffe278', 'M3 7h9v1H4v16H3zm1 1h8v1H4z'),
  path('#ea7c19', 'M5 11h22v13H5z'),
  path('#835c39', 'M6 10h4V9h4V8h4V7h4V6h3v2h1v4h1v5H6z'),
  path('#fff', 'M7 11h3v-1h4V9h4V8h4V7h2v2h1v4h1v4H7z'),
  path('#ccdefa', 'M7 13h3v-1h4v-1h4v-1h4V9h2v1h-2v1h-4v1h-4v1h-4v1H7z'),
  path('#874b18', 'M6 13h24v1h1v3H5v-3h1z'),
  path('#ffcf2e', 'M6 14h24v9h-1v4H4v-7h1v-5h1z'),
  path('#ffed86', 'M6 14h24v1H6v5H5v5H4v-5h1v-5h1z'),
  path('#fff9d3', 'M7 15h12v1H7z'),
  path('#ffac19', 'M29 16h1v7h-1v4H4v-1h21v-1h3v-5h1z'),
  path('#e97b13', 'M28 24h1v3H5v-1h23z'),
  path('#fff2a9', 'M7 17h1v3H7zm0 4h1v1H7z'),
  shine(1, 1),
].join('')

const map = [
  path(navy, 'M2 12h2v-1h2v-1h2V9h3v1h3v1h2v1h2v1h2v-1h3v-1h3v-1h4v16h-3v1h-3v1h-3v1h-3v-1h-3v-1h-3v-1H9v1H6v1H3v1H1V13h1z'),
  path('#70d798', 'M2 14h1v-1h2v-1h2v-1h2v-1h1v15H9v1H6v1H3v1H2zm17 0h1v-1h3v-1h3v-1h3v14h-2v1h-3v1h-3v1h-2z'),
  path('#3eb878', 'M10 10h1v1h3v1h2v1h2v1h1v14h-1v-1h-3v-1h-3v-1h-2z'),
  path('#b3f49d', 'M3 14h2v-1h2v-1h2v4H7v2H3zm0 10h2v-1h4v2H6v1H3zm21-5h4v5h-2v1h-2z'),
  path('#338ad8', 'M2 19h5v-1h4v1h3v1h4v1h4v-1h2v-3h2v-1h3v3h-3v3h-2v1h-2v1h-5v-1h-3v-1h-4v-1H6v1H2z'),
  path('#8de9ff', 'M2 19h5v-1h3v2H6v1H2zm17 2h3v-1h2v-3h2v-1h3v2h-4v3h-2v1h-4z'),
  path('#fff4af', 'M6 12h1v3h1v3h1v3h1v4H9v-4H8v-3H7v-3H6zm6 0h1v5h1v7h-1v-7h-1zm11 8h1v3h4v1h-4v2h-1z'),
  path('#212e50', 'M15 2h7v1h2v2h1v2h1v5h-1v2h-1v2h-2v2h-1v1h-1v2h-3v-2h-1v-1h-1v-2h-2v-2h-1v-2h-1V7h1V5h1V3h2z'),
  path('#ff505b', 'M15 3h7v1h1v1h1v2h1v5h-1v2h-1v1h-2v2h-1v1h-1v2h-1v-2h-1v-1h-1v-2h-2v-1h-1v-2h-1V7h1V5h1V4h1z'),
  path('#c42d50', 'M23 6h1v1h1v5h-1v2h-1v1h-2v2h-1v1h-1v2h-1v-4h1v-1h1v-1h2v-2h1z'),
  path('#892b45', 'M17 6h3v1h2v5h-2v1h-3v-1h-2V7h2z'),
  path('#fff', 'M17 7h3v1h1v3h-1v1h-3v-1h-1V8h1zM15 4h3v1h-3zm-1 1h1v2h-1z'),
].join('')

const terminal = [
  path(navy, 'M4 5h24v1h1v1h1v19h-1v1h-1v1H4v-1H3v-1H2V7h1V6h1z'),
  path('#30446c', 'M3 10h26v16H3z'),
  path('#1e2c4c', 'M3 11h26v4h-4v2h-4v2h-5v2h-4v2H8v2H3z'),
  path('#e3edff', 'M4 6h24v1h1v3H3V7h1z'),
  path('#fe6558', 'M5 7h2v2H5z'), path('#ffb01c', 'M8 7h2v2H8z'), path('#20bd78', 'M11 7h2v2h-2z'),
  path('#80f5bd', 'M7 14h2v1h1v1h1v1h1v2h-1v1h-1v1H9v1H7v-2h1v-1h1v-2H8v-1H7zM14 20h7v2h-7z'),
  path('#6080b1', 'M4 26h24v1H4z'), shine(26, 2),
].join('')

const chip = [
  ...[0, 90, 180, 270].map(angle => `<g transform="rotate(${angle} 16 16)">` +
    [8, 12, 16, 20, 24].map(x => path(navy, `M${x - 1} 2h3v5h-3z`) + path('#9caedd', `M${x} 3h1v3h-1z`)).join('') + '</g>'),
  path(navy, 'M6 5h20v1h1v20h-1v1H6v-1H5V6h1z'),
  path('#6368dc', 'M6 6h20v20H6z'),
  path('#a29aff', 'M6 6h20v2H8v16H6z'),
  path('#403c91', 'M24 8h2v18H6v-2h18z'),
  path('#122352', 'M10 10h12v12H10z'),
  path('#9bbaff', 'M11 11h10v10H11z'),
  path('#d2e6ff', 'M11 11h10v1h-2v2h-2v2h-3v2h-2v2h-1z'),
  path('#fff', 'M12 12h4v1h-3v2h-1zm-4 9h1v2H8z'), shine(23, 3),
].join('')

const tools = [
  path(navy, 'M5 3h4v2h2v2h2v5h2v2h2v2h2v2h2v2h2v2h2v2h2v4h-1v1h-1v1h-4v-2h-2v-2h-2v-2h-2v-2h-2v-2h-2v-2H9v-2H5v-1H3v-2H2V8h1v1h2v2h2V8H6V6H4V3z'),
  path('#bcc9e4', 'M6 4h3v2h2v2h1v5h2v2h2v2h2v2h2v2h2v2h2v2h2v3h-4v-1h-2v-2h-2v-2h-2v-2h-2v-2h-2v-2h-2v-2H6v-1H4v-2H3v-2h1v1h2v1h2V7H7V5H6z'),
  path('#fff', 'M8 5h1v2h2v3h-1V8H8zM18 20h2v2h-2zm2 2h2v2h-2z'),
  path(navy, 'M26 2h4v4h-1v2h-2v1h-2v2h-2v2h-2v2h-2v2h-1v3h-2v2h-2v2h-2v2h-2v2H8v1H4v-1H3v-1H2v-5h2v-2h2v-2h2v-2h2v-2h2v-1h3v-1h2v-2h2V8h2V6h2V4h2V3h1z'),
  path('#aebedf', 'M26 3h3v3h-2v2h-3v2h-2v2h-2v2h-2v2h-3v-2h1v-1h2v-2h2V9h2V7h2V5h2z'),
  path('#f4512a', 'M11 15h2v1h2v2h1v2h-2v2h-2v2h-2v2H8v2H4v-1H3v-4h2v-2h2v-2h2v-2h2z'),
  path('#ffa223', 'M11 15h2v3h-2v2H9v2H7v2H5v2H3v-3h2v-2h2v-2h2v-2h2z'),
  path('#fdde70', 'M12 14h2v1h1v1h1v1h1v2h-1v-1h-1v-1h-1v-1h-1v-1h-1z'), shine(24, 13),
].join('')

const globe = [
  path(navy, 'M11 3h10v1h3v2h2v2h2v3h1v10h-1v3h-2v2h-2v2h-3v1H11v-1H8v-2H6v-2H4v-3H3V11h1V8h2V6h2V4h3z'),
  path('#1a6af3', 'M11 4h10v1h3v2h2v2h1v2h1v10h-1v2h-1v2h-2v2h-3v1H11v-1H8v-2H6v-2H5v-2H4V11h1V9h1V7h2V5h3z'),
  path('#43afff', 'M11 4h10v1h2v3h2v10h-2v3h-3v2h-5v2H8v-1H6v-2H5v-2H4v-9h1V9h1V7h2V5h3z'),
  path('#168a66', 'M6 9h4V7h5v4h-2v2h-3v3h3v2h3v3h-2v3h-2v2h-2v-5H8v-3H5v-2H4v-5h2zm12-4h4v2h3v2h2v3h1v8h-3v-3h-2v3h-2v4h-3v-6h-2v-5h2v-2h3v-1h-3z'),
  path('#66d681', 'M6 9h4V7h5v3h-3v2H9v3H5v-4h1zm3 8h3v2h3v1h-2v2h-2v-3H9zm10-8V6h4v1h2v3h-2v2h-4v-1h3V9zm-2 5h2v-1h5v2h2v3h-1v-2h-3v2h-2v3h-2v-4h-1z'),
  path('#d7ffff', 'M9 6h2V5h5v1h-4v1H9zM7 8h2v1H7zm-1 2h1v1H6z'), shine(24, 1),
].join('')

const shield = [
  path(navy, 'M14 2h4v1h3v1h3v1h5v12h-1v3h-2v3h-2v2h-2v2h-3v2h-2v1h-2v-1h-2v-2h-3v-2H8v-2H6v-3H4v-3H3V5h5V4h3V3h3z'),
  path('#2ebaa8', 'M14 3h4v1h3v1h3v1h4v11h-1v3h-2v2h-2v2h-2v2h-3v2h-4v-2h-3v-2H9v-2H7v-2H5v-3H4V6h4V5h3V4h3z'),
  path('#8ff0d2', 'M14 3h4v1h3v1h3v1h4v2h-6V7h-3V6h-3v21h-2v-1h-3v-2H9v-2H7v-2H5v-3H4V6h4V5h3V4h3z'),
  path('#136673', 'M14 6h4v1h3v1h5v9h-1v2h-1v2h-2v2h-2v1h-2v1h-4v-1h-2v-1h-2v-2H8v-2H7v-2H6V8h5V7h3z'),
  path('#16a895', 'M14 7h2v17h-2v-1h-2v-1h-2v-2H9v-2H8v-2H7V9h4V8h3z'),
  path(navy, 'M14 9h4v1h2v4h1v7H11v-7h1v-4h2zm1 3v2h2v-2z'),
  path('#fff', 'M14 10h4v1h1v3h-1v-3h-4v3h-1v-3h1z'),
  path('#ffbd22', 'M12 15h8v5h-8z'), path('#ffe691', 'M12 15h8v1h-7v3h-1z'),
  path(navy, 'M15 16h2v3h-2z'), shine(1, 2),
].join('')

const bot = [
  path(navy, 'M14 2h4v1h1v4h-2v3h8v1h2v4h3v8h-3v3h-2v1H7v-1H5v-3H2v-8h3v-4h2v-1h8V7h-2V3h1z'),
  path('#ff5b74', 'M14 3h4v3h-4z'), path('#fff', 'M15 3h2v1h-2z'),
  path('#765dee', 'M3 16h2v6H3zm24 0h2v6h-2zM8 11h16v1h2v13h-2v1H8v-1H6V12h2z'),
  path('#cbbdff', 'M8 11h16v1h2v8h-2v4H7v-2H6V12h2z'),
  path('#fff', 'M8 11h16v1H8v1H7v6H6v-7h2z'),
  path(navy, 'M10 14h12v1h2v6h-2v1H10v-1H8v-6h2z'),
  path('#85fff1', 'M11 16h2v4h-2zm8 0h2v4h-2z'),
  path('#442c99', 'M14 23h4v1h-4z'), shine(23, 3),
].join('')

const bolt = [
  path('#863f05', 'M17 1h10v3h-1v2h-1v2h-2v2h-1v2h6v3h-2v2h-2v2h-2v2h-2v2h-2v2h-2v2h-2v2h-2v2H8v-4h1v-3h1v-3h1v-2H5v-4h2v-3h2V9h2V6h2V3h2V1z'),
  path('#ffb900', 'M16 3h9v1h-1v2h-1v2h-2v2h-1v2h-1v2h6v1h-2v2h-2v2h-2v2h-2v2h-2v2h-2v2h-2v-3h1v-3h1v-4H7v-2h2v-3h2V9h2V6h2V3z'),
  path('#ffe358', 'M16 3h5v2h-2v3h-2v3h-2v3h-2v2H8v-1h1v-3h2V9h2V6h2V3z'),
].join('')

const flag = [
  path(navy, 'M5 2h3v27H5zM8 5h4V4h7v1h3v1h6v15h-7v-1h-3v-1h-6v1H8z'),
  path('#3e76ff', 'M8 7h4V6h7v1h3v1h4v11h-5v-1h-3v-1h-6v1H8z'),
  path('#8dc6ff', 'M8 7h4V6h7v1h-7v1h-2v8H8z'),
  path('#fff', 'M14 10h2V8h2v2h2v2h-2v2h-2v-2h-2z'),
].join('')

const illustrations = { mac: laptop, files: folder, paths: map, term1: terminal, computer: chip, term2: tools, web: globe, safety: shield, algo: bot, bolt, flag }

export function pixel(name, size = 80) {
  return h('span', {
    class: ['pixel', 'pixel-' + name], 'aria-hidden': 'true',
    html: `<svg width="${size}" height="${size}" viewBox="0 0 32 32" shape-rendering="crispEdges">${illustrations[name]}</svg>`,
  })
}

// 프로필 데이터는 SVG에 직접 넣지 않고 색을 칠할 칸의 번호만 사용한다.
export function pixelPortrait(bits, size) {
  let cells = ''
  for (let i = 0; i < COLUMNS * ROWS; i++) {
    if (bits[i] === '1') cells += `M${i % COLUMNS} ${Math.floor(i / COLUMNS)}h1v1h-1z`
  }
  return h('span', {
    class: 'pixel-portrait', 'aria-hidden': 'true',
    html: `<svg width="${size}" height="${size * ROWS / COLUMNS}" viewBox="0 0 ${COLUMNS} ${ROWS}" shape-rendering="crispEdges">
      <rect width="100%" height="100%" fill="#fff"/><path fill="currentColor" d="${cells}"/></svg>`,
  })
}
