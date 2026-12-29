import * as T from 'three'
import { color } from '../paint.js'
import { Model, ivory } from './art.js'
import { assign, bind, blink, drift, pivot, pulse } from './rig.js'
import { animateModel, alert } from './wildlife.js'
import { rings, sweep } from './sculpt.js'

// The splinter is the upper lip of the break. The bird hangs from its
// two exposed edges, with the yellow underside facing up toward the shell.
const coal = 0x171b1a,
  slate = 0x355664,
  primrose = 0xe8d68f,
  height = 4.15,
  period = 8,
  callAt = 3.1

// x, height, centre depth, half-thickness, half-width, crosswise curvature
// Leave the narrow strip of green between the beak and the next tooth.
// Extend only the root of the blade so it still joins the egg.
const clearance = 0.56
const shard = [
  [-1.53, 0.72, -0.196, 0, 0, 0],
  [-1.28, 0.515, -0.155, 0.019, 0.136, -0.03],
  [-0.91, 0.265, -0.072, 0.042, 0.245, -0.056],
  [-0.55, 0.128, -0.019, 0.052, 0.308, -0.07],
  [-0.28, 0.065, 0.005, 0.057, 0.327, -0.084],
  [0.2, 0.034, 0, 0.069, 0.306, -0.088],
  [0.49, 0.049, -0.022, 0.072, 0.305, -0.095],
  [0.79, 0.082, -0.073, 0.083, 0.331, -0.12],
  [1.2, 0.167, -0.208, 0.104, 0.385, -0.155],
  [1.5, 0.262, -0.366, 0.12, 0.427, -0.178],
  [2.2 + clearance * 0.62, 0.713, -0.763, 0.137, 0.558, -0.196],
  [2.919 + clearance, 1.123, -1.261, 0.145, 0.559, -0.166],
  [3.44 + clearance, 1.232, -1.732, 0, 0, 0],
]

function shellPoint(x, angle, side = 1, pad = 0) {
  const end = shard.findIndex((row, i) => i > 0 && x <= row[0])
  const a = shard[end - 1],
    b = shard[end]
  const t = (x - a[0]) / (b[0] - a[0])
  const [, y, z, h, w, bow] = a.map((part, i) => T.MathUtils.lerp(part, b[i], t))
  const across = Math.cos(angle)
  const down = Math.sin(angle)
  const normalY = -w * down
  const normalZ = (h + 2 * bow * down) * across
  const normalLength = Math.hypot(normalY, normalZ) || 1
  return [
    x,
    y - h * down + bow * across ** 2 + (pad * normalY) / normalLength,
    z + side * (w * across + (pad * normalZ) / normalLength),
  ]
}

function splinter(m) {
  rings(
    m,
    shard.length,
    m.world.cpu ? 22 : 38,
    (j, t) => shellPoint(shard[j][0], t),
    (x, y, z) =>
      color(0xf0e7d0)
        .lerp(color(0xb7ac90), 0.2 * T.MathUtils.smoothstep(-y, -0.16, 0.12))
        .multiplyScalar(0.95 + 0.034 * Math.cos(9 * x - 3 * y) + 0.023 * Math.sin(42 * z))
  )
  // The cool fissures follow the face of the blade. Small teeth interrupt
  // its edge after the grip, where the original starts to turn up again.
  for (const [x, side] of [
    [0.57, 1],
    [1.18, -1],
    [1.84, 1],
    [2.52, 1],
  ]) {
    m.curl(
      [
        shellPoint(x - 0.12, 0.13, side, 0.004),
        shellPoint(x, 0.49, side, 0.004),
        shellPoint(x + 0.14, 0.83, side, 0.004),
        shellPoint(x + 0.2, 1.11, side, 0.004),
      ],
      [0.003, 0.008, 0.007, 0.001],
      0x7f9294,
      11,
      5
    )
    m.curl(
      [
        shellPoint(x + 0.17, 0.03, side, -0.027),
        shellPoint(x + 0.1, -0.1, side, 0.028),
        shellPoint(x + 0.06, -0.36, side, 0.082),
      ],
      [0.048, 0.032, 0.002],
      0xece2ca,
      9,
      6
    )
  }
}

