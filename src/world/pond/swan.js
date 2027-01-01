import { cueSpeed } from '../events.js'
import { MathUtils } from 'three'
import { calls } from '../calls.js'
import { color, mix, TAU } from '../../paint.js'
import { assign, bind, blink, chain, drift, pivot, pulse, random } from '../rig.js'
import { rings, sweep } from '../sculpt.js'
import { alert } from '../wildlife.js'

const sides = [-1, 1]
const smooth = MathUtils.smoothstep
const white = 0xfff9dc
const eyeX = 0.596,
  eyeY = 1.412
const hinge = [0.633, 1.351, 0]

// The outline on the right of the fountain runs from the raised tail
// through the breast and the long S to the little dark crown. Pair points
// on opposite contours, letting the cross sections turn with the neck.
function plumage(m) {
  const rows = [
    // Dorsal point, ventral point, half breadth.
    [-0.531, 0.417, -0.531, 0.404, 0.031],
    [-0.497, 0.449, -0.497, 0.301, 0.121],
    [-0.433, 0.472, -0.433, 0.213, 0.168],
    [-0.342, 0.51, -0.342, 0.148, 0.202],
    [-0.236, 0.562, -0.236, 0.11, 0.233],
    [-0.122, 0.601, -0.122, 0.086, 0.257],
    [0.017, 0.623, 0.017, 0.076, 0.268],
    [0.142, 0.621, 0.142, 0.078, 0.264],
    [0.233, 0.603, 0.242, 0.093, 0.252],
    [0.329, 0.577, 0.358, 0.115, 0.232],
    [0.426, 0.541, 0.477, 0.143, 0.203],
    [0.492, 0.503, 0.586, 0.183, 0.17],
    [0.524, 0.482, 0.656, 0.257, 0.14],
    [0.536, 0.486, 0.679, 0.344, 0.114],
    [0.539, 0.519, 0.673, 0.443, 0.09],
    [0.53, 0.575, 0.661, 0.542, 0.078],
    [0.513, 0.641, 0.646, 0.639, 0.07],
    [0.476, 0.722, 0.619, 0.731, 0.067],
    [0.43, 0.801, 0.57, 0.815, 0.064],
    [0.391, 0.884, 0.518, 0.905, 0.062],
    [0.365, 0.963, 0.477, 0.988, 0.06],
    [0.351, 1.047, 0.458, 1.066, 0.057],
    [0.351, 1.125, 0.45, 1.137, 0.055],
    [0.354, 1.211, 0.453, 1.205, 0.054],
    [0.365, 1.289, 0.462, 1.264, 0.056],
    [0.388, 1.36, 0.478, 1.306, 0.059],
    [0.422, 1.419, 0.498, 1.326, 0.064],
    [0.463, 1.457, 0.524, 1.335, 0.071],
    [0.503, 1.478, 0.55, 1.34, 0.079],
    [0.555, 1.491, 0.574, 1.341, 0.086],
    [0.597, 1.495, 0.605, 1.34, 0.088],
    [0.638, 1.49, 0.643, 1.336, 0.083],
    [0.675, 1.473, 0.681, 1.334, 0.074],
    [0.701, 1.449, 0.706, 1.34, 0.059],
    [0.72, 1.422, 0.726, 1.351, 0.049],
    [0.738, 1.394, 0.738, 1.364, 0.031],
  ]
  const shadow = color(0x9aaea9),
    cap = color(0x383429)
  const n = m.world.cpu ? 20 : 36
  const streaks = m.world.cpu ? 5 : 9
  const skin = rings(
    m,
    rows.length,
    n,
    (i, a) => {
      const [x, y, u, v, r] = rows[i]
      const f = 0.5 - 0.5 * Math.cos(a)
      return [mix(x, u, f), mix(y, v, f), r * Math.sin(a)]
    },
    (x, y, z, i) => {
      const cheek = smooth(y, 1.308, 1.361) * smooth(x + 0.31 * (y - 1.4), 0.536, 0.702)
      const crown = smooth(y, 1.41, 1.491) * smooth(x, 0.453, 0.583)
      const a = (TAU * (i % n)) / n
      const row = Math.floor(i / n)
      const streak = Math.sin(streaks * a + 0.22 * row + 0.8 * Math.sin(3 * a - 0.39 * row))
      return color(white)
        .lerp(shadow, 0.84 * (1 - smooth(y, 0.21, 0.5)))
        .lerp(cap, Math.max(cheek, crown))
        .multiplyScalar(0.976 + 0.036 * random(i, 8) + 0.023 * streak)
    }
  )
  const joints = [1, 2, 17, 18, 19, 20, 21, 22, 23, 3]
  chain(
    skin,
    n,
    joints,
    joints.map((_, i) => (11 + 2 * i) / (rows.length - 1))
  )
  // Rotate midway between fully weighted sections. Turning the head
  // back against the arch keeps only the tip of the bill underwater.
  return joints.slice(1).map((bone, i) => {
    const [x, y, u, v] = rows[12 + 2 * i]
    return { bone, parent: joints[i], centre: [(x + u) / 2, (y + v) / 2, 0] }
  })
}

