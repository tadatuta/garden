import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
const day = process.argv.includes('--daylight')
const gallery = day ? 'daylight' : 'models',
  active = day ? 'circle' : 'crystal-facade'
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/chromium' })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('response', (r) => {
    if (r.status() >= 400) errors.push(r.url())
  })
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 840 })
    await page.goto(
      new URL(gallery + '.html#' + active, process.argv[2] || 'http://localhost:3000/').href
    )
    const current = page.locator('button[aria-pressed=true]')
    assert.equal(await current.getAttribute('data-place'), active)
    const load = () =>
      page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all([...document.images].map((i) => i.decode()))
        const height = document.querySelector('#plate').getBoundingClientRect().height
        for (const frame of document.querySelectorAll('#plate img')) {
          if (Math.abs(frame.getBoundingClientRect().height - height) > 1)
            throw Error('The comparison frame has an empty strip')
        }
        return [
          document.body.scrollWidth,
          ...[...document.querySelectorAll('#plate img')].map((i) => i.naturalWidth),
        ]
      })
    assert.deepEqual(await load(), [width, 1024, 1024])
    await page.screenshot({
      path: 'research/' + gallery + '-' + width + '.jpg',
      quality: 91,
      fullPage: true,
      type: 'jpeg',
    })
    const buttons = await page.locator('button[data-place]').all()
    assert.equal(buttons.length, day ? 6 : 7)
    for (const button of buttons) {
      const name = await button.getAttribute('data-place')
      const [start, view] = name.split('-')
      await button.click()
      assert.equal(await current.getAttribute('data-place'), name)
      assert.deepEqual(await load(), [width, 1024, 1024])
      assert.equal(
        await page.locator('.enter').getAttribute('href'),
        './?start=' + start + (view ? '&view=' + view : '')
      )
      assert.equal(
        await page.locator('.render').getAttribute('src'),
        './' + gallery + '/' + name + '-new.webp'
      )
      assert.equal(
        await page.locator('.paint img').getAttribute('src'),
        './' + gallery + '/' + name + '-old.webp'
      )
    }
    const slider = page.locator('#split')
    await slider.press('End')
    assert.equal(await slider.inputValue(), '100')
    await slider.press('Home')
    assert.equal(await slider.inputValue(), '0')
    console.log(width, gallery, buttons.length, 'cameras, hash, slider and links OK')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
