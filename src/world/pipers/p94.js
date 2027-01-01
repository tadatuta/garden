import { nativePad, nativePalm } from '../nativeHand.js'
import { nativeSpan, tubeDigit } from '../nativeSpan.js'
import { supporting } from '../cast.js'
import { MathUtils } from 'three'
import { color } from '../../paint.js'
import { assign, bind, blink, drift, pivot, random } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

const { sin, cos } = Math,
  smooth = MathUtils.smoothstep
const soot = 0x211d1b,
  linen = 0xddd6b4,
  hinge = [0, 1.655, 0.029],
  wick = [-0.291, 2.474, 0.502],
  grip = [0.26, 0.767, -0.69]
const cloth = (x, y, z, i) => {
  const grain = 0.046 * sin(83 * (x + 0.7 * z) + 5 * sin(10 * y)) + 0.077 * random(i)
  return color(linen).lerp(color(0x8b8065), 0.31 - 0.48 * z + 0.1 * sin(29 * x + 6 * y) + grain)
}

function boot(m, d) {
  const x = 0.137 * d,
    foot = d < 0 ? 19 : 22
  const shoe = [
    [-0.134, 0.045, 0.004, 0.004],
    [-0.113, 0.049, 0.055, 0.042],
    [-0.072, 0.053, 0.067, 0.048],
    [-0.029, 0.061, 0.072, 0.057],
    [0.023, 0.064, 0.076, 0.059],
    [0.074, 0.047, 0.079, 0.045],
    [0.125, 0.041, 0.075, 0.035],
    [0.173, 0.044, 0.055, 0.03],
    [0.206, 0.053, 0.028, 0.025],
    [0.219, 0.057, 0.001, 0.001],
  ]
  const sides = m.world.cpu ? 14 : 22
  bind(
    rings(
      m,
      shoe.length,
      sides,
      (j, a) => {
        const [z, y, w, h] = shoe[j],
          toe = smooth(z, 0.019, 0.22),
          c = cos(a)
        const upper = c > 0 ? c ** 1.19 : c
        const welt = 1 + 0.046 * Math.exp(-26 * (c + 0.49) ** 2)
        return [x + 0.033 * d * toe - w * sin(a) * welt, y + h * upper, z]
      },
      (x, y, z, i) => {
        const edge = cos(((2 * Math.PI) / sides) * (i % sides))
        if (edge < -0.42) return color(0x171515).multiplyScalar(0.89 + 0.23 * random(i))
        const shine = 0.13 + 0.34 * smooth(edge, 0.04, 0.95) + 0.1 * sin(46 * z + 31 * x)
        return color(0x171b24).lerp(color(0x42535c), shine + 0.13 * random(i))
      }
    ),
    foot
  )
  const shaft = [
    [x, 0.052, -0.052, 0.052, 0.038],
    [x, 0.091, -0.049, 0.071, 0.063],
    [x, 0.119, -0.047, 0.078, 0.064],
    [x, 0.137, -0.042, 0.073, 0.059],
    [x, 0.161, -0.042, 0.081, 0.064],
    [x + 0.006 * d, 0.192, -0.043, 0.078, 0.066],
    [x + 0.014 * d, 0.238, -0.028, 0.095, 0.083],
    [x + 0.019 * d, 0.286, -0.006, 0.102, 0.091],
    [x + 0.02 * d, 0.33, 0.029, 0.092, 0.086],
    [x + 0.023 * d, 0.358, 0.063, 0.103, 0.092],
    [x + 0.022 * d, 0.389, 0.085, 0.111, 0.104],
    [x + 0.019 * d, 0.42, 0.087, 0.106, 0.102],
    [x + 0.009 * d, 0.491, 0.062, 0.115, 0.113],
    [x, 0.57, 0.001, 0.111, 0.107],
  ]
  const hose = sweep(
    m,
    shaft.reverse(),
    (x, y, z, i) => {
      const a = ((2 * Math.PI) / sides) * (i % sides),
        crease = cos(118 * y + 2 * sin(a) + 0.9 * cos(3 * a))
      const blue = smooth(y, 0.078, 0.235)
      return color(0x141724)
        .lerp(color(0x0c4873), blue * (0.72 + 0.18 * cos(a - 0.65 * d)))
        .lerp(color(0x26769a), blue * (0.13 + 0.13 * crease) + 0.13 * random(i))
    },
    sides
  )
  bind(hose, foot, 2, (x, y) => smooth(y, 0.13, 0.46))
  nativeSpan(hose, supporting(), 10, sides)
}

