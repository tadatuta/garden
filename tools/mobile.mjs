import { chromium, devices } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
await mkdir('research', { recursive: true })
try {
  const page = await browser.newPage({
    ...devices['Pixel 7'],
    viewport: { width: 393, height: 852 },
  })
  const errors = []
  const requests = new Set()
  page.on('request', (r) => requests.add(new URL(r.url()).pathname))
  page.on('pageerror', (err) => errors.push(err.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  // Advance a frame at a time for deterministic screenshots in software WebGL.
  await page.addInitScript(() => {
    let callback
    window.requestAnimationFrame = (fn) => {
      callback = fn
      return 1
    }
    window.advance = () => callback(performance.now() + 300)
  })
  await page.goto(process.argv[2] || 'http://localhost:3000/')
  await page.waitForFunction(() => document.querySelector('canvas').dataset.loaded, null, {
    polling: 200,
    timeout: 480000,
  })
  await page.addStyleTag({ content: 'canvas{transition:none!important}' })
  await page.screenshot({ path: 'research/portrait.png', timeout: 120000 })
  const cdp = await page.context().newCDPSession(page)
  const touch = (type, touchPoints) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints })
  await touch('touchStart', [
    { x: 80, y: 600, id: 1 },
    { x: 310, y: 550, id: 2 },
  ])
  await touch('touchMove', [
    { x: 80, y: 500, id: 1 },
    { x: 150, y: 560, id: 2 },
  ])
  await page.evaluate(() => window.advance())
  await touch('touchEnd', [])
  await page.screenshot({ path: 'research/turned.png', timeout: 120000 })
  assert([...requests].some((path) => path.endsWith('/world/phone/panel1.webp')))
  assert.deepEqual(errors, [])
  console.log('Mobile load, two concurrent touch gestures and release complete.')
} finally {
  await browser.close()
}
