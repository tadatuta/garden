import { cueSpeed } from '../events.js'
import { MathUtils } from 'three'
import { cuts } from '../../foley.js'
import { color, mix } from '../../paint.js'
import { Model } from '../art.js'
import { assign, bind, blink, drift, pivot, pulse, random } from '../rig.js'
import { rings, sweep } from '../sculpt.js'
import { alert, animateModel } from '../wildlife.js'

const ease = MathUtils.smoothstep
const ink = 0x09151a,
  midnight = 0x0a2b3c,
  blue = 0x16557b,
  teal = 0x50a5b4,
  pearl = 0xadd6d1,
  cream = 0xfff9d9
const period = 26.4,
  cue = 17.59,
  pitch = 1.22
const eye = 0.355
const hinge = [0.22, 0.329, 0]

function body(m) {
  // The nape runs straight into the mantle. On the underside the short
  // throat steps out over the steep, pale breast.
  const rows = [
    [-0.16, 0.088, 0.09, 0.001],
    [-0.128, 0.095, 0.162, 0.028],
    [-0.094, 0.114, 0.228, 0.049],
    [-0.063, 0.131, 0.269, 0.066],
    [-0.025, 0.146, 0.301, 0.077],
    [0.016, 0.158, 0.325, 0.086],
    [0.044, 0.172, 0.338, 0.09],
    [0.072, 0.199, 0.348, 0.088],
    [0.099, 0.228, 0.364, 0.078],
    [0.121, 0.256, 0.379, 0.068],
    [0.133, 0.289, 0.385, 0.06],
    [0.154, 0.307, 0.39, 0.056],
    [0.177, 0.317, 0.389, 0.054],
    [0.194, 0.32, 0.385, 0.049],
    [0.211, 0.321, 0.377, 0.039],
    [0.222, 0.322, 0.363, 0.028],
    [0.231, 0.324, 0.344, 0.013],
    [0.233, 0.33, 0.333, 0.001],
  ]
  const g = rings(
    m,
    rows.length,
    m.world.cpu ? 20 : 36,
    (j, a) => {
      const [x, bottom, top, r] = rows[j]
      return [x, mix(bottom, top, 0.5 + 0.5 * Math.cos(a)), r * Math.sin(a)]
    },
    (x, y, z, k) => {
      const barb = 0.005 * Math.sin(268 * z + 46 * x)
      const down = color(0x829a97).lerp(color(pearl), ease(y, 0.132, 0.265))
      const back = color(blue).lerp(color(midnight), ease(y + barb, 0.294, 0.348))
      return down
        .lerp(back, ease(y - 0.34 * x - 0.91 * Math.min(0, x) + barb, 0.235, 0.273))
        .lerp(color(midnight), ease(x, 0.124, 0.18))
        .multiplyScalar(0.88 + 0.2 * random(k))
    }
  )
  bind(g, 1, 2, (x, y) => ease(x + 0.53 * y, 0.195, 0.319))
}

