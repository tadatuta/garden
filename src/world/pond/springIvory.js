import { cueSpeed } from '../events.js'
import { MathUtils } from 'three'
import { calls } from '../calls.js'
import { color, mix, TAU } from '../../paint.js'
import { assign, bind, blink, chain, drift, pivot, pulse, random } from '../rig.js'
import { join, rings, sweep } from '../sculpt.js'
import { alert } from '../wildlife.js'

const sides = [-1, 1]
const ivory = 0xffefc8
const jet = 0x151714
const smooth = MathUtils.smoothstep
const eyeX = 0.487,
  eyeY = 0.782
const hinge = [0.536, 0.73, 0]

// The nearest swimmer to the left of the pink sphere is a drake. The
// white collar is open at the nape and the upper tail curls back on itself.
// Longitudinal stations give the crown, keel and half breadth, in that order.
function section([x, top, keel, r, z = 0], a) {
  return [x, mix(keel, top, 0.5 + 0.5 * Math.cos(a)), z + r * Math.sin(a)]
}

// Tilt the stations as the breast rises into the neck. The extra
// coordinate is the forward end of a section, measured at the breast.
function body(m) {
  const rows = [
    [-0.523, 0.463, 0.463, 0],
    [-0.479, 0.487, 0.368, 0.093],
    [-0.413, 0.509, 0.285, 0.153],
    [-0.339, 0.539, 0.211, 0.194],
    [-0.269, 0.582, 0.164, 0.225],
    [-0.17, 0.626, 0.122, 0.251],
    [-0.073, 0.644, 0.109, 0.264],
    [0.045, 0.646, 0.108, 0.265],
    [0.156, 0.623, 0.111, 0.255],
    [0.236, 0.594, 0.126, 0.237],
    [0.282, 0.564, 0.144, 0.219, 0.318],
    [0.304, 0.554, 0.162, 0.205, 0.395],
    [0.319, 0.544, 0.181, 0.191, 0.464],
    [0.329, 0.535, 0.212, 0.174, 0.537],
    [0.336, 0.529, 0.246, 0.162, 0.579],
    [0.341, 0.526, 0.285, 0.157, 0.602],
    [0.344, 0.525, 0.337, 0.151, 0.611],
    [0.346, 0.525, 0.393, 0.143, 0.604],
    [0.347, 0.526, 0.453, 0.131, 0.586],
    [0.346, 0.529, 0.498, 0.121, 0.562],
    [0.342, 0.538, 0.536, 0.11, 0.544],
    [0.339, 0.578, 0.578, 0.093, 0.503],
    [0.339, 0.583, 0.583, 0.092, 0.501],
    [0.334, 0.598, 0.598, 0.086, 0.49],
    [0.33, 0.613, 0.613, 0.082, 0.476],
    [0.329, 0.618, 0.618, 0.081, 0.473],
    [0.324, 0.654, 0.654, 0.079, 0.454],
    [0.32, 0.707, 0.707, 0.082, 0.46],
    [0.327, 0.752, 0.752, 0.081, 0.501],
    [0.375, 0.794, 0.794, 0.059, 0.499],
  ]
  const chest = color(0x3e2819),
    grey = color(0x827e6c),
    buff = color(0xb5aa8c),
    mantle = color(0x484332),
    neck = color(0x302b1b),
    collar = color(ivory)
  const n = m.world.cpu ? 24 : 40
  const breast = rings(
    m,
    rows.length,
    n,
    (j, a) => {
      const [x, top, keel, r, front = x] = rows[j]
      const f = 0.5 - 0.5 * Math.cos(a)
      const down = (0.009 * Math.cos(a * 2 + 0.78) + 0.004 * Math.sin(a * 5)) * smooth(j, 19, 22)
      return [mix(x, front, f), mix(top, keel, f) + down, r * Math.sin(a)]
    },
    (x, y, z, i) => {
      const j = Math.floor(i / n)
      const rump = smooth(-x, 0.235, 0.477)
      const mantleEdge = y - 0.06 * rump + 0.012 * Math.cos(12 * x)
      const flank = grey
        .clone()
        .lerp(buff, rump)
        .lerp(mantle, smooth(mantleEdge, 0.378, 0.484))
        .lerp(chest, Math.max(smooth(x + 0.13 * (y - 0.29), 0.319, 0.429), smooth(j, 15, 21)))
        .lerp(neck, smooth(y, 0.57, 0.72) * smooth(j, 20, 25))
      const bars = Math.cos(135 * (y - 0.08 * x * x) + 1.5 * Math.cos(21 * x + 29 * Math.abs(z)))
      const flankBars = (1 - smooth(mantleEdge, 0.356, 0.475)) * (1 - smooth(x, 0.24, 0.36))
      flank.multiplyScalar(0.91 + 0.12 * random(i, 24) + 0.045 * bars * flankBars)
      // The cream band thins onto the throat and breaks at the nape.
      const band = smooth(j, 21, 22.5) * (1 - smooth(j, 23.5, 25))
      return flank.lerp(collar, band * smooth(x, 0.347, 0.392) * (1 - 0.32 * smooth(x, 0.454, 0.49)))
    }
  )
  chain(breast, n, [1, 1, 2, 3], [0, 15 / 29, 24 / 29, 28 / 29])
  join(breast, [0.412, 0.762, 0], [0.194, 0.129, 0.183])
}

