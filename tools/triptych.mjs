import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { views } from '../src/world/map.js'

await mkdir('research', { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const samples = []
  const names = process.argv.length > 3 ? process.argv.slice(3) : ['world', 'creation', 'circle', 'fire']
  for (const name of names) {
    assert.ok(views[name])
    const url = new URL(process.argv[2] || 'http://localhost:3000/')
    url.search = new URLSearchParams({ start: name })
    const page = await browser.newPage({ viewport: { width: 1024, height: 666 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await page.addInitScript(() => {
      window.requestAnimationFrame = () => 1
    })
    await page.goto(url.href)
    await page.waitForFunction(() => document.querySelector('canvas')?.dataset.loaded, null, {
      timeout: 180000,
      polling: 250,
    })
    await page.addStyleTag({ content: 'canvas{transition:none!important}' })
    const frame = await page.screenshot({
      type: 'jpeg',
      quality: 95,
      path: 'research/walk-' + name + '.jpg',
      timeout: 90000,
    })
    assert.equal(await page.locator('canvas').getAttribute('data-zone'), 'world')
    assert.deepEqual(errors, [])
    const data = await sharp(frame).resize(64, 42).greyscale().raw().toBuffer()
    assert.ok(Math.max(...data) - Math.min(...data) > 97, name)
    for (const prev of samples) {
      const delta = data.reduce((s, v, i) => s + Math.abs(v - prev[i]), 0) / data.length
      assert.ok(delta > 14, 'Duplicate camera ' + name)
    }
    samples.push(data)
    console.log(name, 'ok')
    await page.close()
  }
} finally {
  await browser.close()
}
