import * as T from 'three'
import { Model } from './art.js'
import { rings, sweep } from './sculpt.js'
import { X, Z } from './map.js'
import { terrainY } from './grove.js'
import { color, clamp } from '../paint.js'
import { predators } from './shieldPack.js'
import { knight } from './shieldKnight.js'

const red = 0xae4036,
  oxblood = 0x651d18,
  pale = 0xe5b69a
const u = 1701,
  v = 457

// Around (1701,426), atlas 111. The disc is read as a gigantic host
// in NTR's account. The underside and the split around the knight's
// waist are reconstructed. No shield boss, handle or metal edging.
function wafer(m) {
  const section = [
    [0, -0.051],
    [0, -0.015],
    [0.004, -0.005],
    [0.013, 0],
    [0.081, 0],
    [0.203, 0],
    [0.44, 0],
    [0.63, 0],
    [0.88, 0],
    [0.97, 0],
    [0.989, -0.002],
    [0.997, -0.005],
    [1, -0.014],
    [1, -0.024],
    [0.999, -0.032],
    [1, -0.041],
    [0.997, -0.053],
    [0.997, -0.066],
    [0.994, -0.073],
    [0.978, -0.077],
    [0.91, -0.077],
    [0.73, -0.077],
    [0.37, -0.077],
    [0.086, -0.077],
    [0.008, -0.071],
    [0, -0.064],
    [0, -0.051],
  ]
  const n = m.world.cpu ? 84 : 144
  rings(
    m,
    section.length,
    n,
    (i, t) => {
      const [r, y] = section[i],
        a = -Math.sin(t),
        b = Math.cos(t)
      const grain = (0.002 * Math.cos(47 * t) + 0.003 * Math.sin(29 * t)) * r * r
      return [
        T.MathUtils.lerp(-0.17 + 0.184 * a, 1.697 * a, r),
        y + (i >= 10 && i <= 18 ? grain : 0),
        T.MathUtils.lerp(0.172 + 0.154 * b, 1.635 * b, r),
      ]
    },
    (x, y, z, i) => {
      const row = Math.floor(i / n),
        front = clamp(0.49 + 0.44 * z - 0.13 * x)
      const shades = color(red).lerp(color(pale), 0.93 * front ** 2)
      const stain = Math.exp(-((x + 0.12) ** 2 * 2.77 + (z - 0.16) ** 2 * 2.42))
      const crease = 0.049 * Math.cos(43 * x + 22 * z) + 0.055 * Math.cos(29 * z - 12 * x)
      return shades
        .lerp(color(oxblood), clamp(0.66 * stain + 0.39 * (row > 17) + crease))
        .multiplyScalar([12, 15, 17].includes(row) ? 0.66 : 1)
    }
  )
}

const steel = (x, y, z) =>
  color(0x92a6a7).lerp(color(0xe0e1c8), clamp(-y * 0.72 + 0.056 * Math.sin(52 * x + 113 * y)))
