import { supporting } from '../cast.js'
import { nativePalm } from '../nativeHand.js'
import { deferSpan, tubeDigit } from '../nativeSpan.js'
import { CatmullRomCurve3, Group, MathUtils, Object3D, Vector3 } from 'three'
import { clamp, color, fb } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { pulse, random } from '../rig.js'
import { join, placeParts, rings, sweep } from '../sculpt.js'

const period = 21
const catches = [0.961, 6.041, 12.691, 15.891]
const bell = (x, width) => Math.exp(-((x / width) ** 2))
const { smoothstep } = MathUtils

function loft(m, stations, dye, sides, axis) {
  const path = new CatmullRomCurve3(stations.map(([x, y, z]) => new Vector3(x, y, z)))
  const width = new CatmullRomCurve3(stations.map(([, , , r, d = r]) => new Vector3(r, d, 0)))
  const rows = (stations.length - 1) * (m.world.cpu ? 3 : 5)
  return sweep(
    m,
    Array.from({ length: rows + 1 }, (_, i) => {
      const t = i / rows
      const { x: r, y: d } = width.getPoint(t)
      return [...path.getPoint(t).toArray(), Math.max(0.001, r), Math.max(0.001, d)]
    }),
    dye,
    sides,
    axis
  )
}

function plume(x, y, z) {
  const stroke = fb(23 * x - 15 * z, 48 * y + 11 * z)
  const barb = Math.cos(132 * y + 31 * z + 10 * Math.sin(19 * x + 14 * z))
  const sheen = bell(z + 0.745, 0.33) * bell(x + 1.79, 0.23)
  return color(0x211c17).lerp(color(0x62584a), clamp(0.12 + 0.31 * sheen + 0.28 * stroke + 0.044 * barb))
}

