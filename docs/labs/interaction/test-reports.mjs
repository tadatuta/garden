import { chromium } from 'playwright-core'
import { preview } from 'vite'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
const server = await preview({
  configFile: false,
  preview: { port: 0, host: '127.0.0.1' },
  logLevel: 'error',
})
try {
  const p = await browser.newPage({ viewport: { width: 390, height: 844 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(60000)
  const url = server.resolvedUrls.local[0] + 'experiments.html?compare=1&time=3.65#pair'
  await p.goto(url, { waitUntil: 'domcontentloaded' })
  const text = (s) => p.getByText(s, { exact: false }).first().waitFor()
  const tick = (i) =>
    p.waitForFunction((t) => +document.querySelector('#frame canvas')?.dataset.tick === t, i)
  const click = (name) => p.getByRole('button', { name, exact: true }).click()
  await tick(219)
  await text('ожидает отчёта GardenTrial.csv')
  assert(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await click('Удар')
  await tick(445)
  assert.equal(await p.locator('#frame canvas').getAttribute('data-owner'), 'landed')
  await click('Отпускание')
  await tick(420)
  assert.equal(await p.locator('#frame canvas').getAttribute('data-owner'), 'falling')
  await p.getByRole('slider', { name: 'Кадр встречи' }).press('ArrowLeft')
  await tick(419)
  assert.equal(await p.locator('#frame canvas').getAttribute('data-owner'), 'visitor')
  await p.keyboard.press('c')
  await p.waitForFunction(
    () =>
      document.querySelector('#frame canvas').ariaLabel.includes('рук') ||
      document.querySelector('#frame canvas').ariaLabel.includes('ладон')
  )
  const choose = (buffer) =>
    p.locator('.compare input').setInputFiles({ buffer, name: 'fixture.csv', mimeType: 'text/csv' })
  for (const refused of [false, true]) {
    if (refused) {
      await p.keyboard.press('n')
      await text('ожидает отчёта GardenDecline.csv')
      await click('Отказ')
      await tick(219)
    }
    const [file] = await Promise.all([p.waitForEvent('download'), click('Скачать CSV Rapier')])
    const buf = await readFile(await file.path())
    assert.equal(buf.toString().trim().split('\n').length, 572)
    await choose(buf)
    await text('Неверный формат Unreal')
    // Synthetic zero-difference input for the file chooser only.
    await choose(Buffer.from(buf.toString().replaceAll('Rapier,', 'Chaos,')))
    await tick(refused ? 219 : 445)
    await p.waitForFunction(
      () =>
        document.querySelector('.observed')?.getAttribute('d')?.length > 200 &&
        !document.querySelector('.compare [role=alert]').textContent
    )
    assert.match(await p.locator('.compare .summary').textContent(), /0,00 мм/)
  }
  await p.getByRole('link', { name: 'Обход', exact: true }).click()
  await p.waitForFunction(() => document.body.dataset.ready === 'route')
  assert.equal(await p.locator('.compare,.scrub').count(), 0)
  assert.deepEqual(errors, [])
  console.log('Mobile comparison, native CSV validation, timeline, hotkeys and cleanup OK')
} finally {
  await browser.close()
  await server.close()
}
