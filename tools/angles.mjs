// Multi-angle contact inspection. Render the actual skinned geometry and
// poses in a cropped neighbourhood. Exclude reflected duplicates, fog
// particles in the distance and the full-screen grade from these proofs.
import { chromium } from 'playwright-core'
import { createServer } from 'vite'
import sharp from 'sharp'
import assert from 'node:assert/strict'
import { mkdir, writeFile } from 'node:fs/promises'
// COVE_SEATS=1 isolates the first three birds, their riders and their props.
const seats = process.env.COVE_SEATS === '1'
// CENTER_VIEWS=1 adds an elevated view along the painting axis, eye level,
// both flanks, the reverse, and a high view at the same instant.
const center = !seats && process.env.CENTER_VIEWS === '1'
const angles = center
  ? [
      [0, 0.36],
      [0, 0],
      [-1.35, 0.14],
      [1.35, 0.14],
      [Math.PI, 0.31],
      [0, 1.22],
    ]
  : [[0, 0.13], ...(seats ? [[0, 0.55]] : []), [1.43, 0.36], [-2.35, 0.59]]
const width = angles.length * 448
const positions = {
  creation: [234.375, 830, 0.91, 2.92],
  animals: [148, 342, 2.6, 14],
  source: [217, 539, 5, 13],
  horizon: [294, 164, 9, 19],
  rivers: [907, 313, 7, 20],
  crystal: [610, 322, 8, 18],
  fire: [1545, 216, 4, 17],
  treeman: [1551, 524, 6, 21],
  music: [1510, 757, 3, 17],
  throne: [1718, 835, 4.8, 12],
  dice: [1512, 930, 2, 12],
  circle: [910, 449, 0.65, 9],
  spiral: [1227, 460, 2.31, 8],
  mussel: [729, 746, 2.45, 8],
  egg: [898, 689, 2.4, 9],
  dew: [574, 773, 2.6, 9],
  rookery: [563, 656, 2.3, 10],
  fruit: [718, 624, 0.98, 6.3],
  amber: [1077, 745, 3.4, 11],
  nightbird: [1268, 745, 3, 9],
  strawberry: [1021, 948, 1.55, 6.7],
  cave: [1304, 955, 1.31, 4.1],
  blue: [855, 877, 2.2, 8],
}
if (center) {
  positions.egg = [898, 707, 2.16, 11]
  positions.amber = [1077, 745, 5.21, 15]
  positions.nightbird = [1268, 745, 3.76, 10]
  positions.blue = [871, 888, 3.87, 10.8]
  positions.blueDrink = [793, 881, 1.61, 5.8]
  positions.blueRind = [819, 882, 2.56, 6.9]
  positions.bluePoint = [837, 858, 6.57, 4.1]
  positions.blueRear = [866, 856, 6.69, 5.6]
  positions.blueCurls = [851, 841, 6.92, 4.18]
  positions.lawnPair = [754, 909, 1.16, 4.85]
  positions.roseShell = [621, 929, 2.13, 8.9]
  positions.roseLegs = [642, 943, 1.02, 3.18]
  positions.leftEdge = [511, 934, 2.74, 9.5]
  positions.westSeats = [469, 419, 0.87, 4.5]
  positions.edgeCanopy = [505, 925, 5.18, 5.7]
  positions.edgePear = [493, 937, 3.74, 4.94]
  positions.edgeApple = [531, 941, 4.39, 3.95]
  positions.grapeBank = [569, 877, 3.18, 3.1]
  positions.roseFaces = [613, 942, 3.3, 2.45]
  positions.roseTube = [611, 944, 1.42, 3.18]
  positions.roseFlower = [619, 902, 2.81, 2.67]
  positions.roseStem = [637, 897, 3.4, 7.5]
  positions.blueOuter = [798, 858, 6.17, 5.55]
  positions.blueCheek = [820, 852, 6.51, 4.7]
  positions.blueOffer = [858, 893, 4.19, 3.1]
  positions.blueCherry = [870, 868, 6.46, 3.2]
  positions.blueBunch = [889, 870, 6.45, 3.7]
  positions.blueLegs = [911, 901, 2.8, 6.7]
  positions.mussel = [729, 746, 2.38, 9]
}
const root = process.argv[2] || process.cwd()
const dir = process.argv[3] || 'research/angles'
await mkdir(dir, { recursive: true })
const server = await createServer({
  root,
  configFile: false,
  server: { port: 0, host: '127.0.0.1', hmr: false },
  logLevel: 'error',
  optimizeDeps: { entries: ['src/world/index.js'] },
})
await server.listen()
const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || '/usr/bin/chromium',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage()
  const errors = []
  page.on('console', (m) => {
    if (m.type() === 'error') {
      errors.push(m.text().slice(0, 400))
      console.log(errors.at(-1))
    }
  })
  page.on('pageerror', (e) => {
    errors.push(e.message)
    console.log(e.message)
  })
  await page.route('**/favicon.ico', (route) => route.fulfill({ status: 204 }))
  await page.goto(server.resolvedUrls.local[0] + 'START.txt')
  const settings = { seats, center }
  await page.evaluate(async (options) => {
    const { seats, center } = options
    const T = await import('/node_modules/three/build/three.module.js')
    const { triptych } = await import('/src/world/index.js')
    const { X, Z, base, views } = await import('/src/world/map.js')
    const { loadLevels } = await import('/src/world/reductions.js')
    const { loadPanels } = await import('/src/world/paint.js')
    const r = new T.WebGLRenderer({ preserveDrawingBuffer: true })
    r.setSize(448, 300)
    const [panels, levels] = await Promise.all([loadPanels(), loadLevels(true)])
    const w = triptych({ render() {}, setRenderTarget() {} }, true, panels, levels, 'roam')
    // Preserve all joint, shape and normal transformations. Neutral
    // raking light makes an elbow clipping through a sleeve easier to see.
    for (const material of [...w.paints, w.flesh, w.coat, w.creationPaint, w.tableau, w.covePaint]) {
      if ((seats || center) && material === w.covePaint) continue
      material.fragmentShader = `
      varying vec3 tint,norm,wp,uvInk;
      uniform vec3 sink;
      void main(){
        if(uvInk.z<-.5 && uvInk.z> -1.5 && distance(wp.xz,sink.xy)<sink.z) discard;
        vec3 n=normalize(norm);
        float lit=.56+.61*max(0.,dot(n,normalize(vec3(.6,.9,.5))));
        gl_FragColor=vec4(sqrt(max(vec3(0.),tint*lit)),1.);
      }`
    }
    const c = new T.PerspectiveCamera(53, 448 / 300, 0.28, 180)
    c.layers.set(1)
    w.water.material = new T.MeshBasicMaterial({ color: 0x397383, opacity: 0.73, transparent: true })
    w.water.onBeforeRender = () => {}
    const origin = new T.Vector3()
    r.setClearColor(0x828785)
    let frame = 0,
      lastMotif
    window.probe = (name, [u, v, h, d], angle, lift) => {
      const t = center ? 0 : name === 'throne' ? [11.63, 15.9, 22][frame++ % 3] : frame++ * 0.714
      const target = new T.Vector3(X(u), Math.max(0, base(u, v)) + h, Z(v))
      // Keep the three cave cameras inside the mouth. A reverse shot from
      // outside the rock or the fruit would photograph its opaque back.
      if (name === 'cave') {
        angle = angle === 0 ? 0 : angle > 0 ? 0.85 : -0.91
        angle -= views[name].yaw
        lift = 0.04
      }
      if (name === 'fire') {
        angle *= 0.51
        lift += 0.25
      }
      // Keep the flanks inside the fruit tree and the neighbouring urn.
      if (center && name === 'nightbird' && Math.abs(angle) === 1.35) {
        d = angle < 0 ? 3.65 : 5.3
        if (angle < 0) angle = -1.83
        target.y -= 0.41
      }
      // From a steep angle the foreground heads no longer overlap the
      // returning fold. Compare their silhouettes almost level with the lip.
      if (center && name === 'blueRear' && angle === 0 && lift > 0 && lift < 1) {
        angle = -0.115
        lift = 0.086
        d = 8.4
        target.y = 7.46
      }
      // A wide orbit here runs inside the rind and the next group.
      if (center && name === 'blueDrink' && Math.abs(angle) === 1.35) {
        d = angle < 0 ? 4.23 : 3.91
        angle = angle < 0 ? -1.16 : 0.79
      }
      // The wider right orbit runs through the head of the cherry bearer.
      if (center && name === 'blueOuter' && angle === 1.35) {
        d = 3.58
        target.y = 6.44
        angle = 1.09
      }
      if (center && name === 'grapeBank' && angle === 0) {
        // Above the crest and at eye level from the open end of the slope.
        if (lift > 0 && lift < 1) {
          target.set(-26.48, 4.42, 34.45)
          lift = 0.105
          d = 8.39
        } else if (!lift) {
          angle = -1.62
          d = 2.47
        }
      }
      // Look through the tube along its axis, away from the dark plug.
      if (center && name === 'roseTube' && angle === 0) {
        angle = -0.54
        d = 2.46
        lift = lift === 0 ? -0.31 : -0.097
      }
      // Look over the nearer shoulder from the left.
      if (center && name === 'roseFaces' && angle === -1.35) {
        angle = -1.16
        lift = 0.98
        d = 1.32
      }
      if (center && name === 'roseFaces' && angle === Math.PI) d = 1.03
      // Stand beside the shell for a clear line to the fingers and flower.
      if (center && name === 'roseFlower' && angle === 0) {
        angle = lift === 0 ? 0.19 : -0.58
        d = lift === 0 ? 1.36 : 2.51
      }
      if (center && name === 'roseStem' && angle === 0 && lift > 0 && lift < 1) {
        lift = 0.735
        target.y = 3.68
        d = 8.2
      }
      const yaw = center && name !== 'cave' ? angle : views[name].yaw + angle
      c.position
        .set(d * Math.cos(lift) * Math.sin(yaw), d * Math.sin(lift), d * Math.cos(lift) * Math.cos(yaw))
        .add(target)
      if (center && lift === 0) c.position.y = base(u, v) + 1.61
      if (seats) {
        const { cove } = w
        target.copy(cove.localToWorld(new T.Vector3(-1.73, 1.34, -32.8)))
        const eye = [
          [-1.6, 1.25, -27.4],
          [0, 2.85, -25.5],
          [1.3, 1.9, -32.45],
          [-2.2, 2.4, -37.7],
        ][frame - 1]
        c.position.copy(cove.localToWorld(new T.Vector3(...eye)))
        if (frame === 2) target.copy(cove.localToWorld(new T.Vector3(0, 1.98, -33.3)))
      }
      c.lookAt(target)
      w.uniforms.time.value = t
      if (!center || lastMotif !== name) {
        for (const update of w.animate) update(t, c.position)
        w.perform(t, c.position)
        lastMotif = name
      }
      w.detailAt(c.position, t)
      w.scene.updateMatrixWorld()
      w.scene.traverse((o) => {
        if (!o.geometry) return
        o.layers.disable(1)
        if (o.isPoints || (o.isInstancedMesh && o !== w.wakes && !o.name.includes('Брызги'))) return
        const g = o.geometry
        if (!g.boundingSphere) g.computeBoundingSphere()
        const s = g.boundingSphere
        origin.copy(s.center).applyMatrix4(o.matrixWorld)
        const size = s.radius * o.matrixWorld.getMaxScaleOnAxis()
        if (
          o === w.water ||
          o === w.wakes ||
          g.attributes.position === w.ground.attributes.position ||
          (g.attributes.position.count === w.ground.attributes.position.count &&
            o.material === w.paint) ||
          (size < 49 && origin.distanceTo(target) < size + d * 0.62)
        )
          o.layers.enable(1)
      })
      if (seats) {
        w.scene.traverse((o) => o.layers.disable(1))
        w.cove.children
          .filter((o) => /^(Щегол|Селезень|Зимородок|На спине селезня|Слушатель на крыле)/.test(o.name))
          .forEach((o) => o.traverse((m) => m.layers.enable(1)))
      }
      r.render(w.scene, c)
      return r.domElement.toDataURL('image/jpeg', 0.92).split(',')[1]
    }
  }, settings)
  console.log('Loaded')
  const names = seats
    ? ['rookery']
    : process.argv.length > 4
      ? process.argv.slice(4)
      : Object.keys(positions)
  const rows = []
  for (const name of names) {
    const files = []
    for (const [i, [angle, lift]] of angles.entries()) {
      const bytes = Buffer.from(
        await page.evaluate((args) => window.probe(...args), [name, positions[name], angle, lift]),
        'base64'
      )
      await writeFile(dir + '/' + name + i + '.jpg', bytes)
      files.push({ input: bytes, left: 448 * i, top: 0 })
    }
    const row = await sharp({ create: { width, height: 300, channels: 3, background: 'black' } })
      .composite(files)
      .jpeg({ quality: 90 })
      .toBuffer()
    await writeFile(dir + '/' + name + '.jpg', row)
    rows.push(row)
    console.log(name)
  }
  for (let i = 0; i < rows.length; i += 6) {
    const group = rows.slice(i, i + 6)
    await sharp({ create: { width, height: 300 * group.length, channels: 3, background: 'black' } })
      .composite(group.map((input, j) => ({ input, left: 0, top: j * 300 })))
      .png()
      .toBuffer()
      .then((b) =>
        sharp(b)
          .resize(center ? 1728 : 960)
          .jpeg({ quality: 91 })
          .toFile(dir + '/sheet' + i + '.jpg')
      )
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
  await server.close()
}