function face(m) {
  const start = m.shapes.length
  // Black skin between eye and knob, with the white cheek visible below.
  for (const d of sides) {
    sweep(
      m,
      [
        [0.571, 1.406, 0.085 * d, 0.002],
        [0.604, 1.411, 0.086 * d, 0.016, 0.004],
        [0.645, 1.403, 0.081 * d, 0.021, 0.006],
        [0.684, 1.401, 0.067 * d, 0.033, 0.007],
        [0.723, 1.398, 0.044 * d, 0.019, 0.005],
      ],
      0x2e241b,
      10
    )
    const mark = m.shapes.length
    m.oval([eyeX, eyeY, 0.088 * d], [0.026, 0.018, 0.007], 0x644427, [0, 0, 0.22], 14)
    m.oval([eyeX, eyeY, 0.092 * d], [0.022, 0.016, 0.009], 0x15120e, [0, 0, 0.22], 14)
    m.oval([eyeX + 0.003, eyeY, 0.097 * d], [0.013, 0.012, 0.006], 0x080908, [], 12)
    m.oval([eyeX + 0.007, eyeY + 0.006, 0.102 * d], [0.0036, 0.003, 0.0015], white, [], 9)
    assign(m, mark, 6)
  }
  const bill = [
    // Hinge line, upper and lower depths, breadth.
    [0.604, 1.352, 0.013, 0.006, 0.045],
    [0.645, 1.351, 0.044, 0.009, 0.073],
    [0.692, 1.35, 0.057, 0.018, 0.071],
    [0.739, 1.336, 0.055, 0.022, 0.058],
    [0.789, 1.318, 0.05, 0.022, 0.054],
    [0.845, 1.299, 0.046, 0.022, 0.059],
    [0.888, 1.283, 0.042, 0.018, 0.057],
    [0.912, 1.274, 0.036, 0.013, 0.041],
    [0.925, 1.265, 0.023, 0.008, 0.022],
    [0.928, 1.262, 0.01, 0.003, 0.005],
  ]
  const n = m.world.cpu ? 14 : 24
  function jaw(lower) {
    return rings(
      m,
      bill.length,
      n,
      (i, a) => {
        const [x, y, h, k, r] = bill[i]
        const c = Math.cos(a)
        return [
          x - (lower ? 0.008 : 0),
          y + (lower ? Math.min(c, 0) * k : Math.max(c, 0) * h),
          r * Math.sin(a) * (lower ? 0.92 : 1),
        ]
      },
      (x, y, z, i) => {
        const [, line] = bill[Math.floor(i / n)]
        if (Math.abs(y - line) < 0.001) return color(0x612c1c)
        return color(lower ? 0x9e401d : 0xc55223)
          .lerp(color(0x60321b), 1 - smooth(x, 0.652, 0.757))
          .multiplyScalar(0.88 + 0.18 * Math.cos(49 * z))
      }
    )
  }
  jaw(false)
  m.oval([0.714, 1.4, 0], [0.055, 0.033, 0.052], 0x241d17, [0, 0, -0.35], 16)
  for (const d of sides) {
    m.oval([0.781, 1.358, 0.039 * d], [0.023, 0.005, 0.007], 0x532717, [-d * 0.81, 0, -0.334], 11)
    m.curl(
      [
        [0.817, 1.337, d * 0.043],
        [0.854, 1.325, d * 0.049],
        [0.89, 1.314, d * 0.038],
        [0.906, 1.31, d * 0.022],
      ],
      [0.001, 0.0034, 0.0027, 0.001],
      0xf5ae73,
      9,
      5
    )
  }
  assign(m, start, 3)
  bind(jaw(true), 12)
  bind(m.oval([0.772, 1.323, 0], [0.119, 0.011, 0.037], 0xb46446, [0, 0, -0.31], 12), 12)
}

