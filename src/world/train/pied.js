import { cueSpeed } from '../events.js'
import { MathUtils } from 'three'
import { cuts } from '../../foley.js'
import { color, mix } from '../../paint.js'
import { Model } from '../art.js'
import { assign, bind, blink, drift, pivot, pulse, random } from '../rig.js'
import { rings, sweep } from '../sculpt.js'
import { alert, animateModel } from '../wildlife.js'

const smooth = MathUtils.smoothstep
const period = 26.4,
  cue = 20.12,
  pitch = 1.1
const soot = 0x181713,
  slate = 0x575959,
  ash = 0x898476,
  ivory = 0xeee2bc
const eye = 0.363,
  hinge = [0.276, 0.344, 0]

function body(m) {
  // The brow is almost level with the back. A short grey throat
  // projects above the ivory bib, which narrows towards the vent.
  const sections = [
    [-0.119, 0.034, 0.039, 0.002],
    [-0.101, 0.037, 0.123, 0.026],
    [-0.074, 0.041, 0.202, 0.048],
    [-0.041, 0.047, 0.27, 0.07],
    [0, 0.059, 0.315, 0.086],
    [0.044, 0.078, 0.347, 0.096],
    [0.086, 0.103, 0.367, 0.102],
    [0.123, 0.137, 0.379, 0.097],
    [0.158, 0.171, 0.387, 0.089],
    [0.185, 0.205, 0.405, 0.078],
    [0.202, 0.239, 0.418, 0.071],
    [0.224, 0.278, 0.427, 0.066],
    [0.25, 0.303, 0.426, 0.059],
    [0.27, 0.314, 0.416, 0.05],
    [0.29, 0.321, 0.397, 0.035],
    [0.303, 0.332, 0.376, 0.019],
    [0.31, 0.346, 0.357, 0.001],
  ]
  const body = rings(
    m,
    sections.length,
    m.world.cpu ? 20 : 36,
    (j, a) => {
      const [x, bottom, top, r] = sections[j]
      return [x, mix(bottom, top, 0.5 + 0.5 * Math.cos(a)), r * Math.sin(a)]
    },
    (x, y, z, k) => {
      const line = y - 0.79 * x + 0.008 * Math.sin(z * 218 + x * 29)
      const breast = color(0xc8ad81).lerp(color(ivory), smooth(y, 0.041, 0.17))
      const mantle = color(slate)
        .lerp(color(ash), smooth(y, 0.24, 0.316))
        .lerp(color(0x393631), smooth(y, 0.356, 0.415))
      return breast
        .lerp(mantle, smooth(line, 0.115, 0.146))
        .lerp(color(ash), smooth(x, 0.184, 0.23) * (1 - smooth(y, 0.31, 0.345)))
        .lerp(color(soot), smooth(x, 0.247, 0.306))
        .lerp(color(soot), 1 - smooth(x, -0.053, 0.005))
        .multiplyScalar(0.89 + 0.21 * random(k))
    }
  )
  bind(body, 1, 2, (x, y) => smooth(x + 0.58 * y, 0.276, 0.405))
}

