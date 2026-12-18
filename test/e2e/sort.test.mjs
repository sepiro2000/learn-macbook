import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openApp } from './driver.mjs'

async function openSort(t, width = 1280, height = 820) {
  const app = await openApp({ fresh: false, width, height, state: { version: 1, settings: { unlockAll: true, sound: false } } })
  t.after(async () => {
    await app.close()
    assert.deepEqual(app.problems, [])
  })
  app.page.setDefaultTimeout(4000)
  await app.goto('#/lesson/mac-1-tour/7')
  return app.page
}

const card = (page, label) => page.locator('.sort-pool .sort-item').filter({ hasText: label })
const bucket = (page, id) => page.locator(`.bucket[data-bucket="${id}"]`)

async function grab(page, label, fx = .5, fy = .5) {
  const b = await card(page, label).boundingBox()
  await page.mouse.move(b.x + fx * b.width, b.y + fy * b.height)
  await page.mouse.down()
}

async function hover(page, id, x, y) {
  await page.mouse.move(x, y, { steps: 4 })
  assert.equal(await page.locator('.bucket.is-over').getAttribute('data-bucket'), id)
}

async function assertIdle(page) {
  assert.equal(await page.locator('.sort-ghost, .step-sort.is-dragging, .sort-item.is-dragging, .bucket.is-over').count(), 0)
  assert.equal(await page.locator('.sort-item[aria-pressed="true"]').count(), 0)
}

test('부품마다 하는 일에서 카드 끝을 잡고 경계에 놓아도 강조된 칸에 한 번씩 들어가요', async t => {
  const page = await openSort(t, 1280, 640)
  const footer = await page.locator('.player-bottom').boundingBox()
  const moves = [
    ['키보드', 'in', .06, .5, b => [b.x - 11, b.y + 60]],
    ['트랙패드', 'in', .5, .16, b => [b.x + 100, b.y - 9]],
    ['카메라', 'in', .94, .5, b => [b.x + b.width + 8, b.y + 50]],
    ['Touch ID', 'in', .5, .5, b => [b.x + 100, b.y + b.height - 1]],
    ['화면', 'out', .5, .5, b => [b.x + 40, b.y + 26]],
    ['스피커', 'out', .5, .5, b => [b.x + 45, b.y + 70]],
    ['충전 단자', 'port', .5, .5, b => [b.x + 75, b.y + 30]],
    ['USB-C 단자', 'port', .5, .5, b => [b.x + b.width - 30, b.y + 25]],
  ]
  for (const [index, [label, id, fx, fy, position]] of moves.entries()) {
    assert.equal(await page.locator('.btn-next').isDisabled(), true)
    const box = await bucket(page, id).boundingBox()
    assert.ok(box.y + box.height <= footer.y + 1, '분류 칸을 끝까지 볼 수 있어야 해요')
    await grab(page, label, fx, fy)
    await hover(page, id, ...position(box))
    await page.mouse.up()
    await assertIdle(page)
    assert.equal(await bucket(page, id).locator('.bucket-chip').filter({ hasText: label }).count(), 1)
    assert.equal(await page.locator('.bucket-chip').count(), index + 1)
  }
  assert.deepEqual(await page.locator('.bucket-count').allTextContents(), ['4/4', '2/2', '2/2'])
  assert.equal(await page.locator('.btn-next').isEnabled(), true)
})

