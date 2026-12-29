import { Model } from './art.js'
import { moonFigures } from './moonFigures.js'
import { X, Z } from './map.js'
import { rings, sweep, surfaceSampler } from './sculpt.js'
import { clamp, color, fb, TAU } from '../paint.js'
import { sceneRandom } from './identity.js'
import { cueOffset } from './events.js'

const sin = Math.sin,
  cos = Math.cos
const chalk = 0xf9ebc9,
  wine = 0x843432,
  night = 0x183149,
  silver = 0xcacbb5,
  brass = 0xc39652,
  bark = 0x4c412b

// The two portals face the tributary at u=1046. The ground rises towards
// the back of the panel. Let the vault rise with it, keeping the bed open.
function channel(m) {
  const w = m.world
  // z, half-width, crown of arch, spring line, tint
  const paths = [
    [-3.12, 1.02, 3.19, 2.46, 0.56],
    [-2.96, 0.94, 3.11, 2.38, 0.33],
    [-2.56, 0.96, 3.06, 2.36, 0.21],
    [-1.5, 1.11, 2.97, 2.24, 0.14],
    [0, 1.2, 2.83, 2.08, 0.1],
    [1.6, 1.15, 2.6, 1.9, 0.12],
    [2.73, 0.94, 2.35, 1.76, 0.2],
    [3.05, 0.89, 2.34, 1.74, 0.3],
    [3.21, 0.91, 2.38, 1.75, 0.46],
    [3.24, 0.99, 2.47, 1.79, 0.66],
    [3.17, 1.29, 2.88, 1.97, 0.52],
    [2.87, 2.09, 3.9, 2.31, 0.65],
    [2.21, 2.97, 4.92, 2.63, 0.53],
    [1.48, 3.71, 5.5, 2.7, 0.55],
    [0.2, 3.92, 5.78, 2.9, 0.63],
    [-1.44, 3.71, 5.78, 3, 0.63],
    [-2.68, 2.6, 4.93, 3.1, 0.69],
    [-3.02, 1.73, 3.99, 2.65, 0.6],
    [-3.17, 1.19, 3.38, 2.51, 0.79],
  ]
  paths.push(paths[0])
  const n = w.cpu ? 32 : 64
  rings(
    m,
    paths.length,
    n,
    (j, a) => {
      const [z, r, h, k] = paths[j]
      const t = a > Math.PI ? a - TAU : a
      const bottom = Math.max(0, (Math.abs(t) * 2) / Math.PI - 1)
      const side = bottom ? Math.sign(t) * Math.min(1, 4 - 4 * bottom) : sin(t)
      const y = bottom ? k - (k + 1) * Math.min(1, (bottom * 4) / 3) : k + (h - k) * cos(t)
      const lobe = 0.042 * cos(7 * t + z) * cos(2 * t)
      return [-1 + side * (r + lobe), y + lobe, z]
    },
    (x, y, z, i) =>
      shade(
        0x471522,
        0xeea394,
        paths[Math.floor(i / n)][4] - 0.2 * clamp((y - 1.3) / 1.3) + 0.125 * fb(3 * x + z, 1.1 * y)
      )
  )
  // The bases of the outer piers and the two jambs each have their own colliders.
  for (const [x, z, r] of [
    [-2.93, 2.35, 1.29],
    [-3.67, 0.76, 1.79],
    [-3.41, -0.91, 1.64],
    [-2.68, -2.28, 0.99],
    [-5.43, 0.68, 1.47],
    [-5.12, -0.57, 0.75],
    [1, 2.29, 1.27],
    [1.88, 2.78, 1.37],
    [1.67, 0.28, 1.81],
    [1.4, -1.68, 1.54],
    [0.58, -2.53, 0.73],
    [3.43, 0.02, 1.51],
    [3, 1.54, 0.56],
  ])
    w.block(X(1059) + x, Z(185) + z, r)
}

function shade(low, high, t) {
  return color(low).lerp(color(high), clamp(t))
}

