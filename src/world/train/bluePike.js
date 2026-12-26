import * as T from 'three'
import { clamp, color, mix, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { bind, pivot, pulse } from '../rig.js'
import { blend, placeParts, rings, sweep } from '../sculpt.js'
import { animateModel } from '../wildlife.js'

const ease = T.MathUtils.smoothstep
const period = 28.6,
  cue = 17.37,
  pitch = 1.24
// The first sections describe the upper lip. The lower jaw turns up
// beneath it, meeting the cheek just behind the last tooth.
const profile = [
  [-2.56, 0.167, 0.167, 0],
  [-2.549, 0.125, 0.214, 0.062],
  [-2.516, 0.094, 0.255, 0.106],
  [-2.455, 0.071, 0.298, 0.144],
  [-2.406, 0.055, 0.321, 0.164],
  [-2.28, 0.039, 0.382, 0.198],
  [-2.176, 0.018, 0.421, 0.213],
  [-2.062, 0.004, 0.471, 0.225],
  [-1.974, -0.006, 0.501, 0.235],
  [-1.923, -0.029, 0.514, 0.241],
  [-1.89, -0.07, 0.522, 0.245],
  [-1.875, -0.131, 0.525, 0.246],
  [-1.861, -0.242, 0.528, 0.248],
  [-1.837, -0.36, 0.532, 0.251],
  [-1.776, -0.467, 0.538, 0.258],
  [-1.66, -0.497, 0.546, 0.273],
  [-1.456, -0.521, 0.553, 0.292],
  [-1.215, -0.544, 0.576, 0.31],
  [-1.012, -0.56, 0.606, 0.32],
  [-0.82, -0.573, 0.626, 0.328],
  [-0.52, -0.587, 0.646, 0.334],
  [-0.3, -0.59, 0.642, 0.334],
  [0, -0.585, 0.617, 0.331],
  [0.32, -0.564, 0.568, 0.316],
  [0.54, -0.54, 0.523, 0.298],
  [0.78, -0.515, 0.472, 0.272],
  [1.04, -0.493, 0.398, 0.242],
  [1.28, -0.471, 0.324, 0.208],
  [1.5, -0.451, 0.232, 0.181],
  [1.66, -0.428, 0.162, 0.164],
  [1.8, -0.406, 0.096, 0.162],
  [1.935, -0.38, 0.018, 0.133],
  [2.044, -0.359, -0.052, 0.106],
  [2.12, -0.335, -0.102, 0.084],
  [2.203, -0.316, -0.131, 0.058],
  [2.289, -0.273, -0.173, 0.033],
  [2.359, -0.226, -0.226, 0],
]
function section(x) {
  const k = profile.findIndex((q) => q[0] >= x)
  if (k <= 0) return k === 0 ? profile[0] : profile.at(-1)
  const a = profile[k - 1],
    b = profile[k]
  return blend(a, b, (x - a[0]) / (b[0] - a[0]))
}
function flank(x, a, d = 1, lift = 0) {
  const [, low, high, width] = section(x)
  const middle = mix(low, high, 0.13 + 0.37 * ease(x, -1.929, -1.776))
  const h = Math.sin(a)
  return [
    x,
    middle + h * ((h < 0 ? middle - low : high - middle) + lift),
    d * (width + lift) * Math.cos(a),
  ]
}
const ink = color(0x141e25),
  navy = color(0x28485e),
  steel = color(0x648ea7),
  sky = color(0xb5d2d9),
  ivory = color(0xf6efd3)
function skin(x, y) {
  const [, lo, hi] = section(x)
  const h = (y - lo) / Math.max(0.001, hi - lo)
  const stroke = 0.022 * Math.sin(x * 14 + Math.sin(x * 6) + y * 51) + 0.023 * Math.sin(y * 85 - 8 * x)
  const light = 1 - ease(x, -1.146, 1.571)
  const crest = ease(y + stroke, 0.01, 0.48)
  const pearl = (1 - ease(x, -2.5, -1.655)) * (1 - ease(y, 0.09, 0.333)) * ease(y, -0.13, 0.03)
  return ink
    .clone()
    .lerp(navy, clamp(h * 1.3 + stroke))
    .lerp(steel, clamp((0.18 + 0.83 * light) * ease(y + stroke, -0.38, 0.253)))
    .lerp(sky, clamp(light * (crest * 0.79 + stroke + 0.12 * Math.cos(4 * x + 13 * y))))
    .lerp(ivory, 0.87 * pearl)
    .multiplyScalar(0.98 + stroke)
}
function sheet(m, n, rows, point, dye) {
  const g = new T.PlaneGeometry(1, 1, n, rows)
  const p = g.attributes.position
  for (let k = 0; k < p.count; k++)
    p.setXYZ(k, ...point((k % (n + 1)) / n, Math.floor(k / (n + 1)) / rows))
  g.computeVertexNormals()
  return m.ink(g, dye)
}

// Short overlapping crescents with scattered catches of pale light.
// Keep their centres on the curve of the back as it falls to the tail.
function scales(m, d) {
  const rows = m.world.cpu ? 7 : 11,
    cols = m.world.cpu ? 17 : 28,
    n = m.world.cpu ? 4 : 6
  for (let j = 0; j < rows; j++) {
    const a = -0.91 + (1.93 * j) / (rows - 1)
    for (let i = 0; i < cols; i++) {
      const x = -1.316 + ((i + 0.5 * (j % 2)) * 3.14) / cols + 0.028 * Math.sin(16 * j + 7 * i)
      const gleam = Math.cos(2.83 * i + 5.62 * j + 0.61 * Math.sin(i * j)) ** 10
      const drift = 0.019 * Math.sin(8 * i + 1.3 * j)
      const contrast = 0.67 + 0.32 * Math.sin(4.2 * i + 5.96 * j)
      sheet(
        m,
        n,
        2,
        (u, v) => {
          const s = (2 * u - 1) * d,
            bow = 1 - s * s
          return flank(
            x + (bow * (1.19 - 0.56 * v)) / cols,
            a + drift + (s * 1.16) / rows,
            d,
            0.002 + 0.0021 * bow * Math.sin(v * Math.PI)
          )
        },
        (xx, y, z, k) => {
          const row = Math.floor(k / (n + 1))
          return skin(xx, y).lerp(
            row === 1 ? ivory : ink,
            (row === 1 ? 0.028 + 0.191 * gleam : row === 2 ? 0.164 : 0.044) *
              contrast *
              (0.68 + 0.27 * Math.cos(x))
          )
        }
      )
    }
  }
}

const jaw = [
  [-2.4, -0.354, -0.354, 0],
  [-2.355, -0.384, -0.329, 0.084],
  [-2.28, -0.398, -0.315, 0.146],
  [-2.188, -0.416, -0.269, 0.181],
  [-2.094, -0.437, -0.225, 0.204],
  [-1.983, -0.455, -0.17, 0.22],
  [-1.927, -0.467, -0.129, 0.23],
  [-1.881, -0.472, -0.077, 0.238],
  [-1.81, -0.481, -0.063, 0.244],
  [-1.74, -0.491, -0.145, 0.228],
  [-1.614, -0.483, -0.325, 0.146],
  [-1.53, -0.421, -0.421, 0],
]
function mouth(m, sides) {
  rings(
    m,
    jaw.length,
    sides,
    (i, a) => {
      const [x, lo, hi, r] = jaw[i],
        h = Math.cos(a)
      return [x, mix(lo, hi, 0.785 + h * (h > 0 ? 0.215 : 0.785)), r * Math.sin(a)]
    },
    (x, y, z, i) =>
      Math.cos((TAU * i) / sides) > 0.1
        ? color(0x49291c)
        : skin(x, y).lerp(steel, 0.35 * ease(y, -0.46, -0.23))
  )
  // A recessed, dark throat between the two rows of teeth.
  rings(
    m,
    6,
    sides,
    (i, a) => {
      const x = [-2.38, -2.31, -2.203, -2.069, -1.935, -1.844][i]
      const t = i / 5
      return [
        x,
        mix(-0.128, -0.057, t) + mix(0.227, 0.149, t) * Math.cos(a),
        0.196 * Math.sqrt(t) * Math.sin(a),
      ]
    },
    (x, y, z) => color(0x281914).lerp(color(0x673828), Math.abs(z) * 2.84)
  )
  for (const d of [-1, 1]) {
    m.curl(
      jaw.slice(1, 9).map(([x, lo, hi, r]) => [x, mix(lo, hi, 0.79), r * d]),
      [0.002, 0.014, 0.018, 0.009, 0.001],
      0x172e3a,
      20,
      7
    )
    m.curl(
      profile.slice(1, 12).map(([x]) => flank(x, -0.42, d)),
      [0.001, 0.013, 0.017, 0.015, 0.002],
      0x294256,
      22,
      7
    )
    m.curl(
      profile.slice(1, 10).map(([x]) => flank(x, 0.014, d, 0.004)),
      [0.001, 0.008, 0.011, 0.001],
      0xe9e6cf,
      20,
      6
    )
    for (const [x, y, z, r, h, lean] of [
      [-2.42, 0.062, 0.115, 0.033, -0.227, 0.014],
      [-2.065, 0.05, 0.202, 0.021, -0.131, 0.017],
      [-2.147, -0.282, 0.172, 0.028, 0.139, -0.035],
    ]) {
      sweep(
        m,
        [
          [x, y - Math.sign(h) * 0.031, d * (z - 0.026), r * 0.79],
          [x, y, d * z, r],
          [x + 0.002, y + h * 0.35, d * (z + 0.007), r * 0.89],
          [x + lean * 0.55, y + h * 0.81, d * (z + 0.011), r * 0.51],
          [x + lean, y + h, d * (z + 0.01), 0.001],
        ],
        (xx, yy) => ivory.clone().lerp(color(0xa38b59), 0.55 * (1 - ease((yy - y) / h, 0, 0.4))),
        m.world.cpu ? 7 : 11
      )
    }
  }
}

// Narrow streaks of silver follow the ridge and break off before the tail.
function reflections(m, d) {
  for (const [start, end, angle, tilt, radius] of [
    [-2.091, -1.79, 0.97, -0.099, 0.005],
    [-1.99, -1.33, 1.178, -0.154, 0.008],
    [-1.576, -0.711, 1.143, 0.08, 0.006],
    [-1.281, -0.499, 0.851, -0.019, 0.009],
    [-0.926, -0.322, 1.034, 0.091, 0.006],
    [-0.61, -0.33, 0.647, 0.028, 0.005],
    [-0.17, 0.341, 1.046, -0.027, 0.005],
    [0.168, 0.587, 0.746, 0.056, 0.006],
    [0.526, 1.095, 1.216, 0.017, 0.004],
    [0.244, 0.537, 0.183, 0.026, 0.004],
    [1.006, 1.469, 0.734, -0.082, 0.004],
    [1.447, 1.797, 0.493, 0.057, 0.003],
  ]) {
    const path = Array.from({ length: 9 }, (_, i) => {
      const t = i / 8
      return flank(mix(start, end, t), angle + tilt * t + 0.015 * Math.sin(5 * t), d, 0.003)
    })
    m.curl(path, [0.0005, radius, radius * 0.65, 0.0004], (x, y) => skin(x, y).lerp(ivory, 0.44), 12, 5)
  }
}
function cheek(m, d) {
  const seam = (a) => -1.355 - 0.226 * (a - 0.041) ** 2
  const lips = Array.from({ length: 13 }, (_, j) => {
    const a = -0.7 + j * 0.135
    return flank(seam(a), a, d, 0.004)
  })
  m.curl(lips, [0.001, 0.013, 0.017, 0.009, 0.001], 0x253949, 19, 7)
  const g = sheet(
    m,
    16,
    7,
    (u, v) => {
      const a = -0.7 + 1.62 * u
      const x = mix(-1.705 - 0.072 * Math.cos(3 * a), seam(a), v)
      return flank(x, a, d, -0.004 + 0.006 * v + 0.017 * Math.sin(Math.PI * u) * Math.sin(2.13 * v))
    },
    (x, y, z, k) => skin(x, y).lerp(sky, k >= 119 ? 0.38 : k >= 102 ? 0.13 : 0.045)
  )
  bind(g, 0, 5 + d, (x, y, z, k) => (Math.floor(k / 17) / 7) * Math.sin((Math.PI * (k % 17)) / 16))
  const eye = m.shapes.length
  m.oval([0, 0, 0], [0.048, 0.044, 0.014], 0x55747f, undefined, 16)
  m.oval([0, 0, d * 0.011], [0.036, 0.032, 0.013], 0x90a69c, undefined, 14)
  m.ring([0, 0, d * 0.019], 0.024, 0.0035, 0xd4cb9e, [0, 0, 0], 16)
  m.oval([-0.004, 0, d * 0.021], [0.018, 0.019, 0.008], 0x152a31, undefined, 14)
  m.oval([-0.011, 0.007, d * 0.029], [0.005, 0.005, 0.003], 0xf7f1de, undefined, 9)
  placeParts(m, eye, flank(-2.183, 0.773, d, 0.003), [-0.51 * d, -0.304 * d, 0])
}

function fin(m, id, root, edge, rays, d = 0) {
  const rim = new T.CatmullRomCurve3(edge.map(([x, y, z]) => new T.Vector3(x, y, d * z)))
  const n = 2 * rays
  const g = sheet(
    m,
    n,
    8,
    (u, v) => {
      const rib = Math.cos(u * rays * TAU)
      const p = blend(blend(...root, u), rim.getPoint(u).toArray(), v * (0.991 + 0.009 * rib))
      p[2] += (d || 1) * (0.005 * v * rib + 0.019 * Math.sin(Math.PI * v))
      return p
    },
    (x, y, z, k) => {
      const u = (k % (n + 1)) / n,
        v = Math.floor(k / (n + 1)) / 8
      const rib = (k % (n + 1)) % 2
      if (d)
        return steel
          .clone()
          .lerp(sky, 0.59 + 0.35 * v)
          .lerp(ivory, 0.12 + 0.26 * v + 0.23 * rib)
          .lerp(ink, 0.73 * ease(u, 0.81, 1))
      return navy
        .clone()
        .lerp(steel, 0.15 + 0.24 * rib + 0.28 * (1 - u))
        .lerp(sky, 0.46 * (1 - ease(u, 0, 0.18)))
    }
  )
  bind(g, 0, id, (x, y, z, k) => Math.floor(k / (n + 1)) / 8)
}
function fins(m) {
  for (const d of [-1, 1]) {
    fin(
      m,
      8 + d,
      [flank(-1.46, 0.6, d, 0.006), flank(-1.344, 0.29, d, 0.011)],
      [
        [-1.384, 0.355, 0.296],
        [-1.232, 0.298, 0.333],
        [-1.08, 0.231, 0.349],
        [-0.974, 0.125, 0.361],
        [-0.938, 0.035, 0.369],
        [-0.994, -0.008, 0.369],
        [-1.13, 0.007, 0.358],
        [-1.245, 0.081, 0.345],
        [-1.326, 0.16, 0.326],
      ],
      11,
      d
    )
  }
  fin(
    m,
    3,
    [
      [0.458, 0.467, 0],
      [1.201, 0.315, 0],
    ],
    [
      [0.613, 0.485, 0],
      [0.834, 0.45, 0],
      [1.089, 0.402, 0],
      [1.298, 0.393, 0],
      [1.393, 0.396, 0],
      [1.358, 0.313, 0],
      [1.224, 0.292, 0],
    ],
    12
  )
}

function tail(m) {
  // The join runs into the notch. Each lobe fans out separately so
  // the upper tip can overshoot the lower one as in the painting.
  for (const [sign, points] of [
    [
      1,
      [
        [2.534, -0.217],
        [2.686, -0.103],
        [2.736, 0.01],
        [2.753, 0.211],
        [2.634, 0.101],
        [2.472, 0.021],
        [2.272, -0.063],
        [2.12, -0.104],
      ],
    ],
    [
      -1,
      [
        [2.534, -0.217],
        [2.604, -0.325],
        [2.665, -0.47],
        [2.641, -0.587],
        [2.508, -0.485],
        [2.367, -0.42],
        [2.242, -0.376],
        [2.116, -0.331],
      ],
    ],
  ]) {
    const rim = new T.CatmullRomCurve3(points.map(([x, y]) => new T.Vector3(x, y, 0)))
    const n = m.world.cpu ? 16 : 30
    const g = sheet(
      m,
      n,
      9,
      (u, v) => {
        const rib = Math.cos(n * Math.PI * u)
        const q = rim.getPoint(u).lerp(new T.Vector3(2.054, -0.216 + sign * 0.073 * u, 0), 1 - v)
        q.z = 0.018 * Math.sin(Math.PI * v) + v * (0.005 * rib + 0.015 * sign * u)
        return q.toArray()
      },
      (x, y, z, k) =>
        ink
          .clone()
          .lerp(navy, 0.32 + 0.43 * ((k % (n + 1)) % 2))
          .lerp(steel, 0.09 + 0.17 * Math.cos(37 * y + 9 * x) ** 8)
    )
    bind(g, 1, 2, (x) => ease(x, 2.144, 2.687))
  }
}
function pose({ b }, t) {
  const phase = ((t % period) - cue) * pitch
  const gulp = pulse(phase, -0.11, 0.259, 0.391, 0.804) + 0.77 * pulse(phase, 0.814, 1.232, 1.538, 2.032)
  const breath = 0.5 - 0.5 * Math.cos(3.94 * t + 0.32 * Math.sin(1.148 * t))
  const flick = pulse(t % 8.82, 3.811, 4.094, 4.42, 4.98) + gulp
  pivot(
    b[1],
    b[0],
    [1.935, -0.184, 0],
    0,
    0.068 * Math.sin(t * 2.4) + 0.19 * flick * Math.sin(14 * t),
    0.053 * flick
  )
  pivot(
    b[2],
    b[1],
    [2.147, -0.211, 0],
    0,
    0.071 * Math.sin(t * 2.4 - 0.51) * breath + 0.24 * flick * Math.sin(14 * t - 0.74),
    -0.087 * flick
  )
  pivot(b[3], b[0], [0.951, 0.401, 0], 0.093 * Math.sin(t * 3.94) + 0.231 * flick)
  for (const d of [-1, 1]) {
    pivot(b[5 + d], b[0], [-1.728, 0.09, d * 0.251], 0, -d * (0.046 * breath + 0.077 * gulp))
    pivot(
      b[8 + d],
      b[0],
      [-1.378, 0.245, d * 0.288],
      0,
      -d * (0.082 * breath + 0.16 * gulp + 0.043 * flick),
      -0.085 * flick
    )
  }
}
export function bluePike(w) {
  const m = new Model(w, 1144, 386, 'Синяя зубастая рыба над тремя всадниками')
  const sides = w.cpu ? 32 : 52
  const body = rings(m, profile.length, sides, (i, a) => flank(profile[i][0], Math.PI / 2 - a), skin)
  bind(body, 0, 1, (x) => ease(x, 1.935, 2.044))
  mouth(m, sides)
  for (const d of [-1, 1]) {
    scales(m, d)
    cheek(m, d)
    reflections(m, d)
  }
  fins(m)
  tail(m)
  animateModel(m, pose, {
    additional: true,
    trackMount: true,
    beast: {
      kind: 'fish',
      reach: 0,
      eye: 0,
      voice: ['brush', 10, 0.098, period, pitch],
      voiceCue: [period, cue],
      voiceJoint: 6,
      voicePoint: flank(-1.355, 0.041, 1, 0.018),
    },
  })
  const o = m.place(1, 0, 0, 0)
  o.position.set(0, 0, 0)
  return o
}
