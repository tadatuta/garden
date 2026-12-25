import * as T from 'three'
import { color } from '../paint.js'
import { Model, cream, ivory } from './art.js'
import { assign, bind, blink, drift, pivot, pulse } from './rig.js'
import { animateModel, alert } from './wildlife.js'
import { sweep } from './sculpt.js'

// Coordinates are relative to the claws. The left-hand splinter of
// the eggshell carries the weight; the breast hangs BELOW the perch.
const coal = 0x161e20,
  slate = 0x314951,
  primrose = 0xedd675
const height = 4.15
function splinter(m) {
  sweep(
    m,
    [
      [-1.51, 0.724, -0.196, 0.009, 0.019],
      [-1.279, 0.513, -0.155, 0.036, 0.132],
      [-0.91, 0.26, -0.072, 0.063, 0.242],
      [-0.537, 0.117, -0.019, 0.084, 0.332],
      [-0.192, 0.034, 0, 0.089, 0.321],
      [0.182, -0.006, 0, 0.118, 0.301],
      [0.794, 0.032, -0.073, 0.157, 0.33],
      [1.504, 0.207, -0.366, 0.21, 0.425],
      [2.203, 0.656, -0.763, 0.248, 0.574],
      [2.918, 1.093, -1.261, 0.232, 0.559],
      [3.41, 1.079, -1.701, 0.027, 0.032],
    ],
    (x, y, z) =>
      color(0xefe6ce).multiplyScalar(0.92 + 0.048 * Math.cos(9 * x - 3 * y) + 0.033 * Math.sin(42 * z)),
    26
  )
  for (const x of [0.76, 1.113, 1.525]) {
    const y = x < 1 ? 0.034 : 0.214
    m.curl(
      [
        [x - 0.221, y, 0.191],
        [x, y + 0.071, 0.229],
        [x + 0.063, y + 0.139, 0.147],
        [x + 0.093, y + 0.173, 0.083],
      ],
      [0.004, 0.014, 0.011, 0.002],
      0x8c7355,
      11,
      5
    )
  }
}

function feet(m) {
  for (const d of [-1, 1]) {
    const z = d * 0.235,
      x = 0.144 + 0.081 * d
    // Overlap the thorax at the proximal end. Nothing below this point
    // is part of the moving breast, so the claws cannot drift.
    sweep(
      m,
      [
        [-0.212, -0.818, z, 0.056],
        [-0.314, -0.661, z, 0.043],
        [-0.343, -0.472, z, 0.033],
        [-0.228, -0.377, z, 0.029],
        [x, -0.098, z, 0.028],
        [x, -0.061, z, 0.022],
      ],
      slate,
      13
    )
    for (let j = 0; j < 3; j++) {
      const x0 = x + j * 0.063
      m.curl(
        [
          [x, -0.097, z],
          [x0, -0.068, z * 1.35],
          [x0 - 0.081, 0.043, z * 1.44],
          [x0 - 0.182, 0.111, z * 1.177],
          [x0 - 0.276, 0.103, z * 0.83],
        ],
        [0.023, 0.027, 0.023, 0.015, 0.002],
        coal,
        16,
        7
      )
    }
    m.curl(
      [
        [x, -0.085, z],
        [x + 0.093, -0.076, z * 0.76],
        [x + 0.278, -0.042, z * 0.57],
      ],
      [0.024, 0.018, 0.003],
      slate,
      12,
      6
    )
  }
}

