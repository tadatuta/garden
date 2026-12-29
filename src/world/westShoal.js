// Silver procession passing under the rose palace. Atlas 496–714, 278–328.
// The two open tails, slit mouths and outstretched hands are readable in
// the panel. Fold the other tails below the clear water behind their owners.
import { clamp, color, TAU } from '../paint.js'
import { Model } from './art.js'
import { X, Z } from './map.js'
import { assign, attach, bind, chain, pivot, pulse } from './rig.js'
import { blend, join, sweep } from './sculpt.js'
import { cueOffset } from './events.js'
import { westFish, forkFish } from './westFish.js'

const { sin, cos } = Math
const period = 19.2
const gift = [period, 4.28]
const dark = 0x1b211f
const glint = 0xfefbe0
const throat = [0, 0.656, 0]
const root = [-0.5, -0.043, 0]
const middle = [-0.19, 0.002, 0]
const mouth = [0.197, 0.737, 0]

// An olive underpainting, high tin-coloured reflections and a row of
// overlapping diamonds in the half light at the turn of the tail.
function tin(i) {
  const low = color([0x26312f, 0x263135, 0x37372f][i % 3])
  const mid = color([0x64716b, 0x536861, 0x696c65, 0x4c5753][i % 4])
  const high = color(i % 2 ? 0xe1ebdc : 0xf1e8c7)
  const shade = color(0)
  return (x, y, z) => {
    const scale = sin(137 * x + 27 * z) * cos(91 * y + 20 * x)
    const wave = 0.07 * sin(33 * y - 13 * x + i) + 0.045 * cos(77 * z + 29 * y)
    const streak = 0.32 + 0.23 * sin(23 * x + 3 * y) + 0.27 * cos(24 * z - 5 * y) + wave
    const light = clamp(streak + 0.26 * y + (y < 0.1 ? 0.14 * scale : 0))
    return shade
      .copy(low)
      .lerp(mid, clamp(1.61 * light))
      .lerp(high, light ** 2.6)
  }
}

function fruit(m, centre, r) {
  const [x, y, z] = centre
  const berry = m.oval(
    centre,
    [r, r, r],
    (a, b, c) =>
      color(0x8d3118).lerp(color(0xe7753a), clamp(0.45 + ((b - y + c - z - a + x) * 0.31) / r)),
    [],
    29
  )
  m.wash(berry, [699, 301, 3.35, 3.33], 0.12)
  m.oval(
    [x - 0.35 * r, y + 0.46 * r, z + 0.81 * r],
    [r * 0.119, r * 0.17, r * 0.072],
    0xffddad,
    [0.33, 0.04, 0.55],
    10
  )
}

