import * as T from 'three'
import { clamp, color, mix, TAU } from '../../paint.js'
import { blend, placeParts, rings } from '../sculpt.js'
import { assign, bind, palette, pivot } from '../rig.js'

// Underside, back and breadth along the line joining the two palms.
// At the snout the lower boundary follows the upper lip.
const profile = [
  [-0.735, -0.073, -0.073, 0],
  [-0.653, -0.116, -0.02, 0.025],
  [-0.533, -0.134, -0.006, 0.044],
  [-0.406, -0.144, -0.003, 0.061],
  [-0.244, -0.153, 0.001, 0.083],
  [-0.083, -0.16, 0.014, 0.096],
  [0.067, -0.189, 0.043, 0.111],
  [0.194, -0.214, 0.102, 0.131],
  [0.324, -0.225, 0.148, 0.146],
  [0.489, -0.233, 0.191, 0.161],
  [0.659, -0.233, 0.23, 0.168],
  [0.824, -0.232, 0.26, 0.173],
  [0.973, -0.226, 0.279, 0.172],
  [1.136, -0.21, 0.281, 0.165],
  [1.262, -0.191, 0.263, 0.152],
  [1.389, -0.166, 0.245, 0.14],
  [1.48, -0.135, 0.223, 0.128],
  [1.576, -0.094, 0.18, 0.115],
  [1.672, -0.078, 0.124, 0.097],
  [1.754, -0.058, 0.075, 0.074],
  [1.798, -0.035, 0.039, 0.045],
  [1.815, -0.007, -0.007, 0],
]
function section(x) {
  const i = profile.findIndex((p) => p[0] >= x)
  if (i <= 0) return i === 0 ? profile[0] : profile.at(-1)
  const a = profile[i - 1],
    b = profile[i]
  return blend(a, b, (x - a[0]) / (b[0] - a[0]))
}
function flank(x, a, d = 1, lift = 0) {
  const [, lo, hi, width] = section(x)
  const mid = mix(lo, hi, 0.5 - 0.435 * T.MathUtils.smoothstep(x, 1.44, 1.68))
  const h = Math.sin(a)
  return [x, mid + h * ((h < 0 ? mid - lo : hi - mid) + lift), d * (width + lift) * Math.cos(a)]
}
const soot = color(0x172327),
  blue = color(0x325365),
  silver = color(0xa7bbb5),
  cream = color(0xf0e5c8)
function skin(x, y) {
  const [, lo, hi] = section(x)
  const h = (y - lo) / Math.max(0.001, hi - lo)
  const light = clamp((x + 0.57) * 0.74)
  const trace = 0.032 * Math.cos(x * 47 + 12 * y) + 0.021 * Math.sin(x * 21 - 63 * y)
  return soot
    .clone()
    .lerp(blue, clamp(0.35 + 0.82 * light + trace))
    .lerp(silver, clamp(1.36 - 1.93 * h + trace) * light)
    .lerp(cream, clamp(0.98 - 2.9 * h) * light)
    .multiplyScalar(0.98 + trace)
}

function sheet(m, n, rows, point, paint) {
  const g = new T.PlaneGeometry(1, 1, n, rows)
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++)
    p.setXYZ(i, ...point((i % (n + 1)) / n, Math.floor(i / (n + 1)) / rows))
  g.computeVertexNormals()
  return m.ink(g, paint)
}

// The silver crescents thin out towards the nearly black tail.
function scales(m, d, lite) {
  const rows = lite ? 7 : 11,
    count = lite ? 17 : 26,
    n = lite ? 4 : 6
  for (let j = 0; j < rows; j++) {
    const a = (j / (rows - 1) - 0.5) * 2
    for (let i = 0; i < count; i++) {
      const x = 1.174 - ((i + 0.5 * (j % 2)) * 1.51) / count
      const gleam = Math.cos(4.6 * i + 7.34 * j) ** 8
      sheet(
        m,
        n,
        2,
        (u, v) => {
          const t = (u * 2 - 1) * d,
            arc = 1 - t * t
          return flank(
            x - ((0.78 - 0.41 * v) * arc) / count,
            a + (t * 1.23) / rows,
            d,
            0.0016 + 0.0032 * arc * Math.sin(v * Math.PI)
          )
        },
        (x, y, z, k) => {
          const row = Math.floor(k / (n + 1))
          return skin(x, y).lerp(
            row === 1 ? cream : soot,
            (row === 1 ? 0.043 + 0.113 * gleam : row === 2 ? 0.14 : 0.025) * clamp(x + 0.41)
          )
        }
      )
    }
  }
}

