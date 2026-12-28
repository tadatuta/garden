import { chromium } from 'playwright-core'
import assert from 'node:assert/strict'
import { mkdir } from 'node:fs/promises'
import { views, closeUps } from '../src/world/map.js'
await mkdir('research', { recursive: true })
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/chromium' })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e))
  for (const width of [1280, 390, 320]) {
    await page.setViewportSize({ width, height: 840 })
    await page.goto(new URL('world.html', process.argv[2] || 'http://localhost:3000/').href)
    await page.locator('#painting a').first().waitFor()
    await page.evaluate(async () => {
      // Include offscreen thumbnails in the full-page capture.
      for (const img of document.images) img.loading = 'eager'
      await document.fonts.ready
      await Promise.all([...document.images].map((i) => i.decode()))
    })
    assert.ok(
      await page
        .locator('#close img')
        .evaluateAll((images) => images.length > 0 && images.every((img) => img.naturalWidth > 0)),
      'Missing view thumbnail'
    )
    const actual = await page
      .locator('#close a')
      .evaluateAll((links) => links.map((link) => new URL(link.href).search))
    assert.deepEqual(
      actual,
      Object.entries(closeUps).flatMap(([start, variants]) =>
        Object.keys(variants).map((view) => '?start=' + start + '&view=' + view)
      )
    )
    const { size, targets, hidden } = await page.evaluate(() => {
      const links = [...document.querySelectorAll('#painting a')]
      return {
        size: document.body.scrollWidth,
        targets: [...document.querySelectorAll('main a[href*="?start="]:not([href*="&view="])')].map(
          (a) => new URL(a.href).searchParams.get('start')
        ),
        hidden: links
          .filter((a) => {
            const r = a.getBoundingClientRect()
            return document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) !== a
          })
          .map((a) => a.href),
      }
    })
    assert.deepEqual(hidden, [])
    // Include the footer in this check. A second entry there used to
    // take the player into a separate level with a different camera.
    const entries = await page
      .locator('a[href*="start="]')
      .evaluateAll((links) =>
        [...new Set(links.map((a) => new URL(a.href).searchParams.get('start')))].sort()
      )
    assert.deepEqual(entries, Object.keys(views).sort())
    assert.ok(size <= width)
    for (const key of Object.keys(views))
      assert.equal(targets.filter((t) => t === key).length, key === 'world' ? 1 : 2, key)
    if (width === 1280) await page.locator('#painting a[href*="circle"]').hover()
    await page.screenshot({
      path: 'research/chart-' + width + '.jpg',
      quality: 91,
      type: 'jpeg',
      fullPage: true,
    })
    console.log(width, 'ok', targets.length)
  }
  assert.equal(await page.locator('#motion input:checked').inputValue(), 'near')
  const address = page.url()
  for (const mode of ['roam', 'still', 'posed', 'near']) {
    await page.locator('#motion input[value="' + mode + '"]').check()
    await page.goto(address)
    assert.equal(await page.locator('#motion input:checked').inputValue(), mode)
    const found = await page
      .locator('header .enter,#painting a,#scenes a,#close a')
      .evaluateAll((links) => links.map((l) => new URL(l.href).searchParams.get('motion') || 'near'))
    assert.equal(
      found.length,
      1 +
        2 * (Object.keys(views).length - 1) +
        Object.values(closeUps).reduce((n, list) => n + Object.keys(list).length, 0)
    )
    assert.ok(found.every((m) => m === mode))
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
