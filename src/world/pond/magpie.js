import { cueSpeed } from '../events.js'
import { MathUtils, Matrix4 } from 'three'
import { calls } from '../calls.js'
import { color, mix } from '../../paint.js'
import { clearHead } from '../footing.js'
import { assign, bind, blink, chain, drift, pivot, pulse, random } from '../rig.js'
import { rings, sweep } from '../sculpt.js'
import { alert } from '../wildlife.js'

const sides = [-1, 1]
const dark = 0x151714
const pearl = color(0xe5dfc3)
const ash = color(0x939689)
const smooth = MathUtils.smoothstep

function mantle(m) {
  // A warm breast grades into the cooler saddle above the folded wing.
  const rows = [
    [-0.601, 0.565, 0.012, 0.013],
    [-0.511, 0.584, 0.123, 0.106],
    [-0.417, 0.619, 0.17, 0.151],
    [-0.283, 0.662, 0.235, 0.206],
    [-0.135, 0.716, 0.298, 0.239],
    [0.016, 0.779, 0.336, 0.252],
    [0.144, 0.839, 0.328, 0.246],
    [0.278, 0.892, 0.286, 0.212],
    [0.374, 0.954, 0.201, 0.165],
    [0.42, 0.993, 0.116, 0.108],
    [0.438, 1.01, 0.014, 0.013],
  ]
  const body = rings(
    m,
    rows.length,
    m.world.cpu ? 16 : 28,
    (i, a) => {
      const [x, y, h, r] = rows[i]
      return [x, y + h * Math.cos(a), r * Math.sin(a)]
    },
    (x, y, _, i) =>
      pearl
        .clone()
        .lerp(ash, 0.15 + 0.68 * smooth(y - 0.45 * x, 0.65, 1.16))
        .multiplyScalar(0.91 + 0.13 * random(i, 154))
  )
  bind(body, 1)
  const n = m.world.cpu ? 14 : 26
  const throat = color(0x151915)
  const neck = sweep(
    m,
    [
      [0.18, 0.892, 0, 0.216, 0.203],
      [0.234, 0.964, 0, 0.224, 0.219],
      [0.276, 1.037, 0, 0.207, 0.196],
      [0.299, 1.113, 0, 0.174, 0.162],
      [0.328, 1.197, 0, 0.16, 0.14],
      [0.372, 1.278, 0, 0.155, 0.137],
      [0.415, 1.339, 0, 0.142, 0.131],
      [0.466, 1.39, 0, 0.101, 0.108],
    ],
    (x, y, z, i) => {
      const bib = smooth(x + 0.24 * (y - 1.19) - 0.09 * Math.abs(z), 0.365, 0.402)
      return ash
        .clone()
        .lerp(pearl, 0.37 - 0.25 * smooth(y, 1.01, 1.36))
        .lerp(throat, bib)
        .multiplyScalar(0.89 + 0.17 * random(i, 23))
    },
    n
  )
  chain(neck, n, [1, 2, 3], [0.12, 0.56, 0.95])
}

