import { cueSpeed } from '../events.js'
import { MathUtils } from 'three'
import { cuts } from '../../foley.js'
import { color, mix } from '../../paint.js'
import { Model } from '../art.js'
import { assign, bind, blink, drift, pivot, pulse, random } from '../rig.js'
import { rings, sweep } from '../sculpt.js'
import { alert, animateModel } from '../wildlife.js'

const ease = MathUtils.smoothstep
const period = 24.8,
  cue = 2.1,
  pitch = 1.11
const white = 0xfffce7,
  pearl = 0xe8ecdc,
  ash = 0xaabdb4,
  ink = 0x171e1c
const eye = 0.319
const hinge = [0.101, 0.31, 0]

function plumage(m) {
  // Lower edge of breast, throat and the bent nape form one continuous profile.
  const rows = [
    [0.033, -0.022, -0.021, 0.001],
    [0.039, -0.046, -0.006, 0.017],
    [0.049, -0.058, 0.006, 0.028],
    [0.068, -0.068, 0.018, 0.037],
    [0.094, -0.078, 0.036, 0.046],
    [0.121, -0.082, 0.051, 0.053],
    [0.151, -0.079, 0.06, 0.057],
    [0.183, -0.071, 0.064, 0.058],
    [0.215, -0.059, 0.066, 0.054],
    [0.245, -0.049, 0.067, 0.049],
    [0.264, -0.04, 0.069, 0.044],
    [0.277, -0.034, 0.074, 0.041],
    [0.284, -0.029, 0.088, 0.041],
    [0.294, -0.023, 0.098, 0.041],
    [0.306, -0.012, 0.103, 0.041],
    [0.316, 0.001, 0.106, 0.04],
    [0.326, 0.016, 0.103, 0.036],
    [0.337, 0.036, 0.096, 0.028],
    [0.344, 0.052, 0.087, 0.017],
    [0.347, 0.068, 0.07, 0.001],
  ]
  const g = rings(
    m,
    rows.length,
    m.world.cpu ? 20 : 36,
    (i, a) => {
      const [y, back, front, r] = rows[i]
      return [mix(back, front, 0.5 + 0.5 * Math.cos(a)), y, -r * Math.sin(a)]
    },
    (x, y, z, k) => {
      const down = color(ash).lerp(color(pearl), ease(y, 0.037, 0.157))
      const throat = pulse(y, 0.201, 0.243, 0.276, 0.291) * ease(x, 0.019, 0.067)
      return down
        .lerp(color(white), ease(y + 0.24 * x, 0.16, 0.31))
        .lerp(color(0xd7be80), 0.48 * throat)
        .multiplyScalar(0.94 + 0.076 * random(k))
    }
  )
  bind(g, 1, 2, (x, y) => ease(y + 0.42 * x, 0.218, 0.309))
}

function face(m) {
  for (const d of [-1, 1]) {
    const j = m.shapes.length
    const rot = [-0.19 * d, 0.59 * d, 0]
    m.oval([0.091, eye, 0.027 * d], [0.009, 0.0084, 0.0035], 0x675f44, rot, 14)
    m.oval([0.0916, eye, 0.028 * d], [0.007, 0.0068, 0.0036], ink, rot, 14)
    m.luminous(m.oval([0.094, eye + 0.002, 0.0306 * d], [0.0017, 0.0016, 0.0013], white, rot, 8))
    assign(m, j, 3)

    const upper = d > 0
    const profile = [
      [0.089, 0.312, 0.015, 0.022],
      [0.103, 0.31, 0.014, 0.017],
      [0.117, 0.308, 0.009, 0.012],
      [0.134, 0.306, 0.006, 0.008],
      [0.149, 0.303, 0.0048, 0.004],
      [0.156, 0.3, 0.003, 0.0024],
      [0.159, 0.296, 0.0003, 0.0003],
    ]
    const jaw = rings(
      m,
      profile.length,
      12,
      (i, a) => {
        const [x, y, h, r] = profile[i]
        const v = Math.cos(a)
        return [
          x - (upper ? 0 : 0.001 * ease(x, 0.146, 0.159)),
          y +
            (upper ? 0 : 0.0015 * ease(x, 0.146, 0.159)) +
            h * v * (v * d < 0 ? 0.012 : upper ? 1 : 0.68),
          r * Math.sin(a),
        ]
      },
      (x, y, z, k) =>
        color(k % 6 === 3 ? 0x543d33 : ink).lerp(color(0x5a6454), upper && k % 12 === 0 ? 0.81 : 0.04)
    )
    bind(jaw, upper ? 2 : 4)
    bind(
      m.oval(
        [0.112, 0.313, 0.012 * d],
        [0.004, 0.0015, 0.001],
        0x0c100d,
        [-0.52 * d, 0.32 * d, -0.24],
        8
      ),
      2
    )
  }
}

