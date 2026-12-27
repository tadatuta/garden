import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import assert from 'node:assert/strict'

// Measure the production panner and envelopes in isolation. Keep the
// ambience out of this capture so the quiet tail can be measured.
const server = await createServer({
  configFile: false,
  server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
  logLevel: 'error',
  optimizeDeps: { entries: ['src/audio.js'] },
})
await server.listen()
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || '/usr/bin/chromium' })
try {
  const page = await browser.newPage()
  await page.goto(server.resolvedUrls.local[0] + 'START.txt')
  const results = await page.evaluate(async () => {
    const { soundscape } = await import('/src/audio.js')
    const { randomSeed } = await import('/src/paint.js')
    const rate = 24000
    let context
    window.AudioContext = class extends OfflineAudioContext {
      constructor() {
        super(2, rate, rate)
        context = this
      }
      get state() {
        return 'running'
      }
    }
    const fetchLocal = window.fetch
    window.fetch = (url, ...args) =>
      String(url).startsWith('./sound/') ? new Promise(() => {}) : fetchLocal(url, ...args)
    const observer = { position: { x: 0, y: 1.6, z: 0 }, rotation: { y: 0 } }
    async function measure(x, yaw = 0, mode = '', kind = 'linen') {
      // Use the same noise sample and filter sweep at both distances.
      Math.random = randomSeed(176)
      const mix = soundscape()
      mix.start()
      observer.rotation.y = yaw
      if (mode === 'pause') mix.pause(true)
      if (mode === 'mute') mix.toggle()
      mix.water(observer, x, 0, kind, 1.6)
      const buffer = await context.startRendering()
      return [0, 1].map((channel) => {
        const samples = buffer.getChannelData(channel)
        let sum = 0,
          peak = 0,
          tail = 0
        for (const [i, sample] of samples.entries()) {
          sum += sample * sample
          peak = Math.max(peak, Math.abs(sample))
          if (i > rate * 0.61) tail += sample * sample
        }
        return { sum, peak, tail }
      })
    }
    const releases = []
    for (const kind of ['slip', 'peel']) {
      const test = (x, yaw = 0, mode = '') => measure(x, yaw, mode, kind)
      releases.push({
        near: await test(-1),
        rotated: await test(-1, Math.PI),
        far: await test(-5),
        boundary: await test(6),
        pause: await test(1, 0, 'pause'),
        mute: await test(1, 0, 'mute'),
      })
    }
    return {
      releases,
      near: await measure(-1),
      rotated: await measure(-1, Math.PI),
      far: await measure(-4),
      boundary: await measure(5),
      pause: await measure(1, 0, 'pause'),
      mute: await measure(1, 0, 'mute'),
    }
  })
  function check({ near, rotated, far, boundary, pause, mute }) {
    assert(near[0].sum > 0.001 && rotated[1].sum > 0.001)
    assert(near[1].sum < 1e-10 && rotated[0].sum < 1e-10)
    assert(far[0].sum > 0 && far[0].sum < 0.08 * near[0].sum)
    for (const c of [...boundary, ...pause, ...mute]) assert.equal(c.sum, 0)
    for (const c of [...near, ...far, ...rotated]) assert(c.peak < 0.08 && c.tail < 1e-10)
    return near[0]
  }
  const linen = check(results)
  const [slip, peel] = results.releases.map(check)
  assert.notEqual(slip.sum, peel.sum)
  console.log('Linen and both releases, stereo, range, tail, pause and mute OK', { linen, slip, peel })
} finally {
  await browser.close()
  await server.close()
}
