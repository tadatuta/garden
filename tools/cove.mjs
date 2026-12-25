import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import sharp from 'sharp'
await mkdir('research', { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 820, height: 548 } })
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  page.on('console', (message) => {
    if (message.type() === 'error') errors.push(message.text())
  })
  await page.addInitScript(() => {
    let callback, at
    window.requestAnimationFrame = (fn) => {
      callback = fn
      return 1
    }
    window.tickScene = () => {
      at = (at ?? performance.now()) + 250
      callback(at)
    }
  })
  await page.goto(process.argv[2] || 'http://localhost:3000/?start=birds')
  await page.waitForFunction(() => document.querySelector('canvas').dataset.loaded, null, {
    polling: 250,
    timeout: 100000,
  })
  await page.addStyleTag({ content: 'canvas{transition:none!important}' })
  const frame = async (name) => {
    const data = await page.screenshot({ path: 'research/' + name + '.png', timeout: 90000 })
    console.log(name)
    return sharp(data).resize(82, 54).removeAlpha().raw().toBuffer()
  }
  const tick = async (n = 1) => {
    for (let i = 0; i < n; i++) await page.evaluate(() => window.tickScene())
  }
  const initial = await frame('birds-start')
  await page.keyboard.down('d')
  await tick(2)
  await page.keyboard.up('d')
  await page.keyboard.down('w')
  await tick(5)
  await page.keyboard.up('w')
  await page.mouse.move(426, 262)
  await page.mouse.down()
  await page.mouse.move(292, 230)
  await page.mouse.up()
  await tick(4)
  const after = await frame('birds-close')
  await page.keyboard.press('Home')
  await tick(3)
  const returned = await frame('birds-return')
  const difference = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length
  const changed = difference(initial, after),
    reset = difference(initial, returned)
  console.log('Mean RGB deltas', changed, reset)
  assert.ok(changed > 15 && reset < 9)
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
