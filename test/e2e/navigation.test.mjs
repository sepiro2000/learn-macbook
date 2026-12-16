import { test } from 'node:test'
import assert from 'node:assert/strict'
import { openApp, STORAGE_KEY } from './driver.mjs'

const saved = (page) => page.evaluate(key => JSON.parse(localStorage.getItem(key)), STORAGE_KEY)
const unlocked = { fresh: false, state: { version: 1, settings: { unlockAll: true, sound: false } } }

function scenario(name, options, run) {
  test(name, async (t) => {
    const app = await openApp(options)
    t.after(() => app.close())
    app.page.setDefaultTimeout(5000)
    await run(app.page, app)
    assert.deepEqual(app.problems, [])
  })
}

scenario('첫날 잠긴 유닛도 미리 보고 안전 레슨을 선택할 수 있어요', { width: 390 }, async (page, app) => {
  await app.goto()
  await page.getByRole('button', { name: '목록 보기', exact: true }).click()
  await page.reload()
  await page.locator('.course-grid.is-list').waitFor()
  await page.locator('.hero-art').evaluate(img => img.decode())
  await page.locator('.unit-card[data-unit="files"]').click()
  const panel = page.locator('.unit-panel[open]')
  assert.ok(await panel.locator('.lesson-link.is-locked').count() > 0)
  assert.equal(await panel.locator('a.lesson-link').count(), 0)
  await page.keyboard.press('Escape')
  await page.locator('.unit-card[data-unit="safety"]').click()
  const first = panel.locator('a.lesson-link').first()
  assert.match(await first.innerText(), /보호자와 함께/)
  await first.click()
  await page.locator('.btn-next').click()
  await page.locator('.player-top button').first().click()
  assert.equal(await page.locator('.hero-start').getAttribute('href'), '#/lesson/safe-1-password')
  assert.match(await page.locator('.hero-start').innerText(), /이어서/)
  await page.locator('.hero-art').evaluate(img => img.decode())
  await page.locator('.hero-start').click()
  assert.match(await page.locator('.pt-count').innerText(), /^2 /)
})

scenario('그림 확대와 오답 후 이어 하기, 복습에서 XP를 중복 지급하지 않아요', {}, async (page, app) => {
  await app.goto()
  await page.locator('.hero-start').click()
  await page.locator('.enlarge').click()
  const zoom = page.locator('.figure-panel[open]')
  await zoom.getByRole('button', { name: '그림 키우기' }).click()
  assert.match(await zoom.innerText(), /125%/)
  await page.keyboard.press('Escape')
  await page.locator('.story-art > svg').waitFor()
  const sound = page.locator('.player-top button[aria-label="효과음"]')
  await sound.click()
  assert.equal((await saved(page)).settings.sound, false)
  await page.locator('.btn-next').click()
  await page.locator('.btn-next').click()
  await page.locator('.ox-x').click()
  assert.equal((await saved(page)).answers['mac-1-tour#2'].firstTry, false)
  await page.reload()
  await page.locator('.ox-o').click()
  const state = await saved(page)
  assert.equal(state.xp, 5 + 5 + 4)
  assert.equal(state.answers['mac-1-tour#2'].box, 1)
  await page.locator('.player-top button').first().click()
  await page.locator('.review-card').click()
  await page.locator('.ox-o').click()
  assert.equal(await page.locator('.memory-pips .on').count(), 2)
  await page.locator('.review-actions button').click()
  await page.getByText('오늘의 복습을 마쳤어요').waitFor()
  const after = await saved(page)
  assert.ok(after.badges['sticker-review'])
  assert.equal(after.xp, state.xp)
})

scenario('보기 위치가 달라져도 단축키가 맞고, 나갔다 다시 들어와도 오답과 힌트를 확인해요', {
  fresh: false, state: { version: 1, answers: { 'mac-1-tour#5': { seen: 2, correct: 2, firstTry: true, box: 3 } } },
}, async (page, app) => {
  await app.goto('#/review')
  const choices = page.locator('.choice-text')
  await choices.first().waitFor()
  const first = await choices.allInnerTexts()
  const correct = first.findIndex(text => text.includes('Touch ID'))
  assert.ok(correct >= 0 && correct !== 2)
  await page.keyboard.press('3')
  await page.locator('.fb-bad').waitFor()
  assert.equal((await saved(page)).answers['mac-1-tour#5'].box, 1)
  await page.reload()
  await choices.first().waitFor()
  assert.deepEqual(await choices.allInnerTexts(), first)
  await page.keyboard.press(String(correct + 1))
  await page.locator('.fb-ok').waitFor()
  assert.equal((await saved(page)).answers['mac-1-tour#5'].box, 2)
  await page.reload()
  await choices.first().waitFor()
  assert.notEqual((await choices.allInnerTexts()).indexOf(first[correct]), correct)
})

