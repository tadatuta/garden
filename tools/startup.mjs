// Measure a fresh production page up to the first submitted game frame.
// Use the same Chromium and machine for both builds, one run at a time.
import assert from 'node:assert/strict'
import { parseArgs } from 'node:util'
import { chromium, devices } from 'playwright-core'
import { preview } from 'vite'

const { values } = parseArgs({
  options: {
    phone: { type: 'boolean' },
    dist: { type: 'string', default: 'dist' },
    mbps: { type: 'string' },
  },
})
const speed = Number(values.mbps ?? 0)
assert(Number.isFinite(speed) && speed >= 0, 'Expected a non-negative speed in Mbit/s')
const server = await preview({
  configFile: false,
  build: { outDir: values.dist },
  preview: { host: '127.0.0.1', port: 0 },
  logLevel: 'error',
})
let browser
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage(
    values.phone
      ? { ...devices['Pixel 7'], viewport: { width: 393, height: 852 } }
      : { viewport: { width: 576, height: 360 } }
  )
  const errors = []
  page.on('pageerror', (error) => errors.push(error.message))
  if (speed) {
    const session = await page.context().newCDPSession(page)
    await session.send('Network.enable')
    await session.send('Network.emulateNetworkConditions', {
      offline: false,
      latency: 50,
      downloadThroughput: speed * 125000,
      uploadThroughput: 1000000,
    })
  }
  await page.addInitScript(() => {
    // game() submits frame one directly. Avoid queuing subsequent frames on software WebGL.
    window.requestAnimationFrame = () => 1
    window.stages = []
    new MutationObserver((changes) => {
      for (const { target } of changes) {
        if (target.tagName === 'PROGRESS')
          window.stages.push([target.value, Math.round(performance.now())])
      }
    }).observe(document, { attributes: true, subtree: true, attributeFilter: ['value'] })
  })
  await page.goto(server.resolvedUrls.local[0], { waitUntil: 'domcontentloaded', timeout: 120000 })
  await page.waitForFunction(
    () => document.querySelector('canvas').dataset.loaded || !document.querySelector('#failure').hidden,
    null,
    { polling: 200, timeout: 480000 }
  )
  const stages = await page.evaluate(() => window.stages)
  assert.deepEqual(errors, [])
  assert.deepEqual(
    stages.map(([step]) => step),
    Array.from({ length: 18 }, (_, i) => i + 1)
  )
  console.log(
    JSON.stringify({
      build: values.dist,
      phone: !!values.phone,
      mbps: speed || null,
      startMs: stages[0][1],
      readyMs: stages.at(-1)[1],
      stagesMs: stages.map(([, ms]) => ms),
    })
  )
} finally {
  await browser?.close()
  await server.close()
}
