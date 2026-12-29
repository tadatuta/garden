import { budFigures } from './budFigures.js'
import * as T from 'three'
import { color, clamp, fb } from '../paint.js'
import { StrokePath } from '../strokePath.js'
import { Model, ivory } from './art.js'
import { rings, sweep } from './sculpt.js'
import { X, Z } from './map.js'
import { cueOffset } from './events.js'

// In the atlas the crown ring is at (782,65), the fork at (782,142)
// and the dark outlet at (809,214). The river bends east on the ground.
const wine = 0x792d35,
  pearl = 0xffefd2,
  brass = 0xb98033
const path = (points) => new StrokePath(points.map((p) => new T.Vector3(...p)))
const { sin, cos } = Math
// Pick a point on the actual polygonal spine, including on the lighter
// mesh where a tightly turning stalk cuts inside the spline.
function onStem(g, t) {
  const { path, tubularSegments: n } = g.parameters
  const i = Math.floor(t * n)
  return path.getPointAt(i / n).lerp(path.getPointAt(Math.min(1, (i + 1) / n)), t * n - i)
}

// A ribbed stone or bract. Broad elliptical sections at the foot turn
// into a blade. Carry the striations round the far side and into the tip.
function lobe(m, rows, dark, pale, ribs = 5) {
  const spine = path(rows)
  const profile = path(rows.map(([, , , r, d], i) => [r, d, i]))
  const lite = m.world.cpu
  const steps = (rows.length - 1) * (lite ? 2 : 4)
  const slices = Array.from({ length: steps + 1 }, (_, i) => {
    const { x, y, z } = spine.getPoint(i / steps)
    const { x: r, y: d } = profile.getPoint(i / steps)
    return [x, y, z, Math.max(0, r), Math.max(0, d)]
  })
  const sides = lite ? 21 : 35
  const shade = color(dark),
    light = color(pale)
  function veins(y, a) {
    return cos(a * ribs + 0.48 * sin(1.1 * y)) + 0.52 * sin(2 * ribs * a - 0.65 * y)
  }
  rings(
    m,
    slices.length,
    sides,
    (j, a) => {
      const [x, y, z, r, d] = slices[j]
      const edge = 1 + 0.041 * veins(y, a) + 0.022 * sin(9 * a + 2 * y)
      return [x + sin(a) * r * edge, y, z + cos(a) * d * edge]
    },
    (x, y, z, i) => {
      const a = ((i % sides) * 2 * Math.PI) / sides
      const k = i / sides / slices.length
      const wash =
        0.32 +
        0.38 * k -
        0.28 * sin(a) +
        0.086 * veins(y, a) +
        0.17 * fb(1.3 * x + 0.34 * z, 0.73 * y + z)
      return shade
        .clone()
        .lerp(light, clamp(wash))
        .multiplyScalar(0.72 + 0.28 * clamp(y / 2))
    }
  )
}