function face(m) {
  for (const d of [-1, 1]) {
    const j = m.shapes.length
    const rot = [-0.1 * d, 0.365 * d, 0]
    m.oval([0.194, eye, 0.048 * d], [0.012, 0.011, 0.0035], ink, rot, 14)
    m.oval([0.195, eye, 0.049 * d], [0.009, 0.009, 0.003], 0x5d5c40, rot, 14)
    m.oval([0.196, eye, 0.0495 * d], [0.0074, 0.0075, 0.0035], 0x02090e, rot, 14)
    m.luminous(m.oval([0.199, eye + 0.003, 0.051 * d], [0.002, 0.002, 0.0016], cream, rot, 8))
    assign(m, j, 3)
    const upper = d > 0
    const edge = [
      [0.207, 0.33, 0.01, 0.021],
      [0.229, 0.329, 0.015, 0.018],
      [0.252, 0.329, 0.012, 0.013],
      [0.278, 0.329, 0.01, 0.009],
      [0.298, 0.327, 0.006, 0.005],
      [0.307, 0.323, 0.004, 0.003],
      [0.31, 0.318, 0.0003, 0.0003],
    ]
    const jaw = rings(
      m,
      edge.length,
      12,
      (i, a) => {
        const [x, y, h, r] = edge[i]
        const v = Math.cos(a)
        return [
          x - (upper ? 0 : 0.01),
          y + 0.00035 * d + h * v * (v * d < 0 ? 0.012 : upper ? 1 : 0.62),
          r * Math.sin(a),
        ]
      },
      (x, y, z, k) => color(k % 6 === 3 ? 0x55352e : ink).lerp(color(0x53676b), k % 6 === 0 ? 0.83 : 0.08)
    )
    bind(jaw, upper ? 2 : 4)
    bind(
      m.oval([0.242, 0.335, 0.013 * d], [0.005, 0.0016, 0.0013], 0x02080b, [-0.42 * d, 0.22 * d, 0], 8),
      2
    )
  }
}

function foot(m, d) {
  const z = d * 0.022,
    x = d * 0.005
  const leg = sweep(
    m,
    [
      [x, 0.002, z, 0.004],
      [x, 0.014, z, 0.004],
      [x - 0.007, 0.085, 0.026 * d, 0.0031],
      [x - 0.008, 0.096, 0.027 * d, 0.005],
      [x - 0.007, 0.106, 0.029 * d, 0.0038],
      [x + 0.006, 0.151, 0.032 * d, 0.005],
      [x + 0.01, 0.163, 0.033 * d, 0.012],
      [x + 0.015, 0.191, 0.035 * d, 0.017],
    ],
    (x, y, z, i) => color(i % 4 ? 0x958058 : 0xd6b977).lerp(color(0x89a5a1), ease(y, 0.146, 0.164)),
    8
  )
  bind(leg, 0, 1, (x, y) => ease(y, 0.079, 0.169))
  for (const [dx, dz] of [
    [-0.036, 0.008],
    [0.041, -0.013],
    [0.052, 0.002],
    [0.04, 0.017],
  ]) {
    const pads = [0.004, 0.003, 0.0035, 0.0026, 0.003, 0.0018, 0.0002]
    rings(
      m,
      pads.length,
      8,
      (j, a) => {
        const t = j / (pads.length - 1)
        const r = pads[j],
          s = (r * Math.sin(a)) / Math.hypot(dx, dz)
        const px = x + t * dx - s * dz * d,
          pz = z + t * dz * d + s * dx
        const y = -2.66 * (px * px + pz * pz) - 0.005 * ease(t, 0.73, 1)
        return [px, y + r * (1 + Math.cos(a)), pz]
      },
      (x, y, z, i) => color(i >= 40 ? 0x503824 : i % 4 ? 0xab8953 : 0xe1bc78)
    )
  }
}

function tail(m) {
  // Two narrow dark groups extend beyond the pointed blue primaries.
  const first = m.shapes.length
  for (let i = -3; i <= 3; i++) {
    const u = i / 3,
      outer = Math.abs(i) >= 2
    const x = outer ? -0.394 + 0.017 * u * u : -0.4298 + 0.095 * u * u
    const y = outer ? -0.0578 + 0.012 * u * u : 0.009 + 0.014 * u * u
    sweep(
      m,
      [
        [-0.082, 0.145, 0.015 * u, 0.014, 0.013],
        [-0.137, 0.115, 0.022 * u, 0.012, 0.015],
        [-0.19, outer ? 0.079 : 0.093, 0.031 * u, 0.008, 0.015],
        [
          mix(-0.19, x, 0.66),
          mix(outer ? 0.079 : 0.093, y, 0.66),
          0.041 * u,
          outer ? 0.006 : 0.01,
          0.014,
        ],
        [x + 0.014, y + (outer ? 0.011 : 0.005), 0.044 * u, 0.006, 0.01],
        [x, y, 0.045 * u, 0.0005],
      ],
      (x, y, z, k) =>
        color(ink)
          .lerp(color(midnight), k % 4 === 2 ? 0.97 : 0.32)
          .lerp(color(blue), 1 - ease(-x, 0.089, 0.185)),
      8
    )
  }
  assign(m, first, 7)
}