function head(m) {
  const start = m.shapes.length
  // One closed skull beneath both cheek disks. All the plumage follows
  // the same joint, including the rim at which the moving neck ends.
  m.oval([1.424, -0.905, 0], [0.474, 0.498, 0.442], coal, [0, 0, -0.171], 35)
  sweep(
    m,
    [
      [1.641, -0.688, 0, 0.118, 0.13],
      [1.684, -0.554, 0, 0.113, 0.109],
      [1.691, -0.413, 0, 0.081, 0.073],
      [1.706, -0.219, 0, 0.008, 0.004],
    ],
    0x1a2522,
    18
  )
  for (const side of [-1, 1]) {
    const p = (x, y, z) => [x, y, z * side]
    m.curl(
      [p(1.748, -0.682, 0.061), p(1.715, -0.47, 0.052), p(1.705, -0.241, 0.001)],
      [0.024, 0.012, 0.002],
      slate,
      10,
      6
    )
    // Paint the cheek directly on the ellipsoid. A tapered fan of pale
    // down follows the increasing curvature toward the lower edge.
    for (let j = 0; j < 25; j++) {
      const q = j / 24
      const strip = (v, t) => {
        const x = -0.391 + 0.582 * v - 0.135 * v * t + 0.057 * t,
          y = 0.189 - 0.611 * t
        const u = 0.985 * x - 0.17 * y,
          r = 0.17 * x + 0.985 * y
        const z = 0.442 * Math.sqrt(Math.max(0.006, 1 - (u / 0.474) ** 2 - (r / 0.498) ** 2)) + 0.006
        return p(1.424 + x, -0.905 + y, z)
      }
      const t = 0.093 + 0.123 * Math.abs(q - 0.51)
      m.curl(
        [strip(q, t), strip(q, 0.39), strip(q, 0.662), strip(q, 0.846 + 0.086 * Math.cos(3.4 * q - 1.7))],
        [0.006, 0.028, 0.021, 0.003],
        j % 4 ? ivory : 0xdcd6bc,
        11,
        6
      )
    }
  }
  assign(m, start, 3)
  const eyes = m.shapes.length
  for (const d of [-1, 1]) {
    m.oval([1.664, -0.815, 0.362 * d], [0.069, 0.073, 0.044], 0x9a8450, [], 19)
    m.oval([1.666, -0.815, 0.381 * d], [0.061, 0.064, 0.041], 0x0d1417, [], 17)
    m.oval([1.667, -0.796, 0.42 * d], [0.016, 0.017, 0.009], ivory, [], 11)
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
      [0.976, -1.173, 0.266 * d, 0.055],
      [0.78, -1.228, 0.397 * d, 0.176, 0.12],
      [0.531, -1.376, 0.46 * d, 0.273, 0.175],
      [0.111, -1.429, 0.475 * d, 0.253, 0.163],
      [-0.293, -1.417, 0.426 * d, 0.203, 0.133],
      [-0.827, -1.328, 0.326 * d, 0.123, 0.084],
      [-1.441, -1.146, 0.185 * d, 0.021, 0.016],
    ],
    0x34586a,
    22
  )
  for (let j = 0; j < 10; j++) {
    const q = j / 9,
      y = -1.115 - 0.483 * q,
      z = 0.453 + 0.159 * Math.sin(q * 2.93 + 0.043)
    const tip = -1.511 + 0.641 * q
    const spine = [
      P(0.534, y, z),
      P(0.133, y - 0.041, z + 0.046),
      P(-0.413, y + 0.016, z - 0.047),
      P(tip + 0.261, -1.156 - 0.321 * q, 0.339),
      P(tip, -1.151 - 0.263 * q, 0.272),
    ]
    m.curl(spine, [0.036, 0.061, 0.061, 0.041, 0.004], j % 3 === 0 ? 0x354955 : 0x263b46, 21, 8)
    const highlight = spine.map(([x, y, z], i) => [x, y, z + d * [0.028, 0.058, 0.059, 0.036, 0.002][i]])
    m.curl(highlight, [0.004, 0.013, 0.012, 0.006, 0.001], j % 4 === 0 ? cream : 0x86979a, 21, 5)
  }
  for (let j = 0; j < 16; j++) {
    const q = j / 15,
      y = -1.071 - q * 0.513,
      z = 0.408 + 0.176 * Math.sin(q * 2.736 + 0.21)
    m.curl(
      [
        P(1.021, y + 0.142, z - 0.226),
        P(0.717, y + 0.091, z - 0.018),
        P(0.38 - 0.281 * q, y - 0.003, z + 0.053),
        P(0.214 - 0.371 * q, y - 0.016, z + 0.065),
      ],
      [0.031, 0.063, 0.05, 0.004],
      j % 4 ? 0x416a79 : 0x548698,
      16,
      7
    )
  }
  m.curl(
    [P(0.471, -1.119, 0.536), P(0.23, -1.295, 0.669), P(-0.035, -1.533, 0.602), P(-0.193, -1.618, 0.451)],
    [0.009, 0.023, 0.023, 0.005],
    0xdcd2a1,
    18,
    6
  )
  for (const g of m.shapes.slice(start))
    bind(g, d < 0 ? 4 : 5, d < 0 ? 7 : 8, (x) => T.MathUtils.smoothstep(-x, -0.22, 0.614))
}
function hang(actor, t, eye) {
  const { b, id, phase } = actor
  const balance = 0.046 * Math.sin(t * 1.86 + phase) + 0.033 * drift(t, id, 12, 2.73)
  const gaze = 0.87 * drift(t, id, 1, 1.776, 0.26) + 0.84 * alert(actor, t, eye)
  const turn = pulse((t + phase) % 6.8, 0.936, 1.498, 2.215, 2.628)
  const shake = pulse((t + phase) % 5.5, 2.604, 2.942, 3.478, 4.096)
  pivot(b[1], b[0], [-0.216, -0.63, 0], balance, 0, 0.61 * balance, 0, 0.012 * Math.sin(3 * t), 0)
  pivot(b[2], b[1], [0.745, -0.912, 0], 0.047 * gaze, 0.152 * gaze, 0.138 * turn)
  pivot(b[3], b[2], [1.214, -0.932, 0], 0.171 * gaze, 0.241 * gaze, -0.323 * turn + 0.087 * gaze)
  const shut = blink(t, id)
  b[6]
    .makeScale(1, 1 - 0.91 * shut, 1)
    .setPosition(0, -0.815 * 0.91 * shut, 0)
    .premultiply(b[3])
  for (const d of [-1, 1]) {
    const root = d < 0 ? 4 : 5,
      beat = t * 12.84 + d * 0.18
    const open = 0.036 + 0.024 * Math.sin(2.496 * t + phase) + shake * (0.146 + 0.095 * Math.sin(beat))
    pivot(b[root], b[1], [0.822, -1.125, d * 0.306], -d * 0.44 * open, d * open, 0.336 * open)
    pivot(
      b[d < 0 ? 7 : 8],
      b[root],
      [0.07, -1.39, d * 0.432],
      0,
      d * (0.071 * shake * Math.sin(beat - 0.914) + 0.253 * open),
      0.25 * open
    )
  }
}
export function tit(w) {
  const m = new Model(w, 831, 707, 'Синица у скорлупы')
  const stem = new Model(w, 831, 707, 'Осколок над синицей')
  splinter(stem)
  stem.place(1, 0, 0, height)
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
    (x, y, z) =>
      color(primrose)
        .lerp(color(0xe5dfaf), 0.5 * Math.sin(8 * z + 3 * x) ** 2)
        .multiplyScalar(0.94 + 0.068 * Math.cos(x * 29 - y * 38 + 19 * z)),
    31
  )
  for (let j = -3; j <= 3; j++) {
    const z = 0.084 * j
    m.curl(
      [
        [-0.766, -1.053, z],
        [-1.457, -0.993, z],
        [-2.37, -0.858 - 0.015 * j, z],
        [-2.867 + 0.062 * Math.abs(j), -0.781, z],
      ],
      [0.083, 0.098, 0.103, 0.019],
      j % 2 ? slate : coal,
      19,
      9
    )
  }
  m.curl(
    [
      [-0.33, -0.641, 0],
      [0.448, -0.567, 0],
      [1.064, -0.565, 0],
      [1.329, -0.823, 0],
    ],
    [0.011, 0.092, 0.114, 0.079],
    coal,
    22,
    8
  )
  for (const g of m.shapes.slice(start)) bind(g, 1, 2, (x) => T.MathUtils.smoothstep(x, 0.674, 1.292))
  for (const d of [-1, 1]) wing(m, d)
  head(m)
  animateModel(m, hang, { beast: { kind: 'bird', reach: 1.66, eye: -0.815 } })
  return m.place(1, 0, 1.04, height)
}
