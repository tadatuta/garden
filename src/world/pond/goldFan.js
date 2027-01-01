import { cueSpeed } from '../events.js'
import { BufferGeometry, Float32BufferAttribute, Matrix4, MathUtils } from 'three'
import { calls } from '../calls.js'
import { color } from '../../paint.js'
import { clearHead } from '../footing.js'
import { assign, bind, blink, chain, drift, pivot, pulse, random } from '../rig.js'
import { rings, sweep } from '../sculpt.js'
import { alert } from '../wildlife.js'

const sides = [-1, 1]
const black = 0x1a1816
const pearl = 0xffedb4
const root = [-0.425, 0.672, 0]

// The arc is asymmetric. The last few quills curl down below the tail coverts.
// Four-sided sections keep the individual shafts legible at a distance.
export function goldFanTail(f) {
  const tips = [
    [670, 577],
    [675, 522],
    [682, 460],
    [702, 414],
    [731, 338],
    [766, 277],
    [809, 239],
    [864, 205],
    [925, 172],
    [995, 157],
    [1067, 178],
    [1137, 209],
    [1141, 300],
    [1142, 363],
    [1121, 440],
    [1092, 502],
    [1062, 560],
    [1032, 618],
    [1012, 666],
    [977, 708],
    [935, 735],
    [896, 753],
    [838, 771],
  ]
  const bead = new BufferGeometry()
  bead.setAttribute(
    'position',
    new Float32BufferAttribute([0, 1, 0, 0, -1, 0, 1, 0, 0, 0, 0, -1, -1, 0, 0, 0, 0, 1], 3)
  )
  bead.setIndex([0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 2, 1, 3, 2, 1, 4, 3, 1, 5, 4, 1, 2, 5])
  bead.rotateX(0.59).rotateY(0.76).computeVertexNormals()
  for (const [i, [u, v]] of tips.entries()) {
    const x = -0.543 + (790 - u) * 0.00162,
      y = 0.825 + (670 - v) * 0.00145,
      z = 0.16 * Math.sin(i * 0.15 - 1.53)
    const size = 0.013 + 0.004 * random(i, 31) + 0.005 * Math.sin((i * Math.PI) / tips.length)
    const baseX = -0.511 + 0.005 * (10 - i),
      baseY = 0.781 + 0.052 * Math.cos(0.154 * i),
      baseZ = z * 0.21
    const shade = color(0x372318),
      ochre = color(0x866136)
    sweep(
      f,
      [
        [baseX, baseY, baseZ, 0.011],
        [x, y, z, 0.004],
      ],
      (_x, _y, _z, vertex) =>
        shade.clone().lerp(ochre, 0.1 + 0.12 * random(i, 63) + 0.25 * (vertex % 4 === 1)),
      4
    )
    f.ink(
      bead
        .clone()
        .scale(size, size * 1.14, size)
        .translate(x, y, z),
      i % 4 === 1 ? 0xf0cf81 : pearl
    )
  }
}

