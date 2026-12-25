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
  await page.goto(url)
  async function zone(name) {
    await page.waitForFunction(
      (expected) => document.querySelector('canvas').dataset.zone === expected,
      name,
      { timeout: 100000, polling: 150 }
    )
    console.log('Entered', name)
  }
  await zone('garden')
  await page.keyboard.down('ShiftLeft')
  for (const [key, name] of [
    ['a', 'eden'],
    ['d', 'garden'],
    ['d', 'hell'],
    ['a', 'garden'],
  ]) {
    await page.keyboard.down(key)
    await zone(name)
    await page.keyboard.up(key)
    await page.waitForFunction(() => +document.querySelector('#mist').style.opacity < 0.85, null, {
      timeout: 50000,
      polling: 200,
    })
  }
  await page.keyboard.up('ShiftLeft')
  assert.equal(sound.size, 4)
  assert.deepEqual(errors, [])
  console.log('Verified both round trips and all four audio requests.')
} finally {
  await browser.close()
}
