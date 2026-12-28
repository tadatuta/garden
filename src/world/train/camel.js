import { cueSpeed } from '../events.js'
import { MathUtils } from 'three'
import { color, mix, TAU } from '../../paint.js'
import { cuts } from '../../foley.js'
import { skinCage } from '../anatomy.js'
import { assign, bind, blink, chain, drift, pivot, pulse, random } from '../rig.js'
import { rings, surfaceSampler } from '../sculpt.js'

const sides = [-1, 1],
  ease = MathUtils.smoothstep
const bell = (x) => Math.exp(-x * x)
const reach = 1.36,
  eye = 2.09
const cream = color(0xfff5d4),
  oat = color(0xdfc497),
  honey = color(0xb88351),
  chestnut = color(0x86522e),
  umber = color(0x573321),
  ink = color(0x281919)

// Follow the two crests over the ribcage, then turn the sections up
// through the bend in the neck. Last column is the offset of the nape.
const rows = [
  [-1.058, 1.471, 1.469, 0.001],
  [-1.035, 1.618, 1.285, 0.163],
  [-0.963, 1.738, 1.197, 0.274],
  [-0.846, 1.821, 1.161, 0.361],
  [-0.731, 1.921, 1.14, 0.404],
  [-0.639, 2.11, 1.131, 0.415],
  [-0.563, 2.275, 1.13, 0.411],
  [-0.463, 2.344, 1.12, 0.403],
  [-0.362, 2.319, 1.088, 0.401],
  [-0.268, 2.089, 1.062, 0.416],
  [-0.157, 1.891, 1.019, 0.447],
  [0, 1.855, 0.995, 0.478],
  [0.147, 1.889, 0.964, 0.482],
  [0.253, 2.057, 0.952, 0.481],
  [0.342, 2.206, 0.953, 0.47],
  [0.436, 2.25, 0.971, 0.445],
  [0.543, 2.204, 1.011, 0.424],
  [0.659, 2.037, 1.056, 0.399],
  [0.758, 1.863, 1.123, 0.347],
  [0.851, 1.681, 1.189, 0.278],
  [0.934, 1.527, 1.22, 0.208],
  [1.034, 1.475, 1.222, 0.158],
  [1.147, 1.482, 1.231, 0.15, -0.064],
  [1.218, 1.516, 1.273, 0.163, -0.126],
  [1.257, 1.572, 1.397, 0.176, -0.18],
  [1.245, 1.683, 1.603, 0.162, -0.175],
  [1.209, 1.813, 1.79, 0.145, -0.152],
  [1.188, 1.947, 1.946, 0.137, -0.135],
  [1.197, 2.086, 2.085, 0.107, -0.112],
  [1.214, 2.127, 2.126, 0.001, -0.001],
]

function coat(x, y, z) {
  const rear = 1 - ease(x, -0.69, 0.37)
  const ridge = ease(y, 1.71, 2.29)
  const hip = bell((x + 0.783 - 0.2 * (y - 1.1)) / 0.184) * bell((y - 1.26) / 0.472)
  const blade = bell((x - 0.65 + 0.22 * (y - 1.2)) / 0.11) * bell((y - 1.23) / 0.341)
  const hollow = bell((x + 0.434 + 0.82 * (y - 1.24)) / 0.242) * bell((y - 1.195) / 0.102)
  const grain = Math.cos(68 * x + 3 * Math.sin(14 * y + z)) * Math.sin(29 * y - 14 * z)
  return honey
    .clone()
    .lerp(chestnut, 0.87 * ease(x, -0.286, 0.78))
    .lerp(umber, 0.51 * ease(x, 0.76, 1.18))
    .lerp(oat, 0.46 * rear + 0.36 * hip + 0.38 * blade)
    .lerp(cream, ridge * (0.91 * rear + 0.26 * (1 - rear)))
    .lerp(umber, 0.37 * hollow + 0.6 * (1 - ease(y, 0.18, 1.146)))
    .multiplyScalar(1 + 0.052 * grain + 0.046 * Math.cos(34 * x + 13 * y + 8 * z))
}

