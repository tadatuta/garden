import { judgement } from './judgement.js'
import * as T from 'three'
import { Model, ivory, gold, brown, ink, cream } from './art.js'
import { X, Z, base } from './map.js'
import { TAU, color } from '../paint.js'
import { sweep, rings } from './sculpt.js'
import { attach, assign, bind, pivot, pulse } from './rig.js'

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
  m.lathe(
    [0, 0, 0],
    [
      [0.001, 6.337],
      [0.86, 6.271],
      [0.93, 6.241],
      [1.049, 6.296],
      [1.49, 6.282],
      [1.618, 6.317],
      [1.65, 6.432],
    ],
    (x, y, z) => color(Math.hypot(x, z) < 0.99 ? deep : 0x804420),
    68
  )
  judgement(w, u, v)
}
function silk(m) {
  const knots = [
    [-0.92, 8.92, 1.29],
    [-2.32, 8.29, 1.178],
    [-4.265, 6.15, 1.21],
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
  for (const d of [-1, 1]) {
    const x = -2.101 + d * 0.252,
      z = 1.19 + d * 0.245
    m.lathe(
      [x, 0, z],
      [
        [0.021, 4.613],
        [0.214, 4.743],
        [0.269, 4.943],
        [0.242, 5.194],
        [0.183, 5.323],
        [0.189, 5.445],
        [0.221, 5.517],
        [0.164, 5.526],
        [0.135, 5.353],
      ],
      d < 0 ? 0x83801a : 0xb48b23,
      33
    )
    for (let i = 0; i < 6; i++) m.ring([x, 5.041 + i * 0.085, z], 0.254 - 0.015 * i, 0.012, 0xefbe4f)
    m.ring([x - 0.19, 5.312, z], 0.123, 0.028, 0xae8624, [0, 0, 0], 17)
    if (d < 0)
      m.curl(
        [
          [-2.071, 8.274, 0.789],
          [-2.866, 7.914, 0.761],
          [-2.594, 6.73, 0.913],
          [x, 5.357, z],
        ],
        [0.264, 0.281, 0.175, 0.135],
        glaze,
        28,
        13
      )
  }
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
      [-3.474, 10.071, 0.911],
    ],
  ]) {
    const first = m.shapes.length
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
    if (c[1] > 10) {
      for (const g of m.shapes.slice(first))
        bind(g, 0, 21, (x) => 1 - T.MathUtils.smoothstep(x, -3.09, -1.856))
    }
  }
}
// Position down the captive's spine, then along each shin. The jaw
// closes progressively, so the heels still occupy their full length
// while the shoulders have already gone inside the head.
const spine = [-0.546, -1.306, -2.02, -2.754, -3.148, -3.619, -4.105]
const limbs = [
  [16, 22, 23, 24, 25, 26, 27],
  [16, 22, 23, 24, 28, 29, 30],
]
function follow(g, joints) {
  const p = g.attributes.position
  const weights = bind(g, 16).attributes.joints
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i)
    let j = 0
    while (j + 2 < spine.length && x < spine[j + 1]) j++
    const blend = T.MathUtils.clamp((x - spine[j]) / (spine[j + 1] - spine[j]), 0, 1)
    weights.setXYZ(i, joints[j], joints[j + 1], Math.round(255 * blend))
  }
}

