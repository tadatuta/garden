import { MathUtils } from 'three'
import { Model } from '../../world/art.js'
import { terrainY } from '../../world/grove.js'
import { color, fb, TAU } from '../../paint.js'
import { rings, sweep, placeParts } from '../../world/sculpt.js'
const u = 1765,
  v = 465
const { sin, cos } = Math
const bronze = 0x795036
const part = (w, name) => new Model(w, u, v, name)
function finish(m) {
  return m.place()
}
function glazed(m) {
  // Flared foot, narrow belly, two cup handles and a folded open lip.
  // Crumbs of light pick out the raised droplets on the brown slip.
  const path = [
    [0.003, 0.018],
    [0.797, 0.018],
    [0.853, 0.069],
    [0.836, 0.114],
    [0.711, 0.18],
    [0.658, 0.267],
    [0.685, 0.415],
    [0.805, 1.461],
    [0.916, 2.108],
    [0.918, 2.36],
    [0.898, 2.578],
    [0.81, 2.714],
    [0.632, 2.809],
    [0.614, 2.938],
    [0.675, 3.151],
    [0.716, 3.175],
    [0.748, 3.22],
    [0.735, 3.266],
    [0.686, 3.281],
    [0.638, 3.264],
    [0.584, 3.085],
    [0.528, 2.857],
    [0.648, 2.701],
    [0.757, 2.542],
    [0.806, 2.298],
    [0.736, 1.717],
    [0.574, 0.365],
    [0.391, 0.21],
    [0.005, 0.21],
  ]
  const surface = (x, y, z, i) => {
    const a = Math.atan2(x, z)
    const inner = i >= 19 * 88
    const highlights = Math.max(0, cos(3 * a - 2.06)) ** 8
    const band = Math.max(0, cos(a * 6 + 0.28 * y)) ** 2
    return color(y < 0.204 ? 0x45413b : bronze).multiplyScalar(
      (0.69 +
        0.13 * sin(y * 217 + 0.6 * sin(4 * a)) +
        0.12 * fb(x * 36, y * 52) +
        0.31 * highlights +
        0.24 * band) *
        (inner ? 0.31 : 1)
    )
  }
  rings(
    m,
    path.length,
    88,
    (j, a) => {
      const [r, h] = path[j],
        radius = r * (1 + 0.007 * cos(5 * a + h) + 0.0025 * sin(11 * a - h))
      return [radius * sin(a), h + 0.005 * sin(4 * a), radius * cos(a)]
    },
    surface
  )
  for (const [h, r] of [
    [0.135, 0.803],
    [0.174, 0.719],
    [2.755, 0.742],
    [2.813, 0.638],
    [3.216, 0.742],
  ]) {
    m.ring([0, h, 0], r, 0.013, 0x936447, undefined, 66)
  }
  for (let j = 0; j < 16; j++) {
    const h = 0.5 + 0.166 * j
    const k = path.findIndex((pair) => pair[1] > h)
    const top = path[k],
      bottom = path[k - 1]
    const radius = MathUtils.lerp(bottom[0], top[0], (h - bottom[1]) / (top[1] - bottom[1]))
    const count = j < 13 ? 29 : 22
    for (let i = 0; i < count; i++) {
      const a = (TAU * (i + 0.5 * (j % 2))) / count + 0.033 * cos(i * 43 + j * 7)
      const r = 0.025 + 0.008 * sin(7 * i - j)
      m.oval(
        [sin(a) * radius, h + 0.043 * sin(a * 7 + j), cos(a) * radius],
        [r, 0.038, r],
        0x382821,
        [],
        8
      )
      if (!m.world.cpu || j % 2)
        m.oval(
          [
            sin(a) * (radius + 0.013) - 0.007,
            h + 0.023 + 0.043 * sin(a * 7 + j),
            cos(a) * (radius + 0.013),
          ],
          [0.011, 0.012, 0.011],
          0xbe8c60,
          [],
          7
        )
    }
  }
  for (let i = 0; i < 8; i++) {
    const a = (TAU * (i + 0.5)) / 8
    const start = m.shapes.length
    sweep(
      m,
      [
        [0, 2.755, 0.697, 0.102, 0.073],
        [0, 2.747, 0.826, 0.113, 0.083],
        [0, 2.628, 0.986, 0.129, 0.08],
        [0, 2.412, 1.002, 0.103, 0.068],
        [0, 2.296, 0.897, 0.097, 0.064],
      ],
      0x55331f,
      15,
      [1, 0, 0]
    )
    m.oval([0, 2.323, 0.922], [0.103, 0.142, 0.06], 0x6c3b29)
    placeParts(m, start, [0, 0, 0], [0, a, 0])
  }
}
// The ladder rests on the inside floor. At the narrowest neck both
// stiles and the ends of the rungs have to stay inside the ceramic.
const rung = (j, d = 0) => [
  -0.147 + (0.485 * j) / 16 + d * 0.189,
  0.21 + 0.251 * j,
  0.004 - (0.213 * j) / 16,
]
function ladder(m) {
  for (const d of [-1, 1]) {
    m.rod(rung(0, d), rung(16, d), 0.032, 0.023, 0x77634c, 10)
    for (let j = 1; j < 16; j++) {
      const [x, y, z] = rung(j, d)
      if (d < 0) m.rod([x - 0.033, y, z + 0.014], [x + 0.411, y, z + 0.014], 0.021, 0.018, 0xbca880, 10)
      m.oval([x, y, z + 0.03], [0.025, 0.018, 0.016], 0x40362b)
    }
  }
}
export function ewerCourt(w) {
  const m = part(w, 'Кувшин под вторым ножом')
  glazed(m)
  ladder(m)
  const root = finish(m)
  w.block(root.position.x, root.position.z, 1.087)
  // Level the heavy foot ring on a small spreading bed of earth.
  const earth = part(w, 'Опора кувшина')
  rings(
    earth,
    3,
    49,
    (i, a) => {
      const r = [1.053, 0.797, 0.001][i]
      const x = r * sin(a),
        z = r * cos(a)
      const ground = w.ground
        ? terrainY(w.ground, root.position.x + x, root.position.z + z) - root.position.y
        : 0
      return [x, i === 0 ? ground - 0.036 : 0.041, z]
    },
    0x36271c
  )
  earth.place()
  return root
}