function leg(m, foot) {
  const { i, hind, d } = foot
  const x = (foot.x = hind ? -0.711 : 0.645),
    z = (foot.z = d * 0.255)
  const step = d * (hind ? 0.148 : 0.059)
  // High stifle and a low, sharply projecting hock. The foreleg
  // tapers to a long cannon below the pad of the carpus.
  const levels = hind
    ? [
        [0.012, 1.204, 0.272, 0.186],
        [0.061, 1.075, 0.246, 0.178],
        [0.127, 0.942, 0.195, 0.147],
        [0.145, 0.868, 0.162, 0.126],
        [0.086, 0.762, 0.118, 0.101],
        [0.015, 0.614, 0.091, 0.081],
        [-0.038, 0.472, 0.083, 0.074],
        [-0.064, 0.414, 0.094, 0.082],
        [-0.071, 0.366, 0.092, 0.073],
        [-0.048, 0.311, 0.065, 0.065],
        [-0.004, 0.229, 0.06, 0.056],
        [0.033, 0.166, 0.066, 0.063],
        [0.047, 0.121, 0.077, 0.067],
        [0.065, 0.068, 0.053, 0.056],
      ]
    : [
        [-0.024, 1.224, 0.181, 0.159],
        [-0.029, 1.079, 0.166, 0.136],
        [-0.038, 0.952, 0.133, 0.113],
        [-0.029, 0.812, 0.098, 0.088],
        [-0.002, 0.704, 0.08, 0.076],
        [0.011, 0.625, 0.089, 0.082],
        [0.012, 0.563, 0.086, 0.081],
        [0.006, 0.514, 0.073, 0.074],
        [0.002, 0.447, 0.061, 0.062],
        [0.001, 0.321, 0.054, 0.057],
        [0.008, 0.22, 0.055, 0.054],
        [0.019, 0.164, 0.066, 0.059],
        [0.029, 0.127, 0.067, 0.062],
        [0.05, 0.066, 0.053, 0.056],
      ]
  const shank = rings(
    m,
    levels.length,
    18,
    (k, a) => {
      const [dx, y, r, w] = levels[k]
      return [x + dx + step * (1 - ease(y, 0.086, 1.232)) + r * Math.cos(a), y, z + w * Math.sin(a)]
    },
    coat
  )
  chain(shank, 18, [1, i, i + 1, i + 2], [0, 0.176, hind ? 0.514 : 0.447, 0.893])
  // Two nails project from the front of a single soft spreading sole.
  const first = m.shapes.length
  const heel = x + step + (hind ? 0.056 : 0.037)
  const rim = [
    [0, 0.002, 0.001],
    [0, 0.111, 0.091],
    [0.017, 0.123, 0.098],
    [0.053, 0.119, 0.091],
    [0.086, 0.094, 0.079],
    [0.121, 0.06, 0.061],
    [0.145, 0.014, 0.023],
  ]
  rings(
    m,
    rim.length,
    20,
    (k, a) => {
      const [y, r, w] = rim[k]
      return [heel + 0.05 - 0.48 * y + r * Math.sin(a), y, z + w * Math.cos(a)]
    },
    (_, y) => umber.clone().lerp(chestnut, ease(y, 0.018, 0.113))
  )
  for (const s of sides) {
    const toe = heel + 0.139
    m.oval(
      [toe, 0.046, z + s * 0.045],
      [0.083, 0.048, 0.052],
      (x, y) => umber.clone().lerp(honey, 0.39 * ease(y, 0, 0.088)),
      [0, -s * 0.132, -0.137],
      15
    )
    m.oval(
      [toe + 0.055, 0.042, z + s * 0.054],
      [0.032, 0.029, 0.039],
      (_, y) => ink.clone().lerp(chestnut, 0.22 + 8 * y),
      [0, -s * 0.161, -0.414],
      12
    )
  }
  for (const g of m.shapes.slice(first)) {
    const p = g.attributes.position
    for (let k = 0; k < p.count; k++) if (p.getY(k) < 0) p.setY(k, 0)
    g.computeVertexNormals()
  }
  assign(m, first, i + 2)
  return shank
}

