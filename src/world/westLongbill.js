import { MathUtils, Vector3 } from 'three'
import { cuts } from '../foley.js'
import { color, TAU } from '../paint.js'
import { Model } from './art.js'
import { cueCycle, cueOffset, cueSpeed } from './events.js'
import { attach, bind, pivot, pulse } from './rig.js'
import { rings, sweep } from './sculpt.js'

const { lerp, smoothstep, smootherstep } = MathUtils
const origin = [-29.12, 2.74, -18.9]
const belly = [0.5, 0.45]
const crown = [-0.025, 1.84, -0.045]
const cheek = [-0.369, 1.383, 0.245]
const farCrown = [0.249, 1.8, 0.159]
const eye = [0.008, 1.554, 0.336]
const hinge = [-0.022, 1.382, 0.03]
const voicePoint = [0.395, 1.302, 0.07]
const voice = ['croak', 6.2, 0.07, 17.6, 0.9]
const voiceCue = [voice[3], 6.42]
const chestJoint = 1
const jawJoint = 6
const billGrip = [2.8944, -0.2881, 0.145]
const billTip = [3.2964, -0.9313, 0.18]
const creatureBill = [
  [0.8, 1.25, 0.085],
  [1.02, 1.11, 0.1],
  [1.175, 1.005, 0.108],
]
const creatureToe = [
  [1.66, 0.721, 0.226],
  [1.8, 0.784, 0.173],
]

export function westLongbillBelly(x, z) {
  const rise = Math.max(0, Math.hypot(x / belly[0], z / belly[1]) - 1)
  return 0.85 * rise * rise
}

// Horizontal stations after the flattened underside, including the nape
// and the shallow seat for the red shell. Each row holds Y, X, Z and two radii.
const trunk = [
  [0.242, 0, 0, 0.767, 0.6903],
  [0.285, -0.003, -0.003, 0.787, 0.711],
  [0.35, -0.011, -0.009, 0.814, 0.728],
  [0.43, -0.017, -0.014, 0.828, 0.727],
  [0.5, -0.022, -0.019, 0.823, 0.701],
  [0.58, -0.029, -0.029, 0.812, 0.653],
  [0.7, -0.037, -0.036, 0.783, 0.593],
  [0.84, -0.04, -0.035, 0.716, 0.524],
  [0.98, -0.049, -0.023, 0.615, 0.454],
  [1.09, -0.064, -0.007, 0.498, 0.396],
  [1.19, -0.075, 0, 0.428, 0.365],
  [1.3, -0.078, 0.005, 0.403, 0.354],
  [1.41, -0.064, 0.005, 0.417, 0.356],
  [1.51, -0.057, -0.005, 0.437, 0.355],
  [1.61, -0.065, -0.021, 0.441, 0.351],
  [1.71, -0.058, -0.025, 0.421, 0.338],
  [1.785, -0.047, -0.036, 0.392, 0.318],
  [1.839, -0.034, -0.043, 0.347, 0.285],
  [1.868, -0.025, -0.045, 0.304, 0.262],
  [1.872, -0.025, -0.045, 0.269, 0.225],
  [1.859, -0.025, -0.045, 0.197, 0.173],
  [1.846, -0.025, -0.045, 0.106, 0.092],
  [1.84, -0.025, -0.045, 0.0001, 0.0001],
]

const wingOutline = [
  [0.235, 1.26, 1.27],
  [0.3, 0.99, 1.73],
  [0.4, 0.76, 2.13],
  [0.51, 0.6, 2.53],
  [0.62, 0.45, 2.76],
  [0.73, 0.32, 2.85],
  [0.85, 0.22, 2.82],
  [0.98, 0.12, 2.69],
  [1.09, 0.071, 2.42],
  [1.18, 0.14, 1.97],
  [1.25, 0.32, 1.41],
  [1.28, 0.76, 0.77],
]