function dress(m) {
  for (const d of [-1, 1]) boot(m, d)
  // A bellied linen coat, with the skirt hitched up over the knees.
  const coat = [
    [0.46, 0, 0],
    [0.414, 0.251, 0.207],
    [0.421, 0.28, 0.242],
    [0.438, 0.285, 0.254],
    [0.479, 0.291, 0.273],
    [0.61, 0.3, 0.3],
    [0.747, 0.293, 0.304],
    [0.876, 0.276, 0.274],
    [1.08, 0.244, 0.23],
    [1.23, 0.256, 0.218],
    [1.315, 0.226, 0.183],
    [1.36, 0.158, 0.143],
    [1.376, 0.121, 0.127],
  ]
  const section = (j, a, h = 0) => {
    const [y, w, b] = coat[j],
      lift = 1 - smooth(y, 0.45, 1.12),
      front = cos(a)
    const fold = 1 + (0.037 + 0.036 * lift) * sin(11 * a + 1.6 * y) + 0.02 * cos(17 * a - y)
    const split = Math.max(0, front) ** 43
    const throat = smooth(y, 0.82, 1.352)
    return [
      (w * fold + h) * sin(a),
      y + lift * (0.052 * front + 0.014 * sin(5 * a) + 0.044 * split),
      (b * fold + h) * front + 0.054 - 0.091 * y - 0.072 * throat * split,
    ]
  }
  const n = m.world.cpu ? 32 : 52
  rings(m, coat.length, n, section, (x, y, z, i) => {
    const angle = ((2 * Math.PI) / n) * (i % n)
    if (i < n * 2) return color(0x726349).multiplyScalar(0.87 + 0.19 * random(i))
    return cloth(x, y, z, i).lerp(color(0x4e4434), smooth(y, 0.86, 1.34) * Math.max(0, cos(angle)) ** 43)
  })
  const opening = [0.045, 0.088, 0.144, 0.223, 0.384, 0.531, 0.64]
  for (const d of [-1, 1]) {
    const edge = opening.map((a, j) => [...section(j + 6, d * a, 0.005), 0.005 + j * 0.0007])
    sweep(m, edge, d < 0 ? 0x9e9072 : 0xe4ddb6, 7, [1, 0, 0])
  }
  // Short cords bridge the deep opening visible on the bird's breast.
  for (let j = 3; j < 6; j++) {
    const a = opening[j],
      left = section(j + 6, -a * 0.91, 0.008),
      right = section(j + 6, a * 0.91, 0.009),
      middle = (left[2] + right[2]) * 0.5
    m.curl([left, [0.004, left[1] - 0.009, middle - 0.008], right], [0.005, 0.005, 0.005], 0xbeb48e, 6, 6)
  }
}

function pleat(m, rows, shade) {
  const n = m.world.cpu ? 16 : 24
  const g = sweep(
    m,
    rows,
    (x, y, z, i) => {
      const row = Math.floor(i / n),
        a = ((2 * Math.PI) / n) * (i % n)
      if (row >= rows.length - 2) return color(row === rows.length - 2 ? 0x625545 : soot)
      return cloth(x, y, z, i).multiplyScalar(shade * (0.946 + 0.09 * sin(7 * a + 0.36 * row)))
    },
    n,
    [1, 0, 0]
  )
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const row = Math.floor(i / n),
      [x, y, z] = rows[row],
      a = ((2 * Math.PI) / n) * (i % n),
      f = 0.073 * sin(7 * a + 0.36 * row) + 0.036 * cos(4 * a - 0.56 * row)
    p.setXYZ(
      i,
      p.getX(i) + (p.getX(i) - x) * f,
      p.getY(i) + (p.getY(i) - y) * f,
      p.getZ(i) + (p.getZ(i) - z) * f
    )
  }
  return nativeSpan(g, supporting(), 0, n, 0, rows.length - 1, 5)
}

