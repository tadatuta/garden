import { cueSpeed } from '../events.js'
import { MathUtils } from 'three'
import { calls } from '../calls.js'
import { color, mix } from '../../paint.js'
import { clearHead } from '../footing.js'
import { assign, bind, blink, chain, drift, pivot, pulse, random } from '../rig.js'
import { rings, sweep } from '../sculpt.js'
import { alert } from '../wildlife.js'

const sides = [-1, 1]
const pearl = 0xfff3ca
const ink = 0x101015
const smooth = MathUtils.smoothstep
const rump = [-0.173, 0.388, 0]
const hinge = [0.172, 1.065, 0]

// The two dark blades overlap at the rump and curve up to rounded tips.
export function blueForkTail(f) {
  const profile = [
    [0, 0.027],
    [0.2, 0.03],
    [0.4, 0.03],
    [0.61, 0.029],
    [0.8, 0.028],
    [0.93, 0.027],
    [0.971, 0.025],
    [0.99, 0.018],
    [1, 0.001],
  ]
  const edge = color(0x30302b)
  for (const d of sides) {
    const sections = profile.map(([t, width]) => [
      rump[0] - (1.092 + d * 0.072) * t,
      rump[1] + (0.472 - d * 0.099) * t - (0.215 - d * 0.053) * t * (1 - t),
      d * (0.041 + 0.179 * t),
      width,
      Math.min(0.014 - 0.007 * t, width),
    ])
    sweep(
      f,
      sections,
      (_, y, z, i) => color(ink).lerp(edge, (i % 6 === 3 ? 0.4 : 0.08) + 0.13 * random(i, 61)),
      6
    )
  }
  for (let k = 0; k < 3; k++)
    sweep(
      f,
      [0, 0.32, 0.73, 0.94, 1].map((t) => [
        rump[0] - (0.402 - 0.103 * k) * t,
        0.354 - 0.013 * k - 0.057 * k * t + (0.031 + 0.012 * k) * t * t,
        0.051 * (k - 1) * (1 + t),
        0.026 - 0.022 * smooth(t, 0.94, 1),
        0.014,
      ]),
      ink,
      6
    )
}

function breast(m) {
  // One continuous surface from the cream vent up into the dark nape.
  const rows = [
    [0.126, -0.045, 0.009, 0.023],
    [0.162, -0.106, 0.093, 0.115],
    [0.231, -0.163, 0.156, 0.166],
    [0.336, -0.211, 0.228, 0.193],
    [0.443, -0.247, 0.281, 0.207],
    [0.563, -0.272, 0.32, 0.225],
    [0.668, -0.288, 0.342, 0.237],
    [0.777, -0.294, 0.341, 0.242],
    [0.862, -0.289, 0.31, 0.239],
    [0.941, -0.26, 0.243, 0.219],
    [1.011, -0.223, 0.189, 0.192],
    [1.088, -0.169, 0.18, 0.166],
    [1.159, -0.106, 0.231, 0.152],
    [1.217, -0.021, 0.234, 0.107],
    [1.247, 0.102, 0.117, 0.013],
  ]
  const n = m.world.cpu ? 24 : 48
  const sky = color(0x96c5d6),
    blue = color(0x265c7a),
    dark = color(0x152023)
  const g = rings(
    m,
    rows.length,
    n,
    (i, a) => {
      const [y, left, right, width] = rows[i]
      const down = Math.sin(a * 12 + 3 * y) * pulse(y, 0.146, 0.38, 0.71, 1.065)
      return [
        mix(left, right, 0.5 + 0.5 * Math.sin(a)) + 0.004 * down,
        y + 0.017 * down,
        (width + 0.004 * down) * Math.cos(a),
      ]
    },
    (x, y, z, i) => {
      const h = y - 0.49 * x + 0.071 * random(i, 43)
      return color(pearl)
        .lerp(sky, smooth(h, 0.418, 0.568))
        .lerp(blue, smooth(h, 0.632, 0.742))
        .lerp(dark, smooth(0.49 * y - x, 0.305, 0.538))
        .multiplyScalar(0.85 + random(i % n, 12) * 0.23)
    }
  )
  chain(g, n, [1, 2, 3], [0.52, 0.777, 0.956])
}

