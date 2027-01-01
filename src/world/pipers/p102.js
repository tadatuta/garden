import { nativePad } from '../nativeHand.js'
import { nativeSpan, tubeDigit } from '../nativeSpan.js'
import { supporting } from '../cast.js'
import { MathUtils, Object3D } from 'three'
import { cuts } from '../../foley.js'
import { color } from '../../paint.js'
import { assign, bind, blink, drift, pivot, pulse, random } from '../rig.js'
import { rings, sweep, placeParts } from '../sculpt.js'

const { sin, cos } = Math,
  smooth = MathUtils.smoothstep
const ink = 0x231b19,
  brass = 0xc99450,
  ivory = 0xf2dda8
const bellRoot = [0, 0.94, 0.152],
  tilt = 0.29,
  bellPoint = (depth) => [0, bellRoot[1] - depth * sin(tilt), bellRoot[2] + depth * cos(tilt)],
  lip = bellPoint(0.342),
  hanger = bellPoint(0.142),
  croakRate = 0.76,
  strikeAt = 0.44
const moss = (x, y, z, i) =>
  color(0x343b29).lerp(
    color(0xa49e57),
    0.38 + 0.18 * cos(36 * x + 11 * y + 25 * z) * sin(21 * z - 17 * y) + 0.17 * random(i)
  )
const russet = (x, y, z, i) =>
  color(0x65291e).lerp(
    color(0xb84e2c),
    0.46 + 0.16 * cos(53 * x + 7 * y) + 0.09 * sin(171 * y + 16 * z) + 0.12 * random(i)
  )

function doublet(m) {
  const coat = [
    [0.42, 0],
    [0.394, 0.296],
    [0.413, 0.319],
    [0.435, 0.317],
    [0.48, 0.307],
    [0.594, 0.28],
    [0.724, 0.227],
    [0.745, 0.232],
    [0.819, 0.23],
    [0.84, 0.234],
    [0.925, 0.258],
    [1.109, 0.291],
    [1.253, 0.267],
    [1.317, 0.214],
    [1.34, 0.194],
    [1.368, 0.209],
    [1.385, 0.206],
    [1.38, 0],
  ]
  const n = m.world.cpu ? 36 : 60
  rings(
    m,
    coat.length,
    n,
    (j, t) => {
      const [y, r] = coat[j],
        k = 1 - smooth(y, 0.41, 0.737)
      const f = r * (1 + (0.023 + 0.057 * k) * cos(12 * t + 2 * y) + 0.017 * sin(19 * t - y))
      return [
        f * sin(t),
        y + k * (0.025 * sin(6 * t) + 0.029 * cos(t)),
        f * 0.91 * cos(t) - 0.023 + 0.018 * smooth(y, 0.75, 1.21),
      ]
    },
    (x, y, z, i) => {
      const j = Math.floor(i / n)
      if ([2, 7, 8, 15].includes(j)) return color(j === 7 || j === 8 ? 0x442621 : brass)
      return russet(x, y, z, i).multiplyScalar(0.91 + 0.14 * cos(12 * Math.atan2(x, z + 0.023) + 2 * y))
    }
  )
  for (const d of [-1, 1]) {
    const start = m.shapes.length,
      x = 0.139 * d,
      id = d < 0 ? 19 : 22
    sweep(
      m,
      [
        [x, 0.052, -0.121, 0.004],
        [x, 0.064, -0.071, 0.069, 0.06],
        [x, 0.049, 0.051, 0.067, 0.048],
        [x + 0.034 * d, 0.033, 0.153, 0.106, 0.032],
        [x + 0.044 * d, 0.028, 0.209, 0.086, 0.026],
        [x + 0.05 * d, 0.019, 0.248, 0.005],
      ],
      moss,
      12,
      [0, 1, 0]
    )
    for (let k = -1; k <= 1; k++) {
      const u = x + 0.05 * d + 0.113 * k,
        z = 0.308 - 0.048 * k * k
      m.curl(
        [
          [x, 0.063, 0.04],
          [u - 0.047 * k, 0.053, 0.153],
          [u, 0.017, z],
        ],
        [0.03, 0.024, 0.012],
        moss,
        8,
        6
      )
      m.oval([u, 0.017, z], [0.026, 0.016, 0.033], moss, [0, 0.23 * k, 0], 8)
    }
    bind(
      sweep(
        m,
        [
          [x, 0.055, -0.041, 0.059],
          [x, 0.135, -0.082, 0.063],
          [x, 0.178, -0.096, 0.07],
          [x, 0.227, -0.08, 0.074],
          [x, 0.316, 0.015, 0.093],
          [x, 0.36, 0.055, 0.108],
          [x, 0.397, 0.081, 0.114],
          [x, 0.49, 0.049, 0.113],
          [x, 0.6, 0, 0.098],
        ].reverse(),
        (x, y, z, i) => (y < 0.18 ? moss(x, y, z, i) : color(y < 0.23 ? brass : 0x224343)),
        12
      ),
      id,
      2,
      (_, y) => smooth(y, 0.13, 0.46)
    )
    nativeSpan(m.shapes.at(-1), supporting(), 10, 12)
    assign(m, start, id)
    // Puffed sleeves drawn in at the wrist, fingers curled about the bell.
    sweep(
      m,
      [
        [d * 0.145, 1.245, 0, 0.075],
        [d * 0.246, 1.208, -0.018, 0.119],
        [d * 0.305, 1.16, -0.021, 0.126],
        [d * 0.337, 1.041, 0.018, 0.119],
        [d * 0.356, 0.935, 0.053, 0.091],
        [d * 0.342, 0.887, 0.117, 0.109],
        [d * 0.311, 0.877, 0.192, 0.116],
        [d * 0.266, 0.888, 0.267, 0.077],
        [d * 0.254, 0.89, 0.283, 0.081],
        [d * 0.237, 0.893, 0.302, 0.078],
        [d * 0.209, 0.9, 0.323, 0.043],
      ],
      (x, y, z, i) => (z > 0.277 ? color(brass) : russet(x, y, z, i)),
      16,
      [1, 0, 0]
    )
    nativeSpan(m.shapes.at(-1), supporting(), 0, 16, 0, 10, 5)
    m.oval([d * 0.19, 0.901, 0.339], [0.065, 0.07, 0.077], moss, [], 10)
    nativePad(m.shapes.at(-1), supporting())
    const fingers = m.shapes.length
    for (let k = -1; k <= 1; k++) {
      const y = 0.906 + 0.041 * k,
        reach = 0.011 * (1 - k * k)
      m.curl(
        [
          [d * 0.218, y, 0.349],
          [d * 0.204, y, 0.409],
          [d * (0.173 - reach), y + 0.008, 0.44 + reach],
          [d * (0.139 - reach), y + 0.018, 0.427 + reach],
        ],
        [0.022, 0.021, 0.016, 0.009],
        moss,
        8,
        6
      )
      tubeDigit(m.shapes.at(-1), supporting(), k + 2)
    }
    m.curl(
      [
        [d * 0.171, 0.881, 0.358],
        [d * 0.134, 0.867, 0.371],
        [d * 0.123, 0.868, 0.397],
      ],
      [0.024, 0.019, 0.009],
      moss,
      8,
      6
    )
    tubeDigit(m.shapes.at(-1), supporting(), 0)
    for (const g of m.shapes.slice(fingers))
      bind(g, 2, d < 0 ? 9 : 10, (_, y, z) => smooth(z, 0.358, 0.425))
  }
}