function striae(dark, light) {
  return (x, y, z) =>
    shade(
      dark,
      light,
      0.58 +
        0.17 * sin(4 * x - 2 * z + 0.7 * y) +
        0.2 * fb(5 * x + 3 * z, y * 1.28) +
        0.12 * sin(11 * z - 7 * x + y)
    )
}
const rose = striae(0x7d2639, 0xf4baaa),
  azure = striae(0x112d4e, 0x4d88a1),
  pearl = striae(0x42546a, 0xf4dc9c)

// Fluted sections of a growing shell. A slight drift of the central
// axis and changes of depth continue around the shoulders on the back.
function lobe(m, rows, dye, amount = 0.037) {
  return rings(
    m,
    rows.length,
    m.world.cpu ? 20 : 38,
    (j, t) => {
      const [x, y, z, r, d = r] = rows[j]
      const k = 1 + amount * (sin(5 * t + y * 0.67) + 0.54 * cos(9 * t - 0.49 * y))
      return [x + r * k * sin(t), y, z + d * k * cos(t)]
    },
    dye
  )
}

// Concentric sections pass around the lip into a shadowed chamber. Its
// little inner opening is displaced upwards, as in the oval on the right.
function niche(m, x, y, z, rx, ry, depth) {
  const n = m.world.cpu ? 24 : 44
  const shellRows = [
    [0, -1.29, 0, 0.41],
    [1.61, -1.23, 0, 0.41],
    [1.77, -1, 0, 0.46],
    [1.65, -0.58, 0.065, 0.58],
    [1.38, -0.21, 0.14, 0.91],
    [1.13, -0.045, 0.07, 0.99],
    [1.025, 0, 0.015, 0.89],
    [1, 0, 0, 0.32],
    [0.99, -0.05, 0, 0.05],
    [1, -0.23, 0, 0.17],
    [0.94, -0.46, 0.02, 0.28],
    [0.76, -0.62, 0.11, 0.41],
    [0.54, -0.65, 0.32, 0.26],
    [0.43, -0.63, 0.438, 0.105],
    [0.411, -0.65, 0.438, 0.032],
    [0.397, -0.78, 0.438, 0.01],
    [0, -0.81, 0.48, 0],
  ]
  rings(
    m,
    shellRows.length,
    n,
    (j, t) => {
      const [r, d, h] = shellRows[j]
      return [x - rx * r * sin(t), y + ry * (r * cos(t) + h), z + depth * d + 0.12 * rx * sin(t)]
    },
    (x, y, z, i) =>
      shade(0x411c1a, 0xf1b9a5, shellRows[Math.floor(i / n)][3] + 0.085 * fb(x * 3, y * 2 + z))
  )
}

function rosette(m, x, y, z, r) {
  const plate = m.oval([x, y, z], [r, r, r * 0.68], striae(0x483938, 0x97947b), [], 24)
  const face = surfaceSampler(plate, y - r, y + r)
  m.ring([x, y, z + 0.018], r, 0.031, brass, [0, 0, 0], 22)
  for (let i = 0; i < 17; i++) {
    const a = 2.4 * i,
      s = Math.sqrt(i / 20),
      size = r * (0.185 - 0.085 * s)
    const u = x + r * s * sin(a),
      v = y + r * s * cos(a)
    m.oval([u, v, face(u, v, z)], [size, size, size * 0.89], i % 3 ? chalk : silver, [], 7)
  }
}