function wing(m, d) {
  const start = m.shapes.length
  const shade = color(0x131513)
  const gloss = color(0x27312b)
  m.oval(
    [-0.063, 0.837, d * 0.164],
    [0.471, 0.18, 0.139],
    (x, y) => shade.clone().lerp(ash, smooth(y - 0.44 * x, 0.786, 0.842) * smooth(x, -0.39, -0.29)),
    [0, 0, 0.435],
    21
  )
  // The two longest flights break the silhouette above the streamers.
  for (let i = 0; i < 7; i++) {
    const u = i / 6,
      z = 0.231 + 0.074 * Math.sin(2.7 * u + 0.13)
    sweep(
      m,
      [
        [0.296 - 0.031 * u, 0.962 - 0.061 * u, d * 0.187, 0.012, 0.009],
        [0.181, 1.01 - 0.192 * u, d * (z - 0.027), 0.046, 0.021],
        [-0.051, 0.906 - 0.239 * u, d * z, 0.054, 0.023],
        [-0.266, 0.788 - 0.202 * u, d * (z - 0.019), 0.051, 0.02],
        [-0.47 + 0.101 * u, 0.671 - 0.114 * u, d * (z - 0.092), 0.04, 0.018],
        [
          -0.638 + 0.187 * u,
          0.552 - 0.033 * u + (i === 0 ? 0.048 : 0),
          d * (0.094 + 0.038 * u),
          0.027,
          0.012,
        ],
        [-0.735 + 0.238 * u, 0.452 + (i === 0 ? 0.135 : 0.035 * u), d * (0.092 + 0.035 * u), 0.002],
      ],
      (_, y, z, k) => shade.clone().lerp(gloss, (0.16 + 0.29 * random(i, 8)) * (k % 4 ? 0.48 : 1)),
      8
    )
  }
  // Trace both rows of pale feathers over the curved shoulder. The outer
  // webs are narrower where they tuck around the leading edge.
  const rows = m.world.cpu ? 7 : 11
  for (let layer = 0; layer < 2; layer++) {
    const count = layer ? 7 : 9
    for (let i = 0; i < count; i++) {
      const u = i / (count - 1)
      const end = -0.94 + 0.68 * u ** 2 + 0.45 * layer + 0.055 * random(i, d)
      const accent = 0.31 + 0.26 * random(i, layer)
      rings(
        m,
        rows,
        8,
        (j, a) => {
          const t = j / (rows - 1)
          const along = mix(1.41, end, t)
          const taper = Math.sin(3.14 * t) ** 0.39
          const arc = 1.39 - 1.62 * u + d * 0.205 * Math.sin(a) * taper - 0.19 * t
          const depth = 0.012 + 0.01 * layer + 0.008 * Math.cos(a) * taper
          const x = 0.471 * Math.sin(along)
          const y = (0.18 + depth) * Math.cos(along) * Math.sin(arc)
          const z = (0.139 + depth) * Math.cos(along) * Math.cos(arc)
          return [-0.063 + 0.907 * x - 0.421 * y, 0.837 + 0.421 * x + 0.907 * y, d * (0.164 + z)]
        },
        (_, y, z, k) => pearl.clone().lerp(ash, accent + (k % 4 === 0 ? 0 : 0.18) + 0.13 * random(k, i))
      )
    }
  }
  for (const g of m.shapes.slice(start))
    bind(g, d < 0 ? 4 : 5, d < 0 ? 7 : 8, (x) => smooth(-x, 0.061, 0.519))
}

function legs(m, d) {
  const x = 0.039 - 0.087 * d,
    z = 0.144 * d,
    hock = -0.098 - 0.057 * d
  bind(
    sweep(
      m,
      [
        [0.012, 0.657, z * 0.73, 0.081],
        [0.019, 0.532, z * 0.82, 0.059],
        [hock + 0.016, 0.377, z, 0.032],
        [hock, 0.329, z, 0.027],
        [hock, 0.302, z, 0.022],
        [mix(hock, x, 0.37), 0.203, z, 0.019],
        [mix(hock, x, 0.83), 0.084, z, 0.016],
        [x, 0.038, z, 0.023],
      ],
      (_, y, z, i) => color(y > 0.409 ? 0x473e2a : i % 3 ? 0x171612 : 0x403429),
      9
    ),
    0,
    1,
    (_, y) => smooth(y, 0.272, 0.557)
  )
  m.oval([x, 0.037, z], [0.031, 0.025, 0.026], 0x261e18, [], 11)
  for (const [dx, dz] of [
    [-0.126, 0.008],
    [0.178, -0.098],
    [0.226, 0.027],
    [0.129, 0.153],
  ]) {
    const toe = (t, y, r) => [x + dx * t, y, z + d * dz * t, r]
    sweep(
      m,
      [
        toe(0, 0.039, 0.015),
        toe(0.278, 0.027, 0.014),
        toe(0.59, 0.024, 0.012),
        toe(0.745, 0.027, 0.013),
        toe(0.892, 0.024, 0.008),
        toe(1, 0.013, 0.001),
      ],
      (_, y, z, i) => color(i >= 28 ? 0x473824 : dark),
      7
    )
  }
}