function face(m) {
  for (const d of [-1, 1]) {
    const start = m.shapes.length,
      rot = [-0.22 * d, 0.16 * d, 0]
    m.oval([0.224, eye, 0.064 * d], [0.021, 0.02, 0.006], 0x433e2f, rot, 16)
    m.oval([0.225, eye, 0.067 * d], [0.018, 0.018, 0.007], 0x201c12, rot, 16)
    m.oval([0.228, eye, 0.07 * d], [0.015, 0.0155, 0.007], 0x090a09, rot, 16)
    m.luminous(m.oval([0.233, eye + 0.006, 0.076 * d], [0.0025, 0.0026, 0.0018], 0xeee7cd, rot, 9))
    assign(m, start, 3)
    bind(
      m.oval([0.325, 0.385, 0.029 * d], [0.011, 0.0035, 0.002], 0x090909, [-0.29 * d, 0.26 * d, 0.4], 10),
      2
    )
  }
  // The long upper ridge and the lower cutting edge follow one curve
  // when the bill closes. The painted gape opens from behind the nostril.
  const ridge = [
    [0.264, 0.339, 0.037, 0.047],
    [0.294, 0.352, 0.04, 0.04],
    [0.326, 0.368, 0.031, 0.031],
    [0.353, 0.384, 0.024, 0.025],
    [0.39, 0.407, 0.017, 0.018],
    [0.437, 0.434, 0.013, 0.011],
    [0.478, 0.45, 0.008, 0.006],
    [0.492, 0.451, 0.0003, 0.0004],
  ]
  for (const d of [-1, 1]) {
    const upper = d > 0
    const bill = rings(
      m,
      ridge.length,
      16,
      (i, a) => {
        const [x, y, h, r] = ridge[i],
          height = Math.cos(a)
        return [
          x - (upper ? 0 : 0.022 * smooth(x, 0.35, 0.49)),
          y -
            (upper ? 0 : 0.01 * smooth(x, 0.35, 0.49)) +
            height * h * (height * d < 0 ? 0.025 : upper ? 1 : 0.69),
          r * Math.sin(a),
        ]
      },
      (x, y, z, i) => {
        const k = i % 16
        if (upper ? k > 4 && k < 12 : k < 4 || k > 12) return color(0x49281e)
        return color(k === 0 ? 0x4a453d : k % 4 ? 0x161614 : 0x0d0e0b)
      }
    )
    bind(bill, upper ? 2 : 4)
  }
  bind(
    sweep(
      m,
      [
        [0.284, 0.351, 0, 0.009, 0.023],
        [0.313, 0.364, 0, 0.006, 0.021],
        [0.344, 0.381, 0, 0.004, 0.013],
        [0.368, 0.394, 0, 0.001],
      ],
      0x693c30,
      8
    ),
    4
  )
}

function talons(m, d) {
  const x = 0.004 * d,
    z = 0.018 * d
  const leg = sweep(
    m,
    [
      [x + 0.028, 0.12, 0.041 * d, 0.022],
      [x + 0.009, 0.082, 0.034 * d, 0.019],
      [x - 0.013, 0.055, 0.026 * d, 0.009],
      [x - 0.015, 0.046, 0.024 * d, 0.007],
      [x - 0.011, 0.034, 0.022 * d, 0.005],
      [x, 0.007, z, 0.0057],
      [x, 0.004, z, 0.005],
    ],
    (x, y, z, i) => color(y > 0.068 ? 0xc7b387 : i % 4 ? 0x4d3823 : 0x937042),
    8
  )
  bind(leg, 0, 1, (x, y) => smooth(y, 0.034, 0.084))
  for (const [dx, dz] of [
    [-0.032, 0.003],
    [0.024, -0.013],
    [0.033, 0],
    [0.025, 0.015],
  ]) {
    const radii = [0.005, 0.0034, 0.0029, 0.0036, 0.0026, 0.0016, 0.0001]
    rings(
      m,
      radii.length,
      8,
      (i, a) => {
        const t = i / (radii.length - 1),
          r = radii[i],
          s = (r * Math.sin(a)) / Math.hypot(dx, dz)
        return [
          x + dx * t - d * dz * s,
          r * (1 + Math.cos(a)) + 0.0004 * Math.sin(Math.PI * t),
          z + d * dz * t + dx * s,
        ]
      },
      (x, y, z, k) => color(k >= 32 ? soot : k % 4 ? 0x60442b : 0x9f7947)
    )
  }
}