function banks(m) {
  channel(m)
  // The oval sits in front of the sloping bank, with the lower lip
  // clear of the earth. A second turret carries the mast on the left.
  niche(m, 1.88, 2.02, 4.02, 0.78, 1.49, 1.68)
  for (const [x, z, r, h] of [
    [-5.4, 0.65, 1.46, 4.2],
    [3.52, 0.08, 1.42, 4.03],
  ]) {
    lobe(
      m,
      [
        [x, -0.92, z, 0],
        [x, -0.8, z, r],
        [x, 1.2, z, r],
        [x, 2.38, z, r * 0.93],
        [x, 3.29, z, r * 0.83],
        [x, h, z, r * 0.68],
        [x, h + 0.43, z, 0],
      ],
      rose,
      0.074
    )
  }
  const pier = lobe(
    m,
    [
      [-2.98, -0.9, 2.55, 0],
      [-2.98, -0.73, 2.55, 1.09],
      [-2.95, 0.38, 2.55, 1.17],
      [-2.99, 2.11, 2.53, 1.08],
      [-2.97, 3.05, 2.49, 1.02],
      [-3.13, 4.42, 2.4, 0.72],
      [-3.09, 5.44, 2.35, 0.73],
      [-3.18, 6.22, 2.35, 0.5],
      [-3.19, 6.61, 2.31, 0.23],
      [-3.17, 6.72, 2.3, 0],
    ],
    striae(0xb75a56, 0xffcdb4),
    0.064
  )
  const edge = surfaceSampler(pier, 0.4, 6.5)
  for (const [x, y, r] of [
    [-3.12, 0.88, 0.36],
    [-2.72, 2.17, 0.57],
    [-3.24, 3.75, 0.31],
    [-2.84, 4.86, 0.27],
  ]) {
    const pts = [-1, 0, 1].map((t) => [x + 0.037 * t, y + r * t, edge(x + 0.037 * t, y + r * t)])
    tendril(m, pts, [0.001, 0.032, 0.002], chalk)
  }
  lobe(
    m,
    [
      [-4.13, 1, 0, 0.65],
      [-4.48, 3.2, 0, 1.51],
      [-4.42, 5.6, 0, 1.45],
      [-4.36, 6.56, 0, 1.26],
      [-4.28, 7.2, 0, 1.06],
      [-4.27, 7.95, 0, 0.67],
      [-4.27, 8, 0, 0],
    ],
    rose
  )
  niche(m, -4.86, 6.52, 1.91, 0.252, 0.39, 1.04)
  m.curl(
    [
      [-4.88, 6.53, 1.72],
      [-5.92, 6.46, 2],
      [-6.36, 6.24, 2.14],
      [-6.62, 5.89, 2.24],
    ],
    [0.064, 0.095, 0.046, 0.008],
    silver
  )
  // Overhanging ledges at the gate and at the foot of the great horn.
  lobe(
    m,
    [
      [-1.13, 2.91, 2, 0],
      [-1.13, 2.89, 2, 1.37, 1.56],
      [-1.26, 3.02, 2, 1.46, 1.71],
      [-1.28, 3.37, 2, 1.25, 1.5],
      [-1.4, 4.27, 2, 0.93, 1.27],
      [-1.4, 4.4, 2, 0],
    ],
    rose
  )
  rosette(m, -0.53, 3.78, 3.22, 0.38)
  lobe(
    m,
    [
      [0.7, 4.09, 0, 1.67],
      [0.76, 4.79, 0, 2.04],
      [0.76, 5.19, 0, 2.2],
      [0.77, 5.3, 0, 2.36],
      [0.77, 5.385, 0, 2.35],
      [0.77, 5.54, 0, 2.18],
      [0.78, 5.9, 0, 1.92],
      [0.82, 5.97, 0, 0],
    ],
    rose,
    0.018
  )
  m.ring([0.77, 5.34, 0], 2.34, 0.036, chalk)
  rosette(m, 1.78, 5.606, 1.957, 0.35)
}

function tendril(m, points, radii, dye = silver) {
  m.curl(points, radii, dye, points.length * 4, 8)
}

