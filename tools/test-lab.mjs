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
  const action = async (name) => p.getByRole('button', { name, exact: true }).click({ timeout: 5000 })
  const has = async (text) =>
    p.waitForFunction((s) => document.body.innerText.includes(s), text, { timeout: 3000 })
  await load('route')
  await action('Закрыть проход')
  await has('Цель недоступна')
  await action('Открыть проход')
  await has('7,00 м')
  await load('grip')
  await action('Сблизить')
  await action('Передать')
  await has('Плод у встречного')
  await action('Взять без согласия')
  await has('Плод у встречного')
  await load('fall')
  await action('Добавить паузу')
  await has('Координаты удара совпали')
  await action('Пауза')
  await action('Сначала')
  await p.setViewportSize({ width: 390, height: 844 })
  await load('rig')
  await action('Включить сгиб')
  await p.locator('input').press('End')
  await has('45°')
  await load('size')
  await action('Подготовить заранее')
  await has('7,50 КиБ')
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