const wingSpots = [
  [-0.19, 0.98, 0.024, 0.034, -0.3],
  [-0.32, 1.04, 0.039, 0.031, -0.37],
  [-0.46, 1.085, 0.032, 0.028, -0.24],
  [-0.23, 0.85, 0.037, 0.045, -0.37],
  [-0.39, 0.905, 0.034, 0.039, -0.31],
  [-0.54, 0.943, 0.032, 0.039, -0.38],
  [-0.29, 0.714, 0.036, 0.043, -0.64],
  [-0.45, 0.77, 0.033, 0.043, -0.58],
  [-0.595, 0.808, 0.028, 0.038, -0.41],
  [-0.39, 0.61, 0.036, 0.031, -0.6],
  [-0.55, 0.66, 0.031, 0.033, -0.45],
  [-0.654, 0.71, 0.021, 0.03, -0.23],
  [0.11, 1.008, 0.024, 0.029, 0.21],
  [0.25, 1.01, 0.03, 0.027, 0.36],
  [0.39, 0.975, 0.034, 0.028, 0.36],
  [0.49, 0.924, 0.021, 0.032, 0.3],
  [0.168, 0.864, 0.032, 0.039, 0.55],
  [0.3, 0.855, 0.029, 0.038, 0.39],
  [0.43, 0.827, 0.029, 0.041, 0.56],
  [0.565, 0.77, 0.025, 0.034, 0.4],
  [0.23, 0.726, 0.024, 0.033, 0.48],
  [0.36, 0.713, 0.029, 0.039, 0.66],
  [0.53, 0.661, 0.032, 0.035, 0.57],
  [0.41, 0.61, 0.022, 0.028, 0.54],
].map(([x, y, w, h, tilt]) => [x, y, w, h, Math.cos(tilt), Math.sin(tilt)])

const bellyBlue = color(0x102d3a)
const cobalt = color(0x175889)
const azure = color(0x568eab)
const teal = color(0x1d4360)
const warm = color(0x76604b)
const coverts = color(0xb68c58)
const bark = color(0x382f28)
const silver = color(0xcfcbc0)
const umber = color(0x4e2b16)
const wingDark = color(0x232627)
const neck = color(0x8c8166)
const cheekGold = color(0xb69870)
const eyeWash = color(0xb48972)
const headLight = color(0xc6c2a2)
const billDark = color(0x252822)
const billRoot = color(0xaaa790)
const billBase = color(0x9b9073)
const billLight = color(0xc3c3ae)
const billEdge = color(0x716958)
const footLight = color(0xa0522c)
const footShade = color(0x3e2b20)

function wingLimits(y) {
  const at = wingOutline.findIndex(([h]) => y < h)
  if (at < 1) return [0, 0]
  const [y0, a, b] = wingOutline[at - 1]
  const [y1, c, d] = wingOutline[at]
  const t = (y - y0) / (y1 - y0)
  return [lerp(a, c, t), lerp(b, d, t)]
}

function wingRim(angle, side) {
  const lowest = side > 0 ? 0.94 : 0.88
  const inside = 0.39 * (1 - smoothstep(angle, 0.2, lowest))
  const outside = 0.17 * smoothstep(angle, lowest, 1.79)
  return 0.493 + inside + outside - 0.09 * smoothstep(angle, 1.8, 2.8)
}

function spotStrength(x, y) {
  let shade = 0
  for (const [px, py, w, h, cos, sin] of wingSpots) {
    const dx = x - px
    const dy = y - py
    if (Math.abs(dx) > 0.079 || Math.abs(dy) > 0.073) continue
    const u = (cos * dx + sin * dy) / w
    const v = (-sin * dx + cos * dy) / h
    const edge = Math.hypot(u, v) + 0.13 * Math.sin(6 * u + 8 * v)
    shade = Math.max(shade, 1 - smoothstep(edge, 0.62, 1.17))
  }
  return shade
}