function body(m, feet) {
  const trunk = rings(
    m,
    rows.length,
    24,
    (k, a) => {
      const [x, hi, lo, r, dx = 0] = rows[k],
        u = Math.cos(a)
      const crest = (hi - 1.792) * ease(hi, 1.79, 2.31) * (1 - ease(x, 0.72, 0.94))
      const y = mix(lo, hi - crest, 0.5 + 0.5 * u) + crest * Math.max(0, u) ** 3
      return [x + u * dx, y, r * Math.sin(a)]
    },
    coat
  )
  const last = rows.length - 1
  chain(trunk, 24, [1, 2, 3, 4], [18 / last, 22 / last, 26 / last, 1])
  const openings = []
  const legs = feet.map((f, port) => {
    openings.push([f.d < 0 ? 13 : 5, f.hind ? 1 : 14, 6, 6])
    return { g: leg(m, f), n: 18, cut: 0, port }
  })
  return skinCage(m, trunk, 24, 0, last, openings, legs, (p, c) => {
    const { x, y, z } = p
    const hip = bell((x + 0.782 - 0.31 * (y - 1.205)) / 0.142) * bell((y - 1.228) / 0.321)
    const rib = bell((x + 0.318 + 0.78 * (y - 1.19)) / 0.213) * bell((y - 1.201) / 0.105)
    const scapula = bell((x - 0.654 + 0.256 * (y - 1.2)) / 0.122) * bell((y - 1.241) / 0.322)
    p.z += Math.sign(z) * ease(Math.abs(z), 0.175, 0.382) * (0.046 * hip - 0.022 * rib + 0.036 * scapula)
    const tone = coat(x, y, z)
    c.set(tone.r, tone.g, tone.b)
  })
}