scenario('설명에는 별명을 보여 주고, 낭독에는 교재 문장과 기기 음성을 먼저 사용해요', {
  fresh: false, state: { version: 1, profile: { nickname: '돌고래' }, settings: { unlockAll: true } },
}, async (page, app) => {
  await app.goto('#/lesson/paths-5-boss/1')
  assert.match(await page.locator('.story-body').innerText(), /돌고래/)
  const utterance = await page.evaluate(() => {
    const synth = window.speechSynthesis
    const voices = [
      { name: 'Yuna', lang: 'ko-KR', localService: false },
      { name: '기기 음성', lang: 'ko-KR', localService: true },
    ]
    let captured
    window.SpeechSynthesisUtterance = class extends EventTarget {
      constructor(text) { super(); this.text = text }
    }
    synth.getVoices = () => voices
    synth.speak = u => { captured = { text: u.text, name: u.voice.name } }
    document.querySelector('.read-btn').click()
    return captured
  })
  assert.equal(utterance.name, '기기 음성')
  assert.doesNotMatch(utterance.text, /돌고래|\{name\}/)
  assert.match(utterance.text, /탐험가/)
  await page.getByRole('button', { name: '그만 읽기' }).click()
  assert.ok(await page.getByRole('button', { name: '읽어 주기' }).isVisible())
})

scenario('서술형 복습에서는 첫 return으로 해설을 보고 두 번째 키로 마쳐요', {
  fresh: false, state: { version: 1, answers: { 'term1-2-pwd#2': { firstTry: false, box: 1 } } },
}, async (page, app) => {
  await app.goto('#/review')
  const input = page.locator('.quiz-text')
  await input.fill('/Users/me')
  await input.press('Enter')
  await page.locator('.fb-ok').waitFor()
  await input.press('Enter')
  await page.getByText('오늘의 복습을 마쳤어요').waitFor()
})

scenario('지도와 파일 경로를 함께 보고 처음 틀린 조각부터 고칠 수 있어요', { ...unlocked, width: 1280, height: 730 }, async (page, app) => {
  await app.goto('#/lesson/paths-5-boss/5')
  const preview = page.locator('.path-preview')
  const check = page.locator('.order-tools .btn-primary')
  const parts = ['/', 'Users/', 'me/', '보물섬/', '동굴/', '깊은곳/', '보물상자/', '금화.png']
  const pick = async (...indices) => {
    for (const index of indices) await page.getByRole('button', { name: parts[index], exact: true }).click()
  }
  await preview.waitFor()
  const button = await check.boundingBox()
  assert.ok(button.y + button.height < (await page.locator('.player-bottom').boundingBox()).y)
  await pick(0, 1, 2, 3, 5, 4, 6, 7)
  await check.click()
  assert.equal(await preview.locator('.is-wrong').innerText(), parts[5])
  await page.getByRole('button', { name: '틀린 곳부터 다시' }).click()
  assert.equal(await preview.innerText(), '/Users/me/보물섬/')
  await pick(4, 5, 6, 7)
  await check.click()
  assert.equal(await preview.innerText(), parts.join(''))
  assert.ok(await page.locator('.fb-ok').isVisible())
  assert.ok(await page.locator('.btn-next').isEnabled())
})

scenario('실제 맥에서 쓸 쓰기 명령과 체크리스트는 위치 확인 후에만 보여요', { ...unlocked, width: 668 }, async (page, app) => {
  for (const path of ['web-7-boss/8', 'term2-8-real/4']) {
    await app.goto('#/lesson/' + path)
    const confirm = page.locator('.location-check .check')
    const output = page.locator('.after-check')
    const questions = page.locator('.checklist')
    assert.ok(await output.isHidden() && await questions.isHidden())
    assert.ok(await page.locator('.btn-next').isDisabled())
    await confirm.click()
    assert.ok(await output.isVisible() && await questions.isVisible())
    assert.match(await output.innerText(), />>/)
    assert.equal(await page.locator('.copy-btn').count(), 0)
    await confirm.click()
    assert.ok(await output.isHidden() && await questions.isHidden())
  }
})