function knife(m) {
  // The spine of the other knife lies against the underside. The
  // sharpened edge descends to a point on the spectator's left.
  const sections = [
    [-2.316, -1.181, -1.179, 0.001],
    [-2.25, -1.161, -1.014, 0.014],
    [-2.113, -1.116, -0.789, 0.022],
    [-1.96, -1.065, -0.595, 0.031],
    [-1.725, -1.002, -0.386, 0.041],
    [-1.42, -0.909, -0.226, 0.048],
    [-1.135, -0.837, -0.101, 0.054],
    [-0.855, -0.765, -0.117, 0.056],
    [-0.462, -0.664, -0.089, 0.058],
    [0.05, -0.539, -0.078, 0.061],
    [0.65, -0.393, -0.078, 0.061],
    [1.171, -0.27, -0.085, 0.06],
    [1.705, -0.175, -0.094, 0.051],
  ]
  const face = [
    [0, 0],
    [0.02, 0.34],
    [0.11, 0.86],
    [0.17, 1],
    [0.67, 1],
    [0.89, 1],
    [0.96, 0.84],
    [1, 0.61],
  ]
  const loop = [
    ...face,
    ...face
      .slice(1)
      .reverse()
      .map(([q, b]) => [q, -b]),
  ]
  // Wider at the shoulder, concealed by the carved wooden grip.
  const rise = [0.0, 0.01, 0.021, 0.031, 0.041, 0.06, 0.085, 0.118, 0.151, 0.174, 0.218, 0.26, 0.29]
  const g = rings(
    m,
    sections.length,
    loop.length,
    (j, t) => {
      const [x, lo, hi, d] = sections[j],
        [q, k] = loop[Math.round((t * loop.length) / (2 * Math.PI))]
      return [x, T.MathUtils.lerp(lo - rise[j], hi, q), -0.281 - k * d]
    },
    (x, y, z, i) => {
      const j = i % loop.length,
        k = Math.min(j, loop.length - j)
      return steel(x, y, z).multiplyScalar([1.62, 1.39, 1.07, 1, 0.87, 0.74, 0.82, 0.97][k])
    }
  )
  m.wash(g, [1707, 453, 5, 5], 0.21)
  const mark = 0x2c312e
  m.curl(
    [
      [0.991, -0.216, -0.219],
      [1.022, -0.259, -0.219],
      [1.027, -0.299, -0.219],
      [1.009, -0.355, -0.219],
    ],
    [0.002, 0.009, 0.01, 0.002],
    mark,
    12,
    7
  )
  m.curl(
    [
      [1.018, -0.252, -0.218],
      [1.073, -0.228, -0.218],
      [1.096, -0.252, -0.218],
      [1.085, -0.275, -0.218],
      [1.038, -0.294, -0.218],
      [1.097, -0.28, -0.218],
      [1.116, -0.327, -0.218],
      [1.066, -0.342, -0.218],
      [1.025, -0.323, -0.218],
    ],
    [0.005, 0.01, 0.009, 0.007, 0.008, 0.011, 0.01, 0.009, 0.004],
    mark,
    30,
    7
  )
  const haft = [
    [1.523, -0.242, -0.281, 0.004, 0.054],
    [1.549, -0.24, -0.281, 0.144, 0.087],
    [1.583, -0.245, -0.281, 0.161, 0.103],
    [1.688, -0.223, -0.281, 0.176, 0.109],
    [1.809, -0.191, -0.281, 0.157, 0.089],
    [1.87, -0.164, -0.281, 0.131, 0.084],
    [2.16, -0.123, -0.281, 0.14, 0.093],
    [2.62, -0.057, -0.281, 0.155, 0.108],
    [3.08, -0.001, -0.281, 0.169, 0.122],
    [3.28, 0.041, -0.281, 0.186, 0.131],
    [3.45, 0.096, -0.281, 0.211, 0.141],
    [3.557, 0.128, -0.281, 0.23, 0.147],
    [3.643, 0.124, -0.281, 0.211, 0.135],
    [3.698, 0.12, -0.281, 0.175, 0.112],
    [3.753, 0.114, -0.281, 0.11, 0.081],
    [3.77, 0.112, -0.281, 0.011, 0.012],
  ]
  const hilt = sweep(
    m,
    haft,
    (x, y, z, i) =>
      color(0x532e18).lerp(
        color(0x946a3b),
        clamp(0.27 + 0.114 * Math.cos(133 * y - 11 * x) + 0.156 * Math.sin(36 * z + 28 * y - 6 * x))
      ),
    m.world.cpu ? 22 : 40
  )
  hilt.computeVertexNormals()
  for (const j of [3, 6, 7, 8, 10]) {
    const [x, y, z, , d] = haft[j]
    m.rod([x, y, z - d - 0.008], [x, y, z + d + 0.008], 0.023, 0.023, 0xd2c399, 12)
    for (const s of [-1, 1]) m.oval([x, y, z + s * d], [0.033, 0.033, 0.016], 0xd5c698, [], 15)
  }
  m.curl(
    [
      [3.5, 0.301, -0.281],
      [3.581, 0.33, -0.281],
      [3.695, 0.263, -0.281],
      [3.757, 0.119, -0.281],
      [3.673, -0.016, -0.281],
    ],
    [0.006, 0.031, 0.028, 0.022, 0.005],
    0xc6cec1,
    21,
    10
  )
}

export function shieldCourt(w) {
  const m = new Model(w, u, v, 'Розовый диск над вторым ножом')
  wafer(m)
  knife(m)
  const altitude = terrainY(w.ground, X(u), Z(v)) + 3.83
  const root = m.place(1, 0, 0, altitude)
  root.rotation.set(0.103, 0, 0.071)
  knight(w, root)
  predators(w, root)
  return root
}