function wing(m, d) {
  const joint = d < 0 ? 5 : 6
  const first = m.shapes.length
  // Stagger the dark flights, leaving the blue lower edges visible.
  for (let i = 0; i <= 7; i++) {
    const u = i / 7
    const x = -0.181 + 0.046 * u * u,
      y = 0.107 - 0.062 * Math.sin(2.15 * u)
    const z = 0.034 + 0.047 * Math.sin(1.46 * u) - 0.013 * u ** 7
    const g = sweep(
      m,
      [
        [0.057, 0.305 - 0.041 * u, 0.051 * d, 0.009, 0.006],
        [-0.009 + 0.061 * u, 0.289 - 0.066 * u, z * d, 0.022, 0.013],
        [-0.073 + 0.061 * u, 0.237 - 0.061 * u, z * d, 0.019, 0.013],
        [-0.117 + 0.043 * u, 0.164 - 0.043 * u, z * 0.86 * d, 0.015, 0.009],
        [x + 0.017, y + 0.018, z * 0.54 * d, 0.009, 0.006],
        [x, y, z * 0.43 * d, 0.0003],
      ],
      (x, y, z, k) =>
        color(midnight)
          .lerp(color(blue), u * 0.7 + 0.21 * random(i, k))
          .lerp(color(teal), k % 8 === 2 ? 0.48 : 0.02),
      8
    )
    bind(g, joint, joint + 3, (x) => ease(-x, 0.02, 0.126))
  }
  // Rounded upper coverts fringe the mantle with a thin line of turquoise.
  for (let i = 0; i <= 6; i++) {
    const u = i / 6
    const z = 0.027 + 0.065 * Math.sin(1.45 * u)
    const x = -0.122 + 0.077 * u * u,
      y = 0.157 - 0.012 * u
    sweep(
      m,
      [
        [0.086, 0.326 - 0.054 * u, 0.047 * d, 0.004],
        [0.04 + 0.029 * u, 0.321 - 0.057 * u, z * 0.86 * d, 0.015, 0.009],
        [-0.018 + 0.048 * u, 0.299 - 0.064 * u, z * d, 0.018, 0.011],
        [-0.074 + 0.059 * u, 0.247 - 0.051 * u, z * 0.99 * d, 0.018, 0.011],
        [x + 0.011, y + 0.013, z * 0.79 * d, 0.012, 0.006],
        [x, y, z * 0.72 * d, 0.0006],
      ],
      (x, y, z, k) => {
        const ridge = k % 8 === 0 || k % 8 === 4
        return color(midnight)
          .lerp(color(blue), 0.24 + 0.44 * u + 0.18 * random(k, i))
          .lerp(color(teal), i === 0 ? 0.56 : ridge ? 0.26 : 0.04)
      },
      8
    )
  }
  // A short fan of pale barbs runs down from the bend of the wing.
  for (let i = 0; i <= 5; i++) {
    const u = i / 5
    const x = 0.055 - 0.087 * u,
      y = 0.202 - 0.042 * Math.sin(2.22 * u)
    const z = 0.05674 + 0.044 * Math.sin(1.76 * u)
    sweep(
      m,
      [
        [0.133 - 0.06 * u, 0.303 + 0.015 * u, 0.048 * d, 0.004],
        [0.12 - 0.056 * u, 0.282 + 0.013 * u, z * 0.95 * d, 0.012, 0.009],
        [0.102 - 0.066 * u, 0.252 + 0.004 * u, (z + 0.005) * d, 0.013, 0.008],
        [x + 0.017, y + 0.021, z * d, 0.011, 0.008],
        [x, y, z * 0.8 * d, 0.0003],
      ],
      (x, y, z, k) => {
        const rib = k % 4 === 0
        return color(teal)
          .lerp(color(pearl), 0.24 + 0.38 * random(i, k))
          .lerp(color(cream), pulse(y, 0.217, 0.242, 0.283, 0.297) * (rib ? 0.93 : 0.61))
          .lerp(color(blue), ease(y, 0.266, 0.302))
      },
      8
    )
  }
  assign(m, first, joint)
}

