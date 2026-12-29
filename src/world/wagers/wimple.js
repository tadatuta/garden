import { cueSpeed } from '../events.js'
import { PlaneGeometry } from 'three'
import { cuts } from '../../foley.js'
import { clamp, color, mix, TAU } from '../../paint.js'
import { Model, cream, ink, ivory } from '../art.js'
import { terrainY } from '../grove.js'
import { base, height, X, Z } from '../map.js'
import { assign, bind, pivot, pulse, random } from '../rig.js'
import { join, rings, sweep, surfaceSampler } from '../sculpt.js'
import { animateModel } from '../wildlife.js'

const honey = color(0xd9a15c),
  straw = color(0xffe1a0),
  umber = color(0x946033)
const bell = (x, w) => Math.exp(-((x / w) ** 2))
const coat = (x, y, z) => {
  const light = clamp(0.29 - 0.44 * x + 0.28 * Math.abs(z) + 0.1 * Math.sin(5 * y + 4 * x))
  const grain = Math.sin(66 * x + 51 * Math.abs(z) - 11 * y + 0.8 * Math.sin(21 * y))
  const mottling = Math.sin(13 * x - 8 * y) * Math.cos(12 * z + 5 * y)
  const shadow = 0.28 * bell(y - 0.33, 0.39) * bell(z, 0.42) + 0.11 * bell(y - 1.72, 0.23)
  return honey
    .clone()
    .lerp(straw, light)
    .lerp(umber, shadow)
    .multiplyScalar(0.99 + 0.039 * grain + 0.047 * mottling)
}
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
    m.world.cpu ? 36 : 52,
    (j, a) => {
      const [y, l, r, d] = rows[j]
      const c = Math.cos(a),
        s = Math.sin(a)
      const shoulder = 0.055 * bell(y - 1.92, 0.26) * bell(c + 0.51, 0.31)
      const flank = 0.038 * bell(y - 1.06 + 0.28 * c, 0.29) * bell(c - 0.39, 0.55)
      const tuck = 0.044 * bell(y - 1.36 - 0.18 * c, 0.24) * bell(c + 0.57, 0.42)
      const spine = 0.031 * bell(y - 1.08, 0.52) * bell(c - 1, 0.11)
      const fall = 0.037 * Math.abs(s) * bell(y - 1.54, 0.37)
      return [mix(l, r, 0.5 + 0.5 * c) + spine, y - fall, (d + shoulder + flank - tuck) * s]
    },
    coat
  )
  bind(trunk, 0, 1, (_, y) => clamp((y - 0.61) * 0.79))
  for (const d of [-1, 1]) {
    const off = d > 0 ? 0 : -0.102
    const hock = -0.912 + off
    const leg = sweep(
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
      m.world.cpu ? 18 : 26
    )
    join(leg, [-0.278, 0.57, 0.231 * d], [0.44, 0.47, 0.398], 0.7)
    bind(leg, 0, 1, (_, y) => clamp((y - 0.64) * 0.77))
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
    const foreleg = sweep(
      m,
      [
        [-0.598, 2.214, side * 0.159, 0.05],
        [-0.665, 2.107, side * 0.294, 0.167, 0.138],
        [-0.723, 1.945, side * 0.389, 0.177, 0.151],
        [-0.756, 1.879, side * 0.404, 0.156, 0.135],
        [-0.815, 1.836, side * 0.415, 0.138, 0.111],
        [-0.878, 1.828, side * 0.426, 0.109, 0.097],
        [-0.941, 1.847, side * 0.431, 0.111, 0.096],
        [-1.094, 1.892, side * 0.419, 0.091, 0.086],
        [-1.242 + reach * 0.28, 1.927, side * 0.393, 0.077, 0.072],
        [-1.356 + reach * 0.52, 1.948, 0.374 * side, 0.068, 0.063],
        [-1.492 + reach, 1.968, 0.354 * side, 0.054, 0.06],
        [-1.6 + reach, 1.999, 0.35 * side, 0.063, 0.069],
        [-1.658 + reach, 2.016, 0.35 * side, 0.033, 0.057],
      ],
      coat,
      m.world.cpu ? 16 : 24
    )
    join(foreleg, [-0.675, 2.031, 0.216 * side], [0.31, 0.31, 0.26], 0.62)
    if (side > 0) bind(foreleg, 1, 2, (x) => clamp((-x - 0.71) * 2.26))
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
    // Pass the far hoof behind the back of the arm.
    for (const piece of m.shapes.slice(start)) {
      const p = piece.attributes.position
      for (let i = 0; i < p.count; i++) {
        // The near hoof reaches around the braced forearm. Its cleft and
        // the quill stay in the same plane throughout the gesture.
        const offset =
          side < 0 ? -0.171 * clamp((2.15 - p.getY(i)) * 3.8) : 0.117 * clamp((-1.495 - p.getX(i)) * 6)
        p.setZ(i, p.getZ(i) + offset)
      }
      piece.computeVertexNormals()
    }
    assign(m, start, side < 0 ? 1 : 2)
  }
  // The shaft lies in the cleft of the hoof. Split the vane into individual barbs.
  const first = m.shapes.length
  const point = (s) => {
    const t = s > 0 ? 0.813 * s : s
    return [-1.72 + 0.43 * t, 2.04 + 0.44 * t - 0.04 * t * t, 0.467 - 0.248 * t]
  }
  m.curl([point(-1), point(-0.4), point(0.45), point(1)], [0.004, 0.013, 0.011, 0.001], ivory, 20, 7)
  m.rod(point(-0.896), point(-1), 0.011, 0.001, ink, 7)
  for (const s of [-1, 1]) {
    for (let j = 0; j < 22; j++) {
      const t = 0.087 + j * 0.04
      const width = s * Math.sin((t - 0.052) * Math.PI) * 0.043 * (1 + 0.13 * s)
      const [x, y, z] = point(t + 0.14 * (1 - t))
      m.rod(point(t), [x - width, y + width, z], 0.008, 0.003, j % 3 ? ivory : 0xdac397, 5)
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
    m.world.cpu ? 32 : 52,
    (j, a) => {
      const [x, y, r, d] = rows[j]
      const h = y + r * Math.cos(a)
      const hollow = bell(x + 1.364, 0.091) * bell(h - 2.653, 0.058)
      const rim = bell(x + 1.346, 0.127) * bell(h - 2.719, 0.041)
      const jowl = bell(x + 1.21, 0.14) * bell(h - 2.457, 0.064)
      const bridge = bell(x + 1.53, 0.136) * bell(a - Math.PI, 0.52)
      return [x, h - 0.013 * bridge, (d - 0.035 * hollow + 0.023 * rim + 0.017 * jowl) * Math.sin(a)]
    },
    (x, y, z) => {
      const orbit = bell(x + 1.363, 0.14) * bell(y - 2.666, 0.087) * clamp(Math.abs(z) * 6.8)
      const lower = bell(y - 2.468, 0.054) * bell(x + 1.54, 0.22)
      const light = clamp(0.25 + 1.14 * (2.8 - y) + 0.12 * Math.sin(9 * x + 19 * y))
      const strokes = 0.055 * Math.sin(25 * y + 50 * z + 12 * x) * Math.cos(11 * z - 24 * x)
      return color(0xba7d42)
        .lerp(straw, light)
        .lerp(umber, 0.38 * orbit + 0.28 * lower)
        .multiplyScalar(1 + strokes)
    }
  )
  // The dark nostrils sit in concavities in the disc, with a raised lower rim.
  const disc = [
    [-1.762, 0.002],
    [-1.765, 0.24],
    [-1.769, 0.39],
    [-1.77, 0.51],
    [-1.771, 0.62],
    [-1.772, 0.74],
    [-1.769, 0.87],
    [-1.758, 0.97],
    [-1.737, 1],
    [-1.707, 0.87],
    [-1.694, 0.68],
  ]
  const nostril = (y, z) => {
    const v = y - 2.624
    return bell(v, 0.027) * bell(Math.abs(z) - 0.066 - 0.34 * v, 0.018)
  }
  rings(
    m,
    disc.length,
    m.world.cpu ? 36 : 56,
    (j, a) => {
      const [x, r] = disc[j]
      const y = 2.613 + 0.11 * r * Math.cos(a)
      const z = 0.146 * r * Math.sin(a) * (1 + 0.081 * Math.cos(a))
      return [x + 0.027 * nostril(y, z) * bell(j - 4, 2.7) + 0.08 * (y - 2.613), y, z]
    },
    (x, y, z) => {
      const bruise = clamp((2.66 - y) * 3.1 + 0.1 * Math.sin(39 * y + 42 * z))
      const pit = clamp((nostril(y, z) - 0.09) * 1.75) * clamp((-x - 1.71) * 40)
      return color(0xcca06c).lerp(color(0xab6344), bruise).lerp(color(0x503421), pit)
    }
  )
  const surface = surfaceSampler(skull, 2.28, 2.94)
  for (const d of [-1, 1]) {
    const pt = (x, y, dz = 0) => [x, y, d * (surface(x, y, 0.18) + dz)]
    const inner = pt(-1.42, 2.654, 0.008),
      outer = pt(-1.286, 2.634, 0.008)
    const eye = m.shapes.length
    m.oval(pt(-1.352, 2.651, 0.003), [0.071, 0.027, 0.025], 0x654026, [0, -0.48 * d, -0.13], 20)
    m.oval(pt(-1.364, 2.653, 0.02), [0.047, 0.014, 0.018], 0xba894b, [0, -0.4 * d, -0.13], 16)
    m.oval(pt(-1.381, 2.655, 0.033), [0.02, 0.014, 0.012], ink, [], 14)
    m.oval(pt(-1.387, 2.661, 0.044), [0.005, 0.004, 0.003], cream, [], 9)
    m.curl(
      [inner, pt(-1.378, 2.67, 0.039), pt(-1.335, 2.663, 0.033), outer],
      [0.002, 0.009, 0.011, 0.002],
      0x3b2519,
      12,
      6
    )
    m.curl(
      [inner, pt(-1.373, 2.639, 0.04), pt(-1.331, 2.635, 0.031), outer],
      [0.002, 0.007, 0.008, 0.002],
      0x986333,
      12,
      6
    )
    assign(m, eye, 8)
    m.curl(
      [pt(-1.452, 2.667), pt(-1.399, 2.698, 0.002), pt(-1.347, 2.704, 0.004), pt(-1.27, 2.666)],
      [0.002, 0.013, 0.017, 0.002],
      0xcea05b,
      11,
      7
    )
    for (let i = 0; i < (m.world.cpu ? 18 : 30); i++) {
      const x = -1.605 + random(i, 3) * 0.47
      const y = 2.459 + random(i, 5) * 0.125
      const z = surface(x, y, 0)
      if (z < 0.1) continue
      m.curl(
        [
          [x, y, d * (z - 0.003)],
          [x + 0.024, y - 0.012, d * (z + 0.028)],
          [x + 0.052, y - 0.034, d * (z + 0.044)],
        ],
        [0.0024, 0.0015, 0.0003],
        i % 3 ? 0xe1bc78 : 0xab753d,
        5,
        4
      )
    }
  }
  // Compress the muzzle toward the bridge where it brushes the hair.
  for (const part of m.shapes.slice(start)) {
    const p = part.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i)
      p.setX(i, x + 0.059 * clamp((-1.41 - x) * 3.1))
    }
    part.computeVertexNormals()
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
        [-1.099, 2.719, d * 0.293, 0.086, 0.041],
        [-1.061, 2.763, d * 0.332, 0.079, 0.026],
        [-1.018, 2.79, d * 0.354, 0.058, 0.019],
        [-0.969, 2.772, d * 0.369, 0.029, 0.012],
        [-0.946, 2.747, d * 0.364, 0.004],
      ],
      (x, y, z) => color(0xeab265).lerp(color(0xb65d3b), clamp((Math.abs(z) - 0.44) * 5)),
      16,
      [0, 1, 0]
    )
    m.curl(
      [
        [-1.135, 2.73, d * 0.302],
        [-1.099, 2.775, d * 0.331],
        [-1.047, 2.802, d * 0.357],
        [-0.953, 2.754, d * 0.368],
      ],
      [0.01, 0.012, 0.009, 0.002],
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
    const edgeFold = 0.024 * Math.cos(12 * a + 0.34 * j) + 0.009 * Math.sin(21 * a - 0.21 * j)
    const backFold = 0.028 * bell(u - 0.31 - 0.007 * j, 0.051) - 0.031 * bell(u - 0.57 + 0.004 * j, 0.051)
    const gathering = 0.016 * Math.sin(24 * u + 0.16 * j) + 0.011 * Math.sin(52 * u - 0.27 * j)
    const edge = 1 - pulse(u, 0.05, 0.25, 0.75, 0.95)
    const fold = open * mix(backFold + gathering, edgeFold, edge)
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
  const hem = (g) => {
    bind(g, 1, 4, (_, y) => clamp((y - 2.01) / 0.681))
    const { position, joints } = g.attributes
    for (let i = 0; i < position.count; i++) {
      const y = position.getY(i)
      if (y < 2.01) joints.setXYZ(i, 1, 11, 255 * clamp((2.01 - y) * 1.61))
    }
  }
  hem(
    m.ink(fabric, (x, y, z) => {
      const nap = Math.sin(82 * x + 17 * y + 24 * z) * Math.sin(29 * y - 46 * z)
      const crease = Math.sin(15 * x - 2 * y + 9 * z) * Math.cos(11 * z + 4 * y)
      const stain = bell(y - 1.69, 0.31) * bell(z, 0.4)
      return color(dark ? 0x201c1b : ivory)
        .lerp(color(dark ? 0x44372b : 0xc8a980), (dark ? 0.2 : 0.29) * stain)
        .multiplyScalar(0.97 + 0.038 * nap + 0.09 * crease)
    })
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

// Keep syllable peaks on the lower jaw. The skull and the veil follow
// the broader envelope of each grunt, even when scrubbing between cues.
const nod = cuts.grunt[2].map(
  (v, i, env) =>
    (6 * v + 4 * ((env[i - 1] ?? 0) + (env[i + 1] ?? 0)) + (env[i - 2] ?? 0) + (env[i + 2] ?? 0)) / 16
)

function persuade({ b, id }, t) {
  const u = ((t % period) + period) % period,
    a = (TAU * u) / period
  const note = (u - cue) * pitch * cueSpeed(id, Math.floor(t / period)) * 20
  const k = Math.floor(note),
    env = cuts.grunt[2]
  const call = mix(env[k] ?? 0, env[k + 1] ?? 0, note - k)
  const lift = mix(nod[k] ?? 0, nod[k + 1] ?? 0, note - k)
  const coax = pulse(u, 1.37, 2.57, 4.14, 5.31) + pulse(u, 11.31, 12.62, 13.53, 15.26)
  const breathe = Math.sin(6 * a) + 0.34 * Math.sin(9 * a)
  const insist = pulse(u, 5.06, 5.72, 6.32, 7.86) + pulse(u, 15.97, 16.61, 17.36, 18.77)
  const settle = pulse(u, 3.88, 4.69, 5.27, 6.82) + pulse(u, 13.28, 14.03, 14.68, 16.21)
  pivot(b[1], b[0], [-0.274, 0.62, 0], 0, 0, 0.004 * breathe + 0.009 * coax)
  pivot(b[2], b[1], [-0.718, 1.924, 0], 0, 0, 0.039 * insist - 0.007 * breathe)
  pivot(
    b[4],
    b[1],
    [-0.918, 2.445, 0],
    0.018 * Math.sin(5 * a) - 0.012 * coax,
    0.022 * Math.sin(6 * a) + 0.011 * settle,
    0.054 * coax + 0.013 * breathe - 0.029 * lift - 0.009 * settle,
    0.037 * (1 - coax) + 0.022 * pulse(u, 3.61, 4.18, 4.71, 5.52)
  )
  pivot(b[5], b[4], [-1.217, 2.446, 0], 0, 0, 0.091 * call + 0.004 * (breathe + 1) + 0.012 * settle)
  for (const d of [-1, 1]) {
    const s = u + 0.21 * d
    const flick = pulse(s, 2.357, 2.49, 2.558, 2.907) + pulse(s, 12.39, 12.57, 12.64, 13.08)
    pivot(
      b[d < 0 ? 6 : 7],
      b[4],
      [-1.121, 2.719, d * 0.327],
      d * (0.089 * flick - 0.062 * coax),
      d * 0.105 * flick,
      0.026 * breathe
    )
  }
  const blinkAt = (s) => pulse(u - s, 0, 0.078, 0.129, 0.326)
  const offset = random(id, 14) * 0.28
  const blink =
    blinkAt(3.41 + offset) + blinkAt(8.8 - offset) + blinkAt(13.78 + offset) + blinkAt(18.47 - offset)
  const close = 0.9 * blink + 0.07 * coax
  b[8]
    .makeScale(1, 1 - close, 1)
    .setPosition(0, 2.65 * close, 0)
    .premultiply(b[4])
  pivot(b[10], b[0], [0.343, 0.517, 0], 0.21 * Math.sin(11 * a) + 0.08 * settle, 0, 0.073 * breathe)
  pivot(b[11], b[1], [-0.421, 2.02, 0], 0.012 * breathe, 0, 0.018 * settle - 0.006 * breathe)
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
