import { MathUtils } from 'three'
import { color, mix } from '../../paint.js'
import { Model } from '../art.js'
import { assign, bind, blink, chain, drift, pivot, pulse, random } from '../rig.js'
import { rings, sweep } from '../sculpt.js'
import { animateModel } from '../wildlife.js'

const ease = MathUtils.smoothstep
const white = 0xfffae3,
  pearl = 0xa3a79c,
  black = 0x101518,
  slate = 0x394248
const period = 27.4,
  cue = 7.4
const reach = -0.09,
  eye = 0.667,
  side = 0.157
const skull = [reach, eye, side]
const angle = 0.923,
  length = 0.395
const edge = 0.527
function bill(s, h = 0, z = 0) {
  return [
    reach - s * Math.cos(angle) - h * Math.sin(angle),
    eye - s * Math.sin(angle) + h * Math.cos(angle),
    side + z,
  ]
}

function body(m) {
  const n = m.world.cpu ? 16 : 28
  const down = (x, y, z, k) =>
    color(white).lerp(color(pearl), 0.11 * random(k) + 0.64 * (1 - ease(y - 0.45 * x, 0.238, 0.476)))
  bind(
    sweep(
      m,
      [
        [-0.235, 0.232, 0, 0.006],
        [-0.17, 0.271, 0, 0.072, 0.058],
        [-0.081, 0.331, 0, 0.132, 0.089],
        [0.011, 0.393, 0, 0.163, 0.108],
        [0.086, 0.446, 0, 0.151, 0.111],
        [0.145, 0.49, 0, 0.121, 0.085],
        [0.186, 0.54, 0, 0.071, 0.06],
        [0.192, 0.577, 0, 0.009],
      ],
      down,
      n
    ),
    1
  )
  const neck = sweep(
    m,
    [
      [0.1, 0.412, 0, 0.086, 0.08],
      [0.142, 0.481, 0, 0.093, 0.084],
      [0.171, 0.553, 0.009, 0.069, 0.065],
      [0.188, 0.626, 0.018, 0.053],
      [0.186, 0.7, 0.036, 0.042],
      [0.166, 0.761, 0.06, 0.036],
      [0.13, 0.8, 0.085, 0.032],
      [0.084, 0.811, 0.105, 0.03],
      [0.035, 0.797, 0.121, 0.029],
      [-0.012, 0.763, 0.139, 0.028],
      [-0.054, 0.715, 0.151, 0.032],
      [-0.084, 0.674, side, 0.039],
    ],
    (x, y, z, k) => color(white).lerp(color(pearl), 0.12 * random(k) + 0.34 * (1 - ease(y, 0.51, 0.84))),
    n
  )
  chain(neck, n, [1, 2, 3], [0.21, 0.63, 1])
  // Wisps breaking the outline on the outside of the bow.
  for (let i = -2; i <= 2; i++) {
    const z = 0.1 + 0.013 * i,
      h = 0.014 * Math.abs(i)
    const plume = sweep(
      m,
      [
        [0.044, 0.815 - h, z, 0.006],
        [0.084, 0.841 - h, z, 0.011, 0.009],
        [0.133, 0.851 - h, z, 0.01],
        [0.185, 0.842 - h, z, 0.007],
        [0.23 - 0.019 * i * i, 0.803 - h, z, 0.0003],
      ],
      i % 2 ? 0xeee8cf : white,
      8
    )
    bind(plume, 2, 7, (x) => ease(x, 0.09, 0.2))
  }
}

function foot(m, d) {
  const z = 0.052 * d
  const leg = sweep(
    m,
    [
      [0, 0.006, z, 0.011],
      [-0.007, 0.037, z, 0.007],
      [-0.027 + 0.012 * d, 0.109, z, 0.006],
      [-0.026 + 0.012 * d, 0.123, z, 0.011],
      [-0.022 + 0.012 * d, 0.135, z, 0.008],
      [0.027 + 0.012 * d, 0.237, z, 0.009],
      [0.044, 0.261, z, 0.022],
      [0.059, 0.316, z, 0.034],
    ],
    (x, y, z, k) => color(k % 5 ? 0xd58246 : 0xf5ba6f).lerp(color(white), ease(y, 0.234, 0.266)),
    10
  )
  bind(leg, 0, 1, (x, y) => ease(y, 0.112, 0.262))
  for (const [dx, dz] of [
    [-0.039, 0.006],
    [0.056, -0.024],
    [0.077, 0.003],
    [0.062, 0.032],
  ]) {
    const radii = [0.008, 0.006, 0.004, 0.005, 0.003, 0.0002]
    rings(
      m,
      radii.length,
      8,
      (i, a) => {
        const r = radii[i],
          u = i / 5
        const q = (r * Math.sin(a)) / Math.hypot(dx, dz)
        return [u * dx - q * dz * d, r * (1 + Math.cos(a)), z + u * dz * d + q * dx]
      },
      (x, y, z, k) => color(k >= 32 ? 0x754327 : 0xe8a45f)
    )
  }
}