// One closed sweep carries the stroke up from the bent fish spine over
// the hips, belly and breast. Bind the last rows to the throat so even a
// sideways glance keeps its collar. The pelvic fins sit at the transition.
function trunk(m, dye, crest, breadth) {
  const n = m.world.cpu ? 18 : 32
  const height = crest ? 0.31 : -0.006
  const stations = [
    [-1.27, height + 0.05, 0, 0.007, 0.007],
    [-1.229, height, 0, 0.057, 0.038],
    [-1.17, height * 0.59, 0, 0.06, 0.043],
    [-1.07, height * 0.23 - 0.02, 0, 0.063, 0.053],
    [-0.93, -0.033, 0, 0.079, 0.068],
    [-0.765, -0.041, 0, 0.105, 0.087],
    [...root, 0.124, 0.105],
    [-0.336, -0.031, 0, 0.144, 0.13],
    [...middle, 0.151, 0.145],
    [-0.093, 0.065, 0, 0.143, 0.15],
    [-0.049, 0.148, 0, 0.13, 0.143],
    [-0.041, 0.221, 0, 0.108, 0.123],
    [-0.038, 0.278, 0, 0.105, 0.116],
    [-0.022, 0.351, 0, 0.126, 0.141],
    [-0.019, 0.419, 0, 0.148, breadth * 0.92],
    [-0.021, 0.479, 0, 0.147, breadth],
    [-0.033, 0.524, 0, 0.127, breadth * 0.997],
    [-0.046, 0.552, 0, 0.111, 0.137],
    [-0.039, 0.583, 0, 0.092, 0.101],
    [-0.026, 0.633, 0, 0.086, 0.084],
    [0.003, 0.693, 0, 0.103, 0.092],
    [0.008, 0.753, 0, 0.102, 0.098],
    [0.021, 0.797, 0, 0.015],
  ]
  // Extra rings on the exposed tails carry the staggered rows of scales
  // on the same triangles as the skin. Avoid floating decals on the bend.
  const steps = crest ? (m.world.cpu ? 3 : 6) : 1
  const rows = stations.flatMap((row, k) =>
    k < 10 ? Array.from({ length: steps }, (_, i) => blend(row, stations[k + 1], i / steps)) : [row]
  )
  const skin = sweep(m, rows, dye, n)
  const p = skin.attributes.position
  for (let j = 0; j < n; j++) {
    const a = (TAU * j) / n
    const back = Math.max(0, -sin(a)),
      front = Math.max(0, sin(a))
    const blades = Math.exp(-(((Math.abs(cos(a)) - 0.49) / 0.31) ** 2))
    for (let k = 11; k < 18; k++) {
      const index = (k + 10 * (steps - 1)) * n + j
      const offset = 0.012 * blades * Math.exp(-(((k - 15) / 1.6) ** 2))
      p.setX(
        index,
        p.getX(index) + front * (offset - 0.007 * Math.exp(-(((k - 12) / 0.8) ** 2))) - back * offset
      )
    }
  }
  const end = rows.length - 1
  const row = (k) => (k < 10 ? k * steps : k + 10 * (steps - 1)) / end
  chain(skin, n, [8, 7, 0, 1, 2], [row(1), row(5.4), row(9.16), row(14.3), row(20.6)])
  const start = m.shapes.length
  for (const side of [-1, 1]) {
    const lift = crest ? 1 : 0.24
    const tip = side === 1 ? 0.37 : 0.27
    const fold = sweep(
      m,
      [
        [-1.19, height - 0.05, 0, 0.021, 0.009],
        [-1.228, height, 0, 0.052, 0.026],
        [-1.24 + 0.045 * side, height + 0.088 * lift, 0, 0.062, 0.019],
        [-1.23 + 0.113 * side, height + 0.167 * lift, 0, 0.049, 0.014],
        [-1.225 + 0.219 * side, height + 0.231 * lift, 0, 0.032, 0.011],
        [-1.208 + tip * side, height + 0.244 * lift, 0, 0.012, 0.004],
        [-1.19 + (tip + 0.068) * side, height + 0.21 * lift, 0, 0.002],
      ],
      dye,
      8
    )
    bind(fold, 8)
    m.curl(
      [
        [-0.286, -0.011, side * 0.115],
        [-0.381, -0.02, side * 0.145],
        [-0.537, -0.057, side * 0.174],
      ],
      [0.023, 0.009, 0.002],
      0x50605c,
      6,
      6
    )
  }
  assign(m, start, 7)
  const c = skin.attributes.color
  const oil = color(0),
    flash = color(0xf0efd9),
    blue = color(0x293b42)
  for (let k = 2 * steps; k <= 10 * steps; k++)
    for (let j = 0; j < n; j++) {
      const index = k * n + j
      const halfTurn = (TAU * j) / n
      const edge = sin(4.2 * rows[k][0] + 1.8 * k + Math.PI * (j % 2))
      const flake = clamp(0.45 + 0.49 * edge) ** 3
      const side = Math.abs(cos(halfTurn))
      const streak = 0.21 * side ** 2 + 0.15 * side ** 6
      oil
        .fromBufferAttribute(c, index)
        .lerp(blue, 0.38 * side * (1 - flake))
        .lerp(flash, flake * streak)
      c.setXYZ(index, oil.r, oil.g, oil.b)
      p.setZ(index, p.getZ(index) + 0.002 * flake * cos(halfTurn))
    }
  skin.computeVertexNormals()
}

