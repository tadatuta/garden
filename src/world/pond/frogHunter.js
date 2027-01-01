import { cueSpeed } from '../events.js'
import { MathUtils } from 'three'
import { calls } from '../calls.js'
import { color, mix, TAU } from '../../paint.js'
import { clearHead } from '../footing.js'
import { assign, bind, blink, chain, drift, pivot, pulse, random } from '../rig.js'
import { rings, sweep } from '../sculpt.js'
import { alert } from '../wildlife.js'

const sides = [-1, 1]
const smooth = MathUtils.smoothstep
const black = color(0x101014)
const slate = color(0x4f5551)
const bronze = color(0x574126)
const cream = color(0xffefb7)
const breastGold = color(0x9a8957)
const ivory = color(0xd2c4a9)
const hinge = [0.134, 1.136, 0]
const rump = [-0.133, 0.622, 0]

// The neck widens into the cheeks. Each pale fleck follows a section of
// the breast and bends with the same two joints as the feathers beneath.
function breast(m) {
  const rows = [
    [0.412, -0.159, -0.154, 0.003],
    [0.468, -0.216, -0.043, 0.084],
    [0.534, -0.238, 0.02, 0.128],
    [0.602, -0.247, 0.078, 0.153],
    [0.675, -0.237, 0.124, 0.179],
    [0.751, -0.213, 0.156, 0.193],
    [0.82, -0.191, 0.177, 0.194],
    [0.873, -0.172, 0.194, 0.184],
    [0.919, -0.15, 0.212, 0.169],
    [0.963, -0.114, 0.244, 0.159],
    [1.005, -0.081, 0.278, 0.151],
    [1.07, -0.052, 0.306, 0.164],
    [1.154, -0.027, 0.319, 0.169],
    [1.246, 0.008, 0.289, 0.148],
    [1.305, 0.053, 0.179, 0.076],
    [1.322, 0.109, 0.12, 0.006],
  ]
  const n = m.world.cpu ? 20 : 36
  const at = (i, a, lift = 0) => {
    const [y, back, front, w] = rows[i]
    const r = (front - back) * 0.5
    return [back + r + (r + lift) * Math.cos(a), y, -(w + lift) * Math.sin(a)]
  }
  const g = rings(m, rows.length, n, at, (x, y, z, i) => {
    const bib = smooth(x, -0.035, 0.231) * pulse(y, 0.57, 0.818, 0.951, 1.035)
    return black
      .clone()
      .lerp(slate, 0.17 + 0.56 * bib)
      .lerp(bronze, smooth(y, 0.87, 1.084))
      .lerp(breastGold, 0.63 * bib)
      .multiplyScalar(0.72 + 0.5 * random(i, 45))
  })
  chain(g, n, [1, 2, 3], [5 / 15, 9 / 15, 11 / 15])
  for (let i = 5; i <= 9; i++) {
    for (let k = -3; k <= 3; k++) {
      const seed = i * 7 + k
      const a = k * 0.292 + 0.122 * (i % 2) + 0.096 * random(seed)
      const size = 0.044 + 0.067 * random(seed, 9)
      const mark = [-1, -0.5, 0, 0.54, 1].map((v) => {
        const [x, y, z] = at(i, a + size * v, 0.002)
        return [
          x,
          y + 0.007 * v * v + 0.006 * v + 0.022 * (random(seed, 2) - 0.5),
          z,
          0.001 + 0.0038 * (1 - v * v),
        ]
      })
      const g = sweep(
        m,
        mark,
        () => breastGold.clone().lerp(cream, (0.18 + 0.63 * random(seed, 4)) * smooth(i, 4, 8)),
        5,
        [0, 1, 0]
      )
      const t = smooth(i, 5, 9)
      bind(g, 1, 2, t)
    }
  }
}

