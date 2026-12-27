import { MathUtils } from 'three'
import { TAU, color, fb } from '../../paint.js'
import { rings } from '../sculpt.js'
import { chain, pulse } from '../rig.js'
import { leaf } from './seat.js'

const { smoothstep } = MathUtils
// Height, centre x, major and minor radii. The crimson band is woven
// into the same skin as the breast. Rows 10–14 turn over its two hems.
const sections = [
  [8.128, -0.14, 0.003, 0.003],
  [8.146, -0.15, 0.46, 0.49],
  [8.253, -0.164, 0.715, 0.652],
  [8.486, -0.204, 0.929, 0.796],
  [8.701, -0.238, 1.017, 0.886],
  [8.931, -0.29, 1.062, 0.941],
  [9.103, -0.347, 1.053, 0.947],
  [9.225, -0.379, 1.016, 0.922],
  [9.334, -0.411, 0.967, 0.875],
  [9.395, -0.428, 0.937, 0.849],
  [9.405, -0.43, 0.95, 0.863],
  [9.416, -0.433, 0.955, 0.866],
  [9.5, -0.453, 0.93, 0.838],
  [9.587, -0.475, 0.926, 0.833],
  [9.602, -0.48, 0.922, 0.826],
  [9.612, -0.484, 0.91, 0.81],
  [9.668, -0.501, 0.931, 0.817],
  [9.824, -0.535, 0.956, 0.809],
  [9.963, -0.571, 0.939, 0.746],
  [10.08, -0.608, 0.867, 0.69],
  [10.136, -0.639, 0.805, 0.655],
  [10.148, -0.648, 0.807, 0.663],
  [10.185, -0.667, 0.776, 0.645],
  [10.2, -0.674, 0.74, 0.612],
  [10.293, -0.72, 0.636, 0.548],
  [10.455, -0.82, 0.503, 0.451],
  [10.669, -0.986, 0.338, 0.362],
]

// Three successive lengths continue the left-pointing stitches around
// the hidden side. Split only the UV seam, preserving the smooth normals
// and exactly the same blend of joints on either side.
export function mantle(m) {
  const count = m.world.cpu ? 20 : 40
  const n = 3 * count
  const angle = (i) => (TAU * (i % n)) / n - 1.41
  const g = rings(
    m,
    sections.length,
    n,
    (j, theta) => {
      const [h, x, r, d] = sections[j]
      const a = theta - 1.41
      const u = Math.sin(a),
        v = Math.cos(a)
      const belt = smoothstep(j, 5, 9) * (1 - smoothstep(j, 15, 19))
      const collar = smoothstep(j, 16, 20) * (1 - smoothstep(j, 23, 26))
      const tuck =
        (0.022 * Math.sin(9 * a + 2.5 * h) + 0.011 * Math.sin(17 * a - 3 * h)) *
        (1 - belt) *
        smoothstep(j, 2, 6) *
        (1 - smoothstep(j, 19, 23))
      const tilt = 0.109 * u + 0.026 * Math.cos(2 * a + 1.04)
      const y = h + belt * tilt + collar * (0.162 * u - 0.069 * v) + 0.038 * u * smoothstep(j, 5, 8)
      return [x + (r + tuck) * u, y, 0.209 + (d + tuck) * v]
    },
    (x, y, z, i) => {
      const j = Math.floor(i / n)
      if (j >= 10 && j <= 14) return color(j === 10 || j === 14 ? 0x701f13 : 0xebc181)
      if (j === 21 || j === 22) return color(0x10151c)
      const light = 0.32 + 0.21 * Math.sin(angle(i)) + 0.21 * smoothstep(j, 14, 19)
      const stroke = 0.14 * fb(25 * x + 15 * z, 48 * y - 24 * x)
      return color(0x09365b)
        .lerp(color(0x56abdc), light + stroke)
        .multiplyScalar(j === 9 || j === 15 ? 0.48 : 1.03)
    }
  )
  chain(
    g,
    n,
    [0, 12, 13, 14, 15, 0],
    [3, 6, 12, 18, 22, 26].map((j) => j / (sections.length - 1))
  )
  // Only the first arc is completely visible on the panel. Stay inside
  // the blue between the bracing hand, the arm, the collar and the band.
  leaf(g, (x, y, z, i) => {
    const j = Math.floor(i / n),
      q = (i % count) / count
    const u = 63 + 263 * q
    const mid = 230 - 31 * q * q
    const arc = Math.floor((i % n) / count)
    const gain = (arc === 0 ? 1 : 0.74) * smoothstep(Math.min(q, 1 - q), 0, 0.22)
    if (j >= 10 && j <= 14) return [u, mid + [13, 11, 0, -11, -13][j - 10], 0.99]
    if (j === 21 || j === 22) return [u, 116, 0]
    if (j < 10) return [u, mid + 21 + Math.min(40, (9 - j) * 11), gain * 0.72 * smoothstep(j, 3, 6)]
    const top = 125 - 30 * q * q
    const t = Math.min(1, (j - 15) / 5)
    return [u, MathUtils.lerp(mid - 22, top, t), gain * (j > 22 ? 0.34 : 0.86)]
  })
  // Expand the three closing columns only. Each triangle ending one
  // repeat must sample its last texel, not traverse the whole atlas.
  const extra = 3 * sections.length
  for (const [name, attr] of Object.entries(g.attributes)) {
    const size = attr.itemSize
    const data = new attr.array.constructor(attr.array.length + extra * size)
    data.set(attr.array)
    const out = new attr.constructor(data, size)
    for (let k = 0; k < extra; k++) {
      const i = k * count
      out.copyAt(attr.count + k, attr, i)
      if (name === 'art') {
        const j = Math.floor(k / 3)
        const prev = j * n + ((i + n - 1) % n)
        out.setXYZ(
          attr.count + k,
          2 * attr.getX(prev) - attr.getX(prev - 1),
          2 * attr.getY(prev) - attr.getY(prev - 1),
          j >= 10 && j <= 14 ? 0.99 : 0
        )
      }
    }
    g.setAttribute(name, out)
  }
  for (let i = 0; i < g.index.count; i += 6) {
    if (g.index.getX(i) % count !== count - 1) continue
    for (const k of [1, 3, 4]) {
      const v = g.index.getX(i + k)
      g.index.setX(i + k, n * sections.length + v / count)
    }
  }
  return g
}

export const gulps = [8.64, 15.38]
// The first contraction starts just under the bill. Each successive
// section opens later and settles before the weight falls into the pit.
export function passage(bones, { t, breath, release, catchWeight }) {
  for (let i = 0; i < 4; i++) {
    const at = 3 - i
    const dt = t - gulps[t < 13 ? 0 : 1] - 0.365 * at
    const wave = pulse(dt, -0.46, 0, 0.088, 0.927) * (t < 13 ? 1 : 0.872)
    const [y, x] = sections[[6, 12, 18, 22][i]]
    const width = (0.103 * wave + 0.021 * breath) * (i === 1 ? 0.77 : 1)
    const dy = -0.043 * release - 0.033 * catchWeight - 0.028 * wave
    bones[12 + i]
      .makeScale(1 + width, 1, 1 + width * 1.21)
      .setPosition(-width * x - 0.034 * wave, dy, -0.209 * width * 1.21)
  }
}
