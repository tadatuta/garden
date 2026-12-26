import { PlaneGeometry } from 'three'
import { cuts } from '../../foley.js'
import { clamp, color, mix, TAU } from '../../paint.js'
import { Model, cream, ink, ivory } from '../art.js'
import { terrainY } from '../grove.js'
import { base, height, X, Z } from '../map.js'
import { assign, bind, blink, pivot, pulse, random } from '../rig.js'
import { rings, sweep, surfaceSampler } from '../sculpt.js'
import { animateModel } from '../wildlife.js'

const honey = color(0xd9a15c),
  straw = color(0xffe1a0)
const coat = (x, y, z) =>
  honey
    .clone()
    .lerp(straw, clamp(0.12 - 0.77 * (x + 0.36) + 0.26 * Math.abs(z)))
    .multiplyScalar(0.97 + 0.045 * Math.sin(69 * x - 47 * y + 61 * z))
const horn = 0x805029
const period = 21,
  cue = 2.6,
  pitch = 1.08

// One continuous line from the nape to the weight-bearing rump.
function haunches(m) {
  const rows = [
    [2.81, -0.97, -0.86, 0.025],
    [2.67, -1.13, -0.55, 0.29],
    [2.4, -1.22, -0.28, 0.37],
    [2.17, -1.005, -0.06, 0.418],
    [1.93, -0.941, 0.051, 0.463],
    [1.67, -0.901, 0.176, 0.499],
    [1.34, -0.824, 0.271, 0.55],
    [1.087, -0.764, 0.323, 0.568],
    [0.84, -0.657, 0.341, 0.537],
    [0.614, -0.572, 0.324, 0.493],
    [0.383, -0.541, 0.269, 0.46],
    [0.203, -0.48, 0.19, 0.409],
    [0.087, -0.38, 0.076, 0.33],
    [0.021, -0.331, -0.069, 0.193],
    [0.004, -0.2, -0.19, 0.012],
  ]
  const trunk = rings(
    m,
    rows.length,
    36,
    (j, a) => {
      const [y, l, r, d] = rows[j]
      return [mix(l, r, 0.5 + 0.5 * Math.cos(a)), y, d * Math.sin(a)]
    },
    coat
  )
  bind(trunk, 0, 1, (_, y) => clamp((y - 0.61) * 0.79))
  for (const d of [-1, 1]) {
    const off = d > 0 ? 0 : -0.102
    const hock = -0.912 + off
    sweep(
      m,
      [
        [-0.072, 0.974, 0.202 * d, 0.042],
        [-0.104, 0.812, 0.304 * d, 0.231, 0.177],
        [-0.224, 0.615, 0.369 * d, 0.326, 0.235],
        [-0.38, 0.46, 0.41 * d, 0.335, 0.212],
        [-0.529, 0.366, 0.426 * d, 0.299, 0.171],
        [-0.672 + off * 0.4, 0.322, 0.429 * d, 0.222, 0.137],
        [hock + 0.132, 0.245, 0.437 * d, 0.131, 0.104],
        [hock + 0.05, 0.141, 0.44 * d, 0.089, 0.081],
        [hock, 0.096, 0.45 * d, 0.092, 0.076],
        [hock - 0.098, 0.071, 0.455 * d, 0.061, 0.069],
        [hock - 0.219, 0.056, 0.476 * d, 0.052, 0.081],
        [hock - 0.269, 0.066, 0.483 * d, 0.024, 0.07],
      ],
      coat,
      22
    )
    for (const s of [-1, 1]) {
      const z = 0.481 * d + 0.042 * s
      sweep(
        m,
        [
          [hock - 0.19, 0.061, z, 0.036, 0.039],
          [hock - 0.245, 0.051, z, 0.054, 0.046],
          [hock - 0.321, 0.037, z + 0.012 * s, 0.037, 0.039],
          [hock - 0.367, 0.023, z + 0.019 * s, 0.019, 0.026],
          [hock - 0.381, 0.012, z + 0.021 * s, 0.004],
        ],
        (x) => color(horn).lerp(straw, clamp((x - hock + 0.405) * 5)),
        12
      )
    }
  }
  // Seat and soles share the actual triangulated floor, including its slope.
  const x = X(m.u),
    z = Z(m.v),
    y = base(m.u, m.v)
  for (const g of m.shapes) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const h = p.getY(i)
      if (h > 0.55) continue
      const u = x + p.getX(i),
        v = z + p.getZ(i)
      const floor = m.world.ground ? terrainY(m.world.ground, u, v) : height(u, v)
      p.setY(i, Math.max(0, h) + (floor - y) * clamp((0.55 - h) * 2.5))
    }
    g.computeVertexNormals()
  }
  const curl = [
    [0.227, 0.621, 0],
    [0.377, 0.521, 0],
    [0.422, 0.366, 0.034],
  ]
  for (let j = 0; j <= 17; j++) {
    const a = 0.384 * j
    curl.push([0.351 + 0.079 * Math.cos(a), 0.291 - 0.079 * Math.sin(a) - 0.017 * a, 0.039 + 0.017 * a])
  }
  bind(m.curl(curl, [0.046, 0.032, 0.019, 0.015, 0.004], coat, 34, 7), 0, 10, (_, y) =>
    clamp((0.573 - y) * 4)
  )
  const p = trunk.attributes.position
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    if (x < 0.01 || y > 1.78 || y < 0.58 || random(i, 8) < 0.33) continue
    const k = 0.093 + 0.198 * random(i, 9)
    const hair = m.curl(
      [
        [x - 0.013, y, z],
        [x + 0.034, y - 0.4 * k, z * 1.082],
        [x + 0.048, y - k, z * 1.13],
      ],
      [0.008, 0.006, 0.0004],
      i % 3 ? 0xa56730 : cream,
      5,
      4
    )
    bind(hair, 0, 1, clamp((y - 0.61) * 0.79))
  }
}