function wing(m, d) {
  const start = m.shapes.length
  const rows = [
    [1.168, 0.013, 0.099, 0.005, 0.006],
    [1.134, -0.029, 0.123, 0.089, 0.048],
    [1.068, -0.092, 0.145, 0.139, 0.073],
    [0.985, -0.118, 0.16, 0.166, 0.084],
    [0.893, -0.145, 0.174, 0.175, 0.097],
    [0.801, -0.172, 0.174, 0.174, 0.099],
    [0.71, -0.198, 0.164, 0.143, 0.093],
    [0.625, -0.223, 0.151, 0.118, 0.072],
    [0.525, -0.241, 0.141, 0.086, 0.046],
    [0.433, -0.258, 0.121, 0.006, 0.005],
  ]
  const at = (row, a, h = 0) => {
    const i = Math.min(Math.floor(row), rows.length - 2)
    const [y, x, z, rx, rz] = rows[i].map((v, k) => mix(v, rows[i + 1][k], row - i))
    return [x + (rx + h) * Math.cos(a), y, d * (z + (rz + h) * Math.sin(a))]
  }
  const tint = (x, y, z, i) =>
    black.clone().lerp(slate, 0.042 + 0.42 * smooth(y, 0.661, 1.19) + 0.091 * random(i, 9))
  rings(m, rows.length, m.world.cpu ? 14 : 24, (i, a) => at(i, d * a), tint)
  // The long, dark flight feathers end in steps along the folded wing.
  for (let j = 0; j < 6; j++) {
    const a = 0.753 + 0.348 * j
    const [x, y, z] = at(4.47, a)
    const tip = -0.304 - 0.01 * j
    sweep(
      m,
      [
        [x, y, z, 0.037, 0.012],
        [x - 0.028, 0.723, z, 0.049, 0.021],
        [mix(x, tip, 0.4), 0.596, z * 0.931, 0.043, 0.017],
        [mix(x, tip, 0.78), 0.412 + 0.025 * j, z * 0.812, 0.031, 0.013],
        [tip, 0.344 + 0.028 * j, z * 0.716, 0.002, 0.003],
      ],
      (x, y, z, i) => black.clone().lerp(slate, i % 8 === 0 ? 0.203 : 0.043),
      8
    )
  }
  // The pale ends form short broken strokes across the folded coverts.
  const n = m.world.cpu ? 8 : 12
  const steps = m.world.cpu ? 7 : 10
  for (let row = 0; row < 4; row++) {
    for (let j = 0; j < 5; j++) {
      const a = 0.664 + 0.428 * j + 0.169 * (row % 2)
      const foot = 5.14 - 0.775 * row + 0.113 * j + 0.172 * random(j, row)
      const shine = (0.44 + 0.56 * random(row, j)) * [0.83, 0.48, 0.27, 0.14][row]
      rings(
        m,
        steps,
        n,
        (i, b) => {
          const t = i / (steps - 1)
          const r = Math.sin(0.006 + 3.132 * t) ** 0.493
          const offset = 0.33 * r * Math.sin(b) * d
          return at(
            foot - 1.75 * (1 - t),
            a + offset - 0.223 * (1 - t),
            0.008 + 0.013 * t + (0.009 + 0.013 * Math.cos(b)) * r + 0.004 * row
          )
        },
        (x, y, z, i) => {
          const t = Math.floor(i / n) / (steps - 1)
          const v = Math.cos((TAU * i) / n)
          const edge = pulse(t, 0.804, 0.88, 0.94, 1) * smooth(v, 0.14, 0.89)
          return tint(x, y, z, i)
            .multiplyScalar(0.82 + 0.257 * v)
            .lerp(ivory, shine * edge)
        }
      )
    }
  }
  for (const g of m.shapes.slice(start))
    bind(g, d < 0 ? 4 : 5, d < 0 ? 7 : 8, (x, y) => smooth(-y, -0.789, -0.491))
}