// Lay the guard hairs down the curved sides of the finished skin.
// A fine line of broken light runs along the edge of each larger lock.
function fleece(m, hide) {
  const side = surfaceSampler(hide, 0.601, 2.36)
  const top = surfaceSampler(hide.clone().rotateX(Math.PI / 2), -0.18, 0.18)
  const front = surfaceSampler(hide, 1.19, 1.993, 0)
  const n = m.world.cpu ? 7 : 10
  function lock(points, width, tint, bone, tip, k, d) {
    const h = points[0][1],
      length = h - points.at(-1)[1]
    const dye = (_, y) =>
      tint.clone().multiplyScalar(0.97 + 0.114 * Math.sin(39 * y + 2 * k) - (0.163 * (h - y)) / length)
    const line = m.curl(points, [0.003, width, 0.81 * width, 0.47 * width, 0.0004], dye, n, 5)
    const flex = (_, y) => ease((h - y) / length, 0.17, 0.97)
    bind(line, bone, tip, flex)
    if (k % 3 === 1) return
    const shiny = points.map(([x, y, z], j) => {
      const f = Math.sin((Math.PI * j) / (points.length - 1))
      return [x + 0.006 * f, y + 0.003 * f, z + d * width * f * 0.78]
    })
    const stroke = m.curl(
      shiny,
      [0.001, 0.0037, 0.0026, 0.0002],
      (_, y) => dye(0, y).lerp(cream, 0.15 + 0.24 * random(k, 33)),
      n,
      4
    )
    bind(stroke, bone, tip, flex)
  }
  for (const d of sides) {
    for (const rear of [true, false]) {
      const count = rear ? (m.world.cpu ? 43 : 67) : m.world.cpu ? 25 : 39
      const cx = rear ? -0.454 : 0.433
      for (let k = 0; k < count; k++) {
        const q = (k + 0.5) / count,
          f = q * 2 - 1
        const x = cx + 0.236 * f
        const z = 0.036 + 0.102 * random(k, 9)
        const root = top(x, -z, 1.97)
        const y = root - 0.162 * (k % 3 === 1 ? 1 : 0)
        const len = (0.241 + 0.278 * random(k, 13)) * (1 - 0.35 * f * f)
        const path = Array.from({ length: 9 }, (_, j) => {
          const t = j / 8
          const u =
            x + t * (0.116 * f - 0.059) + 0.012 * Math.sin(8 * t + 19 * q) + 0.005 * Math.cos(17 * t + k)
          const h = y - len * t
          const w = side(u, h, z)
          return [u, h, d * (w - 0.008 + 0.022 * Math.sin(Math.PI * t) + 0.008 * Math.cos(15 * t + k))]
        })
        const tint = (rear ? oat : honey)
          .clone()
          .lerp(rear ? cream : chestnut, 0.14 + 0.81 * random(k, 20))
          .multiplyScalar(0.8 + 0.26 * random(k, 51))
        lock(path, 0.011 + 0.013 * random(k, 23), tint, 1, d < 0 ? 24 : 25, k, d)
      }
    }
    // Shorter tawny locks cover the fronts of the shoulders.
    const shoulder = m.world.cpu ? 22 : 35
    for (let k = 0; k < shoulder; k++) {
      const x = 0.523 + 0.279 * random(k, 3),
        y = 1.237 + 0.277 * random(k, 5)
      const len = 0.178 + 0.206 * random(k, 47)
      const path = Array.from({ length: 7 }, (_, j) => {
        const t = j / 6
        const u = x - 0.039 * t + 0.011 * Math.sin(8 * t + k * 0.94)
        const h = y - t * len,
          w = side(u, h, 0.299)
        return [u, h, d * (w - 0.007 + 0.026 * Math.sin(3.49 * t))]
      })
      const tone = coat(x, y, 0.39).lerp(oat, 0.35 * random(k, 11))
      lock(path, 0.016 + 0.012 * random(k, 41), tone, 1, d < 0 ? 12 : 18, k, d)
    }
  }
  // Ruff around the bend of the throat, dragged behind the nod of the poll.
  const count = m.world.cpu ? 82 : 136
  for (let k = 0; k < count; k++) {
    const a = (TAU * k) / count,
      d = Math.sign(Math.sin(a)) || 1
    const u = Math.cos(a),
      v = Math.sin(a)
    const y = 1.989 - 0.359 * random(k, 33)
    const length = (0.375 + 0.305 * random(k, 19)) * (0.923 + 0.161 * u)
    const path = Array.from({ length: 9 }, (_, j) => {
      const t = j / 8,
        h = y - t * length
      const r = 0.13 + 0.045 * Math.sin(Math.PI * t) + 0.017 * t
      const mid = 1.191 + 0.076 * ease(1.943 - h, 0, 0.351)
      const w = mid + u * r + 0.012 * Math.sin(t * 11 + k) + 0.027 * t
      const z = v * r + 0.011 * Math.sin(t * 8 + 21 * a)
      const x = u > 0.44 ? Math.max(w, front(z, h, 1.084) - 0.013 + 0.034 * t) : w
      return [x, h, z]
    })
    const tint = umber
      .clone()
      .lerp(honey, 0.18 + 0.67 * random(k, 45))
      .multiplyScalar(0.714 + 0.212 * random(k, 12))
    lock(path, 0.011 + 0.014 * random(k, 9), tint, y > 1.719 ? 3 : 2, 26, k, d)
  }
}

