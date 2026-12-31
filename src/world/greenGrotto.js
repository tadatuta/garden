import { LatheGeometry, Mesh, Vector2 } from 'three'
import { clamp, color, fb, mix } from '../paint.js'
import { Model, ivory } from './art.js'
import { glassFilm } from './fruits.js'
import { X, Z, base } from './map.js'
import { person } from './people.js'
import { sceneRandom } from './identity.js'

const { sin, cos, abs, pow } = Math
const round = (x, p) => Math.sign(x) * pow(abs(x), p)

// Closed courses of limestone. The same section continues round the hidden
// side. The two pillars leave the route between the old collision discs open.
function courses(m, rows, shape, pigment, n = 48) {
  const geo = new LatheGeometry(
    rows.map(([r, y]) => new Vector2(r, y)),
    m.world.cpu ? n / 2 : n
  )
  const p = geo.attributes.position
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...shape(p.getX(i), p.getY(i), p.getZ(i)))
  geo.computeVertexNormals()
  m.ink(geo, pigment)
}

function shelter(m) {
  const stone = (x, y, z) => {
    const grain = fb(2 * x + z, 2 * y)
    const lit = clamp((abs(x) - 1.35) * 0.39 + 0.15 * z + 0.18 * grain)
    const rock = color(0x25190e).lerp(color(0xb39a6a), lit)
    return rock
      .lerp(color(0x53531d), clamp((y - 1.5 + 0.18 * grain) * 0.77 + 0.48 * (1 - lit)))
      .multiplyScalar(0.88 + 0.17 * grain + 0.1 * sin(18 * x + 5 * z + 2 * y))
  }
  for (const side of [-1, 1]) {
    courses(
      m,
      [
        [0, -0.89],
        [1.92, -0.75],
        [1.91, -0.25],
        [1.89, 0.11],
        [1.84, 0.68],
        [1.87, 1.31],
        [1.82, 1.93],
        [1.95, 2.29],
        [2.08, 2.6],
        [1.94, 2.93],
        [1.62, 3.17],
        [1.25, 3.37],
        [0, 3.48],
      ],
      (x, y, z) => {
        const grit = 0.038 * fb(2 * x + y, z) + 0.026 * sin(7 * z + 3 * x + y)
        const k = clamp(y - 1.72)
        return [
          side * 3.16 + x * (1 + grit - 0.075 * k),
          y + 0.06 * cos(2 * x - z),
          z * (1 + grit) + k * 0.16,
        ]
      },
      stone
    )
  }
  // A low, uninterrupted turf brow over a dark recessed soffit. The
  // underside rises above both heads and dips at the right shoulder.
  courses(
    m,
    [
      [0, 2.86],
      [0.28, 2.83],
      [0.58, 2.79],
      [0.81, 2.74],
      [0.938, 2.74],
      [0.974, 2.78],
      [0.99, 2.825],
      [1, 2.89],
      [0.997, 3.02],
      [0.983, 3.18],
      [0.93, 3.51],
      [0.82, 3.89],
      [0.68, 4.14],
      [0.48, 4.33],
      [0.23, 4.51],
      [0, 4.55],
    ],
    (a, h, b) => {
      const x = 5.18 * round(a, 0.78),
        z = 0.065 + 2.575 * round(b, 0.81)
      const edge = sin(0.8 * x + 0.7 * z) + 0.34 * cos(2.1 * x + z)
      const brow =
        0.265 + 0.156 * cos((x + 0.55) * 1.26) - 0.092 * x - 0.05 * x * x * clamp(1 - abs(x) / 7)
      return [
        x,
        h + brow + 0.047 * edge + 0.052 * fb(x, z),
        z + 0.086 * sin(2 * x + z) + 0.08 * Math.max(0, x / 4),
      ]
    },
    (x, y, z, i) => {
      const k = i % 16
      const grain = fb(1.7 * x + z * 0.4, 2 * y + z)
      if (k < 6) return color(0x21170e).lerp(color(0x73552a), clamp(0.08 * k + 0.13 * grain))
      return color(0x344116)
        .lerp(color(0x858123), clamp(0.42 + x * 0.052 + 0.35 * grain + 0.08 * sin(7 * y + 3 * x)))
        .multiplyScalar(k === 6 ? 0.53 : k === 7 ? 0.85 : 1)
    },
    96
  )
  // A broken ledge under hip and heels. The kneeling neighbour is lower.
  courses(
    m,
    [
      [0, -0.68],
      [0.93, -0.64],
      [1, -0.05],
      [0.99, 0.205],
      [0.95, 0.33],
      [0.91, 0.37],
      [0.65, 0.37],
      [0.4, 0.37],
      [0.21, 0.37],
      [0.14, 0.37],
      [0.08, 0.37],
      [0, 0.37],
    ],
    (a, h, b) => {
      const r = Math.hypot(a, b)
      const x = 1.22 + 1.8 * round(a, 0.4) * pow(r, 0.6)
      const z = 2.07 + 1.58 * round(b, 0.53) * pow(r, 0.47)
      // The raised end meets the pelvis. Leave the lower shelf flat
      // under both heels, which already rest on the lip of the rock.
      const seat = 0.012 * clamp((x - 0.22) / 0.44)
      return [x, h + seat - 0.056 * clamp((x - 1.21) * 7) * clamp((2.5 - z) * 6), z + 0.045 * sin(x * 5)]
    },
    (x, y, z) =>
      color(0x503826).lerp(color(0xb69a65), clamp(0.57 + y * 0.6 + 0.31 * fb(x * 1.87, z * 2.7)))
  )
  courses(
    m,
    [
      [0, -0.35],
      [0.96, -0.32],
      [1, 0.06],
      [0.963, 0.21],
      [0.91, 0.28],
      [0.57, 0.28],
      [0.4, 0.28],
      [0.17, 0.28],
      [0, 0.28],
    ],
    (a, h, b) => {
      const x = -1.06 + 0.888 * round(a, 0.49)
      const z = 1.548 + 1.01 * round(b, 0.67)
      // The feet behind the kneeling figure are above the knees.
      // Let the shelf fall away towards the mouth of the grotto.
      return [x, h - 0.016 - 0.024 * clamp((z - 1.31) / 0.19), z]
    },
    (x, y, z) =>
      color(0x44331f).lerp(color(0x93804c), clamp(0.47 + y * 0.6 + 0.29 * fb(x * 1.87, z * 2.7)))
  )
  // The small ochre fruit on the shelf to the right.
  m.oval(
    [2.38, 0.52, 2.76],
    [0.152, 0.154, 0.148],
    (x, y, z) =>
      color(0x83380e).lerp(
        color(0xe9bd4c),
        clamp(0.52 + 3 * (y - 0.52) - 1.8 * (x - 2.38) + 0.8 * (z - 2.76))
      ),
    [],
    16
  )
  m.curl(
    [
      [2.35, 0.65, 2.78],
      [2.31, 0.68, 2.79],
      [2.29, 0.705, 2.8],
    ],
    [0.017, 0.012, 0.004],
    0x91832c,
    8
  )
  m.oval([2.296, 0.596, 2.86], [0.014, 0.027, 0.009], ivory, [0, -0.53, 0.54], 8)
}