// The low horizontal white cut in the heads is the upper lip. The
// nostrils and dark lateral eyes are inferred from the adjacent fish.
function face(m, dye, crown) {
  const start = m.shapes.length
  const shell = sweep(
    m,
    [
      [-0.166, 0.777, 0, 0.005],
      [-0.145, 0.787, 0, 0.067, 0.063],
      [-0.103, 0.79, 0, 0.112, 0.105],
      [-0.027, 0.785, 0, 0.142, 0.128],
      [0.031, 0.781, 0, 0.141, 0.127],
      [0.087, 0.779, 0, 0.118, 0.116],
      [0.144, 0.768, 0, 0.086, 0.093],
      [0.18, 0.756, 0, 0.047, 0.059],
      [0.21, 0.751, 0, 0.016, 0.026],
      [0.214, 0.748, 0, 0.003],
    ],
    dye,
    m.world.cpu ? 20 : 32
  )
  m.wash(shell, [530.55, 305.24, 4.65, 3.69], 0.15)
  for (const d of [-1, 1]) {
    const eye = [0.037, 0.812, d * 0.12]
    m.oval(eye, [0.028, 0.021, 0.01], 0x434638, [0, 0, -0.17], 13)
    m.oval([0.042, 0.811, d * 0.126], [0.013, 0.012, 0.008], dark, [], 13)
    m.oval([0.049, 0.817, d * 0.133], [0.003, 0.003, 0.002], glint, [], 8)
    m.curl(
      [
        [0.133, 0.802, 0.085 * d],
        [0.151, 0.801, 0.069 * d],
        [0.166, 0.795, 0.057 * d],
      ],
      [0.002, 0.005, 0.001],
      dark,
      7,
      5
    )
    m.curl(
      [
        [-0.051, 0.797, 0.119 * d],
        [-0.078, 0.737, 0.103 * d],
        [-0.074, 0.69, 0.084 * d],
      ],
      [0.002, 0.006, 0.001],
      0x36413e,
      8,
      6
    )
    m.curl(
      [
        [-0.046, 0.795, 0.121 * d],
        [-0.07, 0.742, 0.109 * d],
        [-0.066, 0.698, 0.088 * d],
      ],
      [0.002, 0.007, 0.001],
      0xaeb6a4,
      8,
      6
    )
  }
  const arc = (y) => [
    [0.066, y + 0.001, -0.108],
    [0.148, y, -0.091],
    [0.197, y, 0],
    [0.148, y, 0.091],
    [0.066, y + 0.001, 0.108],
  ]
  m.curl(arc(0.741), [0.002, 0.007, 0.01, 0.007, 0.002], dark, 23, 7)
  m.curl(arc(0.751), [0.001, 0.007, 0.009, 0.007, 0.001], glint, 23, 6)
  if (crown) fruit(m, [-0.021, 1.068, 0], 0.144)
  assign(m, start, 2)
  bind(m.oval([0.112, 0.72, 0], [0.095, 0.04, 0.088], dye, [0, 0, 0.056], 17), 9)
}

