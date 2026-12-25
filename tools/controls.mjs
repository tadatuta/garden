import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 680, height: 452 }, hasTouch: true })
  page.setDefaultTimeout(90000)
  const error = []
  page.on('pageerror', (err) => error.push(err.message))
  page.on('console', (m) => {
    if (m.type() === 'error') error.push(m.text().slice(0, 1100))
  })
  await page.addInitScript(() => {
    let cb,
      now = 0
    window.requestAnimationFrame = (f) => {
      cb = f
      return 1
    }
    window.frame = () => cb((now = (now || performance.now()) + 200))
  })
  await page.goto(new URL('?start=egg', process.argv[2] || 'http://localhost:3000/').href)
  await page.locator('canvas[data-loaded]').waitFor({ state: 'attached', timeout: 420000 })
  assert.deepEqual(error, [])
  await page.addStyleTag({ content: 'canvas{transition:none!important}' })
  const shot = (name) =>
    page.screenshot({
      path: 'research/control-' + name + '.jpg',
      type: 'jpeg',
      quality: 94,
      timeout: 180000,
    })
  await shot('egg')
  await page.keyboard.press('Tab')
  const dialog = page.locator('dialog')
  assert(await dialog.isVisible())
  await page
    .frameLocator('iframe')
    .locator('#painting a')
    .first()
    .waitFor({ state: 'attached', timeout: 30000 })
  await page.keyboard.press('Tab')
  assert(!(await dialog.isVisible()))
  const touch = await page.context().newCDPSession(page)
  await touch.send('Input.dispatchTouchEvent', {
    type: 'touchStart',
    touchPoints: [{ x: 560, y: 283, id: 1 }],
  })
  await dialog.waitFor({ state: 'visible' })
  await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await page.locator('button[data-do="fly"]').evaluate((b) => b.click())
  await page.keyboard.down('Space')
  await page.evaluate(() => window.frame())
  await page.keyboard.up('Space')
  await shot('lift')
  await page.keyboard.press('Home')
  await page.evaluate(() => window.frame())
  await shot('home')
  const visit = async (selector, expected) => {
    await page.keyboard.press('Tab')
    const link = page.frameLocator('iframe').locator(selector)
    await link.click({ timeout: 45000 })
    await dialog.waitFor({ state: 'hidden', timeout: 30000 })
    await page.waitForFunction(() => document.activeElement === document.querySelector('canvas'), null, {
      polling: 200,
    })
    assert.equal(await page.locator('canvas').getAttribute('data-start'), expected)
    assert.equal(new URL(page.url()).searchParams.get('start'), expected)
    await page.evaluate(() => window.frame())
    await shot(expected)
    console.log('Arrived at', expected)
  }
  await page.evaluate(() => {
    window.sameScene = document.querySelector('canvas')
  })
  await visit('#scenes a[href*="start=music"]', 'music')
  await visit('#close a[href*="view=owl"]', 'source')
  assert.equal(new URL(page.url()).searchParams.get('view'), 'owl')
  assert(await page.evaluate(() => window.sameScene === document.querySelector('canvas')))
  assert.deepEqual(error, [])
  console.log('Egg, map and return, touch flight, climb Home and two in-place trips verified')
} finally {
  await browser.close()
}
