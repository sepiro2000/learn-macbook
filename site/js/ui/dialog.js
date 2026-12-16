import { h } from '../core/dom.js'
import { icon } from './icons.js'

// 기본 <dialog>의 포커스 이동, esc 닫기, 이전 포커스 복귀를 그대로 사용한다.
export function dialogPanel(name, title, ...content) {
  const dialog = h('dialog', { class: `panel ${name}-panel`, 'aria-labelledby': `${name}-title` })
  const close = h('button', { type: 'button', class: 'btn btn-icon btn-ghost', 'aria-label': '닫기', onclick: () => dialog.close() }, icon('close', 23))
  title.id = `${name}-title`
  dialog.append(h('div', { class: 'panel-inner' }, h('div', { class: 'panel-heading' }, title, close), content))
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close()
  })
  return dialog
}