function wing(m, d) {
  const start = m.shapes.length
  // Stagger the black flights at the tail, under the pale scapulars.
  for (let i = 0; i < 10; i++) {
    const u = i / 9
    const x = -0.349 + 0.18 * u ** 1.8,
      y = 0.018 + 0.149 * (1 - u) ** 6 + 0.119 * u ** 2.45
    const z = 0.069 + 0.058 * Math.sin(2.68 * u)
    sweep(
      m,
      [
        [0.106, 0.469 - 0.077 * u, 0.071 * d, 0.01],
        [-0.003, 0.439 - 0.092 * u, z * d, 0.046, 0.014],
        [-0.112 + 0.043 * u, 0.357 - 0.099 * u, z * d, 0.049, 0.016],
        [mix(-0.12, x, 0.48), mix(0.316 - 0.09 * u, y, 0.48), 0.91 * z * d, 0.037, 0.013],
        [x + 0.04, y + 0.04, 0.74 * z * d, 0.018, 0.007],
        [x, y, 0.62 * z * d, 0.0006],
      ],
      (x, y, z, k) => color(black).lerp(color(slate), (k % 8 === 0 ? 0.4 : 0.08) + random(i, k) * 0.13),
      8
    )
  }
  // The upper edge of this exposed primary is also the path of the bill.
  const rows = [
    [0.08, 0.463, 0.094, 0.006],
    [0.004, 0.47, 0.133, 0.043],
    [-0.101, 0.415, 0.152, 0.049],
    [-0.175, edge - 0.175, side, 0.039],
    [-0.284, edge - 0.284, side, 0.038],
    [-0.315, 0.201, 0.136, 0.027],
    [-0.355, 0.153, 0.091, 0.0004],
  ]
  rings(
    m,
    rows.length,
    12,
    (i, a) => {
      const [x, y, z, r] = rows[i]
      return [x, y - r * (1 - Math.cos(a)), d * z - 0.36 * r * Math.sin(a)]
    },
    (x, y, z, k) => color(k % 6 === 3 ? slate : black).multiplyScalar(0.77 + 0.18 * random(k))
  )
  sweep(
    m,
    [
      [0.148, 0.488, 0.059 * d, 0.003],
      [0.099, 0.468, 0.084 * d, 0.106, 0.042],
      [0.063, 0.449, 0.085 * d, 0.117, 0.049],
      [0.015, 0.433, 0.088 * d, 0.124, 0.054],
      [-0.046, 0.412, 0.087 * d, 0.115, 0.052],
      [-0.098, 0.393, 0.083 * d, 0.094, 0.046],
      [-0.182, 0.321, 0.068 * d, 0.003],
    ],
    (x, y, z) => color(black).lerp(color(white), ease(y - 0.4 * x, 0.402, 0.459)),
    24
  )
  for (let i = 0; i < 9; i++) {
    const u = i / 8,
      z = 0.116 + 0.034 * Math.sin(Math.PI * u)
    const x = -0.188 + 0.237 * u,
      y = 0.382 + 0.095 * u + 0.018 * Math.sin(4 * u)
    sweep(
      m,
      [
        [0.131, 0.539 - 0.052 * u, 0.061 * d, 0.01],
        [mix(0.131, x, 0.32), mix(0.602, y, 0.32) - 0.06 * u, 0.91 * z * d, 0.028, 0.013],
        [mix(0.131, x, 0.69), mix(0.602, y, 0.69) - 0.025 * u, z * d, 0.027, 0.012],
        [x + 0.013, y + 0.019, z * d, 0.017, 0.009],
        [x, y, 0.96 * z * d, 0.0005],
      ],
      (x, y, z, k) =>
        color(white).lerp(color(pearl), 0.19 * random(i, k) + 0.43 * (1 - ease(y, 0.39, 0.53))),
      8
    )
  }
  assign(m, start, 1)
}

