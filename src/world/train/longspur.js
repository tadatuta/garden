import { cueSpeed } from '../events.js'
import { MathUtils } from 'three'
import { cuts } from '../../foley.js'
import { color, mix } from '../../paint.js'
import { Model } from '../art.js'
import { bind, assign, blink, drift, pivot, pulse, random } from '../rig.js'
import { rings, sweep, surfaceSampler } from '../sculpt.js'
import { alert, animateModel } from '../wildlife.js'

const ease = MathUtils.smoothstep
const period = 24.8,
  cue = 8.71,
  pitch = 1.49
const eye = 0.253,
  hinge = [0.146, 0.242, 0]
const umber = 0x473124,
  sienna = 0x89542e,
  sepia = 0x2c2119,
  charcoal = 0x191812

function body(m) {
  // The peach bib curves up to a narrow point between nape and cheek.
  const profile = [
    [0.001, -0.029, -0.027, 0.001],
    [0.011, -0.038, -0.006, 0.015],
    [0.025, -0.043, 0.014, 0.026],
    [0.044, -0.045, 0.04, 0.036],
    [0.067, -0.047, 0.064, 0.045],
    [0.093, -0.047, 0.089, 0.053],
    [0.117, -0.042, 0.109, 0.059],
    [0.143, -0.032, 0.125, 0.061],
    [0.166, -0.014, 0.134, 0.059],
    [0.186, 0.007, 0.137, 0.055],
    [0.201, 0.028, 0.135, 0.049],
    [0.212, 0.048, 0.133, 0.043],
    [0.219, 0.063, 0.137, 0.04],
    [0.228, 0.066, 0.151, 0.041],
    [0.24, 0.069, 0.158, 0.043],
    [0.253, 0.077, 0.16, 0.042],
    [0.266, 0.086, 0.157, 0.037],
    [0.277, 0.098, 0.15, 0.029],
    [0.284, 0.111, 0.14, 0.017],
    [0.287, 0.126, 0.128, 0.001],
  ]
  const g = rings(
    m,
    profile.length,
    m.world.cpu ? 24 : 40,
    (j, t) => {
      const [y, left, right, r] = profile[j]
      return [mix(left, right, 0.5 + 0.5 * Math.cos(t)), y, -r * Math.sin(t)]
    },
    (x, y, z, k) => {
      const fleck = random(k)
      const edge = x - 0.023 - 0.059 * ease(y, 0.053, 0.168) + 0.014 * ease(y, 0.161, 0.227)
      const breast = ease(edge + 0.006 * fleck, -0.05, 0.002)
      const down = color(0xd88956)
        .lerp(color(0xffd8b1), ease(y - 0.43 * x, 0.001, 0.117))
        .lerp(color(0xe39772), 0.42 * ease(x, 0.078, 0.128))
      const cap = ease(y + 0.18 * Math.abs(z) + fleck * 0.008, 0.213, 0.235)
      const cheek = ease(y, 0.22, 0.256) * (1 - ease(y, 0.251, 0.286))
      return color(sepia)
        .lerp(color(sienna), ease(y, 0.014, 0.17))
        .lerp(down, breast)
        .lerp(color(sepia).lerp(color(0x75462f), 0.67 * cheek), cap)
        .multiplyScalar(0.91 + 0.17 * fleck)
    }
  )
  bind(g, 1, 2, (x, y) => ease(y + 0.25 * x, 0.185, 0.251))
  return surfaceSampler(g, 0, 0.225)
}

function head(m) {
  const beak = [
    [0.137, 0.241, 0.018, 0.02],
    [0.153, 0.241, 0.015, 0.016],
    [0.163, 0.24, 0.012, 0.013],
    [0.179, 0.238, 0.008, 0.009],
    [0.192, 0.236, 0.005, 0.005],
    [0.197, 0.234, 0.0003, 0.0003],
  ]
  for (const d of [-1, 1]) {
    const start = m.shapes.length
    const rot = [-0.17 * d, 0.48 * d, 0]
    m.oval([0.136, eye, 0.037 * d], [0.0094, 0.0088, 0.0039], 0x8b6140, rot, 14)
    m.oval([0.137, eye, 0.038 * d], [0.008, 0.0074, 0.004], 0x160f0d, rot, 14)
    m.oval([0.138, eye + 0.0004, 0.039 * d], [0.0059, 0.0058, 0.0036], 0x070a09, rot, 12)
    m.luminous(m.oval([0.14, eye + 0.0028, 0.042 * d], [0.0017, 0.00155, 0.0013], 0xffebc7, rot, 8))
    assign(m, start, 3)
    const upper = d > 0
    const jaw = rings(
      m,
      beak.length,
      12,
      (i, t) => {
        const [x, y, h, r] = beak[i]
        const v = Math.cos(t)
        return [
          upper ? x : x - 0.001,
          y + h * v * (v * d < 0 ? 0.005 : upper ? 1 : 0.73),
          r * Math.sin(t),
        ]
      },
      (x, y, z, i) =>
        color(i % 6 === 3 ? charcoal : upper ? 0x49372a : 0x73583e).lerp(
          color(0xa78959),
          upper && i % 12 === 0 ? 0.55 : 0.01
        )
    )
    bind(jaw, upper ? 2 : 4)
    bind(
      m.oval(
        [0.162, 0.246, 0.012 * d],
        [0.0036, 0.00145, 0.00115],
        charcoal,
        [-0.4 * d, 0.31 * d, -0.16],
        8
      ),
      2
    )
  }
}

