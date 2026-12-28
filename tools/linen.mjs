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
      if (typeof kind === 'number') mix.ducat(observer, x, 0, 0, 1.6, kind)
      else mix.water(observer, x, 0, kind, 1.6)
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
    async function sample(kind, range) {
      const test = (x, yaw = 0, mode = '') => measure(x, yaw, mode, kind)
      return {
        near: await test(-1),
        rotated: await test(-1, Math.PI),
        far: await test(-0.8 * range),
        boundary: await test(range),
        pause: await test(1, 0, 'pause'),
        mute: await test(1, 0, 'mute'),
      }
    }
    return {
      coins: [await sample(0, 15), await sample(1, 15)],
      film: [await sample('slosh', 6), await sample('drip', 6)],
      releases: [await sample('slip', 6), await sample('peel', 6)],
      returns: [await sample('settle', 9), await sample('draw', 9)],
      gasps: [await sample('shortGasp', 9), await sample('caughtBreath', 9)],
      sip: await sample('sip', 5),
      linen: await sample('linen', 5),
    }
  })
  function check({ near, rotated, far, boundary, pause, mute }, limit = 0.08) {
    assert(near[0].sum > 0.001 && rotated[1].sum > 0.001)
    assert(near[1].sum < 1e-10 && rotated[0].sum < 1e-10)
    assert(far[0].sum > 0 && far[0].sum < 0.08 * near[0].sum)
    for (const c of [...boundary, ...pause, ...mute]) assert.equal(c.sum, 0)
    for (const c of [...near, ...far, ...rotated]) assert(c.peak < limit && c.tail < 1e-10)
    return near[0]
  }
  const [edge, face] = results.coins.map((sample) => check(sample, 0.25))
  assert.notEqual(edge.sum, face.sum)
  const linen = check(results.linen)
  const [slosh, drip] = results.film.map((sample) => check(sample))
  assert.notEqual(slosh.sum, drip.sum)
  const [slip, peel] = results.releases.map((sample) => check(sample))
  assert.notEqual(slip.sum, peel.sum)
  const [settle, draw] = results.returns.map((sample) => check(sample))
  assert.notEqual(settle.sum, draw.sum)
  const [short, long] = results.gasps.map((sample) => check(sample))
  assert.notEqual(short.sum, long.sum)
  console.log('Ducats, linen and releases, stereo, range, tail, pause and mute OK', {
    edge,
    face,
    sip: check(results.sip),
    linen,
    slip,
    peel,
    slosh,
    drip,
    short,
    long,
    settle,
    draw,
  })
} finally {
  await browser.close()
  await server.close()
}
