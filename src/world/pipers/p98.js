import { nativeDigit, nativePalm } from '../nativeHand.js'
import { nativeSpan, tubeDigit } from '../nativeSpan.js'
import { supporting } from '../cast.js'
import { MathUtils } from 'three'
import { TAU, color } from '../../paint.js'
import { assign, bind, blink, drift, pivot } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

const { sin, cos, abs, PI } = Math
const brass = 0xc8984f,
  soot = 0x251a17,
  horn = 0x916139,
  linen = 0xece2c4,
  pine = 0x274032
const grip = [0.313, 1.19, 0.393],
  flame = [grip[0], 0.946, grip[2]],
  wick = [grip[0], 0.904, grip[2]],
  mouth = [0, 1.564, 0.285],
  jaw = [0, 1.564, 0.258],
  throat = [0, 1.48, 0.069]

function habit(m) {
  for (const d of [-1, 1]) {
    const x = 0.139 * d,
      foot = d < 0 ? 19 : 22
    bind(
      sweep(
        m,
        [
          [x, 0.07, -0.086, 0],
          [x, 0.074, -0.065, 0.057, 0.071],
          [x, 0.077, 0.002, 0.065, 0.077],
          [x, 0.044, 0.097, 0.064, 0.044],
          [x + 0.013 * d, 0.031, 0.179, 0.047, 0.031],
          [x + 0.032 * d, 0.049, 0.232, 0.025, 0.024],
          [x + 0.041 * d, 0.098, 0.276, 0],
        ],
        (x, y) => color(y < 0.018 ? soot : 0x782c21),
        12,
        [0, 1, 0]
      ),
      foot
    )
    for (const toe of [-1, 1]) {
      const u = x + 0.024 * d + 0.027 * toe
      bind(
        sweep(
          m,
          [
            [u, 0.069, 0.166, 0.016],
            [u, 0.068, 0.207, 0.017, 0.013],
            [u + 0.011 * d, 0.06, 0.247, 0.012, 0.011],
            [u + 0.009 * d, 0.034, 0.266, 0],
          ],
          (_, y, z) => color(z < 0.224 ? 0x9b5a32 : y > 0.053 ? horn : soot),
          8,
          [0, 1, 0]
        ),
        foot
      )
    }
    bind(
      sweep(
        m,
        [
          [x, 0.055, 0, 0.044],
          [x, 0.127, -0.01, 0.054],
          [x, 0.149, -0.01, 0.072],
          [x, 0.155, -0.01, 0.064],
          [x, 0.226, -0.02, 0.069],
          [x, 0.322, 0, 0.084],
          [x, 0.39, 0.027, 0.088],
          [x, 0.508, 0, 0.098],
        ].reverse(),
        (_, y) => color(y < 0.144 ? 0x782c21 : y < 0.159 ? brass : 0x453e2d),
        12
      ),
      foot,
      2,
      (_, y) => MathUtils.smoothstep(y, 0.13, 0.46)
    )
    nativeSpan(m.shapes.at(-1), supporting(), 10, 12)
  }
  // Rows of gilt lozenges run around the fluted hem and the shorter mantle.
  const skirt = [
    [0.38, 0],
    [0.37, 0.27],
    [0.355, 0.296],
    [0.37, 0.304],
    [0.388, 0.306],
    [0.404, 0.303],
    [0.42, 0.3],
    [0.44, 0.298],
    [0.46, 0.29],
    [0.56, 0.265],
    [0.81, 0.215],
    [0.99, 0.18],
    [1.18, 0.212],
    [1.33, 0.175],
    [1.4, 0],
  ]
  const cape = [
    [0.886, 0],
    [0.886, 0.258],
    [0.88, 0.291],
    [0.894, 0.303],
    [0.91, 0.301],
    [0.928, 0.297],
    [0.944, 0.295],
    [0.962, 0.292],
    [0.978, 0.29],
    [1.115, 0.291],
    [1.261, 0.307],
    [1.336, 0.296],
    [1.397, 0.234],
    [1.447, 0.157],
    [1.48, 0.105],
    [1.49, 0],
  ]
  for (const rows of [skirt, cape]) {
    const top = rows === cape,
      n = m.world.cpu ? 48 : 72
    const fold = (j, t) => cos(12 * t + 0.138 * j) + 0.43 * sin(17 * t - 0.19 * j)
    rings(
      m,
      rows.length,
      n,
      (j, t) => {
        const [y, r] = rows[j],
          f = r * (1 + 0.059 * fold(j, t)),
          k = cos(t)
        const lift =
          (top ? 0.139 * k + 0.038 * cos(6 * t) : 0.031 * k + 0.012 * sin(5 * t)) *
          (1 - MathUtils.smoothstep(j, 8, 13))
        return [f * sin(t), y + lift, f * k * (top ? 0.91 : 0.95) + (top ? 0.047 * k * k - 0.03 : -0.017)]
      },
      (x, y, z, i) => {
        const j = Math.floor(i / n),
          a = (i * TAU) / n,
          trim = j === 3 || j === 8 || abs(j - 5.5) * 0.84 < cos(a * 12) + 0.52
        const warp = sin(a * 23 + 0.042 * j + 0.26 * sin(a * 7)),
          weft = cos(2.14 * j + 2 * a)
        return color(
          j < 2 ? soot : trim ? (j === 8 ? 0xa87b43 : brass) : top ? 0x425331 : pine
        ).multiplyScalar(0.91 + 0.16 * fold(j, a) + 0.08 * warp + 0.05 * weft)
      }
    )
  }
  for (const d of [-1, 1]) {
    m.curl(
      [
        [0, 1.36, 0.268],
        [0.119 * d, 1.401, 0.205],
        [0.178 * d, 1.43, 0.074],
        [0.14 * d, 1.438, -0.071],
        [0, 1.433, -0.152],
      ],
      [0.011, 0.013, 0.01, 0.011, 0.009],
      brass,
      16,
      6
    )
  }
  m.oval([0, 1.357, 0.27], [0.051, 0.06, 0.021], brass, [], 12)
  m.oval([0, 1.357, 0.287], [0.031, 0.045, 0.014], 0x91291d, [], 10)
}