function feet(m) {
  for (const d of [-1, 1]) {
    const x = d < 0 ? 0.19 : -0.08
    const ankle = shellPoint(x, 1.03, d, 0.046)
    const z = d * 0.222
    // Tile 167. The pale bars cross the front of the blue tarsus.
    // Follow its changing slope, leaving the toe roots fixed on the shard.
    const sides = m.world.cpu ? 11 : 17
    const heel = [-0.411 - 0.093 * d, -0.49, z * 1.06, 0.04]
    const bend = [-0.24 - 0.113 * d, -0.365, z * 1.12, 0.035]
    const end = [x - 0.074, -0.208, ankle[2], 0.031]
    const scales = m.world.cpu ? 4 : 6
    const bars = (from, to) =>
      Array.from({ length: scales * 2 }, (_, i) =>
        from.map((value, k) => T.MathUtils.lerp(value, to[k], i / (2 * scales)))
      )
    const shank = sweep(
      m,
      [
        [-0.23 - 0.071 * d, -0.848, z * 0.85, 0.067],
        [-0.34 - 0.078 * d, -0.655, z, 0.048],
        ...bars(heel, bend),
        ...bars(bend, end),
        end,
        [...ankle, 0.027],
      ],
      (x, y, z, i) => {
        const row = Math.floor(i / sides)
        const glint = row > 1 && row % 2 === 0 ? 0.33 : 0.048
        return color(slate).lerp(color(0x98b6bb), glint * Math.cos((i * 2 * Math.PI) / sides) ** 4)
      },
      sides
    )
    bind(shank, 0, 1, (_x, y) => T.MathUtils.smoothstep(-y, 0.36, 0.76))

    // Three foretoes span the edge, each ending in a recurved nail.
    // The hallux bears against the underside on the other side of the ankle.
    for (let j = 0; j < 3; j++) {
      const toe = x + (j - 1) * 0.091
      const nail = shellPoint(toe, -0.13, d, 0.026)
      const pad = Array.from({ length: 7 }, (_, i) => {
        const t = i / 6
        const spread = T.MathUtils.smoothstep(t, 0, 0.72)
        const r = T.MathUtils.lerp(0.046, 0.026, t) + 0.009 * Math.sin(Math.PI * t)
        return shellPoint(T.MathUtils.lerp(x, toe, spread), T.MathUtils.lerp(1.03, -0.13, t), d, r)
      })
      m.curl(pad, [0.024, 0.026, 0.023, 0.017], slate, 18, 8)
      m.curl(
        [
          nail,
          shellPoint(toe, -0.35, d, 0.021),
          shellPoint(toe - 0.009, -0.55, d, 0.013),
          shellPoint(toe - 0.023, -0.77 - j * 0.045, d, 0.0045),
        ],
        [0.018, 0.012, 0.008, 0.002],
        coal,
        15,
        7
      )
    }
    const back = shellPoint(x - 0.19, 1.54, d, 0.031)
    m.curl([ankle, shellPoint(x - 0.115, 1.27, d, 0.038), back], [0.028, 0.022, 0.016], slate, 12, 7)
    m.curl(
      [back, shellPoint(x - 0.24, 1.74, d, 0.019), shellPoint(x - 0.248, 1.86, d, 0.003)],
      [0.016, 0.01, 0.002],
      coal,
      9,
      6
    )
  }
}