function head(m) {
  const start = m.shapes.length
  sweep(
    m,
    [
      [0.277, 1.388, 0, 0.013],
      [0.313, 1.391, 0, 0.077, 0.084],
      [0.389, 1.409, 0, 0.115, 0.13],
      [0.467, 1.413, 0, 0.126, 0.149],
      [0.531, 1.41, 0, 0.114, 0.138],
      [0.599, 1.404, 0, 0.081, 0.103],
      [0.65, 1.397, 0, 0.044, 0.069],
      [0.684, 1.394, 0, 0.009],
    ],
    (x, y, z, i) => {
      const cap = smooth(x + 0.65 * (y - 1.4), 0.345, 0.37)
      return ash
        .clone()
        .lerp(color(dark), cap)
        .multiplyScalar(0.89 + 0.19 * random(i, 21))
    },
    m.world.cpu ? 16 : 26
  )
  // The short ridge tapers into the nearly straight edge of the closed bill.
  const profile = [
    [0.549, 1.374, 0.076, 0.094],
    [0.637, 1.386, 0.068, 0.069],
    [0.708, 1.401, 0.046, 0.048],
    [0.778, 1.419, 0.027, 0.029],
    [0.838, 1.436, 0.009, 0.011],
    [0.86, 1.443, 0.001, 0.001],
  ]
  for (const part of sides) {
    const upper = part === 1
    const bill = rings(
      m,
      profile.length,
      12,
      (i, a) => {
        const [x, y, h, w] = profile[i]
        const height = Math.cos(a)
        return [
          x - (upper ? 0 : 0.018),
          y + height * h * (part * height < 0 ? 0.033 : upper ? 1 : 0.67),
          w * Math.sin(a),
        ]
      },
      (_, y, z, i) => {
        const k = i % 12
        if (upper ? k > 3 && k < 9 : k < 3 || k > 9) return color(0x513729)
        return color(k === 0 ? 0x30342b : k % 3 === 0 ? 0x0e100f : 0x1d211a)
      }
    )
    bind(bill, upper ? 3 : 12)
  }
  for (const d of sides) {
    m.oval([0.662, 1.421, d * 0.062], [0.029, 0.009, 0.006], 0x0b0b09, [0, 0.225 * d, 0.16], 10)
    const eye = m.shapes.length
    m.oval([0.485, 1.443, d * 0.138], [0.026, 0.025, 0.011], 0x3c3122, [], 16)
    m.oval([0.489, 1.444, d * 0.146], [0.019, 0.02, 0.011], 0x0a0906, [], 14)
    m.oval([0.495, 1.454, d * 0.158], [0.004, 0.004, 0.004], 0xbbbaa4, [], 9)
    assign(m, eye, 6)
  }
  assign(m, start, 3)
}

export function magpie(m) {
  mantle(m)
  for (const d of sides) {
    wing(m, d)
    legs(m, d)
  }
  head(m)
  const period = 12.7,
    at = 4.72,
    pitch = 1.49
  const flick = new Matrix4()
  return {
    reach: 0.485,
    eye: 1.443,
    voice: ['crow', 11, 0.16, period, pitch],
    voiceCue: [period, at],
    voicePoint: [0.692, 1.392, 0],
    update(a, t, eye) {
      const { id, phase, b } = a
      const s = ((t % period) - at) * pitch * cueSpeed(id, Math.floor(t / period))
      const frame = 20 * s,
        i = Math.floor(frame),
        env = calls.crow.samples
      const call = mix(env[i] ?? 0, env[i + 1] ?? 0, frame - i)
      const stretch = pulse(s, -0.617, 0.03, 1.93, 2.47)
      const dip = -b[1].elements[1] / Math.sin(0.286)
      const peck = dip * (1 - stretch)
      const listen = drift(t, id, 63, 1.31, 0.135) * (1 - peck)
      const turn = (0.57 * drift(t, id, 64, 1.56, 0.127) + (eye ? alert(a, t, eye) : 0)) * (1 - peck)
      pivot(
        b[2],
        b[1],
        [0.224, 0.926, 0],
        0,
        0.24 * turn,
        -1.918 * peck + 0.085 * listen + (0.11 + 0.28 * dip) * stretch,
        0,
        0.027 * call
      )
      pivot(
        b[3],
        b[2],
        [0.419, 1.316, 0],
        0.342 * listen,
        0.71 * turn,
        0.184 * peck + 0.076 * listen + 0.117 * call
      )
      const shut = 0.956 * blink(t, id)
      b[6]
        .makeScale(1, 1 - shut, 1)
        .setPosition(0, 1.443 * shut, 0)
        .premultiply(b[3])
      clearHead(a)
      pivot(b[12], b[3], [0.546, 1.372, 0], 0, 0, -0.392 * call)

      // Tilt the existing streamers down towards the grass. They flick up
      // together just before the first call and settle after the last one.
      const twitch = pulse((t + phase) % 4.81, 0.6, 0.81, 0.89, 1.29)
      pivot(
        flick,
        b[0],
        [-0.425, 0.672, 0],
        0,
        -0.113 * turn,
        0.736 - 0.36 * stretch - 0.144 * twitch - 0.095 * call
      )
      b[11].multiply(flick)
    },
  }
}