function offer(m) {
  for (const side of [-1, 1]) {
    const start = m.shapes.length
    const reach = side < 0 ? -0.281 : 0
    sweep(
      m,
      [
        [-0.598, 2.214, side * 0.159, 0.05],
        [-0.665, 2.107, side * 0.294, 0.167, 0.138],
        [-0.723, 1.945, side * 0.389, 0.19, 0.156],
        [-0.801, 1.838, side * 0.409, 0.146, 0.119],
        [-0.941, 1.847, side * 0.431, 0.118, 0.096],
        [-1.094, 1.892, side * 0.419, 0.091, 0.086],
        [-1.356 + reach * 0.52, 1.948, 0.374 * side, 0.068, 0.063],
        [-1.492 + reach, 1.968, 0.354 * side, 0.054, 0.06],
        [-1.6 + reach, 1.999, 0.35 * side, 0.063, 0.069],
        [-1.658 + reach, 2.016, 0.35 * side, 0.033, 0.057],
      ],
      coat,
      16
    )
    for (const d of [-1, 1]) {
      const z = side * 0.35 + d * 0.039
      sweep(
        m,
        [
          [-1.581 + reach, 2.001, z, 0.031],
          [-1.65 + reach, 2.017, z, 0.046, 0.036],
          [-1.711 + reach, 2.041, z, 0.036, 0.032],
          [-1.767 + reach, 2.067, z + 0.005 * d, 0.018, 0.022],
          [-1.792 + reach, 2.085, z, 0.001],
        ],
        (x) => color(0x9b6432).lerp(straw, clamp((x - reach + 1.797) * 5)),
        12
      )
    }
    assign(m, start, side < 0 ? 1 : 2)
  }
  // The shaft lies in the cleft of the hoof. Split the vane into individual barbs.
  const first = m.shapes.length
  const point = (s) => {
    const t = s > 0 ? 0.813 * s : s
    return [-1.72 + 0.43 * t, 2.04 + 0.44 * t - 0.04 * t * t, 0.35 - 0.12 * t]
  }
  m.curl([point(-1), point(-0.4), point(0.45), point(1)], [0.004, 0.013, 0.011, 0.001], ivory, 20, 7)
  m.rod(point(-0.896), point(-1), 0.011, 0.001, ink, 7)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 22; j++) {
      const t = 0.087 + j * 0.04
      const width = s * Math.sin((t - 0.052) * Math.PI) * 0.043 * (1 + 0.13 * s)
      const [x, y, z] = point(t + 0.14 * (1 - t))
      m.rod(point(t), [x - width, y + width, z], 0.015, 0.008, j % 3 ? ivory : 0xdac397, 5)
    }
  }
  assign(m, first, 2)
}