function fin(m, id, root, edge, rays, pale = false) {
  const rim = new T.CatmullRomCurve3(edge.map((p) => new T.Vector3(...p)))
  const n = 2 * rays
  const g = sheet(
    m,
    n,
    6,
    (u, v) => {
      const rib = Math.cos(TAU * rays * u)
      const p = blend(blend(...root, u), rim.getPoint(u).toArray(), v * (0.989 + 0.011 * rib))
      p[2] += 0.003 * v * rib
      return p
    },
    (x, y, z, k) => {
      const light = (k % (n + 1)) % 2 ? 0.24 : 0.56
      return pale ? color(0x9c864f).lerp(cream, light) : soot.clone().lerp(blue, light)
    }
  )
  bind(g, 0, id, (x, y, z, k) => Math.floor(k / (n + 1)) / 6)
}

// Separate outer and inner curves keep the sharp notch between the
// two swept lobes. A second joint turns the tips after the narrow wrist.
function tail(m) {
  const edge = (points) => new T.CatmullRomCurve3(points.map(([x, y]) => new T.Vector3(x, y, 0)))
  const fork = edge([
    [-0.52, -0.067],
    [-0.63, -0.07],
    [-0.74, -0.06],
    [-0.823, -0.041],
  ])
  for (const [outside, inside] of [
    [
      [
        [-0.52, -0.014],
        [-0.669, 0.045],
        [-0.814, 0.143],
        [-0.88, 0.251],
        [-0.854, 0.32],
      ],
      [
        [-0.823, -0.041],
        [-0.874, 0.052],
        [-0.898, 0.186],
        [-0.891, 0.251],
        [-0.854, 0.32],
      ],
    ],
    [
      [
        [-0.52, -0.125],
        [-0.675, -0.113],
        [-0.851, -0.114],
        [-0.983, -0.166],
        [-1.04, -0.232],
      ],
      [
        [-0.823, -0.041],
        [-0.904, -0.066],
        [-0.973, -0.114],
        [-1.015, -0.173],
        [-1.04, -0.232],
      ],
    ],
  ]) {
    const rim = edge(outside),
      cut = edge(inside)
    const n = m.world.cpu ? 12 : 22
    const g = sheet(
      m,
      n,
      10,
      (u, v) => {
        const q = fork.getPoint(v).lerp(rim.getPoint(v), u)
        const correction = cut.getPoint(u).sub(fork.getPoint(1).lerp(rim.getPoint(1), u))
        q.addScaledVector(correction, v * v)
        q.z = 0.011 * Math.sin(v * Math.PI) + 0.0025 * v * Math.cos(Math.PI * n * u)
        return q.toArray()
      },
      (x, y, z, k) =>
        soot.clone().lerp(blue, 0.08 + 0.27 * clamp(3 * (x + 0.96)) + 0.115 * ((k % (n + 1)) % 2))
    )
    bind(g, 1, 2, (x) => T.MathUtils.smoothstep(-x, 0.645, 0.96))
  }
}

function cheek(m, d) {
  const edge = (a) => 1.226 + 0.155 * (a - 0.127) ** 2
  const seam = Array.from({ length: 12 }, (_, i) => {
    const a = -1.05 + i * 0.164
    return flank(edge(a), a, d, 0.003)
  })
  m.curl(seam, [0.002, 0.01, 0.013, 0.008, 0.001], 0x4a3026, 18, 6)
  const cover = sheet(
    m,
    16,
    7,
    (u, v) => {
      const a = (u - 0.5) * 1.804 - 0.148
      return flank(
        mix(1.49, edge(a), v),
        a,
        d,
        0.001 + 0.014 * Math.sin(Math.PI * u) * Math.sin(2.15 * v)
      )
    },
    (x, y, z, i) => skin(x, y).lerp(cream, i >= 119 ? 0.68 : i >= 102 ? 0.23 : 0.063)
  )
  bind(cover, 0, 5 + d, (x, y, z, i) => Math.floor(i / 17) / 7)
  const eye = m.shapes.length
  m.oval([0, 0, 0], [0.052, 0.049, 0.017], 0x1e3035, undefined, 18)
  m.oval([0, 0, d * 0.013], [0.038, 0.037, 0.012], 0x7c8271, undefined, 16)
  m.ring([0, 0, d * 0.02], 0.029, 0.003, 0xbdb487, [0, 0, 0], 16)
  m.oval([0.001, 0, d * 0.023], [0.024, 0.026, 0.008], 0x0c1416, undefined, 14)
  m.oval([-0.009, 0.009, d * 0.031], [0.006, 0.009, 0.003], 0xfffbdc, undefined, 9)
  placeParts(m, eye, flank(1.581, 0.3, d, 0.002), [-d * 0.214, d * 0.208, 0])
  fin(
    m,
    8 + d,
    [flank(1.203, -0.58, d), flank(1.237, -0.421, d)],
    [
      [1.149, -0.195, d * 0.158],
      [1.065, -0.229, d * 0.167],
      [1.027, -0.227, d * 0.167],
      [1.062, -0.172, d * 0.167],
      [1.146, -0.118, d * 0.158],
      [1.223, -0.073, d * 0.146],
    ],
    9,
    true
  )
}