function arm(m, dye, d, breadth, role, index) {
  const chaser = d === -1 && (role === 'gift' || role === 'raised')
  const lifted = d === 1 && role === 'wave'
  const shoulder = [-0.024, 0.493, d * (breadth - 0.008)]
  const elbow = chaser
    ? [0.268, role === 'gift' ? 0.447 : 0.614, d * 0.201]
    : lifted
      ? [-0.023, 0.772, d * 0.23]
      : [0.092 + 0.055 * cos(index + d), 0.225 + 0.052 * sin(index - d), d * 0.235]
  const hand = chaser
    ? [0.505, role === 'gift' ? 0.579 : 0.814, d * 0.217]
    : lifted
      ? [0.024, 1.025, d * 0.251]
      : [elbow[0] + 0.23, 0.173 + 0.109 * sin(index + d), d * (0.215 + 0.027 * cos(index))]
  const n = m.world.cpu ? 11 : 18
  const j = d < 0 ? 3 : 5
  const section = (a, b, f, r) => [...blend(a, b, f), r]
  const g = sweep(
    m,
    [
      section(shoulder, elbow, -0.17, 0.018),
      section(shoulder, elbow, -0.044, 0.057),
      [...shoulder, 0.061],
      section(shoulder, elbow, 0.17, 0.068),
      section(shoulder, elbow, 0.31, 0.059),
      section(shoulder, elbow, 0.56, 0.053),
      section(shoulder, elbow, 0.81, 0.039),
      section(shoulder, elbow, 0.93, 0.038),
      [...elbow, 0.038],
      section(elbow, hand, 0.07, 0.039),
      section(elbow, hand, 0.23, 0.043),
      section(elbow, hand, 0.48, 0.037),
      section(elbow, hand, 0.83, 0.025),
      [...hand, 0.024],
      section(elbow, hand, 1.08, 0.013),
    ],
    dye,
    n
  )
  join(g, shoulder, [0.075, 0.087, 0.072])
  chain(g, n, [1, j, j + 1], [0.16, 0.48, 0.68])
  const start = m.shapes.length
  const finger = (u, v, a) => [hand[0] + (lifted ? -v : u), hand[1] + (lifted ? u : v), hand[2] + d * a]
  const axis = lifted ? [1, 0, 0] : [0, 1, 0]
  const h = chaser ? 0.019 : lifted ? 0.008 : -0.022
  sweep(
    m,
    [
      [...finger(-0.013, 0, 0), 0.018, 0.014],
      [...finger(0.023, h * 0.5, 0), 0.031, 0.02],
      [...finger(0.056, h, 0), 0.048, 0.016],
      [...finger(0.082, h, 0), 0.043, 0.013],
      [...finger(0.092, h, 0), 0.018, 0.004],
    ],
    dye,
    n,
    axis
  )
  for (let i = 0; i < 4; i++) {
    const v = (i - 1.5) * 0.02
    const length = [0.148, 0.159, 0.151, 0.133][i]
    const path = chaser
      ? [
          finger(0.076, h, v),
          finger(0.113, h + 0.017, v * 1.25),
          finger(0.146, h + 0.03, v * 1.52),
          finger(0.166, h + 0.061, v * 1.48),
        ]
      : [
          finger(0.076, h, v),
          finger(0.106, h + 0.002, v * 1.12),
          finger(length - 0.014, h + 0.009, v * 1.41),
          finger(length, h + 0.017, v * 1.48),
        ]
    m.curl(path, [0.012, 0.01, 0.008, 0.003], dye, 8, 6)
  }
  m.curl(
    [
      finger(0.022, h * 0.5, -0.017),
      finger(0.041, h + 0.014, -0.043),
      finger(0.067, h + 0.03, -0.064),
      finger(0.092, h + (chaser ? 0.051 : 0.033), -0.078),
    ],
    [0.014, 0.015, 0.01, 0.004],
    dye,
    8,
    7
  )
  if (chaser) fruit(m, finger(0.081, 0.1645, 0), 0.119)
  assign(m, start, j + 1)
  return { j, shoulder, elbow, chaser, lifted }
}