function wing(m, d, surface) {
  // The trailing edge of the shoulder bends around the breast. Each
  // row of coverts overlaps the next, leaving the dark primaries exposed.
  const border = [
    [-0.019, -0.07, -0.065],
    [0.011, -0.065, -0.028],
    [0.045, -0.059, 0.009],
    [0.075, -0.052, 0.034],
    [0.103, -0.045, 0.048],
    [0.14, -0.032, 0.055],
    [0.167, -0.012, 0.06],
    [0.191, 0.011, 0.065],
    [0.207, 0.035, 0.065],
    [0.218, 0.057, 0.06],
  ]
  const first = m.shapes.length
  for (const layer of [0, 1, 2]) {
    const count = layer === 2 ? 6 : 8
    for (let i = 0; i < count; i++) {
      const u = (i + 0.5) / count
      const arch = Math.sin(Math.PI * u)
      const end =
        [-0.02 + 0.062 * u * u, 0.076 + 0.015 * u, 0.132 + 0.018 * u][layer] + 0.006 * random(i, layer)
      const top = [0.176, 0.201, 0.217][layer]
      const stations = []
      for (const [f, width] of [
        [0, 0.01],
        [0.06, 0.78],
        [0.17, 1],
        [0.31, 1],
        [0.47, 1],
        [0.65, 0.98],
        [0.8, 0.91],
        [0.93, 0.64],
        [1, 0.01],
      ]) {
        const y = mix(top, end, f)
        const j = border.findIndex((p) => p[0] >= y)
        const [by, bl, br] = border[j - 1],
          [ty, tl, tr] = border[j]
        const a = (y - by) / (ty - by)
        const left = mix(bl, tl, a),
          right = mix(br, tr, a)
        const x = mix(left, right, u)
        const depth = surface(x, y, 0)
        const fold = 0.02 + 0.018 * arch + 0.009 * ease(y, 0.025, 0.096)
        const z =
          Math.max(depth, fold * (1 - ease(y, 0.135, 0.22))) * (0.85 + 0.15 * ease(y, 0, 0.066)) +
          (0.0034 * layer + 0.001) * Math.sin(Math.PI * f)
        const w = width * (0.0028 + (0.81 * (right - left)) / count)
        stations.push([x, y, z * d, w, 0.0002 + width * (layer === 0 ? 0.0063 : 0.0047)])
      }
      sweep(
        m,
        stations,
        (x, y, z, k) => {
          const shaft = k % 4 === 0
          const shadow = k % 4 === 2
          return color(charcoal)
            .lerp(color(umber), ease(y, 0.005, 0.09))
            .lerp(color(sienna), ease(y, 0.069, 0.155) * (0.77 + 0.22 * random(i, layer)))
            .lerp(color(0xc08c52), shaft ? 0.13 + 0.1 * random(i) : 0.015)
            .multiplyScalar(shadow ? 0.77 : 0.88 + 0.17 * random(i, k))
        },
        8
      )
    }
  }
  assign(m, first, d < 0 ? 5 : 6)
}

function train(m) {
  const start = m.shapes.length
  // Narrow, graduated rectrices. The central pair run past the branch.
  for (let i = 0; i < 8; i++) {
    const u = (i - 3.5) / 3.5
    const fan = u * u - 1 / 49
    sweep(
      m,
      [
        [-0.022, 0.072, 0.017 * u, 0.014, 0.009],
        [-0.033, 0.037, 0.023 * u, 0.019, 0.01],
        [-0.052, 0.002, 0.024 * u, 0.017, 0.008],
        [-0.071, -0.039, 0.022 * u, 0.014, 0.006],
        [-0.1, -0.096, 0.019 * u, 0.011, 0.005],
        [-0.129 + 0.018 * fan, -0.152 + 0.042 * fan, 0.017 * u, 0.009, 0.005],
        [-0.162 + 0.038 * fan, -0.216 + 0.079 * fan, 0.015 * u, 0.007, 0.0045],
        [-0.206 + 0.065 * fan, -0.29 + 0.127 * fan, 0.012 * u, 0.005, 0.0037],
        [-0.215 + 0.068 * fan, -0.305 + 0.132 * fan, 0.011 * u, 0.0002],
      ],
      (x, y, z, k) =>
        color(charcoal).lerp(
          color(0x735139),
          0.06 + 0.16 * random(i) + 0.12 * (k % 4 === 0) + 0.18 * ease(y, -0.02, 0.068)
        ),
      8
    )
  }
  assign(m, start, 7)
}

