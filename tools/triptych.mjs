import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { views, closeUps } from '../src/world/map.js'

await mkdir('research', { recursive: true })
const capture = process.env.CAPTURE_STAGE
if (capture) assert.match(capture, /^\d+$/)
const prefix = capture ? 'a' + capture : 'walk'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const samples = []
  const names = process.argv.length > 3 ? process.argv.slice(3) : ['world', 'creation', 'circle', 'fire']
  for (const name of names) {
    const [start, view] = name.split('-')
    assert.ok(views[start] && (!view || closeUps[start]?.[view]))
    const url = new URL(process.argv[2] || 'http://localhost:3000/')
    url.search = new URLSearchParams(view ? { start, view } : { start })
    const page = await browser.newPage({ viewport: { width: 1024, height: 666 } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (m) => {
      if (m.type() === 'error') errors.push(m.text())
    })
    await page.addInitScript(() => {
      let advance
      window.requestAnimationFrame = (cb) => {
        advance = cb
        return 1
      }
      window.nextFrame = () => advance(performance.now() + 300)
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
      path: 'research/' + prefix + '-' + name + '.jpg',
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
    if (name === 'world') {
      const render = async () => {
        await page.evaluate(() => window.nextFrame())
        const screen = await page.screenshot({ type: 'jpeg', quality: 95, timeout: 90000 })
        const gray = await sharp(screen).resize(64, 42).greyscale().raw().toBuffer()
        return gray.reduce((sum, c, i) => sum + Math.abs(c - data[i]), 0) / gray.length
      }
      await page.keyboard.down('w')
      await page.keyboard.down('ArrowRight')
      const moved = await render()
      await page.keyboard.up('ArrowRight')
      await page.keyboard.up('w')
      await page.keyboard.press('Home')
      const returned = await render()
      assert.ok(moved > 10 && returned < moved * 0.67, 'Walk, turn and reset: ' + moved + ' ' + returned)
      assert.deepEqual(errors, [])
      console.log('walk and Home ok')
    }
    samples.push(data)
    console.log(name, 'ok')
    await page.close()
  }
} finally {
  await browser.close()
}