function head(m) {
  const start = m.shapes.length
  m.oval(
    [1.424, -0.905, 0],
    [0.474, 0.498, 0.442],
    (x, y, z) => color(coal).multiplyScalar(0.95 + 0.095 * Math.sin(52 * y - 37 * x + z * z * 73) ** 2),
    [0, 0, -0.171],
    40
  )
  // On tile 167 the two halves close into one slender, dark tip.
  // Keep the upper ridge on the skull. The jaw opens towards the bib.
  const beak = [
    [1.612, -0.696, 0.125, 0.113],
    [1.644, -0.553, 0.113, 0.087],
    [1.68, -0.414, 0.068, 0.049],
    [1.702, -0.266, 0.022, 0.016],
    [1.706, -0.215, 0, 0],
  ]
  const sides = m.world.cpu ? 12 : 20
  for (const lower of [false, true]) {
    const bill = rings(
      m,
      beak.length,
      sides,
      (j, t) => {
        const [x, y, h, w] = beak[j]
        const arc = Math.sin(t)
        const ridge = lower ? Math.min(0, arc) * 0.51 : Math.max(0, arc)
        return [x + h * ridge, y, w * Math.cos(t)]
      },
      (x, y, z, i) => {
        const arc = Math.sin((i * 2 * Math.PI) / sides)
        if (lower ? arc > 0.01 : arc < -0.01) return color(0x4e3029)
        return color(lower ? 0x151a19 : 0x202925).lerp(color(0x63726b), 0.46 * Math.max(0, arc) ** 6)
      }
    )
    bind(bill, lower ? 9 : 3)
  }
  for (const d of [-1, 1]) {
    // The white cheek is a field of short feathers on the skull. The
    // visible patch narrows toward the tip of the bill and rounds behind it.
    const rows = m.world.cpu ? 18 : 32
    const cols = m.world.cpu ? 12 : 23
    const shape = new T.PlaneGeometry(1, 1, cols, rows)
    if (d < 0) {
      const index = shape.index.array
      for (let i = 0; i < index.length; i += 3) [index[i], index[i + 1]] = [index[i + 1], index[i]]
    }
    const p = shape.attributes.position
    for (let j = 0; j <= rows; j++) {
      const v = j / rows
      const y = 0.283 - 0.672 * v
      const span = 0.148 * Math.sin(Math.PI * v) ** 0.82 * (0.81 + 0.41 * v) + 0.005
      const centre = 0.162 - span - 0.042 * v ** 3
      for (let i = 0; i <= cols; i++) {
        const u = i / cols
        const x =
          centre + (2 * u - 1) * span + 0.006 * Math.sin(j * 2.53 + i * 1.7) * Math.abs(2 * u - 1) ** 5
        const nx = 0.9854 * x - 0.1702 * y
        const ny = 0.1702 * x + 0.9854 * y
        const z = 0.442 * Math.sqrt(1 - (nx / 0.474) ** 2 - (ny / 0.498) ** 2)
        p.setXYZ(j * (cols + 1) + i, 1.424 + x, -0.905 + y, d * (z + 0.004))
      }
    }
    shape.computeVertexNormals()
    m.ink(shape, (x, y, z, i) => {
      const edge = Math.abs(2 * ((i % (cols + 1)) / cols) - 1)
      const shaft = Math.sin(143 * x + 31 * y + 37 * Math.abs(z)) ** 2
      return color(ivory).lerp(color(0xb5b3a0), 0.59 * edge ** 7 + 0.14 * shaft)
    })
    m.oval([1.667, -0.81, d * 0.368], [0.067, 0.07, 0.041], 0x353b38, [], 18)
  }
  assign(m, start, 3)
  const eyes = m.shapes.length
  for (const d of [-1, 1]) {
    m.oval([1.674, -0.81, 0.386 * d], [0.055, 0.057, 0.036], 0x101617, [], 19)
    m.oval([1.672, -0.792, 0.42 * d], [0.02, 0.021, 0.009], ivory, [], 11)
  }
  assign(m, eyes, 6)
}