// Both passages have a curved soffit rising with the hill behind.
// In the opening the darker return is visible all the way to the lip.
function vault(m, x, r, depth, h, rise) {
  const steps = m.world.cpu ? 12 : 24
  rings(
    m,
    steps + 1,
    steps * 2,
    (i, a) => {
      const t = (2 * i) / steps - 1
      const d = (depth - 0.93 * t * t) * cos(a) + 0.05 * sin(4 * t)
      const edge = sin(a)
      const floor = h + rise * (0.5 - 0.5 * cos(a)) - 1.97 * t * t
      return [x + t * r, floor + Math.max(0, edge) * 3.55 + 0.19 * edge + 0.036 * sin(4 * d + 5 * t), d]
    },
    (px, y, z, i) => {
      const inside = sin(((i % (2 * steps)) * Math.PI) / steps) < 0
      return color(inside ? 0x142332 : 0x194665)
        .lerp(color(0x6395ae), clamp(0.26 * y - 0.42 + 0.17 * fb(z * 2, px * 2)))
        .multiplyScalar(0.36 + 0.59 * (Math.abs(z) / depth) ** 4)
    }
  )
}
function rocks(m) {
  lobe(
    m,
    [
      [-0.42, -0.8, 0, 0, 0],
      [-0.42, -0.65, 0, 3.06, 3.57],
      [-0.45, 2, 0, 3.12, 3.65],
      [-0.58, 4.3, 0, 3.36, 3.87],
      [0.05, 5.8, 0, 3.41, 3.56],
      [0.1, 6.75, 0, 2.35, 2.52],
      [0.15, 7, 0, 0, 0],
    ],
    0x073459,
    0x457fa4,
    7
  )
  vault(m, 3.5, 1.39, 2.36, 2.71, 0.77)
  vault(m, -4.12, 1.25, 1.8, 3.38, 1.22)
  for (const s of [-1, 1]) {
    const right = s === 1,
      foot = right ? 5.1 : 5.41
    lobe(
      m,
      [
        [s * foot, -0.84, 0, 0, 0],
        [s * foot, -0.68, 0, 0.69, 2.04],
        [s * foot, 1.15, 0, 0.755, 2.31],
        [s * (foot - 0.06), 3.2, 0.03, right ? 0.99 : 0.76, 2.29],
        [s * 4.69, 5.14, -0.14, 1.08, 2.44],
        [s * 4.62, 6.66, -0.49, 0.92, 1.75],
        [s * 5.38, 7.6, -0.64, 0.48, 0.77],
        [s * 6.59, 8.23, -0.84, 0, 0],
      ],
      right ? 0x062444 : 0x143354,
      right ? 0x225578 : 0x739cb6
    )
    lobe(
      m,
      [
        [s * 2.39, right ? 2.16 : 3.26, -0.32, 0, 0],
        [s * 3.09, right ? 3.56 : 4.06, -0.41, 1.49, 1.96],
        [s * 3.4, 5.19, -1.31, 1.95, 1.89],
        [s * 3.59, 6.52, -1.79, 1.22, 1.42],
        [s * 3.44, 8.68, -2.28, 0.41, 0.41],
        [s * 3.76, 9.04, -2.51, 0, 0],
      ],
      0x162e50,
      0x7399ad
    )
    // On the left the lip turns down. On the right it divides into long spurs.
    sweep(
      m,
      [
        [s * 2.31, 3.81, 1.05, 0.46, 0.49],
        [s * 2.93, 5.14, 1.21, 1.45, 1.59],
        [s * 3.73, 6.38, 1.42, 1.3, 1.44],
        [s * 4.76, 7.19, 1.32, 0.94, 1.07],
        [s * 5.68, 7.62, 1.15, 0.55, 0.68],
        [s * 6.53, right ? 8.21 : 7.87, 1.22, 0.18, 0.23],
        [s * 7.32, right ? 8.55 : 7.81, 1.37, 0.064, 0.072],
        [s * 7.68, right ? 8.67 : 7.56, 1.46, 0, 0],
      ],
      (x, y, z) =>
        color(right ? 0x075080 : 0x106599).lerp(
          color(0x8dc3cf),
          clamp((y - 5) * 0.102 + 0.37 * fb(x * 1.5, y * 0.69 + z) + 0.17 * cos(y * 6 + x * 3))
        ),
      m.world.cpu ? 18 : 30
    )
    lobe(
      m,
      [
        [s * 1.51, 2, -1.81, 0, 0],
        [s * 1.69, 3.92, -2.39, 1.54, 1.38],
        [s * 1.39, 5.73, -2.67, 1.69, 1.19],
        [s * 1.57, 7.08, -3.36, 0.95, 0.79],
        [s * 2.58, 8.11, -4.14, 0.32, 0.37],
        [s * 3.01, 8.62, -4.66, 0, 0],
      ],
      0x0f395e,
      0x5498b4
    )
  }
  lobe(
    m,
    [
      [0.94, -1.3, 2, 0, 0],
      [1.31, -0.7, 2.15, 1.13, 1.37],
      [1.5, 2.1, 2.26, 1.25, 1.44],
      [1.67, 4.04, 2.42, 1.49, 1.59],
      [2.01, 5.61, 2.49, 1.61, 1.39],
      [2.33, 6.62, 2.62, 1.13, 0.87],
      [2.91, 7.05, 2.69, 0, 0],
    ],
    0x145587,
    0xb6d9dd
  )
  lobe(
    m,
    [
      [-1.23, -1.3, 1.96, 0, 0],
      [-1.41, -0.7, 2.32, 1.62, 1.28],
      [-1.35, 2.26, 2.44, 1.9, 1.52],
      [-0.78, 4.51, 2.65, 1.84, 1.62],
      [-1.18, 6.02, 2.91, 1.51, 1.15],
      [-1.88, 6.97, 3.21, 0.94, 0.78],
      [-3.16, 7.19, 3.39, 0, 0],
    ],
    0x043865,
    0x599cc1
  )
  // The painted base folds across the lip like overlapping shells.
  lobe(
    m,
    [
      [-2.34, -0.82, 1.58, 0, 0],
      [-2.33, -0.36, 2.31, 0.97, 1.25],
      [-2.26, 2.24, 2.38, 1.15, 1.47],
      [-2.26, 4.02, 2.68, 1.01, 1.27],
      [-2.04, 5.22, 2.98, 0.61, 0.96],
      [-2.4, 5.73, 2.95, 0, 0],
    ],
    0x164568,
    0x94c7d5
  )
  lobe(
    m,
    [
      [0.29, -0.82, 2.64, 0, 0],
      [0.18, -0.61, 2.93, 1.15, 0.86],
      [0.29, 1.44, 3.22, 1.05, 0.76],
      [0.68, 3.66, 3.29, 0.81, 0.92],
      [0.39, 4.76, 3.24, 0.79, 0.83],
      [-0.26, 5.74, 3.19, 0, 0],
    ],
    0x072c4a,
    0x3775a0
  )
  // Colliders follow the three feet. Keep both passages clear, including the stream on the east side.
  for (const [x, z, r] of [
    [-0.43, 0, 3.1],
    [-0.92, 2.24, 1.98],
    [-2.36, 2.33, 1.21],
    [0.29, 3.1, 1.08],
    [1.29, 2.21, 1.38],
    [-1.36, -2.57, 1.45],
    [1.24, -2.51, 1.48],
  ])
    m.world.block(X(m.u) + x, Z(m.v) + z, r)
  for (const s of [-1, 1])
    for (const z of [-1.47, 0, 1.47])
      m.world.block(X(m.u) + s * (s === 1 ? 5.1 : 5.41), Z(m.v) + z, z ? 0.87 : 0.94)
}

