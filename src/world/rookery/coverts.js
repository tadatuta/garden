import * as T from 'three'
import { clamp, mix, randomSeed } from '../../paint.js'

// Bands of feathers sewn onto a loft. Each row gives the root and tip along
// the bird's spine, angular limits in turns, feather count, relief in metres
// and lateral sweep. The crest, the neck and the flanks have different flows.
const rows = {
  cobalt: [
    [0.29, 0.91, -0.27, 0.27, 13, 0.021, -0.09],
    [0.21, 0.64, -0.31, 0.31, 16, 0.024, -0.06],
    [0.17, 0.47, -0.32, 0.32, 19, 0.021, -0.028],
    [0.1, 0.31, -0.28, 0.28, 18, 0.019, -0.01],
  ],
  king: [
    [0.09, 0.39, -0.2, 0.2, 16, 0.019, 0.04],
    [0.36, 0.67, 0.31, 0.69, 15, 0.017, 0.02],
    [0.53, 0.77, 0.31, 0.69, 17, 0.019, 0.01],
  ],
  cap: [
    [0.09, 0.4, -0.27, 0.23, 17, 0.012, 0.024],
    [0.3, 0.63, -0.23, 0.13, 16, 0.012, -0.08],
  ],
  mantle: [
    [0.78, 0.09, -0.31, 0.31, 17, 0.022, 0.04],
    [0.85, 0.34, -0.31, 0.31, 18, 0.026, 0.031],
    [0.88, 0.58, -0.32, 0.32, 21, 0.022, 0.034],
    [0.95, 0.72, -0.32, 0.32, 20, 0.018, 0.04],
  ],
  finch: [
    [0.81, 0.52, -0.15, 0.15, 14, 0.032, -0.05],
    [0.62, 0.26, -0.18, 0.18, 15, 0.027, 0.024],
  ],
  mask: [[0.08, 0.42, -0.21, 0.21, 18, 0.018, 0.012]],
  drake: [
    [0.79, 0.12, -0.32, 0.32, 15, 0.014, -0.01],
    [0.78, 0.38, -0.29, 0.29, 16, 0.021, 0.03],
    [0.86, 0.61, -0.31, 0.31, 16, 0.016, 0.05],
  ],
  mallard: [
    [0.62, 0.17, -0.23, 0.23, 15, 0.022, 0.03],
    [0.62, 0.44, -0.24, 0.24, 21, 0.026, 0.01],
  ],
  hoopoe: [
    [0.19, 0.46, -0.3, 0.3, 19, 0.022, 0.055],
    [0.32, 0.57, -0.28, 0.27, 21, 0.023, 0.061],
    [0.4, 0.83, -0.28, 0.28, 17, 0.021, 0.014],
  ],
  teal: [
    [0.23, 0.54, -0.24, 0.24, 15, 0.022, 0],
    [0.38, 0.73, -0.25, 0.25, 17, 0.024, -0.02],
  ],
  shadow: [[0.4, 0.79, -0.35, 0.35, 24, 0.023, 0.06]],
  ruff: [
    [0.18, 0.65, 0.37, 1.11, 23, 0.021, -0.023],
    [0.4, 0.77, 0.42, 1.1, 24, 0.022, 0.017],
  ],
  owl: [
    [0.23, 0.51, 0.4, 1, 21, 0.014, 0.02],
    [0.42, 0.64, 0.41, 1.04, 24, 0.014, 0.04],
    [0.55, 0.85, 0.38, 1.1, 21, 0.016, 0.018],
  ],
  tawny: [[0.26, 0.62, -0.2, 0.26, 16, 0.023, -0.034]],
  honey: [[0.2, 0.61, -0.28, 0.28, 18, 0.022, -0.02]],
}
const work = new T.Vector3(),
  root = new T.Vector3(),
  delta = new T.Vector3()
export function coverts(s, source, name, n, reverse) {
  const bands = rows[name]
  if (!bands) return
  const { position, uv, dye } = source.attributes
  const stop = position.count / (n + 1) - 1
  const r = randomSeed(478 + stop + (reverse ? 45 : 1))
  const length = s.world.cpu ? 6 : 8,
    width = s.world.cpu ? 4 : 6
  const geo = new T.PlaneGeometry(1, 1, width, length)
  const totals = bands.reduce((total, row) => total + row[4], 0)
  const count = geo.attributes.position.count * totals
  const vertices = new Float32Array(count * 3),
    indices = []
  const pigments = new Float32Array(count * 4),
    tile = new Float32Array(count * 2),
    brush = new Float32Array(count * 4)
  const index = (t, a) => t * (n + 1) + ((a + n) % n)
  let i = 0
  for (const [base, end, from, to, num, rise, sweep] of bands) {
    const gap = (to - from) / num
    for (let j = 0; j < num; j++) {
      const off = from + gap * (j + 0.5 + r(-0.16, 0.16))
      const start = base + r(-0.034, 0.018)
      const tip = end + r(-0.043, 0.04),
        fan = (off - (from + to) * 0.5) * 0.124
      const brightness = r(0.902, 1.095),
        seed = r()
      for (const id of geo.index.array) indices.push(i + id)
      for (let k = 0; k <= length; k++) {
        const u = k / length
        const t = clamp(mix(start, tip, u), 0.024, 0.974) * stop,
          b = Math.floor(t),
          v = t - b
        const span = (0.062 + 0.79 * Math.sin(u * Math.PI) ** 0.47) * gap
        const mid = off + u * fan + sweep * (u - 0.41 * u * u)
        for (let l = 0; l <= width; l++, i++) {
          const q = (l / width) * 2 - 1
          const a = ((1 + (reverse ? -1 : 1) * (mid + span * q)) % 1) * n,
            c = Math.floor(a)
          const A = index(b, c),
            B = index(b, c + 1),
            C = index(b + 1, c),
            D = index(b + 1, c + 1)
          const read = (attr, h) =>
            mix(
              mix(attr.getComponent(A, h), attr.getComponent(B, h), a - c),
              mix(attr.getComponent(C, h), attr.getComponent(D, h), a - c),
              v
            )
          work.set(read(position, 0), read(position, 1), read(position, 2))
          root
            .fromBufferAttribute(position, index(b, 0))
            .lerp(delta.fromBufferAttribute(position, index(b, n / 2)), 0.5)
          const lift =
            rise *
            ((0.77 - 0.54 * q * q + q * 0.19) * Math.sin(u * 2.33) + 0.51 * u - 0.42 * (1 - u) ** 4)
          work.addScaledVector(delta.subVectors(work, root).normalize(), lift)
          work.toArray(vertices, i * 3)
          const covered = clamp(read(dye, 3), 0, 0.955)
          for (let h = 0; h < 3; h++) pigments[i * 4 + h] = read(dye, h)
          pigments[i * 4 + 3] = covered
          tile[i * 2] = read(uv, 0)
          tile[i * 2 + 1] = read(uv, 1)
          brush.set([q, u, 3, brightness + seed * 0.015], i * 4)
        }
      }
    }
  }
  geo.setAttribute('position', new T.BufferAttribute(vertices, 3))
  geo.setAttribute('uv', new T.BufferAttribute(tile, 2))
  geo.setAttribute('dye', new T.BufferAttribute(pigments, 4))
  geo.setAttribute('brush', new T.BufferAttribute(brush, 4))
  geo.deleteAttribute('normal')
  geo.setIndex(indices)
  geo.computeVertexNormals()
  s.shapes.push(geo)
}