function head(m) {
  const start = m.shapes.length
  m.oval(skull, [0.076, 0.05, 0.05], white, [0, 0, 0.82], 24)
  for (const d of [-1, 1]) {
    m.oval(bill(0.017, 0.012, 0.044 * d), [0.028, 0.01, 0.005], 0x544d41, [0, 0, 0.77], 14)
    const first = m.shapes.length
    m.oval(bill(0.006, 0.009, 0.048 * d), [0.014, 0.014, 0.006], 0xc69654, [], 16)
    m.oval(bill(0.008, 0.009, 0.052 * d), [0.01, 0.01, 0.005], black, [], 16)
    m.luminous(m.oval(bill(0.008, 0.015, 0.056 * d), [0.0035, 0.0035, 0.002], white, [], 10))
    assign(m, first, 6)
    const upper = d > 0
    const profile = [
      [0.037, 0.018, 0.024],
      [0.067, 0.022, 0.023],
      [0.105, 0.019, 0.018],
      [0.241, 0.011, 0.01],
      [0.35, 0.004, 0.004],
      [upper ? length : length - 0.016, 0.00025, 0.00025],
    ]
    const jaw = rings(
      m,
      profile.length,
      12,
      (i, a) => {
        const [s, h, r] = profile[i]
        return bill(
          s,
          d * ((s === length ? 0 : 0.00025) + h * Math.max(0, d * Math.cos(a))),
          -r * Math.sin(a)
        )
      },
      (x, y, z, k) =>
        color(k % 6 === 3 ? 0x87351f : upper ? 0xe57638 : 0xbc4928).lerp(
          color(0xffb774),
          k % 6 === 0 ? 0.61 : 0.09
        )
    )
    bind(jaw, upper ? 3 : 4)
    m.oval(bill(0.091, 0.01, 0.017 * d), [0.012, 0.003, 0.002], 0x893622, [0, 0, angle], 10)
  }
  assign(m, start, 3)
}

function pose(a, t) {
  const { id, phase, b } = a
  const breath = Math.sin(t * 3.03 + phase)
  pivot(b[1], b[0], [0, 0.26, 0], 0.012 * breath, 0, 0.009 * breath, 0, 0.003 * breath)
  const u = (t % period) - cue
  const touch = pulse(u, -1.02, 0, 1.54, 2.42)
  const stroke = ease(u, 0, 1.54)
  const nibble = Math.sin(4 * Math.PI * stroke) ** 2
  const look = pulse(u, 8.1, 8.76, 10.33, 11.36)
  const tilt = mix(0.032 * drift(t, id, 1, 1.72) - 0.19 * look, 0.215 + 0.014 * nibble, touch)
  const x = mix(-0.198, -0.267, stroke)
  const dx = touch * (x + length * Math.cos(angle + tilt) - reach)
  const dy = touch * (edge + x + length * Math.sin(angle + tilt) - eye)
  pivot(b[2], b[1], [0.15, 0.638, 0.046], 0, 0, 0.033 * look, 0.47 * dx, 0.56 * dy + 0.009 * look)
  pivot(
    b[3],
    b[1],
    skull,
    0,
    (1 - touch) * (0.061 * drift(t, id, 3, 2.1) + 0.32 * look),
    tilt,
    dx,
    dy + 0.018 * look
  )
  pivot(b[4], b[3], bill(0.046), 0, 0, mix(0.109 + 0.022 * breath, 0.017 * nibble, touch))
  const close = 0.97 * blink(t, id)
  b[6]
    .makeScale(1, 1 - close, 1)
    .setPosition(0, eye * close, 0)
    .premultiply(b[3])
  pivot(
    b[7],
    b[2],
    [0.082, 0.825, 0.1],
    0,
    0.08 * breath,
    0.085 * Math.sin(t * 4.6 + phase) - 0.12 * touch
  )
}

export function preen(w) {
  const m = new Model(w, 913, 450, 'Аист, чистящий крыло')
  body(m)
  head(m)
  for (const d of [-1, 1]) {
    foot(m, d)
    wing(m, d)
  }
  animateModel(m, pose, {
    beast: {
      kind: 'bird',
      reach,
      eye,
      voice: ['silk', 7, 0.16, period, 1.31],
      voiceCue: [period, cue],
      voicePoint: bill(length),
      voiceJoint: 3,
    },
  })
  const bird = m.place(1, 0, 0, 0)
  bird.position.set(0, 0, 0)
  return bird
}
