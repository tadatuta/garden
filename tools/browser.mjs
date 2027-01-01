import { chromium } from 'playwright-core'
import { existsSync } from 'node:fs'
import { mkdir } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { preview } from 'vite'

const standalone = process.argv.includes('--world')
const remote = process.argv.slice(2).find((arg) => arg !== '--world')
const server = remote
  ? null
  : await preview({
      mode: standalone ? 'world' : 'production',
      preview: { port: 4173, host: '127.0.0.1' },
    })
const url = remote ?? server.resolvedUrls.local[0]
const browser = await chromium.launch({
  executablePath:
    process.env.CHROME_PATH || (existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined),
  args: ['--enable-unsafe-swiftshader'],
})
const errors = []
await mkdir('research/checks', { recursive: true })
try {
  for (const quality of ['lite', 'full']) {
    const page = await browser.newPage({ viewport: { width: 880, height: 620 } })
    page.setDefaultTimeout(standalone ? 240000 : 160000)
    page.on('pageerror', (e) => errors.push(e.message))
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text().slice(0, 500))
    })
    page.on('response', (r) => {
      if (r.status() >= 400) errors.push(r.status() + ' ' + r.url())
    })
    const click = (key) => page.evaluate((key) => document.querySelector(key).click(), key)
    async function frame(name) {
      const error = await page.evaluate(async () => {
        await new Promise(requestAnimationFrame)
        const gl = document.querySelector('canvas').getContext('webgl2')
        return gl.getError()
      })
      assert.equal(error, 0)
      await page.screenshot({ path: 'research/checks/' + quality + '-' + name + '.png' })
      assert.deepEqual(errors, [])
      console.log(quality, name)
    }
    if (!standalone) {
      await page.goto(url + '?quality=' + quality)
      await page.waitForSelector('body[data-ready]', { state: 'attached' })
      await click('#pause')
      await page.waitForSelector('body[data-ready=eden]', { state: 'attached' })
      await frame('eden')
      await click('#compare')
      await click('[data-view=hands]')
      await page.waitForFunction(() => document.querySelector('#detail')?.naturalWidth === 6400)
      await frame('hands')
      await click('#studio')
      await click('[data-view=knees]')
      await frame('knees')
      await click('[data-view=ankles]')
      await frame('ankles')
      await click('#bones')
      await click('[data-view=feet]')
      await click('#back')
      await frame('bones')
      await click('#bones')
      await click('#nature')
      await page.waitForSelector('#nature[aria-pressed=true]')
      await click('#nature')
      if (quality === 'lite') {
        await click('#walk')
        await page.waitForFunction(() => document.activeElement?.tagName === 'CANVAS')
        await frame('walk')
        await page.keyboard.press('Escape')
      }
      await page.goto(new URL('atlas.html', url).href)
      await page.waitForFunction(() => document.querySelector('#tiles img')?.naturalWidth)
      assert.deepEqual(errors, [])
    }
    // Exercise the standalone world entry, including direct travel without
    // any of the Eden camera controls in the document.
    const first = standalone
      ? quality === 'lite'
        ? 'garden'
        : 'oval'
      : quality === 'lite'
        ? 'hell'
        : 'treeman'
    await page.goto(
      new URL((standalone ? 'index.html' : 'world.html') + '?quality=' + quality + '&start=' + first, url)
        .href
    )
    await page.waitForSelector('body[data-mode=walk]', { state: 'attached' })
    await click('#pause')
    assert.equal(await page.locator('#compare,#studio,#bones').count(), 0)
    assert.equal(await page.locator('#destinations').inputValue(), first)
    await frame(first)
    await page.selectOption('#destinations', quality === 'lite' ? 'throne' : 'choir')
    await click('#zoomIn')
    await frame('inferno-near')
    if (standalone) {
      for (const key of quality === 'lite'
        ? ['bathers', 'peacock', 'droplet', 'cavalcade']
        : ['acrobat', 'reachwater', 'dome', 'fieldberry']) {
        await page.selectOption('#destinations', key)
        await frame(key)
      }
      for (const key of quality === 'lite'
        ? ['bill', 'bathers', 'droplet']
        : ['bill', 'witness', 'pointer']) {
        await page.selectOption('#destinations', key)
        await page.evaluate(() => {
          for (let i = 0; i < 6; i++) document.querySelector('#zoomIn').click()
        })
        await frame(key + '-zoom')
      }
    }
    await click('#nature')
    await page.waitForSelector('#nature[aria-pressed=true]')
    await click('#pause')
    await page.waitForTimeout(400)
    await click('#nature')
    assert.deepEqual(errors, [])
    await page.close()
  }
} finally {
  await browser.close()
  await server?.close()
}
