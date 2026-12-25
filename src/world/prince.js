import * as T from 'three'
import { Model, ivory, gold, brown, ink, cream } from './art.js'
import { X, Z, base } from './map.js'
import { TAU, color } from '../paint.js'
import { sweep, rings } from './sculpt.js'
import { drift } from './rig.js'

const woad = 0x346789,
  sky = 0x6d98ab,
  deep = 0x152e43,
  edge = 0xeeba57
const brass = (x, y, z) =>
  color(0xcf903a).multiplyScalar(
    0.93 + 0.078 * Math.sin(17 * x + 13 * z) + 0.041 * Math.cos(56 * y) + 0.11 * Math.cos(2 * y)
  )
const glaze = (x, y, z) =>
  color(woad)
    .lerp(color(deep), 0.24 + 0.18 * Math.sin(9 * x + 6 * y + 4 * z))
    .multiplyScalar(0.91 + 0.083 * Math.sin(35 * x + 28 * y + 17 * z))
function throne(m, w, u, v) {
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      const x = 1.59 * a,
        z = 1.52 * b
      m.lathe(
        [x, 0, z],
        [
          [0.03, -0.28],
          [0.18, -0.14],
          [0.172, 0.09],
          [0.129, 0.23],
          [0.156, 0.36],
          [0.091, 0.49],
          [0.125, 5.76],
          [0.165, 5.91],
          [0.136, 6.03],
          [0.186, 6.17],
          [0.139, 6.31],
          [0.107, 8.76],
          [0.155, 8.96],
          [0.092, 9.38],
          [0.002, 9.56],
        ],
        brass,
        27
      )
      for (const y of [0.29, 0.54, 5.87, 6.16, 8.76, 9.04])
        m.ring([x, y, z], y < 5 ? 0.139 : 0.161, 0.027, y < 5 ? brown : edge, undefined, 22)
      m.rod([x, 6.16, z], [x * 0.78, 6.48, z * 0.78], 0.081, 0.165, brass)
      m.oval([x, 9.17, z], [0.143, 0.182, 0.143], gold, [], 14)
      w.block(X(u) + x, Z(v) + z, 0.204)
    }
  // The lip curls back into an open bronze chamber. Light catches the
  // polished outer bead and sinks into the oxide on the inner surface.
  m.lathe(
    [0, 0, 0],
    [
      [1.51, 6.29],
      [1.691, 6.32],
      [1.794, 6.49],
      [1.972, 8.77],
      [2.072, 8.91],
      [2.074, 9.048],
      [2.026, 9.115],
      [1.917, 9.118],
      [1.817, 9.026],
      [1.823, 8.904],
      [1.61, 6.48],
      [1.51, 6.29],
    ],
    brass,
    112
  )
  for (const [y, r, c] of [
    [6.393, 1.778, brown],
    [6.55, 1.803, edge],
    [6.622, 1.813, 0x8f5622],
    [8.79, 1.99, brown],
    [8.95, 2.069, edge],
  ])
    m.ring([0, y, 0], r, 0.04, c, undefined, 102)
  for (let i = 0; i < 48; i++) {
    const a = (i * TAU) / 48
    m.oval([1.826 * Math.sin(a), 6.716, 1.826 * Math.cos(a)], [0.039, 0.058, 0.039], edge, [], 9)
  }
  // Suspended, faceted blue vessel with a twisted bottom and cold glints.
  const outline = [
    [0.006, 3.455],
    [0.32, 3.543],
    [0.69, 3.77],
    [1.017, 4.028],
    [1.28, 4.42],
    [1.357, 4.97],
    [1.264, 5.56],
    [1.114, 5.988],
    [1.32, 6.37],
    [1.491, 6.63],
  ]
  const P = (i, a) => {
    const [r, y] = outline[i],
      t = a + i * 0.115,
      b = r * (1 + 0.031 * Math.sin(7 * t))
    return [Math.sin(t) * b, y, Math.cos(t) * b]
  }
  rings(m, outline.length, 72, P, (x, y, z) =>
    color(0x244363).lerp(
      color(0x5390a1),
      0.26 + 0.141 * Math.sin(6 * x + y * 3 + z) + 0.094 * Math.cos(4 * z - y)
    )
  )
  for (let i = 0; i < 8; i++) {
    const q = (i * TAU) / 8
    m.curl(
      outline.map((_, k) => P(k, q)),
      [0.009, 0.019, 0.026, 0.015, 0.034, 0.014, 0.035, 0.022, 0.031, 0.012],
      i % 3 ? deep : sky,
      30,
      7
    )
  }
  // Reflected silhouettes inside the blue enamel.
  for (const a of [-1.06, 0.17, 1.67, 3.07]) {
    const p = (u, y, r) => [r * Math.sin(a + u), y, r * Math.cos(a + u)]
    m.oval(p(0, 5.63, 1.188), [0.179, 0.197, 0.141], 0x537391, [0.26, a, 0.28], 17)
    m.curl(
      [
        p(-0.56, 4.44, 1.24),
        p(0.11, 4.21, 1.18),
        p(0.23, 4.61, 1.29),
        p(-0.04, 5.08, 1.34),
        p(0, 5.44, 1.25),
      ],
      [0.05, 0.139, 0.186, 0.17, 0.084],
      deep,
      22,
      9
    )
    for (const d of [-1, 1])
      m.curl(
        [
          p(0.01, 5.28, 1.295),
          p(0.36 * d, 5.13, 1.323),
          p(0.422 * d, 5.48, 1.183),
          p(0.32 * d, 5.76, 1.105),
        ],
        [0.09, 0.06, 0.041, 0.014],
        0x6684a0,
        18,
        7
      )
  }
}
function silk(m) {
  const knots = [
    [-0.92, 8.92, 1.29],
    [-1.94, 8.29, 1.86],
    [-3.88, 6.15, 1.94],
    [-5.87, 4.1, 1.83],
    [-6.23, 1.7, 1.71],
    [-6.89, 0.42, 1.62],
    [-7.85, 0.094, 1.59],
  ]
  const path = new T.CatmullRomCurve3(knots.map((a) => new T.Vector3(...a)))
  const drape = (j, a) => {
    const t = j / 80,
      v = path.getPoint(t),
      tangent = path.getTangent(t)
    const width = 0.328 + 0.626 * t + 0.057 * Math.cos(t * 11)
    const b = width * Math.sin(a),
      fold = 0.138 * Math.cos(6 * a + 0.63 * Math.sin(9 * t)) + 0.054 * Math.sin(9 * a + 5 * t)
    const h = (0.29 + 0.51 * t + fold) * Math.cos(a)
    return [v.x - tangent.y * h, Math.max(-0.038, v.y + tangent.x * h), v.z + b]
  }
  rings(m, 81, 40, drape, (x, y, z) =>
    color(0xd99c89).lerp(color(cream), 0.356 + 0.156 * Math.sin(z * 19 + y * 1.19 + x * 0.58))
  )
  for (const a of [1.43, 1.78, 4.42, 4.72]) {
    const line = Array.from({ length: 41 }, (_, j) => drape(2 * j, a))
    m.curl(
      line,
      line.map(() => 0.021),
      ivory,
      78,
      5
    )
  }
}
function robes(m) {
  // A bird in a blue robe seated on the rim, with a braided waist cord.
  sweep(
    m,
    [
      [-0.137, 8.16, 0.16, 0.36, 0.41],
      [-0.21, 8.61, 0.2, 0.946, 0.798],
      [-0.34, 9.09, 0.22, 1.07, 0.942],
      [-0.47, 9.64, 0.198, 0.88, 0.79],
      [-0.56, 9.99, 0.197, 0.964, 0.694],
      [-0.611, 10.19, 0.259, 0.732, 0.59],
      [-0.774, 10.49, 0.252, 0.486, 0.437],
      [-0.966, 10.69, 0.23, 0.332, 0.38],
    ],
    glaze,
    35
  )
  for (const sign of [-1, 1]) {
    const points = Array.from({ length: 89 }, (_, j) => {
      const t = (j * TAU) / 88,
        r = 0.958 + 0.026 * sign * Math.cos(31 * t)
      return [
        -0.435 + Math.sin(t) * r,
        9.52 + 0.063 * Math.sin(t) + 0.027 * sign * Math.sin(31 * t),
        0.21 + 0.919 * r * Math.cos(t),
      ]
    })
    m.curl(
      points,
      points.map(() => 0.031),
      sign === 1 ? cream : 0x9e442e,
      164,
      6
    )
  }
  // Long angular knee, stocking and the small bronze foot.
  sweep(
    m,
    [
      [-0.31, 8.44, 0.452, 0.552, 0.441],
      [-1.22, 8.54, 0.896, 0.54, 0.444],
      [-2.366, 8.15, 1.27, 0.44, 0.389],
      [-2.514, 8, 1.3, 0.358, 0.312],
      [-2.448, 7.64, 1.3, 0.284, 0.243],
      [-2.09, 6.86, 1.32, 0.227, 0.185],
      [-1.94, 5.684, 1.41, 0.156, 0.151],
      [-1.97, 5.43, 1.41, 0.146, 0.131],
    ],
    glaze,
    22
  )
  m.lathe(
    [-1.97, 5.02, 1.41],
    [
      [0.046, 0],
      [0.226, 0.089],
      [0.217, 0.247],
      [0.16, 0.39],
      [0.226, 0.572],
      [0.191, 0.62],
      [0.12, 0.62],
    ],
    brass
  )
  for (const y of [5.12, 5.266, 5.58]) m.ring([-1.97, y, 1.41], 0.212, 0.021, edge)
  // Tapered sleeves return from the elbows to the plate and the bill.
  for (const [a, b, c] of [
    [
      [0.061, 10.032, 0.59],
      [0.528, 8.959, 1.735],
      [-0.934, 9.13, 1.68],
    ],
    [
      [-1.143, 9.936, 0.376],
      [-1.849, 9.27, 1.343],
      [-2.23, 10.469, 1.14],
    ],
  ]) {
    m.curl(
      [a, a.map((x, i) => x * 0.44 + b[i] * 0.56), b, c.map((x, i) => x * 0.61 + b[i] * 0.39), c],
      [0.332, 0.262, 0.204, 0.183, 0.112],
      glaze,
      34,
      19
    )
    m.oval(a, [0.296, 0.317, 0.298], woad, [], 22)
    for (let j = 0; j < 4; j++)
      m.curl(
        [
          c,
          [c[0] - 0.116, c[1] + 0.079, c[2] + 0.054 * j],
          [c[0] - 0.252, c[1] + 0.032 * j, c[2] + 0.156],
        ],
        [0.048, 0.033, 0.014],
        0xf2e0b5,
        9,
        6
      )
  }
}
function head(w, u, v, y) {
  const f = new Model(w, u, v, 'Птицеголовый князь · взгляд')
  const bone = 0xd4b986
  // Skull, hooked bill and the split underneath the mandible.
  sweep(
    f,
    [
      [-1.75, -0.11, 0.131, 0.012, 0.015],
      [-1.54, 0.079, 0.115, 0.113, 0.095],
      [-1.26, 0.159, 0.091, 0.212, 0.196],
      [-0.87, 0.149, 0.06, 0.271, 0.26],
      [-0.602, 0.209, 0.021, 0.452, 0.458],
      [-0.259, 0.316, 0, 0.649, 0.593],
      [0.104, 0.356, 0, 0.746, 0.679],
      [0.49, 0.443, 0, 0.572, 0.58],
      [0.74, 0.43, 0, 0.183, 0.293],
      [0.779, 0.452, 0, 0.015, 0.01],
    ],
    bone,
    36
  )
  f.curl(
    [
      [-1.686, -0.028, 0.157],
      [-1.468, 0.044, 0.125],
      [-1.179, 0.011, 0.113],
      [-0.843, -0.116, 0.119],
      [-0.535, -0.108, 0.107],
    ],
    [0.014, 0.058, 0.118, 0.163, 0.235],
    0xac804c,
    22,
    11
  )
  for (const side of [-1, 1]) {
    const p = (x, y, z) => [x, y, side * z]
    f.curl(
      [
        p(-1.709, -0.034, 0.092),
        p(-1.409, 0.06, 0.172),
        p(-1.082, 0.016, 0.239),
        p(-0.683, -0.082, 0.358),
      ],
      [0.016, 0.024, 0.037, 0.011],
      brown,
      16,
      7
    )
    f.oval(p(-0.99, 0.201, 0.256), [0.134, 0.037, 0.023], brown, [0, 0, 0.16], 13)
    for (let i = 0; i < 24; i++) {
      const a = (TAU * i) / 24,
        q = Math.sin(a),
        k = Math.cos(a)
      f.curl(
        [
          p(-0.209 + q * 0.351, 0.466 + k * 0.297, 0.472),
          p(-0.258 + q * 0.442, 0.434 + k * 0.442, 0.451),
          p(-0.446 + q * 0.591, 0.327 + k * 0.546, 0.396),
          p(-0.716 + q * 0.698, 0.27 + k * 0.66, 0.291),
        ],
        [0.036, 0.059, 0.036, 0.002],
        i % 3 ? ivory : 0x957f57,
        12,
        6
      )
    }
    f.ring(p(-0.154, 0.447, 0.627), 0.292, 0.065, 0x82552d, [0, 0, 0], 36)
    f.oval(p(-0.154, 0.447, 0.667), [0.268, 0.276, 0.132], ink, [], 32)
    f.ring(p(-0.154, 0.447, 0.762), 0.177, 0.018, 0x654721, [0, 0, 0], 28)
    f.oval(p(-0.201, 0.522, 0.801), [0.049, 0.054, 0.021], ivory, [], 13)
  }
  // Blackened, tilted cooking pot with two eyelets and a thick rolled rim.
  const start = f.shapes.length
  const iron = (x, y, z) =>
    color(0x413a2a).multiplyScalar(
      0.941 + 0.108 * Math.sin(y * 18) + 0.087 * Math.sin(z * 21) + 0.48 * Math.max(0, z)
    )
  f.lathe(
    [0, 0, 0],
    [
      [0.82, 0],
      [0.887, 0.061],
      [0.894, 0.147],
      [0.811, 0.204],
      [0.866, 0.422],
      [0.837, 0.814],
      [0.721, 1.134],
      [0.534, 1.304],
      [0.214, 1.411],
      [0.005, 1.436],
    ],
    iron,
    66
  )
  for (const h of [0.067, 0.201]) f.ring([0, h, 0], h < 0.1 ? 0.883 : 0.818, 0.038, 0x736142)
  f.lathe(
    [0, 1.377, 0],
    [
      [0.162, 0],
      [0.091, 0.114],
      [0.155, 0.189],
      [0.118, 0.275],
      [0, 0.292],
    ],
    brass
  )
  for (const sign of [-1, 1]) {
    f.ring([0, 0.633, 0.873 * sign], 0.144, 0.041, 0x98835e, [0, 0, 0])
    for (let j = -2; j <= 2; j++)
      f.oval(
        [j * 0.201, 0.282, sign * Math.sqrt(0.82 ** 2 - (j * 0.201) ** 2)],
        [0.041, 0.045, 0.043],
        0x99805c,
        [],
        9
      )
  }
  for (const g of f.shapes.slice(start)) g.rotateZ(-0.681).translate(0.209, 0.762, -0.097)
  const o = f.place(1, 0, 0, y + 10.341)
  o.position.x -= 1.06
  o.position.z += 0.28
  w.animate.push((t) => {
    o.rotation.y = -0.067 + 0.138 * drift(t, 191, 12, 4.19)
    o.rotation.z = 0.039 * Math.sin(t * 0.673) + 0.016 * drift(t, 191, 16, 2.1)
  })
  return o
}
export function prince(w, u, v) {
  const m = new Model(w, u, v, 'Птицеголовый князь на стуле')
  throne(m, w, u, v)
  silk(m)
  robes(m)
  m.place()
  for (const [x, z, r] of [
    [-7.48, 1.61, 0.64],
    [-6.56, 1.69, 0.77],
  ])
    w.block(X(u) + x, Z(v) + z, r)
  return head(w, u, v, base(u, v))
}
