// 그림의 글자를 읽기 힘들 때 창 너비와 상관없이 원래 SVG를 크게 볼 수 있다.
import { h } from '../core/dom.js'
import { dialogPanel } from './dialog.js'
import { icon } from './icons.js'

export function figure(svg, className) {
  if (!svg) return null
  const art = h('div', { class: [className, 'step-figure'], html: svg })
  const picture = art.querySelector('svg')
  if (!picture) return art
  const label = picture.querySelector('title')?.textContent || '학습 그림'
  const open = h('button', {
    class: 'enlarge', type: 'button', 'aria-label': '그림 확대', title: '그림 확대', 'aria-haspopup': 'dialog',
    onclick: () => {
      // 같은 SVG를 복제하면 내부 id가 겹치므로 열려 있는 동안 그림을 옮겨 놓는다.
      const smaller = h('button', { type: 'button', 'aria-label': '그림 줄이기', onclick: () => zoom(-25) }, '−')
      const larger = h('button', { type: 'button', 'aria-label': '그림 키우기', onclick: () => zoom(25) }, '+')
      const scale = h('span', { role: 'status' })
      const view = h('div', { class: 'figure-view', tabindex: '0', 'aria-label': label })
      const panel = dialogPanel('figure',
        h('div', { class: 'zoom-bar' }, h('h2', {}, '그림 확대'), smaller, scale, larger), view)
      let percent = 100
      function zoom(delta) {
        percent = Math.max(75, Math.min(250, percent + delta))
        picture.style.width = `${percent}%`
        scale.textContent = `${percent}%`
        smaller.disabled = percent <= 75
        larger.disabled = percent >= 250
      }
      art.style.height = `${art.offsetHeight}px`
      view.appendChild(picture)
      art.appendChild(panel)
      panel.addEventListener('close', () => {
        picture.style.removeProperty('width')
        art.style.removeProperty('height')
        art.prepend(picture)
        panel.remove()
      }, { once: true })
      panel.showModal()
      // 좁은 창에서도 가로 640칸 정도로 볼 수 있게 시작한다.
      zoom(Math.max(0, Math.ceil(640 / view.clientWidth * 4) * 25 - 100))
    },
  }, icon('zoom', 19))
  art.appendChild(open)
  return art
}
