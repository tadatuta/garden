// Exercise the production entry with a manual frame clock. Keep the
// camera in motion for a separate step to catch accidental UI pauses.
import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import sharp from 'sharp'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width: 380, height: 260 } })
  p.setDefaultTimeout(300000)
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.log(m.text().slice(0, 500))
    }
  })
  await p.addInitScript(() => {
    let callback,
      t = 0
    window.requestAnimationFrame = (fn) => {
      callback = fn
      return 1
    }
    window.step = () => callback((t = (t || performance.now()) + 220))
  })
  const url = new URL(process.argv[2] || 'http://localhost:3000/')
  if (!url.searchParams.has('start')) url.searchParams.set('start', 'circle')
  url.searchParams.set('motion', 'still')
  await p.goto(url.href)
  await p.locator('canvas[data-loaded]').waitFor({ state: 'attached', timeout: 480000 })
  await p.addStyleTag({ content: 'canvas{transition:none!important}#arrival{display:none!important}' })
  const mode = () => p.locator('canvas').getAttribute('data-motion')
  const shot = async () =>
    sharp(await p.screenshot())
      .greyscale()
      .raw()
      .toBuffer()
  const advance = () => p.evaluate(() => window.step())
  const difference = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / a.length
  assert.equal(await p.locator('canvas').getAttribute('data-start'), url.searchParams.get('start'))
  assert.equal(await mode(), 'still')
  // Allow the Rapier capsule to land and the eye to reach its standing height.
  console.log('loaded')
  await advance()
  await advance()
  const a = await shot()
  await advance()
  const frozen = difference(a, await shot())
  console.log('standing', frozen)
  assert(frozen < 0.004, 'moving tableau ' + frozen)
  await p.keyboard.press('p')
  await advance()
  assert.equal(await mode(), 'near')
  const b = await shot()
  const active = difference(a, b)
  assert(active > 0.1, 'stalled ' + active)
  await p.keyboard.press('p')
  await advance()
  const paused = difference(b, await shot())
  console.log({ paused, active })
  assert.equal(await mode(), 'still')
  assert(paused < 0.004)
  await p.keyboard.down('ArrowRight')
  await advance()
  await p.keyboard.up('ArrowRight')
  const moved = difference(b, await shot())
  assert(moved > 8)
  assert.deepEqual(errors, [])
  console.log({ frozen, active, moved })
} finally {
  await browser.close()
}
