#!/usr/bin/env node
// 개발용 스크린샷 도구: 사이트를 띄우고 헤드리스 크롬으로 한 화면을 찍어요.
// 콘솔 오류와 CSP 위반도 함께 출력해서, 화면과 오류를 한 번에 확인할 수 있어요.
//
// 사용법:
//   node scripts/shot.mjs '#/' /tmp/map.png
//   node scripts/shot.mjs '#/lesson/files-1' /tmp/l.png --width 1280 --height 800
//   node scripts/shot.mjs '#/' /tmp/new.png --fresh            # 진도 없이(첫 방문 온보딩 화면)
//   node scripts/shot.mjs '#/' /tmp/all.png --unlock --full    # 모두 열기 + 전체 페이지
//   node scripts/shot.mjs '#/playground' /tmp/t.png --type 'ls' --type 'cd Desktop'   # 터미널에 입력
//   node scripts/shot.mjs '#/' /tmp/x.png --eval 'document.title'                      # 페이지에서 JS 평가
//
// 옵션: --width N  --height N  --full  --fresh  --unlock  --wait MS  --type LINE(여러 번)  --click SELECTOR(여러 번)
//       --eval JS  --dark (prefers-color-scheme: dark)  --state JSON(store 상태 덮어쓰기)
import { chromium } from 'playwright'
import { startServer } from './serve.mjs'

const args = process.argv.slice(2)
const hash = args[0] ?? '#/'
const out = args[1] ?? '/tmp/shot.png'
const opt = { width: 1280, height: 820, wait: 600, type: [], click: [] }
for (let i = 2; i < args.length; i++) {
  const a = args[i]
  if (a === '--width') opt.width = Number(args[++i])
  else if (a === '--height') opt.height = Number(args[++i])
  else if (a === '--wait') opt.wait = Number(args[++i])
  else if (a === '--type') opt.type.push(args[++i])
  else if (a === '--click') opt.click.push(args[++i])
  else if (a === '--eval') opt.eval = args[++i]
  else if (a === '--state') opt.state = args[++i]
  else if (a === '--full') opt.full = true
  else if (a === '--fresh') opt.fresh = true
  else if (a === '--unlock') opt.unlock = true
  else if (a === '--dark') opt.dark = true
}

const server = await startServer({ port: 0, quiet: true })
const base = `http://127.0.0.1:${server.address().port}/`
const browser = await chromium.launch()
const context = await browser.newContext({
  viewport: { width: opt.width, height: opt.height },
  deviceScaleFactor: 1,
  locale: 'ko-KR',
  colorScheme: opt.dark ? 'dark' : 'light',
})
const page = await context.newPage()
const problems = []
page.on('console', (m) => {
  if (m.type() === 'error' || m.type() === 'warning') problems.push(`[console.${m.type()}] ${m.text()}`)
})
page.on('pageerror', (e) => problems.push(`[pageerror] ${e.message}`))
page.on('requestfailed', (r) => problems.push(`[requestfailed] ${r.url()} ${r.failure()?.errorText}`))
page.on('response', (r) => {
  if (r.status() >= 400) problems.push(`[http ${r.status()}] ${r.url()}`)
})

if (!opt.fresh) {
  const state = opt.state
    ? opt.state
    : JSON.stringify({
        version: 1,
        profile: { nickname: '테스터', username: 'me', createdAt: 0 },
        xp: 0,
        lessons: {},
        answers: {},
        badges: {},
        settings: { sound: false, unlockAll: Boolean(opt.unlock), reducedMotion: true, speech: false },
        streak: { days: 0, lastDay: null },
      })
  await context.addInitScript((s) => {
    try {
      if (!localStorage.getItem('learn-macbook.v1')) localStorage.setItem('learn-macbook.v1', s)
    } catch {
      // sandbox iframe(불투명 출처)에는 localStorage가 없어요.
    }
  }, state)
}

await page.goto(base + hash, { waitUntil: 'networkidle' })
await page.waitForTimeout(opt.wait)
for (const sel of opt.click) {
  await page.click(sel)
  await page.waitForTimeout(250)
}
for (const line of opt.type) {
  const input = page.locator('.term-input').first()
  await input.click()
  await input.fill(line)
  await input.press('Enter')
  await page.waitForTimeout(250)
}
if (opt.eval) {
  // 문자열 식은 CDP로 바로 평가돼서 페이지 CSP(eval 금지)에 걸리지 않아요.
  const value = await page.evaluate(opt.eval).then(String, (e) => `eval error: ${e.message}`)
  console.log('eval =>', value)
}
await page.screenshot({ path: out, fullPage: Boolean(opt.full) })
console.log(`saved ${out} (${opt.width}x${opt.height}${opt.full ? ', full page' : ''})`)
if (problems.length) console.log('PROBLEMS:\n' + problems.join('\n'))
else console.log('no console errors')
await browser.close()
server.close()
