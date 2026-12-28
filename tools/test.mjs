import { chromium } from 'playwright-core'
import { mkdir } from 'node:fs/promises'
await mkdir('research', { recursive: true })
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 800 } })
  page.on('console', (msg) => console.log(msg.type(), msg.text().slice(0, 350)))
  const errors = []
  page.on('pageerror', (e) => errors.push(e))
  await page.goto(new URL('atlas.html', process.argv[2] || 'http://localhost:3000/').href)
  await page.locator('#tiles img').first().waitFor()
  await page.click('button[data-panel="0"]')
  await page.waitForFunction(() => [...document.images].every((i) => i.naturalWidth))
  assert.notEqual(await page.locator('#fit').innerText(), '100%')
  await page.click('#fit')
  await page.screenshot({ path: 'research/atlas.png' })
  assert.equal(await page.locator('#fit').innerText(), '100%')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