test('빈 곳과 다른 칸을 구분하고, 중단된 드래그 뒤에도 클릭과 키보드를 쓸 수 있어요', async t => {
  const page = await openSort(t)
  const input = await bucket(page, 'in').boundingBox()
  const out = await bucket(page, 'out').boundingBox()
  await grab(page, '키보드')
  await page.mouse.move(input.x + 100, input.y - 47)
  await page.mouse.up()
  assert.match(await page.locator('.sort-feedback').innerText(), /분류 칸/)
  await assertIdle(page)

  // 포인터가 다른 칸에 확실히 들어가면 카드 중심보다 우선해요.
  await grab(page, '키보드', .94)
  await hover(page, 'out', out.x + 5, out.y + 60)
  await page.mouse.up()
  assert.match(await page.locator('.sort-feedback').innerText(), /출력에 들어가지 않아요/)
  assert.match(await page.locator('.coach-bubble').innerText(), /다른 곳/)
  await assertIdle(page)

  for (const reason of ['escape', 'capture', 'blur']) {
    await grab(page, '키보드')
    await hover(page, 'in', input.x + 90, input.y + 60)
    if (reason === 'escape') await page.keyboard.press('Escape')
    if (reason === 'capture') {
      await card(page, '키보드').evaluate(el => el.releasePointerCapture(1))
      await page.mouse.move(input.x + 91, input.y + 60)
    }
    if (reason === 'blur') await page.evaluate(() => window.dispatchEvent(new Event('blur')))
    await page.mouse.up()
    await assertIdle(page)
    assert.equal(await page.locator('.bucket-chip').count(), 0)
  }

  await card(page, '키보드').click()
  await bucket(page, 'in').click()
  assert.equal(await page.locator('.coach-bubble').innerText(), '')
  await card(page, '스피커').press('Space')
  await bucket(page, 'out').press('Enter')
  assert.deepEqual(await page.locator('.bucket-count').allTextContents(), ['1/4', '1/2', '0/2'])
})

test('짧은 드래그에서 이동 이벤트가 생략되거나 포인터 캡처가 실패해도 놓을 수 있어요', async t => {
  const page = await openSort(t)
  const input = await bucket(page, 'in').boundingBox()
  await grab(page, '키보드')
  await page.evaluate(() => window.addEventListener('pointermove', e => e.stopImmediatePropagation(), { capture: true, once: true }))
  await page.mouse.move(input.x + 100, input.y + 60)
  await page.mouse.up()
  await assertIdle(page)
  assert.equal(await bucket(page, 'in').locator('.bucket-count').innerText(), '1/4')

  await card(page, '카메라').evaluate(el => { el.setPointerCapture = () => { throw new Error('capture unavailable') } })
  await grab(page, '카메라')
  await hover(page, 'in', input.x + 120, input.y + 65)
  await page.mouse.up()
  await assertIdle(page)
  assert.equal(await bucket(page, 'in').locator('.bucket-count').innerText(), '2/4')
})

test('좁은 창에서 손가락으로 가장자리까지 끌면 아래에 가려진 단자 칸에도 넣을 수 있어요', async t => {
  const page = await openSort(t, 390, 844)
  const cdp = await page.context().newCDPSession(page)
  await cdp.send('Emulation.setTouchEmulationEnabled', { enabled: true })
  const touch = (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: x == null ? [] : [{ x, y, id: 1 }] })
  const source = await card(page, '충전 단자').boundingBox()
  const port = bucket(page, 'port')
  const footer = await page.locator('.player-bottom').boundingBox()
  assert.ok((await port.boundingBox()).y > footer.y)
  const grabCard = () => touch('touchStart', source.x + source.width / 2, source.y + source.height / 2)
  await grabCard()
  await touch('touchMove', 190, footer.y - 60)
  await touch('touchCancel')
  await assertIdle(page)
  assert.equal(await page.locator('.bucket-chip').count(), 0)

  await grabCard()
  await touch('touchMove', 190, footer.y - 12)
  await page.waitForFunction(y => document.querySelector('.sort-buckets').getBoundingClientRect().bottom <= y, footer.y)
  const box = await port.boundingBox()
  await touch('touchMove', box.x + 100, box.y + 40)
  assert.equal(await page.locator('.bucket.is-over').getAttribute('data-bucket'), 'port')
  await touch('touchEnd')
  await assertIdle(page)
  assert.equal(await port.locator('.bucket-count').innerText(), '1/2')
})