function foot(m, d) {
  const x = 0.003 * d,
    z = 0.018 * d
  const leg = sweep(
    m,
    [
      [x, 0.003, z, 0.0038],
      [x - 0.006, 0.029, z, 0.0032],
      [x - 0.007, 0.034, z, 0.0043],
      [x - 0.005, 0.043, z, 0.004],
      [x - 0.002, 0.061, z * 0.89, 0.007],
      [x + 0.001, 0.089, z * 0.93, 0.011],
    ],
    (x, y, z, i) => color(i % 4 ? 0x655b46 : 0xaf9866).lerp(color(ash), ease(y, 0.033, 0.049)),
    8
  )
  bind(leg, 0, 1, (x, y) => ease(y, 0.011, 0.079))
  for (const [dx, dz] of [
    [-0.027, 0.005],
    [0.024, -0.012],
    [0.028, 0],
    [0.022, 0.014],
  ]) {
    sweep(
      m,
      [
        [0, 0.0038, 0.0036],
        [0.36, 0.003, 0.003],
        [0.6, 0.0036, 0.0034],
        [0.84, 0.0024, 0.0024],
        [1, 0.0002, 0.0002],
      ].map(([u, y, r]) => [x + dx * u, y, z + d * dz * u, r]),
      (x, y, z, k) => color(k >= 24 ? 0x383123 : k % 4 ? 0x7f704b : 0xbba272),
      8
    )
  }
}

function tail(m) {
  const start = m.shapes.length
  for (let i = -2; i <= 2; i++) {
    const u = i / 2
    sweep(
      m,
      [
        [-0.05, 0.126, 0.022 * u, 0.017, 0.012],
        [-0.056, 0.074, 0.029 * u, 0.019, 0.012],
        [-0.051, 0.033, 0.034 * u, 0.017, 0.011],
        [-0.049, 0.012 + 0.008 * u * u, 0.035 * u, 0.011, 0.008],
        [-0.047, 0.006 + 0.009 * u * u, 0.035 * u, 0.0006],
      ],
      (x, y, z, k) => color(pearl).lerp(color(ash), k % 4 === 0 ? 0.42 : 0.12 * random(i, k)),
      8
    )
  }
  assign(m, start, 7)
}

function wing(m, d) {
  const first = m.shapes.length
  // Long white primaries fold down beside the tail. Shorter coverts
  // overlap their shafts under the rounded shoulder.
  for (const short of [false, true]) {
    for (let i = 0; i < 8; i++) {
      const u = i / 7,
        arc = Math.sin(Math.PI * u)
      const z = 0.0279 + 0.031 * arc
      const tip = short ? 0.138 + 0.025 * u - 0.022 * arc : 0.015 + 0.048 * u - 0.009 * arc
      const end = short ? -0.065 + 0.087 * u : -0.066 + 0.05 * u
      const rows = [
        [0.001 + 0.032 * u, 0.262 - 0.026 * u, 0.021 * d, 0.004, 0.003],
        [-0.018 + 0.051 * u, 0.249 - 0.028 * u, (z - 0.022) * d, 0.013, 0.007],
        [-0.032 + 0.071 * u, 0.236 - 0.026 * u, (z - 0.008) * d, 0.015, 0.009],
        [-0.048 + 0.081 * u, 0.211 - 0.021 * u, (z - 0.003) * d, 0.015, short ? 0.011 : 0.006],
      ]
      if (!short)
        rows.push(
          [-0.064 + 0.084 * u, 0.156, (z - 0.002) * d, 0.014, 0.007],
          [-0.069 + 0.081 * u, 0.129, (z - 0.005) * d, 0.014, 0.008],
          [-0.071 + 0.072 * u, 0.098, (z - 0.011) * d, 0.013, 0.009]
        )
      else rows.push([-0.057 + 0.087 * u, 0.183 - 0.003 * u, (z - 0.001) * d, 0.015, 0.012])
      rows.push(
        [
          end + (short ? 0.004 : -0.003),
          tip + (short ? 0.011 : 0.021),
          (z - (short ? 0.001 : 0.021)) * d,
          0.011,
          0.008,
        ],
        [end, tip + 0.005, (z - (short ? 0.005 : 0.024)) * d, 0.007, 0.005],
        [end, tip, (z - (short ? 0.009 : 0.027)) * d, 0.0005]
      )
      sweep(
        m,
        rows,
        (x, y, z, k) =>
          color(pearl)
            .lerp(color(white), 0.16 + 0.62 * random(i, k))
            .lerp(color(ash), k % 4 === 2 ? 0.61 : 0.068 + 0.14 * u),
        8
      )
    }
  }
  assign(m, first, d < 0 ? 5 : 6)
}