function centre(m) {
  // A white crescent grows out of the pink mass. Draw the two horns
  // separately to preserve the cleft under the fruit and the long beak.
  const crescent = sweep(
    m,
    [
      [1.48, 5.58, 0.24, 0],
      [0.46, 5.98, 0.26, 0.89, 1.29],
      [-0.91, 6.4, 0.19, 1.42, 1.75],
      [-1.25, 7.16, 0.16, 1.81, 1.85],
      [-1.18, 8.15, 0.12, 2.04, 1.83],
      [-1.08, 9.13, 0.09, 1.86, 1.68],
      [-0.61, 9.78, 0.02, 0.97, 1.31],
      [-0.19, 10.21, 0, 0.14, 0.36],
      [-0.14, 10.31, 0, 0],
    ],
    (x, y, z) => shade(0x8b2837, 0xffefd1, 0.43 + x * 0.17 + 0.28 * z + 0.19 * fb(x * 4, z + y)),
    m.world.cpu ? 24 : 48
  )
  const skin = surfaceSampler(crescent, 6, 10)
  const thread = (path) =>
    m.curl(
      path.map(([x, y]) => [x, y, skin(x, y)]),
      path.map((_, i) => (i === 0 ? 0.004 : 0.012)),
      0xe5bf73,
      3 * path.length,
      6
    )
  thread([
    [-1.91, 9.17],
    [-1.53, 8.91],
    [-1.28, 8.48],
    [-1.57, 7.96],
    [-1.36, 7.63],
    [-1.4, 7.19],
    [-0.93, 7.03],
    [-0.48, 6.52],
  ])
  thread([
    [-1.84, 7.36],
    [-1.4, 7.19],
    [-1.14, 7.49],
    [-0.91, 7.57],
  ])
  thread([
    [-1.28, 8.48],
    [-0.92, 8.64],
    [-0.47, 9.21],
    [-0.52, 9.58],
  ])
  m.rod([-0.37, 10.24, 0.47], [-0.21, 8.59, 1.78], 0.227, 0.003, wine, 14)
  sweep(
    m,
    [
      [-0.98, 7.73, 0.87, 0.63, 0.67],
      [-0.29, 7.9, 1.33, 0.53, 0.57],
      [1.45, 8.27, 1.16, 0.38, 0.41],
      [2.92, 8.85, 0.97, 0.24, 0.25],
      [3.93, 9.37, 0.86, 0.097, 0.13],
      [4.46, 9.8, 0.84, 0],
    ],
    striae(0x711729, 0xdb8777),
    m.world.cpu ? 13 : 24
  )
  // Inward curl, thorn and pale threads along the outermost edge.
  tendril(
    m,
    [
      [4.32, 9.68, 0.84],
      [3.82, 9.55, 0.98],
      [3.19, 9.65, 1],
      [2.75, 10.04, 0.842],
      [2.8, 10.51, 0.704],
    ],
    [0.024, 0.04, 0.036, 0.06, 0.002],
    wine
  )
  tendril(
    m,
    [
      [-0.55, 5.75, 1.36],
      [-0.56, 5.65, 2.09],
      [0.36, 5.16, 2.59],
      [0.62, 4.84, 2.68],
      [0.47, 4.21, 2.76],
      [-0.62, 4.03, 2.9],
      [-1.17, 4.37, 3.04],
      [-0.89, 4.7, 3.07],
      [-0.76, 4.51, 3.08],
    ],
    [0.086, 0.081, 0.042, 0.031, 0.028, 0.019, 0.06, 0.025, 0.006]
  )
  tendril(
    m,
    [
      [0.47, 4.21, 2.76],
      [0.92, 4.01, 2.82],
      [1.18, 3.57, 2.85],
      [0.81, 3.43, 2.86],
      [0.71, 3.69, 2.87],
      [0.86, 3.78, 2.88],
    ],
    [0.023, 0.028, 0.03, 0.047, 0.025, 0.002]
  )
}