// A little church bell grows out of his belly. Roll the lip back into
// the hollow so its inside catches a thin reflection of the clapper.
function bell(m) {
  const start = m.shapes.length,
    sides = m.world.cpu ? 28 : 48
  const profile = [
    [0, 0.073],
    [0.083, 0.104],
    [0.13, 0.119],
    [0.141, 0.132],
    [0.15, 0.121],
    [0.223, 0.146],
    [0.287, 0.191],
    [0.295, 0.203],
    [0.301, 0.203],
    [0.318, 0.223],
    [0.336, 0.228],
    [0.345, 0.219],
    [0.34, 0.204],
    [0.31, 0.19],
    [0.257, 0.14],
    [0.181, 0.093],
    [0.136, 0],
  ]
  rings(
    m,
    profile.length,
    sides,
    (j, t) => {
      const [z, r] = profile[j]
      const hammered = r * (1 + 0.009 * cos(7 * t + z * 18) + 0.004 * sin(13 * t - z * 12))
      return [-hammered * sin(t), hammered * cos(t), z]
    },
    (x, y, z, i) => {
      const j = Math.floor(i / sides)
      return color(j > 12 ? 0x442c20 : [3, 7, 10, 11].includes(j) ? 0xdca85e : 0x9b623b)
        .lerp(
          color(0x55614a),
          (j > 12 ? 0.24 : 0.43) * smooth(sin(42 * x + 16 * z) * cos(31 * y - 25 * z), 0.32, 0.91)
        )
        .multiplyScalar(0.85 + 0.14 * cos(12 * x + 5 * y) + 0.15 * random(i))
    }
  )
  bind(m.rod([0, 0, 0.142], [0, 0, 0.33], 0.013, 0.019, ink), 6)
  bind(m.oval([0, 0, 0.329], [0.048, 0.048, 0.047], 0x8e623a, [], 12), 6)
  placeParts(m, start, bellRoot, [tilt, 0, 0])
}