function sprig(m, path, count, r) {
  const points = Array.from({ length: count + 1 }, (_, i) => path(i / count))
  m.curl(points, [0.022, 0.014, 0.007, 0.003], 0x52411b, count * 2, 7)
  for (let i = 0; i < count; i++) {
    const [x, y, z] = points[i]
    for (const side of [-1, 1]) {
      const dx = side * r(0.035, 0.075),
        dy = r(0.018, 0.068),
        dz = r(0.006, 0.045)
      const end = [x + dx, y + dy, z + dz]
      m.rod([x, y, z], end, 0.008, 0.005, 0x63551a, 5)
      m.oval(
        end,
        [0.032, 0.058, 0.014],
        color(0x33320e).lerp(color(0xaca13b), r(0, 0.68)),
        [r(-0.54, 0.6), r(-0.7, 0.7), -side * r(0.38, 1.38)],
        8
      )
    }
  }
}

function ivy(m) {
  const r = sceneRandom('cave/ivy', m.world.cpu)
  for (const side of [-1, 1]) {
    for (let k = 0; k < 6; k++) {
      const a = side * (-0.63 + 0.19 * k)
      const h = r(0.64, 1.76)
      sprig(
        m,
        (t) => {
          const arc = a + 0.1 * sin(4 * t + k)
          return [side * 3.16 + 1.9 * sin(arc), -0.24 + t * h, 1.9 * cos(arc) + 0.014 * sin(19 * t)]
        },
        11,
        r
      )
    }
  }
  for (const [start, end, y, h] of [
    [-1.88, -0.44, 0.86, 0.86],
    [-0.78, 0.49, 1.14, 0.52],
    [0.18, 1.94, 1.61, 0.54],
    [-0.38, -0.91, 1.32, 0.82],
  ]) {
    sprig(m, (t) => columnPoint(mix(start, end, t), y + h * t + 0.085 * sin(5 * t)), 14, r)
  }
}

