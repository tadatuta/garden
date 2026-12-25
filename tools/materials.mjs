import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import assert from 'node:assert/strict'

// Compile and link every lit material, including variants not visible at
// the first entrance. Deliberately avoid building the entire landscape.
const server = await createServer({
  configFile: false,
  server: { host: '127.0.0.1', port: 0, hmr: false },
  logLevel: 'error',
  optimizeDeps: { entries: ['src/world/paint.js'] },
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text().slice(0, 1800))
  })
  await page.route('**/favicon.ico', (route) => route.fulfill({ status: 204 }))
  await page.goto(server.resolvedUrls.local[0] + 'START.txt')
  const counts = await page.evaluate(async () => {
    const T = await import('/node_modules/three/build/three.module.js')
    const { light } = await import('/src/world/paint.js')
    const r = new T.WebGLRenderer()
    r.setSize(128, 128)
    const c = new T.PerspectiveCamera()
    const result = []
    for (const cpu of [true, false]) {
      const scene = new T.Scene()
      const w = { cpu, scene }
      light(w)
      const g = new T.SphereGeometry()
      for (const m of [
        w.paint,
        w.coat,
        w.flesh,
        w.creationPaint,
        w.tableau,
        w.soul,
        w.flightPaint,
        w.hillPaint,
        w.covePaint,
        w.water.material,
      ]) {
        const o =
          m === w.flightPaint || m === w.hillPaint ? new T.InstancedMesh(g, m, 1) : new T.Mesh(g, m)
        scene.add(o)
      }
      await r.compileAsync(scene, c)
      const gl = r.getContext()
      for (const program of r.info.programs)
        if (!gl.getProgramParameter(program.program, gl.LINK_STATUS)) {
          throw Error(
            gl.getProgramInfoLog(program.program) + ' ' + gl.getShaderInfoLog(program.fragmentShader)
          )
        }
      result.push(r.info.programs.length)
      w.dispose()
    }
    r.dispose()
    return result
  })
  console.log('Linked programs, lite and full', counts)
  assert(counts.every((n) => n >= 9))
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
