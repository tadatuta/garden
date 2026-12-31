import { deferSpan } from './nativeSpan.js'
import { section, casting, fitSkull } from './cast.js'
import { color } from '../paint.js'
import { sweep, rings } from './sculpt.js'

const bell = (a, b = 0) => Math.exp(-a * a - b * b)
const rose = color(0xad5c44),
  clay = color(0x986849),
  ivory = color(0xffedcb)

// The palace figures are too small to need the portrait rig. Carry the
// folds in the existing sweep, with a local axis even in a headstand.
export function miniatureTorso(m, rows, tint, n, axis, heights, female = false) {
  const model = casting(m, female)
  const g = sweep(m, rows, tint, n, axis)
  const { position: p, color: c } = g.attributes
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const j = Math.floor(i / n),
      h = heights[j]
    const a = (2 * Math.PI * (i % n)) / n
    const u = Math.abs(Math.sin(a)),
      v = Math.cos(a)
    const rear = Math.max(0, -v),
      front = Math.max(0, v)
    const cheek = rear * bell((u - 0.49) / 0.36, (h - 0.005) / 0.147)
    const seam = rear * bell(u / 0.202, (h - 0.01) / 0.184)
    const fold = rear * bell((u - 0.46) / 0.42, (h + 0.109) / 0.067)
    const hip = front * bell((h - 0.03 - 0.102 * u) / 0.075, (u - 0.46) / 0.46)
    const lumbar = rear * bell(u / 0.224, (h - 0.5) / 0.405)
    const blade = rear * bell((u - 0.52) / 0.338, (h - 0.799) / 0.182)
    const breast = front * bell((u - 0.413) / 0.351, (h - 0.744) / 0.137)
    const margin = front * bell((u - 0.42) / 0.39, (h - 0.62) / 0.077)
    const belly = front * bell(u / 0.45, (h - 0.236) / 0.212)
    const navel = front * bell(u / 0.166, (h - 0.325) / 0.063)
    const collar = front * bell((h - 0.9 - 0.054 * u) / 0.072, (u - 0.471) / 0.47)
    const gain =
      section(model, 4, h, a) +
      0.178 * cheek -
      0.115 * seam -
      0.058 * fold -
      0.051 * hip -
      0.069 * lumbar +
      0.094 * blade +
      (female ? 0.308 : 0.115) * breast -
      0.053 * margin +
      0.087 * belly -
      0.048 * navel +
      0.042 * collar
    const [x, y, z] = rows[j]
    p.setXYZ(i, x + (p.getX(i) - x) * gain, y + (p.getY(i) - y) * gain, z + (p.getZ(i) - z) * gain)
    dye
      .fromBufferAttribute(c, i)
      .lerp(rose, 0.076 * cheek + 0.106 * breast)
      .lerp(clay, 0.24 * seam + 0.164 * fold + 0.13 * hip + 0.17 * margin + 0.22 * navel + 0.16 * lumbar)
      .lerp(ivory, 0.144 * collar + 0.123 * blade + 0.107 * belly)
      .multiplyScalar(1 + 0.025 * Math.sin(x * 32 + z * 19 + 3 * a + 4 * h))
    c.setXYZ(i, dye.r, dye.g, dye.b)
  }
  g.computeVertexNormals()
  deferSpan(g, model, 4, n)
}

// Model eyelids, nose and lip line on one surface, so the face stays
// closed when seen from the side. The hair and gaze are posed separately.
export function miniatureSkull(m, skin, seed) {
  const profile = [
    [-0.123, 0.001, 0.001, 0.039],
    [-0.112, 0.044, 0.048, 0.042],
    [-0.086, 0.065, 0.074, 0.021],
    [-0.065, 0.074, 0.087, 0.009],
    [-0.049, 0.082, 0.091, 0.003],
    [-0.035, 0.086, 0.095, 0.001],
    [-0.023, 0.088, 0.096, 0],
    [-0.009, 0.09, 0.099, -0.004],
    [0.013, 0.091, 0.1, -0.004],
    [0.047, 0.09, 0.095, -0.005],
    [0.088, 0.08, 0.082, -0.007],
    [0.118, 0.05, 0.049, -0.008],
    [0.126, 0.001, 0.001, -0.009],
  ]
  const variation = Math.sin(seed * 17)
  const face = rings(
    m,
    profile.length,
    m.world.cpu ? 18 : 28,
    (j, a) => {
      const [y, w, r, d] = profile[j]
      const v = Math.cos(a),
        x = w * Math.sin(a),
        u = Math.abs(x),
        front = Math.max(0, v)
      const ridge = bell(x / 0.014, (y + 0.033) / 0.029)
      const wing = bell((u - 0.013) / 0.009, (y + 0.044) / 0.009)
      const socket = bell((u - 0.038) / 0.02, (y + 0.008) / 0.014)
      const arch = bell((u - 0.051) / 0.021, (y + 0.029) / 0.016)
      const lip = bell(x / 0.024, (y + 0.065) / 0.01)
      return [
        x * (1 + 0.054 * variation * bell((y + 0.085) / 0.026)),
        y,
        d +
          r * v +
          front *
            ((0.021 + 0.003 * variation) * ridge +
              0.009 * wing -
              0.005 * socket +
              0.007 * arch +
              0.006 * lip),
      ]
    },
    (x, y, z) => {
      const f = Math.max(0, z * 10),
        u = Math.abs(x)
      const blush = bell((u - 0.047) / 0.03, (y + 0.034) / 0.023)
      const brow = bell((u - 0.036) / 0.022, (y + 0.01) / 0.017)
      return color(skin)
        .lerp(rose, 0.24 * f * blush)
        .lerp(clay, 0.24 * f * brow + 0.126 * bell((y + 0.108) / 0.017))
        .lerp(ivory, 0.17 * f * bell((y - 0.03) / 0.038))
    }
  )
  for (const d of [-1, 1]) {
    const x = d * 0.037
    // The slit follows the cheek in plan. Its ends tuck under the lids.
    m.oval([x, -0.009, 0.082], [0.016, 0.0056, 0.006], 0xe1ceab, [0, d * 0.41, 0.04 * d], 9)
    m.oval([x + 0.002 * variation, -0.009, 0.086], [0.005, 0.0054, 0.0034], 0x38231d, [0, d * 0.41, 0], 8)
    m.curl(
      [
        [0.019 * d, -0.01, 0.092],
        [0.037 * d, -0.003, 0.086],
        [0.054 * d, -0.009, 0.072],
      ],
      [0.001, 0.0027, 0.001],
      0x744d36,
      6,
      4
    )
  }
  m.curl(
    [
      [-0.024, -0.064, 0.091],
      [0, -0.066, 0.102],
      [0.024, -0.064, 0.091],
    ],
    [0.001, 0.0038, 0.001],
    0x954f3a,
    7,
    5
  )
  fitSkull(face, 0.126)
}
