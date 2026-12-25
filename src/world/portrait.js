import * as T from 'three'
import { assign, bind } from './rig.js'
import { rings, placeParts, tone, sweep, surfaceSampler } from './sculpt.js'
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
const stations = [
  [-0.96, 0.037, 0.06, 0.36],
  [-0.917, 0.21, 0.25, 0.251],
  [-0.831, 0.315, 0.44, 0.126],
  [-0.685, 0.429, 0.574, 0.049],
  [-0.56, 0.507, 0.634, 0.012],
  [-0.49, 0.535, 0.66, 0.003],
  [-0.422, 0.558, 0.678, -0.009],
  [-0.376, 0.58, 0.688, -0.021],
  [-0.344, 0.593, 0.702, -0.033],
  [-0.322, 0.602, 0.705, -0.034],
  [-0.302, 0.608, 0.707, -0.034],
  [-0.273, 0.624, 0.719, -0.041],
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
// A quadratic spline through the profile softens the plane changes on
// the cheek while preserving the smaller, separately sculpted features.
const cranium = stations.flatMap((row, i) => {
  const a = stations[i - 1] ?? row,
    b = stations[i + 1] ?? row
  return [0, 1 / 3, 2 / 3].map((t) =>
    row.map((v, k) => v + 0.5 * (a[k] - v) * (1 - t) ** 2 + 0.5 * (b[k] - v) * t * t)
  )
})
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
      .lerp(color(0xb84b2c), 0.287 * cheek)
      .lerp(color(0xc4875c), front * 0.17 * bump((u - 0.443) / 0.103, (y + 0.372) / 0.108))
      .lerp(color(0x69332a), front * 0.135 * bump((u - 0.26) / 0.184, (y - 0.127) / 0.041))
      .lerp(color(0xb86842), 0.261 * front * bump(u / 0.129, (y + 0.29) / 0.091))
      .lerp(color(0x914132), 0.206 * front * bump(u / 0.177, (y + 0.498) / 0.087))
      .lerp(color(0x834735), 0.182 * front * bump((u - 0.154) / 0.094, (y + 0.291) / 0.087))
      .lerp(color(0xb15942), 0.28 * front * bump((u - 0.286) / 0.215, (y + 0.054) / 0.061))
      .lerp(color(0x783120), 0.285 * front * bump((u - 0.071) / 0.056, (y + 0.313) / 0.026))
      .lerp(color(0x744133), 0.162 * front * bump((u - 0.265) / 0.249, (y + 0.092 - 0.17 * u) / 0.038))
      .lerp(color(0x5e3829), 0.146 * front * bump((u - 0.532) / 0.14, (y - 0.18) / 0.347))
      .multiplyScalar(
        1 -
          0.163 * shadeEye +
          0.088 * highlight +
          0.101 * front * bump((u - 0.369) / 0.146, (y + 0.132) / 0.046) +
          0.076 * front * bump((x - 0.032) / 0.151, (y + 0.715) / 0.081) -
          0.059 * front * bump((u - 0.422) / 0.126, (y + 0.471) / 0.164) -
          0.079 * front * bump((u - 0.161 + 0.32 * (y + 0.308)) / 0.039, (y + 0.391) / 0.125) +
          0.039 * front * bump((u - 0.044) / 0.014, (y + 0.407) / 0.055) -
          0.16 * jaw +
          0.132 * front * bump(x / 0.047, (y + 0.129) / 0.206) -
          0.173 * front * bump(x / 0.168, (y + 0.357) / 0.038) -
          0.123 * front * bump(x / 0.185, (y + 0.568) / 0.052)
      )
  }
  const face = rings(
    m,
    cranium.length,
    hero ? 96 : m.world.cpu ? 64 : 82,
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
          0.078 * bump(a, (y - 0.041) / 0.084) +
          0.054 * bump((u - 0.378) / 0.183, (y + 0.146) / 0.15) +
          0.061 * bump(x / 0.26, (y + 0.465) / 0.152) +
          0.063 * bump(x / 0.247, (y + 0.792) / 0.127) +
          (0.129 + bridge) * bump(x / 0.081, (y + 0.158) / 0.227) +
          0.088 * bump(x / 0.091, (y + 0.259) / 0.084) +
          0.079 * bump((u - 0.081) / 0.057, (y + 0.28) / 0.056))
      z +=
        front *
        (0.009 * bump((u - 0.039) / 0.022, (y + 0.405) / 0.068) -
          0.02 * bump(x / 0.122, (y + 0.586) / 0.045))
      z +=
        front *
        (0.026 * bump(x / 0.101, (y - 0.12) / 0.196) -
          0.011 * bump((u - 0.174 + 0.38 * (y + 0.374)) / 0.035, (y + 0.34) / 0.11) +
          0.023 * bump((u - 0.248) / 0.15, (y + 0.053) / 0.043) -
          0.014 * bump((u - 0.205) / 0.043, (y + 0.491) / 0.073) +
          0.034 * bump(x / 0.219, (y + 0.715) / 0.113))
      z +=
        front *
        (0.012 * bump((u - 0.384) / 0.11, (y + 0.12) / 0.047) -
          0.018 * bump((u - 0.428) / 0.151, (y + 0.426) / 0.14) -
          0.011 * bump((u - 0.14 + 0.33 * (y + 0.302)) / 0.033, (y + 0.379) / 0.101) +
          0.012 * bump((u - 0.142) / 0.062, (y - 0.167) / 0.066))
      // Broad malar plane, tear trough and the wings of the nose. Anchor
      // these in the same surface as the lips so the profile survives a turn.
      const tear = bump((u - 0.224) / 0.135, (y + 0.058 + 0.15 * (u - 0.24)) / 0.035)
      const wing = bump((u - 0.094) / 0.048, (y + 0.283) / 0.041)
      z +=
        front *
        (0.019 * wing -
          0.012 * tear +
          0.023 * bump(x / 0.069, (y + 0.274) / 0.05) -
          0.017 * bump((u - 0.069) / 0.033, (y + 0.317) / 0.021) +
          0.013 * bump((u - 0.33) / 0.155, (y + 0.186) / 0.137) -
          0.021 * bump((u - 0.408) / 0.127, (y + 0.47) / 0.161))
      const asymmetry = 0.008 * Math.sin(1.54 * k + y * 4) * front
      return [x + asymmetry, y + Math.min(0, y + 0.535) * (length - 1) + 0.013 * x, z]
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
      0.039
    )
  }
  const forehead = surfaceSampler(face, 0.084, 0.257)
  const nose = surfaceSampler(face, -0.36, -0.22)
  for (const d of [-1, 1]) {
    const rim = [
      [0.027, -0.326],
      [0.059, -0.313],
      [0.087, -0.308],
      [0.111, -0.314],
      [0.137, -0.287],
      [0.141, -0.257],
    ].map(([u, y]) => [u * d, y, nose(u * d, y, 0.757)])
    m.curl(rim, [0.001, 0.008, 0.007, 0.004, 0.003, 0.0006], tone(c, 0.49), 16, 6)
    m.curl(
      rim.slice(0, 4).map(([x, y, z]) => [x, y + 0.003, z + 0.003]),
      [0.001, 0.008, 0.006, 0.001],
      0x633224,
      10,
      5
    )
    const white = m.shapes.length
    const x = d * 0.265,
      y = 0.038 + (k % 2 ? 0.001 : 0.016)
    m.oval(
      [x, y, 0.607],
      [0.148, 0.057, 0.047],
      (px, py) => color(0xf4e6ca).lerp(color(0xa56346), clamp(0.31 + 3 * (py - y) + 16 * (px - x) ** 2)),
      [0, d * 0.361, -0.026 * d],
      15
    )
    const pupil = x - 0.004 + 0.009 * Math.sin(k * 4.3)
    // Pigment radiates out from the pupil. The dark limbus, a narrow
    // crescent of reflected sky, and the pinprick follow the eye joint.
    const iris = color([0x758055, 0xa76231, 0x547c81, 0x7e4730, 0x88552f, 0x77583a][k])
    const dome = rings(
      m,
      6,
      26,
      (i, a) => {
        const r = i / 5
        return [Math.sin(a) * 0.056 * r, Math.cos(a) * 0.056 * r, 0.017 * (1 - r * r)]
      },
      (x, v, z, i) => {
        const r = Math.floor(i / 26) / 5,
          f = Math.sin((i * 17 * TAU) / 26)
        return iris
          .clone()
          .multiplyScalar((0.96 + f * 0.186 - v * 6.3) * (r === 1 ? 0.37 : r < 0.51 ? 0.53 : 1.11))
      }
    )
    dome.rotateY(0.36 * d).translate(pupil, y + 0.007, 0.652)
    m.oval([pupil, y + 0.009, 0.664], [0.027, 0.034, 0.011], 0x221b17, [0, 0.36 * d, 0], 11)
    m.oval([pupil - 0.013, y + 0.022, 0.676], [0.011, 0.012, 0.006], ivory, [], 7)
    m.oval([pupil + 0.013, y - 0.014, 0.669], [0.007, 0.004, 0.002], 0xb58b51, [], 8)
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
    m.curl(lid, [0.004, 0.011, 0.012, 0.009, 0.002], 0x49301e, 12, 6)
    m.curl(
      lid.map(([x, y, z]) => [x, y + 0.027, z - 0.011]),
      [0.004, 0.021, 0.026, 0.02, 0.003],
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
    // Follow the actual brow bone on each profile, including the
    // asymmetric high point. A thin root remains in contact when raised.
    for (let j = 0; j < 5; j++) {
      const path = Array.from({ length: 12 }, (_, i) => {
        const t = i / 11,
          x = d * (0.099 + 0.402 * t)
        const h =
          0.157 +
          (0.028 + 0.012 * Math.sin(k * 7.3)) * Math.sin(t * 3.3) -
          0.032 * t * t +
          0.009 * d * Math.sin(k + 2)
        const y = h + (j ? (0.006 * j - 0.012) * Math.sin(t * 2.55) : 0)
        return [x, y, forehead(x, y, 0.73 - 0.23 * t * t) + (j ? 0.013 : 0.004)]
      })
      m.curl(
        path,
        j ? [0.0007, 0.004, 0.004, 0.002, 0.0003] : [0.002, 0.011, 0.012, 0.008, 0.003, 0.0005],
        tone(wig, j ? 0.71 + 0.103 * j : 0.63),
        24,
        7
      )
    }
    for (let j = 0; j < 8; j++)
      bind(m.shapes[upper + j], slot, slot + (j < 2 ? 4 : j === 2 ? 5 : 6), (x) =>
        j >= 3 ? 1 - 0.64 * Math.abs(x) : Math.max(0.07, 1 - ((Math.abs(x) - 0.264) / 0.166) ** 2)
      )
    const accent = m.shapes.length
    m.curl(
      lid.map(([x, y, z], i) => [x, y + 0.049 + (i === 2 ? 0.014 : 0), z - 0.018]),
      [0.001, 0.005, 0.006, 0.003, 0.001],
      tone(c, 0.644),
      17,
      5
    )
    m.curl(
      [
        [0.128 * d, y - 0.019, 0.673],
        [0.191 * d, y - 0.041, 0.679],
        [0.279 * d, y - 0.049, 0.651],
        [0.352 * d, y - 0.022, 0.612],
        [0.404 * d, y + 0.008, 0.564],
      ],
      [0.002, 0.006, 0.006, 0.004, 0.001],
      0xc87d5c,
      16,
      5
    )
    m.curl(
      [
        [0.141 * d, y - 0.022, 0.671],
        [0.211 * d, y - 0.041, 0.681],
        [0.304 * d, y - 0.044, 0.642],
      ],
      [0.001, 0.0038, 0.001],
      ivory,
      10,
      5
    )
    for (let j = 0; j < 7; j++) {
      const x = 0.235 + j * 0.023
      const z = 0.676 - (x - 0.235) * 0.548
      const h = y + 0.041 - 0.013 * (j / 6) ** 2
      m.curl(
        [
          [x * d, h, z],
          [(x + 0.009) * d, h + 0.009, z + 0.014],
          [(x + 0.022) * d, h + 0.018, z + 0.021],
        ],
        [0.0041, 0.0033, 0.0007],
        tone(wig, 0.54),
        6,
        4
      )
    }
    for (let j = accent; j < m.shapes.length; j++)
      bind(m.shapes[j], slot, slot + (j === accent + 1 || j === accent + 2 ? 5 : 4), 0.75)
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
  const lip = pale ? 0xab4935 : 0x984937
  // Taper both lips into the cheek. Model the two peaks of the upper
  // lip and the broader, lighter plane under the split separately.
  for (const upper of [true, false]) {
    const sections = Array.from({ length: 21 }, (_, i) => {
      const t = i / 10 - 1,
        x = 0.182 * t,
        shape = 1 - t * t
      const bow = bump((Math.abs(t) - 0.343) / 0.221, 0)
      const y = -0.49 - 0.013 * shape + 0.009 * t * Math.sin(k * 8)
      const thickness = shape * (upper ? 0.021 + 0.011 * bow : 0.029)
      return [
        x,
        y + (upper ? 1 : -1) * thickness * 0.84,
        0.638 + 0.076 * shape + 0.004 * bow,
        0.001 + thickness,
        0.003 + shape * (upper ? 0.019 : 0.024),
      ]
    })
    sweep(
      m,
      sections,
      (x, y, z) =>
        color(upper ? lip : pale ? 0xd9785d : 0xc56550).multiplyScalar(
          0.79 + 0.31 * bump(x / 0.126, 0) + 0.039 * Math.cos(175 * x)
        ),
      10
    )
  }
  m.curl(
    [
      [-0.189, -0.488, 0.642],
      [-0.073, -0.497, 0.735],
      [0, -0.503, 0.741],
      [0.074, -0.497, 0.732],
      [0.189, -0.491, 0.646],
    ],
    [0.002, 0.008, 0.009, 0.007, 0.001],
    0x6b3326,
    13,
    5
  )
  const sheen = m.curl(
    [
      [-0.086, -0.525, 0.731],
      [-0.033, -0.531, 0.741],
      [0.025, -0.53, 0.739],
      [0.081, -0.521, 0.731],
    ],
    [0.001, 0.005, 0.006, 0.001],
    0xf3ac87,
    15,
    6
  )
  bind(sheen, slot + 8)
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
      Math.sqrt(Math.max(0, 1 - Math.max(0, (y - 0.25) / 0.846) ** 2)) *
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
  for (let i = -13; i <= 13; i++) {
    const a = i * 0.089
    const arc = Array.from({ length: 9 }, (_, j) => {
      const t = j / 8
      const [x, y, z] = strand(0.58 + 0.408 * t, a - 0.143 * Math.sin(t * 2.44 + i * 0.223))
      return [
        x * 0.981,
        y + 0.012 - (0.008 + 0.008 * Math.cos(i * 5.4)) * t ** 4,
        z * (1.01 - 0.084 * t ** 3),
      ]
    })
    m.curl(
      arc,
      [0.002, 0.02, 0.029, 0.017, 0.009, 0.0008],
      tone(h, 0.94 + 0.315 * Math.sin(43 * i)),
      18,
      5
    )
  }
  for (const side of [-1, 1]) {
    // Follow meridians of the skull from the part to the nape. The
    // crescent cross section gives each lock a dark root and a gilt edge.
    for (let j = 0; j < 22; j++) {
      const q = j / 21
      const path = Array.from({ length: 16 }, (_, i) => {
        const t = i / 15
        const fall = 0.93 + 0.069 * Math.sin(j * 3.8)
        const a = 0.8 + q * 2.28
        const phi = side * (a - (0.82 - 0.49 * q) * (1 - t) ** 2 + 0.057 * Math.sin(t * 8.3 + j * 0.79))
        const v = (1 - t) * 0.07 + fall * t
        const [x, y, z] = strand(v, phi)
        return [x * 1.006, y + 0.021 + 0.017 * Math.cos(j * 3 + t * 6), z * 1.009]
      })
      m.curl(
        path,
        [0.004, 0.038, 0.047, 0.048, 0.036, 0.003],
        tone(h, 0.85 + 0.34 * Math.sin(4.3 * j)),
        33,
        7
      )
      m.curl(
        path.map(([x, y, z], i) => [x * 1.039, y + 0.033 - i * 0.0013, z * 1.039]),
        [0.001, 0.008, 0.009, 0.007, 0.001],
        tone(h, 1.41 + 0.206 * Math.sin(j)),
        31,
        5
      )
    }
    // Overlapping waves fan out from an off-centre part, flattening
    // against the temple. Vary both the parting and the width by sitter.
    for (let j = 0; j < 11; j++) {
      const phase = j * 1.482 + k * 2.36 + 0.44 * side
      const path = Array.from({ length: 21 }, (_, i) => {
        const t = i / 20
        const crest = Math.sin(t * Math.PI)
        const f =
          0.969 -
          0.045 * j -
          0.069 * crest +
          0.033 * Math.sin(t * 8.9 + j * 0.42 + side) +
          0.023 * Math.cos(phase)
        const [x, y, z] = strand(f, side * (1.51 * t - 0.059) + 0.17 * Math.sin(k * 3.91 + 1) * (1 - t))
        const r = 0.007 + 0.034 * crest + 0.008 * Math.cos(phase + t * 8) * crest
        return [
          1.024 * x,
          y + 0.019 + 0.032 * Math.sin(t * 8.1 + j * 0.28 + side) * crest,
          1.019 * z,
          r,
          r * 0.61,
        ]
      })
      sweep(
        m,
        path,
        (x, y, z, i) =>
          tone(
            h,
            1.042 + 0.232 * Math.cos(phase) + 0.16 * Math.sin((TAU * (i % 8)) / 8) - 0.19 * (j % 2)
          )(),
        8
      )
      for (const edge of [-1, 1]) {
        m.curl(
          path.map(([x, y, z, r], i) => [
            1.014 * x,
            y + edge * 0.47 * r + 0.011 * Math.sin(i * 0.51 + j * 0.81),
            1.031 * z,
          ]),
          [0.0004, 0.004, 0.006, 0.003, 0.0003],
          tone(h, 1.49 + 0.23 * Math.sin(phase) + edge * 0.11),
          25,
          4
        )
      }
    }
    for (let j = 0; j < 8; j++) {
      const path = Array.from({ length: 14 }, (_, i) => {
        const t = i / 13,
          phi = side * (0.62 + 0.079 * j + 0.53 * t + 0.086 * Math.sin(7 * t + j))
        const [x, y, z] = strand(0.83 + 0.166 * t, phi)
        return [
          x * 1.017,
          y - 0.341 * t ** 3 - 0.082 * t * Math.cos(j),
          z * (1.02 - 0.11 * t) + 0.049 * Math.sin(t * 6.4 + j),
        ]
      })
      m.curl(
        path,
        [0.003, 0.013, 0.009, 0.003, 0.0005],
        tone(h, 1.26 + 0.287 * Math.cos(j * 3.71)),
        22,
        5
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
      strand(0.43, t),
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
    if (!short) {
      const phase = i * 1.839
      for (let j = 3; j < 7; j++) {
        path[j][0] += 0.113 * Math.cos(j * 2.13 + phase) * s
        path[j][2] += 0.13 * Math.sin(j * 2.611 + phase)
      }
    }
    const r = short
      ? [0.033, 0.074, 0.104, 0.103, 0.116, 0.121, 0.115, 0.096, 0.078, 0.049, 0.004]
      : [0.027, 0.077, 0.104, 0.121, 0.119, 0.081, 0.007]
    m.curl(path, r, tone(h, 0.86 + 0.22 * Math.sin(t * 5 + i * 2.45)), 19, 8)
    if (!short) {
      for (const sign of [-1, 1]) {
        const threads = path.map(([x, y, z], j) => {
          const a = sign * 0.57 + 0.299 * Math.cos(2 * j + i),
            l = r[j] * 1.019
          return [
            x + l * Math.sin(t + a),
            y - (sign === 1 ? 0.069 : 0.021) * (j / 6) ** 3,
            z + l * Math.cos(t + a),
          ]
        })
        m.curl(
          threads,
          [0.001, 0.009, 0.019, 0.011, 0.016, 0.009, 0.001],
          tone(h, 1.133 + 0.26 * sign + 0.14 * Math.sin(i * 9)),
          29,
          4
        )
      }
    }
    if (i % 2 === 0) {
      const curl = Array.from({ length: 18 }, (_, j) => {
        const f = j / 17,
          a = 3 + f * (path.length - 4),
          idx = Math.min(path.length - 2, Math.floor(a))
        const p = path[idx].map((v, k) => v + (path[idx + 1][k] - v) * (a - idx))
        const theta = f * 10.07 + i * 2.56
        return [
          p[0] + 0.098 * s + 0.049 * Math.cos(theta),
          p[1] - 0.096 * f + 0.036 * Math.sin(theta * 1.2),
          p[2] + 0.106 * c + 0.063 * Math.sin(theta),
        ]
      })
      m.curl(curl, [0.006, 0.024, 0.031, 0.028, 0.013, 0.003], tone(h, 1.19 + 0.26 * Math.sin(i)), 29, 5)
    }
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