function keeper(m) {
  const start = m.shapes.length,
    n = m.world.cpu ? 36 : 56
  // A linen coif folded back over the nape and turned under at the face.
  const rows = [
    [-0.21, 1.481, 0, 0],
    [-0.193, 1.537, 0.119, 0.149],
    [-0.124, 1.571, 0.165, 0.224],
    [0.013, 1.6, 0.182, 0.237],
    [0.12, 1.609, 0.171, 0.219],
    [0.207, 1.61, 0.16, 0.193],
    [0.242, 1.61, 0.145, 0.17],
    [0.245, 1.61, 0.138, 0.165],
    [0.236, 1.61, 0.128, 0.157],
    [0.242, 1.61, 0.121, 0.144],
    [0.212, 1.61, 0.112, 0.131],
    [0.189, 1.61, 0, 0],
  ]
  rings(
    m,
    rows.length,
    n,
    (j, t) => {
      const [z, y, w, h] = rows[j],
        f = 1 + 0.026 * cos(11 * t + 0.43 * j) + 0.017 * sin(16 * t)
      return [w * cos(t) * f, y + h * sin(t) * f, z + 0.024 * sin(t) + 0.018 * cos(t * 2)]
    },
    (_, y, z, i) => {
      const row = Math.floor(i / n),
        a = ((i % n) * TAU) / n
      return color(row < 7 ? linen : row === 7 ? brass : row < 10 ? 0xbfb298 : soot).multiplyScalar(
        0.88 + 0.09 * cos(11 * a + 0.43 * row) + 0.05 * sin(85 * y + 14 * z) + 0.06 * sin(a)
      )
    }
  )
  // A heart-shaped facial disc with a dark border of interrupted rays.
  const disc = [
    [0.19, 1],
    [0.228, 1.04],
    [0.243, 1],
    [0.255, 0.92],
    [0.26, 0.82],
    [0.268, 0.58],
    [0.273, 0.34],
    [0.274, 0],
  ]
  rings(
    m,
    disc.length,
    n,
    (j, t) => {
      const [z, r] = disc[j],
        h = sin(t)
      return [
        0.119 * r * cos(t) * (1 + 0.27 * h),
        1.605 + 0.128 * r * (h - 0.39 * Math.max(0, h) ** 14),
        z + 0.009 * r * h + 0.004 * r * cos(t * 2),
      ]
    },
    (_, y, z, i) => {
      const row = Math.floor(i / n),
        a = ((i % n) * TAU) / n,
        ruff = cos(19 * a + 0.39 * row) + 0.32 * cos(7 * a - 0.27 * row)
      return color(
        row < 2 ? 0x482b20 : row === 2 ? 0x946245 : row === 3 ? 0xc4a276 : 0xe7ce9e
      ).multiplyScalar(0.96 + (row < 6 ? 0.17 : 0.05) * ruff - 0.08 * sin(a))
    }
  )
  for (const d of [-1, 1]) {
    const x = d * 0.049
    m.oval([x, 1.625, 0.265], [0.038, 0.041, 0.019], 0xa6825c, [], 14)
    const eye = m.shapes.length
    m.oval([x, 1.625, 0.279], [0.029, 0.032, 0.015], 0x63452b, [], 13)
    m.oval([x, 1.625, 0.287], [0.025, 0.027, 0.011], 0x191415, [], 12)
    m.oval([x - 0.007, 1.634, 0.297], [0.004, 0.005, 0.003], 0xe8d5a8, [], 7)
    assign(m, eye, 4)
    m.curl(
      [
        [0, 1.599, 0.277],
        [x * 0.38, 1.651, 0.28],
        [x, 1.672, 0.27],
        [x * 1.64, 1.679, 0.252],
        [x * 2, 1.698, 0.243],
      ],
      [0.004, 0.012, 0.014, 0.011, 0],
      0xefdbb7,
      12,
      7
    )
    for (let j = 0; j < 5; j++) {
      const a = 0.26 * j + 0.14
      m.curl(
        [
          [d * 0.057 * sin(a), 1.598 - 0.064 * cos(a), 0.271],
          [d * 0.077 * sin(a), 1.593 - 0.081 * cos(a), 0.263],
          [d * 0.105 * sin(a), 1.592 - 0.107 * cos(a), 0.247],
        ],
        [0, 0.006, 0.001],
        j % 2 ? 0x97734f : 0xb18d61,
        5,
        5
      )
    }
  }
  bind(
    sweep(
      m,
      [
        [0, 1.565, 0.252, 0.023],
        [0, 1.562, 0.285, 0.018, 0.015],
        [0, 1.552, 0.309, 0.009, 0.009],
        [0, 1.548, 0.319, 0],
      ],
      0x4a2e22,
      10,
      [0, 1, 0]
    ),
    5
  )
  sweep(
    m,
    [
      [0, 1.608, 0.26, 0.022],
      [0, 1.592, 0.29, 0.023, 0.021],
      [0, 1.574, 0.316, 0.017, 0.013],
      [0, 1.551, 0.326, 0.008, 0.006],
      [0, 1.541, 0.321, 0],
    ],
    (x, y) => color(y < 1.555 ? 0x53372a : y < 1.58 ? horn : 0xb79261),
    12,
    [1, 0, 0]
  )
  assign(m, start, 3)
  // The tail of the coif is held under the collar by its weight.
  const tail = sweep(
    m,
    [
      [0, 1.65, -0.115, 0.063, 0.044],
      [0, 1.54, -0.198, 0.114, 0.046],
      [0, 1.432, -0.247, 0.107, 0.035],
      [0, 1.337, -0.298, 0.108, 0.032],
      [0, 1.244, -0.339, 0.114, 0.029],
      [0, 1.127, -0.352, 0.089, 0.023],
      [0, 1.063, -0.361, 0.051, 0.018],
      [0, 1.01, -0.356, 0.012, 0.011],
    ],
    (_, y, z, i) => color(y < 1.08 ? brass : linen).multiplyScalar(0.86 + 0.13 * sin(i * 1.57 + 5 * y)),
    24
  )
  bind(tail, 2, 3, (_, y) => MathUtils.smoothstep(y, 1.35, 1.64))
  m.oval([0, 1.003, -0.356], [0.023, 0.031, 0.022], brass, [], 10)
}