function grip(m, d) {
  const z = 0.014 * d
  const leg = sweep(
    m,
    [
      [0, 0.002, z, 0.004],
      [-0.006, 0.014, z, 0.0032],
      [-0.007, 0.02, z, 0.0043],
      [-0.004, 0.026, z, 0.004],
      [0.002, 0.039, z, 0.009],
      [0.012, 0.061, z, 0.014],
    ],
    (x, y, z, i) => color(i % 4 ? 0x665038 : 0xa17d55).lerp(color(0xe09c68), ease(y, 0.02, 0.052)),
    8
  )
  bind(leg, 0, 1, (x, y) => ease(y, 0.008, 0.054))
  for (const [side, spread, angle] of [
    [-1, 0.001, 2.24],
    [1, -0.008, 1.68],
    [1, 0, 2.06],
    [1, 0.008, 1.83],
  ]) {
    const toe = [
      [0, 0.0039],
      [0.31, 0.0032],
      [0.53, 0.0036],
      [0.71, 0.0027],
      [0.78, 0.0028],
      [0.9, 0.0015],
      [1, 0.0002],
    ]
    sweep(
      m,
      toe.map(([u, r]) => {
        const a = angle * u
        const radius = 0.018 + r * 0.85 + 0.001 * Math.sin(Math.PI * u)
        return [side * radius * Math.sin(a), radius * Math.cos(a) - 0.018, z + spread * d * u, r]
      }),
      (x, y, z, k) => color(k >= 32 ? charcoal : k % 4 ? 0x6d5136 : 0xac8254),
      8
    )
  }
}

function pose(a, t, visitor) {
  const { b, id, phase } = a
  const u = t % period,
    free = ease(Math.min(u, period - u), 0, 0.68)
  const rate = pitch * cueSpeed(id, Math.floor(t / period))
  const frame = (u - cue) * 20 * rate,
    i = Math.floor(frame),
    env = cuts.warble[2]
  const call = mix(env[i] ?? 0, env[i + 1] ?? 0, frame - i)
  const watch = pulse(u, 6.15, 6.48, 7.37, 8.22)
  const sing = pulse(u, 8.31, cue, 10.55, 11.01)
  const listen = pulse(u, 11.22, 11.49, 12.69, 13.31)
  const turn =
    (drift(t, id, 3, 1.37, 0.171) * 0.42 + (visitor ? alert(a, t, visitor) : 0)) *
    free *
    (1 - 0.79 * sing) *
    (1 - watch) *
    (1 - listen)
  const cock = drift(t, id, 8, 1.61, 0.16) * free
  const breath = 0.0025 * free * Math.sin(5.07 * t + phase)
  pivot(b[1], b[0], [0, 0.039, 0], 0, 0.1 * turn, -0.073 * watch + 0.053 * sing, 0, breath)
  pivot(
    b[2],
    b[1],
    [0.104, 0.225, 0],
    0.137 * cock - 0.18 * listen,
    0.84 * turn + 0.48 * watch - 0.22 * listen,
    0.12 * cock - 0.49 * watch + 0.328 * sing + 0.056 * call - 0.149 * listen,
    0,
    0.0024 * call
  )
  const shut = 0.95 * blink(t, id) * free
  b[3]
    .makeScale(1, 1 - shut, 1)
    .setPosition(0, eye * shut, 0)
    .premultiply(b[2])
  pivot(b[4], b[2], hinge, 0, 0, -0.44 * call)
  const flick = pulse(u, 13.59, 13.81, 14.02, 14.63)
  pivot(
    b[7],
    b[1],
    [-0.034, 0.049, 0],
    0.075 * turn,
    0,
    0.11 * watch - 0.172 * flick + 0.058 * listen + 3 * breath
  )
  for (const d of [-1, 1]) {
    const ruffle = flick * (0.69 + 0.28 * Math.sin(19 * u + 0.7 * d)) + 0.16 * sing
    pivot(
      b[d < 0 ? 5 : 6],
      b[1],
      [0.038, 0.17, 0.034 * d],
      -d * (0.136 * ruffle + 1.8 * breath),
      0,
      -0.065 * ruffle
    )
  }
}

export function longspur(w) {
  const m = new Model(w, 978, 331, 'Длиннохвостая птица с розоватой грудкой')
  const surface = body(m)
  head(m)
  train(m)
  for (const d of [-1, 1]) {
    grip(m, d)
    wing(m, d, surface)
  }
  animateModel(m, pose, {
    additional: true,
    trackMount: true,
    beast: {
      kind: 'bird',
      eye: 0,
      reach: 0,
      voice: ['warble', 8.9, 0.093, period, pitch],
      voiceCue: [period, cue],
      voicePoint: [0.178, 0.238, 0],
      voiceJoint: 2,
    },
  })
  const o = m.place(1, 0, 0, 0)
  o.position.set(0, 0, 0)
  return o
}
