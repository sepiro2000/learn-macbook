// e2e 도우미: 진짜 브라우저(Playwright)에서 사이트를 띄우고, 레슨의 스텝을 콘텐츠 정답대로 풀어요.
// 테스트 파일이 아니에요(*.test.mjs 가 아니라서 node --test 가 따로 돌리지 않아요).
//
//   const app = await openApp({ fresh: true })     // { browser, context, page, base, problems, close() }
//   await playLesson(app.page, lesson)            // 레슨 하나를 처음부터 끝 화면까지
//   await solveStep(app.page, step)               // 지금 화면의 스텝 하나만
//   await closePopups(app.page)                   // open 명령·Finder가 띄운 가짜 창을 아이처럼 닫아요
//
// 스텝 종류마다 푸는 법:
//   story  → 바로 다음
//   quiz   → choice/ox 는 정답 버튼 클릭, order 는 순서대로 클릭 후 '확인하기', input 은 answer[0] 입력 후 Return
//   sort   → 아이템 클릭 → 알맞은 바구니 클릭
//   real   → 체크리스트 모두 클릭, verify 가 있으면 example 을 붙여 넣고 '확인하기'
//   terminal/finder/keyboard/code → 렌더러가 el.__lmTest 로 내보낸 훅에 solution 을 넣어요
//   그 밖의 새 종류 → el.__lmTest.solve(step) 가 있으면 그걸 불러요

import { chromium } from 'playwright'
import { startServer } from '../../scripts/serve.mjs'

export const STORAGE_KEY = 'learn-macbook.v1'
/** 이 도우미가 풀 줄 아는 스텝 종류 */
export const SOLVABLE = new Set(['story', 'quiz', 'sort', 'real', 'terminal', 'finder', 'keyboard', 'code', 'robot'])