function spurs(m) {
  const n = m.world.cpu ? 14 : 28
  const needle = sweep(
    m,
    [
      [-2.98, 2.65, 1.12, 0.1],
      [-3.97, 3.56, 1.27, 0.84, 1.04],
      [-5.33, 4.64, 1.59, 0.87, 0.92],
      [-6.4, 5.65, 1.86, 0.54, 0.6],
      [-7.61, 6.9, 1.88, 0.23, 0.29],
      [-8.71, 8.06, 1.75, 0.017],
    ],
    azure,
    n
  )
  tendril(
    m,
    [
      [-3.46, 3.32, 1.83],
      [-4.95, 4.63, 2.38],
      [-6.17, 5.77, 2.39],
      [-7.38, 6.75, 2.16],
      [-8.64, 7.98, 1.78],
    ],
    [0.066, 0.033, 0.026, 0.017, 0.003],
    night
  )
  const facing = surfaceSampler(needle, 3, 6)
  for (let i = 0; i < 9; i++) {
    const t = i * 0.13,
      x = -4.01 - t * 1.69,
      y = 3.93 + t * 1.51
    m.oval([x, y, facing(x, y)], [0.036, 0.055, 0.04], chalk, [0, 0, 0.87], 7)
  }
  // Two cold metal hooks coil around the left spine.
  tendril(
    m,
    [
      [-5.53, 4.39, 2.29],
      [-6.51, 4.07, 2.46],
      [-7.06, 4.33, 2.15],
      [-7.24, 4.96, 1.97],
      [-7.83, 5.13, 1.92],
    ],
    [0.047, 0.102, 0.078, 0.04, 0.002],
    night
  )
  tendril(
    m,
    [
      [-5.57, 4.43, 2.18],
      [-5.45, 5, 2.57],
      [-5.81, 5.36, 2.51],
    ],
    [0.067, 0.036, 0.002]
  )
  tendril(
    m,
    [
      [-5.92, 5.82, 2.42],
      [-7.3, 5.39, 2.53],
      [-8.23, 5.79, 2.26],
      [-8.47, 6.92, 1.31],
      [-7.46, 7.72, 1.08],
      [-6.54, 7.42, 1.13],
      [-6.35, 6.95, 1.1],
    ],
    [0.083, 0.097, 0.036, 0.042, 0.069, 0.047, 0.002],
    striae(0x302539, 0xaaa391)
  )
  // The right lance has a fleshy blue heart nested inside separated,
  // serrated dark sepals. The central vein continues into the large orb.
  sweep(
    m,
    [
      [3.35, 2.64, 0, 0.31],
      [3.74, 3.56, 0, 1.03, 1.07],
      [4.04, 4.55, 0, 0.98],
      [4.29, 5.44, 0.11, 0.79],
      [4.86, 6.97, 0.18, 0.55],
      [5.4, 8.38, 0.23, 0.25],
      [5.91, 9.62, 0.25, 0.097],
      [6.31, 11.23, 0.29, 0],
    ],
    azure,
    n
  )
  m.oval([4.21, 6.03, 0.65], [0.77, 1.34, 0.8], striae(0x153957, 0x6f9cb3), [0, 0, -0.33], n)
  for (const [x, y, z, flare] of [
    [3.24, 7.51, -0.48, -1],
    [4.61, 9.03, -0.51, -1],
    [5.56, 8.04, -0.54, 1],
    [5.43, 6.37, 0.68, 1],
    [4.48, 7.85, -1.02, -1],
  ]) {
    const base = [3.74 + 0.44 * flare, 3.16, z * 0.43]
    const path = [
      base,
      [base[0] + flare * 0.49, 4.51, z + 0.35],
      [x - 0.41, y - 0.98, z + 0.52],
      [x, y, z + 0.6],
    ]
    sweep(
      m,
      path.map(([u, v, d], i) => [u, v, d, [0.54, 0.48, 0.26, 0][i], [0.52, 0.29, 0.17, 0][i]]),
      striae(0x101d32, 0x305773),
      n
    )
    const edge = path.map(([u, v, d], i) => [
      u - [0.39, 0.42, 0.24, 0][i],
      v,
      d + [0.36, 0.12, 0.065, 0][i],
    ])
    tendril(m, edge, [0.054, 0.041, 0.023, 0.004], silver)
    for (const j of [1, 2]) {
      const [a, b, c] = edge[j]
      m.rod([a, b, c], [a - 0.145, b + 0.13, c], 0.056, 0.002, chalk, 6)
    }
    const r = y > 7 ? 0.34 : 0.22
    m.oval([x, y + r * 0.8, z + 0.6], [r, r * 1.09, r], striae(0xac663a, 0xffedb3), [], 13)
    m.ring([x, y, z + 0.6], r * 0.61, 0.026, wine, undefined, 16)
  }
  m.oval([6.19, 10.99, 0.04], [0.91, 0.88, 0.85], striae(0xc09a6c, 0xfff4cf), [], 22)
  m.ring([6.19, 10.16, 0.04], 0.29, 0.05, wine)
  m.oval([6.41, 11.88, 0.04], [0.064, 0.072, 0.071], wine, [], 9)
  tendril(
    m,
    [
      [4.08, 5.01, 1.2],
      [4.41, 6.08, 1.43],
      [4.33, 6.84, 1.31],
      [4.8, 7.35, 0.73],
      [5.14, 8.15, 0.55],
      [5.71, 9.21, 0.35],
    ],
    [0.017, 0.02, 0.018, 0.024, 0.012, 0.003],
    brass
  )
  tendril(
    m,
    [
      [4.4, 6.04, 1.43],
      [4.03, 6.19, 1.45],
      [3.66, 6.16, 0.88],
    ],
    [0.02, 0.015, 0.003],
    brass
  )
}