function tail(m) {
  const start = m.shapes.length
  const shade = color(0xc3c9b9),
    cream = color(white)
  for (let i = -5; i <= 5; i++) {
    const s = i / 5,
      q = s * s
    sweep(
      m,
      [
        [-0.319, 0.35, 0.115 * s, 0.087, 0.053],
        [-0.442, 0.348 - 0.027 * q, 0.151 * s, 0.091, 0.049],
        [-0.546, 0.365 - 0.048 * q, 0.168 * s, 0.078, 0.036],
        [-0.65 + 0.061 * q, 0.419 - 0.067 * q, 0.165 * s, 0.051, 0.044],
        [-0.695 + 0.103 * q, 0.484 - 0.084 * q, 0.156 * s, 0.027, 0.036],
        [-0.724 + 0.122 * q, 0.558 - 0.163 * q, 0.132 * s, 0.002, 0.008],
      ],
      (x, y, z, j) => {
        const tip = smooth(-x, 0.48, 0.71)
        const vane = 0.5 + 0.5 * Math.cos(((j % 8) * TAU) / 8)
        return shade.clone().lerp(cream, 0.3 + 0.47 * tip + 0.17 * vane)
      },
      8
    )
  }
  assign(m, start, 11)
}

// The primaries sweep down from the high arch and curl back up over
// the tail. The two rows of coverts stop short of these free ends.
function wing(m, d) {
  const start = m.shapes.length
  const rows = [
    [-0.432, 0.515, 0.488, 0.016, 0.119],
    [-0.385, 0.539, 0.409, 0.064, 0.139],
    [-0.312, 0.575, 0.349, 0.098, 0.158],
    [-0.235, 0.642, 0.318, 0.123, 0.169],
    [-0.136, 0.697, 0.293, 0.146, 0.173],
    [-0.042, 0.727, 0.28, 0.161, 0.176],
    [0.054, 0.731, 0.276, 0.162, 0.176],
    [0.151, 0.71, 0.284, 0.155, 0.173],
    [0.233, 0.683, 0.294, 0.141, 0.162],
    [0.314, 0.633, 0.314, 0.128, 0.15],
    [0.392, 0.579, 0.35, 0.104, 0.139],
    [0.447, 0.514, 0.382, 0.081, 0.126],
    [0.483, 0.46, 0.433, 0.017, 0.082],
  ]
  function section([x, top, bottom, r, z], a, h = 0) {
    return [
      x,
      (top + bottom) / 2 + ((top - bottom) / 2 + h) * Math.cos(a),
      d * (z + (r + h) * Math.sin(a)),
    ]
  }
  rings(
    m,
    rows.length,
    m.world.cpu ? 14 : 24,
    (i, a) => section(rows[i], d * a),
    (x, y, z, i) =>
      color(0xb7c2b8)
        .lerp(color(0xf2ead2), smooth(y, 0.28, 0.63))
        .multiplyScalar(0.975 + 0.045 * random(i, d))
  )
  const n = m.world.cpu ? 9 : 15
  function vane(x0, x1, angle, width, raise, hue) {
    const cream = color(hue)
    const shade = color(0xaab3a6)
    rings(
      m,
      n,
      8,
      (i, a) => {
        const t = i / (n - 1),
          x = mix(x0, x1, t)
        let k = 1
        while (x > rows[k][0]) k++
        const l = rows[k - 1],
          r = rows[k]
        const f = Math.max(0, (x - l[0]) / (r[0] - l[0]))
        const profile = l.map((v, j) => mix(v, r[j], f))
        const w = Math.sin(Math.PI * t) ** 0.58
        const cross = d * Math.sin(a)
        const arc = angle - 0.176 * t - width * cross * w
        const h = w * (0.009 + 0.008 * Math.cos(a) + 0.003 * cross)
        const [, y, z] = section(profile, arc, h)
        const tip = smooth(t, 0.64, 1)
        return [x, y + raise * tip - tip * w * 0.31 * raise * cross, z + d * tip * raise * 0.23]
      },
      (x, y, z, i) => {
        const a = ((i % 8) * TAU) / 8
        const t = Math.floor(i / 8) / (n - 1)
        const lap = smooth(d * Math.sin(a), 0.16, 1) * Math.sin(Math.PI * t)
        const low = 1 - smooth(y, 0.25, 0.5)
        const light = 0.976 + 0.024 * Math.cos(a) + 0.028 * smooth(t, 0.63, 1)
        return cream
          .clone()
          .multiplyScalar(light)
          .lerp(shade, 0.21 * lap + 0.43 * low)
      }
    )
  }
  for (let i = 0; i < 8; i++) {
    const f = i / 7
    vane(
      0.076 - 0.075 * f,
      -0.369 - 0.188 * Math.sin(3.07 * f),
      0.31 + 2.13 * f,
      0.248,
      0.117 - 0.083 * f,
      i % 2 ? 0xf6f4df : white
    )
  }
  for (let row = 0; row < 2; row++) {
    for (let j = 0; j < 8; j++) {
      const f = j / 7
      const x = 0.205 + 0.177 * row - 0.022 * f
      vane(
        x,
        x - 0.313 - 0.142 * random(10 * row + j, 46),
        0.404 + 2.28 * f + 0.135 * row,
        0.236,
        0.021 - 0.008 * row,
        j % 3 ? white : 0xf0ebd2
      )
    }
  }
  for (const g of m.shapes.slice(start))
    bind(g, d < 0 ? 4 : 5, d < 0 ? 7 : 8, (x) => smooth(-x, 0.046, 0.364))
}