function legs(m, d) {
  const x = -0.071 * d,
    z = 0.121 * d
  const leg = sweep(
    m,
    [
      [x * 0.42, 0.345, z * 0.82, 0.076],
      [x * 0.54, 0.235, z, 0.085],
      [x - 0.021, 0.148, z, 0.041],
      [x - 0.026, 0.121, z, 0.024],
      [x, 0.042, z, 0.021],
      [x + 0.013, 0.032, z, 0.015],
    ],
    (x, y, z, i) => color(i % 10 < 4 ? 0xffefbf : 0xe8cf92),
    10
  )
  bind(leg, 0, 1, (_, y) => smooth(y, 0.126, 0.285))
  for (const k of [-1, 0, 1, 2]) {
    const rear = k === 2
    const dx = rear ? -0.117 : 0.208 - 0.052 * k * k,
      dz = rear ? 0.018 : k * 0.094
    const at = (t, y, r) => [x + t * dx, y, z + t * dz * d, r]
    sweep(
      m,
      [
        at(0, 0.041, 0.018),
        at(0.26, 0.03, 0.015),
        at(0.45, 0.026, 0.014),
        at(0.73, 0.024, 0.011),
        at(0.86, 0.024, 0.008),
        at(1, 0.013, 0.001),
      ],
      (_, y, z, i) => color(i > 30 ? 0xb18f5f : pearl),
      7
    )
  }
}

function wing(m, d) {
  const start = m.shapes.length
  // The long black primaries hang past the shorter coverts, bending back
  // towards the tail. The uphill wing is tucked a little higher.
  const high = d < 0 ? 0.109 : 0
  const rows = [
    [1.143, -0.047, 0.12, 0.005, 0.004],
    [1.083, -0.063, 0.168, 0.121, 0.048],
    [0.994, -0.081, 0.19, 0.174, 0.083],
    [0.898, -0.094, 0.197, 0.204, 0.101],
    [0.806, -0.106, 0.198, 0.214, 0.112],
    [0.703, -0.108, 0.2, 0.202, 0.109],
    [0.603, -0.105, 0.2, 0.17, 0.097],
    [0.501, -0.109, 0.192, 0.124, 0.076],
    [0.4, -0.139, 0.183, 0.069, 0.054],
    [0.303 + high * 0.39, -0.207, 0.169, 0.045, 0.034],
    [0.216 + high * 0.68, -0.314, 0.152, 0.038, 0.022],
    [0.123 + high * 0.89, -0.441, 0.137, 0.037, 0.014],
    [0.071 + high, -0.543, 0.124, 0.024, 0.008],
    [0.058 + high, -0.575, 0.12, 0.002, 0.002],
  ]
  const slate = color(0x293c38)
  rings(
    m,
    rows.length,
    m.world.cpu ? 14 : 24,
    (i, a) => {
      const [y, x, z, rx, rz] = rows[i]
      return [x + rx * Math.cos(a), y, d * z + rz * Math.sin(a)]
    },
    (x, y, z, i) =>
      color(ink)
        .lerp(slate, smooth(y - 0.46 * x, 0.531, 1.06))
        .multiplyScalar(0.73 + 0.47 * random(i, 16))
  )
  // Following the outer arc of each section keeps the little crescents
  // seated in the wing even as the wrist folds away from the body.
  const plume = (row, u, v, bend, r, tone) => {
    const path = [0, 0.28, 0.5, 0.75, 1].map((t) => {
      const j = row + bend * t + 0.294 * Math.sin(Math.PI * t)
      const i = Math.floor(j)
      const [y, x, z, rx, rz] = rows[i].map((a, k) => mix(a, rows[i + 1][k], j - i))
      const a = mix(u, v, t)
      const raised = tone === pearl ? 0.009 * Math.sin(Math.PI * t) : 0
      return [x + rx * Math.cos(a), y, d * (z + rz * Math.sin(a) + raised)]
    })
    m.curl(path, [0.002, r * 0.8, r, r * 0.68, 0.001], tone, 9, 6)
  }
  for (let k = 0; k < 6; k++)
    plume(3.46 + 0.47 * k, 1.39 - 0.106 * k, 2.95 - 0.293 * k, 1.55, 0.018, k % 2 ? 0x202126 : 0x28282a)
  for (let j = 0; j < 3; j++)
    for (let k = 0; k < 3; k++) {
      const u = 1.14 + 0.35 * k + 0.13 * (j % 2)
      plume(1.73 + 0.824 * j + 0.178 * k, u, u + 0.42, 0.12, 0.011, k === 1 ? 0x486671 : 0x26383e)
    }
  plume(4.32, 1.693, 0.698, 1.038, 0.017, pearl)
  for (const g of m.shapes.slice(start))
    bind(g, d < 0 ? 4 : 5, d < 0 ? 7 : 8, (_, y) => 1 - smooth(y, 0.294, 0.669))
}