function belly(m) {
  const profile = [
    [-0.04, 0.105, -0.048, 0.001, 0.001],
    [-0.086, 0.172, -0.013, 0.17, 0.153],
    [-0.13, 0.264, 0.01, 0.316, 0.251],
    [-0.15, 0.395, 0.015, 0.426, 0.338],
    [-0.148, 0.533, 0.026, 0.471, 0.384],
    [-0.118, 0.669, 0.003, 0.454, 0.383],
    [-0.07, 0.785, -0.023, 0.394, 0.319],
    [-0.021, 0.875, -0.044, 0.319, 0.269],
    [0.032, 0.951, -0.058, 0.237, 0.226],
    [0.053, 1.016, -0.046, 0.177, 0.192],
    [0.058, 1.071, 0.001, 0.121, 0.14],
    [0.077, 1.153, 0.065, 0.059, 0.083],
  ]
  const path = new CatmullRomCurve3(profile.map(([x, y, z]) => new Vector3(x, y, z)))
  const widths = new CatmullRomCurve3(profile.map(([, , , r, d]) => new Vector3(r, d, 0)))
  const rows = m.world.cpu ? 31 : 57
  const sides = m.world.cpu ? 28 : 62
  const surface = (t, a) => {
    const p = path.getPoint(t)
    const { x: r, y: d } = widths.getPoint(t)
    const s = Math.sin(a),
      c = Math.cos(a)
    const x = p.x + r * s
    const y = p.y - 0.062 * s * bell(p.y - 0.65, 0.29)
    const keel = 0.024 * bell(s - 0.15, 0.24) * bell(y - 0.73, 0.2)
    const spine = -0.022 * bell(s + 0.1, 0.19) * bell(y - 0.63, 0.28)
    const z = p.z + (d * (c < 0 ? 0.95 : 1) + (c > 0 ? keel : spine)) * c
    // The lower curve folds in above the rail of the overturned table.
    // Leave room even during the widest inhalation.
    return [x, y, z - 0.146 * (1 - smoothstep(y, 0.255, 0.584))]
  }
  rings(
    m,
    rows,
    sides,
    (j, a) => surface(j / (rows - 1), a),
    (x, y, z, i) => {
      const facing = Math.cos(((i % sides) * Math.PI * 2) / sides)
      const grain = fb(36 * x + 12 * y, 57 * y + 14 * z)
      const flecks = Math.sin(187 * x + 118 * y) * Math.sin(103 * y - 62 * z)
      const shoulders = bell(x - 0.14, 0.18) * bell(y - 0.79, 0.19)
      const highlight = bell(x + 0.39, 0.22) * bell(y - 0.612, 0.175)
      const fold = bell(y - 0.286 - 0.3 * x * x, 0.031) * bell(x + 0.14, 0.34)
      const exposure = smoothstep(facing + 0.28 * bell(x + 0.38, 0.24), 0.12, 0.62)
      const skin = color(0x7c4137)
        .lerp(
          color(0xeab18b),
          clamp(0.34 + 0.47 * highlight + 0.19 * grain + 0.035 * flecks - 0.13 * fold)
        )
        .lerp(color(0xa85748), 0.24 * shoulders)
      return plume(x - 2.18, y, z - 1.08).lerp(
        skin,
        exposure * smoothstep(y, 0.18, 0.31) * (1 - smoothstep(y, 0.91, 1.03))
      )
    }
  )
  // The coarse dark nodule at the left edge of the rosy crop.
  const nodule = surface(0.462, -1.04)
  const wart = (x, y, z) => {
    const flecks = fb(93 * x, 84 * y + 33 * z)
    return color(0x453a26).lerp(color(0xb59b6b), clamp(0.34 + 0.49 * flecks + 1.7 * (z - nodule[2])))
  }
  m.oval(nodule, [0.06, 0.077, 0.038], wart, [0.11, -0.66, -0.22], 24)
  for (let i = 0; i < (m.world.cpu ? 9 : 17); i++) {
    const a = 2.4 * i,
      r = Math.sqrt(random(i, 192)),
      l = 0.012 + 0.009 * random(i, 193)
    const x = nodule[0] + 0.047 * r * Math.sin(a)
    const y = nodule[1] + 0.064 * r * Math.cos(a)
    const z = nodule[2] + 0.032 * (1 - 0.72 * r * r) + 0.36 * (x - nodule[0])
    m.oval([x, y, z], [l, l * 0.85, l * 0.61], wart, [0, 0, a], 10)
  }
  for (const sign of [-1, 1]) {
    for (let i = 0; i < (m.world.cpu ? 5 : 8); i++) {
      const t = 0.52 + 0.027 * i,
        a = sign * (2.18 + 0.105 * i)
      const from = surface(t + 0.23, a - sign * 0.1)
      const middle = surface(t - 0.015, a)
      const tip = surface(t - 0.29 - 0.008 * i, a + sign * 0.36)
      for (const p of [from, middle, tip]) p[2] -= 0.008
      m.curl([from, middle, tip], [0.002, 0.012 + 0.004 * random(i, 77), 0.001], wart, 18, 7)
    }
  }
}

function scales(x, y, z) {
  const grain = fb(49 * x + 25 * z, 65 * y + 34 * z)
  const plates = Math.sin(162 * y + 28 * Math.sin(8 * z) + 2.1 * Math.sin(67 * x))
  return color(0x231e18).lerp(
    color(0x81705a),
    clamp(0.19 + 0.31 * grain + 0.076 * plates + 0.29 * (z + 1.23))
  )
}