function body(m) {
  const rows = []
  const undersideSteps = m.world.cpu ? 13 : 23
  for (let i = 0; i <= undersideSteps; i++) {
    const r = lerp(0.0001, 1.534, i / undersideSteps)
    rows.push([westLongbillBelly(belly[0] * r, 0), 0, 0, belly[0] * r, belly[1] * r])
  }
  const subdivisions = m.world.cpu ? 4 : 7
  for (let i = 0; i < trunk.length - 1; i++) {
    const a = trunk[i]
    const b = trunk[i + 1]
    for (let j = 1; j <= subdivisions; j++) {
      const t = j / subdivisions
      rows.push(a.map((value, k) => lerp(value, b[k], t)))
    }
  }
  const bands = rows.map(([y]) => wingLimits(y))
  const sides = m.world.cpu ? 100 : 168
  const paint = color(0),
    wing = color(0),
    fur = color(0)
  const wave = (u, v) => Math.sin(79 * u + 0.47 * Math.sin(21 * v)) * Math.cos(44 * v - 22 * u)
  const g = rings(
    m,
    rows.length,
    sides,
    (row, t) => {
      const [y, x, z, width, depth] = rows[row]
      const angle = Math.acos(-Math.sin(t))
      const side = Math.sign(Math.cos(t))
      const [inner, outer] = bands[row]
      const overlap = smoothstep(angle, inner, inner + 0.15) * smoothstep(outer - angle, 0, 0.2)
      const edge = wingRim(angle, side)
      const ribs = 0.007 * Math.sin(41 * angle + 13 * y) ** 4
      const mantle = overlap * (0.024 + ribs + 0.014 * Math.exp(-((y - edge) ** 2) / 0.006))
      const hollow = 0.037 * Math.exp(-(((y - cheek[1]) / 0.12) ** 2 + ((t - 5.47) / 0.22) ** 2))
      return [x + (width + mantle - hollow) * Math.cos(t), y, z - (depth + mantle - hollow) * Math.sin(t)]
    },
    (x, y, z, i) => {
      const row = Math.floor(i / sides)
      const t = (TAU * (i % sides)) / sides
      const angle = Math.acos(-Math.sin(t))
      const side = Math.sign(Math.cos(t))
      const highlight = Math.exp(-(((x + 0.018) / 0.174) ** 2 + ((y - 0.78) / 0.24) ** 2))
      const lit = smoothstep(y, 0.04, 0.43) * (1 - 0.74 * smoothstep(angle, 0.81, 2.45))
      const stroke = wave(x + 0.13 * z, y)
      paint
        .copy(bellyBlue)
        .lerp(cobalt, lit * 0.92)
        .lerp(azure, 0.79 * highlight)
      paint.lerp(teal, 0.32 * smoothstep(angle, 1.3, 2.72))
      paint.multiplyScalar(1 + 0.12 * stroke + 0.08 * Math.sin(154 * (x - 0.14 * y * x)))
      const [inner, outer] = bands[row]
      const onWing = smoothstep(angle, inner, inner + 0.075) * smoothstep(outer - angle, 0, 0.14)
      const edge = wingRim(angle, side)
      const covert = smoothstep(y, edge - 0.014, edge + 0.033)
      const shoulder = smoothstep(y, edge + 0.062, 1.238)
      const feather = 0.45 + 0.23 * Math.cos(46 * angle + 18 * y) + 0.12 * stroke
      wing.copy(wingDark).lerp(warm, 0.16 + 0.25 * feather)
      fur.copy(coverts).lerp(bark, 0.78 * shoulder + 0.1 * smoothstep(angle, 1.22, 2.8))
      const frontSpots = spotStrength(x, y) * (1 - smoothstep(angle, 1.06, 1.44))
      const farSpots =
        Math.pow(Math.max(0, Math.sin(29 * angle + 11 * y) * Math.sin(36 * y - 4 * angle)), 2.2) *
        (0.54 * smoothstep(angle, 1.09, 1.5))
      fur.lerp(umber, Math.max(frontSpots, farSpots) * 0.92)
      wing.lerp(fur, covert)
      const edging = Math.exp(-(((y - edge - 0.016) / 0.02) ** 2))
      wing.lerp(silver, Math.min(1, edging * (0.84 + feather * 0.18)))
      wing.multiplyScalar(1 + 0.15 * (feather - 0.45))
      paint.lerp(wing, onWing)
      const eyeTone = Math.exp(-(((x - 0.026) / 0.195) ** 2 + ((y - 1.493) / 0.079) ** 2))
      const brow = Math.exp(-(((y - 1.63) / 0.096) ** 2 + ((x + 0.01) / 0.31) ** 2))
      fur.copy(neck).lerp(cheekGold, 0.34 + 0.22 * Math.sin(13 * y + 6 * x) ** 2)
      fur.lerp(eyeWash, 0.56 * eyeTone).lerp(headLight, 0.78 * brow + 0.15 * smoothstep(y, 1.57, 1.82))
      fur.multiplyScalar(1 + 0.13 * stroke)
      return paint.lerp(fur, smoothstep(y, 1.02, 1.24))
    }
  )
  // Close the two tiny rings with fans instead of collapsing their normals.
  const ids = Array.from(g.index.array)
  const last = (rows.length - 1) * sides
  for (let i = 1; i < sides - 1; i++) {
    ids.push(0, i + 1, i, last, last + i, last + i + 1)
  }
  g.setIndex(ids)
  g.computeVertexNormals()
  bind(g, 0, chestJoint, (x, y, z, i) => {
    const [inner] = bands[Math.floor(i / sides)]
    const angle = Math.acos(-Math.sin((TAU * (i % sides)) / sides))
    return (
      smoothstep(y, 0.28, 0.57) *
      (1 - smoothstep(y, 0.86, 1.08)) *
      smoothstep(z, 0.31, 0.54) *
      (1 - smoothstep(Math.abs(x), 0.24, 0.45)) *
      (1 - smoothstep(angle, inner - 0.095, inner))
    )
  })
}