function tail(m) {
  for (const d of sides) {
    for (let j = 0; j < 3; j++) {
      const z = d * (0.019 + 0.038 * j)
      const path = [
        [-0.088, 0.668, z, 0.036, 0.041],
        [-0.151, 0.53, z, 0.072, 0.043],
        [-0.216, 0.395, z, 0.066, 0.037],
        [-0.308, 0.288, z, 0.044, 0.03],
        [-0.416, 0.211, z * 1.07, 0.029, 0.023],
        [-0.539, 0.161, z * 1.16, 0.019, 0.018],
        [-0.672, 0.133, z * 1.21, 0.016, 0.014],
        [-0.804, 0.129, z * 1.18, 0.014, 0.012],
        [-0.91, 0.146, z * 1.14, 0.012, 0.011],
        [-0.986, 0.176, z * 1.12, 0.009, 0.008],
        [-1.026, 0.21, z * 1.06, 0.002, 0.002],
      ].slice(0, 11 - 2 * j - (d > 0 ? 1 : 0))
      for (const [i, p] of path.entries()) {
        const t = smooth(i, 1, path.length - 1)
        p[1] -= (0.028 * j + 0.014 * d) * t
        p[3] *= 1 - t * t * 0.91
      }
      path.at(-1)[4] = 0.002
      const g = sweep(m, path, (x, y, z, i) => black.clone().lerp(slate, i % 8 === 1 ? 0.31 : 0.048), 8)
      bind(g, 1, 11, (x, y) => smooth(-y, -0.628, -0.441))
    }
  }
}

function legs(m, d) {
  const foot = 0.061 * d
  const z = d * 0.117
  const leg = sweep(
    m,
    [
      [-0.031 + foot * 0.34, 0.693, z * 0.79, 0.061, 0.066],
      [foot * 0.67 - 0.048, 0.566, z, 0.056, 0.047],
      [foot * 0.81 - 0.046, 0.423, z * 1.06, 0.039, 0.036],
      [foot * 0.94 - 0.036, 0.298, z * 1.03, 0.023],
      [foot - 0.037, 0.263, z, 0.028],
      [foot - 0.033, 0.226, z, 0.017],
      [foot - 0.02, 0.14, z, 0.015],
      [foot, 0.042, z, 0.017],
    ],
    (x, y, z, i) =>
      black.clone().lerp(slate, 0.121 + 0.37 * smooth(y, 0.27, 0.714) + 0.063 * Math.cos(152 * y + i)),
    12
  )
  bind(leg, 0, 1, (_, y) => smooth(y, 0.297, 0.633))
  m.oval([foot, 0.034, z], [0.03, 0.021, 0.022], 0x1a1711, [], 11)
  for (let k = -1; k <= 2; k++) {
    const length = k === 2 ? -0.102 : 0.188 - 0.053 * k * k
    const spread = k === 2 ? 0.022 : 0.097 * k
    const toe = (t, h, r) => [foot + length * t, h, z + d * spread * t, r]
    sweep(
      m,
      [
        toe(0, 0.038, 0.015),
        toe(0.269, 0.029, 0.011),
        toe(0.514, 0.026, 0.012),
        toe(0.639, 0.023, 0.01),
        toe(0.772, 0.027, 0.009),
        toe(0.875, 0.024, 0.007),
        toe(1, 0.013, 0.001),
      ],
      (_, y, z, i) => black.clone().lerp(bronze, i < 32 ? 0.2 : 0.56),
      8
    )
  }
}