function feet(m, n) {
  for (const [x, z, turn] of [
    [-2.45, -1.271, -0.037],
    [-1.952, -1.302, 0.058],
  ]) {
    loft(
      m,
      [
        [x + 0.075, 0.55, z + 0.056, 0.156, 0.127],
        [x + 0.02, 0.414, z + 0.035, 0.149, 0.107],
        [x - 0.034, 0.295, z + 0.03, 0.089, 0.078],
        [x - 0.058, 0.193, z - 0.071, 0.049, 0.049],
        [x - 0.03, 0.131, z - 0.022, 0.041, 0.037],
        [x, 0.066, z + 0.025, 0.062, 0.034],
        [x + turn * 0.25, 0.047, z + 0.076, 0.05, 0.021],
        [x + turn * 0.29, 0.031, z + 0.109, 0.001, 0.001],
      ],
      (a, b, c) => scales(a, b, c).lerp(plume(a, b, c), smoothstep(b, 0.19, 0.42)),
      n
    )
    for (let i = -1; i <= 2; i++) {
      const rear = i === 2
      const toeX = x + i * 0.055 + turn * 0.72
      const tipZ = z + (rear ? -0.165 : 0.276 - 0.034 * Math.abs(i))
      const base = [x + i * 0.026, 0.04, z + (rear ? 0.007 : 0.062)]
      const toe = [toeX, 0.031, tipZ + (rear ? 0.049 : -0.053)]
      m.curl(
        [base, [toeX - turn * 0.32, 0.048, (base[2] + tipZ) * 0.5], toe],
        [rear ? 0.024 : 0.029, 0.022, 0.014],
        scales,
        17,
        10
      )
      m.curl(
        [
          toe,
          [toeX + turn * 0.12, 0.028, tipZ + (rear ? 0.022 : -0.023)],
          [toeX + turn * 0.32, 0.002, tipZ],
        ],
        [0.0148, 0.011, 0.0008],
        (a, b, c) => color(0x241d16).lerp(color(0xb49769), clamp(8 * b + 0.23 * fb(58 * a, 64 * c))),
        12,
        8
      )
    }
  }
}

function arms(m, n) {
  const near = [
    [-1.997, 0.65, -0.928, 0.008, 0.012],
    [-1.922, 0.761, -0.862, 0.118, 0.109],
    [-1.845, 0.899, -0.754, 0.137, 0.12],
    [-1.808, 1.054, -0.752, 0.126, 0.101],
    [-1.805, 1.194, -0.778, 0.104, 0.082],
    [-1.771, 1.374, -0.796, 0.087, 0.075],
    [-1.726, 1.573, -0.791, 0.074, 0.065],
    [-1.696, 1.743, -0.782, 0.06, 0.051],
    [-1.662, 1.918, -0.766, 0.061, 0.047],
    [-1.647, 2.059, -0.741, 0.056, 0.042],
    [-1.621, 2.171, -0.687, 0.052, 0.042],
    [-1.536, 2.241, -0.607, 0.038, 0.033],
    [-1.509, 2.272, -0.591, 0.027, 0.026],
  ]
  const far = [
    [-2.342, 0.832, -1.213, 0.06, 0.051],
    [-2.421, 0.968, -1.212, 0.103, 0.091],
    [-2.451, 1.151, -1.184, 0.096, 0.083],
    [-2.457, 1.37, -1.17, 0.085, 0.069],
    [-2.438, 1.562, -1.166, 0.067, 0.06],
    [-2.427, 1.728, -1.172, 0.056, 0.058],
    [-2.431, 1.911, -1.172, 0.054, 0.051],
    [-2.441, 2.08, -1.12, 0.055, 0.049],
    [-2.463, 2.21, -1.033, 0.06, 0.045],
    [-2.514, 2.271, -0.979, 0.044, 0.036],
  ]
  for (const [path, isNear] of [
    [near, true],
    [far, false],
  ]) {
    const g = loft(
      m,
      path,
      (x, y, z, i) => {
        const facing = Math.cos(((i % n) * Math.PI * 2) / n)
        const filament = 0.049 * Math.sin(125 * x + 37 * z + 4.3 * Math.sin(14 * y))
        const mottled = fb(43 * x - 16 * z, 25 * y + 7 * z)
        const stripe = bell(facing - (isNear ? 0.68 : 0.35), 0.39) * Math.max(0, facing)
        const shoulder = bell(y - 0.85, 0.102) * Math.max(0, facing)
        return color(0x0d1b26)
          .lerp(
            color(0x1b517a),
            clamp(0.18 + 0.31 * stripe + 0.21 * mottled + filament + 0.38 * shoulder)
          )
          .lerp(
            color(0xcd9c7e),
            isNear ? 0.77 * (1 - smoothstep(y, 0.734, 0.923)) * Math.max(0, facing) : 0
          )
          .lerp(color(0x26231d), smoothstep(y, 2.21, 2.28))
          .multiplyScalar(isNear ? 1 : 0.86)
      },
      n
    )
    deferSpan(g, supporting(), 0, n)
    const [x, y, z] = path[1]
    join(g, [x - 0.036, y - 0.05, z - 0.048], [0.152, 0.18, 0.145], 0.57)
  }
}