function brand(m) {
  const start = m.shapes.length
  const sleeve = pleat(
    m,
    [
      [-0.142, 1.251, -0.046, 0.06],
      [-0.218, 1.228, -0.027, 0.11],
      [-0.26, 1.17, 0.005, 0.136],
      [-0.292, 1.089, 0.047, 0.15],
      [-0.32, 1.033, 0.087, 0.148],
      [-0.323, 0.987, 0.137, 0.139],
      [-0.333, 0.97, 0.208, 0.122],
      [-0.327, 0.995, 0.265, 0.093],
      [-0.32, 1.011, 0.301, 0.084],
      [-0.319, 1.02, 0.316, 0.085],
      [-0.314, 1.025, 0.324, 0.049],
    ],
    0.77
  )
  bind(sleeve, 2, 7, (x, y) => 1 - smooth(y, 1.147, 1.29))
  const shaft = (y) => [wick[0] + 0.014 * (y - wick[1]), y, wick[2] + (y - wick[1]) * 0.099]
  const stave = [
    [0.643, 0.002],
    [0.666, 0.012],
    [0.724, 0.018],
    [0.942, 0.016],
    [1.103, 0.021],
    [1.299, 0.021],
    [1.537, 0.019],
    [1.802, 0.021],
    [2.034, 0.016],
    [2.23, 0.016],
    [2.352, 0.016],
    [2.397, 0.024],
    [2.432, 0.031],
    [2.473, 0.029],
    [2.491, 0.022],
    [2.498, 0.002],
  ]
  const n = m.world.cpu ? 9 : 13
  rings(
    m,
    stave.length,
    n,
    (j, a) => {
      const [y, r] = stave[j],
        [x, , z] = shaft(y),
        char = smooth(y, 2.24, 2.46),
        bark = r * (1 + (0.054 + 0.102 * char) * sin(5 * a + y * 11))
      return [x + bark * sin(a), y, z + bark * cos(a)]
    },
    (x, y, z, i) => {
      const a = ((2 * Math.PI) / n) * (i % n),
        char = Math.max(smooth(y, 2.208, 2.413), 1 - smooth(y, 0.662, 0.92))
      return color(0x9e7137)
        .lerp(color(0xefd28a), 0.39 + 0.18 * cos(a + 0.6) + 0.17 * sin(5 * a + 2 * y))
        .lerp(color(0x34251f), char * (0.87 + 0.13 * random(i)))
    }
  )
  for (let k = 0; k < 6; k++) {
    const a = k * 2.3999,
      h = 0.024 + 0.056 * random(k, 21),
      x = wick[0] + 0.019 * sin(a),
      z = wick[2] + 0.02 * cos(a)
    m.curl(
      [
        [x, wick[1] - 0.076, z],
        [x + 0.012 * sin(a), wick[1] - 0.018, z + 0.012 * cos(a)],
        [x, wick[1] + h, z],
      ],
      [0.004, 0.011, 0.001],
      k % 2 ? 0x3e2b24 : 0x211716,
      7,
      6
    )
  }
  // Each finger passes in front of the pole and hooks back against the palm.
  m.oval([-0.337, 1.043, 0.355], [0.044, 0.076, 0.052], 0x302825, [], 11)
  nativePad(m.shapes.at(-1), supporting())
  for (let k = 0; k < 4; k++) {
    const y = 0.99 + 0.03 * k,
      [x, , z] = shaft(y)
    m.curl(
      [
        [x - 0.039, y, z - 0.024],
        [x - 0.032, y, z + 0.022],
        [x + 0.006, y + 0.005, z + 0.031],
        [x + 0.025, y + 0.005, z + 0.013],
        [x + 0.024, y, z - 0.012],
      ],
      [0.018, 0.019, 0.015, 0.013, 0.007],
      0x41342b,
      8,
      6
    )
    tubeDigit(m.shapes.at(-1), supporting(), 4 - k)
  }
  m.curl(
    [
      [-0.319, 1.094, 0.325],
      [-0.279, 1.087, 0.337],
      [-0.273, 1.057, 0.365],
    ],
    [0.026, 0.025, 0.01],
    0x524135,
    7,
    7
  )
  tubeDigit(m.shapes.at(-1), supporting(), 0)
  for (let k = 0; k < 3; k++) {
    const a = k * 2.3999,
      h = [0.264, 0.172, 0.112][k],
      reach = [0.009, 0.021, 0.028][k]
    const flame = rings(
      m,
      m.world.cpu ? 7 : 11,
      10,
      (j, t) => {
        const f = j / (m.world.cpu ? 6 : 10),
          r = (0.035 - 0.006 * k) * (1 - f) * (0.4 + sin(f * Math.PI) ** 0.76),
          twist = a + 1.71 * f
        return [
          wick[0] + reach * sin(twist) + 0.018 * f * f + r * sin(t),
          wick[1] - 0.006 + h * f,
          wick[2] + reach * cos(twist) + 0.69 * r * cos(t) - 0.067 * f * f,
        ]
      },
      (x, y, z, i) =>
        color(k === 0 ? 0xffd579 : 0xffaa35)
          .lerp(color(0xfff3b2), 0.8 * smooth(y, 2.49, 2.557))
          .lerp(color(0xb9411c), smooth(y, 2.57, 2.47 + h) * 0.73 + 0.08 * random(i))
    )
    m.luminous(flame)
    bind(flame, 7, k % 2 ? 8 : 9, (x, y) => smooth(y, 2.445, 2.56))
  }
  assign(m, start, 7)
}