function tail(m) {
  const start = m.shapes.length
  for (let i = -4; i <= 4; i++) {
    const s = i / 4
    const x = -0.608 + 0.071 * s * s
    const y = 0.518 - 0.06 * s * s
    sweep(
      m,
      [
        [-0.324, 0.458, 0.073 * s, 0.054, 0.045],
        [-0.441, 0.441 - 0.021 * s * s, 0.142 * s, 0.047, 0.059],
        [-0.517 + 0.034 * s * s, 0.459 - 0.052 * s * s, 0.171 * s, 0.026, 0.049],
        [x + 0.037, y - 0.035, 0.187 * s, 0.017, 0.035],
        [x, y, 0.194 * s, 0.002, 0.005],
      ],
      (x, y, z, k) =>
        color(jet)
          .lerp(color(0xa79777), smooth(-Math.sin((TAU * (k % 10)) / 10), 0.04, 0.65))
          .multiplyScalar(0.92 + 0.18 * random(i, k)),
      10
    )
  }
  for (const d of sides) {
    m.curl(
      [
        [-0.383, 0.488, 0.041 * d],
        [-0.47, 0.487, 0.043 * d],
        [-0.529, 0.505, 0.039 * d],
        [-0.546, 0.557, 0.024 * d],
        [-0.524, 0.576, 0.018 * d],
        [-0.501, 0.557, 0.014 * d],
        [-0.521, 0.545, 0.015 * d],
      ],
      [0.016, 0.015, 0.01, 0.009, 0.014, 0.009, 0.001],
      jet,
      24,
      7
    )
  }
  assign(m, start, 11)
}