function hands(m, n) {
  const hand = (x, y, z) => {
    const grain = fb(71 * x + 45 * y, 97 * z - 29 * y)
    return color(0x101311).lerp(
      color(0x3c3329),
      clamp(0.21 + 0.33 * grain + 0.25 * smoothstep(y, 2.33, 2.46))
    )
  }
  const horn = (x, y, z) => hand(x, y, z).lerp(color(0x76634a), 0.23 + 0.19 * fb(125 * x, 92 * z))
  loft(
    m,
    [
      [-1.547, 2.234, -0.607, 0.038, 0.033],
      [-1.506, 2.275, -0.586, 0.043, 0.029],
      [-1.494, 2.315, -0.574, 0.058, 0.032],
      [-1.489, 2.351, -0.582, 0.045, 0.021],
      [-1.491, 2.371, -0.584, 0.03, 0.016],
    ],
    hand,
    n
  )
  loft(
    m,
    [
      [-2.478, 2.25, -0.997, 0.039, 0.034],
      [-2.522, 2.277, -0.967, 0.05, 0.029],
      [-2.562, 2.282, -0.944, 0.047, 0.028],
      [-2.584, 2.307, -0.939, 0.042, 0.023],
      [-2.579, 2.33, -0.942, 0.028, 0.021],
    ],
    hand,
    n,
    [0, 1, 0]
  )

  nativePalm(m.shapes.at(-2), supporting(), n)
  nativePalm(m.shapes.at(-1), supporting(), n, -1)
  const fingers = [
    [
      [-1.536, 2.317, -0.582],
      [-1.556, 2.348, -0.587],
      [-1.555, 2.396, -0.603],
      [-1.564, 2.416, -0.643],
      [-1.574, 2.405, -0.673],
    ],
    [
      [-1.514, 2.342, -0.57],
      [-1.522, 2.381, -0.582],
      [-1.524, 2.42, -0.612],
      [-1.522, 2.419, -0.649],
      [-1.537, 2.403, -0.679],
    ],
    [
      [-1.482, 2.347, -0.567],
      [-1.473, 2.386, -0.58],
      [-1.478, 2.422, -0.612],
      [-1.487, 2.42, -0.652],
      [-1.503, 2.404, -0.681],
    ],
    [
      [-1.45, 2.343, -0.576],
      [-1.436, 2.375, -0.585],
      [-1.441, 2.409, -0.615],
      [-1.455, 2.417, -0.645],
      [-1.474, 2.404, -0.669],
    ],
    [
      [-1.465, 2.285, -0.584],
      [-1.436, 2.288, -0.624],
      [-1.433, 2.296, -0.662],
      [-1.455, 2.302, -0.689],
      [-1.483, 2.312, -0.698],
    ],
    [
      [-2.578, 2.309, -0.879],
      [-2.586, 2.373, -0.873],
      [-2.581, 2.411, -0.87],
      [-2.545, 2.418, -0.874],
      [-2.514, 2.402, -0.885],
    ],
    [
      [-2.585, 2.335, -0.913],
      [-2.591, 2.384, -0.91],
      [-2.578, 2.421, -0.91],
      [-2.534, 2.419, -0.914],
      [-2.501, 2.402, -0.928],
    ],
    [
      [-2.586, 2.33, -0.95],
      [-2.593, 2.381, -0.949],
      [-2.578, 2.42, -0.953],
      [-2.535, 2.422, -0.961],
      [-2.501, 2.403, -0.973],
    ],
    [
      [-2.574, 2.32, -0.977],
      [-2.58, 2.365, -0.994],
      [-2.575, 2.412, -0.999],
      [-2.539, 2.413, -1.009],
      [-2.515, 2.403, -1.02],
    ],
    [
      [-2.555, 2.28, -0.979],
      [-2.542, 2.28, -1.037],
      [-2.508, 2.294, -1.073],
      [-2.474, 2.307, -1.091],
      [-2.447, 2.311, -1.095],
    ],
  ]
  for (const [i, path] of fingers.entries()) {
    const skinny = i === 0 || i === 8
    m.curl(path, [skinny ? 0.017 : 0.022, 0.018, 0.015, 0.012, 0.002], hand, 26, 12)
    tubeDigit(m.shapes.at(-1), supporting(), (i + 1) % 5)
    const tip = path[4],
      base = path[3].map((x, k) => x * 0.57 + tip[k] * 0.43)
    base[1] += i % 5 === 4 ? -0.004 : 0.004
    m.curl([base, tip], [0.009, 0.0015], horn, 10, 8)
  }
}

