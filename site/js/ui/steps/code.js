// code — HTML 놀이터 스텝 (SPEC §7.6)
//   왼쪽: 미션 판, 오른쪽: HtmlPlayground(코드 + 미리보기 + 콘솔).
//   코드가 바뀔 때마다(300ms 쉬고) '지금 과제'의 check({ code, dom })를 봐요. dom 은 DOMParser 결과예요.

import { h } from '../../core/dom.js'
import { HtmlPlayground } from '../../widgets/html-playground.js'
import { createTaskPanel } from './terminal.js'

export default function renderCodeStep(step, ctx) {
  let pg = null
  const panel = createTaskPanel(step, ctx, {
    kicker: '🧩 코드 미션',
    solutionView: (sol) => h('pre', { class: 'sc-sol' }, h('code', {}, String(sol))),
    useLabel: '이 코드로 바꾸기',
    onUseSolution: (sol) => {
      pg?.setCode(String(sol))
      pg?.focus()
    },
  })

  const host = h('div', { class: 'sc-host' })
  const el = h('div', { class: 'step-code' }, h('div', { class: 'sc-left' }, panel.el), host)

  let lastCode = null
  function check(code, dom) {
    // 같은 과제를 여러 개 한 번에 끝낼 수도 있어요(코드가 이미 다음 과제까지 맞으면)
    for (let guard = 0; guard < 20; guard++) {
      const task = panel.current()
      if (!task) return
      let ok = false
      try {
        ok = typeof task.check === 'function' && Boolean(task.check({ code, dom }))
      } catch (err) {
        console.warn('[code] check 오류', err)
      }
      if (!ok) return
      panel.pass()
    }
  }

  pg = new HtmlPlayground(host, {
    starter: step.starter ?? '',
    fileName: step.fileName,
    autofocus: true,
    onChange: ({ code, dom }) => {
      if (code === lastCode) return
      lastCode = code
      check(code, dom)
    },
  })

  el.__lmTest = {
    setCode: (code) => {
      pg.setCode(String(code), { silent: true })
      lastCode = String(code)
      check(String(code), new DOMParser().parseFromString(String(code), 'text/html'))
      pg.setCode(String(code))
      return panel.tasksDone()
    },
    tasksDone: () => panel.tasksDone(),
  }

  return {
    el,
    ownsSay: true,
    destroy() {
      pg?.destroy()
    },
  }
}
