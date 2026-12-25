// Capture one actual game frame for study.html. Keep the 3:2 viewport in
// sync with the optical registration code in src/study.js.
import { chromium } from 'playwright-core'
import sharp from 'sharp'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 960 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text())
  })
  await page.addInitScript(() => {
    window.requestAnimationFrame = () => 1
  })
  await page.goto(process.argv[2] || 'http://localhost:3000/?start=birds')
  await page.waitForFunction(() => document.querySelector('canvas').dataset.loaded, null, {
    polling: 300,
    timeout: 120000,
  })
  await page.addStyleTag({ content: 'canvas {transition:none!important}' })
  const data = await page.screenshot({ timeout: 120000 })
  assert.deepEqual(errors, [])
  await sharp(data).webp({ quality: 96 }).toFile('public/rookery.webp')
} finally {
  await browser.close()
}
