import { cueSpeed } from '../events.js'
import { MathUtils } from 'three'
import { cuts } from '../../foley.js'
import { color, mix, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { assign, bind, blink, chain, drift, pivot, pulse, random } from '../rig.js'
import { join, rings, sweep } from '../sculpt.js'
import { alert, animateModel } from '../wildlife.js'

const ease = MathUtils.smoothstep
const sides = [-1, 1]
const ink = 0x162634,
  pine = 0x135356,
  lapis = 0x165783,
  turquoise = 0x299caa,
  sky = 0x6ed5ca,
  rust = 0xd96c25,
  pearl = 0xffefcf
const reach = 0.464,
  eye = 1.049
const period = 22.1,
  cue = 4.13,
  pitch = 1.93

function breast(m) {
  // The mantle narrows to a streak of bright blue between the folded wings.
  const profile = [
    [0.206, -0.136, -0.13, 0.004],
    [0.214, -0.265, 0.014, 0.102],
    [0.251, -0.411, 0.165, 0.17],
    [0.322, -0.492, 0.293, 0.226],
    [0.398, -0.476, 0.378, 0.268],
    [0.493, -0.425, 0.435, 0.291],
    [0.602, -0.351, 0.468, 0.293],
    [0.711, -0.238, 0.48, 0.27],
    [0.789, -0.147, 0.487, 0.252],
    [0.863, -0.071, 0.5, 0.232],
    [0.942, 0.002, 0.501, 0.211],
    [1.015, 0.091, 0.453, 0.172],
    [1.052, 0.238, 0.313, 0.051],
  ]
  const n = m.world.cpu ? 24 : 40
  const body = rings(
    m,
    profile.length,
    n,
    (j, a) => {
      const [y, back, front, w] = profile[j]
      return [mix(back, front, 0.5 + 0.5 * Math.sin(a)), y, w * Math.cos(a)]
    },
    (x, y, z, i) => {
      const down = color(rust).lerp(color(0xffbe64), 0.69 * ease(0.6 - y, 0.05, 0.389))
      down.lerp(color(pearl), ease(y + 0.24 * x - 0.26 * Math.abs(z), 0.762, 0.917))
      const blue = color(turquoise).lerp(color(pine), ease(Math.abs(z), 0.061, 0.188))
      return down.lerp(blue, ease(y - x, 0.501, 0.766)).multiplyScalar(0.88 + 0.23 * random(i, 8))
    }
  )
  join(body, [0.243, 0.831, 0], [0.372, 0.257, 0.319], 0.77)
  chain(body, n, [1, 2, 3], [0.52, 0.75, 0.96])
}

function head(m) {
  const start = m.shapes.length
  // The cheek patch runs from a white flash at the nape to a copper stripe
  // through the eye. Stagger the rows of turquoise flecks over the crown.
  const n = m.world.cpu ? 48 : 80,
    rows = m.world.cpu ? 36 : 56
  const skull = rings(
    m,
    rows + 1,
    n,
    (j, a) => {
      const t = (Math.PI - 0.002) * (j / rows - 0.5)
      const x = Math.sin(t),
        w = Math.cos(t)
      return [0.293 + 0.351 * x, 1.016 - 0.023 * x + 0.258 * w * Math.cos(a), 0.248 * w * Math.sin(a)]
    },
    (x, y, z, i) => {
      const a = (TAU * (i % n)) / n
      const ripple = 61 * x + 1.16 * Math.cos(13 * a)
      const fleck = Math.cos(19 * a + 0.67 * Math.sin(31 * x)) + Math.cos(ripple)
      const cheek = y - 0.174 * x
      const crown = color(pine).lerp(color(sky), ease(fleck, 0.04, 1.94))
      const ear = color(pearl).lerp(color(rust), ease(x + 0.31 * (y - 1), 0.133, 0.21))
      const stripe = pulse(cheek, 0.812, 0.862, 0.974, 1.009) * ease(Math.abs(z), 0.052, 0.116)
      return color(lapis)
        .lerp(color(pearl), ease(x - y, -0.562, -0.411))
        .lerp(ear, stripe)
        .lerp(color(ink), pulse(cheek, 0.908, 0.949, 0.978, 1.006) * ease(x, 0.219, 0.451))
        .lerp(crown, ease(cheek, 0.982, 1.05))
        .multiplyScalar(0.92 + 0.13 * random(i))
    }
  )
  join(skull, [0.243, 0.831, 0], [0.372, 0.257, 0.319], 0.77)
  for (const d of sides) {
    const first = m.shapes.length
    const angle = [-0.161 * d, 0.395 * d, 0]
    m.oval([reach, eye, 0.207 * d], [0.067, 0.065, 0.021], ink, angle, 18)
    m.oval([reach + 0.004, eye, 0.218 * d], [0.056, 0.055, 0.017], 0xc48139, angle, 18)
    m.oval([reach + 0.008, eye, 0.222 * d], [0.049, 0.05, 0.023], 0x111419, angle, 18)
    m.oval([reach + 0.031, eye + 0.019, 0.238 * d], [0.012, 0.011, 0.007], 0xfffae7, angle, 10)
    assign(m, first, 6)
  }
  // A dark culmen over a thinner, vermilion lower mandible. Flatten the
  // inner faces so the bill can hinge open along its entire cutting edge.
  const edge = [
    [0.511, 1.004, 0.091, 0.137],
    [0.603, 0.998, 0.092, 0.112],
    [0.683, 0.993, 0.073, 0.088],
    [0.839, 0.986, 0.049, 0.054],
    [1.012, 0.98, 0.029, 0.03],
    [1.167, 0.974, 0.011, 0.009],
    [1.219, 0.971, 0.001, 0.001],
  ]
  for (const d of sides) {
    const bill = rings(
      m,
      edge.length,
      16,
      (j, a) => {
        const [x, y, h, w] = edge[j]
        const v = Math.cos(a)
        const height = d * v < 0 ? 0.018 : d > 0 ? 1 : 0.68
        return [x - (d < 0 ? 0.013 : 0), y + h * (height * v + 0.022 * d), w * Math.sin(a)]
      },
      (x, y, z, i) => {
        const v = d * Math.cos((TAU * i) / 16)
        if (v < 0.01) return color(0x411f19)
        if (d > 0) return color(ink).lerp(color(0x6d8187), ease(v, 0.901, 1))
        return color(0xdd5522).lerp(color(ink), ease(x, 0.771, 1.129))
      }
    )
    bind(bill, d > 0 ? 3 : 7)
    m.oval([0.656, 1.038, d * 0.083], [0.036, 0.009, 0.006], 0x0e131b, [-d * 0.52, d * 0.314, -0.12], 10)
  }
  assign(m, start, 3)
}

function wing(m, d) {
  const start = m.shapes.length
  // Wrap the smaller feathers around the shoulder, following its taper.
  function point(t, a, depth) {
    const r = Math.sqrt(4 * t * (1 - t) + 0.00001)
    return [
      0.298 - 0.787 * t,
      0.743 - 0.344 * t + r * (0.191 + depth) * Math.sin(a),
      d * (0.174 - 0.029 * t + r * (0.136 + depth) * Math.cos(a)),
    ]
  }
  const n = m.world.cpu ? 8 : 12
  rings(m, n + 1, 16, (j, a) => point(j / n, d * a, 0), pine)
  for (let i = 0; i < 7; i++) {
    const u = i / 6
    const quill = [0.01, 0.048, 0.051, 0.044, 0.038, 0.022, 0.001].map((width, j) => {
      const t = j / 6
      return [
        -0.051 - (0.59 - 0.139 * u) * t,
        0.757 - 0.327 * u - t * (0.373 - 0.218 * u),
        d * (0.276 - 0.158 * t * t - 0.047 * Math.cos(u * 5.8)),
        width,
        0.017 * Math.sin(Math.PI * t) + 0.001,
      ]
    })
    sweep(
      m,
      quill,
      (x, y, z, k) => color(k % 4 ? lapis : turquoise).lerp(color(ink), ease(-x, 0.31, 0.65)),
      8
    )
  }
  for (let row = 0; row < 2; row++) {
    for (let i = 0; i < 9; i++) {
      const u = i / 8
      const end = 0.884 - 0.291 * row - 0.185 * u * u
      rings(
        m,
        n + 1,
        8,
        (j, a) => {
          const t = j / n,
            w = Math.max(0.015, Math.sin(Math.PI * t) ** 0.407)
          const phi = 1.115 - 2.163 * u - 0.176 * t + d * 0.21 * w * Math.sin(a)
          return point(
            mix(row ? 0.013 : 0.238, end, t),
            phi,
            w * (0.022 + 0.025 * row + 0.021 * Math.cos(a)) + 0.017 * t
          )
        },
        (x, y, z, k) => {
          const t = Math.floor(k / 8) / n,
            rib = k % 8 === 0
          return color(pine)
            .lerp(color(row ? turquoise : lapis), rib ? 0.89 : 0.39)
            .lerp(color(sky), (rib ? 0.97 : 0.26) * pulse(t, 0.69, 0.8, 0.9, 0.99))
            .multiplyScalar(0.86 + 0.21 * random(i, k))
        }
      )
    }
  }
  for (const g of m.shapes.slice(start))
    bind(g, d < 0 ? 4 : 5, d < 0 ? 9 : 10, (x) => ease(-x, 0.103, 0.405))
}

function tail(m) {
  for (let i = -3; i <= 3; i++) {
    const u = i / 3
    const feather = sweep(
      m,
      [
        [-0.269, 0.426, 0.061 * u, 0.026, 0.032],
        [-0.416, 0.353, 0.096 * u, 0.051, 0.058],
        [-0.589, 0.289, 0.118 * u, 0.039, 0.047],
        [-0.739, 0.242, 0.135 * u, 0.024, 0.039],
        [-0.825 + 0.043 * u * u, 0.228, 0.149 * u, 0.016, 0.031],
        [-0.857 + 0.051 * u * u, 0.224, 0.153 * u, 0.001],
      ],
      (x, y, z, k) => color(k % 8 === 2 ? turquoise : lapis).lerp(color(ink), ease(-x, 0.697, 0.87)),
      8
    )
    bind(feather, 1, 8, (x) => ease(-x, 0.275, 0.489))
  }
}

function foot(m, d) {
  const z = d * 0.059
  const leg = sweep(
    m,
    [
      [0.007, 0.348, d * 0.107, 0.083],
      [-0.026, 0.263, d * 0.101, 0.066],
      [-0.056, 0.201, d * 0.089, 0.039],
      [-0.077, 0.157, d * 0.075, 0.031],
      [-0.064, 0.109, d * 0.068, 0.022],
      [-0.017, 0.022, z, 0.023],
    ],
    (x, y, z, i) => color(y > 0.196 ? rust : i % 5 ? 0xbc3822 : 0xff8448),
    10
  )
  bind(leg, 0, 1, (x, y) => ease(y, 0.123, 0.249))
  // The middle and outer toes share a fleshy base. Each pad rests on the moss.
  m.oval([-0.012, 0.018, z], [0.035, 0.018, 0.025], 0xcf4526, [], 12)
  for (const [dx, dz] of [
    [-0.075, 0.003],
    [0.1, -0.041],
    [0.129, 0.003],
    [0.099, 0.04],
  ]) {
    const pads = [0.017, 0.014, 0.011, 0.012, 0.008, 0.0006]
    rings(
      m,
      pads.length,
      8,
      (j, a) => {
        const t = j / (pads.length - 1),
          r = pads[j]
        return [
          -0.017 + dx * t,
          r * (1 + Math.cos(a)),
          z + d * t * t * dz + Math.sign(dx) * r * Math.sin(a),
        ]
      },
      (x, y, z, i) => color(i < 32 ? (i % 4 ? 0xc84827 : 0xf7813f) : ink)
    )
  }
}

function pose(a, t, visitor) {
  const { b, id, phase } = a,
    u = t % period
  const rate = pitch * cueSpeed(id, Math.floor(t / period))
  const frame = 20 * (u - cue) * rate,
    i = Math.floor(frame),
    env = cuts.warble[2]
  const note = mix(env[i] ?? 0, env[i + 1] ?? 0, frame - i)
  // Sight a fish, draw back to whistle, then cock an ear to the two riders.
  const fish = pulse(u, 1.86, 2.29, 3.53, 3.97) + pulse(u, 13.18, 13.55, 15.74, 16.21)
  const dart = pulse(u, 2.84, 3.019, 3.264, 3.56) + pulse(u, 14.53, 14.77, 14.94, 15.32)
  const sing = pulse(u, 3.72, cue, 5.48, 5.86)
  const hear = pulse(u, 5.63, 5.99, 7.59, 8.07)
  const lean = fish + 0.28 * dart
  const turn = (0.64 * drift(t, id, 3, 1.26, 0.137) + (visitor ? alert(a, t, visitor) : 0)) * (1 - hear)
  const tilt = drift(t, id, 7, 0.981, 0.152)
  const breath = Math.sin(4.17 * t + phase)
  pivot(b[1], b[0], [0, 0.248, 0], 0, 0.091 * turn, 0.071 * sing - 0.184 * lean, 0, 0.009 * breath)
  pivot(
    b[2],
    b[1],
    [0.186, 0.737, 0],
    0,
    0.152 * turn + 0.247 * hear,
    0.076 * sing - 0.214 * lean,
    0.034 * dart,
    0.021 * note
  )
  pivot(
    b[3],
    b[2],
    [0.283, 0.974, 0],
    0.179 * tilt - 0.38 * hear,
    0.793 * turn + 0.991 * hear,
    -0.362 * fish + 0.097 * tilt + 0.146 * sing + 0.081 * note - 0.338 * hear
  )
  const shut = 0.957 * blink(t, id)
  b[6]
    .makeScale(1, 1 - shut, 1)
    .setPosition(0, eye * shut, 0)
    .premultiply(b[3])
  pivot(b[7], b[3], [0.536, 1.002, 0], 0, 0, -0.297 * note)
  pivot(b[8], b[1], [-0.374, 0.372, 0], 0, -0.202 * turn, 0.066 * breath - 0.213 * dart - 0.126 * sing)
  const flutter = pulse(u, 3.37, 3.79, 4.092, 4.46) + 0.63 * pulse(u, 15.71, 16.024, 16.37, 16.81)
  for (const d of sides) {
    const root = d < 0 ? 4 : 5,
      beat = 17.54 * u + d * 0.074
    const lift = 0.023 + 0.018 * breath + flutter * (0.59 + 0.391 * Math.sin(beat))
    pivot(b[root], b[1], [0.216, 0.719, d * 0.181], -d * 0.283 * lift, d * 0.773 * lift, -0.43 * lift)
    pivot(
      b[root + 5],
      b[root],
      [-0.115, 0.551, d * 0.253],
      0,
      d * flutter * (0.27 + 0.231 * Math.sin(beat - 0.72)),
      0.083 * lift
    )
  }
}

export function halcyon(w) {
  const m = new Model(w, 913, 450, 'Зимородок на венке из шиповника')
  breast(m)
  head(m)
  tail(m)
  for (const d of sides) {
    wing(m, d)
    foot(m, d)
  }
  animateModel(m, pose, {
    beast: {
      kind: 'bird',
      reach,
      eye,
      voice: ['warble', 13, 0.24, period, pitch],
      voiceCue: [period, cue],
      voicePoint: [0.681, 0.993, 0],
      voiceJoint: 3,
    },
  })
  return m.place()
}