function pose(a, t, visitor) {
  const { b, id, phase } = a,
    u = t % period
  const rate = pitch * cueSpeed(id, Math.floor(t / period))
  const frame = (u - cue) * 20 * rate,
    i = Math.floor(frame),
    env = cuts.warble[2]
  const call = mix(env[i] ?? 0, env[i + 1] ?? 0, frame - i)
  const song = pulse(u, cue - 0.37, cue, 4.21, 4.64)
  const watch = pulse(u, 4.42, 4.73, 5.46, 6.02)
  const free = ease(Math.min(u, period - u), 0, 0.71)
  const breath = free * 0.0026 * Math.sin(4.64 * t + phase)
  const turn =
    free *
    (0.45 * drift(t, id, 3, 1.47, 0.146) + (visitor ? alert(a, t, visitor) : 0)) *
    (1 - 0.8 * song) *
    (1 - watch)
  const cock = free * drift(t, id, 6, 1.18, 0.127)
  pivot(b[1], b[0], [0, 0.058, 0], 0.026 * turn, 0.12 * turn, 0.042 * song - 0.071 * watch, 0, breath)
  pivot(
    b[2],
    b[1],
    [0.042, 0.285, 0],
    0.12 * cock + 0.18 * watch,
    0.79 * turn + 0.58 * watch,
    0.094 * cock + 0.235 * song + 0.05 * call - 0.52 * watch,
    0,
    0.003 * call
  )
  const shut = 0.95 * blink(t, id) * free
  b[3]
    .makeScale(1, 1 - shut, 1)
    .setPosition(0, eye * shut, 0)
    .premultiply(b[2])
  pivot(b[4], b[2], hinge, 0, 0, -0.44 * call)
  const ruffle = pulse(u, 13.7, 14.03, 14.39, 14.92)
  pivot(b[7], b[1], [-0.054, 0.091, 0], 0.14 * turn, 0, 0.12 * watch - 0.11 * ruffle + 3 * breath)
  for (const d of [-1, 1]) {
    const lift = ruffle * (0.64 + 0.32 * Math.sin(17 * u + d * 0.74)) + 0.16 * watch
    pivot(
      b[d < 0 ? 5 : 6],
      b[1],
      [0.016, 0.234, 0.044 * d],
      -d * (0.18 * lift + 2 * breath),
      0,
      -0.083 * lift
    )
  }
}

export function snowBird(w) {
  const m = new Model(w, 985, 339, 'Белая птица у основания развилки')
  plumage(m)
  face(m)
  tail(m)
  for (const d of [-1, 1]) {
    foot(m, d)
    wing(m, d)
  }
  animateModel(m, pose, {
    trackMount: true,
    beast: {
      kind: 'bird',
      reach: 0,
      eye: 0,
      voice: ['warble', 9, 0.087, period, pitch],
      voiceCue: [period, cue],
      voiceJoint: 2,
      voicePoint: [0.132, 0.306, 0],
    },
  })
  const o = m.place(1, 0, 0, 0)
  o.position.set(0, 0, 0)
  return o
}