function feed(b, pose) {
  const { t, swallow, lift, flutter, bill, carry } = pose
  const kick = flutter * Math.sin(4.82 * t)
  const strength =
    t < 16
      ? 1 - T.MathUtils.smootherstep(swallow, 0.56, 0.985)
      : T.MathUtils.smootherstep(lift, 0.04, 0.51)
  for (let side = 0; side < 2; side++) {
    const knee = b[17 + side]
    pivot(
      knee,
      b[0],
      [-2.754, side === 0 ? -0.355 : -0.223, side === 0 ? -0.016 : 0.378],
      0,
      (side === 0 ? 0.08 : -0.07) * bill * strength,
      (side === 0 ? -0.216 : 0.279) * kick * strength
    )
    for (let j = side === 0 ? 0 : 4; j < spine.length; j++) {
      const m = b[limbs[side][j]]
      const x = spine[j]
      if (t < 16) {
        const target = x + 4.126 * swallow
        const inside =
          T.MathUtils.smootherstep(target, -0.82, -0.06) * T.MathUtils.smootherstep(swallow, 0, 0.11)
        const width = 1 - 0.999 * inside
        m.makeScale(1, width, width).setPosition(
          Math.min(-0.022, target) - x,
          0.284 * inside + 0.072 * bill * width,
          -0.045 * inside
        )
      } else {
        // A fresh victim is lifted from the shadow under the chin, feet
        // trailing over the moving sleeve. The transfer is hidden in the robe.
        const width = 0.001 + 0.999 * Math.sqrt(lift)
        m.makeScale(Math.max(0.001, lift), width, width).setPosition(
          0.29 * (1 - lift),
          -(1 - lift) * (0.78 - 0.192 * x * Math.sqrt(lift)),
          0.32 * (1 - lift)
        )
      }
      if (j >= 4) m.multiply(knee)
    }
  }
  pivot(b[21], b[0], [-1.849, 9.27, 1.343], 0, 0, carry, 0.283 * bill, 0, -0.17 * bill)
}
function captive(f) {
  const skin = 0xecc9a0
  const first = f.shapes.length
  // The torso disappears between the jaws. The legs extend over the
  // blue gauntlet with the heels lifted and the toes pointing down.
  sweep(
    f,
    [
      [-0.577, 0.07, 0.129, 0.136],
      [-0.938, -0.025, 0.188, 0.273, 0.306],
      [-1.283, 0.028, 0.198, 0.263, 0.314],
      [-1.58, 0.101, 0.183, 0.21, 0.249],
      [-1.872, 0.137, 0.177, 0.242, 0.277],
      [-2.058, 0.094, 0.167, 0.255, 0.32],
      [-2.19, 0.012, 0.138, 0.167, 0.237],
    ],
    skin,
    24
  )
  follow(f.shapes[first], limbs[0])
  for (const d of [-1, 1]) {
    const start = f.shapes.length
    const z = 0.181 + d * 0.197,
      h = 0.066 * d
    sweep(
      f,
      [
        [-1.933, 0.111, z, 0.129],
        [-2.076, 0.092, z, 0.201],
        [-2.25, -0.072, z, 0.183],
        [-2.546, -0.244 + h, z, 0.149],
        [-2.722, -0.289 + h, z, 0.137],
        [-2.838, -0.272 + h, z, 0.122],
        [-3.105, -0.186 + h, z, 0.13],
        [-3.484, -0.133 + h, z, 0.091],
        [-3.746, -0.078 + h, z, 0.074],
        [-3.821, -0.059 + h, z, 0.093],
        [-3.897, -0.112 + h, z, 0.087],
        [-4.013, -0.257 + h, z, 0.063, 0.093],
        [-4.049, -0.344 + h, z, 0.029, 0.091],
      ],
      skin,
      21
    )
    for (let i = -2; i <= 2; i++)
      f.oval(
        [-4.043, -0.337 + h + 0.006 * i, z + 0.033 * i],
        [0.042, 0.06, 0.021],
        skin,
        [0, 0, -0.356],
        10
      )
    for (const g of f.shapes.slice(start)) follow(g, limbs[d < 0 ? 0 : 1])
    f.curl(
      [
        [-0.36, -0.26, 0.462 * d],
        [-0.754, -0.423, 0.394 * d],
        [-1.274, -0.683, 0.32 * d],
        [-1.543, -0.855, 0.207 * d],
      ],
      [0.184, 0.136, 0.069, 0.004],
      0x3d3425,
      17,
      9
    )
    f.curl(
      [
        [0.581, 1.251, 0.873 * d - 0.097],
        [0.784, 0.408, 0.828 * d],
        [0.584, -0.182, 0.699 * d],
        [-0.25, -0.705, 0.642 * d],
        [-0.917, -0.791, 0.251 * d],
        [-1.181, -0.664, 0],
      ],
      [0.044, 0.046, 0.04, 0.039, 0.043, 0.025],
      0x342f20,
      32,
      9
    )
  }
  const flock = []
  // Interrupted fan of small black silhouettes, modelled on both sides.
  for (const [x, y, z, roll, s] of [
    [-2.016, 0.387, 0.373, -0.48, 0.61],
    [-2.459, 0.624, 0.184, 0.29, 0.89],
    [-3.189, 0.876, 0.389, -0.034, 1.11],
    [-3.947, 0.776, -0.056, 0.474, 0.84],
    [-3.641, 1.499, -0.263, -0.537, 1.04],
  ]) {
    const slot = 1 + flock.length * 3
    flock.push({ point: [x, y, z], slot, roll })
    const j = f.shapes.length
    const soot = 0x151314
    f.oval([0, 0, 0], [0.176, 0.076, 0.078], soot, [], 12)
    f.oval([-0.147, 0.065, 0], [0.073, 0.071, 0.065], soot, [], 10)
    f.rod([-0.185, 0.064, 0], [-0.296, 0.049, 0], 0.029, 0.001, soot)
    for (const d of [-1, 1]) {
      f.rod([0.087, 0, 0], [0.371, 0.059, 0.078 * d], 0.052, 0.003, soot)
      const wing = f.shapes.length
      for (let i = 0; i < 5; i++)
        f.curl(
          [
            [-0.074, 0, 0],
            [0.035 * i - 0.128, 0.119, 0.201 * d],
            [0.037 * i - 0.14, 0.215, 0.318 * d],
            [0.071 * i - 0.153, 0.346 - i * 0.026, 0.532 * d],
          ],
          [0.053, 0.069, 0.045, 0.002],
          soot,
          9,
          6
        )
      assign(f, wing, slot + (d < 0 ? 1 : 2))
    }
    assign(f, j, slot)
    for (const g of f.shapes.slice(j))
      g.scale(s, s, s)
        .rotateX(roll + 0.53)
        .rotateZ(roll)
        .translate(x, y, z)
  }
  return flock
}

