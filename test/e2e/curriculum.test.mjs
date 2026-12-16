// 전체 커리큘럼 자동 완주 (SPEC §11): 모든 유닛의 모든 레슨을 지도 순서대로 처음부터 끝까지 풀어요.
//   - 퀴즈는 정답 클릭, 터미널은 solution 입력, Finder 는 perform, real 은 체크 (test/e2e/driver.mjs)
//   - 순서대로 풀기 때문에 '모두 열기' 없이도 다음 레슨이 열려야 해요
//   - 콘솔 오류·경고, CSP 위반, 404 가 하나라도 있으면 실패
//   - E2E_SHOTS=폴더 를 주면 레슨마다 720px(화면 절반) 스크린샷을 남겨요
//
//   npm run test:e2e
//   E2E_UNIT=files npm run test:e2e -- --test-name-pattern=유닛   # 한 유닛만 ('모두 열기' 켜고)

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'
import { UNITS } from '../../site/js/content/index.js'
import { openApp, playLesson } from './driver.mjs'

const SHOTS = process.env.E2E_SHOTS || ''
const ONLY = (process.env.E2E_UNIT || '').split(',').map((s) => s.trim()).filter(Boolean)
const state = {
  version: 1,
  profile: { nickname: '테스터', username: 'me', createdAt: 0 },
  xp: 0, lessons: {}, answers: {}, badges: {},
  // 한 유닛만 돌릴 때는 앞 유닛을 안 끝냈으니 '모두 열기'를 켜요
  settings: { sound: false, unlockAll: ONLY.length > 0, reducedMotion: true, speech: false },
  streak: { days: 0, lastDay: null },
}

let app
before(async () => {
  app = await openApp({ fresh: false, state })
  if (SHOTS) mkdirSync(SHOTS, { recursive: true })
})
after(async () => {
  await app?.close()
})

for (const unit of UNITS.filter((u) => !ONLY.length || ONLY.includes(u.id))) {
  test(`유닛 ${unit.no} ${unit.title}: 모든 레슨 완주`, async () => {
    const { page } = app
    for (const lesson of unit.lessons) {
      await app.goto(`#/lesson/${encodeURIComponent(lesson.id)}`)
      assert.equal(await page.locator('.lock-page').count(), 0, `'${lesson.title}' 레슨이 순서대로 열려 있어야 해요`)
      if (SHOTS) {
        await page.setViewportSize({ width: 720, height: 820 })
        await page.screenshot({ path: `${SHOTS}/${lesson.id}-720.png` })
        await page.setViewportSize({ width: 1280, height: 820 })
      }
      const { stars } = await playLesson(page, lesson, { nickname: '테스터' })
      assert.equal(stars, 3, `'${lesson.title}': 퀴즈를 모두 한 번에 맞혔으니 별 3개`)
      assert.deepEqual(app.problems, [], `'${lesson.title}': 콘솔 오류/CSP 위반이 없어야 해요`)
    }
    if (unit.badge?.id) {
      const has = await page.evaluate((id) => Boolean(JSON.parse(localStorage.getItem('learn-macbook.v1')).badges[id]), unit.badge.id)
      assert.ok(has, `유닛 배지 '${unit.badge.name}'를 받았어요`)
    }
  })
}