function tail(m) {
  const start = m.shapes.length
  const root = [
    [-0.968, 1.593, 0],
    [-1.093, 1.519, 0.032],
    [-1.141, 1.301, 0.061],
    [-1.138, 1.078, 0.075],
    [-1.099, 0.824, 0.121],
    [-1.103, 0.621, 0.148],
  ]
  m.curl(
    root,
    [0.068, 0.057, 0.037, 0.031, 0.027, 0.034],
    (_, y) => chestnut.clone().lerp(oat, ease(y, 0.61, 1.487)),
    26,
    9
  )
  for (let k = 0; k < 27; k++) {
    const a = k * 2.399,
      u = 0.044 * Math.cos(a),
      v = 0.049 * Math.sin(a)
    const tip = 0.161 + 0.19 * random(k, 21)
    const path = [
      [-1.11, 0.861, 0.122],
      [-1.095 + u * 0.61, 0.694, 0.147 + 0.51 * v],
      [-1.106 + u, 0.564, 0.163 + v],
      [-1.139 + u, 0.469, 0.174 + v],
      [-1.117 + u, tip + 0.044, 0.197 + v],
      [-1.081 + u * 1.29, tip, 0.227 + 1.22 * v],
    ]
    const tint = umber.clone().lerp(honey, 0.63 * random(k, 18))
    m.curl(
      path,
      [0.004, 0.018, 0.021, 0.016, 0.006, 0.0004],
      (_, y) => tint.clone().multiplyScalar(0.72 + 0.296 * y),
      15,
      5
    )
  }
  for (const g of m.shapes.slice(start)) bind(g, 10, 11, (_, y) => 1 - ease(y, 0.476, 1.204))
}

function ear(m, d) {
  const first = m.shapes.length
  const lobes = [
    [-0.121, 0.004, 0.104, 0.017, 0.019],
    [-0.166, 0.024, 0.124, 0.043, 0.029],
    [-0.199, 0.044, 0.147, 0.051, 0.032],
    [-0.238, 0.061, 0.164, 0.045, 0.026],
    [-0.258, 0.072, 0.172, 0.029, 0.019],
    [-0.268, 0.076, 0.175, 0.001, 0.001],
  ]
  rings(
    m,
    lobes.length,
    18,
    (k, a) => {
      const [x, y, z, h, w] = lobes[k]
      const v = Math.sin(a),
        u = Math.cos(a)
      return [
        x + 0.014 * v,
        y + h * v,
        z * d + w * u - 0.024 * d * Math.max(0, u) ** 3 * Math.sin((Math.PI * k) / 5),
      ]
    },
    (x, y, z, k) => {
      const u = d * Math.cos((TAU * k) / 18)
      return chestnut
        .clone()
        .lerp(oat, 0.76 * bell(u / 0.446))
        .lerp(umber, ease(u, 0.32, 0.8))
    }
  )
  m.curl(
    [
      [-0.124, 0.008, 0.119 * d],
      [-0.173, 0.056, 0.154 * d],
      [-0.223, 0.096, 0.168 * d],
      [-0.259, 0.091, 0.178 * d],
      [-0.25, 0.051, 0.18 * d],
      [-0.19, 0.004, 0.163 * d],
    ],
    [0.004, 0.011, 0.01, 0.008, 0.009, 0.001],
    0xbc8c5e,
    16,
    6
  )
  assign(m, first, d < 0 ? 6 : 7)
}

function glance(m, d) {
  const tilt = [0, d * 0.318, 0.073]
  m.oval(
    [-0.012, 0.041, 0.116 * d],
    [0.083, 0.034, 0.036],
    (x, y) => honey.clone().lerp(oat, ease(y, 0.04, 0.079) * 0.61),
    [0, d * 0.331, -0.073],
    19
  )
  const start = m.shapes.length
  m.oval([-0.002, 0, 0.136 * d], [0.062, 0.032, 0.021], 0x402518, tilt, 18)
  m.oval(
    [0.006, -0.001, 0.147 * d],
    [0.042, 0.026, 0.019],
    (_, y) => ink.clone().lerp(chestnut, 0.65 * (1 - ease(y, -0.02, 0.009))),
    tilt,
    21
  )
  m.oval([0.012, 0.001, 0.162 * d], [0.027, 0.013, 0.006], 0x120e0c, tilt, 15)
  m.oval([0.02, 0.011, 0.165 * d], [0.006, 0.006, 0.005], 0xfffae0, tilt, 9)
  m.oval([-0.003, 0.009, 0.168 * d], [0.002, 0.002, 0.002], 0xe6d3a4, [], 7)
  const lid = [
    [-0.064, 0.003, 0.141 * d],
    [-0.034, 0.024, 0.158 * d],
    [0.005, 0.031, 0.155 * d],
    [0.038, 0.022, 0.142 * d],
    [0.063, -0.002, 0.117 * d],
  ]
  m.curl(lid, [0.002, 0.009, 0.011, 0.008, 0.001], 0x42241b, 13, 6)
  m.curl(
    [
      [-0.059, 0, 0.144 * d],
      [-0.028, -0.018, 0.154 * d],
      [0.012, -0.023, 0.151 * d],
      [0.059, -0.003, 0.12 * d],
    ],
    [0.002, 0.006, 0.006, 0.001],
    0xc2905e,
    12,
    6
  )
  for (let j = 0; j < 9; j++) {
    const f = j / 8,
      x = -0.046 + 0.084 * f,
      y = 0.013 + 0.014 * Math.sin(Math.PI * f),
      z = 0.158 - 0.014 * f
    m.curl(
      [
        [x, y, z * d],
        [x - 0.009, y + 0.008, (z + 0.017) * d],
        [x - 0.018 + 0.011 * f, y + 0.016 + 0.012 * Math.sin(Math.PI * f), (z + 0.023) * d],
      ],
      [0.003, 0.002, 0.0002],
      0x382118,
      7,
      4
    )
  }
  assign(m, start, d < 0 ? 8 : 9)
}