// X, feather-to-horn transition, oral seam, lower edge, center Z, width.
// The far third keeps bending after the thin point held by the runner.
const bill = [
  [0.07, 1.51, 1.383, 1.272, 0.004, 0.135],
  [0.15, 1.574, 1.374, 1.259, 0.017, 0.171],
  [0.25, 1.578, 1.348, 1.227, 0.033, 0.187],
  [0.36, 1.551, 1.306, 1.191, 0.048, 0.199],
  [0.47, 1.488, 1.251, 1.144, 0.061, 0.194],
  [0.59, 1.394, 1.19, 1.104, 0.072, 0.168],
  [0.69, 1.32, 1.147, 1.063, 0.078, 0.142],
  [0.8, 1.25, 1.095, 1.018, 0.085, 0.122],
  [0.91, 1.18, 1.031, 0.969, 0.094, 0.109],
  [1.02, 1.11, 0.969, 0.912, 0.1, 0.096],
  [1.175, 1.005, 0.884, 0.833, 0.108, 0.084],
  [1.36, 0.877, 0.774, 0.74, 0.115, 0.076],
  [1.52, 0.779, 0.695, 0.668, 0.119, 0.072],
  [1.66, 0.69, 0.613, 0.588, 0.122, 0.067],
  [1.79, 0.607, 0.537, 0.514, 0.124, 0.061],
  [1.91, 0.517, 0.456, 0.435, 0.126, 0.054],
  [2.08, 0.4, 0.352, 0.333, 0.129, 0.047],
  [2.24, 0.292, 0.247, 0.229, 0.132, 0.039],
  [2.4, 0.163, 0.123, 0.107, 0.134, 0.033],
  [2.57, 0.038, 0.001, -0.012, 0.137, 0.028],
  [2.74, -0.102, -0.135, -0.148, 0.141, 0.022],
  [billGrip[0], -0.271, -0.296, -0.3052, billGrip[2], 0.0164],
  [3.013, -0.414, -0.435, -0.442, 0.153, 0.013],
  [3.123, -0.554, -0.574, -0.578, 0.161, 0.0101],
  [3.213, -0.691, -0.708, -0.712, 0.167, 0.0077],
  [3.277, -0.817, -0.829, -0.832, 0.173, 0.0053],
  [3.301, -0.893, -0.9, -0.902, 0.177, 0.003],
  [billTip[0], billTip[1], billTip[1] - 0.0003, billTip[1] - 0.001, billTip[2], 0.0003],
]