/** 콘텐츠 HTML → 화면에 보이는 글자 (태그 빼고, 엔티티 풀고, 공백 정리) */
export function textOf(html, nickname = '탐험가') {
  return String(html ?? '')
    .replaceAll('{name}', nickname)
    .replace(/<[^>]*>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
}

const reEscape = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
const exactText = (s) => new RegExp(`^\\s*${reEscape(s)}\\s*$`)

/**
 * 서버 + 브라우저를 띄워요.
 * @param {{ fresh?: boolean, state?: object, width?: number, height?: number }} opts
 */
export async function openApp({ fresh = true, state = null, width = 1280, height = 820 } = {}) {
  const server = await startServer({ port: 0, quiet: true })
  const base = `http://127.0.0.1:${server.address().port}/`
  const browser = await chromium.launch()
  const context = await browser.newContext({ viewport: { width, height }, locale: 'ko-KR', reducedMotion: 'reduce' })
  if (!fresh && state) {
    await context.addInitScript(([key, value]) => {
      try {
        if (!localStorage.getItem(key)) localStorage.setItem(key, value)
      } catch {
        /* sandbox iframe 에는 localStorage 가 없어요 */
      }
    }, [STORAGE_KEY, JSON.stringify(state)])
  }
  const page = await context.newPage()
  const problems = []
  const watch = (p) => {
    p.on('console', (m) => {
      if (m.type() === 'error' || m.type() === 'warning') problems.push(`[console.${m.type()}] ${m.text()}`)
    })
    p.on('pageerror', (e) => problems.push(`[pageerror] ${e.message}`))
    p.on('requestfailed', (r) => problems.push(`[requestfailed] ${r.url()} ${r.failure()?.errorText ?? ''}`))
    p.on('response', (r) => {
      if (r.status() >= 400) problems.push(`[http ${r.status()}] ${r.url()}`)
    })
  }
  watch(page)
  return {
    server, base, browser, context, page, problems,
    async goto(hash = '#/') {
      await page.goto(base + hash, { waitUntil: 'networkidle' })
    },
    async close() {
      await browser.close().catch(() => {})
      await new Promise((ok) => server.close(ok))
    },
  }
}

/** 지금 화면 스텝 렌더러의 el(.stage 의 첫 자식)에서 __lmTest 훅을 불러요 */
async function hook(page, name, ...args) {
  return page.evaluate(async ([n, a]) => {
    const el = document.querySelector('.stage > *')
    const api = el?.__lmTest
    if (!api || typeof api[n] !== 'function') throw new Error(`__lmTest.${n} 이 없어요 (스텝: ${el?.className})`)
    return await api[n](...a)
  }, [name, args])
}

async function tasksDone(page) {
  return hook(page, 'tasksDone')
}

/**
 * 떠 있는 가짜 창(popup-window: 터미널 'open .', Finder에서 연 파일)을 모두 닫아요.
 * 창이 떠 있으면 뒤의 어두운 막(.pw-backdrop)이 '다음' 버튼 클릭을 가로채요. 아이가 빨간 점(닫기)을 누르듯
 * 맨 위 창부터 닫기 버튼을 눌러요. → 닫은 창 수
 */
export async function closePopups(page) {
  const closed = await page.evaluate(() => {
    const wins = [...document.querySelectorAll('.pw-layer.is-open .pw-win:not(.is-closing)')]
    wins.sort((a, b) => (Number(b.style.zIndex) || 0) - (Number(a.style.zIndex) || 0))
    for (const w of wins) w.querySelector('.pw-close')?.click()
    return wins.length
  })
  if (closed) await page.waitForFunction(() => !document.querySelector('.pw-layer.is-open'), null, { timeout: 2000 })
  return closed
}

/** 다음 버튼이 켜질 때까지 기다려요 (= ctx.complete 가 불렸어요) */
export async function waitStepDone(page, what = '') {
  try {
    await page.locator('.btn-next:not([disabled])').waitFor({ timeout: 5000 })
  } catch {
    throw new Error(`스텝을 끝냈는데 '다음' 버튼이 켜지지 않았어요 ${what}`)
  }
}

async function solveTasks(page, step, run) {
  const tasks = step.tasks ?? []
  for (let t = 0; t < tasks.length; t++) {
    const before = await tasksDone(page)
    if (before > t) continue // 앞 과제의 풀이가 이 과제까지 끝냈어요
    await run(tasks[t], t)
    const after = await tasksDone(page)
    if (after <= t) throw new Error(`${step.type} 과제 ${t + 1} 의 solution 을 넣었는데 통과하지 못했어요: ${JSON.stringify(tasks[t].solution ?? tasks[t].keys ?? tasks[t].text)}`)
  }
}

/** 화면에 떠 있는 스텝 하나를 정답대로 풀어요 */
export async function solveStep(page, step, { nickname = '탐험가' } = {}) {
  switch (step.type) {
    case 'story':
      return
    case 'quiz':
      return solveQuiz(page, step, nickname)
    case 'sort': {
      for (const item of step.items ?? []) {
        await page.locator('.sort-item').filter({ has: page.locator('.si-label', { hasText: exactText(item.label) }) }).first().click()
        await page.locator(`.bucket[data-bucket="${item.bucket}"]`).click()
      }
      return
    }
    case 'real': {
      const checks = page.locator('.step-real .check')
      const n = await checks.count()
      for (let i = 0; i < n; i++) {
        const box = checks.nth(i).locator('input[type="checkbox"]')
        if (!(await box.isChecked())) await checks.nth(i).click()
      }
      if (step.verify) {
        await page.locator('.verify-input').fill(step.verify.example)
        await page.locator('.verify-row .btn').click()
      }
      return
    }
    case 'terminal':
      return solveTasks(page, step, async (task, t) => {
        for (const line of task.solution ?? []) {
          await hook(page, 'type', line)
          if ((await tasksDone(page)) > t) break
        }
      })
    case 'finder':
      return solveTasks(page, step, async (task, t) => {
        for (const action of task.solution ?? []) {
          const res = await hook(page, 'perform', action)
          if (!res?.ok) throw new Error(`finder 동작 실패 ${JSON.stringify(action)}: ${res?.error}`)
          if ((await tasksDone(page)) > t) break
        }
      })
    case 'keyboard': {
      const mode = step.mode === 'text' || step.mode === 'typing' ? step.mode : 'combo'
      if (mode === 'typing') {
        const words = Array.isArray(step.tasks) && step.tasks.length ? step.tasks.map((t) => t.text) : step.words ?? []
        for (const w of words) await hook(page, 'setText', w)
        return
      }
      return solveTasks(page, step, async (task) => {
        if (mode === 'combo') return hook(page, 'combo', task.keys)
        // text 모드: solution = { text?, combos?: [[keys]] } (없으면 풀 수 없어요)
        const sol = task.solution
        if (!sol || typeof sol !== 'object') throw new Error('keyboard text 과제에 solution { text?, combos? } 이 없어서 자동으로 풀 수 없어요')
        if (typeof sol.text === 'string') await hook(page, 'setText', sol.text)
        for (const keys of sol.combos ?? []) await hook(page, 'combo', keys)
        await page.waitForTimeout(120) // text 모드 check 는 60ms 늦게 돌아요
      })
    }
    case 'code':
      return solveTasks(page, step, async (task) => {
        await hook(page, 'setCode', task.solution)
      })
    default: {
      // 새 스텝 종류(예: robot)는 렌더러가 el.__lmTest.solve() 를 내보내면 자동으로 풀 수 있어요
      const canSolve = await page.evaluate(() => typeof document.querySelector('.stage > *')?.__lmTest?.solve === 'function')
      if (!canSolve) throw new Error(`이 도우미가 모르는 스텝 종류예요: ${step.type} (렌더러가 el.__lmTest.solve()를 내보내면 풀 수 있어요)`)
      await hook(page, 'solve', step)
    }
  }
}

async function solveQuiz(page, step, nickname) {
  if (step.kind === 'choice') {
    await page.locator('.choices .choice').nth(step.answer).click()
  } else if (step.kind === 'ox') {
    await page.locator(step.answer ? '.ox-o' : '.ox-x').click()
  } else if (step.kind === 'order') {
    for (const i of step.answer) {
      const label = textOf(step.choices[i], nickname)
      await page.locator('.order-pool .order-item').filter({ hasText: exactText(label) }).first().click()
    }
    await page.locator('.order-tools .btn-primary').click()
  } else if (step.kind === 'input') {
    const input = page.locator('.quiz-text')
    await input.fill(step.answer[0])
    await input.press('Enter')
  } else {
    throw new Error(`모르는 퀴즈 종류: ${step.kind}`)
  }
}

/**
 * 레슨 화면(#/lesson/<id>)이 이미 떠 있다고 보고, 처음부터 끝 화면까지 풀어요.
 * @returns {{ stars: number, types: Set<string> }}
 */
export async function playLesson(page, lesson, { nickname = '탐험가', onStep } = {}) {
  const types = new Set()
  await page.locator('.player').waitFor()
  for (let i = 0; i < lesson.steps.length; i++) {
    const step = lesson.steps[i]
    await page.locator('.pt-count', { hasText: `${i + 1} / ${lesson.steps.length}` }).waitFor({ timeout: 5000 })
    await page.locator('.stage > *').first().waitFor()
    await solveStep(page, step, { nickname })
    await waitStepDone(page, `(${lesson.id} 스텝 ${i + 1}, ${step.type}${step.kind ? '/' + step.kind : ''})`)
    types.add(step.type)
    await onStep?.(step, i)
    await closePopups(page)
    await page.locator('.btn-next').click()
  }
  await page.locator('.end-card').waitFor({ timeout: 5000 })
  const stars = await page.locator('.end-card .stars .star-svg.is-on').count()
  return { stars, types }
}