// The forehead falls away from the eye to a narrow raised bridge.
// Give the upper lip two separately modelled lobes and a dark cleft.
function head(m) {
  const first = m.shapes.length
  const profile = [
    [-0.278, 0.014, 0.013, 0.001],
    [-0.264, 0.084, -0.087, 0.068],
    [-0.235, 0.122, -0.123, 0.112],
    [-0.187, 0.142, -0.152, 0.146],
    [-0.125, 0.141, -0.169, 0.163],
    [-0.059, 0.112, -0.156, 0.159],
    [-0.01, 0.089, -0.128, 0.144],
    [0.037, 0.061, -0.118, 0.127],
    [0.066, 0.024, -0.115, 0.105],
    [0.097, 0.006, -0.122, 0.097],
    [0.136, -0.012, -0.129, 0.092],
    [0.174, -0.04, -0.136, 0.088],
    [0.196, -0.069, -0.141, 0.079],
    [0.213, -0.101, -0.141, 0.06],
    [0.216, -0.124, -0.125, 0.001],
  ]
  const skull = rings(
    m,
    profile.length,
    m.world.cpu ? 22 : 34,
    (k, a) => {
      const [x, hi, lo, w] = profile[k]
      const y = mix(lo, hi, 0.5 + 0.5 * Math.cos(a))
      const orbit = bell(x / 0.071) * bell(y / 0.039)
      return [x, y, Math.sin(a) * (w - 0.012 * orbit)]
    },
    (x, y, z) => {
      const crown = ease(y, 0.063, 0.138)
      const bridge = bell(z / 0.051) * ease(x, 0.024, 0.125)
      const cheek = bell((x + 0.097) / 0.083) * bell((y + 0.054) / 0.067)
      return chestnut
        .clone()
        .lerp(honey, 0.36 + 0.48 * cheek)
        .lerp(oat, 0.83 * bridge + 0.42 * bell(x / 0.042) * ease(y, 0.03, 0.076))
        .lerp(umber, 0.77 * crown + 0.35 * (1 - ease(y, -0.142, -0.053)))
        .multiplyScalar(0.991 + 0.065 * Math.cos(133 * x + 15 * Math.sin(7 * z) + 8 * y))
    }
  )
  const skin = surfaceSampler(skull, -0.14, 0.07)
  for (const d of sides) {
    ear(m, d)
    glance(m, d)
    const slit = [
      [0.139, -0.043],
      [0.155, -0.038],
      [0.171, -0.049],
      [0.178, -0.066],
      [0.174, -0.078],
    ]
    m.curl(
      slit.map(([x, y]) => [x, y, d * skin(x, y, 0.071)]),
      [0.001, 0.007, 0.011, 0.008, 0.001],
      0x41221b,
      11,
      6
    )
    m.curl(
      slit.map(([x, y]) => [x + 0.009, y - 0.002, d * skin(x + 0.009, y - 0.002, 0.066)]),
      [0.001, 0.008, 0.007, 0.005, 0.001],
      0xc59365,
      12,
      6
    )
    m.oval(
      [0.19, -0.119, d * 0.036],
      [0.052, 0.037, 0.052],
      (x, y) => honey.clone().lerp(umber, 0.12 + 0.72 * (1 - ease(y, -0.152, -0.115))),
      [0, 0.071 * d, -0.427],
      18
    )
    m.curl(
      [
        [0.036, -0.089, 0.104 * d],
        [0.072, -0.102, 0.086 * d],
        [0.117, -0.114, 0.069 * d],
        [0.172, -0.135, 0.068 * d],
        [0.211, -0.151, 0.052 * d],
        [0.227, -0.155, 0.002 * d],
      ],
      [0.001, 0.006, 0.008, 0.007, 0.006, 0.002],
      0x321d1a,
      17,
      6
    )
  }
  m.curl(
    [
      [0.212, -0.098, 0],
      [0.226, -0.12, 0],
      [0.229, -0.141, 0],
      [0.223, -0.153, 0],
    ],
    [0.001, 0.003, 0.004, 0.002],
    0x4c291d,
    12,
    5
  )
  for (let k = 0; k < 25; k++) {
    const z = 0.102 * Math.sin(k * 2.399),
      y = 0.116 - 0.035 * (z / 0.102) ** 2
    const r = 0.035 * random(k, 32)
    m.curl(
      [
        [-0.205, y - 0.041, z],
        [-0.174, y + 0.01, z],
        [-0.139, y + 0.007 + r, z * 0.88],
        [-0.08, y - 0.017 + r, z * 0.94],
        [-0.059, y - 0.039, z],
      ],
      [0.002, 0.015, 0.012, 0.007, 0.0004],
      k % 4 === 0 ? 0x9d6947 : 0x684027,
      11,
      5
    )
  }
  m.oval([0.118, -0.122, 0], [0.094, 0.016, 0.061], 0x371b16, [0, 0, -0.241], 14)
  assign(m, first, 4)
  const lower = m.shapes.length
  const jaw = [
    [-0.093, -0.107, 0.002, 0.002],
    [-0.046, -0.126, 0.032, 0.079],
    [0.017, -0.132, 0.037, 0.09],
    [0.074, -0.136, 0.028, 0.074],
    [0.123, -0.143, 0.023, 0.061],
    [0.168, -0.159, 0.022, 0.064],
    [0.196, -0.168, 0.024, 0.057],
    [0.218, -0.169, 0.019, 0.042],
    [0.229, -0.163, 0.001, 0.001],
  ]
  rings(
    m,
    jaw.length,
    20,
    (k, a) => {
      const [x, y, r, w] = jaw[k]
      return [x, y + r * Math.cos(a), w * Math.sin(a)]
    },
    (x, y) =>
      chestnut
        .clone()
        .lerp(honey, 0.72 * ease(x, 0.038, 0.216))
        .lerp(ink, 0.73 * ease(y + 0.226 * x, -0.119, -0.083))
  )
  m.oval([0.102, -0.126, 0], [0.102, 0.014, 0.061], 0x944e3e, [0, 0, -0.236], 15)
  assign(m, lower, 5)
  for (const g of m.shapes.slice(first)) g.translate(reach, eye, 0)
}