// The outer pair of gilded leaves has a blue beaded margin. The two
// smaller pairs curl under the dark bow like the rolled lip of a shell.
function calyx(m, s) {
  const gild = (x, y, z) =>
    color(0x6d391f).lerp(
      color(0xffdf77),
      clamp(
        0.27 + 0.13 * (y - 7) + 0.23 * sin(3.6 * x - 2.5 * z - 1.77 * y) + 0.08 * fb(3 * x, z + 3 * y)
      )
    )
  const edge = (t) => [
    s * (3.11 + 1.05 * sin(t * 3.37 - 0.57)),
    8.79 + 2.35 * sin(t * 2.83 + 0.56),
    0.32 + 1.09 * t,
  ]
  const beadPath = []
  for (let i = 0; i <= 11; i++) {
    const p = edge(i / 11)
    beadPath.push(p)
    m.oval(p, [0.153, 0.161, 0.124], 0x417d92, [], 10)
    m.oval([p[0] - 0.057, p[1] + 0.079, p[2] + 0.093], [0.04, 0.038, 0.026], 0x9dced3, [], 7)
  }
  // Joined sections rolled inwards at the edge.
  const n = m.world.cpu ? 14 : 22
  rings(
    m,
    n + 1,
    n * 2,
    (j, a) => {
      const t = j / n,
        u = sin(a),
        v = cos(a) * clamp(8 * t * (1 - t))
      const [x, y, z] = edge(t)
      const f = (u + 1) / 2
      const curl = 0.47 * sin(f * Math.PI) * sin(2.5 * t + 1)
      return [
        s * (1.09 + (0.61 - t) * 0.42) * (1 - f) + x * f + 0.21 * v,
        5.54 * (1 - f) + y * f,
        -0.4 + f * (z + 0.4) + 0.84 * (1 - t * 2) * (1 - f) + curl + v * 0.19,
      ]
    },
    gild
  )
  m.curl(
    beadPath,
    beadPath.map(() => 0.075),
    brass,
    30,
    10
  )
  for (const side of [-1, 1]) {
    const p = (x, y, z) => [s * x, y, side * z]
    const lip = [
      p(0.06, 5.34, 2.85),
      p(0.68, 6.98, 2.59),
      p(1.27, 8.61, 2.14),
      p(1.56, 9.83, 1.68),
      p(2.29, 8.31, 1.99),
      p(2.72, 8.18, 2.04),
      p(3.26, 8.91, 1.99),
    ]
    const trim = path(lip)
    const at = (t, a) => {
      const rim = trim.getPoint(t)
      const f = (1 + sin(a)) * 0.5
      const x = rim.x * f + s * t * 0.63 * (1 - f)
      return [
        x,
        rim.y * f + 5.36 * (1 - f),
        side *
          (2.31 * (1 - f) +
            side * rim.z * f +
            0.63 * sin(Math.PI * f) +
            0.24 * cos(a) * clamp(8 * t * (1 - t)) -
            0.74 * t * t * (1 - f)),
      ]
    }
    rings(m, n + 1, 2 * n, (i, a) => at(i / n, a * s * side), gild)
    m.curl(lip, [0.058, 0.053, 0.044, 0.017, 0.043, 0.054, 0.027], 0xffda77, 44, 9)
    m.curl(
      [
        p(2.38, 8.23, 2),
        p(2.72, 8.18, 2.04),
        p(2.83, 8.53, 2.1),
        p(2.49, 8.66, 2.12),
        p(2.43, 8.44, 2.12),
        p(2.56, 8.4, 2.13),
      ],
      [0.063, 0.081, 0.1, 0.083, 0.069, 0.016],
      gild,
      25,
      9
    )
    lobe(
      m,
      [
        p(0.31, 5.31, 1.82).concat(0, 0),
        p(1.35, 6.62, 1.81).concat(0.89, 0.56),
        p(2.43, 7.94, 1.62).concat(0.81, 0.43),
        p(3.37, 9.01, 1.32).concat(0.41, 0.24),
        p(3.94, 9.78, 1.08).concat(0, 0),
      ],
      0x6f3921,
      0xf2c86f
    )
  }
}
function rose(m, s) {
  const blush = (x, y, z) =>
    color(0x94383d).lerp(
      color(0xffc3b1),
      clamp(0.31 + 0.068 * (y - 8) + 0.16 * cos(14 * x - 2 * y) + 0.14 * sin(13 * z + y))
    )
  lobe(
    m,
    [
      [s * 0.38, 5.31, 0, 0, 0],
      [s * 0.47, 6.65, 0, 1.17, 1.56],
      [s * 0.71, 9.72, -0.1, 0.92, 1.35],
      [s * 0.86, 12.36, 0, 0.62, 0.91],
      [s * 1.07, 13.95, 0, 0.41, 0.63],
      [s * 1.59, 15.15, 0.08, 0, 0],
    ],
    0x842d38,
    0xf4aa98
  )
  for (let k = 0; k < 7; k++) {
    const a = (2 * Math.PI * k) / 7
    const x = sin(a),
      z = cos(a)
    const stem = [
      [s * (0.57 + 0.91 * x), 6.07, z * 1.3],
      [s * (0.69 + 0.78 * x), 9.88, z * 1.27],
      [s * (0.87 + 0.51 * x), 12.26, z * 0.92],
      [s * (1.31 + 0.48 * x), 13.63 + 0.58 * x, z * 0.82],
      [s * (1.55 + 0.57 * x), 14.33 + 0.74 * x + 0.52 * z, z * 0.75],
    ]
    const g = m.curl(stem, [0.24, 0.214, 0.147, 0.08, 0.007], blush, 25, 11)
    for (let i = 0; i < 9; i++) {
      const t = 0.16 + 0.098 * i + 0.02 * sin(k * 4 + i)
      const p = onStem(g, t)
      const r = 0.214 * (1 - t * t)
      const outside = x > 0.23
      const size = outside ? 0.058 : 0.038
      m.oval(
        [p.x + s * x * r, p.y, p.z + z * r],
        [size, size * 1.18, size],
        outside ? wine : pearl,
        [],
        7
      )
    }
  }
  const tendril = m.curl(
    [
      [s * 1.05, 12.2, 0.3],
      [s * 1.35, 14.8, 0.21],
      [s * 1.92, 16.07, 0.32],
      [s * 2.39, 16.63, 0.26],
    ],
    [0.097, 0.044, 0.026, 0.017],
    blush,
    24
  )
  for (let i = 1; i <= 9; i++) {
    const p = onStem(tendril, 0.36 + 0.058 * i)
    p.x += i % 2 ? 0.043 : -0.043
    m.oval(p.toArray(), [0.039, 0.041, 0.04], wine, [], 7)
  }
  // The two little combs turn in opposite directions on the panel.
  const hook =
    s < 0
      ? [
          [-2.37, 16.59, 0.25],
          [-2.61, 16.86, 0.31],
          [-2.91, 16.85, 0.32],
          [-3.09, 16.53, 0.33],
          [-3.03, 16.34, 0.28],
        ]
      : [
          [2.39, 16.61, 0.26],
          [2.16, 16.9, 0.31],
          [2.21, 17.29, 0.29],
          [2.38, 17.46, 0.21],
        ]
  m.curl(hook, [0.044, 0.036, 0.021, 0.002], 0x9c5e49, 18, 8)
  const comb = m.curl(
    s < 0
      ? [
          [-2.37, 16.6, 0.25],
          [-2.55, 16.72, 0.31],
          [-2.72, 16.77, 0.35],
          [-2.91, 16.68, 0.33],
        ]
      : [
          [2.39, 16.62, 0.26],
          [2.28, 16.84, 0.29],
          [2.45, 16.95, 0.32],
          [2.58, 16.69, 0.29],
          [2.38, 16.63, 0.26],
        ],
    [0.034, 0.023, 0.024, 0.014],
    wine,
    17,
    8
  )
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.32) / 9
    const p = onStem(comb, t)
    const a = s < 0 ? -0.03 - 1.98 * t : 3.84 - 4.45 * t
    const offset = new T.Vector3(cos(a), sin(a), 0.18).multiplyScalar(0.21 + 0.13 * sin(t * Math.PI))
    m.curl(
      [p.toArray(), p.clone().addScaledVector(offset, 0.72).toArray(), p.add(offset).toArray()],
      [0.009, 0.044, 0.014],
      0x9a454e,
      8,
      6
    )
  }
  if (s > 0)
    m.curl(
      [
        [2.36, 16.66, 0.27],
        [2.69, 16.55, 0.33],
        [2.99, 16.61, 0.29],
        [3.14, 16.85, 0.26],
      ],
      [0.036, 0.032, 0.029, 0.001],
      wine,
      16
    )
}
function fruit(m) {
  m.oval(
    [0, 13.78, 0],
    [0.914, 0.86, 0.87],
    (x, y, z) =>
      color(0xad5559).lerp(
        color(0xffe5ce),
        clamp(0.62 + 0.36 * (y - 13.7) - 0.24 * x + 0.09 * fb(6 * x, 3 * z))
      ),
    [],
    35
  )
  lobe(
    m,
    [
      [0, 14.44, 0, 0, 0],
      [-0.029, 14.62, 0, 0.32, 0.29],
      [-0.05, 15.27, 0, 0.55, 0.49],
      [-0.06, 15.91, 0, 0.59, 0.52],
      [-0.03, 16.23, 0, 0.4, 0.34],
      [0, 16.4, 0, 0, 0],
    ],
    0x143a5a,
    0x93c8da,
    4
  )
  m.curl(
    [
      [0, 14.61, 0.26],
      [-0.03, 15.36, 0.486],
      [0, 15.91, 0.513],
      [0.055, 16.23, 0.33],
    ],
    [0.008, 0.022, 0.046, 0.009],
    0xc4ded5,
    18
  )
  m.oval([0, 16.64, 0], [0.29, 0.279, 0.289], 0xb54131, [], 20)
  m.oval([-0.058, 16.75, 0.249], [0.038, 0.046, 0.026], pearl, [], 8)
}

