import { CatmullRomCurve3, Euler, MathUtils, Matrix4, Object3D, Vector3 } from 'three'
import { clamp, color, fb, mix, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { pulse, random } from '../rig.js'
import { join, rings, sweep } from '../sculpt.js'

const ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const soot = 0x211b17
const silver = 0xc5c3ad
const sides = [-1, 1]

function fur(x, y, z) {
  const grain = 0.08 * Math.sin(69 * z + 19 * x + 13 * y) + 0.15 * fb(22 * x - 13 * y, 29 * z)
  const glint = 0.34 * bell((z - 1.34) / 0.29) * (0.7 + 0.3 * Math.cos(9 * y))
  return color(soot).lerp(color(0x65574a), clamp(0.12 + grain + glint))
}

function trunk(m, floor) {
  // Height above the ground, dorsal radius, ventral radius and half width.
  const profile = [
    [-1.47, 1.18, 0.009, 0.013, 0.012],
    [-1.36, 1.18, 0.19, 0.195, 0.232],
    [-1.16, 1.135, 0.27, 0.271, 0.305],
    [-0.91, 1.083, 0.293, 0.259, 0.298],
    [-0.655, 1.008, 0.306, 0.297, 0.337],
    [-0.39, 0.918, 0.308, 0.323, 0.364],
    [-0.14, 0.836, 0.299, 0.298, 0.352],
    [0.09, 0.794, 0.275, 0.256, 0.306],
    [0.29, 0.795, 0.236, 0.218, 0.213],
    [0.46, 0.8, 0.115, 0.105, 0.08],
    [0.505, 0.8, 0.002, 0.003, 0.004],
  ].map(([x, y, up, down, width]) => [x, floor(x, 1.05) + y, up, down, width])

  const section = (x, a) => {
    const i = profile.findIndex(([u]) => u >= x - 1e-8)
    const p = profile[Math.max(0, i - 1)],
      q = profile[i]
    const t = clamp((x - p[0]) / (q[0] - p[0] || 1))
    const nodes = [profile[Math.max(0, i - 2)], p, q, profile[Math.min(profile.length - 1, i + 1)]]
    const sample = (k) => {
      const before = 2 * p[k] - nodes[0][k] - q[k]
      const after = 2 * q[k] - p[k] - nodes[3][k]
      return mix(p[k], q[k], t) + 0.5 * t * (1 - t) * mix(before, after, t)
    }
    const ny = Math.cos(a)
    const nz = Math.sin(a)
    return [
      x,
      sample(1) + ny * sample(ny > 0 ? 2 : 3) * (1 + 0.019 * Math.sin(17 * x + 2 * a)),
      1.05 + nz * sample(4) * (1 + 0.021 * Math.cos(21 * x - 2 * a)),
    ]
  }
  const rows = m.world.cpu ? 35 : 64
  const n = m.world.cpu ? 32 : 56
  rings(
    m,
    rows,
    n,
    (j, a) => section(mix(profile[0][0], profile.at(-1)[0], j / (rows - 1)), a),
    (x, y, z, i) => {
      const a = ((i % n) * TAU) / n
      const flank = 0.5 - 0.5 * Math.cos(a)
      const edge = 0.524 - 0.09 * Math.sin(3.8 * x + 1.3) + 0.04 * fb(26 * x, 28 * z)
      const patch =
        ease(flank, edge - 0.12, edge + 0.12) * ease(x, -1.08, -0.72) * (1 - ease(x, 0.15, 0.44))
      const fine = 0.087 * Math.sin(77 * y + 14 * x - 19 * z) + 0.15 * fb(16 * x, 31 * z + 16 * y)
      const undercoat = color(0xdccba0).lerp(color(0x8f7661), clamp(0.21 + fine - 0.54 * (z - 1.05)))
      return fur(x, y, z).lerp(undercoat, patch)
    }
  )
  return section
}

function mail(m, section) {
  const frame = new Matrix4()
  for (let row = -6; row <= 7; row++) {
    for (let col = 0; col < 10; col++) {
      const k = 10 * (row + 6) + col
      const x = -1.055 + 0.122 * col + ((row + 6) % 2) * 0.054 + 0.013 * (random(k, 5) - 0.5)
      const a = 0.307 * row + 0.025 * (random(k, 6) - 0.5)
      const shape = ((x + 0.48) / 0.672) ** 2 + ((a - 0.14) / 2.22) ** 2
      if (shape > 1.02 + 0.19 * random(k, 8)) continue
      const p = new Vector3(...section(x, a))
      const dx = new Vector3(...section(x + 0.008, a)).sub(p).normalize()
      const da = new Vector3(...section(x, a + 0.009)).sub(p).normalize()
      const normal = da.cross(dx).normalize()
      const up = normal.clone().cross(dx)
      const wear = random(k, 13)
      const radius = 0.051 + 0.013 * random(k, 21) - 0.009 * ease(shape, 0.83, 1.15)
      const link = m.ring(
        [0, 0, 0],
        radius,
        0.006 + 0.003 * wear,
        (u, v, depth) => {
          const a = Math.atan2(v, u)
          const bevel = ease(Math.hypot(u, v) - radius, -0.006, 0.007)
          const glint = Math.max(0, Math.cos(a - 2.12 + 0.43 * wear)) ** 8
          const bounce = Math.max(0, Math.cos(a + 0.56)) ** 14
          return color(0x2d2926).lerp(
            color(silver),
            clamp(
              0.132 + 0.18 * wear + (0.3 + 0.34 * wear) * glint + 0.19 * bounce + 0.19 * bevel + 3 * depth
            )
          )
        },
        [0, 0, 0],
        20
      )
      link.scale(1, 0.86 + 0.11 * wear, 1)
      link.rotateX((col % 2 ? 0.33 : -0.33) + 0.12 * (wear - 0.5))
      link.rotateZ(0.21 * (wear - 0.5))
      frame.makeBasis(dx, up, normal).setPosition(p.addScaledVector(normal, 0.018))
      link.applyMatrix4(frame)
    }
  }
}

function legs(m, floor) {
  const n = m.world.cpu ? 14 : 24
  for (const z of [0.75, 1.33]) {
    for (const hind of [true, false]) {
      const x = hind ? -1.19 : 0.06
      const far = z < 1
      const ground = floor(x, z)
      const set = hind
        ? [
            [-0.15, 1.29, -0.29, 0.032, 0.04],
            [-0.135, 1.18, -0.19, 0.195, 0.153],
            [-0.08, 1.025, -0.025, 0.236, 0.187],
            [-0.017, 0.856, 0.065, 0.197, 0.159],
            [0.116, 0.684, 0.078, 0.155, 0.114],
            [0.093, 0.533, 0.059, 0.123, 0.089],
            [-0.048, 0.393, 0.017, 0.092, 0.071],
            [-0.1, 0.283, 0.012, 0.064, 0.062],
            [-0.07, 0.221, 0.004, 0.059, 0.058],
            [-0.043, 0.143, 0, 0.056, 0.056],
          ]
        : [
            [0.163, 0.961, -0.29, 0.036, 0.043],
            [0.139, 0.871, -0.17, 0.159, 0.13],
            [0.079, 0.748, -0.024, 0.172, 0.137],
            [-0.062, 0.627, 0.04, 0.145, 0.115],
            [-0.091, 0.494, 0.044, 0.116, 0.086],
            [-0.065, 0.381, 0.041, 0.08, 0.062],
            [-0.04, 0.266, 0.012, 0.063, 0.051],
            [-0.021, 0.19, 0.003, 0.057, 0.052],
            [-0.028, 0.111, 0, 0.058, 0.061],
          ]
      const coat = (u, v, w) =>
        fur(u, v, w).lerp(
          color(far ? 0x5c5141 : 0x98877a),
          clamp(
            0.38 * bell((u - x + 0.055) / 0.067) * bell((v - ground - 0.32) / 0.23) +
              0.12 * fb(34 * w, 19 * v)
          )
        )
      const legStart = m.shapes.length
      const skin = sweep(
        m,
        set.map(([u, y, v, r, d]) => {
          const inner = far ? 0.72 + 0.28 * ease(y, 0.58, 0.83) : 1
          return [x + u, ground + y, z + (far ? -v * inner : v), r, d * inner]
        }),
        coat,
        n
      )
      join(skin, [x + (hind ? -0.12 : 0.11), ground + (hind ? 1.12 : 0.83), 1.05], [0.31, 0.32, 0.37])
      for (const j of [-1, 0, 1]) {
        const toe = z + 0.056 * j
        const tip = x + 0.125 - 0.018 * Math.abs(j)
        const y = floor(tip, toe)
        m.oval([tip - 0.066, y + 0.045, toe], [0.079, 0.045, 0.033], coat, [0, -0.085 * j, 0.025], 13)
        m.curl(
          [
            [tip - 0.025, y + 0.046, toe],
            [tip + 0.018, y + 0.027, toe],
            [tip + 0.033, y + 0.011, toe],
          ],
          [0.018, 0.013, 0.001],
          0x302921,
          7,
          6
        )
      }
      m.oval([x - 0.045, ground + 0.068, z], [0.105, 0.07, 0.077], coat, [0, 0, -0.12], 16)
      for (const g of m.shapes.slice(legStart)) {
        const p = g.attributes.position
        let corrected = false
        for (let i = 0; i < p.count; i++) {
          if (p.getY(i) > ground + 0.14) continue
          const sole = floor(p.getX(i), p.getZ(i)) + 0.0002
          if (p.getY(i) >= sole) continue
          p.setY(i, sole)
          corrected = true
        }
        if (corrected) g.computeVertexNormals()
      }
    }
  }
}

function neck(m, floor) {
  const level = floor(0.94, 0.16) + 0.545
  sweep(
    m,
    [
      [0.07, floor(0.07, 1.05) + 0.845, 1.05, 0.187, 0.225],
      [0.211, floor(0.211, 0.945) + 0.82, 0.945, 0.218, 0.212],
      [0.333, level + 0.359, 0.798, 0.186, 0.194],
      [0.405, level + 0.328, 0.681, 0.153, 0.165],
      [0.46, level + 0.32, 0.582, 0.102, 0.114],
    ],
    (x, y, z) => fur(x, y, z).lerp(color(0xc0a977), 0.65 * bell((y - level - 0.15) / 0.066)),
    m.world.cpu ? 19 : 28
  )
}

function tail(m) {
  const points = [
    [0.03, -0.045, -0.022, 0.121, 0.101],
    [-0.11, 0.04, -0.008, 0.116, 0.091],
    [-0.23, 0.216, 0.016, 0.106, 0.078],
    [-0.407, 0.383, 0.041, 0.092, 0.067],
    [-0.661, 0.493, 0.072, 0.08, 0.057],
    [-0.94, 0.533, 0.096, 0.068, 0.048],
    [-1.199, 0.489, 0.124, 0.059, 0.04],
    [-1.385, 0.341, 0.135, 0.048, 0.032],
    [-1.467, 0.133, 0.142, 0.039, 0.027],
    [-1.422, -0.053, 0.139, 0.031, 0.022],
    [-1.281, -0.151, 0.132, 0.024, 0.017],
    [-1.131, -0.142, 0.127, 0.016, 0.012],
    [-1.044, -0.073, 0.119, 0.009, 0.007],
    [-1.025, 0.006, 0.109, 0.001, 0.001],
  ]
  const curve = new CatmullRomCurve3(points.map(([x, y, z]) => new Vector3(x, y, z)))
  const crossSection = (t) => {
    const j = t * (points.length - 1)
    const a = points[Math.floor(j)]
    const b = points[Math.min(points.length - 1, Math.ceil(j))]
    const normal = curve
      .getTangent(t)
      .cross(new Vector3(0, 0, 1))
      .normalize()
    return [curve.getPoint(t), normal, mix(a[3], b[3], j % 1), mix(a[4], b[4], j % 1)]
  }
  const stride = m.world.cpu ? 2 : 3
  const count = 1 + stride * (points.length - 1)
  sweep(
    m,
    Array.from({ length: count }, (_, i) => {
      const [p, , r, d] = crossSection(i / (count - 1))
      return [...p.toArray(), r, d]
    }),
    (x, y, z) =>
      color(0x181614).lerp(
        color(0x777167),
        clamp(0.09 + 0.15 * Math.sin(21 * z + 17 * x - 8 * y) + 0.13 * fb(44 * z, 32 * x))
      ),
    m.world.cpu ? 11 : 18
  )
  const stripe = []
  for (let i = 0; i < 17; i++) {
    const t = 0.05 + 0.94 * (i / 16)
    const [p, n, r, d] = crossSection(t)
    stripe.push([
      p.x + 0.59 * r * n.x,
      p.y + 0.59 * r * n.y,
      p.z + 0.818 * d,
      (0.003 + 0.05 * r) * (0.28 + 0.72 * Math.sin(Math.PI * t) ** 0.6),
    ])
  }
  sweep(m, stripe, 0x796f58, 6)
  for (let i = 0; i < 17; i++) {
    const t = 0.105 + i * 0.044 + 0.005 * (random(i, 47) - 0.5)
    const [p, n, r, d] = crossSection(t)
    const bead = (0.019 + 0.013 * random(i, 42)) * (1 - 0.43 * ease(t, 0.6, 0.87))
    p.addScaledVector(n, r + 0.48 * bead)
    p.z += d * (0.17 + 0.36 * random(i, 51))
    const pearly = (x, y, z) =>
      color(0x746a51).lerp(
        color(0xe2daca),
        clamp(0.45 + ((y - p.y) * 0.58 + (z - p.z) * 0.51 - (x - p.x) * 0.41) / bead)
      )
    m.oval(p.toArray(), [bead, bead * 0.9, bead * 0.91], pearly, [0, 0, -0.35], 12)
  }
}

function head(m) {
  const skin = (x, y, z) => {
    const bridge = 0.53 * bell((x - 0.552) / 0.143) * bell((y + 0.117) / 0.12)
    const grain = 0.13 * fb(27 * x - 23 * y, 50 * z) + 0.074 * Math.sin(121 * z + 24 * y + 16 * x)
    const throat = 0.28 * bell((x - 0.055) / 0.133) * bell((y + 0.14) / 0.063)
    return color(0x221c18).lerp(color(0x8b8173), clamp(0.09 + bridge + grain + throat))
  }
  const n = m.world.cpu ? 16 : 26
  sweep(
    m,
    [
      [-0.146, 0.005, 0, 0.03, 0.058],
      [-0.099, 0.01, 0, 0.128, 0.142],
      [-0.025, 0.015, 0, 0.182, 0.185],
      [0.066, 0.022, 0, 0.193, 0.203],
      [0.171, 0.01, 0, 0.176, 0.192],
      [0.254, -0.029, 0, 0.142, 0.165],
      [0.326, -0.063, 0, 0.113, 0.132],
      [0.404, -0.107, 0, 0.093, 0.104],
      [0.478, -0.132, 0, 0.082, 0.09],
      [0.555, -0.161, 0, 0.071, 0.081],
      [0.636, -0.186, 0, 0.056, 0.075],
      [0.671, -0.198, 0, 0.043, 0.062],
      [0.704, -0.207, 0, 0.003, 0.008],
    ],
    skin,
    n
  )
  const leather = (x, y, z) =>
    color(0x25201d).lerp(
      color(0xafa497),
      clamp(
        0.32 * bell((y + 0.171) / 0.025) + 0.23 * bell((x - 0.721) / 0.022) + 0.2 * fb(x * 70, z * 83)
      )
    )
  m.oval([0.658, -0.193, 0], [0.064, 0.05, 0.079], leather, [0, 0, -0.39], 19)
  m.curl(
    [
      [0.718, -0.2, 0],
      [0.717, -0.223, 0],
      [0.702, -0.244, 0],
    ],
    [0.003, 0.005, 0.002],
    0x29211e,
    9,
    5
  )
  for (const d of sides) {
    m.oval([0.704, -0.188, d * 0.045], [0.016, 0.014, 0.022], 0x201715, [0, -0.46 * d, -0.26], 12)
    m.curl(
      [
        [0.691, -0.174, d * 0.024],
        [0.692, -0.173, d * 0.044],
        [0.674, -0.186, d * 0.055],
      ],
      [0.001, 0.005, 0.001],
      0x81766c,
      10,
      6
    )
    m.oval([0.284, -0.123, d * 0.101], [0.138, 0.091, 0.069], skin, [0, -0.19 * d, -0.31], 20)
    m.curl(
      [
        [0.264, -0.151, d * 0.154],
        [0.341, -0.174, d * 0.124],
        [0.459, -0.204, d * 0.104],
        [0.583, -0.225, d * 0.083],
        [0.688, -0.241, d * 0.041],
        [0.712, -0.238, 0],
      ],
      [0.006, 0.011, 0.01, 0.009, 0.008, 0.004],
      0x231814,
      23,
      7
    )
    for (let j = 0; j < 8; j++) {
      const x = 0.417 + 0.025 * j + 0.016 * random(j, 53)
      const y = -0.145 - 0.005 * j - 0.023 * random(j, 54)
      const z = d * (0.097 - 0.004 * j + 0.009 * random(j, 55))
      m.oval([x, y, z], [0.004, 0.0035, 0.0028], 0x463a2f, [], 7)
    }
  }
}

function lowerJaw(m) {
  // Modelled from the hinge. The end of the lower lip is the contact point.
  sweep(
    m,
    [
      [0.016, 0.03, 0, 0.061, 0.098],
      [0.079, 0.018, 0, 0.062, 0.119],
      [0.17, -0.015, 0, 0.052, 0.101],
      [0.268, -0.031, 0, 0.041, 0.079],
      [0.356, -0.054, 0, 0.034, 0.065],
      [0.42, -0.071, 0, 0.034, 0.052],
      [0.471, -0.088, 0, 0.025, 0.031],
      [0.493, -0.107, 0, 0.015, 0.015],
      [0.503, -0.117, 0, 0.005, 0.005],
    ],
    (x, y, z) =>
      color(0x2b2019).lerp(
        color(0x867664),
        clamp(0.27 + 0.13 * Math.cos(28 * y + 44 * z) + 0.18 * fb(41 * x, 27 * z))
      ),
    m.world.cpu ? 13 : 20
  )
  m.oval([0.269, 0.006, 0], [0.188, 0.02, 0.067], 0x392720, [0, 0, -0.19], 15)
}

function eyeSocket(m, d) {
  m.oval([0.204, 0.025, d * 0.167], [0.08, 0.058, 0.039], 0x31251c, [0, 0.23 * d, -0.38], 18)
  for (const sign of [-1, 1]) {
    m.curl(
      [
        [0.164, 0.021, d * 0.188],
        [0.199, 0.022 + sign * 0.024, d * 0.204],
        [0.227, 0.019 + sign * 0.02, d * 0.2],
        [0.246, 0.006, d * 0.182],
      ],
      [0.003, 0.007, 0.007, 0.002],
      sign > 0 ? 0x524638 : 0x362b22,
      14,
      6
    )
  }
}

function pupil(m, d) {
  m.oval([0, 0, 0], [0.035, 0.021, 0.016], 0xaa9581, [0, -0.28 * d, -0.24], 17)
  m.oval([0.007, -0.001, d * 0.007], [0.027, 0.021, 0.014], 0x493322, [0, -0.29 * d, -0.22], 16)
  m.oval([0.014, -0.002, d * 0.015], [0.016, 0.017, 0.008], 0x140e0a, [0, -0.23 * d, -0.23], 12)
  m.oval([0.019, 0.008, d * 0.023], [0.009, 0.008, 0.005], 0xe2d8bf, [], 8)
}

function ear(m, d) {
  // Elliptical cross sections under a set of longer, separately raised locks.
  const profile = [
    [0, 0.027, 0, 0.025, 0.021],
    [-0.006, 0.023, 0.053, 0.096, 0.041],
    [-0.035, -0.049, 0.098, 0.143, 0.055],
    [-0.055, -0.139, 0.111, 0.131, 0.042],
    [-0.07, -0.227, 0.117, 0.112, 0.031],
    [-0.111, -0.311, 0.127, 0.094, 0.02],
    [-0.167, -0.386, 0.139, 0.069, 0.014],
    [-0.224, -0.431, 0.153, 0.036, 0.008],
    [-0.24, -0.441, 0.153, 0.002, 0.002],
  ]
  const sample = (j, a) => {
    const k = Math.floor(j)
    const t = j - k
    const p = profile[k]
    const q = profile[Math.min(8, k + 1)]
    const [x, y, z, rx, rz] = p.map((v, i) => mix(v, q[i], t))
    const ripple = 1 + 0.043 * Math.cos(11 * a + 0.5 * j) * Math.sin((Math.PI * j) / 8)
    return [
      x + rx * Math.cos(a) * (d > 0 ? 1.12 : 1),
      (y + 0.23 * rx * Math.cos(a)) * (d > 0 ? 0.94 : 0.49),
      d * (z + rz * Math.sin(a) * ripple) * (d > 0 ? 1 : 0.69),
    ]
  }
  const pigment = (x, y, z, strand) => {
    const sheen = bell((y + 0.12) / 0.18) * bell((x + 0.08) / 0.123)
    return color(0x211f1b).lerp(
      color(0x9d9888),
      clamp(0.08 + 0.37 * sheen + 0.36 * strand + 0.11 * fb(47 * x, 33 * y + z))
    )
  }
  const rows = m.world.cpu ? 17 : 33
  const wedges = m.world.cpu ? 28 : 58
  rings(
    m,
    rows,
    wedges,
    (j, a) => sample((8 * j) / (rows - 1), d * a),
    (x, y, z, i) => {
      const a = (d * TAU * (i % wedges)) / wedges
      const strand =
        Math.max(0, Math.sin(a)) *
        (0.29 + 0.58 * Math.cos(9 * a + 0.56 * Math.sin(10 * y)) ** 6) *
        (0.83 + 0.17 * Math.sin(5 * a + 9 * y))
      return pigment(x, y, z, strand)
    }
  )
  const hairs = m.world.cpu ? 7 : 12
  for (let i = 0; i < hairs; i++) {
    const a = 0.08 + (Math.PI - 0.16) * (i / (hairs - 1))
    const start = i % 5 === 0 ? 2 : 1
    const end = 8 - (i % 7 === 0 ? 2 : 0)
    const path = []
    for (let j = start; j <= end; j++) {
      const v = sample(j, a + 0.045 * Math.sin(i + 0.7 * j))
      v[2] += d * (0.005 + 0.004 * Math.sin((Math.PI * j) / 8))
      v[0] += 0.015 * (random(i, 27) - 0.5) * ease(j, 5, 8)
      path.push(v)
    }
    const r = 0.002 + 0.003 * random(i, 29)
    m.curl(
      path,
      [0.002, r, r, 0.76 * r, 0.001],
      (x, y, z) =>
        pigment(x, y, z, 0.36).lerp(
          color(0xb2aea0),
          (0.16 + 0.46 * random(i, 31)) * bell((y + (i % 3 ? 0.1 : 0.35)) / 0.17)
        ),
      m.world.cpu ? 11 : 19,
      5
    )
  }
}

export function pearl(w, root, floor, throat) {
  const resting = throat.y
  const part = (name) => new Model(w, 1619, 891, name)
  const support = part('Пёс с жемчугом')
  legs(support, floor)
  neck(support, floor)
  const main = mount(support, root, [0, 0, 0])

  const body = part('Чёрный корпус в кольцах')
  const section = trunk(body, floor)
  mail(body, section)
  const ribs = mount(body, main, [0, 0, 0])
  const ringsAnchor = new Object3D()
  ringsAnchor.position.set(...section(-0.43, 1.14))
  ribs.add(ringsAnchor)
  main.userData.rings = ringsAnchor

  const curl = part('Жемчуг на чёрном хвосте')
  tail(curl)
  const tailBase = mount(curl, main, [-1.324, floor(-1.324, 1.08) + 1.315, 1.08])
  const tailAnchor = new Object3D()
  tailAnchor.position.set(-0.94, 0.6, 0.11)
  tailBase.add(tailAnchor)
  main.userData.tail = tailAnchor

  const contact = floor(0.94, 0.16) + 0.545
  const origin = [0.39, contact + 0.31, 0.63]
  const yaw = Math.atan2(0.47, 0.55)
  const length = Math.hypot(0.55, 0.47)
  const portrait = part('Морда черного пса')
  head(portrait)
  for (const d of sides) eyeSocket(portrait, d)
  const skull = mount(portrait, main, origin)

  const lower = part('Нижняя челюсть черного пса')
  lowerJaw(lower)
  const jaw = mount(lower, skull, [0.22, -0.19, 0])
  const mouth = new Object3D()
  mouth.position.set(length - 0.22, -0.12, 0)
  jaw.add(mouth)
  main.userData.mouth = mouth

  const ears = sides.map((d) => {
    const model = part(d > 0 ? 'Серебряные пряди на ухе' : 'Дальнее ухо')
    ear(model, d)
    return mount(model, skull, [0.04, 0.086, d * 0.16])
  })
  const eyes = sides.map((d) => {
    const model = part(d > 0 ? 'Ближний глаз черного пса' : 'Дальний глаз черного пса')
    pupil(model, d)
    return mount(model, skull, [0.207, 0.023, d * 0.195])
  })
  main.userData.eye = eyes[1]

  const gaze = new Euler(0, yaw, 0, 'YXZ')
  const move = (t) => {
    const beat = ((t % 18) + 18) % 18
    const inhale = pulse(beat, 2.1, 3.2, 3.22, 4.12)
    const listen = pulse(beat, 4.5, 5.13, 5.56, 6.8)
    const release = pulse(beat, 9, 9.86, 10.4, 11)
    const earTurn = pulse(beat, 12.68, 12.91, 13.28, 14.48)
    const awake = pulse(beat, 0.95, 2, 15.6, 17.16)
    const breath = 0.009 * awake * (1 + Math.sin((TAU * beat) / 4.4)) + 0.028 * inhale + 0.009 * release
    ribs.position.y = -0.64 * breath
    ribs.position.z = -0.59 * breath
    ribs.scale.set(1, 1 + breath, 1 + 0.62 * breath)
    skull.position.y =
      origin[1] +
      (throat.y - resting) -
      0.021 +
      0.023 * inhale +
      0.027 * release +
      0.012 * listen +
      0.004 * breath
    skull.position.z = origin[2] + 0.012 * listen + 0.009 * release
    skull.rotation.copy(gaze)
    skull.rotation.y -= 0.041 * listen + 0.01 * earTurn
    skull.rotation.z = 0.048 * inhale + 0.017 * release + 0.021 * listen
    jaw.rotation.z = -0.031 * release - 0.014 * inhale
    ears[0].rotation.z = -0.061 * listen + 0.072 * earTurn
    ears[1].rotation.x = 0.054 * inhale - 0.075 * earTurn + 0.015 * awake * Math.sin(5 * beat)
    ears[1].rotation.z = -0.046 * pulse(beat, 2.3, 3.5, 3.65, 4.23) + 0.032 * release
    const blink = pulse(beat, 3.72, 3.8, 3.84, 4) + pulse(beat, 11.05, 11.13, 11.19, 11.32)
    for (const eye of eyes) {
      eye.scale.y = 1 - 0.94 * blink
      eye.position.x = 0.207 - 0.008 * listen + 0.006 * earTurn
      eye.position.y = 0.023 - 0.005 * release
    }
    tailBase.rotation.y = 0.032 * pulse(beat, 3.1, 3.9, 4.05, 5.5) - 0.024 * earTurn
    tailBase.rotation.z = -0.016 * pulse(beat, 9.3, 10.2, 10.52, 11.38)
  }
  move(0)
  w.animate.push(move)
  return main
}