function carry(m, dye, breadth) {
  const start = m.shapes.length
  for (const side of [-1, 1]) {
    const y = side < 0 ? 0.282 : 0.471
    const cx = 0.341 + 0.14 * (y - 0.32)
    const shoulder = [-0.024, 0.493, side * (breadth - 0.008)]
    const elbow = [0.095, side === 1 ? 0.277 : 0.238, side * 0.241]
    const wrist = [cx - 0.067, y - 0.016, side * 0.061]
    const section = (a, b, f, r) => [...blend(a, b, f), r]
    sweep(
      m,
      [
        section(shoulder, elbow, -0.151, 0.026),
        [...shoulder, 0.066],
        section(shoulder, elbow, 0.25, 0.059),
        section(shoulder, elbow, 0.77, 0.045),
        [...elbow, 0.04],
        section(elbow, wrist, 0.29, 0.045),
        section(elbow, wrist, 0.73, 0.033),
        [...wrist, 0.026],
        [cx - 0.016, y, side * 0.048, 0.04, 0.019],
        [cx + 0.018, y, side * 0.046, 0.033, 0.008],
      ],
      dye,
      m.world.cpu ? 10 : 16,
      [0, 1, 0]
    )
    for (let j = -1.5; j <= 1.5; j++) {
      const h = y + 0.018 * j,
        x = cx + j * 0.0024
      m.curl(
        [
          [x - 0.01, h, side * 0.047],
          [x + 0.024, h, side * 0.033],
          [x + 0.042, h, side * 0.002],
          [x + 0.031, h - 0.002, -side * 0.028],
        ],
        [0.01, 0.011, 0.009, 0.005],
        dye,
        9,
        7
      )
    }
    m.curl(
      [
        [cx - 0.045, y, side * 0.049],
        [cx - 0.04, y + 0.026, side * 0.02],
        [cx - 0.024, y + 0.043, -side * 0.03],
        [cx - 0.003, y + 0.044, -side * 0.038],
      ],
      [0.016, 0.014, 0.011, 0.004],
      dye,
      9,
      6
    )
  }
  assign(m, start, 1)
  forkFish(m, fruit)
}

function swimmer(w, [u, v, size, role, yaw], index) {
  const m = new Model(w, u, v, 'Серебряный пловец · ' + (index + 1))
  const dye = tin(index)
  const breadth = 0.162 + 0.015 * sin(index * 2.35)
  const crest = role === 'crown' || role === 'wake'
  trunk(m, dye, crest, breadth)
  face(m, dye, role === 'crown')
  if (role === 'fork') carry(m, dye, breadth)
  const arms = role === 'fork' ? [] : [-1, 1].map((d) => arm(m, dye, d, breadth, role, index))
  const o = m.place(size, yaw, 0, 0)
  o.material = w.coat
  const offset = 0.13 + index * 2.27
  const cue = [period * 2, 1.36 + ((index * 7.47) % 34)]
  const key = 'shoal-' + (role === 'gift' ? 'offer' : index + 1)
  const voice = {
    voice: index % 4 === 0 ? 'huff' : index % 2 ? 'silk' : 'sigh',
    rate: 0.72 + 0.18 * cos(index),
    gain: 0.043,
    origin: mouth,
    cue,
    joint: 9,
  }
  const fin = role === 'crown' || role === 'scull'
  const props = fin
    ? {
        beast: {
          kind: 'silver',
          reach: 0.1,
          eye: 0.79,
          voice: [voice.voice, 5.7, voice.gain, cue[0], voice.rate],
          voicePoint: mouth,
          voiceJoint: 9,
          voiceCue: cue,
          fin: { tip: [-1.07, crest ? 0.052 : 0, 0], bone: 8, width: 0.64 },
        },
      }
    : { masque: voice }
  attach(
    w,
    o,
    ({ b, noticedAt }, t, eye) => {
      const a = (TAU * t) / period
      const breathe = cueOffset(t, cue, 0.5)
      const release = pulse(breathe, -0.27, 0.08, 0.28, 0.99)
      const watch = cueOffset(t, gift, 1.7)
      const reach = pulse(watch, -1.51, -0.11, 0.22, 1.65)
      const follow = pulse(watch, -0.42, 0.24, 0.64, 2.01)
      const interested = role === 'gift' || role === 'raised' || role === 'wave'
      const turn = noticedAt === undefined ? 0 : pulse(t - noticedAt, 0, 0.34, 1.02, 1.88)
      const glance = turn && eye ? clamp((eye.z - o.position.z) * 0.16, -0.33, 0.33) * turn : 0
      const beat = sin(a * (index % 2 ? 5 : 6) + offset)
      b[0].makeTranslation(0.014 * sin(a * 3 + offset), 0.023 * beat, 0.014 * cos(a * 2 + offset))
      pivot(
        b[1],
        b[0],
        middle,
        0.021 * beat,
        0.033 * cos(a * 2 + offset),
        0.037 * sin(a * 2 + offset) -
          0.063 * release +
          (role === 'gift' ? -0.068 * reach : 0.085 * cos(offset))
      )
      pivot(
        b[2],
        b[1],
        throat,
        0.041 * cos(a * 2 + offset),
        0.116 * sin(a + offset) - glance + 0.126 * cos(offset),
        0.057 * beat + 0.062 * release - 0.116 * sin(index) - (interested ? 0.102 * follow : 0)
      )
      for (const { j, shoulder, elbow, chaser, lifted } of arms) {
        const row = 0.076 * sin(a * 3 + offset + j)
        pivot(b[j], b[1], shoulder, 0, row * 0.36, chaser ? 0.12 * reach : lifted ? 0.22 * follow : row)
        pivot(b[j + 1], b[j], elbow, 0, 0, chaser ? -0.145 * reach : row * 1.64)
      }
      pivot(b[7], b[0], middle, 0, 0.079 * sin(a * 4 + offset), 0.018 * cos(a * 4 + offset))
      pivot(b[8], b[7], root, 0, 0.097 * sin(a * 4 + offset - 1.54), 0.035 * cos(a * 4 + offset - 1.1))
      if (role === 'fork') pivot(b[10], b[1], [0.62, 1.36, 0], 0, 0.23 * sin(a * 8), 0.19 * sin(a * 3))
      pivot(b[9], b[2], [0.049, 0.73, 0], 0, 0, -0.127 * release)
    },
    { key, ...props }
  )
  return o
}

