import { cueSpeed } from '../events.js'
import { MathUtils } from 'three'
import { cuts } from '../../foley.js'
import { color, mix, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { assign, bind, blink, chain, drift, pivot, pulse, random } from '../rig.js'
import { join, rings, sweep } from '../sculpt.js'
import { alert, animateModel } from '../wildlife.js'

const sides = [-1, 1]
const ease = MathUtils.smoothstep
const midnight = 0x15213d,
  ultramarine = 0x263f8c,
  azure = 0x247fb9,
  jade = 0x23aeaa,
  ice = 0x96eadc,
  chestnut = 0x994522,
  copper = 0xd88040
const reach = 0.46,
  eye = 1.063
const period = 19.1,
  cue = 2.63,
  pitch = 1.38

function body(m) {
  // A long, low rump behind the keel and a short, thick neck.
  const profile = [
    [0.24, -0.109, -0.103, 0.006],
    [0.264, -0.341, 0.138, 0.114],
    [0.312, -0.471, 0.256, 0.179],
    [0.364, -0.637, 0.32, 0.216],
    [0.42, -0.608, 0.382, 0.249],
    [0.517, -0.49, 0.441, 0.267],
    [0.625, -0.381, 0.47, 0.263],
    [0.733, -0.258, 0.473, 0.243],
    [0.813, -0.13, 0.466, 0.224],
    [0.89, 0.002, 0.47, 0.215],
    [0.985, 0.084, 0.466, 0.185],
    [1.055, 0.194, 0.366, 0.093],
  ]
  const n = m.world.cpu ? 28 : 48
  const plumage = rings(
    m,
    profile.length,
    n,
    (j, a) => {
      const [y, back, front, r] = profile[j]
      return [mix(back, front, 0.5 + 0.5 * Math.sin(a)), y, r * Math.cos(a)]
    },
    (x, y, z, i) => {
      const streak = Math.cos(94 * z + 1.77 * Math.sin(14 * y))
      const breast = color(azure)
        .lerp(color(ice), 0.71 * ease(x - 0.54 * y, -0.268, 0.107))
        .lerp(color(jade), ease(y, 0.582, 0.884))
      const saddle = color(ultramarine).lerp(color(chestnut), pulse(y, 0.407, 0.612, 0.78, 0.92))
      return breast
        .lerp(
          color(ice),
          ease(streak, 0, 1) * pulse(y, 0.42, 0.637, 0.725, 0.862) * ease(x, 0.263, 0.439)
        )
        .lerp(saddle, ease(y - 0.58 * x, 0.746, 0.884))
        .multiplyScalar(0.903 + 0.171 * random(i))
    }
  )
  join(plumage, [0.28, 0.899, 0], [0.314, 0.271, 0.28])
  chain(plumage, n, [1, 2, 3], [0.537, 0.801, 0.984])
}

function head(m) {
  const start = m.shapes.length
  const n = m.world.cpu ? 32 : 56,
    rows = m.world.cpu ? 21 : 35
  const skull = rings(
    m,
    rows + 1,
    n,
    (j, a) => {
      const t = (j / rows - 0.5) * 3.139
      const x = Math.sin(t),
        r = Math.cos(t)
      return [0.322 + 0.286 * x, 1.031 - 0.007 * x + 0.226 * r * Math.cos(a), 0.228 * r * Math.sin(a)]
    },
    (x, y, z, i) => {
      const a = (TAU * (i % n)) / n
      const ridge = 0.009 * Math.sin(24 * a + 3 * x)
      const stripe = y + 0.176 * (x - reach) ** 2 - ridge
      const mask = pulse(stripe, 0.987, 1.042, 1.08, 1.107) * ease(Math.abs(z), 0.032, 0.12)
      return color(jade)
        .lerp(color(ice), 0.84 * ease(x - y, -0.612, -0.343) * ease(y, 0.784, 0.954))
        .lerp(color(azure), ease(y + ridge, 1.091, 1.213))
        .lerp(color(ice), pulse(stripe, 1.08, 1.109, 1.124, 1.158) * ease(x, 0.189, 0.474))
        .lerp(color(midnight), mask)
        .multiplyScalar(0.904 + 0.163 * random(i, 4))
    }
  )
  join(skull, [0.28, 0.899, 0], [0.314, 0.271, 0.28])
  for (const d of sides) {
    const first = m.shapes.length
    const angle = [-0.163 * d, 0.421 * d, 0]
    m.oval([reach, eye, d * 0.193], [0.059, 0.058, 0.023], midnight, angle, 20)
    m.luminous(m.oval([reach + 0.005, eye, d * 0.204], [0.046, 0.045, 0.017], 0x40bbff, angle, 20))
    m.oval([reach + 0.012, eye, d * 0.212], [0.032, 0.035, 0.016], 0x081326, angle, 18)
    m.luminous(
      m.oval([reach + 0.026, eye + 0.016, d * 0.222], [0.011, 0.011, 0.007], 0xe4fbff, angle, 10)
    )
    assign(m, first, 6)
  }

  // A broad gape, with the very tip of the upper bill bent over the lower.
  const edge = [
    [0.477, 0.993, 0.054, 0.134],
    [0.564, 0.994, 0.089, 0.114],
    [0.637, 0.997, 0.084, 0.087],
    [0.747, 0.996, 0.059, 0.063],
    [0.831, 0.989, 0.037, 0.038],
    [0.889, 0.973, 0.023, 0.019],
    [0.913, 0.948, 0.001, 0.001],
  ]
  for (const d of sides) {
    const upper = d > 0
    const bill = rings(
      m,
      edge.length,
      16,
      (j, a) => {
        const [x, y, h, r] = edge[j]
        const v = Math.cos(a)
        return [
          x - (upper ? 0 : 0.038),
          y + 0.0006 * d + h * v * (d * v < 0 ? 0.02 : upper ? 1 : 0.61),
          r * Math.sin(a),
        ]
      },
      (x, y, z, i) => {
        const ridge = d * Math.cos((TAU * i) / 16)
        if (ridge < 0.01) return color(0x984134)
        return color(upper ? 0x101829 : 0x382e32)
          .lerp(color(0x738598), ease(ridge, 0.871, 1))
          .lerp(color(copper), 1 - ease(x, 0.51, 0.662))
      }
    )
    bind(bill, upper ? 3 : 7)
    m.oval([0.638, 1.037, d * 0.076], [0.029, 0.008, 0.007], midnight, [-d * 0.45, d * 0.3, -0.076], 10)
  }
  assign(m, start, 3)
}

function wing(m, d) {
  const root = d < 0 ? 9 : 10
  // The folded primaries lie obliquely across the flank. The back of
  // each vane is indigo, the underside has a wide malachite bar.
  for (let i = 0; i <= 10; i++) {
    const u = i / 10
    const length = 1.183 - 0.46 * u ** 1.47 - 0.077 * Math.cos(5.31 * u)
    const width = [0.007, 0.037, 0.047, 0.052, 0.053, 0.05, 0.048, 0.045, 0.035, 0.001]
    const feather = rings(
      m,
      width.length,
      10,
      (j, a) => {
        const t = j / (width.length - 1),
          s = mix(0.124, length, t + 0.283 * t * (1 - t ** 3)),
          open = ease(t, 0, 0.472)
        const rib = width[j] * 0.34 * Math.cos(a),
          vane = width[j] * d * Math.sin(a)
        const y = 0.717 - 0.286 * s + (0.121 + 0.255 * open) * (0.5 - u)
        const z = mix(0.196, 0.289 - 0.121 * s * s - 0.119 * (u - 0.746) ** 2, open)
        return [0.207 - s, y + vane + 0.42 * rib, d * (z + rib - 0.42 * vane)]
      },
      (x, y, z, k) => {
        const t = Math.floor(k / 10) / (width.length - 1)
        const rib = k % 5 === 0
        const below = Math.cos((TAU * k) / 10) < 0
        const flash = below ? (rib ? ice : jade) : rib ? azure : ultramarine
        return color(midnight)
          .lerp(color(flash), pulse(t, 0.097, 0.399, 0.682, 0.877))
          .lerp(color(azure), 0.75 * ease(t, 0.876, 0.946))
          .multiplyScalar(0.88 + 0.18 * random(i, k))
      }
    )
    bind(feather, root, root + 2, (x) => (1 - u) * ease(-x, 0.057, 0.418))
  }

  const first = m.shapes.length
  function surface(t, a, depth) {
    const r = Math.sqrt(4 * t * (1 - t) + 0.00001)
    return [
      0.27 - 0.747 * t,
      0.752 - 0.203 * t + (0.207 + depth) * r * Math.sin(a),
      d * (0.177 - 0.024 * t + (0.136 + depth) * r * Math.cos(a)),
    ]
  }
  const n = m.world.cpu ? 8 : 13
  rings(
    m,
    n + 1,
    20,
    (j, a) => surface(j / n, d * a, 0),
    (x, y, z) => color(jade).lerp(color(chestnut), ease(Math.abs(z), 0.133, 0.207))
  )
  // A row of sea-green coverts under two rows of chestnut edged in copper.
  for (const row of [-1, 0, 1])
    for (let i = 0; i < 9; i++) {
      const u = i / 8
      const end = 0.928 - 0.313 * Math.max(row, 0) - 0.204 * u * u
      rings(
        m,
        n + 1,
        8,
        (j, a) => {
          const t = j / n,
            r = Math.max(0.014, Math.sin(Math.PI * t) ** 0.46)
          const phi = 1.283 - 2.337 * u - 0.243 * t
          return surface(
            mix(row ? 0.012 : 0.264, end, t),
            (row < 0 ? Math.PI - phi : phi) + d * 0.196 * r * Math.sin(a),
            r * (0.019 + Math.max(row, 0) * 0.016 + 0.037 * Math.cos(a))
          )
        },
        (x, y, z, k) => {
          const t = Math.floor(k / 8) / n
          const edging = pulse(t, 0.68, 0.851, 0.911, 0.99)
          return color(row < 0 ? jade : chestnut)
            .lerp(color(row < 0 ? ice : copper), 0.63 * edging + (k % 8 === 0 ? 0.31 : 0))
            .lerp(color(ultramarine), (row ? 0.23 : 1) * ease(u + 0.372 * t, 0.737, 1.199))
            .multiplyScalar(0.87 + 0.207 * random(k, i))
        }
      )
    }
  assign(m, first, root)
}

function tail(m) {
  // The outer pair run past the square blue fan into narrow streamers,
  // swelling again into two dark spoons tipped with turquoise.
  for (let i = -4; i <= 4; i++) {
    const u = i / 4,
      long = Math.abs(i) === 4
    const quill = sweep(
      m,
      [
        [-0.334, 0.461, 0.067 * u, 0.038, 0.032],
        [-0.573, 0.383, 0.116 * u, 0.032, 0.052],
        [-0.792, 0.326, 0.153 * u, 0.023, 0.048],
        [-0.938, 0.307, 0.182 * u, 0.018, 0.042],
        [-1.049, 0.308, 0.208 * u, 0.012, long ? 0.022 : 0.044],
        [-1.126, 0.317, 0.221 * u, 0.011, long ? 0.013 : 0.038],
        ...(long
          ? [
              [-1.283, 0.357, 0.24 * u, 0.011, 0.014],
              [-1.396, 0.381, 0.267 * u, 0.017, 0.043],
              [-1.463, 0.384, 0.279 * u, 0.013, 0.039],
              [-1.544, 0.374, 0.289 * u, 0.001],
            ]
          : [[-1.169 + 0.032 * u * u, 0.324, 0.23 * u, 0.001]]),
      ],
      (x, y, z, k) =>
        color(k % 4 === 2 ? azure : ultramarine)
          .lerp(color(midnight), ease(-x, 0.779, 0.944))
          .lerp(color(long ? jade : ice), ease(-x, long ? 1.368 : 0.97, long ? 1.496 : 1.152)),
      8
    )
    bind(quill, 8, i < 0 ? 13 : 14, (x) => Math.abs(u) * ease(-x, 0.454, 0.871))
  }
}

function foot(m, d) {
  const z = 0.055 * d
  const leg = sweep(
    m,
    [
      [0.03, 0.423, 0.117 * d, 0.084],
      [0.019, 0.311, 0.101 * d, 0.08],
      [-0.046, 0.232, 0.085 * d, 0.048],
      [-0.079, 0.179, 0.069 * d, 0.026],
      [-0.066, 0.133, 0.063 * d, 0.018],
      [-0.014, 0.019, z, 0.02],
    ],
    (x, y, z, k) => color(y > 0.21 ? azure : k % 5 ? 0x8b4a32 : 0xe79c60),
    10
  )
  bind(leg, 0, 1, (x, y) => ease(y, 0.171, 0.316))
  for (const [dx, dz] of [
    [-0.081, 0.017],
    [0.101, -0.039],
    [0.128, 0.003],
    [0.092, 0.039],
  ]) {
    const pads = [0.02, 0.014, 0.011, 0.013, 0.007, 0.0005]
    rings(
      m,
      pads.length,
      8,
      (j, a) => {
        const t = j / (pads.length - 1),
          r = pads[j]
        const side = (r * Math.sin(a)) / Math.hypot(dx, dz)
        return [-0.014 + t * dx - d * dz * side, r * (1 + Math.cos(a)), z + t * d * dz + dx * side]
      },
      (x, y, z, k) => color(k >= 32 ? midnight : k % 4 ? 0xa55c36 : 0xe9a661)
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
  const call = mix(env[i] ?? 0, env[i + 1] ?? 0, frame - i)
  const sing = pulse(u, 2.172, cue, 4.632, 5.11)
  const watch = pulse(u, 5.189, 5.701, 6.984, 7.421)
  const dip = pulse(u, 1.273, 1.786, 2.058, 2.447) + pulse(u, 12.419, 12.84, 13.907, 14.348)
  const turn = (0.751 * drift(t, id, 2, 1.44, 0.123) + (visitor ? alert(a, t, visitor) : 0)) * (1 - watch)
  const tilt = drift(t, id, 5, 1.237, 0.126)
  const breath = Math.sin(3.842 * t + phase)
  pivot(
    b[1],
    b[0],
    [0, 0.301, 0],
    0,
    0.109 * turn,
    0.073 * sing - 0.141 * dip,
    0,
    0.011 * breath + 0.031 * (sing - dip)
  )
  pivot(
    b[2],
    b[1],
    [0.194, 0.732, 0],
    0,
    0.16 * turn - 0.242 * watch,
    0.133 * sing - 0.226 * dip,
    0,
    0.021 * call
  )
  pivot(
    b[3],
    b[2],
    [0.296, 0.973, 0],
    0.238 * tilt + 0.459 * watch,
    0.704 * turn - 0.876 * watch,
    0.124 * tilt + 0.163 * sing + 0.074 * call - 0.337 * dip - 0.381 * watch
  )
  const shut = 0.973 * blink(t, id)
  b[6]
    .makeScale(1, 1 - shut, 1)
    .setPosition(0, eye * shut, 0)
    .premultiply(b[3])
  pivot(b[7], b[3], [0.497, 0.993, 0], 0, 0, -0.422 * call)

  // Open out from the elbow first. Roll both shoulders on the upstroke,
  // hold the green bars in view, then fold the primaries back in last.
  const spread = pulse(u, 1.728, 2.337, 3.466, 4.204)
  const beat = pulse(u, 1.946, 2.568, 2.988, 3.873) - 0.32 * pulse(u, 2.827, 3.103, 3.154, 3.441)
  const fan = pulse(u, 1.81, 2.641, 3.653, 4.363)
  pivot(b[8], b[1], [-0.434, 0.393, 0], 0, -0.178 * turn, 0.056 * breath - 0.18 * fan + 0.043 * call)
  for (const d of sides) {
    const shoulder = [0.161, 0.727, 0.184 * d]
    const arm = d < 0 ? 4 : 5
    const lift = 0.035 + 0.019 * breath + 1.657 * beat
    pivot(b[arm], b[1], shoulder, -d * lift)
    pivot(b[arm + 5], b[arm], shoulder, 0, d * (0.023 + 0.891 * spread), 0.083 * beat)
    pivot(b[arm + 7], b[arm + 5], [-0.134, 0.662, 0.255 * d], 0, d * 0.462 * spread, 0.103 * beat)
    pivot(
      b[arm + 9],
      b[8],
      [-0.557, 0.388, 0.114 * d],
      0,
      d * 0.266 * fan,
      0.061 * Math.sin(5.53 * t + 0.4 * d)
    )
  }
}

export function roller(w) {
  const m = new Model(w, 913, 450, 'Лазурная сизоворонка')
  body(m)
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
      voice: ['warble', 13, 0.237, period, pitch],
      voiceCue: [period, cue],
      voicePoint: [0.664, 0.996, 0],
      voiceJoint: 3,
    },
  })
  return m.place()
}
