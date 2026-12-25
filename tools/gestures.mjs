import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'

// Isolate the real input and embedded map from the expensive renderer.
// Test the complete renderer separately via tools/controls.mjs.
await mkdir('research', { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/chromium' })
try {
  const page = await browser.newPage({
    viewport: { width: 568, height: 320 },
    hasTouch: true,
    isMobile: true,
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.setDefaultTimeout(80000)
  await page.route('**/game-*.js', (r) =>
    r.fulfill({
      contentType: 'application/javascript',
      body: `
   export async function game(canvas,input){
      input.bind({turn(){},keys:window.keys=new Set(),stick:{x:0,y:0},clear(){}})
      input.onVisit(data=>window.visit=data)
      document.querySelector('progress').value=11
      window.ready=true
   }
 `,
    })
  )
  await page.goto(new URL('?start=music', process.argv[2] || 'http://localhost:3000/').href)
  await page.waitForFunction(() => window.ready)
  await page.evaluate(() => document.fonts.ready)
  assert.equal(await page.locator('#arrival strong').innerText(), 'Музыкальный ад')
  await page.screenshot({ path: 'research/arrival-mobile.jpg', quality: 93 })
  await page.evaluate(() => (document.querySelector('canvas').dataset.loaded = 'true'))
  const dialog = page.locator('dialog')
  const session = await page.context().newCDPSession(page)
  const gesture = (type, ...touchPoints) =>
    session.send('Input.dispatchTouchEvent', { type, touchPoints })
  // Dispatch one physical pixel per motion. Use the page clock so CPU
  // contention cannot lengthen the initial hold before the first move.
  await page.clock.install({ time: new Date('2025-01-01T00:00:00Z') })
  await page.clock.pauseAt(new Date('2025-01-01T00:01:00Z'))
  await gesture('touchStart', { x: 410, y: 178, id: 1 })
  for (let i = 1; i <= 24; i++) {
    await gesture('touchMove', { x: 410 - i, y: 178, id: 1 })
    await page.clock.runFor(29)
  }
  await gesture('touchEnd')
  assert(!(await dialog.isVisible()), 'slow drag opened the menu')
  await page.clock.resume()
  await gesture('touchStart', { x: 410, y: 178, id: 2 })
  await dialog.waitFor({ state: 'visible' })
  await gesture('touchEnd')
  assert(await dialog.evaluate((d) => d.scrollHeight <= d.clientHeight + 1))
  await page.screenshot({ path: 'research/menu-mobile.jpg', quality: 90 })
  await dialog.locator('button[data-do=map]').click()
  await page.frameLocator('iframe').locator('#painting a').first().waitFor()
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('ArrowDown')
  await page.keyboard.press('Enter')
  await page.waitForFunction(() => window.visit)
  assert.equal(await page.evaluate(() => window.visit.start), 'horizon')
  assert(!(await dialog.isVisible()))
  const checkFocus = async () => {
    await page.waitForFunction(() => document.activeElement === document.querySelector('canvas'))
    await page.keyboard.down('w')
    assert(await page.evaluate(() => window.keys.has('KeyW')))
    await page.keyboard.up('w')
  }
  await checkFocus()
  for (const key of ['Tab', 'Escape']) {
    await page.keyboard.press('Tab')
    await dialog.waitFor({ state: 'visible' })
    await page.keyboard.press('ArrowDown')
    await page.keyboard.press(key)
    await dialog.waitFor({ state: 'hidden' })
    await checkFocus()
  }
  assert.deepEqual(errors, [])
  console.log('Loading, slow drag, hold, landscape layout, embedded map, arrows and Enter OK')
} finally {
  await browser.close()
}