export function camel(m, beast) {
  m.shapes = []
  const hide = body(m, beast.feet)
  fleece(m, hide)
  tail(m)
  head(m)
  beast.kind = 'camel'
  beast.eye = eye
  beast.reach = reach
  beast.step = { front: 'paw', hind: 'paw' }
  beast.voice = ['bellow', 13.6, 0.219, 26.7, 0.838]
  beast.voiceCue = [beast.voice[3], 5.28]
  beast.voiceJoint = 4
  beast.voicePoint = [reach + 0.208, eye - 0.15, 0]
}

export function react(a, t) {
  const { b, id, phase, beast } = a
  const [period, cue] = beast.voiceCue
  const s = ((t % period) - cue) * beast.voice[4] * cueSpeed(id, Math.floor(t / period))
  const f = s * 20,
    k = Math.floor(f),
    env = cuts.bellow[2]
  const note = mix(env[k] ?? 0, env[k + 1] ?? 0, f - k)
  const breath = pulse(s, -0.65, -0.25, 0.012, 0.32)
  const call = pulse(s, 0.012, 0.491, 1.725, 2.511)
  const step = (a.rideTime ?? t) * (a.pace ?? 0) + phase
  const gait = a.gaitWeight ?? 1,
    roll = Math.sin(step) * gait,
    bob = Math.cos(2 * step) * gait
  const turn = drift(t, id, 18, 3.165),
    look = drift(t, id, 27, 1.874, 0.245)
  const chew = (1 - call) * pulse((t + phase) % 7.8, 0.601, 1.393, 3.86, 4.59)
  // The shared gait has already planted the four pads on the terrain.
  // Ease the high carpus and low hock while the pad is in the air.
  for (const { i, hind, d } of beast.feet) {
    const u = (step / TAU + (hind === d > 0 ? 0.5 : 0) + 8) % 1
    const flex = gait * pulse(u, 0.53, 0.749, 0.788, 1)
    b[i + 1].elements[12] += (hind ? 0.038 : -0.053) * flex
    b[i + 1].elements[13] -= 0.026 * flex
  }
  pivot(b[2], b[1], [0.812, 1.4, 0], 0.058 * roll, 0.054 * turn, 0.072 * call - 0.044 * bob)
  pivot(
    b[3],
    b[2],
    [1.244, 1.527, 0],
    0.032 * turn,
    0.077 * turn,
    0.053 * bob - 0.066 * breath - 0.019 * note
  )
  pivot(
    b[4],
    b[3],
    [1.191, 2.028, 0],
    0.036 * look,
    -0.062 + 0.176 * turn + 0.037 * look,
    0.147 * call + 0.037 * note - 0.031 * bob + 0.042 * look
  )
  pivot(
    b[5],
    b[4],
    [1.333, 1.986, 0],
    0,
    0.044 * chew * Math.sin(6.45 * t + phase),
    -0.363 * note - 0.056 * call - 0.042 * chew * (1 + Math.cos(6.45 * t + phase))
  )
  const close = 0.961 * blink(t, id + 33)
  for (const d of sides) {
    const flick = pulse((t + phase + 0.48 * d) % (4.765 + 0.331 * d), 0.008, 0.186, 0.261, 0.589)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      [1.231, 2.097, 0.112 * d],
      d * (0.21 * flick + 0.136 * call),
      d * (0.26 * flick + 0.06 * look),
      0.116 * flick - 0.092 * breath
    )
    b[d < 0 ? 8 : 9]
      .makeScale(1, 1 - close, 1)
      .setPosition(0.005 * look, eye * close, -d * 0.007 * close)
      .premultiply(b[4])
    pivot(
      b[d < 0 ? 24 : 25],
      b[1],
      [0, 1.932, 0.292 * d],
      d * (0.019 * bob + 0.02 * roll),
      0,
      0.041 * roll
    )
  }
  pivot(
    b[26],
    b[3],
    [1.204, 1.791, 0],
    -0.053 * roll,
    0.043 * look,
    0.063 * gait * Math.sin(step * 2 - 0.83) + 0.055 * note
  )
  const swish = pulse((t + phase) % 6.67, 1.53, 2.13, 2.729, 3.613)
  pivot(
    b[10],
    b[1],
    [-1.021, 1.568, 0],
    0.061 * roll + 0.19 * swish,
    0.083 * turn,
    -0.038 * bob - 0.056 * swish
  )
  pivot(
    b[11],
    b[10],
    [-1.111, 0.789, 0.111],
    (0.09 + 0.52 * swish) * Math.sin(3.62 * t + phase),
    0.098 * roll,
    0.071 * look + 0.046 * bob
  )
}