function sleeve(m) {
  const start = m.shapes.length
  const linenSleeve = pleat(
    m,
    [
      [0.132, 1.297, -0.063, 0.06],
      [0.206, 1.254, -0.079, 0.109],
      [0.258, 1.186, -0.13, 0.142],
      [0.284, 1.108, -0.192, 0.145],
      [0.303, 0.984, -0.291, 0.132],
      [0.305, 0.876, -0.387, 0.109],
      [0.293, 0.825, -0.467, 0.103],
      [0.279, 0.804, -0.525, 0.084],
      [0.275, 0.796, -0.552, 0.079],
      [0.271, 0.796, -0.553, 0.049],
    ],
    1
  )
  bind(linenSleeve, 2, 10, (x, y) => 1 - smooth(y, 1.115, 1.306))
  const palm = [0.265, 0.768, -0.637]
  sweep(
    m,
    [
      [0.272, 0.8, -0.542, 0.041, 0.038],
      [0.27, 0.786, -0.574, 0.046, 0.035],
      [0.267, 0.775, -0.609, 0.048, 0.033],
      [...palm, 0.05, 0.032],
      [0.261, 0.766, -0.668, 0.039, 0.028],
      [0.26, 0.767, -0.69, 0.002, 0.002],
    ],
    (x, y, z, i) => color(0x302824).lerp(color(0x5e4c3d), 0.23 + 0.15 * sin(78 * x) + 0.22 * random(i)),
    13,
    [0, 1, 0]
  )
  nativePalm(m.shapes.at(-1), supporting(), 13)
  for (let k = 0; k < 4; k++) {
    const x = 0.232 + 0.021 * k,
      f = [0.004, 0.018, 0.022, 0.009][k]
    m.curl(
      [
        [x, 0.764, -0.65],
        [x, 0.738 - f, -0.66 - f * 0.4],
        [x - 0.004, 0.725 - f, -0.635],
        [x - 0.006, 0.738 - f, -0.604],
      ],
      [0.014, 0.014, 0.011, 0.005],
      k % 2 ? 0x4c3f34 : 0x41362d,
      9,
      6
    )
    tubeDigit(m.shapes.at(-1), supporting(), k + 1)
  }
  m.curl(
    [
      [0.225, 0.783, -0.599],
      [0.201, 0.764, -0.623],
      [0.215, 0.738, -0.647],
    ],
    [0.019, 0.016, 0.007],
    0x554438,
    8,
    6
  )
  tubeDigit(m.shapes.at(-1), supporting(), 0)
  assign(m, start, 10)
}