// The hollow ivory branch passes behind the left cluster, then comes
// forward through the fork of the two stems. Keep its open cut end.
function bough(m) {
  const branch = (x, y, z) =>
    color(0x83613c).lerp(color(0xefe5c5), clamp(0.68 - 0.19 * cos(x - 9 * y) + 0.08 * fb(3 * x, 4 * z)))
  const p = [
    [5.38, 8.83, 2.81],
    [3.23, 9.2, 2.35],
    [1.61, 9.72, 1.73],
    [0.14, 10.84, 1.3],
    [-1.69, 12.62, -1.05],
    [-4.49, 15.09, -1.31],
  ]
  m.curl(p, [0.262, 0.216, 0.184, 0.13, 0.064, 0.013], branch, 47, 20)
  const axis = new T.Vector3(...p[1]).sub(new T.Vector3(...p[0])).normalize()
  const centre = new T.Vector3(...p[0])
  const lip = m.ring(p[0], 0.236, 0.032, 0xe3cd9f, [0, 0, 0], 24)
  lip
    .translate(...centre.clone().negate())
    .applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 0, 1), axis))
    .translate(...centre)
  const end = centre.clone().addScaledVector(axis, 0.48)
  m.curl(
    [p[0], end.toArray()],
    [0.207, 0.16],
    (x, y, z) => color(0x392d26).lerp(color(0x9c754d), clamp((x - 4.96) * 2)),
    5,
    19
  )
  m.rod(end.toArray(), end.clone().addScaledVector(axis, 0.02).toArray(), 0.18, 0.19, 0x49362b, 19)
  m.curl(
    [
      [3.58, 9.13, 2.42],
      [2.2, 9.03, 2.44],
      [-0.31, 8.89, 2.67],
      [-1.39, 8.89, 2.42],
    ],
    [0.18, 0.198, 0.161, 0.06],
    branch,
    26,
    13
  )
  m.curl(
    [
      [-0.22, 8.91, 2.66],
      [-1.21, 7.99, 2.84],
      [-2.64, 6.77, 3.99],
      [-4.12, 5.37, 3.46],
    ],
    [0.113, 0.085, 0.058, 0.011],
    0xf4e8ce,
    19,
    10
  )
  m.rod([1.7, 9.68, 1.72], [2.04, 13.78, 1.2], 0.106, 0.008, brass)
  m.rod([-2.37, 8.46, 1.67], [-4.97, 12.84, 1.2], 0.126, 0.008, 0xa56640)
  m.rod([-3.22, 8.59, 1.11], [-6.41, 8.35, 1.49], 0.062, 0.005, 0x89643c)
}