scenario('예문을 바꾸면 모형의 답이 달라지고 동점도 표현해요', unlocked, async (page, app) => {
  await app.goto('#/lesson/safe-5-ai/1')
  const range = page.getByRole('slider')
  const illustration = page.locator('.weather-lab svg title').first()
  assert.match(await illustration.textContent(), /하늘이 정말 맑아요/)
  await range.press('ArrowLeft')
  await range.press('ArrowLeft')
  assert.match(await illustration.textContent(), /동점/)
  await range.press('ArrowLeft')
  assert.match(await illustration.textContent(), /하늘이 정말 흐려요/)
  assert.match(await range.getAttribute('aria-valuetext'), /맑은 날 4개/)
})

scenario('저장이 꺼진 브라우저에서도 학습하고 진도 코드를 가져갈 수 있어요', {}, async (page, app) => {
  await page.addInitScript(() => Object.defineProperty(window, 'localStorage', { get: () => { throw new Error('storage disabled') } }))
  await app.goto()
  assert.match(await page.locator('.map-foot').innerText(), /저장되지 않아요/)
  await page.locator('.hero-start').click()
  await page.locator('.btn-next').click()
  await page.locator('.player-top button').first().click()
  await page.locator('.map-foot a').click()
  await page.getByRole('button', { name: '진도 코드 만들기' }).click()
  const code = await page.locator('#export-code').inputValue()
  assert.equal(JSON.parse(Buffer.from(code, 'base64').toString('utf8')).xp, 10)
})

// 정답 주입 없이 아이가 쓰는 버튼과 입력 창으로 확인한다.
scenario('0과 1을 바꾼 그림을 내 아이콘으로 저장하고 되돌려요', { ...unlocked, width: 700 }, async (page, app) => {
  await app.goto('#/lesson/comp-5-bits/3')
  const cells = page.locator('.bitmap-grid button')
  const save = page.locator('.bitmap-save')
  assert.equal(await cells.count(), 72)
  await page.getByRole('button', { name: '모두 비우기' }).click()
  assert.ok(await save.isDisabled())
  await cells.first().focus()
  await page.keyboard.press('ArrowRight')
  await page.keyboard.press('Space')
  assert.equal(await cells.nth(1).getAttribute('aria-pressed'), 'true')
  await cells.nth(17).click()
  await page.getByRole('button', { name: '실행 취소' }).click()
  assert.equal(await cells.nth(17).innerText(), '0')
  await save.click()
  const icon = (await saved(page)).profile.pixelIcon
  assert.equal(icon, '01' + '0'.repeat(70))
  await page.reload()
  await page.locator('.bitmap-save.is-saved').waitFor()
  assert.equal(await cells.nth(1).innerText(), '1')
  const path = await page.locator('.bitmap-preview path').getAttribute('d')
  await page.locator('.player-top button').first().click()
  assert.equal(await page.locator('.avatar .pixel-portrait path').getAttribute('d'), path)
  await page.locator('.profile-toggle').click()
  await page.getByRole('button', { name: '기본 아이콘으로 되돌리기' }).click()
  assert.equal((await saved(page)).profile.pixelIcon, null)
  await page.getByRole('button', { name: '내 그림 다시 쓰기' }).click()
  assert.equal((await saved(page)).profile.pixelIcon, icon)
})

scenario('로봇이 멈춘 뒤 블록을 고쳐서 실행하고 결과를 읽을 수 있어요', { ...unlocked, height: 700 }, async (page, app) => {
  await app.goto('#/lesson/algo-2-robot/3')
  const fits = (selector) => page.evaluate(s => {
    const rect = document.querySelector(s).getBoundingClientRect()
    return rect.top >= document.querySelector('.player-top').getBoundingClientRect().bottom &&
      rect.bottom <= document.querySelector('.player-bottom').getBoundingClientRect().top + 1
  }, selector)
  assert.ok(await fits('.rb-run'))
  const add = page.locator('.rb-pal', { hasText: '앞으로 가기' })
  const run = page.locator('.rb-run')
  await add.click()
  await run.click()
  await page.locator('.rb-feedback .fb-bad').waitFor()
  assert.ok(await page.locator('.btn-next').isDisabled())
  await page.locator('.rb-pal', { hasText: '왼쪽으로 돌기' }).click()
  await page.getByRole('button', { name: '2번 블록 위로 옮기기' }).click()
  assert.match(await page.locator('.rb-code .rb-row').first().innerText(), /왼쪽/)
  await page.getByRole('button', { name: '1번 블록 빼기' }).click()
  await add.click()
  await add.click()
  await run.click()
  await page.locator('.rb-feedback .fb-ok').waitFor()
  assert.ok(await fits('.rb-feedback'))
  assert.ok(await page.locator('.btn-next').isEnabled())
})

