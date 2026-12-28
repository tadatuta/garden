import { parseArgs } from 'node:util'
import { writeFile, mkdir } from 'node:fs/promises'
import { chromium } from 'playwright-core'
import { server } from './lib/server.mjs'
import { angles, framing } from './lib/cameras.js'
const { values, positionals } = parseArgs({
  allowPositionals: true,
  options: {
    draft: { type: 'boolean' },
    angles: { type: 'boolean' },
    full: { type: 'boolean' },
    time: { type: 'string' },
    point: { type: 'string' },
    out: { type: 'string' },
    test: { type: 'boolean' },
  },
})
const [scene = 'throne'] = positionals
const times = (values.time ?? '0').split(',').map(Number)
if (
  !Object.hasOwn(framing, scene) ||
  positionals.length > 1 ||
  !times.every((t) => Number.isFinite(t) && t >= 0)
)
  throw Error('Invalid scene or time')
const dir = values.out ?? 'research/studio/' + scene + (values.full ? '-full' : '')
await mkdir(dir, { recursive: true })
const vite = await server()
let browser
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
    args: ['--enable-unsafe-swiftshader'],
  })
  const page = await browser.newPage({
    viewport: values.draft ? { width: 600, height: 590 } : { width: 800, height: 690 },
  })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(0, 1600))
      console.error(errors.at(-1))
    }
  })
  const url = new URL('studio.html', vite.resolvedUrls.local[0])
  url.searchParams.set('scene', scene)
  url.searchParams.set('time', times[0])
  if (values.draft) url.searchParams.set('draft', '1')
  if (values.full) url.searchParams.set('full', '1')
  if (values.point) url.searchParams.set('point', values.point)
  await page.goto(url.href, { timeout: 120000 })
  await page.waitForFunction(() => window.workshop || window.studioError, null, { timeout: 120000 })
  if (errors.length) throw Error(errors.join('\n'))
  for (const [i, time] of times.entries()) {
    if (i) await page.evaluate((t) => window.workshop.seek(t), time)
    for (const angle of values.angles ? Object.keys(angles) : ['front']) {
      const png = await page.evaluate((a) => {
        window.workshop.angle(a)
        return window.workshop.snapshot()
      }, angle)
      const path = dir + '/' + time + '-' + angle + '.png'
      await writeFile(path, Buffer.from(png.split(',')[1], 'base64'))
      console.log(path)
    }
  }
  if (values.test) {
    await page.evaluate(() => {
      window.workshop.angle('front')
      const click = (id) => document.getElementById(id).click()
      click('store')
      click('next')
      click('restore')
      click('bones')
      click('inspect')
      click('compare')
    })
    await page.waitForFunction(() => document.querySelector('#bosch').dataset.loaded === 'yes', null, {
      polling: 200,
      timeout: 120000,
    })
    await page.screenshot({ path: dir + '/studio.png', timeout: 120000 })
  }
  if (errors.length) throw Error(errors.join('\n'))
} finally {
  await browser?.close()
  await vite.close()
}