// The teal fissures wrap the seed, including the underside. The open
// end folds back on itself around the root of the tree.
function seed(m) {
  const sections = [
    [-3.51, 0],
    [-3.39, 0.22],
    [-3.11, 0.46],
    [-2.82, 0.68],
    [-2.43, 0.84],
    [-1.97, 0.98],
    [-1.38, 1.05],
    [-0.79, 1.08],
    [-0.26, 1.05],
    [0.18, 0.98],
    [0.85, 0.86],
    [1.31, 0.75],
    [1.7, 0.65],
    [2.04, 0.54],
    [2.17, 0.48],
    [1.93, 0.41],
    [1.37, 0.48],
    [1.01, 0],
  ]
  const n = m.world.cpu ? 24 : 48
  const skin = (j, t, d = 0) => {
    const [x, r] = sections[j],
      w = r * (1 + 0.023 * sin(5 * t + x))
    return [x + 0.075 * w * sin(3 * t + x), 10.98 - (w + d) * sin(t), 1.42 * (w + d) * cos(t)]
  }
  rings(
    m,
    sections.length,
    n,
    (j, t) => skin(j, t),
    (x, y, z, i) => {
      const row = Math.floor(i / n)
      return row >= 15
        ? shade(0x29201c, 0x7e552d, 0.41 + fb(x + y, z))
        : shade(0x674c36, 0xffedb8, 0.61 + 0.37 * (y - 10.98) + 0.18 * fb(3 * x, y + z))
    }
  )
  for (let k = 0; k < 7; k++) {
    const seam = Array.from({ length: 13 }, (_, i) => (k * TAU) / 7 + 0.21 * cos(2.12 * i + 0.6 * k))
    const line = seam.map((angle, i) => skin(i + 1, angle, 0.01))
    m.curl(
      line,
      seam.map((_, i) => 0.013 + 0.028 * (i % 3 === 1)),
      0x357586,
      38,
      6
    )
    for (let j = 2 + (k % 2); j < 12; j += 4) {
      const a = seam[j - 1]
      tendril(
        m,
        [skin(j, a, 0.006), skin(j + 1, a + 0.41, 0.014), skin(j, a + 0.81, 0.005)],
        [0.034, 0.014, 0.003],
        0x357586
      )
    }
  }
}

function canopy(m, x, y, z, r, random) {
  // Compact outer tufts grow from the same centre as the folded core.
  const olive = (a, b, c) =>
    shade(0x313019, 0xc7bd56, 0.31 + (0.42 * (b - y)) / r + 0.55 * fb(6 * a, 4 * c + b))
  const width = (t, a) => r * cos(a) * (1 + 0.091 * cos(6 * t + a) + 0.061 * cos(9 * t - a))
  const foliage = rings(
    m,
    12,
    m.world.cpu ? 24 : 36,
    (j, t) => {
      const a = (j / 11 - 0.5) * Math.PI
      const d = width(t, a)
      return [x + d * sin(t), y + r * sin(a), z + d * cos(t)]
    },
    olive
  )
  m.wash(foliage, [1050, 81, 22, 14], 0.53)
  const count = m.world.cpu ? 23 : 59
  for (let i = 0; i < count; i++) {
    const a = i * 2.4,
      h = (2 * (i + 0.5)) / count - 1,
      d = 0.96 * width(a, Math.asin(h))
    const tuft = m.oval(
      [x + d * sin(a), y + r * h * 0.96, z + d * cos(a)],
      [0.194 * r, 0.285 * r, 0.19 * r],
      olive,
      [0.22, a, random(-0.66, 0.66)],
      7
    )
    m.wash(tuft, [1057 + 7 * cos(a), 83 + 4 * h, 6, 5], 0.61)
  }
}