function pose(a, t, visitor) {
  const { b, id, phase } = a,
    u = t % period
  const rate = pitch * cueSpeed(id, Math.floor(t / period))
  const frame = (u - cue) * 20 * rate,
    i = Math.floor(frame),
    env = cuts.warble[2]
  const call = mix(env[i] ?? 0, env[i + 1] ?? 0, frame - i)
  const song = pulse(u, cue - 0.47, cue, 19.94, 20.49)
  const free = ease(Math.min(u, period - u), 0, 0.79)
  const breath = 0.0036 * Math.sin(4.51 * t + phase) * free
  const watch = pulse(u, 6.72, 7.01, 7.83, 8.24)
  const turn =
    free * (0.47 * drift(t, id, 3, 1.71, 0.134) + (visitor ? alert(a, t, visitor) : 0)) * (1 - 0.8 * song)
  const cock = drift(t, id, 7, 1.25, 0.121) * free
  pivot(b[1], b[0], [0, 0.15, 0], 0, 0.104 * turn, 0.058 * song - 0.066 * watch, 0, breath + 0.004 * song)
  pivot(
    b[2],
    b[1],
    [0.144, 0.326, 0],
    0.14 * cock,
    0.79 * turn,
    0.108 * cock + 0.217 * song + 0.055 * call - 0.42 * watch,
    0,
    0.005 * call
  )
  const shut = 0.96 * blink(t, id) * free
  b[3]
    .makeScale(1, 1 - shut, 1)
    .setPosition(0.001 * cock, eye * shut, 0)
    .premultiply(b[2])
  pivot(b[4], b[2], hinge, 0, 0, -0.46 * call)
  const twitch = pulse(u, 10.58, 10.83, 10.96, 11.32) + pulse(u, 22.1, 22.38, 22.5, 22.79)
  pivot(b[7], b[1], [-0.108, 0.13, 0], 0, -0.14 * turn, -0.158 * twitch + 3 * breath - 0.048 * song)
  for (const d of [-1, 1]) {
    const root = d < 0 ? 5 : 6
    const s = u + d * 0.042
    const shake = pulse(s, 10.31, 10.72, 11.46, 12.31)
    const lift = shake * (0.62 + 0.33 * Math.sin(s * 16.7))
    pivot(
      b[root],
      b[1],
      [0.075, 0.289, 0.06 * d],
      -d * 0.398 * lift,
      d * (0.403 * lift + breath),
      -0.23 * lift
    )
    pivot(b[root + 3], b[root], [-0.038, 0.236, 0.068 * d], 0, d * 0.188 * shake, -0.157 * shake)
  }
}

export function lapisBird(w) {
  const m = new Model(w, 913, 450, 'Синяя птица на макушке всадника')
  body(m)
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
      voice: ['warble', 9, 0.094, period, pitch],
      voiceCue: [period, cue],
      voiceJoint: 2,
      voicePoint: [0.272, 0.329, 0],
    },
  })
  const o = m.place(1, 0, 0, 0)
  // Only the two narrow shanks blend from the planted toes to the breast.
  // At medium detail the simplifier otherwise leaves the toes floating.
  o.geometry.userData.keepMidJointPair = [0, 1]
  o.position.set(0, 0, 0)
  return o
}