function head(m) {
  const n = m.world.cpu ? 24 : 45
  const rows = m.world.cpu ? 21 : 37
  const feather = (x, y, z) => {
    const grain = fb(46 * x + 29 * z, 66 * y - 31 * z)
    const groove = Math.cos(173 * y + 51 * z + 3.61 * Math.sin(23 * x))
    const cheeks = bell(Math.abs(x) - 0.112, 0.075) * bell(y + 0.027, 0.105)
    const poll = bell(y - 0.114, 0.081) * bell(z + 0.045, 0.15)
    return color(0x191813).lerp(
      color(0x504331),
      clamp(0.16 + 0.24 * grain + 0.052 * groove + 0.3 * cheeks + 0.13 * poll)
    )
  }
  rings(
    m,
    rows,
    n,
    (j, a) => {
      const theta = (Math.PI * j) / (rows - 1)
      const c = Math.cos(theta),
        s = Math.sin(theta),
        f = Math.cos(a),
        x = 0.163 * Math.sin(a) * s * (1 - 0.12 * c)
      const y = -0.037 - 0.237 * c + 0.024 * Math.sin(a) * s
      const brow = bell(Math.abs(x) - 0.113, 0.075) * bell(y - 0.074, 0.027)
      const jaw = bell(y + 0.074, 0.052) * bell(Math.abs(x) - 0.096, 0.059)
      return [x - 0.016 * c, y, -0.033 - 0.068 * c + f * s * (0.189 + 0.024 * brow + 0.016 * jaw)]
    },
    feather
  )
  for (const d of [-1, 1]) {
    for (let i = 0; i < (m.world.cpu ? 3 : 6); i++) {
      const y = -0.019 - 0.026 * i
      m.curl(
        [
          [d * 0.14, y + 0.041, 0.064 - 0.005 * i],
          [d * 0.155, y + 0.016, 0.012 - 0.008 * i],
          [d * (0.14 - 0.011 * i), y - 0.027, -0.07 - 0.011 * i],
        ],
        [0.001, 0.005, 0.0005],
        feather,
        12,
        6
      )
    }
  }
}

