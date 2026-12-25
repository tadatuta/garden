import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { glimpses } from '../src/cove/register.js'
await mkdir('research', { recursive: true })
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  for (const [width, height] of [
    [1230, 810],
    [390, 842],
    [844, 390],
  ]) {
    const page = await browser.newPage({ viewport: { width, height } })
    const errors = []
    page.on('pageerror', (e) => errors.push(e.message))
    await page.goto(process.argv[2] || 'http://localhost:3000/study.html')
    await page.evaluate(async () => {
      await document.fonts.ready
      await Promise.all([...document.images].map((i) => i.decode()))
    })
    await page.screenshot({ path: 'research/study' + width + '.jpg', fullPage: true, quality: 90 })
    assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
    const r = await page.locator('#plate').boundingBox()
    await page.mouse.click(r.x + r.width * 0.87, r.y + r.height * 0.75)
    assert.ok(+(await page.locator('input').inputValue()) > 80)
    await page.keyboard.press('Home')
    assert.equal(await page.locator('input').inputValue(), '0')
    const links = await page.locator('#views a').evaluateAll((a) => a.map((e) => e.href))
    const expected = Object.keys(glimpses).map(
      (name) => new URL('./?start=birds&view=' + name, page.url()).href
    )
    assert.deepEqual(links.sort(), expected.sort())
    for (const href of links) assert.ok((await page.request.get(href)).ok())
    assert.deepEqual(errors, [])
    console.log(width, 'slider, links and size OK')
    await page.close()
  }
} finally {
  await browser.close()
}