function wing(m, d) {
  const start = m.shapes.length
  // The secondary coverts lie over the primaries. Both the quill and its
  // highlights get identical weights on either side of the carpal joint.
  const P = (x, y, z) => [x, y, z * d]
  sweep(
    m,
    [
      [1.1, -1.196, 0.206 * d, 0.014],
      [0.88, -1.235, 0.357 * d, 0.117, 0.087],
      [0.72, -1.26, 0.412 * d, 0.185, 0.123],
      [0.531, -1.376, 0.46 * d, 0.273, 0.175],
      [0.111, -1.429, 0.475 * d, 0.253, 0.163],
      [-0.293, -1.417, 0.426 * d, 0.203, 0.133],
      [-0.827, -1.328, 0.326 * d, 0.123, 0.084],
      [-1.441, -1.146, 0.185 * d, 0.021, 0.016],
    ],
    (x, y) => color(0x355f74).lerp(color(0x5f745f), 0.5 * T.MathUtils.smoothstep(x + y, -0.62, -0.15)),
    m.world.cpu ? 16 : 24
  )
  for (let j = 0; j < 10; j++) {
    const q = j / 9,
      y = -1.115 - 0.483 * q,
      z = 0.425 + 0.158 * Math.sin(q * 2.93 + 0.043)
    const tip = -1.78 + 0.76 * q
    const spine = [
      P(0.534, y, z),
      P(0.133, y - 0.041, z + 0.046),
      P(-0.413, y + 0.016, z - 0.047),
      P(tip + 0.261, -1.156 - 0.321 * q, 0.255),
      P(tip, -1.151 - 0.263 * q, 0.186),
    ]
    const width = [0.014, 0.055, 0.052, 0.032, 0.001]
    const depth = [0.012, 0.026, 0.025, 0.016, 0.001]
    sweep(
      m,
      spine.map((p, i) => [...p, width[i], depth[i]]),
      (x, y, z) =>
        color(j % 3 === 0 ? 0x3f5660 : 0x304754).multiplyScalar(
          0.93 + 0.13 * Math.sin(42 * y + 19 * x + 21 * Math.abs(z)) ** 2
        ),
      m.world.cpu ? 8 : 13
    )
    const highlight = spine.map(([x, y, z], i) => [x, y, z + d * (depth[i] + 0.001)])
    const silver = j === 1 || j === 3 || j === 5
    m.curl(
      highlight,
      [0.001, 0.006, silver ? 0.011 : 0.005, 0.005, 0.001],
      silver ? 0xd6d9cc : 0x738388,
      17,
      5
    )
  }
  for (let j = 0; j < 15; j++) {
    const q = j / 14
    const y = -1.077 - q * 0.515
    const z = 0.409 + 0.176 * Math.sin(q * 2.736 + 0.21)
    const tip = 0.39 - 0.36 * q + 0.016 * Math.sin(2.3 * j)
    sweep(
      m,
      [
        [...P(1.057 - 0.09 * q, y + 0.133, z - 0.248), 0.006, 0.008],
        [...P(0.831 - 0.085 * q, y + 0.085, z - 0.067), 0.044, 0.025],
        [...P(tip + 0.16, y + 0.009, z + 0.08), 0.052, 0.028],
        [...P(tip + 0.061, y - 0.012, z + 0.101), 0.039, 0.018],
        [...P(tip, y - 0.015, z + 0.106), 0.006, 0.003],
      ],
      (x, y) =>
        color(j % 4 ? 0x336f90 : 0x4b86a2).lerp(
          color(0xd4d7bd),
          (1 - T.MathUtils.smoothstep(x, tip + 0.034, tip + 0.126)) *
            (0.67 + 0.19 * Math.sin(y * 62) ** 2)
        ),
      m.world.cpu ? 8 : 13
    )
  }
  for (const g of m.shapes.slice(start))
    bind(g, d < 0 ? 4 : 5, d < 0 ? 7 : 8, (x) => T.MathUtils.smoothstep(-x, -0.22, 0.614))
}
function hang(actor, t, eye) {
  const { b, id } = actor
  const u = t % period
  const active = pulse(u, 0.34, 0.97, 6.93, 7.72)
  const breath = active * Math.sin(2.95 * u)
  const gaze = active * (0.39 * drift(t, id, 1, 1.776, 0.26) + 0.56 * alert(actor, t, eye))
  const turn = pulse(u, 1.03, 1.62, 2.06, 2.66)
  const call = pulse(u, callAt - 0.12, callAt + 0.03, callAt + 0.26, callAt + 0.47)
  const shake = pulse(u, 4.83, 5.14, 5.45, 5.94)
  const roll = 0.028 * active * Math.sin(1.95 * u) + 0.022 * shake
  pivot(b[1], b[0], [-0.253, -0.753, 0], roll, 0, 0.53 * roll, 0, 0.012 * breath, 0)
  pivot(b[2], b[1], [0.745, -0.912, 0], 0.047 * gaze, 0.153 * gaze, 0.092 * turn + 0.043 * call)
  pivot(
    b[3],
    b[2],
    [1.214, -0.932, 0],
    0.121 * gaze,
    0.228 * gaze,
    -0.245 * turn + 0.076 * gaze - 0.076 * call
  )
  // The tip parts just before the note and closes before the neck settles.
  const gape = pulse(u, callAt - 0.096, callAt, callAt + 0.13, callAt + 0.32)
  pivot(b[9], b[3], [1.612, -0.696, 0], 0, 0, 0.166 * gape)
  const shut = active * blink(t, id)
  b[6]
    .makeScale(1, 1 - 0.94 * shut, 1)
    .setPosition(0, -0.81 * 0.94 * shut, 0)
    .premultiply(b[3])
  for (const d of [-1, 1]) {
    const root = d < 0 ? 4 : 5
    const beat = u * 16.4 + d * 0.16
    const open = 0.027 * breath + shake * (0.131 + 0.087 * Math.sin(beat))
    pivot(b[root], b[1], [0.822, -1.125, d * 0.306], -d * 0.39 * open, d * open, 0.145 * open)
    pivot(
      b[d < 0 ? 7 : 8],
      b[root],
      [0.07, -1.39, d * 0.432],
      0,
      d * (0.078 * shake * Math.sin(beat - 0.71) + 0.25 * open),
      0.16 * open
    )
  }
  actor.wingSound.anchor.position.set(-0.42, -1.39, 0.43).applyMatrix4(b[8])
}

