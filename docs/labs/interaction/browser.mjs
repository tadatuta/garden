// Run the same study in a browser without launching or building the game.
import assert from 'node:assert/strict'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { chromium } from 'playwright-core'
import { report } from './study.mjs'

const entry = fileURLToPath(new URL('./study.mjs', import.meta.url))
const bundle = await build({
  configFile: false,
  logLevel: 'error',
  publicDir: false,
  build: { lib: { entry, formats: ['es'] }, write: false, target: 'esnext' },
})
const [{ output }] = Array.isArray(bundle) ? bundle : [bundle]
assert.equal(output.length, 1)
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/chromium' })
try {
  const page = await browser.newPage()
  const result = await page.evaluate(async (code) => {
    const url = URL.createObjectURL(new Blob([code], { type: 'text/javascript' }))
    try {
      return (await import(url)).report
    } finally {
      URL.revokeObjectURL(url)
    }
  }, output[0].code)
  assert.equal(result.impact.tick, report.impact.tick)
  for (const key of ['x', 'y', 'z']) assert(Math.abs(result.impact[key] - report.impact[key]) < 1e-5)
  assert(Math.abs(result.routeMetres - report.routeMetres) < 1e-5)
  console.log('Chromium', browser.version(), result)
} finally {
  await browser.close()
}