function wing(m, d) {
  const first = m.shapes.length
  const rows = [
    [-0.477, 0.612, 0.606, 0.005, 0.064],
    [-0.435, 0.591, 0.516, 0.047, 0.098],
    [-0.375, 0.573, 0.467, 0.071, 0.127],
    [-0.315, 0.573, 0.433, 0.102, 0.139],
    [-0.243, 0.604, 0.397, 0.123, 0.148],
    [-0.13, 0.635, 0.377, 0.14, 0.156],
    [-0.016, 0.647, 0.377, 0.146, 0.16],
    [0.076, 0.632, 0.377, 0.141, 0.163],
    [0.185, 0.593, 0.377, 0.132, 0.152],
    [0.285, 0.539, 0.386, 0.112, 0.142],
    [0.362, 0.483, 0.412, 0.068, 0.14],
    [0.389, 0.44, 0.436, 0.004, 0.128],
  ]
  const dark = color(0x231f18),
    olive = color(0x53503d)
  rings(
    m,
    rows.length,
    m.world.cpu ? 14 : 24,
    (i, a) => {
      const [x, y, z] = section(rows[i], d * a)
      return [x, y, z * d]
    },
    (x, y, z, i) =>
      dark
        .clone()
        .lerp(olive, smooth(x, -0.4, -0.115))
        .multiplyScalar(0.91 + 0.14 * random(i, d))
  )
  // The small cream slash lies on the sloping edge of the black wing patch.
  const n = m.world.cpu ? 8 : 13
  function feather(from, to, angle, slope, width, tint, lift) {
    rings(
      m,
      n,
      8,
      (j, a) => {
        const t = j / (n - 1),
          x = mix(from, to, t)
        let k = 1
        while (x > rows[k][0]) k++
        const l = rows[k - 1],
          r = rows[k],
          f = (x - l[0]) / (r[0] - l[0])
        const profile = l.map((v, i) => mix(v, r[i], f))
        const vane = Math.sin(t * Math.PI) ** 0.53
        const arc = angle + t * slope - d * width * vane * Math.sin(a)
        const [, y, z] = section(profile, arc)
        const h = vane * (lift + 0.01 * Math.cos(a))
        return [x, y + h * Math.cos(arc), d * (z + h * Math.sin(arc))]
      },
      (x, y, z, i) =>
        color(tint).multiplyScalar((i % 8 === 0 ? 1.16 : 0.93) + 0.058 * Math.cos(44 * x + 13 * z))
    )
  }
  for (let j = 0; j < 7; j++) {
    const f = j / 6
    feather(
      -0.067 - 0.026 * f,
      -0.466 + 0.085 * f,
      0.66 + f * 1.9,
      -0.18,
      0.245,
      j % 2 ? 0x292419 : 0x1b1c18,
      0.006
    )
  }
  for (let row = 0; row < 2; row++)
    for (let j = 0; j < 7; j++) {
      const f = j / 6,
        seed = j + row * 7
      const x = 0.14 + 0.181 * row - 0.02 * f
      const shade = [0x514b38, 0x47422f, 0x58513d, 0x504b3a][seed % 4]
      feather(
        x,
        x - (row ? 0.24 : 0.311) - 0.11 * random(seed, 11) - 0.038 * f,
        0.64 + 1.83 * f + 0.125 * row,
        -0.31 + 0.11 * f,
        0.23,
        shade,
        0.006 + 0.003 * row
      )
    }
  feather(0.096, -0.105, 2.592, -0.79, 0.224, 0x141410, 0.022)
  feather(0.079, -0.045, 2.463, -0.73, 0.109, 0xe6d9b7, 0.028)
  for (const g of m.shapes.slice(first))
    bind(g, d < 0 ? 4 : 5, d < 0 ? 7 : 8, (x) => smooth(-x, 0.05, 0.32))
}

function head(m) {
  const first = m.shapes.length
  const rows = [
    [0.318, 0.75, 0.75, 0],
    [0.332, 0.807, 0.688, 0.063],
    [0.363, 0.845, 0.669, 0.092],
    [0.415, 0.872, 0.672, 0.116],
    [0.466, 0.875, 0.692, 0.12],
    [0.51, 0.863, 0.714, 0.11],
    [0.552, 0.841, 0.719, 0.092],
    [0.586, 0.809, 0.724, 0.072],
    [0.605, 0.783, 0.737, 0.041],
    [0.612, 0.765, 0.753, 0.006],
  ]
  const skull = rings(
    m,
    rows.length,
    m.world.cpu ? 16 : 28,
    (i, a) => section(rows[i], a),
    (x, y, z, i) =>
      color(0x342817)
        .lerp(color(0x272c1b), smooth(y, 0.78, 0.86) * (0.33 + 0.12 * Math.cos(x * 42 + z * 13)))
        .multiplyScalar(0.94 + 0.16 * random(i, 38))
  )
  join(skull, [0.412, 0.762, 0], [0.194, 0.129, 0.183])
  for (const d of sides) {
    m.curl(
      [
        [0.389, 0.778, 0.104 * d],
        [0.453, 0.802, 0.116 * d],
        [0.5, 0.81, 0.105 * d],
        [0.542, 0.798, 0.094 * d],
      ],
      [0.002, 0.007, 0.011, 0.002],
      0x493b21,
      10,
      6
    )
    const start = m.shapes.length
    m.oval([eyeX, eyeY, d * 0.114], [0.034, 0.021, 0.009], 0x281810, [0, 0.15 * d, 0.098], 15)
    m.oval([eyeX, eyeY, d * 0.12], [0.021, 0.016, 0.009], 0x75461d, [0, 0.15 * d], 15)
    m.oval([eyeX + 0.002, eyeY, d * 0.125], [0.016, 0.014, 0.008], 0x0c0c0b, [0, 0.15 * d], 13)
    m.oval([eyeX + 0.008, eyeY + 0.006, d * 0.132], [0.004, 0.004, 0.002], ivory, [], 9)
    assign(m, start, 6)
  }
  // The broad bill narrows at the nostrils and flares again before
  // the dark nail. Keep a flat surface on the inside of each mandible.
  const bill = [
    [0.523, 0.746, 0.062, 0.029, 0.08],
    [0.574, 0.743, 0.058, 0.025, 0.091],
    [0.621, 0.735, 0.044, 0.022, 0.072],
    [0.671, 0.725, 0.041, 0.021, 0.07],
    [0.726, 0.716, 0.043, 0.02, 0.075],
    [0.761, 0.709, 0.041, 0.018, 0.067],
    [0.78, 0.707, 0.029, 0.007, 0.044],
    [0.786, 0.712, 0.001, 0.001, 0],
  ]
  const mandible = (lower) => {
    const n = m.world.cpu ? 16 : 24
    return rings(
      m,
      bill.length,
      n,
      (i, a) => {
        const [x, y, h, k, r] = bill[i]
        const height = lower ? Math.min(Math.cos(a), 0) * k : Math.max(Math.cos(a), 0) * h
        return [x - (lower ? 0.009 : 0), y + height, Math.sin(a) * r * (lower ? 0.9 : 1)]
      },
      (x, y, z, i) => {
        const [, line] = bill[Math.floor(i / n)]
        if (Math.abs(y - line) < 0.002) return color(Math.abs(z) > 0.052 ? 0x2d2114 : 0x844226)
        return color(lower ? 0x7b542b : 0xd5b45b)
          .lerp(color(0x3e2b18), smooth(x, 0.765, 0.781))
          .multiplyScalar(0.98 + 0.126 * Math.cos(82 * z))
      }
    )
  }
  mandible(false)
  for (const d of sides) {
    m.oval([0.614, 0.768, d * 0.051], [0.023, 0.006, 0.006], 0x503516, [-d * 0.62, 0, -0.175], 10)
    m.curl(
      [
        [0.561, 0.747, 0.094 * d],
        [0.633, 0.736, 0.072 * d],
        [0.723, 0.717, 0.074 * d],
        [0.768, 0.71, 0.059 * d],
      ],
      [0.003, 0.004, 0.004, 0.001],
      0x302314,
      12,
      5
    )
  }
  assign(m, first, 3)
  bind(mandible(true), 12)
  bind(m.oval([0.629, 0.734, 0], [0.103, 0.01, 0.047], 0xa85736, [0, 0, -0.16], 12), 12)
}

