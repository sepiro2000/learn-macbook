import { test } from 'node:test'
import assert from 'node:assert/strict'
import { UNITS } from '../../site/js/content/index.js'
import { openApp } from './driver.mjs'

const steps = UNITS.flatMap(u => u.lessons.flatMap(l => l.steps.map((s, i) => ({
  hash: '#/lesson/' + l.id + '/' + (i + 1),
  type: s.type,
  count: (i + 1) + ' / ' + l.steps.length,
}))))

// 맥북에서 다른 창과 나란히 열거나 좁은 기기로 복습할 때도 모든 단계를 읽을 수 있어야 해요.
// 터미널 출력이나 코드 블록의 자체 스크롤은 허용하고 화면 전체가 밀리는지 검사해요.
for (const width of [390, 700, 1280]) {
  test(`${width}px에서 ${steps.length}단계가 모두 창 안에 표시돼요`, async () => {
    const app = await openApp({ fresh: false, width, state: { version: 1, settings: { unlockAll: true, reducedMotion: true } } })
    try {
      await app.goto()
      const issues = await app.page.evaluate(async steps => {
        const failed = []
        for (const { hash, type, count } of steps) {
          const ready = new Promise(resolve => window.addEventListener('hashchange', resolve, { once: true }))
          location.hash = hash
          await ready
          if (type === 'code') {
            // 미리보기는 최초 렌더링이 끝난 프레임에만 is-front를 붙여요.
            const deadline = performance.now() + 5000
            while (!document.querySelector('.hp-frame.is-front[src]') && performance.now() < deadline) {
              await new Promise(resolve => requestAnimationFrame(resolve))
            }
            if (!document.querySelector('.hp-frame.is-front[src]')) failed.push([hash, 'preview'])
          }
          if (!document.querySelector('.stage > :first-child') || document.querySelector('.pt-count')?.textContent !== count) {
            failed.push([hash, 'missing', type])
            break
          }
          const overflow = document.documentElement.scrollWidth - innerWidth
          if (overflow > 1) failed.push([hash, type, overflow])
          const key = [...document.querySelectorAll('.step-story, .step-quiz, .story-main, .step-real, .btn:not([hidden]), .prose, .choice, .bucket, .order-item, .sort-item, .card, .step-title, .real-guide')].find(el => el.clientWidth > 0 && el.scrollWidth > el.clientWidth + 2)
          if (key) failed.push([hash, key.className, key.scrollWidth - key.clientWidth])
        }
        return failed
      }, steps)
      assert.equal(issues.length, 0, JSON.stringify(issues.slice(0, 35)))
      assert.deepEqual(app.problems.slice(0, 5), [])
    } finally {
      await app.close()
    }
  })
}

test('완주한 학습자의 홈, 대화상자와 보조 화면을 작은 창에서도 쓸 수 있어요', async t => {
  const state = {
    version: 1, xp: 6930, profile: { nickname: '가나다라마바사아자차카타파하가나다라마바' },
    lessons: Object.fromEntries(UNITS.flatMap(u => u.lessons.map(l => [l.id, { done: true, stars: 3 }]))),
    badges: Object.fromEntries(UNITS.map(u => [u.badge.id, 1])),
    settings: { reducedMotion: true },
  }
  const app = await openApp({ fresh: false, state })
  t.after(() => app.close())
  const { page } = app
  const issues = []
  const scan = async (part) => {
    const widths = [320, 390, 600, 640, 768, 875, 960, 1024, 1280, 1440]
    for (const width of widths) {
      await page.setViewportSize({ width, height: 750 })
      const overflow = await page.evaluate(() => {
        const content = document.querySelectorAll('html, .hdr, .panel[open], .unit-card, .card, .p-unit, .main-nav, .pg-bar, .pg-side')
        return [...content].filter(el => el.clientWidth && el.scrollWidth > el.clientWidth + 2)
          .map(el => [el.className, el.scrollWidth - el.clientWidth])
      })
      if (overflow.length) issues.push([part, width, overflow])
    }
  }
  await app.goto()
  assert.equal(await page.locator('.hero-start').getAttribute('href'), '#/badges')
  assert.equal(await page.locator('.unit-card.is-done').count(), UNITS.length)
  await scan('홈')
  await page.getByRole('button', { name: '목록 보기', exact: true }).click()
  await scan('목록')
  for (const button of ['.unit-card[data-unit="mac"]', '.profile-toggle']) {
    await page.locator(button).focus()
    await page.keyboard.press('Enter')
    await page.locator('dialog[open]').waitFor()
    await scan(button)
    await page.keyboard.press('Escape')
    await page.locator('dialog[open]').waitFor({ state: 'detached' })
    assert.ok(await page.locator(button).evaluate(el => el === document.activeElement))
  }
  for (const route of ['review', 'badges', 'parents', 'parents/settings', 'parents/progress', 'playground']) {
    await app.goto('#/' + route)
    await page.locator('#app h1').first().waitFor()
    await page.locator('#app details').evaluateAll(items => items.forEach(item => { item.open = true }))
    await scan(route)
  }
  assert.deepEqual(issues, [])
  assert.deepEqual(app.problems, [])
})

test('개발용 갤러리에서 설명 그림의 문법, 제목, 중복과 글자 넘침을 확인해요', async t => {
  const app = await openApp()
  t.after(() => app.close())
  await app.page.goto(app.base + 'dev/gallery.html')
  await app.page.locator('html[data-gallery-done]').waitFor({ state: 'attached' })
  assert.deepEqual(app.problems, [])
  assert.equal(await app.page.locator('html').getAttribute('data-gallery-done'), '0')
})