function foot(m, d) {
  const z = d * 0.177
  bind(
    sweep(
      m,
      [
        [-0.116, 0.185, 0.62 * z, 0.073],
        [-0.167, 0.137, 0.81 * z, 0.057],
        [-0.218, 0.091, 0.91 * z, 0.034],
        [-0.226, 0.068, z, 0.025],
        [-0.206, 0.018, z, 0.018],
      ],
      0x423b30,
      9
    ),
    1,
    d < 0 ? 15 : 16,
    (_, y) => smooth(-y, -0.147, -0.085)
  )
  const start = m.shapes.length
  // Scalloped membranes between three long rays. They turn edge-on
  // during recovery, then present the broad side for the power stroke.
  for (const k of [-1, 1]) {
    rings(
      m,
      7,
      10,
      (i, a) => {
        const t = i / 6
        const s = (1 + Math.cos(a)) / 2
        const ray = t * (1 - 0.21 * s * s - 0.14 * Math.sin(Math.PI * s) * t * t)
        const dy = 0.009 * (1 - 0.75 * t) * Math.sin(a)
        return [
          -0.205 - 0.165 * ray + dy * k,
          0.02 - 0.116 * ray - dy * k,
          z * (1 + 0.28 * t) + k * s * 0.123 * t,
        ]
      },
      0x574838
    )
  }
  for (const k of [-1, 0, 1]) {
    const q = k * k
    m.curl(
      [
        [-0.206, 0.024, z],
        [-0.27 + 0.013 * q, -0.023 + 0.01 * q, z * 1.1 + 0.046 * k],
        [-0.365 + 0.035 * q, -0.092 + 0.023 * q, z * 1.28 + 0.121 * k],
        [-0.394 + 0.04 * q, -0.109 + 0.022 * q, z * 1.32 + 0.129 * k],
      ],
      [0.015, 0.011, 0.008, 0.002],
      0x2a2620,
      10,
      6
    )
  }
  assign(m, start, d < 0 ? 13 : 14)
}

