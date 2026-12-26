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
        ],
        (_, y) => color(y < 0.144 ? 0x782c21 : y < 0.159 ? brass : 0x453e2d),
        12
      ),
      foot,
      2,
      (_, y) => MathUtils.smoothstep(y, 0.13, 0.46)
    )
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
        return color(j < 2 ? soot : trim ? brass : top ? 0x425331 : pine).multiplyScalar(
          0.91 + 0.19 * fold(j, a) + 0.069 * sin(i * 34)
        )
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
  const start = m.shapes.length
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
    48,
    (j, t) => {
      const [z, y, w, h] = rows[j],
        f = 1 + 0.026 * cos(11 * t + 0.43 * j) + 0.017 * sin(16 * t)
      return [w * cos(t) * f, y + h * sin(t) * f, z + 0.024 * sin(t) + 0.018 * cos(t * 2)]
    },
    (_, y, z, i) =>
      color(i < 336 ? linen : i < 384 ? brass : i < 480 ? 0xbfb298 : soot).multiplyScalar(
        0.91 + 0.09 * cos((i * TAU * 11) / 48) + 0.047 * sin(85 * y + 14 * z)
      )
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
    48,
    (j, t) => {
      const [z, r] = disc[j],
        h = sin(t)
      return [
        0.119 * r * cos(t) * (1 + 0.19 * h),
        1.605 + 0.128 * r * (h - 0.35 * Math.max(0, h) ** 14),
        z + 0.009 * r * h,
      ]
    },
    (_, y, z, i) =>
      color(i < 144 ? 0x472218 : i < 192 ? 0x945338 : 0xce8d57).multiplyScalar(
        0.95 + 0.13 * cos(i * PI) + 0.07 * sin(i * 13)
      )
  )
  for (const d of [-1, 1]) {
    const x = d * 0.049
    m.oval([x, 1.625, 0.266], [0.04, 0.045, 0.017], 0x502f22, [], 14)
    const eye = m.shapes.length
    m.oval([x, 1.625, 0.278], [0.03, 0.033, 0.016], 0xf6bb4f, [], 13)
    m.oval([x, 1.625, 0.287], [0.022, 0.026, 0.012], 0x191415, [], 12)
    m.oval([x - 0.006, 1.634, 0.299], [0.006, 0.007, 0.003], linen, [], 7)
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
      0xe5b173,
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
        0x673620,
        5,
        5
      )
    }
  }
  bind(
    sweep(
      m,
      [
        [0, 1.565, 0.252, 0.027],
        [0, 1.566, 0.293, 0.024, 0.015],
        [0, 1.56, 0.326, 0],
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
      [0, 1.594, 0.289, 0.028, 0.024],
      [0, 1.574, 0.318, 0.017, 0.015],
      [0, 1.538, 0.331, 0],
    ],
    (x, y) => color(y < 1.56 ? soot : horn),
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
  )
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
      p = (h) => [x + 0.091 * sin(a), h, z + 0.091 * cos(a)]
    m.rod(p(0.836), p(1.011), 0.008, 0.007, brass, 6)
  }
  m.rod(base, [x, 0.905, z], 0.031, 0.026, linen, 10)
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
    origin: [0, 1.57, 0.303],
    joint: 3,
    animate({ b }, t, step, signal) {
      pivot(
        b[3],
        b[2],
        throat,
        0.07 * cos(step * 2) - 0.146 * signal,
        0.46 * drift(t, 98, 1, 2.43),
        0.1 * sin(t * 1.41)
      )
      const shut = blink(t, 98) * 0.96
      b[4]
        .makeScale(1, 1 - shut, 1)
        .setPosition(0, 1.625 * shut, 0)
        .premultiply(b[3])
      pivot(b[5], b[3], [0, 1.564, 0.258], 0.47 * signal)
      pivot(b[6], b[2], [0.213, 1.252, 0.044], 0.071 * cos(step) - 0.17 * signal)
      pivot(
        b[7],
        b[6],
        grip,
        0.133 * sin(step - 0.4) + 0.17 * signal,
        0.14 * sin(0.85 * t),
        0.068 * cos(step)
      )
      pivot(b[8], b[7], [0.313, 0.9, 0.393], 0.23 * cos(19 * t), 0, 0.15 * sin(15 * t))
    },
  }
}
