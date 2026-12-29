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
    if (window !== window.top) return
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
  // Construction must progress even if one painting is still in flight.
  const panel = Promise.withResolvers()
  await page.route('**/world/panel1.webp', async (route) => {
    await panel.promise
    await route.continue()
  })
  const request = page.waitForRequest('**/world/panel1.webp')
  try {
    await page.goto(url, { waitUntil: 'domcontentloaded' })
    await request
    // Sample both conditions on the same browser turn. Between separate
    // Playwright calls synchronous terrain generation can block the page.
    const partial = await page.waitForFunction(
      () => {
        if (!window.steps.includes(2)) return false
        return { loaded: document.querySelector('canvas').getAttribute('data-loaded') }
      },
      null,
      { polling: 100 }
    )
    assert.deepEqual(await partial.jsonValue(), { loaded: null })
    await partial.dispose()
  } finally {
    panel.resolve()
  }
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
  // Exercise the real world callback and a frame after every switch.
  // A navigation would discard both the canvas and the loaded world.
  const initial = await canvas.elementHandle()
  for (const mode of ['roam', 'still', 'posed', 'near']) {
    await page.keyboard.press('Tab')
    const chart = page.frameLocator('#walk-chart')
    await chart.locator('#motion input[value="' + mode + '"]').check()
    await page.waitForFunction((m) => document.querySelector('canvas').dataset.motion === m, mode, {
      polling: 100,
    })
    await page.keyboard.press('Tab')
    await page.locator('dialog').waitFor({ state: 'hidden' })
    await page.evaluate(() => window.advance())
    assert(await initial.evaluate((c) => c === document.querySelector('canvas') && !!c.dataset.loaded))
    assert.equal(await canvas.getAttribute('data-start'), 'world')
    assert.equal(new URL(page.url()).searchParams.get('motion'), mode)
  }
  assert.equal(sound.size, 5)
  assert.deepEqual(errors, [])
  console.log('High bank and five sound requests verified.')
} finally {
  await browser.close()
}