function lantern(m) {
  const start = m.shapes.length
  const [x, y, z] = grip
  bind(
    sweep(
      m,
      [
        [0.14, 1.292, 0.019, 0.09],
        [0.248, 1.223, 0.05, 0.123],
        [0.293, 1.109, 0.115, 0.127],
        [0.305, 1.09, 0.187, 0.106],
        [x, 1.128, 0.259, 0.078],
        [x, 1.137, 0.279, 0.087],
        [x, 1.149, 0.296, 0.08],
        [x, 1.151, 0.301, 0],
      ],
      (x, y, z, i) =>
        color(i < 80 ? pine : i < 112 ? brass : soot).multiplyScalar(0.97 + 0.14 * sin(1.57 * i)),
      16,
      [1, 0, 0]
    ),
    2,
    6,
    (x, y, z, i) => MathUtils.smoothstep(Math.floor(i / 16), 0, 3)
  )
  nativeSpan(m.shapes.at(-1), supporting(), 0, 16, 0, 7, 3)
  sweep(
    m,
    [
      [x, 1.14, 0.242, 0.041],
      [x, 1.176, 0.321, 0.032],
      [x, 1.2, 0.357, 0.049, 0.027],
      [x, 1.21, 0.383, 0.042, 0.018],
      [x, 1.21, 0.393, 0],
    ],
    horn,
    12,
    [0, 1, 0]
  )
  nativePalm(m.shapes.at(-1), supporting(), 12)
  for (const k of [-1, 0, 1]) {
    const u = x + 0.03 * k
    sweep(
      m,
      [
        [u, 1.198, 0.362, 0.015],
        [u, 1.213, 0.392, 0.016],
        [u, 1.208, 0.413, 0.013],
        [u, 1.19, 0.424, 0.011],
        [u, 1.168, 0.417, 0.007],
        [u, 1.16, 0.39, 0],
      ],
      (_, y, z, i) => color(i < 24 ? 0xb77c42 : soot),
      8
    )
    nativeDigit(m.shapes.at(-1), supporting(), 8, k + 2)
  }
  m.curl(
    [
      [0.28, 1.18, 0.337],
      [0.259, 1.169, 0.376],
      [0.267, 1.187, 0.399],
      [0.293, 1.196, 0.402],
    ],
    [0.019, 0.015, 0.011, 0],
    horn,
    10,
    7
  )
  tubeDigit(m.shapes.at(-1), supporting(), 0)
  assign(m, start, 6)
  const lamp = m.shapes.length
  m.ring([x, y - 0.062, z], 0.062, 0.008, brass, [0, 0, 0], 20)
  const base = [x, 0.841, z]
  m.lathe(
    base,
    [
      [0, -0.112],
      [0.025, -0.083],
      [0.013, -0.069],
      [0.092, -0.037],
      [0.102, -0.025],
      [0.1, 0],
      [0, 0.008],
    ],
    0x624330,
    12
  )
  m.lathe(
    base,
    [
      [0, 0.162],
      [0.102, 0.165],
      [0.106, 0.183],
      [0.075, 0.19],
      [0.038, 0.227],
      [0.018, 0.27],
      [0, 0.27],
    ],
    0x486153,
    12
  )
  for (const h of [0.828, 0.845, 1.016, 1.076])
    m.ring([x, h, z], h > 1.05 ? 0.036 : 0.099, 0.006, brass, undefined, 12)
  for (let k = 0; k < 6; k++) {
    const a = ((k + 0.5) * PI) / 3,
      p = (h, r) => [x + r * sin(a), h, z + r * cos(a)]
    m.rod(p(0.836, 0.091), p(1.011, 0.091), 0.008, 0.007, k % 2 ? brass : horn, 6)
    m.rod(p(0.849, 0.091), p(0.866, 0.091), 0.013, 0.01, 0x9a6941, 6)
    m.oval(p(1.069, 0.066), [0.009, 0.006, 0.009], soot, [], 6)
  }
  m.rod(base, [x, 0.905, z], 0.031, 0.026, linen, 10)
  m.rod([x, 0.902, z], [x + 0.004, 0.917, z], 0.004, 0.003, soot, 6)
  const light = sweep(
    m,
    [
      [x, 0.899, z, 0],
      [x, 0.915, z, 0.032],
      [x + 0.006, 0.939, z, 0.023],
      [x - 0.005, 0.97, z, 0.012],
      [x + 0.009, 0.994, z, 0],
    ],
    (_, y) => color(y < 0.91 || y > 0.96 ? 0xff9c30 : 0xfff9be),
    10
  )
  m.luminous(light)
  bind(light, 7, 8, (_, y) => MathUtils.smoothstep(y, 0.9, 0.966))
  assign(m, lamp, 7)
}