// The dark plinth carries a pale, blue-hatched shaft. Only its crown
// swells into a clear open vessel. Keep both perches level.
const columnPoint = (a, y) => [-2.32 + 0.052 * y + 0.56 * sin(a), y, 3.6 + 0.56 * cos(a)]
function column(m) {
  const foot = (a, y, b) => [-2.32 + 0.052 * y + a, y, 3.6 + b]
  courses(
    m,
    [
      [0, -0.15],
      [0.66, -0.14],
      [0.707, 0.19],
      [0.71, 0.312],
      [0.693, 0.361],
      [0.548, 0.386],
      [0, 0.386],
    ],
    foot,
    (x, y, z) =>
      color(0x090908).lerp(color(0x777659), clamp((y - 0.28) * 6) * pow(Math.max(0, sin(x * 9)), 24)),
    64
  )
  courses(
    m,
    [
      [0, 0.367],
      [0.56, 0.367],
      [0.56, 2.65],
      [0.553, 2.683],
      [0, 2.683],
    ],
    foot,
    (x, y, z) =>
      color(0x918465).lerp(
        color(0xede6c9),
        clamp(0.47 + 0.61 * (z - 3.6) + 0.12 * sin(12 * x) + 0.1 * fb(x * 6, z * 7))
      ),
    64
  )
  const blue = (a, y) => columnPoint(a, y)
  for (const [start, lo, hi] of [
    [-0.6, 2.29, 2.64],
    [-0.33, 1.14, 1.61],
    [-0.65, 0.39, 0.59],
  ]) {
    for (let i = 0; i < 11; i++) {
      const a = start + i * 0.12
      for (let j = 0; j < 4; j++) {
        const y = mix(lo, hi, (j + 0.11 * sin(i * 5)) / 4)
        m.rod(blue(a, y), blue(a - 0.087, y + 0.064), 0.009, 0.003, 0x547f85, 5)
      }
    }
  }
}

// Shape the film in model space. The Fresnel shader needs the final normals.
function vessel(m, name, rows, point) {
  const w = m.world
  const g = new LatheGeometry(
    rows.map((y) => new Vector2(1, y)),
    w.cpu ? 36 : 72
  )
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...point(Math.atan2(p.getX(i), p.getZ(i)), p.getY(i)))
  g.computeVertexNormals()
  const o = new Mesh(g, glassFilm(w))
  o.name = name
  o.position.set(X(m.u), base(m.u, m.v), Z(m.v))
  w.after.push(() => w.scene.add(o))
}

function glints(m, wall, arcs, beads) {
  for (const [a, lo, hi] of arcs) {
    m.curl(
      Array.from({ length: 13 }, (_, i) => wall(a, mix(lo, hi, i / 12))),
      [0.003, 0.011, 0.006, 0.001],
      0xe2e1c2,
      24,
      6
    )
  }
  for (const [a, y] of beads) {
    const [x, h, z] = wall(a, y)
    m.oval([x, h, z], [0.024, 0.027, 0.022], 0x3f4034, [], 9)
    m.oval([x - 0.011, h + 0.011, z + 0.013], [0.015, 0.016, 0.013], ivory, [], 8)
  }
}

