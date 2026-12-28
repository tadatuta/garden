import { cueSpeed } from '../events.js'
import { MathUtils } from 'three'
import { color, mix } from '../../paint.js'
import { Model } from '../art.js'
import { assign, bind, chain, drift, pivot, pulse, random } from '../rig.js'
import { rings, surfaceSampler, sweep } from '../sculpt.js'
import { animateModel } from '../wildlife.js'

const sides = [-1, 1]
const pearl = color(0xfff5d8)
const silver = color(0x9ba5a2)
const slate = color(0x383f43)
const ink = color(0x161816)
const smooth = MathUtils.smoothstep
const eyeX = -0.418,
  eyeY = 0.339
const shoulder = [-0.192, 0.219, 0]

// The high forehead and the jaw have different slopes. The dorsal ridge
// catches a cold light which runs out just behind the wing sockets.
function fish(m) {
  const n = m.world.cpu ? 20 : 36
  const rows = [
    // Snout to tail, top, underside, half breadth.
    [-0.628, 0.561, 0.544, 0.006],
    [-0.616, 0.567, 0.502, 0.037],
    [-0.599, 0.562, 0.449, 0.062],
    [-0.568, 0.549, 0.374, 0.087],
    [-0.536, 0.531, 0.308, 0.111],
    [-0.497, 0.517, 0.237, 0.137],
    [-0.458, 0.504, 0.158, 0.155],
    [-0.415, 0.495, 0.087, 0.17],
    [-0.373, 0.493, 0.04, 0.18],
    [-0.318, 0.471, -0.005, 0.189],
    [-0.256, 0.43, -0.055, 0.201],
    [-0.182, 0.369, -0.111, 0.205],
    [-0.105, 0.302, -0.145, 0.202],
    [-0.023, 0.24, -0.167, 0.195],
    [0.054, 0.191, -0.178, 0.182],
    [0.155, 0.13, -0.19, 0.161],
    [0.251, 0.065, -0.194, 0.137],
    [0.36, 0.005, -0.193, 0.111],
    [0.485, -0.046, -0.189, 0.084],
    [0.593, -0.073, -0.185, 0.071],
    [0.72, -0.093, -0.176, 0.05],
    [0.815, -0.106, -0.168, 0.038],
    [0.898, -0.115, -0.162, 0.03],
    [0.967, -0.129, -0.145, 0.004],
  ]
  const flank = rings(
    m,
    rows.length,
    n,
    (j, a) => {
      const [x, top, bottom, width] = rows[j]
      return [x, mix(bottom, top, 0.5 + 0.5 * Math.cos(a)), width * Math.sin(a)]
    },
    (x, y, z, i) => {
      const crest = y + 0.51 * Math.min(x, 0.021) - 0.29 * Math.abs(z)
      const streak = 0.022 * Math.sin(84 * crest + 13 * z + 0.85 * Math.sin(31 * x))
      return ink
        .clone()
        .lerp(slate, smooth(y + 0.12 * x, -0.022, 0.25))
        .lerp(silver, smooth(crest + streak, 0.116, 0.281))
        .lerp(pearl, 0.81 * smooth(-x + 0.7 * y, 0.83, 1.01))
        .multiplyScalar(0.905 + 0.17 * random(i, 79))
    }
  )
  chain(flank, n, [1, 4, 5], [13 / 23, 18 / 23, 21 / 23])
  const side = surfaceSampler(flank, -0.013, 0.57)
  for (const d of sides) {
    const p = (x, y, r = 0) => [x, y, d * (side(x, y, 0) + r)]
    // Fine lip, luminous broken stroke over the eye, and dark gill cleft.
    m.curl(
      [[-0.628, 0.545, 0], p(-0.613, 0.511), p(-0.59, 0.471), p(-0.559, 0.447)],
      [0.003, 0.005, 0.004, 0.001],
      0x322c25,
      12,
      6
    )
    m.curl(
      [p(-0.586, 0.528), p(-0.528, 0.474), p(-0.452, 0.426), p(-0.394, 0.408), p(-0.352, 0.371)],
      [0.002, 0.005, 0.009, 0.007, 0.001],
      0xdad8cb,
      16,
      7
    )
    const cleft = [
      p(-0.297, 0.198),
      p(-0.278, 0.123),
      p(-0.282, 0.064),
      p(-0.314, 0.032),
      p(-0.36, 0.045),
    ]
    m.curl(cleft, [0.001, 0.008, 0.01, 0.007, 0.001], 0x100f0c, 15, 7)
    // The gill cover lifts from its rear edge. The front stays
    // flush against the cheek even at the widest intake.
    const cover = rings(
      m,
      10,
      12,
      (j, a) => {
        const t = j / 9,
          f = Math.sin(t * Math.PI)
        const y = 0.038 + 0.15 * t
        const w = 0.013 + 0.035 * f
        const x = -0.32 + 0.023 * t - 0.014 * f + d * w * Math.cos(a)
        return p(x, y, 0.009 * f * Math.sin(a) - 0.001)
      },
      (x, y, z, i) => ink.clone().lerp(slate, 0.17 + 0.64 * smooth(y, 0.035, 0.19) + 0.17 * random(i, 87))
    )
    const open = (x, y) => smooth(x, -0.36, -0.3) * (1 - smooth(y, 0.055, 0.181))
    bind(cover, 1, d < 0 ? 9 : 10, open)
    const lip = m.curl(
      cleft.map(([x, y]) => p(x - 0.008, y + 0.004)),
      [0.001, 0.005, 0.008, 0.005, 0.001],
      0x4d5149,
      14,
      7
    )
    bind(lip, 1, d < 0 ? 9 : 10, open)
    // One light sits in the near-black, lidless eye.
    const z = side(eyeX, eyeY, 0.166)
    const at = (x, y, h) => [eyeX + x, eyeY + y, d * (z + h)]
    const tilt = [-0.123 * d, -0.43 * d, 0.15]
    m.oval(at(0, 0, -0.006), [0.055, 0.061, 0.018], 0x4c4c40, tilt, 22)
    m.oval(at(-0.001, 0, 0.003), [0.053, 0.058, 0.021], 0x171916, tilt, 22)
    m.oval(at(-0.003, 0.001, 0.01), [0.046, 0.05, 0.021], 0x060708, tilt, 22)
    m.oval(at(0.004, 0.012, 0.032), [0.009, 0.007, 0.004], 0xfffbe8, tilt, 11)
    // Fragments of silver and old gold around the operculum.
    for (let i = 0; i < (m.world.cpu ? 9 : 20); i++) {
      const x = -0.293 + 0.238 * random(i, 31)
      const y = 0.141 - 0.42 * (x + 0.21) + 0.126 * (random(i, 54) - 0.5)
      const length = 0.003 + 0.009 * random(i, 62)
      sweep(
        m,
        [
          [...p(x - length, y + 0.42 * length), 0.0004],
          [...p(x, y), 0.003],
          [...p(x + length, y - 0.42 * length), 0.0003],
        ],
        i % 4 ? 0x646559 : 0xc6ad71,
        4
      )
    }
  }
}