export default function sculpt(m) {
  habit(m)
  keeper(m)
  lantern(m)
  return {
    name: 'Сипуха с фонарём',
    voice: 'owl',
    rate: 0.91,
    gain: 0.146,
    origin: mouth,
    joint: 5,
    grip: { slot: 7, point: flame },
    light: { slot: 8, point: flame },
    animate({ b }, t, step, signal) {
      const watch = drift(t, 98, 1, 2.43, 0.31),
        listen = drift(t, 98, 2, 3.3, 0.38),
        glance = MathUtils.smootherstep(watch, 0.38, 0.71),
        call = MathUtils.smoothstep(signal, 0.26, 0.94)
      pivot(
        b[3],
        b[2],
        throat,
        0.024 * cos(step * 2) + 0.14 * glance - 0.139 * call,
        0.34 * watch + 0.085 * listen,
        0.018 * sin(step) + 0.111 * listen - 0.065 * call,
        0.012 * listen,
        0.015 * call,
        0.02 * call
      )
      const shut = blink(t, 98) * 0.96
      b[4]
        .makeScale(1, 1 - shut, 1)
        .setPosition(0, 1.625 * shut, 0)
        .premultiply(b[3])
      pivot(b[5], b[3], jaw, call * (0.51 + 0.034 * sin(t * 29)))
      pivot(b[6], b[2], [0.213, 1.252, 0.044], 0.048 * cos(step) - 0.086 * signal - 0.072 * glance)
      pivot(
        b[7],
        b[6],
        grip,
        0.101 * sin(step - 0.53) + 0.085 * signal,
        0.088 * sin(0.85 * t),
        0.048 * cos(step - 0.24)
      )
      pivot(b[8], b[7], wick, 0.16 * cos(19 * t) - 0.16 * cos(step), 0, 0.13 * sin(15 * t))
    },
  }
}