function foot(m, d) {
  const z = d * 0.159,
    shank = d < 0 ? 15 : 16
  bind(
    sweep(
      m,
      [
        [-0.096, 0.216, z * 0.72, 0.071],
        [-0.129, 0.124, z * 0.91, 0.046],
        [-0.205, 0.056, z, 0.028],
        [-0.203, 0.032, z, 0.021],
        [-0.191, -0.007, z, 0.018],
      ],
      0x935127,
      8
    ),
    1,
    shank,
    (_, y) => smooth(-y, -0.144, -0.067)
  )
  const first = m.shapes.length
  sweep(
    m,
    [
      [-0.193, 0.008, z, 0.019, 0.023],
      [-0.213, -0.035, z * 1.05, 0.013, 0.045],
      [-0.255, -0.075, z * 1.11, 0.009, 0.079],
      [-0.312, -0.117, z * 1.19, 0.004, 0.096],
    ],
    0xbf6b2a,
    8
  )
  for (const k of [-1, 0, 1]) {
    const tip = -0.359 + 0.042 * k * k
    m.curl(
      [
        [-0.192, 0, z],
        [-0.236, -0.053, z * 1.07 + 0.035 * k],
        [-0.312, -0.117, z * 1.19 + 0.092 * k],
        [tip, -0.153 + 0.026 * k * k, z * 1.23 + 0.098 * k],
      ],
      [0.013, 0.01, 0.007, 0.002],
      0x994317,
      8,
      5
    )
  }
  assign(m, first, d < 0 ? 13 : 14)
}

