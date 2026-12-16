// 연기 테스트(smoke): 진짜 브라우저로 사이트를 한 바퀴 돌아요.
//   첫 방문 → 학습 홈 → 레슨 열기 → 모든 종류의 스텝 풀기 → 끝 화면(별) → 학습 홈에 별 표시
//   → 연습실 명령 → 새로 고침해도 진도와 연습실가 남아 있는지.
// 콘솔 오류·경고, CSP 위반, 404 가 하나라도 있으면 실패해요.
//
//   npm run test:e2e

import { test, before, after } from 'node:test'
import assert from 'node:assert/strict'
import { UNITS } from '../../site/js/content/index.js'
import { openApp, playLesson, STORAGE_KEY, SOLVABLE } from './driver.mjs'

const NICK = '민지 <b>&'
const USER = 'Mina' // 보호자 페이지가 소문자로 바꿔요 (연습실에서만 쓰여요)

let app
before(async () => {
  app = await openApp({ fresh: true })
})
after(async () => {
  await app?.close()
})

function assertClean(where) {
  assert.deepEqual(app.problems, [], `${where}: 콘솔 오류/CSP 위반/404가 없어야 해요`)
}

async function openFirstUnit(page) {
  await page.locator('.unit-card[data-unit="mac"]').click()
  await page.locator('.unit-panel[open]').waitFor()
}

function linkFor(page, lesson) {
  return page.locator(`a.lesson-link[href="#/lesson/${encodeURIComponent(lesson.id)}"]`)
}

test('첫 방문부터 레슨을 바로 열 수 있고, 별명은 선택해서 등록해요', async () => {
  const { page } = app
  await app.goto('#/')
  await page.locator('.view-map').waitFor()
  assert.equal(await page.locator('.unit-card').count(), UNITS.length)
  assert.equal(await page.locator('.hero-start').getAttribute('href'), '#/lesson/mac-1-tour')
  await page.locator('.profile-toggle').click()
  await page.locator('#profile-name').fill(NICK)
  await page.locator('#profile-name').press('Enter')
  await page.locator('.profile-panel').waitFor({ state: 'detached' })
  assert.equal(await page.locator('.profile-nick b').count(), 0)
  assert.equal(await page.locator('.profile-nick').innerText(), NICK)
  let saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), STORAGE_KEY)
  assert.equal(saved.profile.username, 'me', '연습실 이름은 me로 시작해요')

  // 보호자 페이지에서 연습실 터미널 이름을 바꿔요 (소문자로 바뀌어요)
  await app.goto('#/parents')
  await page.locator('.p-nav a[href="#/parents/settings"]').click()
  await page.locator('#set-user').fill(USER)
  await page.locator('#set-user + .btn, #set-user ~ .btn').first().click()
  await page.locator('.field-msg.is-ok', { hasText: 'mina@MacBook-Air' }).waitFor({ timeout: 3000 })
  saved = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), STORAGE_KEY)
  assert.equal(saved.profile.username, 'mina')
  assertClean('첫 방문')
})

const covered = new Set()

test('학습 홈에서 레슨을 열고 끝까지 풀어요 (모든 스텝 종류)', async () => {
  const { page } = app
  const wanted = new Set(UNITS.flatMap((u) => u.lessons.flatMap((l) => l.steps.map((s) => s.type))).filter((t) => SOLVABLE.has(t)))
  const ordered = UNITS.flatMap((u) => u.lessons)
  let played = 0
  for (const lesson of ordered) {
    if ([...wanted].every((t) => covered.has(t))) break
    if (played >= 3) break // 학습 홈 흐름은 앞쪽 레슨 3개로 확인하고, 나머지 스텝 종류는 아래에서 바로 열어요
    await app.goto('#/')
    await page.locator('.view-map').waitFor()
    await openFirstUnit(page)
    const link = linkFor(page, lesson)
    assert.equal(await link.count(), 1, `학습 홈에 '${lesson.title}' 레슨이 열려 있어요`)
    await link.click()
    const result = await playLesson(page, lesson, {
      nickname: NICK,
      onStep: async (step) => {
        if (step.type === 'terminal') {
          const prompt = await page.locator('.tv-inputline').innerText()
          assert.ok(prompt.includes('me@MacBook-Air'), `레슨 속 터미널은 설명과 같도록 언제나 me 예요: ${prompt}`)
        }
      },
    })
    for (const t of result.types) covered.add(t)
    assert.ok(result.stars >= 1 && result.stars <= 3, `별 1~3개: ${result.stars}`)
    assert.equal(result.stars, 3, '퀴즈를 한 번에 다 맞혔으니 별 3개예요')

    // 끝 화면 → 학습 홈: 별이 보여요
    await page.locator('.end-actions a[href="#/"]').click()
    await page.locator('.view-map').waitFor()
    await openFirstUnit(page)
    const done = linkFor(page, lesson)
    await done.waitFor()
    assert.match(await done.getAttribute('class'), /is-done/)
    assert.match(await done.getAttribute('aria-label'), /별 3개/)
    assert.equal(await done.locator('.sl-stars .on').count(), 3)
    await page.keyboard.press('Escape')
    await page.locator('.unit-panel').waitFor({ state: 'detached' })
    played++
  }
  // 아직 못 해 본 스텝 종류: '모두 열기'를 켜고 그 종류가 처음 나오는 레슨을 바로 열어 풀어요
  let missing = [...wanted].filter((t) => !covered.has(t))
  if (missing.length) {
    await page.evaluate((k) => {
      const st = JSON.parse(localStorage.getItem(k))
      st.settings.unlockAll = true
      localStorage.setItem(k, JSON.stringify(st))
    }, STORAGE_KEY)
    await page.reload()
    for (const t of missing) {
      if (covered.has(t)) continue
      const lesson = ordered.find((l) => l.steps.some((s) => s.type === t))
      await app.goto(`#/lesson/${encodeURIComponent(lesson.id)}`)
      const result = await playLesson(page, lesson, {
        nickname: NICK,
        onStep: async (step) => {
          if (step.type === 'terminal') {
            const prompt = await page.locator('.tv-inputline').innerText()
            assert.ok(prompt.includes('me@MacBook-Air'), `레슨 속 터미널은 설명과 같도록 언제나 me 예요: ${prompt}`)
          }
        },
      })
      for (const x of result.types) covered.add(x)
      assert.equal(result.stars, 3, `'${lesson.title}': 별 3개`)
      played++
    }
  }
  missing = [...wanted].filter((t) => !covered.has(t))
  assert.deepEqual(missing, [], `레슨 ${played}개로 모든 스텝 종류를 해 봤어요`)
  const state = await page.evaluate((k) => JSON.parse(localStorage.getItem(k)), STORAGE_KEY)
  assert.ok(state.xp > 0, 'XP를 받았어요')
  assertClean('레슨')
})