// The lobes fork in depth as well as in height. This lets the lower lobe
// turn down towards the viewer without hitting the shallow pond floor.
function tail(m) {
  const start = m.shapes.length
  const n = m.world.cpu ? 12 : 22
  for (const d of sides) {
    const fin = (u, k) => {
      const fork = d > 0 ? 0.168 : -0.142
      const s = u * u * k
      return [
        0.823 + u * (0.292 + fork * k),
        -0.138 + d * (0.026 * k + 0.049 * s) + (d > 0 ? 0.026 * k * u ** 5 : 0),
        -d * (0.023 * k + 0.136 * s),
      ]
    }
    rings(
      m,
      8,
      n,
      (i, a) => {
        const u = i / 7
        const [x, y, z] = fin(u, 0.5 - 0.5 * Math.cos(a))
        const thickness = (0.022 - 0.021 * u) * Math.sin(a)
        return [x, y - d * thickness, z - 0.42 * d * thickness]
      },
      (x, y, z, i) => ink.clone().lerp(slate, 0.23 + 0.53 * random(i, 37))
    )
    for (let i = 1; i <= 5; i++) {
      const points = [0, 0.25, 0.5, 0.75, 1].map((u) => fin(u, i / 5))
      m.curl(points, [0.006, 0.009, 0.007, 0.004, 0.001], i % 2 ? 0x41433d : 0x202622, 10, 5)
    }
  }
  for (const g of m.shapes.slice(start)) bind(g, 5, 6, (x) => smooth(x, 0.886, 1.121))
}