// The clutch in the left gauntlet follows the bill on the way up,
// empty on the way down. Keep the right hand and the long seat cloth fixed.
function feedArms(w, m) {
  assign(m, 0, 0)
  const chair = m.place()
  chair.material = w.tableau
  w.judgement.chair = chair
  // This is part of the prince, sharing his palette and acoustic source.
  return chair
}
function head(w, u, v, y, chair) {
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
  const lowerBill = f.curl(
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
  bind(lowerBill, 19)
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
    bind(f.shapes.at(-1), 19)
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
    const eye = f.shapes.length
    f.ring(p(-0.154, 0.447, 0.627), 0.292, 0.065, 0x82552d, [0, 0, 0], 36)
    f.oval(p(-0.154, 0.447, 0.667), [0.268, 0.276, 0.132], ink, [], 32)
    f.ring(p(-0.154, 0.447, 0.762), 0.177, 0.018, 0x654721, [0, 0, 0], 28)
    f.oval(p(-0.201, 0.522, 0.801), [0.049, 0.054, 0.021], ivory, [], 13)
    assign(f, eye, 20)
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
  const flock = captive(f)
  assign(f, 0, 0)
  const o = f.place(1, 0, 0, y + 10.341)
  o.position.x -= 1.06
  o.position.z += 0.28
  o.material = w.tableau
  w.judgement.head = o
  const actor = attach(w, o, ({ b }) => {
    const { flutter, t, jaw } = w.judgement.pose
    pivot(b[19], b[0], [-0.591, -0.084, 0.07], 0, 0, 0.312 * jaw)
    const closed = 0.78 * (pulse(t, 7.61, 7.83, 8.08, 8.71) + pulse(t, 23.26, 23.49, 23.57, 24.08))
    b[20].makeScale(1, 1 - closed, 1).setPosition(0, 0.447 * closed, 0)
    const orbit = TAU * T.MathUtils.smootherstep(t, 4, 28)
    const fan = 1.08 + 0.071 * Math.sin(2.11 * t)

    for (const { point, slot, roll } of flock) {
      const beat = flutter * Math.sin((6.58 + roll) * t + slot * 1.743)
      pivot(
        b[slot],
        b[0],
        point,
        0.11 * beat,
        roll * 0.203 * flutter,
        -0.107 * flutter,
        -0.341 * flutter - fan * (1 - Math.cos(orbit)),
        0.379 * flutter + 0.073 * beat + (1.01 + roll * 0.64) * (1 - Math.cos(orbit)),
        roll * 0.481 * flutter + 1.042 * Math.sin(orbit)
      )
      pivot(b[slot + 1], b[slot], point, 0.61 * beat)
      pivot(b[slot + 2], b[slot], point, -0.61 * beat)
    }
  })
  chair.onBeforeRender = o.onBeforeRender
  w.judgement.arm = actor.b[21]
  w.judgement.heel = actor.b[30]
  w.animate.push(() => {
    feed(actor.b, w.judgement.pose)
    const { bill, breath, jaw } = w.judgement.pose
    o.rotation.y = -0.067 + 0.118 * bill
    o.rotation.z = -0.149 * bill + 0.052 * breath + 0.041 * jaw
  })
  return o
}
export function prince(w, u, v) {
  const m = new Model(w, u, v, 'Птицеголовый князь на стуле')
  throne(m, w, u, v)
  silk(m)
  robes(m)
  const chair = feedArms(w, m)
  for (const [x, z, r] of [
    [-7.48, 1.61, 0.64],
    [-6.56, 1.69, 0.77],
  ])
    w.block(X(u) + x, Z(v) + z, r)
  return head(w, u, v, base(u, v), chair)
}
