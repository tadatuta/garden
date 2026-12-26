import { MathUtils } from 'three'
import { color, mix, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { assign, bind, blink, chain, drift, pivot, pulse, random } from '../rig.js'
import { rings, sweep } from '../sculpt.js'
import { alert, animateModel } from '../wildlife.js'

const period = 27.4,
  cue = 10.62
// Seconds after the first contact of the mandibles.
export const clacks = [0, 0.15, 0.28, 0.4, 0.52, 0.66, 0.84]

const ease = MathUtils.smoothstep
const ivory = 0xfffbee,
  shade = 0xadc1bb,
  soot = 0x0d1014,
  slate = 0x324044
const ochre = 0xffb457,
  rust = 0x973e22
const reach = 0.071,
  eye = 1.042
const hinge = [0.086, 1.06, 0],
  angle = 0.751

function plumage(m) {
  // One continuous outline runs up the keel and doubles back into the nape.
  const rows = [
    [0.229, -0.108, -0.104, 0.002],
    [0.267, -0.132, -0.006, 0.062],
    [0.319, -0.148, 0.049, 0.089],
    [0.394, -0.15, 0.106, 0.112],
    [0.477, -0.132, 0.157, 0.126],
    [0.555, -0.088, 0.186, 0.116],
    [0.617, -0.025, 0.197, 0.092],
    [0.67, 0.043, 0.2, 0.072],
    [0.708, 0.086, 0.191, 0.058],
    [0.749, 0.091, 0.178, 0.048],
    [0.797, 0.072, 0.149, 0.042],
    [0.851, 0.041, 0.111, 0.037],
    [0.909, 0.015, 0.082, 0.034],
    [0.953, 0.005, 0.074, 0.036],
    [0.987, 0.004, 0.084, 0.04],
    [1.016, 0.009, 0.104, 0.049],
    [1.041, 0.018, 0.111, 0.048],
    [1.063, 0.035, 0.113, 0.039],
    [1.081, 0.057, 0.108, 0.024],
    [1.088, 0.081, 0.086, 0.002],
  ]
  const n = m.world.cpu ? 20 : 36
  const body = rings(
    m,
    rows.length,
    n,
    (j, a) => {
      const [y, back, front, r] = rows[j]
      return [mix(back, front, 0.5 + 0.5 * Math.sin(a)), y, r * Math.cos(a)]
    },
    (x, y, z, i) => {
      const barbs = 0.5 + 0.5 * Math.cos((11 * TAU * i) / n + 9 * y)
      return color(shade)
        .lerp(color(ivory), 0.24 + 0.53 * ease(y, 0.25, 0.65) + 0.17 * barbs)
        .multiplyScalar(0.915 + 0.133 * random(i, 73))
    }
  )
  chain(body, n, [1, 2, 3, 4], [6 / 19, 9 / 19, 12 / 19, 15 / 19])
  // Narrow white tail vanes show through the tips of the closed wings.
  const start = m.shapes.length
  for (let i = -3; i <= 3; i++) {
    const u = i / 3
    sweep(
      m,
      [
        [-0.052, 0.444, 0.053 * u, 0.018, 0.021],
        [-0.123, 0.339, 0.065 * u, 0.028, 0.024],
        [-0.171, 0.221, 0.074 * u, 0.021, 0.022],
        [-0.198, 0.154 + 0.014 * u * u, 0.078 * u, 0.009, 0.018],
        [-0.203, 0.138 + 0.02 * u * u, 0.078 * u, 0.001],
      ],
      (x, y) => color(shade).lerp(color(ivory), ease(-y, -0.31, -0.154)),
      8
    )
  }
  assign(m, start, 1)
}

function wing(m, d) {
  const arm = d < 0 ? 5 : 6
  const n = m.world.cpu ? 8 : 13
  // The dark border rises sharply from the pointed tips to a level bar.
  for (let i = 0; i < 11; i++) {
    const u = i / 10
    const endX = -0.226 + 0.242 * u ** 1.62,
      endY = 0.095 + 0.219 * u + 0.02 * Math.cos(5 * u)
    const g = rings(
      m,
      n + 1,
      10,
      (j, a) => {
        const t = j / n,
          r = Math.max(0.018, Math.sin(Math.PI * t) ** 0.53)
        const width = -0.029 * r * d * Math.sin(a)
        const x = mix(-0.043 + 0.199 * u, endX, t) - 0.067 * Math.sin(Math.PI * t) * (1 - u)
        const y = mix(0.531 + 0.072 * u, endY, t) - 0.025 * t * (1 - t)
        const z = mix(0.063, 0.044 + 0.036 * u, t) + r * (0.042 + 0.037 * Math.sin(Math.PI * u))
        return [x + width, y - width * 0.51, d * (z + 0.009 * r * Math.cos(a))]
      },
      (x, y, z, k) => {
        const spine = k % 10 === 0 ? 0.39 : 0
        const edge = 0.347 + 0.122 * ease(x, -0.17, 0.055)
        return color(soot)
          .lerp(color(slate), spine + 0.19 * random(i) + 0.14 * random(i, k))
          .lerp(color(shade), ease(y, edge - 0.009, edge + 0.035))
      }
    )
    bind(g, arm, arm + 2, (x, y) => ease(-y, -0.45, -0.22))
  }
  const start = m.shapes.length
  // A high white shoulder with two tiers of overlapping, rounded coverts.
  function surface(u, t, depth) {
    const x = mix(0.074 + 0.082 * u, -0.159 + 0.263 * u, t) - 0.032 * Math.sin(Math.PI * t)
    const y = mix(0.643 - 0.066 * u, 0.349 + 0.123 * u + 0.031 * Math.sin(Math.PI * u), t)
    const z = 0.062 + Math.sin(Math.PI * t * 0.89) * (0.036 + 0.055 * Math.sin(Math.PI * u))
    return [x, y, d * (z + depth)]
  }
  for (const row of [0, 1]) {
    for (let i = 0; i <= 9; i++) {
      const u = i / 9
      rings(
        m,
        n + 1,
        10,
        (j, a) => {
          const t = j / n,
            r = Math.max(0.01, Math.sin(Math.PI * t) ** 0.44)
          const across = u - d * 0.106 * r * Math.sin(a)
          return surface(across, t * (1 - 0.33 * row), r * (0.012 * row + 0.008 * Math.cos(a)))
        },
        (x, y, z, k) => {
          const t = Math.floor(k / 10) / n
          const light = 0.52 + 0.25 * Math.cos((TAU * k) / 10) + 0.21 * random(i, row)
          return color(shade)
            .lerp(color(ivory), light)
            .lerp(color(slate), row ? 0 : 0.58 * ease(t, 0.77, 1))
        }
      )
    }
  }
  assign(m, start, arm)
}

function face(m) {
  for (const d of [-1, 1]) {
    const start = m.shapes.length
    const rot = [-0.15 * d, 0.21 * d, angle]
    bind(m.oval([reach, eye, 0.048 * d], [0.013, 0.0016, 0.003], 0x45453d, [0, 0.21 * d, 0], 12), 4)
    m.oval([reach, eye, 0.047 * d], [0.016, 0.012, 0.004], 0x45453d, rot, 16)
    m.oval([reach, eye, 0.049 * d], [0.011, 0.01, 0.005], 0x9b6636, rot, 16)
    m.oval([reach + 0.001, eye + 0.001, 0.052 * d], [0.008, 0.008, 0.004], soot, rot, 16)
    m.luminous(
      m.oval([reach + 0.003, eye + 0.005, 0.055 * d], [0.0027, 0.0027, 0.0018], 0xfffce8, rot, 10)
    )
    assign(m, start, 9)
  }
  const profile = [
    [-0.017, 0.014, 0.023],
    [0.012, 0.02, 0.026],
    [0.053, 0.018, 0.021],
    [0.128, 0.013, 0.016],
    [0.233, 0.009, 0.011],
    [0.321, 0.004, 0.005],
    [0.366, 0.0004, 0.0004],
  ]
  const c = Math.cos(angle),
    s = Math.sin(angle)
  for (const d of [-1, 1]) {
    const upper = d > 0
    const bill = rings(
      m,
      profile.length,
      16,
      (j, a) => {
        const [length, h, r] = profile[j]
        const x = length * (upper ? 1 : 0.988)
        const y = d * h * Math.max(0, d * Math.cos(a)) * (upper ? 1 : 0.78)
        return [hinge[0] + c * x - s * y, hinge[1] + s * x + c * y, r * Math.sin(a)]
      },
      (x, y, z, i) => {
        const ridge = d * Math.cos((TAU * i) / 16)
        if (ridge < 0.001) return color(0x8f3423)
        return color(rust)
          .lerp(color(ochre), 0.27 + 0.61 * ridge)
          .multiplyScalar(0.93 + 0.1 * random(i))
      }
    )
    bind(bill, upper ? 4 : 10)
    bind(m.oval([0.12, 1.105, 0.018 * d], [0.015, 0.0023, 0.002], rust, [0, 0, angle], 10), 4)
  }
}

function foot(m, d) {
  const z = 0.052 * d
  const leg = sweep(
    m,
    [
      [0.012, 0.389, z, 0.05],
      [0.011, 0.32, z, 0.039],
      [0.008, 0.278, z, 0.021],
      [0.006, 0.254, z, 0.011],
      [-0.014 + 0.02 * d, 0.161, z, 0.008],
      [-0.015 + 0.02 * d, 0.151, z, 0.012],
      [-0.014 + 0.02 * d, 0.139, z, 0.008],
      [0, 0.024, z, 0.0065],
      [0, 0.011, z, 0.009],
      [0, 0.003, z, 0.005],
    ],
    (x, y, z, i) =>
      color(rust)
        .lerp(color(ochre), 0.51 + 0.31 * Math.sin((TAU * i) / 12))
        .lerp(color(ivory), ease(y, 0.254, 0.28)),
    12
  )
  bind(leg, 0, 1, (x, y) => ease(y, 0.148, 0.29))
  for (const [dx, dz] of [
    [-0.041, 0.004],
    [0.061, -0.034],
    [0.084, 0],
    [0.056, 0.038],
  ]) {
    const widths = [0.007, 0.005, 0.006, 0.004, 0.0046, 0.0027, 0.0003]
    rings(
      m,
      widths.length,
      8,
      (j, a) => {
        const t = j / (widths.length - 1),
          r = widths[j]
        const side = (r * Math.sin(a)) / Math.hypot(dx, dz)
        return [t * dx - d * dz * side, r * (1 + Math.cos(a)), z + d * t * dz + dx * side]
      },
      (x, y, z, i) => color(i >= 40 ? 0x6d442b : i % 4 ? 0xcf712e : ochre)
    )
  }
}

function pose(a, t, visitor) {
  const { b, id, phase } = a
  const u = t % period,
    dt = u - cue
  // Look over the shoulder at the other stork, then throw the head up.
  const listen = pulse(u, 8.18, 8.99, 9.73, 10.42)
  const answer = pulse(u, 9.91, 10.54, 11.49, 12.2)
  const rest = pulse(u, 15.3, 16.81, 19.22, 20.39)
  const free = (1 - listen) * (1 - answer) * ease(Math.min(u, period - u), 0, 0.8)
  const turn = free * (0.41 * drift(t, id, 2, 1.57, 0.19) + (visitor ? alert(a, t, visitor) : 0))
  const tilt = free * drift(t, id, 7, 1.2, 0.17)
  const breath = Math.sin(2.83 * t + phase)
  let gape = 0.207 * (1 - pulse(u, 8.21, 8.57, 9.81, 10.34) - rest) + 0.076 * answer
  let recoil = 0
  for (const contact of clacks) {
    const s = dt - contact
    gape *= 1 - pulse(s, -0.054, 0, 0.013, 0.064)
    recoil += pulse(s, -0.006, 0.021, 0.025, 0.088)
  }
  pivot(
    b[1],
    b[0],
    [0, 0.338, 0],
    0.007 * breath,
    0.036 * turn,
    0.028 * answer - 0.032 * rest,
    0,
    0.003 * breath
  )
  pivot(
    b[2],
    b[1],
    [0.116, 0.647, 0],
    0.091 * listen,
    0.19 * turn - 0.38 * listen,
    0.059 * answer - 0.19 * rest + 0.029 * tilt
  )
  pivot(
    b[3],
    b[2],
    [0.064, 0.852, 0],
    0.059 * tilt,
    0.26 * turn - 0.81 * listen,
    0.094 * answer - 0.12 * listen - 0.19 * rest
  )
  pivot(
    b[4],
    b[3],
    [0.045, 0.986, 0],
    0.128 * tilt + 0.15 * listen,
    0.65 * turn - 0.94 * listen,
    0.094 * tilt + 0.125 * answer - 0.76 * listen - 0.53 * rest + 0.027 * recoil
  )
  const shut = 0.96 * blink(t, id)
  b[9]
    .makeScale(1, 1 - shut, 1)
    .setPosition(0.0015 * tilt, eye * shut, 0)
    .premultiply(b[4])
  pivot(b[10], b[4], hinge, 0, 0, -gape)
  for (const d of [-1, 1]) {
    const root = d < 0 ? 5 : 6
    const lift = pulse(u + 0.04 * d, 10.14, 10.75, 11.29, 12.05)
    const fan = pulse(u + 0.046 * d, 10.29, 10.96, 11.47, 12.29)
    pivot(
      b[root],
      b[1],
      [0.091, 0.584, 0.071 * d],
      -d * (0.014 + 0.012 * breath + 0.124 * lift),
      d * 0.156 * lift,
      -0.075 * lift
    )
    pivot(
      b[root + 2],
      b[root],
      [-0.017, 0.407, 0.112 * d],
      -d * 0.097 * fan,
      d * 0.15 * fan,
      -0.102 * fan
    )
  }
}

export function clatter(w) {
  const m = new Model(w, 913, 450, 'Белый аист с поднятым клювом')
  plumage(m)
  face(m)
  for (const d of [-1, 1]) {
    wing(m, d)
    foot(m, d)
  }
  animateModel(m, pose, {
    beast: {
      kind: 'bird',
      reach,
      eye,
      voice: ['croak', 12, 0.098, period, 1.46],
      voiceCue: [period, cue],
      voicePoint: [0.209, 1.174, 0],
      voiceJoint: 4,
    },
  })
  return m.place()
}