function tree(w) {
  const m = new Model(w, 1059, 185, 'Деревце над чашей')
  const r = sceneRandom('rivers/moon-tree', w.cpu)
  tendril(
    m,
    [
      [-0.32, -0.1, 0],
      [0.31, 0.27, 0],
      [0.59, 0.98, 0.01],
      [0.39, 1.68, 0.02],
      [0.73, 2.64, 0.06],
    ],
    [0.19, 0.17, 0.112, 0.07, 0.022],
    bark
  )
  for (const [x, y, z, size] of [
    [0.16, 2.09, 0, 0.94],
    [1.54, 2.68, -0.16, 1.01],
    [0.94, 1.96, 0.55, 0.93],
    [0.85, 2.72, -0.69, 0.87],
  ]) {
    tendril(
      m,
      [
        [0.51, 0.76, 0],
        [0.58 + 0.34 * x, 1.3, z * 0.45],
        [x, y, z],
      ],
      [0.082, 0.067, 0.01],
      bark
    )
    canopy(m, x, y, z, size, r)
  }
  const o = m.place(1, 0, 0, 11.31)
  o.position.x += 1.67
  const cue = [16.8, 4.35]
  o.userData.foley = {
    key: 'rivers/moon-tree',
    profile: ['brush', 9, 0.099, cue[0], 1.18],
    cue,
    point: [0.84, 2.35, 0.19],
  }
  w.animate.push((t) => {
    const dt = cueOffset(t, cue)
    const gust = sin(Math.PI * clamp(dt / 1.7)) ** 2
    o.rotation.z = 0.008 * sin((t * TAU) / cue[0]) + gust * (0.061 + 0.023 * sin(9 * dt))
  })
}

function mast(m) {
  m.lathe(
    [-4.27, 7.8, 0],
    [
      [0, -0.25],
      [0.52, -0.15],
      [1.08, 0.085],
      [1.11, 0.14],
      [1.07, 0.18],
      [0.77, 0.12],
      [0, 0.08],
    ],
    rose
  )
  m.rod([-4.27, 7.89, 0], [-4.27, 12.46, 0], 0.39, 0.173, pearl, 22)
  m.oval([-4.27, 12.42, 0], [0.46, 0.46, 0.46], pearl, [], 18)
  m.rod([-4.27, 12.71, 0], [-4.21, 17.4, 0], 0.159, 0.029, pearl, 14)
  m.oval([-4.21, 17.43, 0], [0.111, 0.122, 0.102], pearl, [], 10)
  for (let j = 0; j < 10; j++)
    m.oval([-4.152 - j * 0.006, 13.28 + j * 0.38, 0.063 - 0.004 * j], [0.034, 0.051, 0.039], wine, [], 7)
  tendril(
    m,
    [
      [-4.48, 8.02, 0.11],
      [-4.26, 8.96, 0.32],
      [-4.07, 9.5, 0.25],
      [-4.39, 9.9, 0.26],
      [-4.46, 10.45, 0.17],
    ],
    [0.023, 0.031, 0.018, 0.016, 0.003],
    brass
  )
  // The red sickle touches the slender mast at its widest point.
  const moon = Array.from({ length: 23 }, (_, i) => {
    const a = Math.PI * (i / 22 - 0.5),
      r = cos(a)
    return [-6.47 + 2.13 * r, 15.49 + 2.62 * sin(a), -0.022, 0.105 * r, 0.135 * r]
  })
  sweep(m, moon, striae(0x92342b, 0xf29761), m.world.cpu ? 7 : 13)
  const r = sceneRandom('rivers/moon-twigs', m.world.cpu)
  tendril(
    m,
    [
      [-4.54, 7.9, 0],
      [-4.99, 8.96, 0.07],
      [-6.13, 9.97, 0.07],
      [-6.91, 11.23, 0.08],
    ],
    [0.072, 0.05, 0.032, 0.016],
    bark
  )
  tendril(
    m,
    [
      [-4.59, 8.01, 0.02],
      [-5.47, 9.41, 0.09],
      [-6.37, 9.94, 0.13],
      [-7.42, 9.81, 0.05],
    ],
    [0.049, 0.04, 0.029, 0.007],
    bark
  )
  tendril(
    m,
    [
      [-4.62, 8.05, 0.02],
      [-5.31, 8.55, 0.09],
      [-6.2, 8.48, 0.08],
      [-6.41, 7.99, 0.06],
    ],
    [0.038, 0.026, 0.021, 0.002],
    bark
  )
  canopy(m, -6.91, 11.14, 0.04, 0.94, r)
  canopy(m, -7.42, 9.82, 0.02, 0.87, r)
}