function plumage(m) {
  const low = m.world.cpu
  const breast = color(0xf2ce73),
    flank = color(0xa57331),
    mantle = color(0x4b3722)
  const rows = [
    [-0.617, 0.759, 0.006, 0.006],
    [-0.593, 0.765, 0.093, 0.097],
    [-0.557, 0.73, 0.174, 0.138],
    [-0.463, 0.719, 0.234, 0.197],
    [-0.358, 0.727, 0.257, 0.23],
    [-0.258, 0.731, 0.271, 0.249],
    [-0.156, 0.727, 0.297, 0.267],
    [-0.053, 0.706, 0.306, 0.279],
    [0.042, 0.684, 0.308, 0.277],
    [0.137, 0.67, 0.29, 0.25],
    [0.229, 0.666, 0.263, 0.224],
    [0.32, 0.662, 0.211, 0.177],
    [0.4, 0.682, 0.131, 0.116],
    [0.443, 0.702, 0.01, 0.008],
  ]
  const body = rings(
    m,
    rows.length,
    low ? 16 : 28,
    (i, a) => {
      const [x, y, h, r] = rows[i]
      return [x, y + h * Math.cos(a), r * Math.sin(a)]
    },
    (x, y, z, i) => {
      const rump = 1 - MathUtils.smoothstep(x, -0.4, 0.06)
      const belly = 1 - MathUtils.smoothstep(y, 0.57, 0.84)
      const light = rump * belly
      return mantle
        .clone()
        .lerp(flank, light)
        .lerp(breast, MathUtils.smoothstep(light, 0.26, 0.88))
        .multiplyScalar(0.83 + 0.34 * random(i, 37) + 0.036 * Math.sin(91 * x + 24 * z))
    }
  )
  bind(body, 1)
  // Speckles follow the dome of the back, even between the folded wings.
  const start = m.shapes.length
  for (let j = 3; j < 11; j++) {
    const [x, y, h, r] = rows[j]
    for (let k = -3; k <= 3; k++) {
      const seed = 7 * j + k
      const a = 0.327 * k + (j % 2 ? 0.08 : -0.08) + 0.175 * (random(seed) - 0.5)
      const size = (0.007 + 0.011 * random(seed, 8)) * (1 - 0.07 * (j - 3))
      m.oval(
        [x + 0.018 * Math.sin(seed * 1.41), y + h * Math.cos(a), r * Math.sin(a)],
        [size, 0.008, size * 0.81],
        k % 2 ? 0xf7cb5f : 0xffe697,
        [a],
        7
      )
    }
  }
  for (const d of sides)
    m.oval([-0.536, 0.831, 0.109 * d], [0.033, 0.039, 0.021], pearl, [0, -d * 0.54, 0.4], 9)
  assign(m, start, 1)
}

function wing(m, d) {
  const start = m.shapes.length
  m.oval([-0.024, 0.702, 0.218 * d], [0.405, 0.155, 0.109], 0x532c1a, [0, 0, -0.237], 16)
  // A row of pointed black primaries behind shorter, chestnut scallops.
  const copper = color(0xa84922),
    dark = color(0x1b1815)
  for (let row = 0; row < 3; row++)
    for (let k = 0; k < 7; k++) {
      const u = k / 6,
        x = -0.031 + row * 0.129 + (k % 2 ? 0.027 : -0.01) + u * 0.032,
        y = 0.813 - 0.039 * row - 0.225 * u,
        z = 0.225 + 0.076 * Math.sin(u * 2.58 + 0.24) + 0.018 * row
      const count = m.world.cpu ? 6 : 9
      const edge = 0.52 + 0.48 * random(k, row)
      rings(
        m,
        count,
        6,
        (j, a) => {
          const t = j / (count - 1)
          const width = Math.sin(3.135 * t) ** (row ? 0.41 : 0.78)
          const side = Math.sin(a) * width
          return [
            x - (row ? 0.243 : 0.448 - 0.123 * u) * t + 0.019 * side,
            y + (row ? 0.081 : 0.193 - 0.158 * u) * t + 0.043 * side,
            d * (z + 0.021 * t - 0.05 * t * t + 0.021 * width) + 0.018 * Math.cos(a) * width,
          ]
        },
        (_x, _y, _z, i) => {
          const t = Math.floor(i / 6) / (count - 1)
          const vane = Math.cos(((i % 6) * Math.PI) / 3)
          const tint = row ? pulse(t, 0.19, 0.5, 0.78, 1) * edge : 0.048
          return dark
            .clone()
            .lerp(copper, tint)
            .multiplyScalar(0.95 + 0.14 * vane + 0.12 * random(i, k))
        }
      )
    }
  for (const g of m.shapes.slice(start))
    bind(g, d < 0 ? 4 : 5, d < 0 ? 7 : 8, (x) => MathUtils.smoothstep(-x, 0.07, 0.47))
}