// Thin smoked glass. Darken the grazing edges, carry a fine line of
// reflected light up each side of the bow and around the red bead.
function bow(w, m) {
  const glass = new Model(w, m.u, m.v, 'Стеклянная дуга')
  for (const s of [-1, 1]) {
    const arc = [
      [s * 1.85, 7.71, 1.72],
      [s * 2.42, 10.86, 1.55],
      [s * 2.21, 12.92, 1.14],
      [s * 1.43, 15.1, 0.64],
      [s * 0.43, 16.56, 0.04],
    ]
    const r = [0.136, 0.143, 0.129, 0.093, 0.066]
    const g = glass.curl(arc, r, 0x142526, 62, 18)
    for (const side of [-1, 1]) {
      const ridge = []
      for (let i = 0; i <= 18; i++) {
        const t = 0.09 + (0.91 * i) / 18
        const p = g.parameters.path.getPointAt(t)
        const k = t * (r.length - 1),
          j = Math.min(Math.floor(k), r.length - 2)
        const radius = T.MathUtils.lerp(r[j], r[j + 1], k - j)
        p.z += side * radius * 0.92
        p.x -= 0.266 * radius
        ridge.push(p.toArray())
      }
      m.curl(
        ridge,
        ridge.map((_, i) => 0.004 + 0.012 * sin(i * 0.24) ** 2),
        0xacc6bc,
        47,
        7
      )
    }
  }
  glass.ring([0, 17.047, 0], 0.643, 0.088, 0x20363b, [0, 0, 0], 57)
  m.curl(
    [
      [-0.46, 16.61, 0.07],
      [0, 16.404, 0.08],
      [0.46, 16.61, 0.07],
    ],
    [0.012, 0.052, 0.013],
    0xd3e2d9,
    21,
    8
  )
  const o = glass.place(1, 0, 0, 0)
  o.material = new T.ShaderMaterial({
    transparent: true,
    // The aerial wash uses the depth buffer. Keep the bow in front
    // of the distant ridge even where only sky lies behind the glass.
    depthWrite: true,
    forceSinglePass: false,
    side: T.DoubleSide,
    vertexShader: `varying vec3 n,v;
    void main(){
      vec4 p=modelViewMatrix*vec4(position,1.);
      n=normalMatrix*normal;
      v=-p.xyz;
      gl_Position=projectionMatrix*p;
    }`,
    fragmentShader: `varying vec3 n,v;
    void main(){
      float rim=1.-abs(dot(normalize(n),normalize(v)));
      float glint=pow(max(0.,dot(normalize(n),normalize(vec3(-.52,.19,.84)))),36.);
      gl_FragColor=vec4(vec3(.043,.11,.125)+vec3(.58,.68,.69)*glint,.51+.42*rim+.06*glint);
    }`,
  })
}
function heron(m) {
  const bill = 0x174359
  for (const s of [-1, 1]) {
    const z = 0.045 * s
    m.curl(
      [
        [0.046, 18.22, z],
        [0.038, 17.96, z],
        [0.07, 17.72, z],
      ],
      [0.026, 0.018, 0.014],
      bill,
      11
    )
    m.curl(
      [
        [0.015, 17.72, z],
        [0.086, 17.726, z],
        [0.17, 17.692, z],
      ],
      [0.009, 0.015, 0.003],
      bill,
      10
    )
    m.oval([0.3, 18.95, s * 0.122], [0.024, 0.022, 0.015], 0x142328, [], 9)
    m.curl(
      [
        [-0.07, 18.15, s * 0.125],
        [-0.08, 18.45, s * 0.161],
        [0.118, 18.76, s * 0.14],
      ],
      [0.023, 0.13, 0.032],
      0xd6ddc8,
      15,
      11
    )
  }
  m.oval([0.005, 18.43, 0], [0.231, 0.438, 0.187], ivory, [0, 0, -0.28], 20)
  m.curl(
    [
      [-0.17, 17.74, 0],
      [-0.13, 18.33, 0],
      [0.062, 18.84, 0],
      [0.27, 18.93, 0],
    ],
    [0.012, 0.151, 0.141, 0.09],
    0xf6f5dc,
    23,
    12
  )
  m.oval([0.263, 18.923, 0], [0.182, 0.133, 0.129], 0xf3f1df, [], 17)
  m.rod([0.378, 18.9, 0], [1.026, 18.616, 0], 0.047, 0.003, bill)
  m.oval([-1.23, 15.91, 0.793], [0.144, 0.256, 0.135], 0xb4442e, [0, 0, 0.68], 16)
  m.oval([-1.393, 16.093, 0.791], [0.093, 0.089, 0.082], 0x922e24, [], 12)
  m.rod([-1.36, 16.12, 0.786], [-1.135, 16.16, 0.775], 0.027, 0.003, wine)
  m.curl(
    [
      [-1.178, 15.87, 0.81],
      [-0.965, 15.48, 0.871],
      [-0.734, 14.59, 0.966],
    ],
    [0.092, 0.049, 0.004],
    0xa9472e,
    16
  )
  for (const s of [-1, 1])
    m.rod([-1.2, 15.81, 0.77 + s * 0.044], [-1.075, 15.72, 0.47 + s * 0.044], 0.014, 0.012, 0x643122)
}

