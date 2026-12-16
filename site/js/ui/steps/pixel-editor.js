// 한 칸을 바꿀 때마다 0/1과 미리보기가 함께 바뀐다. 프로필 적용은 선택 사항이다.
import { h } from '../../core/dom.js'
import { COLUMNS, ROWS, HEART } from '../../core/bitmap.js'
import { pixelPortrait } from '../pixels.js'
import { icon } from '../icons.js'

export function pixelEditor(store) {
  const example = HEART.join('')
  let drawing = store.profile.pixelIcon || example
  const preview = h('div', { class: 'bitmap-preview' })
  const note = h('span', { class: 'bitmap-note', role: 'status' })
  const save = h('button', { type: 'button', class: 'btn btn-sm bitmap-save', onclick: () => {
    store.setProfile({ pixelIcon: drawing })
    update()
  } })
  const clear = h('button', { type: 'button', class: 'btn btn-sm', onclick: () => change('0'.repeat(drawing.length)) }, '모두 비우기')
  const restore = h('button', { type: 'button', class: 'btn btn-sm', onclick: () => change(example) }, icon('heart', 16), '하트')
  const previous = []
  const undo = h('button', { type: 'button', class: 'btn btn-sm', onclick: () => {
    if (previous.length) drawing = previous.pop()
    update()
  } }, icon('reset', 16), '실행 취소')

  function change(bits) {
    if (bits === drawing) return
    if (previous.length >= 100) previous.shift()
    previous.push(drawing)
    drawing = bits
    update()
  }

  // Tab 한 번으로 편집기에 드나들고 방향키로 한 칸씩 고른다.
  let selected = 0
  const cells = Array.from(drawing, (_, i) => {
    const row = Math.floor(i / COLUMNS)
    const col = i % COLUMNS
    return h('button', {
      type: 'button', tabindex: i === 0 ? '0' : '-1', 'aria-label': `${row + 1}행 ${col + 1}열`,
      onclick: () => change(drawing.slice(0, i) + (drawing[i] === '1' ? '0' : '1') + drawing.slice(i + 1)),
      onfocus: () => {
        cells[selected].tabIndex = -1
        selected = i
        cells[i].tabIndex = 0
      },
      onkeydown: (event) => {
        const moves = {
          ArrowLeft: col > 0 ? -1 : 0, ArrowRight: col < COLUMNS - 1 ? 1 : 0,
          ArrowUp: row > 0 ? -COLUMNS : 0, ArrowDown: row < ROWS - 1 ? COLUMNS : 0,
        }
        const move = moves[event.key]
        if (move == null) return
        event.preventDefault()
        cells[i + move].focus()
      },
    })
  })

  function update() {
    cells.forEach((cell, i) => {
      if (cell.textContent === drawing[i]) return
      cell.textContent = drawing[i]
      cell.setAttribute('aria-pressed', String(drawing[i] === '1'))
    })
    preview.replaceChildren(pixelPortrait(drawing, 90))
    const empty = !drawing.includes('1')
    const saved = store.profile.pixelIcon === drawing
    undo.disabled = !previous.length
    clear.disabled = empty
    restore.disabled = drawing === example
    save.disabled = saved || empty
    save.classList.toggle('is-saved', saved)
    save.replaceChildren(icon(saved ? 'check' : 'grid', 17), saved ? '사용 중' : '내 아이콘으로 쓰기')
    note.textContent = empty ? '한 칸 이상 칠해 보세요.' : saved
      ? (store.canSave ? '학습 홈에서 확인해 보세요.' : '지금 열린 창에서만 보여요.')
      : '방향키로 이동하고 스페이스 바를 눌러도 돼요.'
  }
  update()
  return h('section', { class: 'bitmap-lab', 'aria-label': '픽셀로 아이콘 만들기' },
    h('div', { class: 'bitmap-work' },
      h('div', { class: 'bitmap-grid', role: 'group', 'aria-label': '9열 8행 픽셀 그림. 칸을 누르면 0과 1이 바뀌어요.' }, cells),
      h('div', { class: 'bitmap-result' }, h('strong', {}, '미리보기'), preview, save),
    ),
    h('div', { class: 'bitmap-actions' }, restore, clear, undo),
    note,
  )
}