function legs(m, d) {
  const z = d * 0.133
  const knee = -0.116 + 0.079 * d
  const foot = -0.025 + 0.066 * d
  const shade = color(0x512719),
    red = color(0xa8502e)
  const shank = sweep(
    m,
    [
      [0.108, 0.568, z * 0.81, 0.078],
      [0.074, 0.45, z, 0.091],
      [0.006 + 0.033 * d, 0.387, z * 1.16, 0.068],
      [knee, 0.291, z * 1.23, 0.046],
      [knee, 0.254, z * 1.21, 0.034],
      [(knee + foot) * 0.5, 0.136, z * 1.1, 0.021],
      [foot, 0.043, z, 0.023],
    ],
    (_x, y, _z, i) => {
      const ridge = Math.cos((i % 9) * ((2 * Math.PI) / 9)) ** 2
      return shade
        .clone()
        .lerp(red, 0.11 + 0.66 * ridge)
        .multiplyScalar(0.72 + y + 0.17 * random(i, 8))
    },
    9
  )
  bind(shank, 0, 1, (_, y) => MathUtils.smoothstep(y, 0.235, 0.51))
  m.curl(
    [
      [knee, 0.276, z * 1.23],
      [knee - 0.065, 0.35, z * 1.31],
      [knee - 0.109, 0.358, z * 1.35],
      [knee - 0.137, 0.346, z * 1.4],
    ],
    [0.022, 0.012, 0.006, 0.001],
    black,
    8,
    5
  )
  for (const k of [-1, 0, 1]) {
    const tip = foot + 0.2 - 0.047 * k * k
    m.curl(
      [
        [foot, 0.043, z],
        [foot + 0.059, 0.028, z + 0.032 * k],
        [tip - 0.031, 0.025, z + 0.077 * k],
        [tip, 0.013, z + 0.078 * k],
      ],
      [0.017, 0.012, 0.009, 0.001],
      (x) => color(x < tip - 0.044 ? 0x8c3d1d : black),
      9,
      6
    )
  }
}

function face(m) {
  const count = m.world.cpu ? 12 : 20
  const ink = color(black),
    throat = color(0xf8e1a6),
    soot = color(0x39332a)
  const neck = sweep(
    m,
    [
      [0.203, 0.646, 0, 0.171],
      [0.299, 0.692, 0, 0.182],
      [0.406, 0.755, 0, 0.154],
      [0.498, 0.841, 0, 0.126],
      [0.567, 0.931, 0, 0.111],
      [0.673, 0.997, 0, 0.095],
    ],
    (x, y, z, i) => {
      const stroke = 0.24 + 0.19 * Math.sin(55 * x - 39 * y + 23 * z) + 0.17 * random(i, 32)
      return ink.clone().lerp(soot, stroke)
    },
    count
  )
  chain(neck, count, [1, 2, 3], [0.07, 0.48, 0.91])
  const start = m.shapes.length
  sweep(
    m,
    [
      [0.498, 0.963, 0, 0.015],
      [0.548, 0.977, 0, 0.086, 0.098],
      [0.646, 1.002, 0, 0.123, 0.125],
      [0.74, 1.008, 0, 0.122, 0.121],
      [0.818, 1.001, 0, 0.092, 0.094],
      [0.875, 0.992, 0, 0.042, 0.073],
      [0.895, 0.989, 0, 0.009],
    ],
    (_, y, _z, i) =>
      ink
        .clone()
        .lerp(throat, 1 - MathUtils.smoothstep(y, 0.934, 0.969))
        .multiplyScalar(0.86 + 0.24 * random(i, 6)),
    count
  )
  // Taper the cheeks into the hooked upper bill. Keep both halves distinct.
  sweep(
    m,
    [
      [0.809, 0.999, 0, 0.044, 0.086],
      [0.905, 0.992, 0, 0.034, 0.063],
      [1.16, 0.975, 0, 0.019, 0.031],
      [1.331, 0.954, 0, 0.014, 0.015],
      [1.41, 0.895, 0, 0.002],
    ],
    0x211a18,
    10
  )
  for (const d of sides) {
    m.oval([0.904, 1.009, d * 0.056], [0.032, 0.008, 0.006], 0x866950, [0, d * 0.17], 9)
    m.curl(
      [
        [0.52, 0.936, d * 0.074],
        [0.645, 0.963, d * 0.117],
        [0.731, 0.971, d * 0.115],
        [0.812, 0.984, d * 0.087],
      ],
      [0.002, 0.012, 0.013, 0.002],
      pearl,
      12,
      6
    )
    const eye = m.shapes.length
    m.oval([0.74, 1.039, d * 0.116], [0.035, 0.034, 0.017], 0xdba55e, [], 13)
    m.oval([0.742, 1.039, d * 0.125], [0.024, 0.025, 0.013], 0x110f0b, [], 12)
    m.oval([0.749, 1.047, d * 0.137], [0.007, 0.007, 0.004], 0xfff7d3, [], 8)
    assign(m, eye, 6)
  }
  assign(m, start, 3)
  const jaw = m.shapes.length
  sweep(
    m,
    [
      [0.782, 0.935, 0, 0.034, 0.089],
      [0.918, 0.93, 0, 0.027, 0.055],
      [1.134, 0.933, 0, 0.019, 0.033],
      [1.282, 0.922, 0, 0.013, 0.015],
      [1.358, 0.917, 0, 0.001],
    ],
    (_, y) => color(y > 0.949 ? 0x8d462e : black),
    10
  )
  assign(m, jaw, 12)
  bind(
    sweep(
      m,
      [
        [0.836, 1.069, 0, 0.004],
        [0.775, 1.112, 0, 0.028, 0.031],
        [0.706, 1.138, 0, 0.047, 0.045],
        [0.622, 1.16, 0, 0.035, 0.024],
        [0.503, 1.206, 0, 0.002],
      ],
      (x, y, z, i) => color(i % 10 < 5 ? 0x9f331d : 0xe56935),
      10
    ),
    13
  )
  bind(
    sweep(
      m,
      [
        [0.765, 0.915, 0, 0.048, 0.042],
        [0.715, 0.882, 0, 0.052, 0.037],
        [0.696, 0.851, 0, 0.032, 0.025],
        [0.665, 0.829, 0, 0.003],
      ],
      0xa7371c,
      10
    ),
    14
  )
}