function briars(m) {
  const start = m.shapes.length
  for (let k = -2; k <= 2; k++) {
    const tip = 1.906 - 0.073 * k * k + 0.046 * sin(2 * k)
    const stem = (t) => [
      0.173 * k * (0.34 + 0.66 * t) + 0.039 * sin(6 * t + k),
      0.716 + (tip - 0.716) * t,
      -0.166 - 0.243 * sin(2.54 * t) - 0.051 * t + 0.03 * cos(5 * t + k),
    ]
    const nodes = Array.from({ length: 12 }, (_, i) => stem(i / 11))
    m.curl(nodes, [0.036, 0.029, 0.021, 0.014, 0.002], 0x483327, 16, 7)
    for (let j = 0; j < 5; j++) {
      const [x, y, z] = stem(0.2 + 0.15 * j),
        d = (k + j) % 2 ? 1 : -1
      sweep(
        m,
        [
          [x, y, z, 0.02],
          [x + d * 0.036, y + 0.041, z - 0.022, 0.015],
          [x + d * 0.064, y + 0.047, z - 0.047, 0.009],
          [x + d * 0.079, y + 0.015, z - 0.067, 0],
        ],
        0x754830,
        7
      )
    }
    const [x, y, z] = nodes.at(-1)
    m.oval([x, y, z], [0.032, 0.048, 0.033], 0x98311d, [], 9)
    m.oval([x - 0.009, y + 0.017, z - 0.028], [0.009, 0.012, 0.005], brass, [], 6)
  }
  for (const g of m.shapes.slice(start)) bind(g, 2, 7, (_, y) => smooth(y, 0.91, 1.85))
}

function frog(m) {
  const start = m.shapes.length,
    sides = m.world.cpu ? 28 : 48
  // The two broad lips follow the same curve round the corners of the jaw.
  const jaw = [
    [1.348, 0.07, 0.077],
    [1.392, 0.206, 0.188],
    [1.457, 0.284, 0.256],
    [1.485, 0.296, 0.277],
    [1.494, 0.288, 0.269],
    [1.494, 0, 0],
  ]
  const crown = [
    [1.507, 0, 0],
    [1.507, 0.289, 0.272],
    [1.525, 0.307, 0.284],
    [1.578, 0.311, 0.274],
    [1.618, 0.303, 0.238],
    [1.649, 0.277, 0.208],
    [1.687, 0.239, 0.16],
    [1.705, 0.155, 0.117],
    [1.709, 0, 0],
  ]
  const headSection = ([y, w, r], t) => {
    const front = cos(t),
      side = sin(t),
      contour = 1 + 0.022 * cos(7 * t - 12 * y) + 0.009 * sin(17 * t + 26 * y)
    return [w * side * contour, y + 0.032 * front - 0.026 * side ** 2, 0.045 + r * front * contour]
  }
  for (const rows of [jaw, crown]) {
    const lower = rows === jaw
    const g = rings(
      m,
      rows.length,
      sides,
      (j, t) => headSection(rows[j], t),
      (x, y, z, i) => {
        const j = Math.floor(i / sides)
        if (lower ? j >= 4 : j <= 1) return color((lower ? j === 5 : j === 0) ? 0x52201c : ink)
        if (lower)
          return color(j === 3 ? 0xd6c089 : 0x9d8957).multiplyScalar(
            0.84 + 0.18 * random(i) + 0.08 * sin(42 * x)
          )
        return moss(x, y, z, i)
      }
    )
    bind(g, lower ? 4 : 3)
  }
  bind(m.oval([0, 1.473, 0.19], [0.149, 0.028, 0.102], 0x863c31, [], 12), 4)
  bind(
    m.oval(
      [0, 1.354, 0.155],
      [0.173, 0.114, 0.123],
      (x, y, z, i) =>
        color(0xd6b779).multiplyScalar(
          0.82 + 0.11 * sin(67 * x + 9 * y + 20 * z) + 0.13 * smooth(z, 0.16, 0.27) + 0.09 * random(i)
        ),
      [],
      22
    ),
    5
  )
  // Low, irregular glands on the crown and behind the eyes are part of
  // the silhouette from the hidden side of the platter.
  const nodules = m.world.cpu ? 12 : 27
  for (let i = 0; i < nodules; i++) {
    const row = 3 + (i % 4),
      t = Math.PI * (0.68 + 0.66 * random(i, 28)),
      [x, y, z] = headSection(crown[row], t),
      radius = 0.01 + 0.014 * random(i, 31)
    m.oval([x * 0.977, y, 0.045 + (z - 0.045) * 0.966], [radius, radius * 0.73, radius], moss, [], 7)
  }
  for (const d of [-1, 1]) {
    const x = d * 0.184
    m.oval([x, 1.681, 0.101], [0.111, 0.12, 0.12], moss, [], 14)
    m.oval([d * 0.257, 1.612, 0.005], [0.061, 0.038, 0.119], moss, [-0.24, 0.45 * d, 0], 12)
    m.oval([d * 0.069, 1.61, 0.294], [0.02, 0.013, 0.014], moss, [], 9)
    m.oval([d * 0.071, 1.613, 0.307], [0.013, 0.006, 0.006], ink, [0.3, 0.2 * d, -0.3 * d], 8)
    m.curl(
      [
        [d * 0.277, 1.594, 0.156],
        [d * 0.306, 1.569, 0.06],
        [d * 0.268, 1.558, -0.094],
        [d * 0.15, 1.594, -0.171],
      ],
      [0.004, 0.019, 0.015, 0.002],
      0x292b20,
      12,
      7
    )
    const eye = m.shapes.length
    for (const [h, r, v, c] of [
      [0.091, 0.085, 0.082, ink],
      [
        0.103,
        0.074,
        0.066,
        (x, y, z, i) => color(0x825328).lerp(color(0xdeaa51), 0.42 + 0.54 * random(i)),
      ],
      [0.117, 0.06, 0.018, ink],
    ]) {
      m.oval([x + 0.56 * d * h, 1.697, 0.101 + 0.828 * h], [r, v, 0.024], c, [0, 0.594 * d, 0], 13)
    }
    m.oval([x + 0.073 * d, 1.714, 0.219], [0.011, 0.011, 0.01], ivory, [], 8)
    assign(m, eye, 8)
  }
  assign(m, start, 3)
}