// The upper muzzle has a long flat bridge, a lifted disc and a hollow below the eye.
function face(m) {
  const start = m.shapes.length
  const rows = [
    [-1.74, 2.612, 0.088, 0.122],
    [-1.682, 2.61, 0.086, 0.12],
    [-1.58, 2.606, 0.096, 0.138],
    [-1.515, 2.613, 0.121, 0.168],
    [-1.466, 2.628, 0.157, 0.201],
    [-1.408, 2.638, 0.203, 0.233],
    [-1.35, 2.625, 0.243, 0.261],
    [-1.267, 2.6, 0.293, 0.303],
    [-1.18, 2.574, 0.329, 0.329],
    [-1.079, 2.555, 0.353, 0.353],
    [-0.936, 2.539, 0.354, 0.361],
    [-0.77, 2.503, 0.296, 0.318],
    [-0.61, 2.472, 0.213, 0.219],
    [-0.52, 2.467, 0.012, 0.021],
  ]
  const skull = rings(
    m,
    rows.length,
    32,
    (j, a) => {
      const [x, y, r, d] = rows[j]
      const hollow = Math.exp(-(((x + 1.36) / 0.075) ** 2 + ((y + r * Math.cos(a) - 2.651) / 0.069) ** 2))
      return [x, y + r * Math.cos(a), (d - 0.023 * hollow) * Math.sin(a)]
    },
    (x, y, z) =>
      color(0xbc773b).lerp(straw, clamp(0.19 + 1.48 * (2.82 - y) + 0.12 * Math.sin(42 * z - 52 * x)))
  )
  m.oval([-1.727, 2.61, 0], [0.047, 0.112, 0.151], 0xc88c65, [0, 0, 0.087], 28)
  const surface = surfaceSampler(skull, 2.28, 2.94)
  for (const d of [-1, 1]) {
    m.oval([-1.769, 2.625, 0.068 * d], [0.009, 0.034, 0.023], 0x613324, [0.29 * d, 0.18 * d, -0.04], 16)
    const pt = (x, y, dz = 0) => [x, y, d * (surface(x, y, 0.18) + dz)]
    const eye = m.shapes.length
    m.oval(pt(-1.358, 2.657, 0.007), [0.075, 0.036, 0.023], 0x683c24, [0, -0.44 * d, -0.095], 20)
    m.oval(pt(-1.362, 2.657, 0.021), [0.057, 0.027, 0.018], 0xf2cd84, [0, -0.4 * d, -0.12], 16)
    m.oval(pt(-1.38, 2.659, 0.031), [0.028, 0.025, 0.019], ink, [], 18)
    m.oval(pt(-1.39, 2.668, 0.049), [0.008, 0.008, 0.006], ivory, [], 10)
    m.curl(
      [
        pt(-1.443, 2.654, 0.008),
        pt(-1.38, 2.681, 0.033),
        pt(-1.334, 2.68, 0.031),
        pt(-1.264, 2.639, 0.014),
      ],
      [0.003, 0.012, 0.013, 0.002],
      0x3b2519,
      12,
      6
    )
    assign(m, eye, 8)
    m.curl(
      [pt(-1.473, 2.664), pt(-1.4, 2.716, 0.009), pt(-1.349, 2.725, 0.01), pt(-1.246, 2.688)],
      [0.003, 0.026, 0.031, 0.002],
      0xe4b568,
      11,
      7
    )
    for (let i = 0; i < 28; i++) {
      const x = -1.605 + random(i, 3) * 0.47
      const y = 2.459 + random(i, 5) * 0.125
      const z = surface(x, y, 0)
      if (z < 0.1) continue
      m.curl(
        [
          [x, y, d * (z - 0.003)],
          [x + 0.041, y - 0.011, d * (z + 0.038)],
          [x + 0.091, y - 0.048, d * (z + 0.066)],
        ],
        [0.004, 0.003, 0.0004],
        i % 3 ? cream : 0xb17436,
        5,
        4
      )
    }
  }
  assign(m, start, 4)
  const jaw = m.shapes.length
  sweep(
    m,
    [
      [-1.711, 2.502, 0, 0.003],
      [-1.659, 2.491, 0, 0.022, 0.091],
      [-1.556, 2.464, 0, 0.042, 0.114],
      [-1.45, 2.424, 0, 0.073, 0.156],
      [-1.305, 2.401, 0, 0.113, 0.201],
      [-1.134, 2.395, 0, 0.137, 0.249],
      [-0.959, 2.371, 0, 0.088, 0.162],
    ],
    coat,
    22
  )
  for (const d of [-1, 1]) {
    m.curl(
      [
        [-1.72, 2.513, 0.046 * d],
        [-1.611, 2.51, 0.094 * d],
        [-1.526, 2.491, 0.117 * d],
        [-1.434, 2.47, 0.161 * d],
        [-1.353, 2.474, 0.207 * d],
      ],
      [0.003, 0.009, 0.013, 0.011, 0.002],
      0x632e21,
      15,
      6
    )
  }
  assign(m, jaw, 5)
  for (const d of [-1, 1]) {
    const ear = m.shapes.length
    sweep(
      m,
      [
        [-1.126, 2.684, d * 0.236, 0.093, 0.073],
        [-1.122, 2.72, d * 0.339, 0.119, 0.057],
        [-1.139, 2.774, d * 0.424, 0.118, 0.045],
        [-1.191, 2.805, d * 0.497, 0.087, 0.034],
        [-1.247, 2.791, d * 0.558, 0.051, 0.021],
        [-1.264, 2.747, d * 0.599, 0.004],
      ],
      (x, y, z) => color(0xeab265).lerp(color(0xb65d3b), clamp((Math.abs(z) - 0.44) * 5)),
      16,
      [0, 1, 0]
    )
    m.curl(
      [
        [-1.17, 2.745, d * 0.335],
        [-1.199, 2.807, d * 0.434],
        [-1.251, 2.825, d * 0.517],
        [-1.268, 2.754, d * 0.597],
      ],
      [0.012, 0.029, 0.021, 0.002],
      0xf2c982,
      12,
      7
    )
    assign(m, ear, d < 0 ? 6 : 7)
  }
}