function billPart(m, lower) {
  const rows = []
  const limit = lower ? 12 : bill.length
  const divisions = m.world.cpu ? 2 : 4
  for (let j = 0; j < limit - 1; j++)
    for (let i = 0; i < divisions; i++)
      rows.push(bill[j].map((value, k) => lerp(value, bill[j + 1][k], i / divisions)))
  rows.push(bill[limit - 1])
  const sides = m.world.cpu ? 24 : 40
  const dye = color(0)
  const mesh = rings(
    m,
    rows.length,
    sides,
    (row, t) => {
      const [x, top, seam, bottom, z, width] = rows[row]
      const c = Math.cos(t),
        s = Math.sin(t)
      const fuse = smoothstep(x, 0.8, 1.28)
      const height = lower
        ? lerp(c > 0 ? 0.002 : seam - bottom, 0.002, fuse)
        : c > 0
          ? top - seam
          : lerp(0.005, seam - bottom, fuse)
      const shift = c * height
      // As the final point turns down, its section also turns to stay normal
      // to the long axis. The runner's section remains in its measured plane.
      const bend = smoothstep(x, billGrip[0], 3.28)
      const lip = lower ? 0.011 * (1 - fuse) + 0.01 * fuse : 0
      return [
        x + shift * bend * 0.66,
        seam - lip + shift * (1 - 0.44 * bend),
        z + width * s * (lower ? 0.92 - 0.14 * fuse : 1 - 0.08 * c),
      ]
    },
    (x, y, z, i) => {
      const t = (TAU * (i % sides)) / sides
      const shade = Math.cos(t)
      const flank = Math.sin(t)
      const tip = smoothstep(x, 0.64, 1.3)
      const line = 0.13 * Math.sin(61 * y + 32 * x + 28 * z) + 0.042 * Math.cos(102 * z - 98 * y)
      dye.copy(billRoot).lerp(lower ? billEdge : billLight, 0.3 + 0.25 * flank - 0.24 * shade)
      if (!lower) dye.lerp(billDark, 0.82 * smoothstep(shade, 0.69, 0.99) * smoothstep(x, 0.34, 0.75))
      dye.lerp(billBase, 0.9 * (1 - smoothstep(x, 0.3, 0.64)))
      dye.lerp(billDark, tip)
      return dye.multiplyScalar(1 + line + 0.23 * shade * tip)
    }
  )
  if (lower) bind(mesh, 0, jawJoint, (x) => 1 - smootherstep(x, 0.61, 1.2))
}