function eye(m, d) {
  const near = d > 0
  const size = near ? 1 : 0.88
  const n = m.world.cpu ? 20 : 32
  const profile = [
    [1.24, -0.012, 0x443a2b],
    [1.11, 0.007, 0x5e4b30],
    [0.99, 0.023, 0x6b5637],
    [0.88, 0.025, 0x46311e],
    [0.72, 0.018, 0x251c13],
    [0.002, 0.012, 0x201b14],
  ]
  rings(
    m,
    profile.length,
    n,
    (j, a) => {
      const [r, z] = profile[j]
      const x = -0.045 * size * r * Math.sin(a)
      const y = 0.035 * size * r * Math.cos(a) * (1 - 1.8 * x)
      return [x, y + 0.13 * x * d, z - 3.1 * x * x - 3.9 * y * y]
    },
    (x, y, z, i) =>
      color(profile[Math.floor(i / n)][2]).multiplyScalar(
        0.84 + 0.2 * fb(78 * x, 109 * y) + 0.14 * smoothstep(y, -0.005, 0.035)
      )
  )
  m.oval([0.002 * d, -0.002, 0.022], [0.036 * size, 0.027 * size, 0.014], 0x281e13, [0, 0, 0.12 * d], 26)
  m.oval(
    [0.002 * d, -0.001, 0.031],
    [0.019 * size, 0.02 * size, 0.0077],
    (x, y) => color(0x4f331c).lerp(color(0xb98749), clamp(0.21 - 10 * y + 0.22 * fb(160 * x, 115 * y))),
    [0, 0, 0.14 * d],
    20
  )
  m.oval([0.006 * d, 0.001, 0.0364], [0.0118 * size, 0.0149 * size, 0.004], 0x141310, [], 19)
  m.oval([0.006 * d - 0.005, 0.0097, 0.0402], [0.0043, 0.0054, 0.0017], 0xe0c8a0, [0, 0, 0.42], 12)
  m.oval([0.005 * d + 0.006, -0.0098, 0.0397], [0.0022, 0.0016, 0.0009], 0x9f896b, [], 9)
}

function beak(m, lower) {
  const n = m.world.cpu ? 22 : 40
  const rows = m.world.cpu ? 25 : 45
  const upper = [
    [0.072, 0.002, 0.085, 0.054, 0.03, 0],
    [0.131, -0.004, 0.105, 0.067, 0.027, 0.004],
    [0.203, -0.025, 0.104, 0.071, 0.024, 0.008],
    [0.275, -0.049, 0.082, 0.068, 0.019, 0.006],
    [0.344, -0.071, 0.057, 0.044, 0.012, -0.002],
    [0.406, -0.089, 0.029, 0.018, 0.007, -0.01],
    [0.435, -0.098, 0.004, 0.006, 0.003, -0.017],
    [0.44, -0.108, 0.001, 0.002, 0.002, -0.018],
  ]
  const bottom = [
    [-0.013, 0.008, 0.018, 0.013, 0.012, 0],
    [0.052, -0.006, 0.074, 0.017, 0.049, 0.004],
    [0.109, -0.034, 0.084, 0.011, 0.038, 0.008],
    [0.173, -0.052, 0.074, 0.009, 0.043, 0.004],
    [0.224, -0.06, 0.059, 0.005, 0.048, 0.001],
    [0.277, -0.064, 0.037, 0.006, 0.038, -0.005],
    [0.299, -0.056, 0.015, 0.006, 0.019, -0.01],
    [0.309, -0.049, 0.001, 0.001, 0.002, -0.014],
  ]
  const stations = lower ? bottom : upper
  const path = new CatmullRomCurve3(stations.map(([z, y, , , , x]) => new Vector3(x, y, z)))
  const section = new CatmullRomCurve3(
    stations.map(([, , r, top, bottom]) => new Vector3(r, top, bottom))
  )
  rings(
    m,
    rows,
    n,
    (j, a) => {
      const t = j / (rows - 1)
      const p = path.getPoint(t)
      const { x: r, y: top, z: bottom } = section.getPoint(t)
      const c = Math.cos(a),
        x = -Math.sin(a) * r,
        y = c * (c >= 0 ? top : bottom)
      const dish = lower ? -0.028 * Math.max(0, c) ** 3 * bell(p.z - 0.17, 0.1) : 0
      return [p.x + x, p.y + y + dish, p.z]
    },
    (x, y, z, i) => {
      const edge = bell(Math.cos(((i % n) * Math.PI * 2) / n), lower ? 0.21 : 0.14)
      const ridges = Math.cos(187 * x + 26 * z + 2.9 * Math.sin(53 * z))
      const grain = fb(79 * x - 7 * y, 68 * z + 13 * y)
      const gleam = lower ? 0.43 * edge : 0.35 * bell(x + 0.022, 0.065) * bell(z - 0.29, 0.151)
      const outside = color(0x946431).lerp(
        color(0xffd87b),
        clamp(0.31 + 0.22 * grain + 0.047 * ridges + gleam)
      )
      return outside.lerp(
        color(0x432a1a),
        (1 - edge) *
          (lower ? 0.7 * smoothstep(y, -0.09, -0.061) : 0.43 * smoothstep(-y - 0.21 * z, -0.005, 0.03))
      )
    }
  )
  if (lower) return
  for (const d of [-1, 1]) {
    const first = m.shapes.length
    m.oval([0, 0, 0], [0.018, 0.008, 0.006], 0x4b3822, [0, 0, 0.22 * d], 18)
    m.oval([0, -0.001, 0.004], [0.013, 0.004, 0.003], 0x38271a, [0, 0, 0.22 * d], 14)
    placeParts(m, first, [d * 0.079 + 0.003, 0.026, 0.164], [0, 0.86 * d, 0.19 * d])
  }
}

