import { rings, placeParts, tone } from './sculpt.js'
import { color, clamp, TAU } from '../paint.js'
import { ivory, teal, gold } from './art.js'

export const skins = [0xefd4a9, 0xe4bd90, 0xf3d9b4, 0x875033, 0xb87a53, 0x98816c]
const shades = [0x956437, 0x583625, 0xc68a42, 0x2e1c16, 0x3e231b, 0x36261c]
const bump = (x, y) => Math.exp(-x * x - y * y)
// Slices from chin to crown. The profile changes across the temples,
// the cheekbones and the plane beside the mouth.
const cranium = [
  [-0.96, 0.037, 0.06, 0.36],
  [-0.917, 0.21, 0.25, 0.251],
  [-0.831, 0.34, 0.44, 0.126],
  [-0.685, 0.45, 0.574, 0.049],
  [-0.56, 0.507, 0.634, 0.012],
  [-0.49, 0.535, 0.66, 0.003],
  [-0.376, 0.58, 0.688, -0.021],
  [-0.344, 0.593, 0.702, -0.033],
  [-0.302, 0.608, 0.707, -0.025],
  [-0.241, 0.642, 0.726, -0.043],
  [-0.193, 0.655, 0.734, -0.047],
  [-0.129, 0.668, 0.745, -0.051],
  [-0.05, 0.671, 0.758, -0.062],
  [0.034, 0.665, 0.755, -0.069],
  [0.114, 0.662, 0.762, -0.063],
  [0.202, 0.681, 0.784, -0.046],
  [0.32, 0.686, 0.781, -0.045],
  [0.48, 0.655, 0.74, -0.052],
  [0.64, 0.59, 0.664, -0.065],
  [0.789, 0.494, 0.541, -0.074],
  [0.899, 0.342, 0.36, -0.09],
  [0.964, 0.188, 0.196, -0.092],
  [1, 0.006, 0.006, -0.09],
]
function features(m, k, c, wig, hero) {
  const shade = color(c),
    pale = k === 0 || k === 2
  const complexion = (x, y, z) => {
    const u = Math.abs(x),
      front = clamp(z * 2)
    const cheek = front * bump((u - 0.381) / 0.213, (y + 0.225) / 0.19)
    const shadeEye = front * bump((u - 0.255) / 0.209, (y - 0.051) / 0.119)
    const highlight = front * bump(x / 0.327, (y - 0.332) / 0.412)
    const jaw = clamp((-y - 0.468) * 1.2)
    return shade
      .clone()
      .lerp(color(0xb45335), 0.31 * cheek)
      .multiplyScalar(1 - 0.18 * shadeEye + 0.065 * highlight - 0.21 * jaw)
  }
  const face = rings(
    m,
    cranium.length,
    hero ? 62 : m.world.cpu ? 34 : 44,
    (j, t) => {
      // Spend more of the profile on the bridge of the nose and the lips.
      t -= 0.725 * Math.sin(t)
      const [y, rx, rz, cz] = cranium[j],
        x = Math.sin(t) * rx,
        u = Math.abs(x)
      const front = Math.max(0, Math.cos(t)),
        a = (u - 0.26) / 0.176
      let z = cz + Math.cos(t) * rz
      z +=
        front *
        (0.048 * bump(a, (y - 0.182) / 0.075) -
          0.065 * bump(a, (y - 0.041) / 0.084) +
          0.043 * bump((u - 0.378) / 0.162, (y + 0.146) / 0.122) +
          0.061 * bump(x / 0.26, (y + 0.465) / 0.152) +
          0.063 * bump(x / 0.247, (y + 0.792) / 0.127) +
          (0.138 + (k % 2 ? 0.027 : 0)) * bump(x / 0.081, (y + 0.158) / 0.227) +
          0.102 * bump(x / 0.086, (y + 0.259) / 0.084) +
          0.044 * bump((u - 0.08) / 0.053, (y + 0.28) / 0.057))
      return [x, y, z]
    },
    complexion
  )
  if (k < 3 && !hero) {
    m.wing = 1
    m.wash(
      face,
      [
        [770, 774, 15, 23],
        [785, 767, 14, 22],
        [800, 766, 14, 22],
      ][k],
      0.22
    )
  }
  for (const d of [-1, 1]) {
    m.oval([d * 0.079, -0.292, 0.743], [0.051, 0.04, 0.051], tone(c, 0.94), [], 11)
    m.oval([d * 0.078, -0.311, 0.786], [0.025, 0.01, 0.014], 0x603729, [0.52, d * 0.32, 0], 8)
    const x = d * 0.265,
      y = 0.038 + (k % 2 ? 0.001 : 0.016)
    m.oval([x, y, 0.607], [0.156, 0.059, 0.049], 0xe7cead, [0, d * 0.361, -0.026 * d], 15)
    const pupil = x - 0.014 + 0.013 * Math.sin(k * 4.3)
    m.oval([pupil, y + 0.007, 0.651], [0.048, 0.055, 0.017], 0x573a25, [0, 0.36 * d, 0], 13)
    m.oval([pupil, y + 0.009, 0.664], [0.029, 0.042, 0.011], 0x221b17, [0, 0.36 * d, 0], 11)
    m.oval([pupil - 0.013, y + 0.022, 0.674], [0.01, 0.012, 0.007], ivory, [], 7)
    const lid = [
      [0.115 * d, y - 0.016, 0.661],
      [0.192 * d, y + 0.026, 0.685],
      [0.268 * d, y + 0.047, 0.662],
      [0.35 * d, y + 0.034, 0.615],
      [0.422 * d, y + 0.017, 0.556],
    ]
    m.curl(lid, [0.008, 0.016, 0.017, 0.014, 0.003], 0x49301e, 12, 6)
    m.curl(
      lid.map(([x, y, z]) => [x, y + 0.027, z - 0.011]),
      [0.006, 0.027, 0.033, 0.026, 0.005],
      tone(c, 0.96),
      12,
      6
    )
    m.curl(
      [
        [d * 0.109, y - 0.012, 0.656],
        [d * 0.268, y - 0.041, 0.648],
        [d * 0.412, y + 0.014, 0.553],
      ],
      [0.004, 0.014, 0.003],
      tone(c, 0.77),
      10,
      6
    )
    m.curl(
      [
        [0.093 * d, 0.159, 0.751],
        [0.201 * d, 0.182, 0.728],
        [0.29 * d, 0.189, 0.694],
        [0.408 * d, 0.166, 0.612],
        [0.504 * d, 0.117, 0.499],
      ],
      [0.01, 0.018, 0.021, 0.016, 0.003],
      tone(wig, 0.63),
      13,
      7
    )
    // Helix and concha of the ear.
    m.oval([d * 0.648, -0.092, -0.043], [0.095, 0.201, 0.113], c, [0.24, d * 0.18, 0], 14)
    m.oval([d * 0.727, -0.07, -0.035], [0.019, 0.131, 0.061], tone(c, 0.68), [0.2, 0, 0], 9)
    m.curl(
      [
        [d * 0.722, -0.16, 0.033],
        [d * 0.74, -0.043, 0.052],
        [d * 0.736, 0.055, -0.029],
        [d * 0.723, 0.018, -0.122],
        [d * 0.724, -0.151, -0.09],
      ],
      [0.017, 0.031, 0.027, 0.022, 0.009],
      tone(c, 1.04),
      12,
      6
    )
  }
  const lip = pale ? 0xa3513b : 0x8a4f3c
  m.curl(
    [
      [-0.188, -0.49, 0.646],
      [-0.071, -0.469, 0.723],
      [0, -0.481, 0.731],
      [0.07, -0.471, 0.724],
      [0.185, -0.492, 0.645],
    ],
    [0.006, 0.023, 0.016, 0.024, 0.004],
    lip,
    16,
    8
  )
  m.oval([0, -0.518, 0.698], [0.137, 0.034, 0.041], pale ? 0xd48165 : 0xab6350, [0.31], 14)
  m.curl(
    [
      [-0.189, -0.488, 0.642],
      [-0.073, -0.497, 0.735],
      [0, -0.503, 0.741],
      [0.074, -0.497, 0.732],
      [0.189, -0.491, 0.646],
    ],
    [0.002, 0.008, 0.009, 0.007, 0.001],
    0x512116,
    13,
    5
  )
}
function hair(m, h, k, length, hero) {
  const count = hero ? 44 : m.world.cpu ? 22 : 32
  const strand = (f, t) => {
    const part = Math.max(0, Math.cos(t))

    const fall = 1.338 - 0.859 * part ** 1.38 - 0.073 * Math.cos(5 * t) * part ** 5
    const a = t + 0.116 * Math.sin(f * 2.3) * part + 0.033 * Math.sin(f * 4 + t * 3)
    const y = 1.096 - fall * f ** 1.8
    const r =
      Math.sqrt(Math.max(0.0001, 1 - Math.max(0, (y - 0.25) / 0.846) ** 2)) *
      (1 + 0.024 * Math.sin(t * 11 + f * 4))
    return [0.772 * r * Math.sin(a), y, -0.074 + 0.892 * r * Math.cos(a)]
  }
  rings(
    m,
    12,
    count,
    (j, t) => strand(1 - j / 11, t),
    (x, y, z) => color(h).multiplyScalar(0.87 + 0.17 * Math.cos(x * 42 + y * 4 + z * 0.84) + 0.186 * y)
  )
  // Sweep strands from the centre part towards the temples.
  for (const side of [-1, 1])
    for (let j = 0; j < 7; j++) {
      const path = Array.from({ length: 9 }, (_, i) => {
        const t = i / 8
        const [x, y, z] = strand(
          0.97 - 0.076 * j - 0.164 * Math.sin(t * 3.14) + 0.14 * t,
          side * t * 1.568
        )
        return [x * 1.027, y + 0.021, z * 1.042]
      })
      m.curl(
        path,
        path.map((_, i) => 0.014 + 0.029 * Math.sin(i * 0.38)),
        tone(h, j % 2 ? 0.84 : 1.22),
        15,
        5
      )
    }
  const n = hero ? 36 : m.world.cpu ? 17 : 24
  for (let i = 0; i < n; i++) {
    const t = 1.11 + ((TAU - 2.22) * i) / (n - 1),
      s = Math.sin(t),
      c = Math.cos(t)
    const l = length * (0.86 + 0.14 * Math.cos(i * 5.23)),
      wave = Math.sin(i * 0.96) * 0.057
    const X = 0.702 * s,
      Z = -0.061 + 0.826 * c,
      y = -0.44 - l
    const path = [
      strand(0.46, t),
      strand(0.73, t),
      [X * 1.08, 0.256, Z],
      [X * 1.14, -0.139, Z + 0.024],
      [X * 1.031 + wave, -0.4 - 0.221 * l, Z - 0.055],
      [X * 0.94 - wave * 1.32, -0.42 - 0.66 * l, Z - 0.235 + wave],
      [X * 1.22 + wave * 2.63, y, Z - 0.218],
    ]
    const r = [0.027, 0.077, 0.104, 0.121, 0.119, 0.081, 0.007]
    m.curl(path, r, tone(h, 0.86 + 0.22 * Math.sin(t * 5 + i * 2.45)), 19, 8)
    if (hero || i % 2 === 0)
      m.curl(
        path.map(([x, y, z], j) => [x + r[j] * s, y + 0.028, z + r[j] * c]),
        r.map((v) => v * 0.128),
        tone(h, 1.23),
        21,
        5
      )
  }
}
export function portrait(m, origin, k, angles, options = {}) {
  const start = m.shapes.length,
    hero = !!options.hero,
    wig = options.wig ?? shades[k],
    c = options.skin ?? skins[k]
  features(m, k, c, wig, hero)
  hair(m, wig, k, options.length ?? (k === 0 ? 2.38 : k === 2 ? 1.45 : 0.401), hero)
  if (options.beard) {
    for (let j = -10; j <= 10; j++) {
      const x = j * 0.047
      m.curl(
        [
          [x, -0.47 - Math.max(0, 0.12 - Math.abs(x)), 0.658 - x * x * 0.81],
          [x, -0.688, 0.702 - x * x],
          [x * 0.78, -0.963, 0.592],
          [x * 0.52 + 0.03 * Math.sin(j), -1.26 + Math.abs(x) * 0.62, 0.524],
        ],
        [0.041, 0.073, 0.048, 0.004],
        tone(wig, 0.86 + 0.17 * Math.cos(j)),
        13,
        6
      )
    }
  }
  if (options.guard) {
    m.oval([0, 0.624, -0.11], [0.88, 0.714, 1], teal, [], 19)
    m.ring([0, 0.346, 0], 0.951, 0.093, gold, undefined, 23)
    m.rod([0, 0.37, 0.931], [0, -0.28, 0.889], 0.083, 0.042, teal)
    for (let i = -5; i <= 5; i++)
      m.oval(
        [Math.sin(i * 0.29) * 0.87, 0.573, Math.cos(i * 0.29) * 0.942 - 0.107],
        [0.041, 0.051, 0.047],
        gold,
        [],
        8
      )
  }
  const h = options.size ?? 0.134
  placeParts(m, start, origin, angles, [h * (k % 2 ? 1.014 : 0.975), h, h])
}