function wing(m, d) {
  const root = d < 0 ? 5 : 6
  for (let i = 0; i < 8; i++) {
    const u = i / 7,
      z = 0.042 + 0.053 * Math.sin(u * 1.65)
    const x = -0.211 + 0.148 * u * u,
      y = -0.044 + 0.106 * u * u
    const flight = sweep(
      m,
      [
        [0.114, 0.326 - 0.065 * u, 0.067 * d, 0.012],
        [0.028 + 0.051 * u, 0.317 - 0.104 * u, z * d, 0.022, 0.011],
        [-0.027 + 0.089 * u, 0.265 - 0.105 * u, z * d, 0.021, 0.011],
        [-0.071 + 0.085 * u, 0.184 - 0.067 * u, z * d * 0.84, 0.018, 0.009],
        [-0.118 + 0.087 * u, 0.093 - 0.01 * u, z * d * 0.61, 0.015, 0.008],
        [x + 0.019, y + 0.021, z * d * 0.46, 0.008, 0.005],
        [x, y, z * d * 0.37, 0.0005],
      ],
      (x, y, z, k) =>
        color(soot)
          .lerp(color(0x45413a), (0.16 + 0.34 * random(i)) * (k % 4 ? 0.41 : 1))
          .lerp(color(slate), smooth(y, 0.204, 0.292)),
      8
    )
    bind(flight, root, root + 2, (x, y) => smooth(-y, -0.234, -0.073))
  }
  // The three ivory tips sit above a small triangular patch of black.
  const start = m.shapes.length
  for (let i = 0; i <= 9; i++) {
    const u = i / 9,
      z = 0.035 + 0.07 * Math.sin(1.71 * u)
    const x = -0.09 + 0.158 * u * u,
      y = 0.139 + 0.049 * Math.sin(1.86 * u)
    sweep(
      m,
      [
        [0.179, 0.364 - 0.062 * u, 0.051 * d, 0.006],
        [0.132 + 0.04 * u, 0.361 - 0.066 * u, d * z * 0.83, 0.022, 0.012],
        [0.067 + 0.065 * u, 0.343 - 0.091 * u, d * z, 0.02, 0.012],
        [0.008 + 0.08 * u, 0.287 - 0.077 * u, d * z, 0.019, 0.012],
        [x + 0.014, y + 0.017, d * z * (0.74 + 0.26 * u), 0.015, 0.009],
        [x + 0.005, y + 0.005, d * z * (0.72 + 0.28 * u), 0.011, 0.006],
        [x, y, d * z * (0.71 + 0.28 * u), 0.0008],
      ],
      (x, y, z, k) => {
        const tip = i >= 7 && k >= 32
        if (tip) return color(k % 4 ? 0xebead9 : 0xfffceb)
        return color(slate)
          .lerp(color(ash), 0.09 + 0.51 * u + 0.14 * random(i, k) + (k % 4 ? 0 : 0.11))
          .lerp(color(0x33302a), 1 - smooth(y, 0.14, 0.25))
      },
      8
    )
  }
  assign(m, start, root)
}

function tail(m) {
  // The outer vanes stop short, leaving just the centre pair at the tip.
  for (let i = 0; i < 8; i++) {
    const u = (i - 3.5) / 3.5,
      edge = u * u
    const n = m.world.cpu ? 11 : 18
    const g = rings(
      m,
      n,
      8,
      (j, a) => {
        const t = j / (n - 1),
          s = t * (1 - 0.55 * edge)
        const width = (1 - 0.68 * t) * (1 - smooth(t, 0.87, 1)) + 0.015
        const web = (0.012 + 0.009 * edge) * width * Math.cos(a)
        return [
          -0.056 - 0.304 * s + 0.036 * Math.sin(3.9 * s) - 0.023 * edge * (1 - s) - web,
          0.128 - 0.95 * s + 0.36 * web,
          u * (0.038 + 0.021 * s) - 0.015 * Math.sin(a) * width,
        ]
      },
      (x, y, z, k) => color(0x141410).lerp(color(0x433929), (k % 4 ? 0.22 : 0.51) + 0.12 * random(i, k))
    )
    bind(g, 9, 10 + i, (x, y) => smooth(-y, -0.05, 0.39))
  }
}