// Width and height of the snout are independent. Flattening the inner
// halves keeps the two rims apart right up to the corner of the mouth.
function jaws(m) {
  const upper = [
    [-0.024, 1.15, 1.164, 0.008, 0.012],
    [0.011, 1.143, 1.275, 0.117, 0.098],
    [0.076, 1.147, 1.35, 0.162, 0.121],
    [0.136, 1.152, 1.379, 0.186, 0.078],
    [0.168, 1.151, 1.385, 0.188, 0.016],
    [0.223, 1.144, 1.375, 0.19, 0.005],
    [0.284, 1.137, 1.357, 0.184, 0.005],
    [0.356, 1.133, 1.344, 0.17, 0.005],
    [0.432, 1.128, 1.327, 0.148, 0.005],
    [0.494, 1.129, 1.316, 0.13, 0.005],
    [0.54, 1.131, 1.304, 0.109, 0.005],
    [0.58, 1.139, 1.291, 0.091, 0.006],
    [0.622, 1.153, 1.27, 0.065, 0.006],
    [0.651, 1.178, 1.243, 0.036, 0.006],
    [0.667, 1.212, 1.216, 0.003, 0.002],
  ]
  const lower = [
    [0.038, 1.127, 1.071, 0.101, 0.017],
    [0.105, 1.13, 1.004, 0.156, 0.023],
    [0.165, 1.128, 0.983, 0.176, 0.011],
    [0.223, 1.111, 0.98, 0.175, 0.006],
    [0.312, 1.1, 1.013, 0.158, 0.005],
    [0.397, 1.094, 1.038, 0.137, 0.005],
    [0.477, 1.092, 1.054, 0.11, 0.005],
    [0.534, 1.094, 1.064, 0.076, 0.005],
    [0.556, 1.095, 1.071, 0.043, 0.003],
    [0.566, 1.088, 1.083, 0.003, 0.002],
  ]
  for (const d of sides) {
    const start = m.shapes.length
    const rows = d > 0 ? upper : lower
    const n = m.world.cpu ? 20 : 36
    rings(
      m,
      rows.length,
      n,
      (i, a) => {
        const [x, edge, outer, r, inner] = rows[i]
        const v = Math.sin(a)
        return [x, edge + v * (v > 0 ? outer - edge : d * inner), -d * r * Math.cos(a)]
      },
      (x, y, z, i) => {
        const v = Math.sin((TAU * i) / n)
        const shade = 0.92 + 0.081 * Math.sin(104 * y - 8 * x) + 0.11 * random(i, 48)
        if (v < -0.01 && x > 0.15) return color(0x351b17).multiplyScalar(shade)
        const pale = d > 0 ? smooth(x - 0.62 * (y - 1.14), 0.186, 0.446) : 0
        return bronze
          .clone()
          .lerp(ivory, pale)
          .lerp(cream, (d > 0 ? 0.24 : 0.91) * smooth(x, 0.118, 0.204) * (1 - smooth(v, 0.017, 0.269)))
          .multiplyScalar(shade)
      }
    )
    assign(m, start, d > 0 ? 3 : 12)
  }
  bind(
    sweep(
      m,
      [
        [0.143, 1.117, 0, 0.023, 0.116],
        [0.242, 1.115, 0, 0.02, 0.13],
        [0.355, 1.107, 0, 0.017, 0.109],
        [0.439, 1.103, 0, 0.015, 0.084],
        [0.506, 1.102, 0, 0.008, 0.052],
        [0.531, 1.099, 0, 0.001, 0.003],
      ],
      0x4d251b,
      12
    ),
    12
  )
  // The small uneven teeth continue around the rounded nose. Leave the
  // centre of the upper lip free for the frog at [0.622, 1.126, 0].
  const start = m.shapes.length
  const teeth = [
    [0.172, 1.15, 0.185],
    [0.208, 1.146, 0.188],
    [0.246, 1.142, 0.187],
    [0.282, 1.138, 0.183],
    [0.328, 1.135, 0.174],
    [0.376, 1.132, 0.164],
    [0.422, 1.129, 0.149],
    [0.471, 1.129, 0.136],
    [0.514, 1.13, 0.12],
    [0.556, 1.134, 0.101],
    [0.594, 1.143, 0.082],
    [0.626, 1.155, 0.06],
    [0.651, 1.179, 0.034],
    [0.664, 1.202, 0.012],
  ]
  for (const d of sides) {
    for (const [i, [x, y, z]] of teeth.entries()) {
      const h = 0.011 + 0.005 * random(i, 42)
      m.oval(
        [x, y - 0.004, z * d],
        [h * 0.92, h * 1.11, 0.012],
        (x, v) => cream.clone().lerp(color(0xfffae6), smooth(v - y, -0.012, 0.004)),
        [0, 0, 0.723 * smooth(x, 0.552, 0.671)],
        10
      )
    }
    m.curl(
      [
        [0.131, 1.124, 0.163 * d],
        [0.151, 1.14, 0.182 * d],
        [0.182, 1.152, 0.188 * d],
        [0.238, 1.145, 0.189 * d],
      ],
      [0.001, 0.008, 0.006, 0.002],
      0x9d7841,
      12,
      6
    )
    bind(
      m.curl(
        [
          [0.139, 1.134, 0.17 * d],
          [0.179, 1.119, 0.176 * d],
          [0.24, 1.104, 0.174 * d],
          [0.355, 1.091, 0.147 * d],
          [0.496, 1.086, 0.101 * d],
          [0.549, 1.089, 0.05 * d],
        ],
        [0.001, 0.005, 0.006, 0.007, 0.008, 0.003],
        0xffefca,
        18,
        7
      ),
      12
    )
    m.oval([0.613, 1.249, 0.054 * d], [0.018, 0.005, 0.004], 0x634938, [0, d * 0.56, -0.421], 9)
  }
  assign(m, start, 3)
}