// Polar sections are closed at the crown. Below the brow the two selvedges
// part, passing either side of the face and splaying over the shoulders.
function veil(m, dark) {
  const rows = [
    [-1.055, 3.059, -1.044, 3.058, 0.005, 0],
    [-1.199, 3.044, -0.861, 3.036, 0.173, 0],
    [-1.298, 3.007, -0.737, 2.979, 0.278, 0],
    [-1.361, 2.951, -0.623, 2.907, 0.348, 0],
    [-1.402, 2.895, -0.526, 2.839, 0.382, 0],
    [-1.378, 2.868, -0.456, 2.746, 0.395, 0.434],
    [-1.31, 2.826, -0.39, 2.653, 0.404, 0.816],
    [-1.225, 2.766, -0.33, 2.547, 0.418, 1.063],
    [-1.166, 2.683, -0.267, 2.477, 0.431, 1.228],
    [-1.134, 2.542, -0.182, 2.392, 0.441, 1.256],
    [-1.102, 2.39, -0.089, 2.32, 0.448, 1.261],
    [-1.035, 2.248, 0.019, 2.249, 0.502, 1.254],
    [-0.936, 2.098, 0.105, 2.18, 0.569, 1.237],
    [-0.854, 1.927, 0.199, 2.103, 0.605, 1.232],
    [-0.794, 1.761, 0.269, 2.022, 0.618, 1.244],
    [-0.734, 1.559, 0.342, 1.909, 0.63, 1.256],
    [-0.689, 1.392, 0.39, 1.794, 0.641, 1.285],
  ]
  const last = dark ? 14 : 16
  const point = (j, u) => {
    let [l, top, r, back, d, gap] = rows[j]
    const open = gap / 1.26
    if (dark) {
      const w = clamp((j - 4) / 4)
      l += 0.132 * w + 0.024
      top += 0.041 * (1 - w) + 0.014
      back += 0.029
      gap += 0.201 * w
      r += 0.024
      d += 0.026
    }
    const a = gap + (TAU - 2 * gap) * u
    const f = (Math.cos(gap) - Math.cos(a)) / (1 + Math.cos(gap))
    const fold = 0.024 * open * Math.cos(12 * a + 0.34 * j) + 0.009 * open * Math.sin(21 * a - 0.21 * j)
    return [
      mix(l, r, f) - fold * Math.cos(a),
      mix(top, back, f) +
        open * (fold - 0.031 * Math.sin(a * 2)) -
        0.062 * Math.sin(a) ** 2 * (1 - open) * clamp(j * 0.25),
      (d + fold) * Math.sin(a),
    ]
  }
  const n = m.world.cpu ? 56 : 88
  const fabric = new PlaneGeometry(1, 1, n, last)
  const p = fabric.attributes.position
  for (let j = 0; j <= last; j++)
    for (let i = 0; i <= n; i++) p.setXYZ(j * (n + 1) + i, ...point(j, i / n))
  fabric.computeVertexNormals()
  const hem = (g) => bind(g, 1, 4, (_, y) => clamp((y - 2.01) / 0.681))
  hem(
    m.ink(fabric, (x, y, z) =>
      color(dark ? 0x242022 : ivory).multiplyScalar(0.96 + 0.065 * Math.sin(82 * x + 17 * y + 24 * z))
    )
  )
  const rim = dark ? 0x392f2a : 0xe6cd9e
  for (const u of [0, 1]) {
    const path = rows.slice(4, last + 1).map((_, j) => point(j + 4, u))
    hem(m.curl(path, [0.011, 0.014, 0.009], rim, 24, 6))
  }
  hem(
    m.curl(
      Array.from({ length: n + 1 }, (_, i) => point(last, i / n)),
      [0.01],
      rim,
      n,
      5
    )
  )
}