function eyes(m) {
  for (const side of [-1, 1]) {
    const [x, y, d] = eye
    const z = side * d
    const pitch = -0.15
    const yaw = side * 0.17
    const lid = side < 0 ? 2 : 4
    const pupil = lid + 1
    m.oval([x, y, z - side * 0.003], [0.101, 0.082, 0.023], 0xa58a69, [0, yaw, pitch], 28)
    bind(m.oval([x, y, z + side * 0.017], [0.083, 0.064, 0.031], 0x312b23, [0, yaw, pitch], 30), lid)
    bind(
      m.oval(
        [x + 0.007, y - 0.003, z + side * 0.036],
        [0.058, 0.052, 0.02],
        0x554731,
        [0, yaw, pitch],
        28
      ),
      pupil
    )
    bind(
      m.oval([x + 0.014, y, z + side * 0.049], [0.047, 0.045, 0.017], 0x101312, [0, yaw, pitch], 28),
      pupil
    )
    bind(m.oval([x - 0.005, y + 0.024, z + side * 0.062], [0.014, 0.012, 0.004], 0xd7d8c8, [], 14), pupil)
    bind(m.oval([x + 0.029, y - 0.019, z + side * 0.064], [0.006, 0.005, 0.002], 0x72898b, [], 10), pupil)
    m.oval(
      [0.435, 1.36, 0.056 + side * 0.173],
      [0.029, 0.01, 0.006],
      0x635a4d,
      [0, side * 0.25, -0.37],
      16
    )
  }
}

function crest(m) {
  const sides = m.world.cpu ? 6 : 10
  const quills = [
    [-0.205, 0.36, 0.085],
    [-0.163, 0.51, 0.13],
    [-0.118, 0.34, 0.1],
    [-0.073, 0.45, 0.14],
    [-0.025, 0.65, 0.27],
    [0.02, 0.43, 0.17],
    [0.064, 0.49, 0.2],
    [0.107, 0.34, 0.13],
    [0.15, 0.39, 0.18],
    [0.193, 0.29, 0.15],
    [0.227, 0.24, 0.12],
  ]
  for (const [z, height, lean] of quills) {
    const base = color(0x624e2e).lerp(warm, 0.3 + 0.9 * Math.abs(z))
    sweep(
      m,
      [
        [-0.356 + 0.16 * Math.abs(z), 1.68 + 0.24 * Math.abs(z), z, 0.028, 0.018],
        [-0.422, 1.827, z * 1.07, 0.023, 0.017],
        [-0.486 - 0.25 * lean, 1.894 + 0.38 * height, z * 1.2, 0.011, 0.01],
        [-0.526 - 0.62 * lean, 1.922 + 0.72 * height, z * 1.32, 0.004, 0.0045],
        [-0.566 - lean, 1.922 + height, z * 1.39, 0.0003, 0.0004],
      ],
      () => base,
      sides
    )
  }
}