export function goldFan(m) {
  m.shapes.length = 0
  plumage(m)
  for (const d of sides) {
    wing(m, d)
    legs(m, d)
  }
  face(m)
  const period = 15.4,
    at = 2.33,
    pitch = 0.91
  const flick = new Matrix4()
  return {
    voice: ['warble', 11, 0.16, period, pitch],
    voiceCue: [period, at],
    voicePoint: [0.887, 0.957, 0],
    update(a, t, eye) {
      const { b, id } = a
      const cycle = Math.floor(t / period)
      const s = ((t % period) - at) * pitch * cueSpeed(id, cycle)
      const frame = s * 20,
        i = Math.floor(frame),
        env = calls.warble.samples
      const trill = MathUtils.lerp(env[i] ?? 0, env[i + 1] ?? 0, frame - i)
      const call = pulse(s, -0.49, 0.06, 2.74, 3.59)
      // The painted bird probes with its head below its back. During a call
      // it unfolds the neck and levels the bill, even mid-way through a dip.
      const dip = -b[1].elements[1] / Math.sin(0.286)
      const look = drift(t, id, 41, 1.42, 0.15) + (eye ? alert(a, t, eye) : 0)
      const angle = -1.367 + 0.068 * drift(t, id, 40, 1.24) + 1.171 * call
      pivot(b[2], b[1], [0.293, 0.683, 0], 0, 0.23 * look, angle + 0.46 * dip * call)
      pivot(
        b[3],
        b[2],
        [0.587, 0.917, 0],
        0.15 * look,
        0.48 * look,
        -angle + 0.012 + 0.108 * call + 0.055 * trill - 0.049 * dip
      )
      const shut = 0.94 * blink(t, id)
      b[6]
        .makeScale(1, 1 - shut, 1)
        .setPosition(0, 1.039 * shut, 0)
        .premultiply(b[3])
      clearHead(a)
      pivot(b[12], b[3], [0.797, 0.949, 0], 0, 0, -0.207 * trill)
      pivot(b[13], b[3], [0.756, 1.105, 0], 0, -0.13 * look, -0.106 * call - 0.132 * dip)
      pivot(b[14], b[3], [0.728, 0.903, 0], 0.149 * Math.sin(t * 4.5), 0, 0.25 * dip - 0.229 * trill)
      pivot(flick, b[0], root, 0, 0.106 * call * Math.sin(12.9 * t), -0.108 * call)
      b[11].multiply(flick)
    },
  }
}