function cup(m) {
  const n = m.world.cpu ? 24 : 48
  // The slanting pipe passes behind the fruit and rises through the cup.
  const profile = [
    [0.16, 0],
    [0.99, 0.09],
    [1.28, 0.44],
    [1.43, 0.89],
    [1.48, 1.13],
    [1.45, 1.16],
    [1.39, 1.14],
    [1.31, 0.79],
    [1.08, 0.48],
    [0.66, 0.31],
    [0, 0.27],
  ]
  rings(
    m,
    profile.length,
    n,
    (j, t) => {
      const [r, y] = profile[j]
      return [-0.71 + r * sin(t), 11.89 + y - 0.25 * r * sin(t), r * cos(t)]
    },
    (x, y, z, i) =>
      Math.floor(i / n) === 5
        ? color(chalk)
        : shade(0x243f56, 0x86aec0, 0.14 + 0.65 * (y - 11.87) + 0.12 * fb(x * 4, z + y))
  )
  // Raised inner lip behind the seated figure. A blue boss with a
  // golden centre marks the low end of the rim.
  m.oval([-0.47, 12.277, 1.017], [0.297, 0.084, 0.245], azure, [0, 0, -0.19], 20)
  m.oval([0.361, 12.806, 0.946], [0.215, 0.242, 0.132], azure, [0, 0.53, 0], 18)
  m.ring([0.395, 12.82, 1.015], 0.135, 0.029, night, [0, 0.53, 0], 15)
  m.oval([0.434, 12.82, 1.05], [0.067, 0.068, 0.057], brass, [], 13)
  const pipe = (t, r = 0) => [-4.23 + 4.95 * t, 7.99 + 8.24 * t, -0.37 + 0.24 * t + r]
  m.rod(pipe(0), pipe(0.966), 0.26, 0.12, striae(0x3f4867, 0xb6bec5), 16)
  for (let j = 1; j < 20; j++) {
    const t = 0.047 * j
    m.oval(pipe(t, 0.26 - 0.14 * t), [0.045, 0.056, 0.046], j % 2 ? chalk : pearl, [], 7)
  }
  const end = [
    [0.111, 0.915],
    [0.158, 0.963],
    [0.49, 1],
    [0.45, 1.004],
    [0.104, 0.974],
    [0, 0.969],
  ]
  rings(
    m,
    end.length,
    n,
    (j, t) => {
      const [r, d] = end[j],
        [x, y, z] = pipe(d)
      return [x + 0.857 * r * sin(t), y - 0.515 * r * sin(t), z + r * cos(t)]
    },
    (x, y, z, i) => (i >= 4 * n ? color(night) : pearl(x, y, z))
  )
}

export function moonPalace(w) {
  const m = new Model(w, 1059, 185, 'Дворец с месяцем')
  banks(m)
  centre(m)
  spurs(m)
  seed(m)
  mast(m)
  cup(m)
  const palace = m.place(1, 0, 0, 0)
  tree(w)
  moonFigures(w)
  return palace
}