function crown(m) {
  const start = m.shapes.length
  const tips = [
    [-0.349, 1.277],
    [-0.365, 1.467],
    [-0.253, 1.571],
    [-0.079, 1.618],
    [0.093, 1.619],
  ]
  for (const [k, [x, y]] of tips.entries()) {
    const z = (k - 2) * 0.069
    const tip = [x, y, z]
    m.curl(
      [
        [0.205, 1.229, 0],
        [0.051 + 0.029 * k, 1.294, z * 0.58],
        [0.5 * x, 0.5 * (y + 1.278), z * 0.9],
        tip,
      ],
      [0.007, 0.005, 0.003, 0.002],
      pearl,
      12,
      5
    )
    m.oval(tip, [0.014, 0.026, 0.015], pearl, [0, 0, 0.371 * (4 - k)], 8)
  }
  assign(m, start, 15)
  const brow = m.shapes.length
  for (const d of sides) {
    const stem = (t) => [
      0.382 + d * 0.017 - 0.084 * t + (0.294 + d * 0.112) * t * t,
      1.258 + 0.954 * t - 0.384 * t * t,
      d * (0.056 + 0.073 * t),
    ]
    m.curl([0, 0.22, 0.48, 0.76, 1].map(stem), [0.007, 0.005, 0.003, 0.001], 0x211b14, 16, 5)
    for (let k = 1; k <= 7; k++)
      m.oval(stem(0.112 + k * 0.114), [0.008, 0.014, 0.009], pearl, [0, 0, -0.108 * k], 7)
  }
  assign(m, brow, 16)
}

function face(m) {
  const start = m.shapes.length
  const sheen = color(0x36434e)
  sweep(
    m,
    [
      [-0.119, 1.123, 0, 0.012],
      [-0.036, 1.154, 0, 0.101, 0.123],
      [0.078, 1.194, 0, 0.144, 0.173],
      [0.175, 1.215, 0, 0.161, 0.196],
      [0.248, 1.222, 0, 0.154, 0.193],
      [0.325, 1.221, 0, 0.128, 0.169],
      [0.41, 1.211, 0, 0.094, 0.126],
      [0.462, 1.191, 0, 0.041, 0.071],
      [0.477, 1.193, 0, 0.006],
    ],
    (x, y, z, i) =>
      color(ink)
        .lerp(sheen, smooth(y - 0.32 * x, 1.06, 1.42))
        .multiplyScalar(0.81 + 0.43 * random(i)),
    m.world.cpu ? 16 : 28
  )
  // The black hood flows straight into the hooked upper mandible.
  sweep(
    m,
    [
      [0.19, 1.145, 0, 0.052, 0.147],
      [0.306, 1.185, 0, 0.076, 0.151],
      [0.396, 1.201, 0, 0.083, 0.124],
      [0.493, 1.193, 0, 0.055, 0.092],
      [0.582, 1.161, 0, 0.034, 0.065],
      [0.646, 1.119, 0, 0.021, 0.035],
      [0.681, 1.082, 0, 0.012, 0.016],
      [0.695, 1.037, 0, 0.002],
    ],
    (x, y, z, i) => color(i % 12 >= 2 && i % 12 <= 4 ? 0x491e17 : ink),
    12
  )
  for (const d of sides) {
    m.oval([0.441, 1.226, d * 0.106], [0.028, 0.008, 0.006], 0x544434, [0, d * 0.29, -0.18], 9)
    const line = (points, r, tone) =>
      m.curl(
        points.map(([x, y, z]) => [x, y, z * d]),
        r,
        tone,
        14,
        6
      )
    line(
      [
        [0.145, 1.08, 0.106],
        [0.186, 1.103, 0.146],
        [0.343, 1.159, 0.152],
        [0.49, 1.177, 0.089],
        [0.624, 1.127, 0.044],
      ],
      [0.004, 0.012, 0.009, 0.004, 0.002],
      pearl
    )
    for (let k = 0; k < 3; k++)
      line(
        [
          [0.308, 1.176, 0.175],
          [0.198, 1.174 + 0.012 * k, 0.194],
          [0.064, 1.151 + 0.026 * k, 0.169],
          [0.001, 1.131 + 0.04 * k, 0.144],
        ],
        [0.002, 0.005, 0.003, 0.001],
        k === 1 ? pearl : 0x8bb1bd
      )
    const eye = m.shapes.length
    m.oval([0.253, 1.268, d * 0.181], [0.036, 0.034, 0.014], 0x403a30, [], 12)
    m.oval([0.254, 1.268, d * 0.19], [0.03, 0.03, 0.019], 0x090a0c, [], 12)
    m.oval([0.247, 1.277, d * 0.208], [0.007, 0.008, 0.005], pearl, [], 8)
    assign(m, eye, 6)
  }
  assign(m, start, 3)
  const jaw = m.shapes.length
  sweep(
    m,
    [
      [0.121, 1.052, 0, 0.033, 0.091],
      [0.188, 1.05, 0, 0.067, 0.142],
      [0.267, 1.056, 0, 0.082, 0.128],
      [0.376, 1.053, 0, 0.063, 0.104],
      [0.488, 1.032, 0, 0.043, 0.072],
      [0.565, 1.006, 0, 0.027, 0.042],
      [0.621, 0.963, 0, 0.012, 0.017],
      [0.635, 0.937, 0, 0.002],
    ],
    (x, y, z, i) => color(i % 12 >= 6 ? 0x6e3221 : 0x1a1412),
    12
  )
  for (const d of sides)
    m.curl(
      [
        [0.161, 1.031, d * 0.117],
        [0.232, 1.039, d * 0.14],
        [0.372, 1.05, d * 0.104],
        [0.498, 1.026, d * 0.071],
        [0.601, 0.977, d * 0.023],
      ],
      [0.004, 0.012, 0.01, 0.005, 0.001],
      pearl,
      14,
      6
    )
  assign(m, jaw, 12)
  // A thin, split tongue passes the end of both mandibles. Its supple
  // outer half recoils separately from the root with each note.
  const tongue = m.shapes.length
  sweep(
    m,
    [
      [0.153, 1.062, 0, 0.023, 0.034],
      [0.24, 1.07, 0, 0.021, 0.031],
      [0.398, 1.053, 0, 0.017, 0.024],
      [0.554, 1.005, 0, 0.013, 0.017],
      [0.751, 0.942, 0, 0.009, 0.011],
      [0.913, 0.923, 0, 0.006, 0.007],
      [1.025, 0.93, 0, 0.005],
    ],
    (x, y, z, i) => color(i % 8 > 4 ? 0xe5b378 : 0x7d3b23),
    8
  )
  for (const d of sides)
    m.curl(
      [
        [0.932, 0.924, 0],
        [1.016, 0.928, 0],
        [1.078, 0.952, d * 0.028],
        [1.126, 0.979 + d * 0.037, d * 0.049],
      ],
      [0.006, 0.007, 0.005, 0.001],
      0x582519,
      9,
      5
    )
  for (const g of m.shapes.slice(tongue)) bind(g, 13, 14, (x) => smooth(x, 0.41, 0.778))
  crown(m)
}