function pose(a, t, visitor) {
  const { id, b, phase } = a,
    u = t % period
  const rate = pitch * cueSpeed(id, Math.floor(t / period))
  const frame = (u - cue) * 20 * rate,
    i = Math.floor(frame),
    env = cuts.crow[2]
  const call = mix(env[i] ?? 0, env[i + 1] ?? 0, frame - i)
  const free = smooth(Math.min(u, period - u), 0, 0.96)
  const sing = pulse(u, 19.72, cue, 21.96, 22.48)
  const listen = pulse(u, 17.51, 17.88, 19.34, 19.95)
  const turn =
    free * (1 - sing) * (0.49 * drift(t, id, 8, 1.53, 0.13) + (visitor ? alert(a, t, visitor) : 0))
  const tilt = free * drift(t, id, 4, 1.27, 0.132)
  const breath = free * Math.sin(t * 4.6 + phase)
  pivot(
    b[1],
    b[0],
    [0, 0.082, 0],
    0,
    0.095 * turn,
    0.046 * sing - 0.041 * listen,
    0,
    0.003 * breath + 0.005 * call
  )
  pivot(
    b[2],
    b[1],
    [0.163, 0.32, 0],
    0.185 * tilt + 0.23 * listen,
    0.76 * turn,
    0.105 * tilt - 0.34 * listen + 0.074 * call,
    0,
    0.004 * call
  )
  const shut = 0.967 * free * blink(t, id)
  b[3]
    .makeScale(1, 1 - shut, 1)
    .setPosition(0.001 * tilt, eye * shut, 0)
    .premultiply(b[2])
  pivot(b[4], b[2], hinge, 0, 0, -0.41 * (1 - free) - 0.466 * call)
  const shake = pulse(u, 8.43, 8.79, 9.49, 10.05) + 0.38 * sing
  for (const d of [-1, 1]) {
    const root = d < 0 ? 5 : 6,
      beat = u * 19 + d * 0.19
    const lift = shake * (0.62 + 0.35 * Math.sin(beat))
    pivot(
      b[root],
      b[1],
      [0.143, 0.302, d * 0.077],
      -d * 0.331 * lift,
      d * (0.47 * lift + 0.009 * breath),
      -0.29 * lift
    )
    pivot(
      b[root + 2],
      b[root],
      [0.004, 0.203, 0.091 * d],
      0,
      d * shake * (0.19 + 0.14 * Math.sin(beat - 0.8)),
      -0.075 * lift
    )
  }
  const flick = pulse(u, 5.04, 5.29, 5.41, 5.96) + pulse(u, 19.41, 19.77, 20, 20.66)
  pivot(b[9], b[1], [-0.071, 0.093, 0], 0.046 * turn, 0, -0.128 * flick - 0.051 * call + 0.011 * breath)
  for (let i = 0; i < 8; i++) {
    const tremor = Math.sin(t * 15 + i * 0.77) * free
    pivot(
      b[10 + i],
      b[9],
      [-0.176, -0.18, 0],
      0.007 * tremor - 0.016 * (i - 3.5) * (flick + shake),
      0,
      0.025 * flick + (0.004 + 0.012 * shake) * tremor
    )
  }
}

export function pied(w) {
  const m = new Model(w, 913, 450, 'Длиннохвостая сорока на ладони всадника')
  body(m)
  face(m)
  for (const d of [-1, 1]) {
    talons(m, d)
    wing(m, d)
  }
  tail(m)
  animateModel(m, pose, {
    trackMount: true,
    beast: {
      kind: 'bird',
      reach: 0,
      eye: 0,
      voice: ['crow', 9, 0.14, period, pitch],
      voiceCue: [period, cue],
      voiceJoint: 2,
      voicePoint: [0.348, 0.361, 0],
    },
  })
  const o = m.place(1, 0, 0, 0)
  o.position.set(0, 0, 0)
  return o
}
