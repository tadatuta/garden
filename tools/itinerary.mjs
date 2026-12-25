// Inspect a production build without regenerating the world at each stop.
// Freeze the simulation between shots, but use the actual chart to travel.
import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import sharp from 'sharp'
import { views, closeUps } from '../src/world/map.js'
const url = new URL(process.argv[2] || 'http://localhost:3000/')
const names = process.argv.length > 3 ? process.argv.slice(3) : Object.keys(views)
const directory = 'research/tour' + (process.env.CAPTURE_STAGE ?? '')
await mkdir(directory, { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const [start, view] = names[0].split('-')
  url.search = new URLSearchParams(view ? { start, view } : { start })
  const page = await browser.newPage({ viewport: { width: 800, height: 520 } })
  page.setDefaultTimeout(180000)
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') {
      console.log(m.text().slice(0, 900))
      errors.push(m.text().slice(0, 900))
    }
  })
  await page.addInitScript(() => {
    let cb,
      now = 0
    window.requestAnimationFrame = (f) => {
      cb = f
      return 1
    }
    window.frame = () => cb((now = (now || performance.now()) + 200))
  })
  await page.goto(url.href)
  await page.locator('canvas[data-loaded]').waitFor({ state: 'attached', timeout: 420000 })
  await page.addStyleTag({
    content: 'canvas{transition:none!important} #arrival{display:none!important}',
  })
  const previews = []
  for (const name of names) {
    const [key, angle] = name.split('-')
    assert(views[key] && (!angle || closeUps[key]?.[angle]))
    if (previews.length) {
      await page.keyboard.press('Tab')
      const area = angle ? '#close' : '#scenes'
      const selector =
        key === 'world'
          ? 'header .enter'
          : area + ' a[href*="start=' + key + '"]' + (angle ? '[href*="view=' + angle + '"]' : '')
      await page
        .frameLocator('iframe')
        .locator(selector)
        .first()
        .evaluate((a) => a.click())
      await page.locator('dialog').waitFor({ state: 'hidden' })
      await page.waitForFunction(
        () => document.activeElement === document.querySelector('canvas'),
        null,
        { polling: 150 }
      )
      await page.evaluate(() => window.frame())
    }
    assert.equal(await page.locator('canvas').getAttribute('data-start'), key)
    assert.equal(new URL(page.url()).searchParams.get('view'), angle ?? null)
    const frame = await page.screenshot({
      type: 'jpeg',
      quality: 94,
      path: directory + '/' + name + '.jpg',
    })
    assert.deepEqual(errors, [])
    const data = await sharp(frame).resize(64, 42).greyscale().raw().toBuffer()
    const range = Math.max(...data) - Math.min(...data)
    assert.ok(range > 70, name + ' low contrast ' + range)
    previews.push({
      input: await sharp(frame).resize(320, 208).toBuffer(),
      left: 320 * (previews.length % 4),
      top: 208 * Math.floor(previews.length / 4),
    })
    console.log(name, range)
  }
  await sharp({
    create: { width: 1280, height: 208 * Math.ceil(names.length / 4), channels: 3, background: 'black' },
  })
    .composite(previews)
    .jpeg({ quality: 94 })
    .toFile(directory + '/proof.jpg')
} finally {
  await browser.close()
}