// Feathery shoots bend together in a gust. Put the rustle on the lower spray
// of the large fan on the right, away from the birds on the nearer tower.
function fan(m, spine, count, span) {
  const stem = m.curl(spine, [0.046, 0.03, 0.018, 0.004], 0x925444, 23, 7)
  for (let i = 0; i < count; i++) {
    const t = 0.24 + (0.74 * i) / count
    const p = onStem(stem, t)
    const d = stem.parameters.path.getTangentAt(t)
    const sign = i % 2 ? 1 : -1
    const v = new T.Vector3(-d.y * sign, d.x * sign, 0.22 * sin(i * 3.7)).addScaledVector(d, 1.18)
    const tip = p.clone().addScaledVector(v, span * (0.4 + 0.54 * sin(Math.PI * t)))
    m.curl(
      [p.toArray(), p.clone().lerp(tip, 0.64).addScaledVector(d, 0.06).toArray(), tip.toArray()],
      [0.009, 0.026, 0.042],
      i % 3 ? 0x9d4540 : 0x6f2c30,
      8,
      7
    )
    if (i % 5 === 0) m.oval(p.toArray(), [0.067, 0.069, 0.073], 0x253d3c, [], 8)
  }
  return stem
}
function fronds(w, root) {
  const shoot = new Model(w, 757, 187, 'Опахало над золотой чашей')
  fan(
    shoot,
    [
      [0, 0, 0],
      [0.87, 2.3, 0],
      [1.75, 3.54, 0.18],
      [2.93, 4.1, 0.12],
    ],
    28,
    0.59
  )
  fan(
    shoot,
    [
      [0, 0, 0],
      [0.53, 1.69, 0.06],
      [0.47, 2.93, 0.24],
      [-0.17, 3.09, 0.26],
    ],
    16,
    0.28
  )
  fan(
    shoot,
    [
      [0, 0, 0],
      [1.32, 1.72, 0.29],
      [2.73, 1.94, 0.46],
      [3.06, 1.38, 0.63],
    ],
    19,
    0.32
  )
  const lower = fan(
    shoot,
    [
      [0, 0, 0],
      [0.85, 0.59, 0.61],
      [1.75, 0.66, 0.79],
      [1.98, 0.05, 0.91],
    ],
    14,
    0.19
  )
  for (const [x, y, z] of [
    [0.96, 2.57, 0.061],
    [1.31, 2.83, 0.053],
  ]) {
    shoot.oval([x, y, z], [0.154, 0.162, 0.157], 0x284b4f, [], 12)
    shoot.oval([x - 0.037, y + 0.077, z + 0.121], [0.036, 0.038, 0.032], pearl, [], 8)
  }
  const foot = new T.Vector3(-0.51, -1.26, 0.18)
  shoot.curl([foot.toArray(), [-0.08, -0.26, 0.27], [0, 0, 0]], [0.147, 0.092, 0.06], 0x89402c, 17, 10)
  for (const part of shoot.shapes) part.translate(-foot.x, -foot.y, -foot.z)
  const leaves = shoot.place(1, 0, 0, 0)
  root.add(leaves)
  leaves.position.set(2.79, 9.35, 1.51).add(foot)
  const cue = [13.76, 6.32]
  leaves.userData.foley = {
    key: 'rivers/azure-shoot',
    profile: ['brush', 13.4, 0.083, cue[0], 1.42],
    cue,
    point: onStem(lower, 0.49).sub(foot).toArray(),
  }
  w.animate.push((t) => {
    const dt = cueOffset(t, cue, 0.35)
    const wind = clamp((dt + 0.35) / 0.52) * clamp((1.96 - dt) / 1.4)
    leaves.rotation.z = -0.073 * wind * wind * (2.1 - 0.9 * wind) * cos(3.89 * dt)
  })
}

export function azureBud(w) {
  const m = new Model(w, 757, 187, 'Лазурный бутон')
  rocks(m)
  for (const s of [-1, 1]) {
    calyx(m, s)
    rose(m, s)
  }
  fruit(m)
  bough(m)
  bow(w, m)
  heron(m)
  fan(
    m,
    [
      [-2.09, 8.41, 1.83],
      [-3.83, 10.45, 2.03],
      [-6.06, 11.11, 1.53],
      [-6.78, 10.37, 1.64],
    ],
    29,
    0.16
  )
  const root = m.place(1, 0, 0, 0)
  fronds(w, root)
  budFigures(w)
}