function ibis(m) {
  const start = m.shapes.length
  const head = [
    [1.249, -0.028, 0.102, 0.123],
    [1.348, -0.042, 0.112, 0.13],
    [1.418, -0.055, 0.106, 0.135],
    [1.474, -0.089, 0.108, 0.147],
    [1.523, -0.115, 0.123, 0.163],
    [1.561, -0.12, 0.14, 0.179],
    [1.612, -0.118, 0.155, 0.199],
    [1.662, -0.124, 0.156, 0.205],
    [1.711, -0.122, 0.142, 0.194],
    [1.757, -0.137, 0.113, 0.151],
    [1.791, -0.144, 0.078, 0.101],
    [1.809, -0.144, 0.034, 0.043],
    [1.814, -0.142, 0.001, 0.001],
  ]
  const sides = m.world.cpu ? 22 : 34
  const neck = rings(
    m,
    head.length,
    sides,
    (j, a) => {
      const [y, z, w, r] = head[j],
        c = cos(a),
        jaw = smooth(y, 1.42, 1.65) * (1 - smooth(y, 1.67, 1.77)),
        groove = -0.009 * sin(a) ** 10 + 0.009 * cos(6 * a + 5 * y) * jaw
      return [sin(a) * (w + groove), y + 0.023 * c * jaw, z + (r + groove) * c]
    },
    (x, y, z, i) => {
      const a = ((2 * Math.PI) / sides) * (i % sides),
        light = 0.18 * Math.max(0, cos(a)) + 0.19 * random(i),
        shadow = smooth(y - 0.25 * z + 0.026 * random(i), 1.47, 1.805)
      return color(0x524a37).lerp(color(0xae9f79), light).lerp(color(0x1b191b), shadow)
    }
  )
  bind(neck, 2, 3, (x, y) => smooth(y, 1.333, 1.552))
  // The upper beak rises sharply and the open lower mandible follows a shallower line.
  for (const upper of [false, true]) {
    const n = m.world.cpu ? 12 : 18,
      rows = m.world.cpu ? 12 : 19
    const bill = rings(
      m,
      rows,
      n,
      (j, a) => {
        const u = j / (rows - 1),
          root = 1 - u,
          tip = 1 - 0.92 * smooth(u, 0.9, 1),
          w = (0.011 + 0.073 * root ** 2.1) * tip,
          h = (0.012 + (upper ? 0.046 : 0.031) * root ** 2.2) * tip,
          inner = upper ? sin(a) < 0 : sin(a) > 0,
          y = upper
            ? 1.698 + 0.478 * u + 0.043 * sin(2.65 * u)
            : 1.641 + 0.331 * u + 0.028 * sin(2.36 * u)
        return [
          w * cos(a),
          y + h * sin(a) * (inner ? 0.46 : 1),
          (upper ? 0.004 : 0.023) + (upper ? 0.749 : 0.732) * u,
        ]
      },
      (x, y, z, i) => {
        const a = ((2 * Math.PI) / n) * (i % n),
          inside = (upper ? -1 : 1) * sin(a),
          shine = 0.18 + 0.22 * random(i) + 0.13 * sin(3 * a + 3 * z)
        return color(0x191518).lerp(color(inside > 0.65 ? 0x64372c : 0x4d3a37), shine)
      }
    )
    bind(bill, upper ? 3 : 4)
  }
  for (const d of [-1, 1]) {
    m.curl(
      [
        [0.154 * d, 1.652, -0.2],
        [0.165 * d, 1.691, -0.115],
        [0.14 * d, 1.69, -0.034],
        [0.074 * d, 1.705, 0.055],
      ],
      [0.004, 0.015, 0.011, 0.001],
      0x584a3c,
      10,
      7
    )
    m.curl(
      [
        [0.066 * d, 1.715, 0.082],
        [0.052 * d, 1.745, 0.124],
        [0.045 * d, 1.754, 0.156],
      ],
      [0.001, 0.008, 0.001],
      0x070509,
      7,
      6
    )
    for (let k = 0; k < 5; k++) {
      const z = 0.023 - 0.036 * k,
        x = 0.073 + 0.023 * k - 0.002 * k * k
      sweep(
        m,
        [
          [d * x, 1.573, z, 0.005],
          [d * (x + 0.019), 1.549, z - 0.024, 0.023, 0.009],
          [d * (x + 0.032), 1.513, z - 0.062, 0.022, 0.008],
          [d * (x + 0.042), 1.451 + k * 0.009, z - 0.126, 0.001],
        ],
        (x, y, z, i) => color(0x534638).lerp(color(0x978468), 0.09 * random(i, k) + 0.35 * (i % 4 === 0)),
        8,
        [d, 0, 0.6]
      )
    }
    m.oval([0.149 * d, 1.664, -0.07], [0.023, 0.03, 0.04], 0x393126, [], 12)
    const eye = m.shapes.length
    m.oval([0.165 * d, 1.664, -0.064], [0.014, 0.022, 0.029], 0x171515, [], 12)
    m.oval([0.175 * d, 1.665, -0.056], [0.006, 0.015, 0.016], 0x66503b, [], 9)
    m.oval([0.179 * d, 1.665, -0.052], [0.004, 0.011, 0.011], 0x100f11, [], 8)
    m.oval([0.183 * d, 1.672, -0.048], [0.002, 0.004, 0.005], 0xead5a9, [], 7)
    assign(m, eye, 5)
  }
  bind(
    m.curl(
      [
        [0, 1.65, 0.041],
        [0, 1.692, 0.117],
        [0, 1.73, 0.186],
      ],
      [0.028, 0.018, 0.001],
      0x553128,
      9,
      8
    ),
    4
  )
  // Narrow, uneven hackles part over several longer quills at the nape.
  for (let j = -7; j <= 7; j++) {
    const f = j / 7,
      x = 0.123 * f,
      r = random(j, 6),
      h = 1.815 - 0.18 * f * f + 0.026 * r
    const long = 1 - Math.abs(f),
      y = 0.254 + 0.624 * f * f + 0.26 * r + (j % 2 ? 0.43 : 0.014)
    const feather = rings(
      m,
      m.world.cpu ? 9 : 13,
      8,
      (i, a) => {
        const t = i / (m.world.cpu ? 8 : 12),
          u = 1 - t,
          vane = sin(t * Math.PI) ** 0.64
        const back = 0.071 + 0.376 * (1 - u ** 2.4) + (0.078 * r + 0.079 * long) * t * t
        const ridge = 0.016 * vane * cos(a),
          width = (0.031 + 0.017 * r) * vane * (1.51 - 1.29 * t)
        return [
          x * (0.71 + 0.44 * (1 - u ** 4)) + 0.049 * sin(j) * t * t + width * sin(a),
          h - 0.067 * u ** 9 - (h - y) * t * t + ridge * u,
          -back - ridge * t,
        ]
      },
      (x, y, z, i) =>
        color(j % 2 ? 0x2d2625 : 0x19191b).lerp(
          color(0x96836a),
          0.09 * r + 0.14 * (i % 8 === 0) + 0.12 * random(i, j)
        )
    )
    bind(feather, 3, 6, (x, y, z) => smooth(-z, 0.274, 0.588))
  }
  assign(m, start, 3)
}