function face(m, d) {
  const start = m.shapes.length
  const p = (x, y, z) => [x, y, d * z]
  m.oval(p(0.285, 1.249, 0.158), [0.054, 0.043, 0.024], 0x201812, [0, d * 0.16], 16)
  const eye = m.shapes.length
  m.oval(p(0.287, 1.249, 0.174), [0.042, 0.037, 0.023], 0x0a0a0b, [0, d * 0.16], 16)
  m.oval(p(0.292, 1.256, 0.197), [0.007, 0.008, 0.003], 0xfff9de, [], 9)
  m.oval(p(0.276, 1.24, 0.196), [0.004, 0.003, 0.002], 0x968873, [], 8)
  assign(m, eye, 6)
  sweep(
    m,
    [
      [...p(0.099, 1.228, 0.136), 0.002],
      [...p(0.172, 1.268, 0.154), 0.026, 0.021],
      [...p(0.26, 1.299, 0.151), 0.028, 0.027],
      [...p(0.32, 1.298, 0.14), 0.031, 0.039],
      [...p(0.386, 1.279, 0.127), 0.029, 0.028],
      [...p(0.423, 1.278, 0.115), 0.012, 0.017],
      [...p(0.44, 1.283, 0.107), 0.002],
    ],
    (x, y, z, i) =>
      color(0x3c2120)
        .lerp(color(0x956952), smooth(y, 1.243, 1.331))
        .multiplyScalar(0.81 + 0.237 * random(i)),
    12
  )
  m.curl(
    [
      p(0.103, 1.23, 0.137),
      p(0.179, 1.245, 0.17),
      p(0.278, 1.27, 0.192),
      p(0.333, 1.253, 0.18),
      p(0.396, 1.249, 0.146),
    ],
    [0.001, 0.007, 0.013, 0.01, 0.001],
    0x170f0c,
    17,
    7
  )
  assign(m, start, 3)
  // The brow grows into three swept filaments, with five dark seeds
  // spaced along the longest. The beads share the shaft's flexion.
  const quills = m.shapes.length
  for (let j = 0; j < 3; j++) {
    const tip = [1, 0.584, 0.498][j]
    const point = (u) => {
      const t = u * tip
      return p(
        0.437 - 1.15 * t,
        1.283 + 0.535 * t - 0.731 * t * t - 0.038 * j * u,
        0.141 - 0.093 * t + 0.009 * j
      )
    }
    const count = m.world.cpu ? 13 : 21
    const path = Array.from({ length: count }, (_, i) => {
      const t = i / (count - 1)
      const width = (0.024 - 0.005 * j) * (1 - t) ** 2 + 0.003
      return [...point(t), width * (i === 0 ? 0.19 : 1)]
    })
    sweep(m, path, (x, y, z, i) => bronze.clone().lerp(color(0x936639), i % 7 < 3 ? 0.47 : 0.028), 7)
    if (!j)
      for (const [i, t] of [0.529, 0.663, 0.767, 0.855, 0.923].entries()) {
        const [x, y, z] = point(t)
        const r = 0.022 - 0.0022 * i
        m.oval([x, y + r * 0.72, z], [r * 0.87, r, r * 0.62], 0x381f16, [0, 0, 0.37], 10)
      }
  }
  for (const g of m.shapes.slice(quills)) bind(g, 3, d < 0 ? 13 : 14, (x) => smooth(-x, -0.22, 0.28))
}

