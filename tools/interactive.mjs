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
  await page.addInitScript(() => {
    window.steps = []
    new MutationObserver((changes) => {
      for (const ch of changes) if (ch.target.tagName === 'PROGRESS') window.steps.push(ch.target.value)
    }).observe(document, { attributes: true, subtree: true, attributeFilter: ['value'] })
  })
  await page.goto(url)
  await page.waitForFunction(() => document.querySelector('canvas').dataset.loaded, null, {
    timeout: 480000,
    polling: 200,
  })
  console.log('Built world', await page.evaluate(() => performance.now() / 1000))
  const steps = await page.evaluate(() => window.steps)
  assert.deepEqual(
    steps,
    Array.from({ length: 18 }, (_, i) => i + 1)
  )
  await page.waitForFunction(
    () => getComputedStyle(document.querySelector('#arrival')).visibility === 'hidden',
    null,
    { polling: 100 }
  )
  const canvas = page.locator('canvas')
  assert.equal(await canvas.getAttribute('data-start'), 'world')
  assert.equal(await canvas.getAttribute('data-zone'), 'world')
  await page.keyboard.down('w')
  await page.waitForFunction(
    () => performance.getEntriesByType('resource').filter((e) => e.name.endsWith('.mp3')).length === 5,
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
  assert.equal(sound.size, 5)
  assert.deepEqual(errors, [])
  console.log('High bank and five sound requests verified.')
} finally {
  await browser.close()
}