const leftLeg = [
  [-0.379, 0.273, 0.111, 0.126],
  [-0.564, 0.182, 0.243, 0.109],
  [-0.744, 0.224, 0.294, 0.086],
  [-0.951, 0.355, 0.321, 0.068],
  [-1.18, 0.489, 0.325, 0.056],
  [-1.39, 0.609, 0.317, 0.05],
  [-1.56, 0.731, 0.299, 0.044],
]
const rightLeg = [
  [0.406, 0.29, -0.113, 0.127],
  [0.592, 0.159, -0.12, 0.101],
  [0.751, 0.095, -0.079, 0.079],
  [0.939, 0.205, -0.053, 0.063],
  [1.178, 0.374, 0.024, 0.054],
  [1.405, 0.525, 0.14, 0.047],
  [1.557, 0.562, 0.216, 0.047],
]
const toes = [
  [
    [-1.49, 0.684, 0.298, 0.047],
    [-1.624, 0.805, 0.265, 0.033],
    [-1.711, 0.979, 0.218, 0.023],
    [-1.794, 1.063, 0.197, 0.015],
    [-1.896, 1.059, 0.187, 0.007],
    [-1.947, 1.04, 0.168, 0.002],
  ],
  [
    [-1.53, 0.72, 0.3, 0.043],
    [-1.721, 0.827, 0.336, 0.027],
    [-1.88, 0.913, 0.344, 0.019],
    [-2.03, 0.904, 0.344, 0.013],
    [-2.129, 0.933, 0.33, 0.009],
    [-2.15, 0.894, 0.312, 0.0025],
  ],
  [
    [-1.49, 0.696, 0.315, 0.04],
    [-1.635, 0.752, 0.405, 0.029],
    [-1.763, 0.747, 0.429, 0.022],
    [-1.876, 0.721, 0.425, 0.014],
    [-1.948, 0.685, 0.401, 0.003],
  ],
  [
    [-1.483, 0.674, 0.312, 0.035],
    [-1.461, 0.553, 0.355, 0.026],
    [-1.433, 0.465, 0.343, 0.023],
    [-1.468, 0.438, 0.337, 0.008],
    [-1.491, 0.467, 0.327, 0.003],
  ],
  [
    [-1.107, 0.456, 0.32, 0.026],
    [-1.184, 0.365, 0.282, 0.019],
    [-1.216, 0.238, 0.242, 0.011],
    [-1.208, 0.067, 0.235, 0.002],
  ],
  [
    [1.193, 0.384, 0.029, 0.029],
    [1.304, 0.293, 0.005, 0.022],
    [1.374, 0.202, -0.014, 0.012],
    [1.404, 0.087, -0.039, 0.0025],
  ],
  [
    [1.515, 0.548, 0.213, 0.047],
    [1.622, 0.635, 0.224, 0.035],
    [1.66, 0.69, 0.226, 0.031],
    [1.727, 0.716, 0.207, 0.03],
    [1.8, 0.756, 0.173, 0.028],
    [1.865, 0.76, 0.142, 0.015],
    [1.921, 0.735, 0.119, 0.006],
  ],
  [
    [1.558, 0.556, 0.221, 0.042],
    [1.655, 0.63, 0.214, 0.031],
    [1.76, 0.619, 0.189, 0.027],
    [1.805, 0.554, 0.188, 0.024],
    [1.812, 0.465, 0.197, 0.019],
    [1.782, 0.433, 0.17, 0.009],
    [1.739, 0.456, 0.148, 0.0035],
  ],
  [
    [1.509, 0.546, 0.19, 0.041],
    [1.557, 0.612, 0.118, 0.032],
    [1.622, 0.654, 0.039, 0.024],
    [1.735, 0.624, 0.017, 0.021],
    [1.816, 0.552, 0.03, 0.016],
    [1.85, 0.488, 0.054, 0.005],
  ],
]

function foot(m, points, finger) {
  const stations = []
  for (let k = 0; k < points.length - 1; k++) {
    for (const f of [0, 0.5]) {
      const p = points[k].map((v, c) => lerp(v, points[k + 1][c], f))
      stations.push([...p, p[3] * (finger ? 0.85 : 0.76)])
    }
  }
  const last = points.at(-1)
  stations.push([...last, last[3] * 0.85])
  const sides = m.world.cpu ? 9 : 16
  const dye = color(0)
  sweep(
    m,
    stations,
    (_x, y, z, i) => {
      const t = (TAU * (i % sides)) / sides
      const ridge = (1 - Math.sin(t)) * 0.5
      const grain = 0.5 + 0.5 * Math.sin(40 * y + 56 * z + 0.3 * Math.sin(83 * y))
      const fade = finger ? 0.85 * smoothstep(i / (sides * stations.length), 0.73, 0.99) : 0
      return dye.copy(footShade).lerp(footLight, (1 - fade) * (0.12 + 0.71 * ridge + 0.12 * grain))
    },
    sides
  )
}

function tail(m) {
  const dark = color(0x23333a)
  for (let i = -3; i <= 3; i++) {
    const a = Math.abs(i) / 3
    const dye = dark.clone().lerp(teal, 0.24 + 0.18 * a)
    sweep(
      m,
      [
        [i * 0.076, 0.62 + 0.037 * a, -0.49, 0.052, 0.076],
        [i * 0.088, 0.45 + 0.032 * a, -0.663, 0.037, 0.08],
        [i * 0.096, 0.29 + 0.057 * a, -0.806 + 0.06 * a, 0.024, 0.068],
        [i * 0.094, 0.24 + 0.069 * a, -0.911 + 0.098 * a, 0.01, 0.052],
        [i * 0.087, 0.21 + 0.068 * a, -0.938 + 0.1 * a, 0.002, 0.014],
      ],
      () => dye,
      m.world.cpu ? 6 : 10,
      [1, 0, 0]
    )
  }
}

