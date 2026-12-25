import { chromium } from 'playwright-core'
const browser = await chromium.launch({
  executablePath: '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
const page = await browser.newPage({ viewport: { width: 1280, height: 760 } })
page.on('pageerror', (e) => console.log(e))
page.on('console', (m) => console.log(m.type(), m.text().slice(0, 1300)))
const now = Date.now()
try {
  if (process.argv[2]?.includes('still'))
    await page.addInitScript(() => {
      const raf = window.requestAnimationFrame
      window.requestAnimationFrame = (fn) =>
        document.querySelector('[data-loaded]') ? 0 : raf.call(window, fn)
    })
  await page.goto(process.argv[2] || 'http://localhost:3000/v2/')
  console.log('ready', Date.now() - now)
  await page.waitForFunction(() => document.querySelector('[data-loaded]'), null, {
    timeout: 40000,
    polling: 150,
  })
  await page.addStyleTag({ content: 'canvas{transition:none!important}' })
  await page.screenshot({ path: 'research/' + (process.argv[3] || 'shot') + '.png', timeout: 60000 })
  console.log('frame', Date.now() - now)
  if (!process.argv[2]?.includes('still')) {
    await page.keyboard.down('w')
    await page.waitForTimeout(1800)
    await page.keyboard.up('w')
    await page.screenshot({ path: 'research/near.png' })
    console.log('second', Date.now() - now)
  }
} finally {
  await browser.close()
}
