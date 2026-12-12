import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { mkdirSync } from 'node:fs'

const url = process.env.ROOM_URL || 'http://localhost:5198/'
const browser = await chromium.launch({ args: ['--enable-unsafe-swiftshader'] })
const errors = []
mkdirSync('test-results', { recursive: true })
async function check(width, height, mobile = false) {
  const page = await browser.newPage({ viewport: { width, height }, isMobile: mobile, hasTouch: mobile })
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(`${r.status()} ${r.url()}`)
  })
  const screen = async (name) =>
    page.screenshot({ path: `test-results/${width}-${name}.png`, timeout: 60000 })
  const btn = (name) => page.getByRole('button', { name, exact: true })
  const click = async (name) => (mobile ? btn(name).tap() : btn(name).click())
  const dialog = page.getByRole('dialog')
  const heading = page.locator('dialog h1')
  const wait = () => page.waitForSelector('canvas[data-moving="false"]')
  const pixels = () =>
    page.evaluate(
      () =>
        new Promise((resolve) =>
          requestAnimationFrame(() => {
            const copy = document.createElement('canvas')
            copy.width = 128
            copy.height = 80
            const c = copy.getContext('2d')
            c.drawImage(document.querySelector('canvas'), 0, 0, 128, 80)
            const d = c.getImageData(0, 0, 128, 80).data
            resolve(
              Array.from({ length: 128 * 80 }, (_, i) =>
                Math.floor((d[i * 4] + d[i * 4 + 1] + d[i * 4 + 2]) / 3),
              ),
            )
          }),
        ),
    )
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 60000 })
  await btn('门口').waitFor({ timeout: 60000 })
  const a = await pixels()
  assert(Math.max(...a) - Math.min(...a) > 90, 'blank canvas')
  await screen('room')
  const b = await pixels(),
    changes = b.filter((v, i) => Math.abs(v - a[i]) > 2).length
  console.log(width, `range ${Math.min(...a)} … ${Math.max(...a)}, ${changes} moving pixels`)
  assert(changes > 0, 'image is static')
  if (!mobile) {
    await page.mouse.click(1094, 479)
    await dialog.waitFor({ timeout: 10000 })
    assert.equal(await heading.textContent(), '长安行')
    await screen('projects')
    await click('下一项')
    assert.equal(await heading.textContent(), '开发工作台')
    await page.keyboard.press('Escape')
    await dialog.waitFor({ state: 'hidden' })
    await wait()
    await page.mouse.click(842, 354)
    await dialog.waitFor({ timeout: 10000 })
    assert.equal(await heading.textContent(), '星环竞速')
    await page.keyboard.press('ArrowRight')
    assert.equal(await heading.textContent(), '风暴归航')
    await click('返回房间')
    await wait()
    await page.mouse.click(122, 115)
    await dialog.waitFor({ timeout: 10000 })
    assert.equal(await heading.textContent(), 'Three.js')
    await click('上一项')
    assert.equal(await heading.textContent(), 'Web Audio')
    await click('返回房间')
    await click('打开声音')
    await click('静音')
    await click('房间目录')
    await click('盆景下的纸条')
    await dialog.waitFor()
    await page.getByLabel('车次').fill('000')
    await click('验票')
    await page.getByRole('alert').waitFor()
    await page.getByLabel('车次').fill('884')
    await click('验票')
    await page.getByText('验票通过').waitFor()
    await click('返回房间')
    await click('静音')
    await click('关于 Awaity')
    await dialog.waitFor()
    assert.equal(await heading.textContent(), 'Awaity')
    await click('返回房间')
    await wait()
    await page.mouse.move(675, 412)
    await page.mouse.down()
    await page.mouse.move(850, 465, { steps: 3 })
    await page.mouse.up()
    await page.waitForTimeout(420)
    const moved = await pixels()
    assert(moved.filter((x, i) => Math.abs(x - b[i]) > 15).length > 1500)
  } else {
    await click('书桌')
    await wait()
    await screen('desk')
    await page.touchscreen.tap(271, 427)
    await dialog.waitFor({ timeout: 10000 })
    assert.equal(await heading.textContent(), '长安行')
    await screen('projects')
    await click('返回房间')
    await click('书架')
    await wait()
    await screen('shelf')
    await click('房间目录')
    await click('夜间电台')
    await dialog.waitFor()
    await click('播放')
    await click('暂停')
    await click('返回房间')
    await click('房间目录')
    await click('游戏卡带')
    await dialog.waitFor()
    await click('下一项')
    assert.equal(await heading.textContent(), '风暴归航')
    await screen('games')
    assert(await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth))
  }
  await page.close()
  console.log(`Passed ${width}x${height}`)
}
try {
  await check(1280, 720)
  await check(390, 844, true)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