export function springIvory(m) {
  body(m)
  tail(m)
  head(m)
  for (const d of sides) {
    wing(m, d)
    foot(m, d)
  }
  const period = 14.63,
    at = 4.19,
    pitch = 0.938
  const paddle = { period: 1.88, first: 0.21, point: [-0.295, 0.2444, 0.223] }
  return {
    eye: eyeY,
    reach: eyeX,
    paddle,
    billTip: [0.786, 0.712, 0],
    voice: ['mallard', 10.8, 0.19, period, pitch],
    voiceCue: [period, at],
    voicePoint: [0.657, 0.728, 0],
    update(a, t, eye) {
      const { id, b, phase } = a
      const cycle = Math.floor(t / period),
        u = t % period
      const frame = (u - at) * 20 * pitch * cueSpeed(id, cycle)
      const i = Math.floor(frame),
        env = calls.mallard.samples
      const call = mix(env[i] ?? 0, env[i + 1] ?? 0, frame - i)
      const lift = pulse(u, at - 0.41, at + 0.13, at + 1.16, at + 1.88)
      const dip = pulse(u, 8.6, 9.51, 10.28, 11.03)
      const check = pulse(u, 8.08, 8.31, 8.42, 8.6)
      const toss = pulse(u, 11.03, 11.27, 11.32, 11.65)
      const swallow = pulse(u, 10.99, 11.44, 11.7, 12.53)
      const shake = pulse(u, 1.16, 1.44, 1.94, 2.4)
      const stroke = (TAU * (t - paddle.first)) / paddle.period
      const turn = (0.38 * drift(t, id, 42, 1.86, 0.22) + (eye ? alert(a, t, eye) : 0)) * (1 - dip)
      const breath = Math.sin(t * 2.27 + phase)
      // Roll onto the working foot. Each web folds on its return stroke
      // while the opposite one starts driving the bird forward.
      pivot(
        b[1],
        b[0],
        [0, 0.32, 0],
        0.026 * Math.sin(stroke),
        0.064 * drift(t, id, 37, 3.84),
        0.016 * breath - 0.129 * dip + 0.036 * lift,
        0.054 * Math.sin(t * 0.68) + 0.009 * Math.sin(2 * stroke),
        0.009 * breath + 0.005 * Math.cos(2 * stroke),
        0.026 * Math.sin(t * 0.83)
      )
      for (const d of sides) {
        const q = stroke + (d < 0 ? Math.PI : 0),
          shank = d < 0 ? 15 : 16
        pivot(b[shank], b[1], [-0.129, 0.124, 0.145 * d], -0.102 * d, 0, -0.409 * Math.sin(q))
        pivot(
          b[d < 0 ? 13 : 14],
          b[shank],
          [-0.192, 0, 0.159 * d],
          d * 0.49 * (1 - Math.cos(q)),
          0,
          -0.288 * Math.sin(q - 0.47)
        )
        const wing = d < 0 ? 4 : 5
        const beat = 15.6 * t + phase + 0.12 * d
        const fan = 0.023 + 0.012 * breath + shake * (0.25 + 0.12 * Math.sin(beat))
        pivot(b[wing], b[1], [0.29, 0.49, 0.158 * d], -d * fan * 0.63, d * fan, -0.46 * fan)
        pivot(
          b[d < 0 ? 7 : 8],
          b[wing],
          [-0.16, 0.5, 0.216 * d],
          0,
          d * shake * 0.17 * Math.sin(beat - 0.86),
          0.06 * fan
        )
      }
      pivot(
        b[11],
        b[1],
        [-0.368, 0.44, 0],
        0,
        0.06 * Math.sin(stroke) + 0.196 * shake * Math.sin(t * 17.8),
        -0.21 * dip
      )
      pivot(
        b[2],
        b[1],
        [0.441, 0.445, 0],
        0,
        0.33 * turn,
        -0.78 * dip + 0.064 * lift + 0.095 * toss + 0.055 * drift(t, id, 31, 2.1) * (1 - dip),
        0.064 * dip,
        0.036 * lift + 0.014 * call
      )
      // Look down before reaching. Once the bill clears the water, tip it up
      // quickly and let the slower swallow finish the motion.
      const nod = -0.584 * dip - 0.113 * check + 0.153 * toss + 0.335 * swallow + 0.064 * call
      const pitchDrift = 0.087 * drift(t, id, 33, 1.56, 0.21) * (1 - dip)
      pivot(b[3], b[2], [0.401, 0.72, 0], 0.126 * turn, 0.72 * turn, nod + pitchDrift)
      const shut = 0.96 * Math.max(blink(t, id), 0.43 * swallow)
      b[6]
        .makeScale(1, 1 - shut, 1)
        .setPosition(0, eyeY * shut, 0)
        .premultiply(b[3])
      const sieve = pulse(u, 9.51, 9.68, 10.18, 10.28) * (0.051 + 0.041 * Math.sin(34 * t))
      pivot(b[12], b[3], hinge, 0, 0, -0.251 * call - sieve)
    },
  }
}