export default function sculpt(m) {
  doublet(m)
  bell(m)
  briars(m)
  frog(m)
  const bellSource = new Object3D(),
    [, , croak] = cuts.croak
  let previous
  return {
    name: 'Жаба-звонарь',
    voice: 'croak',
    rate: croakRate,
    gain: 0.142,
    origin: [0, 1.515, 0.314],
    joint: 4,
    grip: { slot: 2, point: lip },
    animate({ b, o, masque }, t, step, signal) {
      const [period, at = 0] = masque?.cue ?? [],
        elapsed = t - at,
        local = period ? elapsed - period * Math.floor((elapsed + 0.5) / period) : -0.5,
        frame = Math.max(0, local) * croakRate * 20,
        i = Math.floor(frame),
        call = MathUtils.lerp(croak[i] || 0, croak[i + 1] || 0, frame - i),
        anticipation = pulse(local, -0.24, -0.07, 0.18, 0.51),
        breath = 0.028 * sin(4.1 * t) + 0.11 * anticipation + 0.29 * call,
        shut = 0.95 * Math.max(blink(t, 102), 0.36 * call)
      pivot(
        b[3],
        b[2],
        [0, 1.351, 0.022],
        0.028 * cos(step * 2) + 0.071 * anticipation - 0.127 * call,
        0.19 * drift(t, 102, 2, 3.9) * (1 - 0.78 * signal),
        0.028 * sin(step)
      )
      pivot(b[4], b[3], [0, 1.48, -0.113], 0.012 + 0.17 * call)
      b[5]
        .makeScale(1 + 0.45 * breath, 1 + 0.74 * breath, 1 + breath)
        .setPosition(0, -1.417 * 0.74 * breath, -0.063 * breath)
        .premultiply(b[4])
      const sinceStrike = Math.max(0, local - strikeAt),
        strike = pulse(local, 0.19, strikeAt, strikeAt, 0.69),
        rebound = -0.14 * sin(35 * sinceStrike) * Math.exp(-7 * sinceStrike)
      pivot(
        b[6],
        b[2],
        hanger,
        0.028 * cos(step * 2),
        0.15 * sin(step - 0.45) * (1 - strike) + 0.75 * strike + rebound
      )
      for (const d of [-1, 1])
        pivot(b[d < 0 ? 9 : 10], b[2], [d * 0.19, 0.901, 0.363], 0.025 * call, -d * 0.105 * anticipation)
      pivot(
        b[7],
        b[2],
        [0, 0.91, -0.32],
        0.029 * cos(step * 2),
        0.063 * sin(step),
        0.077 * sin(step - 0.8)
      )
      b[8]
        .makeScale(1, 1 - shut, 1)
        .setPosition(0, 1.697 * shut, 0)
        .premultiply(b[3])
      // Place the bronze strike, at the lip when the clapper hits.
      const hit = at + Math.floor((elapsed - strikeAt) / period) * period + strikeAt
      if (o && m.world.cue && t - previous < 0.4 && previous < hit && t >= hit) {
        o.updateWorldMatrix(true, false)
        bellSource.position.fromArray(lip).applyMatrix4(b[2]).applyMatrix4(o.matrixWorld)
        bellSource.updateMatrixWorld()
        m.world.cue('handbell', bellSource)
      }
      previous = t
    },
  }
}