// Each row runs from the bright leading edge to the dark trailing edge.
// The near wing reaches out across the picture, the far one climbs almost
// vertically. The pale edges follow the taper into free quill tips.
function wing(m, d) {
  const start = m.shapes.length
  const low = m.world.cpu
  const near = d > 0
  const rows = near
    ? [
        [-0.223, 0.232, -0.113, 0.141, 0.147],
        [-0.145, 0.275, 0.014, 0.171, 0.298],
        [-0.071, 0.398, 0.141, 0.224, 0.42],
        [-0.017, 0.544, 0.205, 0.313, 0.534],
        [0.106, 0.68, 0.286, 0.41, 0.653],
        [0.246, 0.74, 0.355, 0.535, 0.773],
        [0.408, 0.763, 0.479, 0.678, 0.881],
        [0.594, 0.748, 0.602, 0.726, 0.964],
        [0.755, 0.723, 0.752, 0.709, 1.012],
        [0.839, 0.689, 0.839, 0.688, 1.048],
      ]
    : [
        [-0.218, 0.252, -0.113, 0.152, 0.134],
        [-0.198, 0.394, -0.007, 0.263, 0.247],
        [-0.219, 0.536, -0.014, 0.427, 0.398],
        [-0.227, 0.718, -0.02, 0.589, 0.515],
        [-0.195, 0.906, -0.026, 0.775, 0.628],
        [-0.149, 1.057, -0.062, 0.972, 0.723],
        [-0.083, 1.173, -0.033, 1.117, 0.796],
        [-0.003, 1.256, 0.019, 1.235, 0.85],
        [0.077, 1.295, 0.079, 1.288, 0.891],
        [0.154, 1.308, 0.154, 1.307, 0.92],
      ]
  const root = [shoulder[0], shoulder[1], d * 0.152]
  const section = (s, k, h = 0) => {
    const f = 9 * MathUtils.clamp(s, 0, 1)
    const i = Math.min(8, Math.floor(f))
    const q = (j) => mix(rows[i][j], rows[i + 1][j], f - i)
    const x = mix(q(0), q(2), k),
      y = mix(q(1), q(3), k)
    return [x - 0.28 * d * h, y - 0.52 * d * h, d * q(4) + 0.81 * h]
  }
  const n = low ? 10 : 18
  rings(
    m,
    19,
    n,
    (i, a) => {
      const s = i / 18
      const h = (near ? 0.044 : 0.034) * (1 - s) ** 1.63 * Math.sin(a)
      return section(s, 0.42 - 0.42 * Math.cos(a), h)
    },
    (x, y, z, i) => {
      const k = 0.5 - 0.5 * Math.cos((2 * Math.PI * (i % n)) / n)
      return slate
        .clone()
        .lerp(silver, 0.75 - 0.56 * k)
        .lerp(pearl, 0.72 * smooth(1 - k, 0.62, 0.99))
        .multiplyScalar(0.88 + 0.19 * random(i, 52))
    }
  )
  // Overlap two ranks of tapered vanes on each side of the wing.
  for (const cover of [false, true]) {
    const count = cover ? 7 : 11
    for (let j = 0; j < count; j++) {
      const end = (cover ? 0.085 : 0.077) + j * (cover ? 0.069 : 0.056)
      const length = cover ? 0.583 : near ? 0.876 - 0.114 * smooth(end, 0.51, 0.65) : 0.81
      const width = cover ? 0.061 : 0.046
      const gain = (near ? 1 : 0.81) * (0.91 + 0.16 * random(j, cover ? 53 : 54))
      const col = cover ? silver : slate
      const steps = low ? 6 : 9
      const sides = low ? 6 : 10
      rings(
        m,
        steps,
        sides,
        (i, a) => {
          const t = i / (steps - 1)
          const spread = 0.36 + 0.64 * t
          const vane = 0.043 + 0.957 * Math.sin(Math.PI * t) ** 0.333
          const s = spread * (end + width * vane * Math.cos(a))
          const k = 0.147 + length * (1 - (1 - t) ** 1.32)
          const depth = (0.049 * (1 - s) ** 1.35 + 0.016 * (cover ? 1 : 0)) * (1 - 0.634 * t)
          return section(s, k, depth + 0.017 * vane * Math.sin(a))
        },
        (x, y, z, i) => {
          const t = Math.floor(i / sides) / (steps - 1)
          const mid = Math.sin((2 * Math.PI * (i % sides)) / sides) ** 2
          return col
            .clone()
            .lerp(ink, 0.43 * t)
            .lerp(pearl, (cover ? 0.37 : 0.22) * mid)
            .multiplyScalar(gain * (0.82 + 0.19 * random(i, j)))
        }
      )
    }
  }
  const edge = rows.map((_, j) => section(j / 9, 0))
  const quill = near
    ? [
        [0.944, 0.645, 1.084],
        [1.039, 0.581, 1.112],
      ]
    : [
        [0.214, 1.335, -0.945],
        [0.275, 1.342, -0.961],
      ]
  m.curl(
    [...edge, ...quill],
    [0.004, 0.009, 0.013, 0.015, 0.013, 0.01, 0.008, 0.006, 0.004, 0.003, 0.0018, 0.0004],
    0xf1e8d4,
    low ? 25 : 36,
    low ? 6 : 8
  )
  m.curl(
    rows.slice(1, 8).map((_, j) => section((j + 1) / 9, 0.165, d * (0.038 - 0.006 * j))),
    [0.001, 0.007, 0.006, 0.005, 0.003, 0.002, 0.001],
    0xd7c598,
    22,
    6
  )
  const upper = near ? 3 : 2,
    wrist = near ? 8 : 7
  for (const g of m.shapes.slice(start)) bind(g, upper, wrist, (_x, _y, z) => smooth(d * z, 0.394, 0.836))
  return { d, upper, wrist, root, hinge: section(0.453, 0.32) }
}