function mouth(m, sides) {
  const jaw = [
    [1.451, -0.115, -0.115, 0],
    [1.525, -0.127, -0.092, 0.101],
    [1.603, -0.125, -0.088, 0.112],
    [1.683, -0.112, -0.076, 0.096],
    [1.75, -0.088, -0.059, 0.075],
    [1.792, -0.059, -0.034, 0.048],
    [1.813, -0.021, -0.021, 0],
  ]
  const lower = rings(
    m,
    jaw.length,
    sides,
    (i, a) => {
      const [x, lo, hi, r] = jaw[i]
      const h = Math.cos(a)
      return [x, mix(lo, hi, 0.78 + (h < 0 ? 0.78 : 0.22) * h), r * Math.sin(a)]
    },
    (x, y, z, i) =>
      Math.cos((TAU * i) / sides) > 0.03 ? color(0x53352a) : cream.clone().lerp(silver, 0.22)
  )
  const open = (x) => T.MathUtils.smoothstep(x, 1.49, 1.62)
  bind(lower, 0, 3, open)
  for (const d of [-1, 1]) {
    const rim = jaw.slice(1).map(([x, lo, hi, r]) => [x, hi - 0.004, d * r])
    bind(m.curl(rim, [0.002, 0.007, 0.008, 0.006], 0xe5ce9f, 15, 6), 0, 3, open)
    const upper = [1.55, 1.604, 1.672, 1.754, 1.798, 1.815].map((x) => flank(x, -0.21, d))
    m.curl(upper, [0.002, 0.005, 0.006, 0.004], 0x84978c, 15, 6)
  }
}

export function herring(m) {
  const lite = m.world.cpu,
    sides = lite ? 24 : 40
  const start = m.shapes.length
  rings(m, profile.length, sides, (i, a) => flank(profile[i][0], Math.PI / 2 - a), skin)
  for (const d of [-1, 1]) scales(m, d, lite)
  for (const g of m.shapes.slice(start)) bind(g, 0, 1, (x) => T.MathUtils.smoothstep(-x, 0.177, 0.515))
  tail(m)
  fin(
    m,
    10,
    [
      [0.887, 0.239, 0],
      [1.238, 0.248, 0],
    ],
    [
      [0.84, 0.441, 0],
      [0.893, 0.391, 0],
      [0.99, 0.341, 0],
      [1.112, 0.302, 0],
      [1.24, 0.269, 0],
    ],
    12
  )
  fin(
    m,
    11,
    [
      [0.232, 0.102, 0],
      [0.381, 0.143, 0],
    ],
    [
      [0.19, 0.181, 0],
      [0.247, 0.159, 0],
      [0.334, 0.161, 0],
      [0.39, 0.169, 0],
    ],
    6
  )
  for (const d of [-1, 1]) cheek(m, d)
  mouth(m, sides)
  assign(m, start, 0)
  const b = palette()
  function update(t, beat = 0) {
    const breath = 0.5 - 0.5 * Math.cos(4.63 * t + 0.34 * Math.sin(1.97 * t))
    const twitch = beat * Math.sin(t * 21)
    pivot(b[1], b[0], [-0.253, -0.067, 0], 0, 0.024 * Math.sin(3 * t) + 0.078 * twitch, -0.044 * beat)
    pivot(
      b[2],
      b[1],
      [-0.655, -0.067, 0],
      0,
      0.04 * Math.sin(3 * t - 0.42) + 0.169 * beat * Math.sin(t * 21 - 0.74),
      -0.058 * beat
    )
    pivot(b[3], b[0], [1.494, -0.105, 0], 0, 0, -0.049 * breath - 0.094 * beat)
    for (const d of [-1, 1]) {
      pivot(b[5 + d], b[0], [1.49, 0.02, 0.122 * d], 0, d * (0.019 * breath + 0.024 * beat))
      pivot(
        b[8 + d],
        b[0],
        [1.205, -0.088, 0.137 * d],
        0,
        d * (0.024 * breath + 0.022 * twitch),
        -0.11 * beat
      )
    }
    pivot(b[10], b[0], [0.915, 0.252, 0], 0.047 * Math.sin(4.63 * t) + 0.175 * twitch)
    pivot(b[11], b[0], [0.248, 0.129, 0], 0.077 * Math.sin(4.63 * t - 0.42) + 0.256 * twitch)
  }
  return { b, update }
}
