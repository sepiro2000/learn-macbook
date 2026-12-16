// 메뉴와 조작 버튼에는 기기마다 모양이 달라지지 않는 선 아이콘을 쓴다.
import { h } from '../core/dom.js'

const shapes = {
  home: '<path d="M3 10 12 2.8 21 10v9a2 2 0 0 1-2 2h-4.5v-7h-5v7H5a2 2 0 0 1-2-2z"/>',
  terminal: '<rect x="2" y="4" width="20" height="16" rx="3"/><path d="m6 9 3 3-3 3m6 0h5"/>',
  review: '<path d="M3 11a9 9 0 1 1 1.5 6M3 5v6h6m3-4v5l3 2"/>',
  award: '<path d="M7.5 14 6 22l6-3.2 6 3.2-1.5-8"/><circle cx="12" cy="9" r="7"/><path d="m9.5 9 1.7 1.7 3.4-3.4"/>',
  users: '<circle cx="9" cy="7" r="4"/><path d="M2 21v-2.5A4.5 4.5 0 0 1 6.5 14h5a4.5 4.5 0 0 1 4.5 4.5V21M16 3.3a4 4 0 0 1 0 7.4m2 3.5a5 5 0 0 1 4 4.8v2"/>',
  book: '<path d="M2 4c4-1 7-.6 10 1.5C15 3.4 18 3 22 4v15c-4-1-7-1-10 1-3-2-6-2-10-1zM12 5.5V20"/>',
  clock: '<circle cx="12" cy="12" r="9.5"/><path d="M12 6v6l4 2"/>',
  check: '<path d="m4.5 12.5 5 5 10-11"/>',
  lock: '<rect x="5" y="10" width="14" height="11" rx="2.5"/><path d="M8 10V7a4 4 0 1 1 8 0v3m-4 4.5v2"/>',
  shield: '<path d="m12 2 8.5 3v6c0 5.2-4 9-8.5 11-4.5-2-8.5-5.8-8.5-11V5z"/><path d="m8 11.5 2.7 2.7L16 9"/>',
  flag: '<path d="M5 22V3m0 1c6-5 9 4 16 0v10c-7 4-10-5-16 0"/>',
  play: '<path d="M6 4a1 1 0 0 1 1.5-.9l13 8a1 1 0 0 1 0 1.8l-13 8A1 1 0 0 1 6 20z" fill="currentColor" stroke="none"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  right: '<path d="m9 6 6 6-6 6"/>',
  arrow: '<path d="M4 12h16m-7-7 7 7-7 7"/>',
  back: '<path d="M20 12H4m7-7-7 7 7 7"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  zoom: '<circle cx="10" cy="10" r="7"/><path d="M10 7v6m-3-3h6m2 5 6 6"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.4"/><rect x="14" y="3" width="7" height="7" rx="1.4"/><rect x="3" y="14" width="7" height="7" rx="1.4"/><rect x="14" y="14" width="7" height="7" rx="1.4"/>',
  list: '<path d="M9 5h12M9 12h12M9 19h12M3 5h1M3 12h1M3 19h1"/>',
  sound: '<path d="M11 4 6 9H3v6h3l5 5zM15 8a6 6 0 0 1 0 8m3-11a10 10 0 0 1 0 14"/>',
  mute: '<path d="M11 4 6 9H3v6h3l5 5zM16 9l6 6m-6 0 6-6"/>',
  light: '<path d="M9 18c0-4-4-4.5-4-9a7 7 0 0 1 14 0c0 4.5-4 5-4 9zm1 4h4"/>',
  laptop: '<rect x="4" y="4" width="16" height="13" rx="2"/><path d="M4 17 1.5 20h21L20 17"/>',
  chart: '<rect x="2" y="2" width="20" height="20" rx="4"/><path d="M7 16v-4m5 4V7m5 9V9"/>',
  settings: '<path d="M5 3v9m0 4v5M12 3v3m0 4v11m7-18v11m0 4v3M2 12h6M9 6h6m1 8h6"/>',
  upload: '<path d="M12 15V3m-5 5 5-5 5 5M3 15v4a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-4"/>',
  reset: '<path d="M4 10A8.5 8.5 0 1 1 5 17M4 4v6h6"/>',
  folder: '<path d="M2 6a2 2 0 0 1 2-2h5l3 3h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2z"/>',
  tree: '<rect x="8" y="2" width="8" height="6" rx="1"/><rect x="2" y="16" width="8" height="6" rx="1"/><rect x="14" y="16" width="8" height="6" rx="1"/><path d="M12 8v4m-6 4v-4h12v4"/>',
  heart: '<path d="M12 21C8 17 2 13 2 8a5 5 0 0 1 10-1A5 5 0 0 1 22 8c0 5-6 9-10 13Z"/>',
}

export function icon(name, size = 20) {
  return h('span', {
    class: ['icon', 'icon-' + name], 'aria-hidden': 'true',
    html: `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${shapes[name]}</svg>`,
  })
}