test('연습실: 명령을 치면 결과가 나오고, 새로 고침해도 남아 있어요', async () => {
  const { page } = app
  await app.goto('#/playground')
  const input = page.locator('.term-input').first()
  await input.waitFor()
  const run = async (line) => {
    await input.fill(line)
    await input.press('Enter')
  }
  const log = page.locator('.pg-term .tv-log')
  await run('mkdir 연기테스트')
  await run('cd 연기테스트')
  await run('pwd')
  await page.locator('.pg-term .tv-log', { hasText: '/Users/mina/연기테스트' }).waitFor({ timeout: 3000 })
  await run('echo 안녕 > 인사.txt')
  await run('cat 인사.txt')
  await page.locator('.pg-term .tv-out', { hasText: /^안녕$/ }).first().waitFor({ timeout: 3000 })
  await run('ㅣㄴ')
  assert.match(await log.innerText(), /command not found: ㅣㄴ/)
  assert.match(await log.innerText(), /ls/, '한/영 오타 풀이가 ls를 알려 줘요')

  // 진도 + 연습실가 새로 고침 뒤에도 남아 있어요
  await page.reload({ waitUntil: 'networkidle' })
  await input.waitFor()
  await run('ls ~/연기테스트')
  await page.locator('.pg-term .tv-log', { hasText: '인사.txt' }).waitFor({ timeout: 3000 })
  assertClean('연습실')
})

test('새로 고침해도 진도가 남아 있어요', async () => {
  const { page } = app
  await app.goto('#/')
  await page.locator('.hero-art').evaluate((img) => img.decode())
  await page.reload({ waitUntil: 'networkidle' })
  await page.locator('.view-map').waitFor()
  const first = UNITS[0].lessons[0]
  await openFirstUnit(page)
  assert.match(await linkFor(page, first).getAttribute('aria-label'), /끝냈어요, 별 3개/)
  assert.equal(await page.locator('.profile-nick').innerText(), NICK)
  // 배지 화면: 끝낸 유닛이 있으면 배지가 보여요
  await app.goto('#/badges')
  await page.locator('.view-badges').waitFor()
  await app.goto('#/review')
  await page.locator('.view-review').waitFor()
  assertClean('새로 고침')
})

test('보호자 페이지: 진도 코드 내보내기 → 처음부터 → 불러오기', async () => {
  const { page } = app
  await app.goto('#/parents')
  await page.locator('.view-parents').waitFor()
  await page.locator('.p-nav a[href="#/parents/progress"]').click()
  await page.getByRole('button', { name: /진도 코드 만들기/ }).click()
  const code = await page.locator('#export-code').inputValue()
  assert.ok(code.length > 20, '진도 코드가 나와요')

  await page.getByRole('button', { name: /처음부터 다시 하기/ }).click()
  await Promise.all([
    page.waitForEvent('load'),
    page.getByRole('button', { name: /모두 지울게요/ }).click(),
  ])
  await page.locator('.view-map').waitFor()
  await page.locator('.hero-art').evaluate((img) => img.decode())
  assert.equal(await page.locator('.profile-nick').textContent(), '')
  assert.equal(await page.evaluate(() => localStorage.getItem('learn-macbook.playground.v1')), null, '연습실 파일도 지워져요')

  // 첫 방문 상태여도 보호자 페이지는 열려요
  await app.goto('#/parents/progress')
  await page.locator('#import-code').fill(code)
  await page.getByRole('button', { name: /불러오기/ }).click()
  await page.locator('.profile-nick', { hasText: NICK }).waitFor()
  await app.goto('#/')
  await page.locator('.view-map').waitFor()
  await openFirstUnit(page)
  assert.match(await linkFor(page, UNITS[0].lessons[0]).getAttribute('aria-label'), /끝냈어요, 별 3개/)
  assertClean('보호자')
})