function persuade({ b, id }, t) {
  const u = t % period,
    cycle = Math.floor(t / period)
  const note = (u - cue) * pitch * (0.975 + 0.05 * random(id, cycle)) * 20
  const k = Math.floor(note),
    env = cuts.grunt[2]
  const call = mix(env[k] ?? 0, env[k + 1] ?? 0, note - k)
  const coax = pulse(u, 1.37, 2.57, 4.14, 5.31) + pulse(u, 11.31, 12.62, 13.53, 15.26)
  const breathe = Math.sin(1.93 * t) + 0.34 * Math.sin(2.67 * t)
  const insist = pulse(u, 5.06, 5.72, 6.32, 7.86) + pulse(u, 15.97, 16.61, 17.36, 18.77)
  pivot(b[1], b[0], [-0.274, 0.62, 0], 0, 0, 0.004 * breathe + 0.009 * coax)
  pivot(b[2], b[1], [-0.718, 1.924, 0], 0, 0, 0.039 * insist - 0.007 * breathe)
  pivot(
    b[4],
    b[1],
    [-0.918, 2.445, 0],
    0.028 * Math.sin(1.61 * t),
    0.037 * Math.sin(1.92 * t),
    0.062 * coax + 0.018 * breathe - 0.033 * call,
    0.037 * (1 - coax)
  )
  pivot(b[5], b[4], [-1.217, 2.446, 0], 0, 0, 0.104 * call + 0.007 * (breathe + 1))
  for (const d of [-1, 1]) {
    const s = (t + 0.21 * d) % 5.82
    const flick = pulse(s, 2.357, 2.49, 2.558, 2.907)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      [-1.121, 2.719, d * 0.327],
      d * (0.33 * flick - 0.141 * coax),
      d * 0.183 * flick,
      0.043 * breathe
    )
  }
  const close = 0.94 * blink(t, id)
  b[8]
    .makeScale(1, 1 - close, 1)
    .setPosition(0, 2.657 * close, 0)
    .premultiply(b[4])
  pivot(b[10], b[0], [0.343, 0.517, 0], 0.29 * Math.sin(t * 3.18), 0, 0.094 * breathe)
}

export function wimple(w) {
  const m = new Model(w, 1742, 949, 'Свинья в белом покрывале')
  haunches(m)
  offer(m)
  face(m)
  veil(m, false)
  veil(m, true)
  const beast = {
    kind: 'boar',
    reach: -1.358,
    eye: 2.657,
    voice: ['grunt', 10, 0.245, period, pitch],
    voiceCue: [period, cue],
    voicePoint: [-1.655, 2.508, 0],
    voiceJoint: 4,
  }
  animateModel(m, persuade, { beast, fixed: true })
  const o = m.place()
  w.block(o.position.x - 0.386, o.position.z, 0.784)
  return o
}