export function tit(w) {
  const m = new Model(w, 831, 707, 'Синица у скорлупы')
  const stem = new Model(w, 831, 707, 'Осколок над синицей')
  splinter(stem)
  stem.place(1, 0, 0, height).position.x -= clearance
  feet(m)
  const start = m.shapes.length
  sweep(
    m,
    [
      [-1.64, -1.078, 0, 0.063, 0.094],
      [-1.128, -1.021, 0, 0.121, 0.248],
      [-0.746, -0.984, 0, 0.248, 0.369],
      [-0.257, -0.949, 0, 0.337, 0.467],
      [0.232, -0.974, 0, 0.413, 0.513],
      [0.645, -0.989, 0, 0.465, 0.489],
      [1.014, -0.978, 0, 0.414, 0.371],
      [1.261, -0.954, 0, 0.314, 0.308],
      [1.496, -0.929, 0, 0.14, 0.151],
    ],
    (x, y, z) => {
      const down = Math.sin(24 * x - 46 * y + 39 * Math.abs(z)) ** 2
      const breast = 0.18 + 0.21 * T.MathUtils.smoothstep(x, -0.84, 0.78)
      const bib = 1 - T.MathUtils.smoothstep(Math.abs(z), breast - 0.07, breast + 0.015 + 0.026 * down)
      const abdomen = T.MathUtils.smoothstep(y, -0.789, -0.631) * T.MathUtils.smoothstep(x, -1.39, -0.62)
      const throat = T.MathUtils.smoothstep(x, 0.65, 1.19) * T.MathUtils.smoothstep(y, -1.26, -0.91)
      const streak =
        (1 - T.MathUtils.smoothstep(Math.abs(y + 0.743 + 0.018 * x), 0.026, 0.072 + 0.068 * breast)) *
        T.MathUtils.smoothstep(x, -0.57, 0.32)
      const back = 1 - T.MathUtils.smoothstep(y, -1.306, -1.096)
      const rump = 1 - T.MathUtils.smoothstep(x, -1.627, -0.87)
      return color(primrose)
        .lerp(color(0xe7e2b7), 0.12 + 0.23 * down)
        .lerp(color(0x565e49), Math.max(0.78 * back, rump))
        .lerp(color(coal), 0.98 * Math.max(bib * abdomen, throat, streak))
        .multiplyScalar(0.94 + 0.08 * Math.cos(x * 28 - y * 38 + 19 * Math.abs(z)))
    },
    39
  )
  for (let j = -3; j <= 3; j++) {
    const z = 0.065 * j
    const tip = -2.867 + 0.048 * Math.abs(j)
    m.curl(
      [
        [-0.766, -1.071, z],
        [-1.457, -1.008, z],
        [-2.38, -0.882 - 0.013 * j, z],
        [tip, -0.827, z],
      ],
      [0.061, 0.079, 0.074, 0.009],
      j % 2 ? 0x3a525c : 0x273942,
      19,
      9
    )
    if (!m.world.cpu || j % 2)
      m.curl(
        [
          [-1.68, -0.947, z],
          [-2.1, -0.886 - 0.01 * j, z],
          [tip + 0.07, -0.821, z],
        ],
        [0.003, 0.006, 0.001],
        0x71828a,
        12,
        5
      )
  }
  for (const g of m.shapes.slice(start)) bind(g, 1, 2, (x) => T.MathUtils.smoothstep(x, 0.674, 1.292))
  for (const d of [-1, 1]) wing(m, d)
  head(m)
  animateModel(m, hang, {
    beast: {
      kind: 'bird',
      reach: 1.66,
      eye: -0.81,
      voicePoint: [1.706, -0.247, 0],
      voiceCue: [period, callAt],
    },
  })
  const bird = m.place(1, 0, 0, height)
  bird.position.x -= clearance
  w.block(bird.position.x, bird.position.z, 1.04)
  const rustle = new T.Object3D()
  rustle.name = 'Маховые перья синицы'
  bird.actor.wingSound = {
    anchor: rustle,
    profile: ['wings', 6.4, 0.07, period, 1.34],
    cue: [period, 5.14],
  }
  bird.add(rustle)
  return bird
}