function disk(m) {
  const profile = [
    [0.003, -0.032, 0x766343],
    [0.77, -0.034, 0x83704d],
    [0.914, -0.032, 0x98845d],
    [0.982, -0.027, 0xb39d72],
    [1, -0.01, 0xcaad79],
    [0.994, 0.009, 0xdfcca2],
    [0.95, 0.023, 0xe3d6b9],
    [0.82, 0.032, 0xeadeca],
    [0.66, 0.038, 0xded7c4],
    [0.46, 0.039, 0xe9dec5],
    [0.24, 0.039, 0xebe0cd],
    [0.002, 0.04, 0xe0d8c5],
  ]
  const n = m.world.cpu ? 42 : 75
  const steps = m.world.cpu ? 2 : 4
  const rows = (profile.length - 1) * steps + 1
  const section = Array.from({ length: rows }, (_, i) => {
    const station = Math.min(profile.length - 2, Math.floor(i / steps))
    const t = i / steps - station
    const [ra, ya, ca] = profile[station]
    const [rb, yb, cb] = profile[station + 1]
    return [MathUtils.lerp(ra, rb, t), MathUtils.lerp(ya, yb, t), color(ca).lerp(color(cb), t)]
  })
  rings(
    m,
    rows,
    n,
    (j, a) => {
      const [r, y] = section[j]
      const s = Math.sin(a),
        c = Math.cos(a)
      const edge = r * (1 + 0.023 * Math.sin(3 * a + 0.61) + 0.017 * Math.sin(5 * a - 0.9))
      const x = 0.388 * edge * s
      const z = 0.289 * edge * c
      return [
        x - 0.01 * z,
        y + r * (0.008 * Math.cos(3 * a) + 0.004 * Math.sin(5 * a + 0.38)) - 0.036 * z,
        z,
      ]
    },
    (x, y, z, i) => {
      const stroke = fb(42 * x + 18 * z, 65 * z - 8 * x)
      const mark = Math.sin(113 * x + 23 * z + 3.31 * Math.sin(11 * z))
      const stain = bell(x + 0.205 + z * 0.45, 0.065) * bell(z - 0.08, 0.18)
      return section[Math.floor(i / n)][2]
        .clone()
        .multiplyScalar(0.92 + 0.15 * stroke + 0.026 * mark - 0.16 * stain)
    }
  )
  m.curl(
    [
      [-0.3, 0.022, 0.082],
      [-0.224, 0.036, 0.061],
      [-0.178, 0.039, 0.018],
      [-0.079, 0.039, -0.057],
      [-0.054, 0.038, -0.126],
    ],
    [0.0003, 0.001, 0.0015, 0.001, 0.0002],
    0xb4a282,
    20,
    5
  )
}