export default function sculpt(m) {
  dress(m)
  sleeve(m)
  brand(m)
  ibis(m)
  return {
    name: 'Ибис с факелом',
    voice: 'crow',
    rate: 0.79,
    origin: [0, 1.711, 0.142],
    joint: 3,
    grip: { slot: 10, point: grip },
    light: { slot: 7, point: wick },
    animate({ b }, t, step, signal) {
      const turn = 0.13 * drift(t, 94, 1, 2.7) + 0.24 * signal,
        nod = 0.027 * sin(2 * step) - 0.086 * signal
      pivot(b[3], b[2], [0, 1.449, -0.085], nod, turn, 0.038 * sin(step))
      pivot(b[4], b[3], hinge, 0.014 + 0.137 * signal + 0.014 * cos(3 * t))
      const shut = 0.94 * blink(t, 94)
      b[5]
        .makeScale(1, 1 - shut, 1)
        .setPosition(0, 1.664 * shut, 0)
        .premultiply(b[3])
      pivot(
        b[6],
        b[3],
        [0, 1.57, -0.349],
        -0.69 * nod + 0.039 * sin(step - 0.9),
        -0.76 * turn,
        0.036 * cos(step)
      )
      pivot(
        b[7],
        b[2],
        [-0.213, 1.256, -0.022],
        0.044 * cos(step),
        0,
        0.021 * sin(step),
        0,
        0.036 * signal
      )
      pivot(b[8], b[7], wick, 0.19 * sin(15 * t), 0, 0.17 * cos(21 * t), 0, 0.011 * sin(18 * t))
      pivot(b[9], b[7], wick, 0.14 * cos(17 * t), 0, 0.12 * sin(11 * t), 0, 0.008 * cos(13 * t))
      pivot(
        b[10],
        b[2],
        [0.21, 1.235, -0.07],
        0.044 * sin(step - 0.4) - 0.045 * signal,
        0.026 * signal,
        0.02 * cos(step)
      )
    },
  }
}
