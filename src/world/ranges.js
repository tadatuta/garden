import * as T from 'three'
import { Forms } from '../forms.js'
import { fb, color, clamp, randomSeed } from '../paint.js'

// A horseshoe of continuous folds behind the individual, much steeper
// blue formations. The valley and the two return slopes share a horizon.
export function ranges(w) {
  for (let layer = 0; layer < 3; layer++) {
    const m = new Forms(),
      n = 460,
      rows = 14
    const shell = new T.PlaneGeometry(1, 1, n, rows)
    const p = shell.attributes.position
    for (let i = 0; i <= n; i++) {
      const a = (i / n - 0.5) * 4.98
      const dx = Math.sin(a),
        dz = -Math.cos(a)
      const radius = (87 + layer * 25) / Math.max(0.001, Math.abs(dx), Math.abs(dz))
      const u = dx * radius,
        v = dz * radius
      const y = Math.max(0, v - 48) * 0.71
      const fold = fb(u * 0.045, v * 0.059)
      const shoulder = fb(u * 0.013 + layer * 3.1, v * 0.018)
      const crest = 13.4 + layer * 7 + 10.6 * shoulder + fold * 5.6 + 2.3 * fb(u * 0.183, v * 0.136)
      for (let j = 0; j <= rows; j++) {
        const t = j / rows,
          broken = fb(u * 0.113 + t * 0.63, v * 0.163 + t * 0.87)
        const back = (16 + layer * 4) * Math.sin(Math.PI * (t - 0.35)) + fold * 6 + t * broken * 2.7
        const h = (crest + 6) * t + Math.max(0, 1 - 4 * (t - 0.5) ** 2) * broken * 3.5
        p.setXYZ(j * (n + 1) + i, u + dx * back, y - 7 + h, v + dz * back)
      }
    }
    shell.computeVertexNormals()
    m.ink(shell, (x, y, z) => {
      const height = clamp((y - Math.max(0, z - 48) * 0.71) / (18 + layer * 7))
      const rust = clamp((x - 24) * 0.035)
      const grey = color([0x315d69, 0x548998, 0x88acba][layer]).lerp(color(0xc7d5c6), height ** 2 * 0.68)
      return grey
        .lerp(color([0x493539, 0x604242, 0x8a5642][layer]), rust)
        .multiplyScalar(
          0.93 +
            0.18 * fb(0.45 * x + 0.15 * y, 0.28 * z) +
            0.12 * Math.cos(x * 0.46 + y * 0.18 + z * 0.48)
        )
    })
    const o = m.mesh(w.paint)
    o.name = 'Дальний кряж'
    w.scene.add(o)
  }
}

export function spur(m, x, z, w, h, d, tilt = 0) {
  const r = randomSeed(Math.floor(x * 342351 - z * 27132))
  const q = r(0, 6.28),
    shape = r(),
    rise = clamp((-z - 66) * 0.027)
  const y0 = Math.max(0, z - 50) * 0.64
  // Vary a family of low saddles, rounded escarpments, and split needles.
  const height = (h + 3.8) * (shape < 0.49 ? 0.68 : shape < 0.88 ? 1.04 : 1.39) * (1 + rise * 0.23)
  const taper = shape < 0.49 ? 0.73 : shape < 0.88 ? 0.41 : 0.87
  const cols = 28,
    rows = 16
  const geo = new T.BufferGeometry()
  const p = new T.BufferAttribute(new Float32Array((rows + 1) * cols * 3), 3)
  geo.setAttribute('position', p)
  const c = Math.cos(q),
    s = Math.sin(q)
  const groove = r(0.074, 0.23)
  for (let i = 0; i < cols; i++) {
    const a = (i * Math.PI * 2) / cols,
      u = Math.cos(a),
      v = Math.sin(a)
    for (let j = 0; j <= rows; j++) {
      const t = 1 - j / rows,
        f = 1 - t ** 1.4
      const line = a + t * 0.28
      const strata = 0.038 * Math.sin(t * 19 + q + u) + 0.023 * Math.cos(t * 39 + v * 3 + q)
      const scallop =
        Math.sin(4 * line + q + t * 0.78) * groove +
        0.093 * Math.sin(9 * line + q) +
        0.056 * Math.cos(12 * line - q)
      const width = f ** taper * (0.91 + scallop + strata + 0.15 * Math.cos(2 * line + q))
      const cut = f ** 0.42 * (0.087 * Math.sin(2 * line + q) + 0.047 * Math.cos(5 * a))
      const lift = t * (1 + cut + 0.078 * f * Math.cos(13 * t + q + u))
      p.setXYZ(
        j * cols + i,
        x + w * (width * u + tilt * t + 0.16 * s * Math.sin(3.9 * t)),
        y0 - 3.8 + height * lift,
        z + d * (width * v + 0.22 * t * s + 0.11 * c * Math.sin(5 * t))
      )
    }
  }
  // Open base, welded longitudinal seam.
  const index = []
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      const a = j * cols + i,
        b = a - i + ((i + 1) % cols)
      if (j) index.push(a, b, a + cols)
      index.push(b, b + cols, a + cols)
    }
  geo.setIndex(index)
  geo.computeVertexNormals()
  const tint = color(x > 37 ? 0x392c32 : x < -38 ? 0x2c656e : 0x376381)
  const chalk = color(x > 37 ? 0xbb6850 : 0xa9c5bd)
  m.ink(geo, (u, y, v) => {
    const t = (y - y0 + 3.8) / height
    const shell = fb(u * 0.19 + 0.03 * y, v * 0.38)
    const k = clamp((t - 0.49) * 1.22 + shell * 0.46)
    return tint
      .clone()
      .lerp(chalk, k * 0.75)
      .multiplyScalar(
        0.87 + 0.16 * shell + 0.13 * Math.sin(q) + 0.091 * Math.sin(y * 1.79 + u * 0.34 + v * 0.49)
      )
  })
}