export function frogHunter(m) {
  breast(m)
  tail(m)
  jaws(m)
  for (const d of sides) {
    legs(m, d)
    wing(m, d)
    face(m, d)
  }
  const period = 16.42,
    at = 5.7,
    pitch = 0.823
  return {
    voice: ['mallard', 10.4, 0.169, period, pitch, 'croak'],
    voiceCue: [period, at],
    voicePoint: [0.389, 1.11, 0],
    update(a, t, eye) {
      const { id, b, phase } = a
      const cycle = Math.floor(t / period)
      const s = ((t % period) - at) * pitch * cueSpeed(id, cycle)
      const { duration, samples: env } = cycle % 3 === 1 ? calls.croak : calls.mallard
      const frame = s * 20,
        k = Math.floor(frame)
      const note = mix(env[k] ?? 0, env[k + 1] ?? 0, frame - k)
      const call = pulse(s, -0.493, 0.025, duration - 0.28, duration + 0.49)
      const look = 0.66 * drift(t, id, 24, 2.28, 0.204) + (eye ? alert(a, t, eye) : 0)
      const tilt = drift(t, id, 25, 1.46, 0.231)
      const dip = -b[1].elements[1] / Math.sin(0.286)
      // Hold the frog aloft when the breast leans forward, then lift
      // the muzzle on each note without changing the upper bite point.
      pivot(b[2], b[1], [0.011, 0.811, 0], 0, 0.206 * look, 0.129 * dip + 0.073 * call)
      pivot(
        b[3],
        b[2],
        [0.093, 1.089, 0],
        0.119 * tilt,
        0.59 * look,
        0.085 * tilt + 0.074 * call + 0.052 * note - 0.138 * dip * (1 - call)
      )
      const shut = 0.957 * blink(t, id)
      b[6]
        .makeScale(1, 1 - shut, 1)
        .setPosition(0, 1.249 * shut, 0)
        .premultiply(b[3])
      clearHead(a)
      pivot(b[12], b[3], hinge, 0, 0, -0.111 * note)
      const sway = Math.sin(t * 3.62 + phase)
      for (const d of sides) {
        pivot(
          b[d < 0 ? 13 : 14],
          b[3],
          [0.228, 1.351, d * 0.124],
          0,
          d * 0.041 * sway - 0.147 * look,
          0.043 * sway - 0.137 * call + 0.072 * note
        )
        const root = d < 0 ? 4 : 5
        const fan = d * (b[1].elements[2] - b[root].elements[2])
        pivot(b[root], b[1], [-0.021, 1.018, d * 0.132], -d * 0.89 * fan, d * 0.31 * fan, -0.317 * fan)
        pivot(b[d < 0 ? 7 : 8], b[root], [-0.138, 0.74, d * 0.188], -d * 0.375 * fan, 0, -0.149 * fan)
      }
      pivot(b[11], b[1], rump, 0.057 * sway, -0.201 * look, 0.029 * sway - 0.089 * call - 0.041)
    },
  }
}
