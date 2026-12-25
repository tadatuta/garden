import * as T from 'three'
import { assign, bind } from './rig.js'
import { rings, placeParts, tone } from './sculpt.js'
import { color, clamp, TAU } from '../paint.js'
import { ivory, teal, gold } from './art.js'

export const skins = [0xefd4a9, 0xe4bd90, 0xf3d9b4, 0x875033, 0xb87a53, 0x98816c]
const shades = [0x956437, 0x583625, 0xc68a42, 0x2e1c16, 0x3e231b, 0x36261c]
// Stable differences between the sitters, including profile and face length.
const profiles = [
  // jaw, cheek, brow, lower face, bridge, hair
  [0.91, 1.014, 1, 1.04, 0.04, 2.43],
  [1.083, 0.998, 0.988, 1.027, 0.003, 0.627],
  [0.942, 0.967, 1.012, 0.943, -0.015, 1.65],
  [1.122, 1.046, 0.985, 1.092, 0.021, 0.26],
  [1.041, 1.022, 1.011, 1.042, -0.017, 0.71],
  [0.932, 1.038, 0.979, 0.958, 0.014, 0.47],
]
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
  [-0.422, 0.558, 0.678, -0.009],
  [-0.376, 0.58, 0.688, -0.021],
  [-0.344, 0.593, 0.702, -0.033],
  [-0.322, 0.602, 0.705, -0.034],
  [-0.302, 0.608, 0.707, -0.025],
  [-0.273, 0.624, 0.719, -0.035],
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
function features(m, k, c, wig, hero, slot) {
  const [mandible, cheeks, temples, length, bridge] = profiles[k]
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
      .lerp(color(0xb84b2c), 0.382 * cheek)
      .lerp(color(0xb86842), 0.261 * front * bump(u / 0.129, (y + 0.29) / 0.091))
      .lerp(color(0x914132), 0.206 * front * bump(u / 0.177, (y + 0.498) / 0.087))
      .multiplyScalar(1 - 0.204 * shadeEye + 0.065 * highlight - 0.21 * jaw)
  }
  const face = rings(
    m,
    cranium.length,
    hero ? 69 : m.world.cpu ? 52 : 60,
    (j, t) => {
      // Spend more of the profile on the bridge of the nose and the lips.
      t -= 0.725 * Math.sin(t)
      const [y, rx, rz, cz] = cranium[j],
        x =
          Math.sin(t) *
          rx *
          (1 +
            (mandible - 1) * clamp((-y - 0.37) * 2.54) +
            (cheeks - 1) * bump(y / 0.241, 0) +
            (temples - 1) * clamp(y * 3)),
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
          (0.129 + bridge) * bump(x / 0.081, (y + 0.158) / 0.227) +
          0.105 * bump(x / 0.091, (y + 0.259) / 0.084) +
          0.06 * bump((u - 0.084) / 0.043, (y + 0.28) / 0.057))
      z +=
        front *
        (0.018 * bump((u - 0.039) / 0.015, (y + 0.405) / 0.068) -
          0.02 * bump(x / 0.122, (y + 0.586) / 0.045))
      return [x, y + Math.min(0, y + 0.535) * (length - 1), z]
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
      0.104
    )
  }
  for (const d of [-1, 1]) {
    m.oval([d * 0.079, -0.292, 0.743], [0.051, 0.04, 0.051], tone(c, 0.94), [], 11)
    m.oval([d * 0.078, -0.311, 0.786], [0.025, 0.01, 0.014], 0x603729, [0.52, d * 0.32, 0], 8)
    const white = m.shapes.length
    const x = d * 0.265,
      y = 0.038 + (k % 2 ? 0.001 : 0.016)
    m.oval([x, y, 0.607], [0.156, 0.059, 0.049], 0xe7cead, [0, d * 0.361, -0.026 * d], 15)
    const pupil = x - 0.014 + 0.013 * Math.sin(k * 4.3)
    m.oval(
      [pupil, y + 0.007, 0.651],
      [0.048, 0.053, 0.017],
      [0x556044, 0x764726, 0x52646a, 0x45271e, 0x69442a, 0x50352a][k],
      [0, 0.36 * d, 0],
      13
    )
    m.oval([pupil, y + 0.009, 0.664], [0.027, 0.034, 0.011], 0x221b17, [0, 0.36 * d, 0], 11)
    m.oval([pupil - 0.013, y + 0.022, 0.674], [0.013, 0.014, 0.007], ivory, [], 7)
    bind(m.shapes[white], slot + 1)
    assign(m, white + 1, slot + (d < 0 ? 2 : 3))
    const upper = m.shapes.length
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
      [0.006, 0.014, 0.017, 0.012, 0.002],
      tone(wig, 0.63),
      13,
      7
    )
    for (let i = 0; i < 4; i++) {
      const y = 0.158 + i * 0.006
      m.curl(
        [
          [0.111 * d, y, 0.752],
          [0.225 * d, y + 0.031, 0.726],
          [0.327 * d, y + 0.018, 0.67],
          [0.481 * d, y - 0.041, 0.517],
        ],
        [0.002, 0.004, 0.003, 0.0008],
        tone(wig, 0.83 + i * 0.099),
        12,
        4
      )
    }
    for (let j = 0; j < 8; j++)
      bind(m.shapes[upper + j], slot, slot + (j < 2 ? 4 : j === 2 ? 5 : 6), (x) =>
        j >= 3 ? 1 - 0.64 * Math.abs(x) : Math.max(0.07, 1 - ((Math.abs(x) - 0.264) / 0.166) ** 2)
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
  const mouth = m.shapes.length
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
  for (let i = 0; i < 3; i++)
    bind(m.shapes[mouth + i], i === 0 ? slot : slot + 7 + i, slot + 7, (x) =>
      Math.min(1, Math.abs(x) * 6)
    )
}
function hair(m, h, k, length, hero) {
  const count = hero ? 56 : m.world.cpu ? 38 : 46
  const strand = (f, t) => {
    const part = Math.max(0, Math.cos(t))

    const fall =
      1.352 -
      0.838 * part ** 1.09 +
      0.069 * Math.sin(7 * t + k) * part -
      0.073 * Math.cos(5 * t) * part ** 5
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
  // Layer locks across the part with a few thin, lighter brush-like wisps.
  // The wave and taper follow the skull, then curl away at the temples.
  const short = length < 1.05
  for (const side of [-1, 1]) {
    for (let j = 0; j < 10; j++) {
      const path = Array.from({ length: 12 }, (_, i) => {
        const t = i / 11
        const f =
          0.977 -
          j * 0.056 -
          0.086 * Math.sin(t * 4 + j * 0.52) +
          0.091 * t +
          0.054 * Math.cos(6 * t + k) * Math.sin(Math.PI * t)
        const [x, y, z] = strand(f, side * (1.637 * t - 0.04) + 0.109 * Math.cos(k + 0.09 * j))
        return [x * 1.038, y + 0.039 + 0.023 * Math.cos(t * 9 + j), z * 1.047]
      })
      const radius = path.map((_, i) => 0.007 + 0.041 * Math.pow(Math.sin((Math.PI * i) / 11), 0.6))
      m.curl(path, radius, tone(h, 1 + 0.251 * Math.sin(j * 6.83 + side)), 19, 6)
      const rim = path.map(([x, y, z], i) => [
        x * (1 + radius[i]),
        y + radius[i] * 0.67,
        z * (1 + radius[i] * 1.11),
      ])
      m.curl(
        rim,
        radius.map((x) => x * 0.112),
        tone(h, 1.61),
        19,
        4
      )
    }
    for (let j = 0; j < 5; j++) {
      const v = j * 0.046
      const curl = [
        [0.116 + v, 0.818, 0.528],
        [0.421, 0.712, 0.613 - v],
        [0.572 + v * 0.531, 0.491, 0.412 - v],
        [0.572 + v * 0.516, 0.302, 0.449 - v * 0.691],
        [0.618 + v * 0.409, 0.128, 0.376 - v],
        [0.609 + v * 0.662, -0.133, 0.317 - v],
        [0.612 + v * 0.673, -0.309, 0.341 - v],
        [0.549 + v * 0.433, -0.357 + 1.44 * v, 0.403 - v],
      ]
      m.curl(
        curl.map(([x, y, z], i) => [side * x, y + 0.04 * Math.sin(j + i), z]),
        [0.006, 0.011, 0.018, 0.023, 0.021, 0.014, 0.009, 0.001],
        tone(h, 1.14 + 0.31 * Math.sin(j)),
        27,
        5
      )
    }
  }
  const n = hero ? 43 : m.world.cpu ? 23 : 32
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
    if (short) {
      path.splice(
        4,
        3,
        ...Array.from({ length: 7 }, (_, j) => {
          const a = j * 0.856 + i * 0.34,
            x = 0.783 * s + 0.088 * Math.sin(a),
            z = -0.107 + 0.935 * c + 0.092 * Math.cos(a)
          return [x, -0.16 - 0.089 * j + wave + 0.042 * Math.cos(a), z]
        })
      )
    }
    const r = short
      ? [0.033, 0.074, 0.104, 0.103, 0.116, 0.121, 0.115, 0.096, 0.078, 0.049, 0.004]
      : [0.027, 0.077, 0.104, 0.121, 0.119, 0.081, 0.007]
    m.curl(path, r, tone(h, 0.86 + 0.22 * Math.sin(t * 5 + i * 2.45)), 19, 8)
    if (hero || i % 2 === 0)
      m.curl(
        path.map(([x, y, z], j) => [x + r[j] * s, y + 0.028, z + r[j] * c]),
        r.map((v) => v * 0.094),
        tone(h, 1.52),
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
  const faces = (m.faces ??= [])
  const slot = hero ? 1 + 10 * faces.length : 3
  const h = options.size ?? 0.134
  const frame = new T.Matrix4()
    .makeRotationFromEuler(new T.Euler(...angles, 'YXZ'))
    .setPosition(...origin)
  faces.push({
    slot,
    origin,
    h,
    angles,
    frame,
    inverse: frame.clone().invert(),
    eyeline: k % 2 ? 0.039 : 0.054,
  })
  features(m, k, c, wig, hero, slot)
  const locks = m.shapes.length
  hair(m, wig, k, options.length ?? profiles[k][5], hero)
  for (const g of m.shapes.slice(locks))
    bind(g, slot, hero ? 0 : 2, (_, y) => T.MathUtils.smoothstep(-y, 0.53, 2.69) * 0.79)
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
  assign(m, start, slot)
  placeParts(m, start, origin, angles, [h * (k % 2 ? 1.014 : 0.975), h, h])
}
