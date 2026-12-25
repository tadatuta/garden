import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
const url = process.argv[2] || 'http://localhost:3000/'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
await mkdir('research', { recursive: true })
try {
  const page = await browser.newPage({ viewport: { width: 576, height: 360 } })
  const errors = [],
    sound = new Set()
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  page.on('response', (r) => {
    if (r.url().endsWith('.mp3') && r.ok()) sound.add(r.url())
  })
  // Keep software WebGL from queuing costly frames ahead of keyboard input.
  await page.addInitScript(() => {
    let tick
    window.requestAnimationFrame = (fn) => {
      tick = fn
      return 1
    }
    window.advance = () => tick(performance.now() + 300)
  })
  await page.goto(url)
  await page.waitForFunction(() => document.querySelector('canvas').dataset.loaded, null, {
    timeout: 180000,
    polling: 200,
  })
  const canvas = page.locator('canvas')
  assert.equal(await canvas.getAttribute('data-start'), 'world')
  assert.equal(await canvas.getAttribute('data-zone'), 'world')
  await page.keyboard.down('w')
  await page.waitForFunction(
    () => performance.getEntriesByType('resource').filter((e) => e.name.endsWith('.mp3')).length === 4,
    null,
    { timeout: 90000, polling: 200 }
  )
  await page.evaluate(() => window.advance())
  await page.keyboard.up('w')
  await page.keyboard.press('Home')
  await page.evaluate(() => window.advance())
  await page.waitForFunction(() => document.querySelector('canvas').dataset.start === 'world', null, {
    polling: 200,
    timeout: 60000,
  })
  assert.equal(sound.size, 4)
  assert.deepEqual(errors, [])
  console.log('High bank and four sound requests verified.')
} finally {
  await browser.close()
}
