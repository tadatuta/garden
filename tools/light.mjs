import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
await mkdir('research', { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/chromium' })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e))
  await page.goto(new URL('light.html', process.argv[2] || 'http://localhost:3000/').href)
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 830 })
    for (const name of ['world', 'circle']) {
      await page.locator('button[data-place="' + name + '"]').click()
      await page.evaluate(async () => {
        await document.fonts.ready
        await Promise.all([...document.images].map((im) => im.decode()))
      })
      assert.equal(await page.locator('.enter').getAttribute('href'), './?start=' + name)
      assert.equal(await page.locator('.render').getAttribute('src'), './details/' + name + '-new.webp')
      assert.ok(await page.evaluate(() => document.body.scrollWidth <= innerWidth))
      const control = page.locator('#split')
      await control.press('End')
      assert.equal(await control.inputValue(), '100')
      await control.press('Home')
      assert.equal(await control.inputValue(), '0')
      const rect = await control.boundingBox()
      await page.mouse.click(rect.x + rect.width * 0.394, rect.y + rect.height * 0.5)
      assert.ok(Math.abs(parseFloat(await control.inputValue()) - 39.4) < 3)
    }
    await page.screenshot({
      path: 'research/light-' + width + '.jpg',
      type: 'jpeg',
      quality: 92,
      fullPage: true,
    })
    console.log(width, 'ok')
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