export function swan(m) {
  const neck = plumage(m)
  const bow = [-0.141, -0.24, -0.344, -0.522, -0.542, -0.377, 0.093, 0.558, 0.657]
  const straighten = [0.037, 0.037, -0.07, -0.07, 0.023, 0.023, 0.031, 0.036, 0]
  tail(m)
  face(m)
  for (const d of sides) {
    wing(m, d)
    foot(m, d)
  }
  const period = 17.41,
    at = 7.21,
    pitch = 0.69
  const paddle = { period: 2.37, first: 0.58, point: [-0.34, 0.22, 0.242] }
  return {
    voice: ['mallard', 12.3, 0.16, period, pitch],
    voiceCue: [period, at],
    voicePoint: [0.795, 1.316, 0],
    eye: eyeY,
    reach: eyeX,
    paddle,
    billTip: [0.928, 1.262, 0],
    update(a, t, eye) {
      const { id, phase, b } = a
      const u = t % period
      const frame = (u - at) * 20 * pitch * cueSpeed(id, Math.floor(t / period))
      const i = Math.floor(frame),
        env = calls.mallard.samples
      const call = mix(env[i] ?? 0, env[i + 1] ?? 0, frame - i)
      const lift = pulse(u, at - 0.54, at + 0.24, at + 1.51, at + 2.32)
      const dip = pulse(u, 11.22, 12.88, 13.65, 15.09)
      const swallow = pulse(u, 14.72, 15.34, 15.69, 16.5)
      const spread = pulse(u, 2.83, 3.96, 4.55, 5.96)
      const breath = Math.sin(1.863 * t + phase)
      const stroke = (TAU * (t - paddle.first)) / paddle.period
      const look = (0.35 * drift(t, id, 75, 2.26) + (eye ? alert(a, t, eye) : 0)) * (1 - dip)
      pivot(
        b[1],
        b[0],
        [0, 0.31, 0],
        0.032 * Math.sin(stroke),
        0.089 * drift(t, id, 41, 4.7),
        0.012 * breath * (1 - dip) - 0.057 * dip + 0.025 * lift,
        0.089 * Math.sin(t * 0.47) + 0.007 * Math.sin(2 * stroke),
        0.007 * breath + 0.005 * Math.cos(2 * stroke),
        0.041 * Math.sin(t * 0.62)
      )
      for (const d of sides) {
        const q = stroke + (d < 0 ? Math.PI : 0),
          shank = d < 0 ? 15 : 16
        pivot(b[shank], b[1], [-0.167, 0.137, d * 0.143], -0.143 * d, 0, -0.45 * Math.sin(q))
        pivot(
          b[d < 0 ? 13 : 14],
          b[shank],
          [-0.206, 0.02, d * 0.177],
          -d * 0.341 * (1 - Math.cos(q)),
          d * 0.12,
          0.34 * Math.sin(q - 0.29)
        )
        const wing = d < 0 ? 4 : 5
        // A shoulder lifts first. The long tips settle after the shorter coverts.
        const wingTime = u - 0.08 * d
        const fan = 0.017 + 0.01 * breath + 0.21 * pulse(wingTime, 2.93, 3.94, 4.31, 5.64)
        const follow = pulse(wingTime, 3.34, 4.16, 4.55, 5.88)
        const shake = pulse(wingTime, 4.08, 4.24, 4.48, 5.03) * Math.sin(12 * (wingTime - 4.08))
        pivot(b[wing], b[1], [0.357, 0.47, d * 0.146], -d * 0.65 * fan, d * fan, -0.7 * fan)
        pivot(
          b[d < 0 ? 7 : 8],
          b[wing],
          [-0.153, 0.491, d * 0.201],
          0,
          d * (0.51 * fan + 0.025 * follow),
          -0.044 * follow + 0.051 * shake
        )
      }
      pivot(
        b[11],
        b[1],
        [-0.355, 0.343, 0],
        0,
        0.083 * Math.sin(stroke) + 0.144 * spread * Math.sin(12.4 * t),
        -0.28 * dip
      )
      const tilt = 0.094 * drift(t, id, 34, 2.16) * (1 - dip)
      for (let j = 0; j < neck.length; j++) {
        const { bone, parent, centre } = neck[j]
        let bend = bow[j] * dip + straighten[j] * lift
        if (bone === 3) bend += 0.413 * swallow + 0.121 * call + tilt
        if (bone === 23) bend += 0.014 * call
        pivot(
          b[bone],
          b[parent],
          centre,
          (bone === 3 ? 0.086 : -0.017) * look,
          (bone === 3 ? 0.49 : 0.07) * look,
          bend + 0.003 * breath * (1 - dip)
        )
      }
      const shut = 0.96 * blink(t, id)
      b[6]
        .makeScale(1, 1 - shut, 1)
        .setPosition(0, eyeY * shut, 0)
        .premultiply(b[3])
      const sip = pulse(u, 12.94, 13.08, 13.36, 13.59)
      pivot(b[12], b[3], hinge, 0, 0, -0.227 * call - 0.079 * sip)
    },
  }
}