export function westLongbill(w) {
  const u = 536
  const v = 432.5
  const m = new Model(w, u, v, 'Западная граница Круга · длинноклювая птица')
  body(m)
  tail(m)
  crest(m)
  billPart(m, false)
  billPart(m, true)
  eyes(m)
  foot(m, leftLeg, false)
  foot(m, rightLeg, false)
  for (const points of toes) foot(m, points, true)
  for (const g of m.shapes) if (!g.hasAttribute('joints')) bind(g, 0)

  const o = m.place(1, 0, 0, origin[1])
  o.position.fromArray(origin)
  o.material = w.coat
  o.userData.perches = { crown, cheek, farCrown, bill: creatureBill, toe: creatureToe, billGrip, billTip }
  const a = attach(w, o, pose, {
    u,
    v,
    carrier: true,
    freeLook: true,
    beast: {
      kind: 'bird',
      reach: eye[0],
      eye: eye[1],
      voice,
      voicePoint,
      voiceCue,
      voiceJoint: jawJoint,
    },
  })
  o.actor = a
  const visitor = new Vector3()
  const target = new Vector3()
  const envelope = cuts[voice[0]][2]

  function pose(actor, time, eyePosition) {
    const { b } = actor
    const phase = MathUtils.euclideanModulo(time, voiceCue[0])
    const breath = 0.011 * Math.sin((TAU * 4 * phase) / voiceCue[0])
    pivot(b[chestJoint], b[0], [0, 0.57, 0.33], 0, 0, 0, 0, 0.17 * breath, breath)
    const at = 20 * voice[4] * cueSpeed(a.id, cueCycle(time, ...voiceCue)) * cueOffset(time, voiceCue)
    const k = Math.floor(at)
    const call = lerp(envelope[k] ?? 0, envelope[k + 1] ?? 0, at - k)
    pivot(b[jawJoint], b[0], hinge, 0, 0, -0.034 * call)

    const blink = Math.max(
      pulse(phase, 2.47, 2.55, 2.602, 2.748),
      pulse(phase, 6.75, 6.817, 6.855, 6.986),
      pulse(phase, 11.89, 11.969, 12.017, 12.186),
      0.79 * pulse(phase, 12.2, 12.269, 12.305, 12.449)
    )
    const look =
      pulse(time - (actor.noticedAt ?? -20), 0.05, 0.32, 1.19, 1.94) *
      pulse(phase, 0, 0.48, voiceCue[0] - 0.48, voiceCue[0])
    if (eyePosition) o.worldToLocal(visitor.copy(eyePosition))
    const trackBill = pulse(phase, 9.2, 9.56, 10.28, 11.01)
    for (const side of [-1, 1]) {
      const lid = side < 0 ? 2 : 4
      const shut = blink * (side < 0 ? 0.9 : 0.94)
      b[lid].makeScale(1, 1 - shut, 1).setPosition(0, eye[1] * shut - 0.01 * blink, 0)
      const angle = look * smoothstep(side * visitor.z, 0.16, 0.54)
      target.set(visitor.x - eye[0], visitor.y - eye[1], visitor.z - side * eye[2]).normalize()
      const dx = 0.009 * trackBill + 0.018 * angle * target.x
      const dy = -0.008 * trackBill + 0.015 * angle * target.y
      pivot(b[lid + 1], b[lid], eye, 0, 0, 0, dx, dy)
    }
  }
  pose(a, 0)
  return o
}