export function blueFork(m) {
  breast(m)
  for (const d of sides) {
    legs(m, d)
    wing(m, d)
  }
  face(m)
  const period = 13.62,
    at = 0.812,
    pitch = 1.35
  return {
    reach: 0.253,
    eye: 1.268,
    voice: ['warble', 14, 0.21, period, pitch],
    voiceCue: [period, at],
    voicePoint: [0.315, 1.11, 0],
    update(a, t, eye) {
      const { id, b, phase } = a
      const s = ((t % period) - at) * pitch * cueSpeed(id, Math.floor(t / period))
      const frame = 20 * s,
        k = Math.floor(frame),
        env = calls.warble.samples
      const note = mix(env[k] ?? 0, env[k + 1] ?? 0, frame - k)
      const call = pulse(s, -0.617, 0.051, 2.78, 3.42)
      const dip = -b[1].elements[1] / Math.sin(0.286)
      const turn = 0.58 * drift(t, id, 51, 1.21, 0.13) + (eye ? alert(a, t, eye) : 0)
      const nod = drift(t, id, 52, 1.39, 0.17)
      const bow = dip * (1 - call)
      pivot(
        b[2],
        b[1],
        [0.055, 0.879, 0],
        0,
        0.231 * turn,
        0.102 * nod - 0.342 * bow + 0.216 * dip * call,
        0,
        0.037 * call
      )
      pivot(
        b[3],
        b[2],
        [0.124, 1.146, 0],
        0.178 * nod,
        0.61 * turn,
        0.09 * nod - 0.108 * bow + 0.089 * note
      )
      const shut = 0.947 * blink(t, id)
      b[6]
        .makeScale(1, 1 - shut, 1)
        .setPosition(0, 1.268 * shut, 0)
        .premultiply(b[3])
      clearHead(a)
      const open = 0.31 + 0.143 * call + 0.329 * note - 0.119 * bow
      pivot(b[12], b[3], hinge, 0, 0, -open)
      pivot(b[13], b[3], hinge, 0, 0.052 * nod, -0.401 * open)
      pivot(
        b[14],
        b[13],
        [0.64, 0.973, 0],
        0,
        0.058 * Math.sin(t * 6 + phase),
        0.073 * nod + 0.124 * note
      )
      const sway = Math.sin(3.9 * t + phase)
      pivot(b[15], b[3], [0.14, 1.245, 0], 0.06 * sway, 0, 0.086 * bow - 0.142 * call)
      pivot(b[16], b[3], [0.381, 1.321, 0], 0.085 * sway, 0.073 * turn, 0.115 * call - 0.098 * nod)
      const flutter = b[4].elements[2] - b[1].elements[2]
      pivot(b[11], b[1], rump, 0.107 * sway, 0.101 * turn, 0.068 * sway - 0.164 * call - 0.176 * flutter)
    },
  }
}