function glassware(m) {
  const neck = (a, y) => {
    const t = clamp((y - 2.69) / 1.12),
      bulge = sin(t * Math.PI)
    return [
      -2.32 + 0.052 * y + sin(a) * (0.562 - 0.038 * t + 0.17 * bulge),
      y,
      3.6 - 0.18 * bulge + cos(a) * (0.562 - 0.038 * t - 0.072 * bulge),
    ]
  }
  vessel(
    m,
    'Стеклянное горлышко',
    Array.from({ length: 17 }, (_, i) => 2.69 + (1.12 * i) / 16),
    neck
  )
  m.ring(
    [-2.32 + 0.052 * 3.81, 3.81, 3.6],
    0.524,
    0.036,
    (x, y, z) => color(0x17221f).lerp(color(ivory), clamp((z - 3.95) * 7) * clamp((-0.2 - x - 2) * 5)),
    undefined,
    64
  )
  glints(
    m,
    neck,
    [
      [-0.41, 2.81, 3.79],
      [0.53, 3.34, 3.78],
      [-1.26, 3.11, 3.5],
      [1.78, 2.75, 3.49],
    ],
    [
      [-1.37, 3.67],
      [-1.5, 3.4],
      [-1.29, 3.17],
      [-1.04, 2.94],
      [-0.72, 3.3],
      [0.22, 3.43],
      [0.81, 3.49],
      [1.22, 3.17],
      [1.54, 2.88],
      [2.42, 3.36],
      [3.12, 3.55],
      [4, 3.06],
    ]
  )
  // The second tube runs diagonally across the opening in projection.
  // Its depth is inferred from the clearance at the sitter's heel and hand.
  const slant = (a, y) => {
    const t = (y - 0.37) / 2.48
    return [
      1.1 + 0.92 * t + 0.707 * sin(a),
      y - t * (0.194 + 0.205 * sin(a)),
      3.09 - 0.64 * t + 0.443 * cos(a),
    ]
  }
  vessel(m, 'Косая стеклянная трубка', [0.37, 2.85], slant)
  for (const y of [0.37, 2.85]) {
    m.curl(
      Array.from({ length: 33 }, (_, i) => slant((i * Math.PI) / 16, y)),
      [0.016, 0.012, 0.009, 0.015],
      (x, h, z) => color(0x343328).lerp(color(ivory), clamp(0.48 + 0.53 * sin(3 * x + z))),
      72,
      7
    )
  }
  const drops = [
    [-1.46, 2.28],
    [-0.29, 2.06],
    [0.91, 2.47],
    [1.18, 1.56],
    [-1.21, 1.24],
    [0.07, 1.33],
    [0.66, 0.74],
    [-0.61, 0.6],
    [2.35, 2.17],
    [3.42, 1.74],
    [4.31, 0.78],
  ]
  glints(
    m,
    slant,
    [
      [-0.86, 0.44, 2.81],
      [-0.8, 1.79, 2.74],
      [1.38, 0.56, 1.88],
      [2.26, 1.68, 2.81],
    ],
    drops
  )
  for (const [a, y] of drops) {
    for (const side of [-1, 1]) {
      const path = Array.from({ length: 9 }, (_, i) => {
        const b = side * (i - 4) * 0.31
        return slant(a + 0.21 * sin(b), y + side * 0.148 * cos(b))
      })
      m.curl(path, [0.001, 0.009, 0.002], side > 0 ? 0xe1dbbd : 0x545444, 14, 5)
    }
  }
}

export function greenGrotto(w, u, v) {
  const m = new Model(w, u, v, 'Зелёный грот')
  shelter(m)
  column(m)
  ivy(m)
  glassware(m)
  m.place()
  w.block(X(u) - 2.2, Z(v) + 3.6, 0.71)
  w.block(X(u) + 1.13, Z(v) + 3.07, 0.66)
  w.block(X(u) + 1.81, Z(v) + 2.58, 0.67)
  person(w, u + 10, v + 12, 1.84, -0.9, 'sit', 1)
  person(w, u - 11, v + 17, 1.55, 0.41, 'kneel', 0)
}
