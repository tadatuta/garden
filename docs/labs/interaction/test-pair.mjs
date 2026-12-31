import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
const server = await preview({
  configFile: false,
  preview: { port: 0, host: '127.0.0.1' },
  logLevel: 'error',
})
const base = server.resolvedUrls.local[0] + 'experiments.html'
try {
  const p = await browser.newPage({ viewport: { width: 1152, height: 750 } })
  const errors = []
  p.on('pageerror', (e) => {
    console.log('error', e.message)
    errors.push(e.message)
  })
  p.on('console', (e) => {
    if (e.type() === 'error') console.log(e.text().slice(0, 180))
  })
  const load = async (key) => {
    await p.goto(base + '#' + key, { waitUntil: 'domcontentloaded' })
    await p.waitForFunction((key) => document.body.dataset.ready === key, key, { timeout: 25000 })
    await p.waitForTimeout(140)
    console.log(key, await p.locator('#stat').textContent())
    assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    if (process.env.LAB_SCREENS)
      await p.screenshot({ path: process.env.LAB_SCREENS + '/' + key + '.png', fullPage: true })
  }
  const action = async (name) => p.getByRole('button', { name, exact: true }).click({ timeout: 30000 })
  const has = async (text) =>
    p.waitForFunction((s) => document.body.innerText.includes(s), text, { timeout: 12000 })
  await p.setViewportSize({ width: 390, height: 844 })
  await p.goto(base + '?time=3.65&camera=1#pair', { waitUntil: 'domcontentloaded' })
  const read = () =>
    p.locator('#frame canvas').evaluate((el) => ({ tick: el.dataset.tick, owner: el.dataset.owner }))
  await p.waitForFunction(() => document.querySelector('#frame canvas')?.dataset.tick === '219')
  assert.deepEqual(await read(), { tick: '219', owner: 'visitor' })
  await action('Сменить ракурс')
  await p.waitForTimeout(120)
  assert.equal((await read()).tick, '219')
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await action('Привлечь взгляд')
  await p.waitForFunction(() => Number(document.querySelector('#frame canvas')?.dataset.tick) > 219)
  await p.keyboard.press('p')
  await has('Продолжить')
  const at = await read()
  await p.waitForTimeout(250)
  assert.deepEqual(await read(), at)
  await action('Занять проход')
  await p.waitForFunction(() => document.querySelector('#frame canvas')?.dataset.owner === 'carrier')
  await p.waitForFunction(() => document.querySelector('#frame canvas')?.dataset.tick === '90', null, {
    timeout: 120000,
  })
  await has('Проход занят')
  await action('Отойти')
  await p.waitForFunction(() => Number(document.querySelector('#frame canvas')?.dataset.tick) > 90)
  await load('fall')
  assert.equal(await p.locator('#frame canvas').count(), 1)
  await p.goto(base + '?miss=1&time=5#pair', { waitUntil: 'domcontentloaded' })
  await p.waitForFunction(() => document.querySelector('#frame canvas')?.dataset.tick === '300')
  assert.equal((await read()).owner, 'carrier')
  await has('Плод остался в руке')
  console.log('pair: transfer, observer, pause, obstruction, refusal')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