export function westShoal(w) {
  const rows = [
    [532, 327, 0.97, 'crown', -0.03],
    [537, 322.2, 0.87, 'wake', -0.015],
    [542, 317.5, 0.96, 'scull', 0.02],
    [546, 312.8, 0.86, 'rest', -0.02],
    [544, 308.2, 0.81, 'rest', 0.042],
    [548, 303.7, 0.88, 'crown', 0],
    [617, 292, 0.79, 'rest', 0.06],
    [621, 287.7, 0.82, 'rest', -0.035],
    [687.2, 326.7, 0.91, 'scull', -0.05],
    [690, 321.6, 1, 'gift', 0],
    [685, 316.6, 0.89, 'rest', -0.044],
    [682, 311.8, 0.83, 'raised', 0.05],
    [682, 307.3, 0.83, 'wave', -0.032],
    [597, 292, 0.79, 'rest', 0.04],
    [595, 287.7, 0.8, 'rest', 0.03],
    [612, 283.4, 0.78, 'crown', -0.06],
    [681, 302.8, 0.8, 'fork', -0.03],
  ]
  rows.forEach((row, i) => swimmer(w, row, i))
  westFish(w, gift)
  // Keep the entrance open between the piers. Each group occupies a
  // separate patch of water, with room for the tips of the moving fins.
  for (const [u, v, r] of [
    [528, 322, 1.39],
    [549, 321, 1.31],
    [544, 308, 1.47],
    [612, 289, 1.43],
    [591, 289, 1.16],
    [670, 314, 1.19],
    [679, 322, 1.34],
    [675, 307, 1.19],
    [686, 304, 1.02],
    [697, 321, 1.07],
    [713, 321, 0.885],
  ])
    w.block(X(u), Z(v), r)
}