export function bill(w, root) {
  const part = (name) => new Model(w, 1469, 840, name)
  const n = w.cpu ? 17 : 30
  const body = part('Птица с доской')
  feet(body, n)
  arms(body, n)
  hands(body, n)
  const figure = mount(body, root, [0, 0, 0])
  const crop = part('Розовое брюхо птицы')
  belly(crop)
  const torso = mount(crop, figure, [-2.18, 0, -1.08])

  const skull = part('Голова птицы под диском')
  head(skull)
  beak(skull, false)
  const face = mount(skull, figure, [-2.08, 1.14, -0.79])
  const mandible = part('Нижняя створка клюва')
  beak(mandible, true)
  const jaw = mount(mandible, face, [0, -0.051, 0.091])
  const eyes = [-1, 1].map((d) => {
    const eyeModel = part(d < 0 ? 'Дальний глаз птицы' : 'Ближний глаз птицы')
    eye(eyeModel, d)
    const lid = mount(eyeModel, face, [0.145 * d, d > 0 ? 0.036 : 0.023, d > 0 ? 0.071 : 0.066])
    lid.rotation.set(-0.055, 1.04 * d, -0.045 * d, 'YXZ')
    return lid
  })
  const cap = part('Белый диск птицы')
  disk(cap)
  const diskPivot = new Group()
  face.add(diskPivot)
  diskPivot.position.set(-0.086, 0.268, 0.115)
  diskPivot.rotation.y = 1.035
  const brim = mount(cap, diskPivot, [0, 0, 0])
  brim.rotation.set(0.4, 0, 0.28, 'YXZ')
  const sound = new Object3D()
  sound.name = 'У клюва птицы'
  sound.position.set(0.006, -0.072, 0.245)
  face.add(sound)
  figure.userData.bill = sound

  function move(t) {
    const phase = ((t % period) + period) % period
    const seam = pulse(phase, 0.09, 0.57, 20.32, 20.96)
    const breath = seam * (0.5 + 0.5 * Math.sin(1.88 * phase - 0.58))
    let startle = 0
    for (const at of catches) startle += pulse(phase, at - 0.06, at + 0.1, at + 0.27, at + 0.69)
    const listen = pulse(phase, 8.45, 9.37, 10.58, 11.7) - 0.44 * pulse(phase, 17.1, 17.88, 18.91, 19.62)
    let blink = 0
    for (const at of [2.43, 6.62, 11.76, 13.23, 17.91])
      blink += pulse(phase, at, at + 0.063, at + 0.078, at + 0.166)
    torso.scale.set(1 + 0.008 * breath, 1 + 0.012 * breath, 1 + 0.032 * breath)
    face.position.y = 1.14 + 0.008 * breath + 0.012 * startle
    face.rotation.set(
      0.091 + 0.048 * startle - 0.048 * listen,
      -1.035 + 0.064 * listen,
      -0.049 - 0.027 * startle,
      'YXZ'
    )
    jaw.rotation.x = 0.235 + 0.145 * startle + 0.022 * breath - 0.066 * listen
    brim.rotation.x = 0.4 - 0.046 * startle + 0.009 * breath
    // Let the disc tip on the crown. Correct the offset of its tilted
    // underside as the beak opens and the near edge rises.
    diskPivot.position.y = 0.24595 - 0.00562 * startle + 0.0011 * breath
    for (const eye of eyes) eye.scale.y = 1 - 0.92 * blink
  }
  w.animate.push(move)
  move(0)
  return figure
}
