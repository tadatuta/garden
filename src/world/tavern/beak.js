import { MathUtils } from 'three'
import { cuts } from '../../foley.js'
import { clamp, color, fb, mix, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { ribbon } from '../eyes.js'
import { assign, attach, bind, pivot, pulse } from '../rig.js'
import { rings, surfaceSampler, sweep } from '../sculpt.js'

const { smoothstep } = MathUtils
const period = 19.34
const callAt = 15
const rate = 1.24
const voice = 'crow'
const head = [2.74, 8.14, 3.68]
const throat = [2.48, 7.99, 3.51]
const hinge = [2.96, 8.086, 3.7]
const gaze = 2
const upperLid = 3
const lowerLid = 4
const jaw = 5

const chalk = color(0xd9d1b3)
const scorched = color(0x4d4030)
const coal = color(0x151414)
const slate = color(0x393333)
const umber = color(0x51402d)
const shellWash = (x, y, z) =>
  chalk
    .clone()
    .lerp(scorched, clamp(0.09 + 0.37 * fb(14 * x + 9 * z, 12 * y)))
    .multiplyScalar(0.98 + 0.09 * Math.sin(73 * (x + 0.36 * y + z)))
const feathers = (x, y, z) =>
  coal
    .clone()
    .lerp(slate, clamp(0.21 + 0.84 * (y - 8.04) + 0.48 * fb(21 * x, 27 * y + 16 * z)))
    .lerp(umber, 0.24 * Math.exp(-((x - 2.79) ** 2 + (y - 8.15) ** 2) / 0.017))

function breach(m) {
  // The little tear continues the edge of the larger opening. Its inner
  // surface falls back in depth, underneath the visible neck.
  const rim = [
    [2.18, 7.99, 3.32],
    [2.3, 7.97, 3.25],
    [2.45, 7.91, 3.43],
    [2.6, 7.79, 3.54],
    [2.73, 7.71, 3.66],
    [2.81, 7.87, 3.7],
    [2.9, 7.98, 3.64],
    [3.1, 8.052, 3.57],
    [3.27, 8.096, 3.54],
    [3.42, 8.107, 3.54],
    [3.58, 8.114, 3.56],
    [3.43, 8.152, 3.56],
    [3.24, 8.157, 3.55],
    [3.09, 8.232, 3.55],
    [2.94, 8.229, 3.52],
    [2.78, 8.297, 3.53],
    [2.66, 8.268, 3.56],
    [2.46, 8.278, 3.46],
    [2.37, 8.103, 3.38],
    [2.25, 8.048, 3.33],
  ]
  const centre = [2.69, 8.035, 3.25]
  rings(
    m,
    5,
    rim.length,
    (j, a) => {
      const p = rim[Math.round((a / TAU) * rim.length)]
      const inward = [0, 0.074, 0.2, 0.53, 1][j]
      return p.map((x, i) => mix(x, centre[i], inward) - (i === 2 && j > 1 ? 0.09 : 0))
    },
    (x, y, z, i) => {
      const shade = [0.47, 0.25, 0.13, 0.035, 0][Math.floor(i / rim.length)]
      return color(0x17100d)
        .lerp(shellWash(x, y, z), shade)
        .multiplyScalar(0.89 + 0.3 * fb(24 * x, 19 * y))
    }
  )

  // A chalky flake slants across the near edge and leaves a smaller pale
  // tooth where the silhouette narrows at the base of the bill.
  sweep(
    m,
    [
      [2.44, 8.307, 3.52, 0.001, 0.01],
      [2.47, 8.263, 3.66, 0.068, 0.071],
      [2.54, 8.132, 3.765, 0.091, 0.065],
      [2.62, 7.96, 3.8, 0.088, 0.063],
      [2.7, 7.79, 3.756, 0.067, 0.048],
      [2.74, 7.716, 3.65, 0.004, 0.009],
    ],
    shellWash,
    13
  )
  sweep(
    m,
    [
      [2.986, 7.998, 3.58, 0.003, 0.014],
      [3.032, 8.058, 3.65, 0.057, 0.029],
      [3.006, 8.154, 3.651, 0.052, 0.042],
      [2.989, 8.233, 3.56, 0.003, 0.013],
    ],
    shellWash,
    10
  )
}

function plumage(m) {
  const rows = [
    [2.285, 7.976, 3.27, 0.008, 0.007],
    [2.347, 7.968, 3.38, 0.071, 0.056],
    [2.458, 7.983, 3.51, 0.104, 0.099],
    [2.55, 8.051, 3.618, 0.127, 0.122],
    [2.62, 8.108, 3.667, 0.172, 0.146],
    [2.69, 8.139, 3.678, 0.192, 0.161],
    [...head, 0.197, 0.167],
    [2.805, 8.151, 3.691, 0.176, 0.157],
    [2.881, 8.146, 3.704, 0.137, 0.142],
    [2.946, 8.132, 3.703, 0.101, 0.106],
    [3.008, 8.119, 3.697, 0.062, 0.067],
    [3.035, 8.114, 3.694, 0.009, 0.018],
  ]
  const sections = m.world.cpu ? 30 : 46
  const section = (t, a, lift = 0) => {
    const i = Math.min(rows.length - 2, Math.floor(t))
    const p = rows[i].map((v, k) => mix(v, rows[i + 1][k], t - i))
    const grain = 0.0031 * Math.sin(a * 14 + 3.1 * t) * Math.sin(4.8 * t) + lift
    return [p[0], p[1] - (p[3] + grain) * Math.sin(a), p[2] + (p[4] + grain) * Math.cos(a)]
  }
  const g = rings(
    m,
    sections,
    m.world.cpu ? 30 : 46,
    (j, a) => section((j * (rows.length - 1)) / (sections - 1), a),
    feathers
  )
  const flex = (x) => smoothstep(x, 2.33, 2.67)
  bind(g, 0, 1, flex)
  for (let row = 0; row < 5; row++) {
    const count = m.world.cpu ? 13 : 23
    for (let i = 0; i < count; i++) {
      const a = (TAU * (i + 0.32 * row)) / count
      const start = 3.02 + 1.37 * row + 0.27 * Math.sin(i * 2.9 + row)
      const length = 0.65 + 0.43 * Math.sin(i * 1.42 + row) ** 2
      const trail = [0, 0.28, 0.62, 1].map((t) =>
        section(start - t * length, a + 0.1 * t, 0.001 + 0.003 * Math.sin(Math.PI * t))
      )
      bind(
        m.curl(
          trail,
          [0.001, 0.004, 0.003, 0.0003],
          (x, y, z) => feathers(x, y, z).multiplyScalar(0.93 + 0.27 * Math.sin(i * 3.33 + row) ** 2),
          6,
          5
        ),
        0,
        1,
        flex
      )
    }
  }
  return g
}

function bill(m) {
  const billWash = (x, y, z) =>
    feathers(x, y, z)
      .lerp(umber, 0.14 + 0.28 * smoothstep(y, 8.12, 8.19) + 0.1 * smoothstep(x, 3.17, 3.64))
      .multiplyScalar(0.93 + 0.14 * fb(15 * x, 42 * z + 18 * y))
  sweep(
    m,
    [
      [2.931, 8.122, 3.702, 0.058, 0.088],
      [3.045, 8.133, 3.703, 0.058, 0.082],
      [3.159, 8.13, 3.698, 0.039, 0.063],
      [3.32, 8.128, 3.688, 0.027, 0.043],
      [3.48, 8.122, 3.673, 0.02, 0.027],
      [3.591, 8.117, 3.663, 0.01, 0.012],
      [3.64, 8.107, 3.66, 0.001, 0.001],
    ],
    billWash,
    19
  )
  bind(
    sweep(
      m,
      [
        [2.95, 8.072, 3.702, 0.04, 0.077],
        [3.066, 8.076, 3.702, 0.026, 0.069],
        [3.178, 8.085, 3.694, 0.015, 0.052],
        [3.34, 8.094, 3.683, 0.011, 0.034],
        [3.493, 8.101, 3.669, 0.007, 0.018],
        [3.607, 8.104, 3.66, 0.001, 0.002],
      ],
      (x, y, z) => billWash(x, y, z).multiplyScalar(0.76),
      15
    ),
    jaw
  )
  for (const d of [-1, 1])
    m.curl(
      [
        [3.087, 8.15, 3.7 + d * 0.073],
        [3.112, 8.149, 3.7 + d * 0.071],
        [3.135, 8.144, 3.7 + d * 0.067],
      ],
      [0.001, 0.008, 0.001],
      0x100e0c,
      8,
      5
    )
}

function eyes(m, skull) {
  const sample = surfaceSampler(skull, 8.08, 8.27)
  const x = 2.805,
    y = 8.187
  const width = 0.062
  const n = m.world.cpu ? 15 : 24
  const amber = color(0xc86622)
  for (const d of [-1, 1]) {
    const side = (a, b) => (d > 0 ? sample(a, b, 3.82) : 2 * 3.69 - sample(a, b, 3.82))
    const z = side(x, y)
    m.oval([x, y, z], [0.072, 0.061, 0.025], 0x352118, [], n)
    const iris = m.shapes.length
    m.oval(
      [x + 0.007, y, z + d * 0.022],
      [0.044, 0.045, 0.013],
      (a, b) => {
        const angle = Math.atan2(b - y, a - x - 0.007)
        const gain = 0.86 + 0.13 * Math.sin(15 * angle) + 0.13 * Math.sin(27 * angle) + 1.4 * (b - y)
        return amber.clone().multiplyScalar(gain)
      },
      [],
      n
    )
    m.oval([x + 0.016, y + 0.002, z + d * 0.034], [0.023, 0.027, 0.007], 0x150c09, [], n)
    m.oval([x + 0.006, y + 0.018, z + d * 0.041], [0.008, 0.006, 0.003], 0xf2c377, [], 8)
    assign(m, iris, gaze)
    const arch = (u) => Math.max(0, 1 - u * u) ** 0.67
    for (const sign of [-1, 1]) {
      const lid = sign > 0 ? upperLid : lowerLid
      const rim = (u) => [
        x + width * u,
        y + 0.009 * u + sign * (sign > 0 ? 0.049 : 0.038) * arch(u),
        z + d * (0.048 - 0.019 * u * u),
      ]
      const fold = ribbon(
        m,
        n,
        5,
        (s, v) => {
          const [a, b, c] = rim(-s * sign * d)
          const py = b + sign * v * 0.069 * arch(s)
          return [a, py, mix(c, side(a, py) - d * 0.005, v)]
        },
        (a, b, c) => feathers(a, b, c).lerp(umber, 0.21)
      )
      bind(fold, 1, lid, (a, b, c, i) => arch((a - x) / width) * (1 - Math.floor(i / (n + 1)) / 5))
      const edge = Array.from({ length: n + 1 }, (_, i) => rim((2 * i) / n - 1))
      bind(m.curl(edge, [0.003, 0.006, 0.006, 0.003], 0x38281f, n, 6), 1, lid, (a) =>
        arch((a - x) / width)
      )
    }
  }
}

function animate({ b }, t) {
  const s = t % period
  const turn = pulse(s, 9.35, 10.08, 10.87, 12.26)
  const stretch = pulse(s, 14.34, 15.05, 16.49, 17.6)
  const breath = Math.sin((TAU * s * 5) / period)
  const sample = Math.max(0, (s - callAt) * rate * 20)
  const envelope = cuts[voice][2]
  const frame = Math.floor(sample)
  const open = mix(envelope[frame] ?? 0, envelope[frame + 1] ?? 0, sample - frame)
  const blink = Math.min(
    1,
    pulse(s, 3.28, 3.37, 3.44, 3.62) +
      pulse(s, 11.3, 11.39, 11.45, 11.63) +
      pulse(s, 16.93, 17.04, 17.11, 17.3)
  )
  pivot(
    b[1],
    b[0],
    throat,
    0.013 * breath,
    -0.12 * turn - 0.031 * stretch,
    0.058 * stretch - 0.028 * turn + 0.013 * breath
  )
  b[gaze]
    .makeTranslation(0.013 * turn - 0.009 * stretch, 0.003 * stretch - 0.009 * turn, 0)
    .premultiply(b[1])
  b[upperLid].makeTranslation(0, -0.063 * blink, 0).premultiply(b[1])
  b[lowerLid].makeTranslation(0, 0.024 * blink, 0).premultiply(b[1])
  pivot(b[jaw], b[1], hinge, 0, 0, -0.16 * open)
}

export function beak(w) {
  const m = new Model(w, 1551, 524, 'Птичья голова в проломе скорлупы')
  breach(m)
  assign(m, 0, 0)
  const start = m.shapes.length
  const skull = plumage(m)
  bill(m)
  eyes(m, skull)
  assign(m, start, 1)
  const o = m.place(0.95, 0, 0, 0)
  o.material = w.flesh
  attach(w, o, animate, {
    additional: true,
    masque: { voice, rate, gain: 0.126, origin: [3.55, 8.112, 3.667], cue: [period, callAt], joint: 1 },
  })
}
