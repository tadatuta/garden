// Run against the Vite production build with Playwright WebKit. This uses
// iPhone input and viewport emulation, not the iOS process memory limit.
import assert from 'node:assert/strict'
import { webkit, devices } from 'playwright-core'
import { preview } from 'vite'
import { mkdir, writeFile } from 'node:fs/promises'
import sharp from 'sharp'
const server = await preview({
  configFile: false,
  preview: { host: '127.0.0.1', port: 0 },
  logLevel: 'error',
})
const browser = await webkit.launch({ executablePath: webkit.executablePath() })
try {
  const page = await browser.newPage(devices['iPhone 13'])
  const errors = [],
    paths = new Set()
  let loads = 0
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e.message)
  })
  page.on('crash', () => console.error('Page crashed'))
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text())
      console.error(m.text().slice(0, 800))
    } else if (m.text().startsWith('stage')) console.log(m.text())
  })
  page.on('response', (r) => {
    if (r.request().resourceType() === 'document') loads++
    if (r.status() >= 400) errors.push(r.url())
    paths.add(new URL(r.url()).pathname)
  })
  const recovery = process.argv.includes('--recovery')
  await page.addInitScript((recovery) => {
    if (recovery) sessionStorage.setItem('hortus.loading', String(Date.now() - 30000))
    window.probe = { steps: [], losses: 0, bytes: 0 }
    const upload = WebGL2RenderingContext.prototype.bufferData
    WebGL2RenderingContext.prototype.bufferData = function (target, data, ...rest) {
      window.probe.bytes += typeof data === 'number' ? data : data.byteLength
      return upload.call(this, target, data, ...rest)
    }
    document.addEventListener('webglcontextlost', () => window.probe.losses++, true)
    new MutationObserver((changes) => {
      for (const c of changes)
        if (c.target.tagName === 'PROGRESS') {
          window.probe.steps.push(c.target.value)
          console.log('stage', c.target.value, Math.round(performance.now()), window.probe.bytes)
        }
    }).observe(document, { subtree: true, attributes: true, attributeFilter: ['value'] })
    // Allow one frame to finish before requesting another in software WebGL.
    let next
    window.requestAnimationFrame = (cb) => {
      next = cb
      return 1
    }
    window.step = () => next(performance.now())
  }, recovery)
  page.setDefaultTimeout(120000)
  await page.goto(server.resolvedUrls.local[0] + (process.argv.find((arg) => arg.startsWith('?')) || ''))
  await page.waitForFunction(
    () => document.querySelector('canvas').dataset.loaded || !document.querySelector('#failure').hidden,
    null,
    { polling: 300, timeout: 480000 }
  )
  assert.equal(await page.locator('#failure').isVisible(), false)
  assert.equal(await page.locator('progress').evaluate((p) => p.position), 1)
  await page.waitForFunction(
    () => getComputedStyle(document.getElementById('arrival')).visibility === 'hidden',
    null,
    { polling: 300 }
  )
  await mkdir('research', { recursive: true })
  await page.addStyleTag({ content: 'canvas{transition:none!important;opacity:1!important}' })
  async function capture(name) {
    const png = await page.evaluate(() => {
      window.step()
      return document.querySelector('canvas').toDataURL()
    })
    const frame = Buffer.from(png.split(',')[1], 'base64')
    await writeFile('research/' + name + (recovery ? '-recovery' : '') + '.png', frame)
    const { channels } = await sharp(frame).stats()
    assert(
      channels.slice(0, 3).every((c) => c.stdev > 8),
      name + ' did not present a scene'
    )
  }
  await capture('iphone')
  await page.evaluate(() => window.step())
  await page.setViewportSize({ width: 844, height: 390 })
  await page.waitForFunction(() => innerWidth > innerHeight, null, { polling: 200 })
  await page.waitForFunction(
    () => document.querySelector('canvas').width > document.querySelector('canvas').height,
    null,
    { polling: 200 }
  )
  await capture('iphone-wide')
  const result = await page.evaluate(() => ({
    ...window.probe,
    glError: document.querySelector('canvas').getContext('webgl2').getError(),
  }))
  console.log(result)
  assert.equal(loads, 1)
  assert.equal(result.losses, 0)
  assert.equal(result.glError, 0)
  assert.equal(await page.evaluate(() => sessionStorage.getItem('hortus.loading')), null)
  assert(
    result.bytes > 0 && result.bytes < (recovery ? 175 : 300) * 1024 ** 2,
    'Phone geometry budget exceeded'
  )
  assert.deepEqual(
    result.steps,
    Array.from({ length: 18 }, (_, i) => i + 1)
  )
  assert(paths.has('/world/phone/panel1.webp') && !paths.has('/world/panel1.webp'))
  assert(paths.has('/world/lite.idx'))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