scenario('화면 키보드의 조합 키와 실제 키 입력을 모두 인식해요', { ...unlocked, height: 700 }, async (page, app) => {
  await app.goto('#/lesson/mac-3-keys/4')
  for (const code of ['MetaLeft', 'AltLeft', 'ControlLeft', 'Fn', 'Backspace', 'Enter']) {
    await page.locator(`.mk-key[data-code="${code}"]`).click()
  }
  assert.match(await page.locator('.tp-count').innerText(), /7 \/ 7/)
  await page.keyboard.press('Shift')
  await page.locator('.btn-next:enabled').waitFor()
  await app.goto('#/lesson/mac-7-shortcuts/5')
  const editor = page.locator('.kb-text')
  const original = await editor.inputValue()
  const key = await page.locator('.mk-key[data-code="MetaLeft"]').boundingBox()
  assert.ok(key.y + key.height <= (await page.locator('.player-bottom').boundingBox()).y)
  // Linux의 기본 편집 키는 Ctrl, macOS는 ⌘. 클립보드는 이 테스트의 새 브라우저에서만 쓴다.
  const shortcut = async (key) => editor.press('ControlOrMeta+' + key)
  const task = (n) => page.locator('.tp-count', { hasText: n + ' / 5' }).waitFor()
  await shortcut('a')
  await task(2)
  await shortcut('c')
  await editor.press('ArrowRight')
  await shortcut('v')
  await task(3)
  assert.equal(await editor.inputValue(), original + original)
  await shortcut('z')
  await task(4)
  await shortcut('a')
  await shortcut('x')
  await task(5)
  await shortcut('v')
  await page.locator('.btn-next:enabled').waitFor()
  assert.equal(await editor.inputValue(), original)
})

scenario('HTML을 직접 고치면 격리된 미리보기와 미션이 함께 바뀌어요', unlocked, async (page, app) => {
  await app.goto('#/lesson/web-4-html/5')
  const input = page.locator('.hp-ta')
  const preview = page.frameLocator('.hp-frame.is-front')
  await preview.getByText('안녕, 웹!').waitFor()
  const title = (await input.inputValue()).replace('안녕, 웹!', '내 첫 웹페이지')
  await input.fill(title)
  await preview.getByText('내 첫 웹페이지').waitFor()
  await page.locator('.tp-count', { hasText: '2 / 3' }).waitFor()
  const text = title + '<p>축구를 좋아해요.</p>'
  await input.fill(text)
  await preview.getByText('축구를 좋아해요.').waitFor()
  await page.locator('.tp-count', { hasText: '3 / 3' }).waitFor()
  await input.fill(text.replace('축구', '⚽ 축구'))
  await preview.getByText('⚽ 축구를 좋아해요.').waitFor()
  await page.locator('.btn-next:enabled').waitFor()
})

scenario('연습 주제와 이름을 바꾸거나 한 주제를 초기화해도 나머지 파일은 유지돼요', {}, async (page, app) => {
  await app.goto('#/playground')
  const entry = page.locator('.term-input')
  const run = async (line) => {
    await entry.fill(line)
    await entry.press('Enter')
  }
  const log = page.locator('.pg-term .tv-log')
  const rename = async (name) => {
    await app.goto('#/parents/settings')
    const user = page.locator('#set-user')
    await user.fill(name)
    await user.press('Enter')
    assert.equal((await saved(page)).profile.username, name)
    await app.goto('#/playground')
  }
  await run('mkdir math')
  await page.locator('.pg-preset', { hasText: '학교' }).click()
  await page.locator('.pg-try button').click()
  assert.equal(await entry.inputValue(), 'ls ~/Documents/학교')
  await entry.press('Enter')
  await run('mkdir reading')
  await page.locator('.pg-save button').click()
  await page.keyboard.press('Escape')
  await run('ls')
  assert.match(await log.innerText(), /reading/)
  await page.locator('.pg-save button').click()
  await page.locator('.reset-panel .btn-danger-solid').click()
  await run('ls')
  assert.doesNotMatch(await log.innerText(), /reading/)
  await page.locator('.pg-preset', { hasText: '홈 폴더' }).click()
  await run('ls')
  assert.match(await log.innerText(), /math/)
  await rename('star')
  await run('ls')
  assert.doesNotMatch(await log.innerText(), /math/)
  await run('mkdir moon')
  await rename('me')
  await run('ls')
  assert.match(await log.innerText(), /math/)
  assert.doesNotMatch(await log.innerText(), /moon/)
  await rename('star')
  await run('ls')
  assert.match(await log.innerText(), /moon/)
})