export function flyingFish(w) {
  const m = new Model(w, 319, 959, 'Серебряная рыба с крыльями')
  fish(m)
  tail(m)
  const wings = sides.map((d) => wing(m, d))
  assign(m, 0, 1)
  const period = 12.74,
    at = 2.16,
    pitch = 1.19
  animateModel(
    m,
    ({ b, id, phase }, t) => {
      // Work in seconds of the feather recording, including the small
      // rate variation applied by the sound engine on every repeat.
      const s = ((t % period) - at) * pitch * cueSpeed(id, Math.floor(t / period))
      const lift = pulse(s, -0.48, 0.29, 2.11, 3.4)
      const beat =
        pulse(s, -0.16, 0.125, 0.136, 0.47) * 0.51 +
        pulse(s, 0.405, 0.78, 0.8, 1.09) * 0.79 +
        pulse(s, 1.03, 1.26, 1.3, 1.578) +
        pulse(s, 1.537, 1.748, 1.791, 2.045) * 0.74 +
        pulse(s, 2.03, 2.341, 2.38, 2.945) * 0.43
      const breath = Math.sin(3.58 * t + phase)
      const swim = 3.27 * t + phase + 0.45 * Math.sin(t * 1.52)
      const roll = 0.035 * Math.sin(swim) + 0.018 * breath
      const aim = 0.091 * drift(t, id, 87, 3.55) + 0.04 * Math.sin(swim - 0.83)
      const nod = 0.047 * Math.sin(1.85 * t) - 0.062 * lift - 0.029 * beat
      const rise = 0.021 * Math.cos(1.85 * t) + 0.024 * lift + 0.021 * beat
      pivot(b[1], b[0], [0.235, 0, 0], roll, aim, nod, 0.054 * Math.sin(t * 0.86) - 0.063 * lift, rise)
      // A lateral wave travels out to the lobes. Counter the pitch of
      // the head to keep the peduncle submerged as the breast rises.
      pivot(b[4], b[1], [0.188, -0.062, 0], -roll, 0.203 * Math.sin(swim), -nod, 0, -rise)
      pivot(b[5], b[4], [0.581, -0.123, 0], 0, (0.326 + 0.18 * lift) * Math.sin(swim - 0.92))
      pivot(b[6], b[5], [0.89, -0.137, 0], 0, 0.371 * Math.sin(swim - 1.67))
      for (const { d, upper, wrist, root, hinge } of wings) {
        const float = 0.046 * Math.sin(2.82 * t + 0.18 * d)
        const down = float + (0.48 - 0.091 * d) * beat - 0.096 * lift
        pivot(b[upper], b[1], root, d * down, d * (0.073 * beat + 0.018 * breath), -0.041 * beat)
        pivot(
          b[wrist],
          b[upper],
          hinge,
          d * (0.21 * beat - 0.116 * lift),
          d * 0.092 * beat,
          0.04 * breath
        )
        pivot(
          b[d < 0 ? 9 : 10],
          b[1],
          [-0.283, 0.183, 0.19 * d],
          -d * (0.031 + 0.031 * breath + 0.014 * lift)
        )
      }
    },
    {
      beast: {
        kind: 'flyingFish',
        fin: { bone: 6, tip: [1.153, -0.086, -0.102], width: 0.53 },
        eye: eyeY,
        reach: eyeX,
        voiceJoint: 1,
        voicePoint: shoulder,
        voice: ['wings', 11.3, 0.213, period, pitch],
        voiceCue: [period, at],
      },
    }
  )
  m.place(1.703, -0.321, 0, 0)
}
