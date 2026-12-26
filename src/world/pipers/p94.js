import { MathUtils } from 'three'
import { color } from '../../paint.js'
import { assign, bind, blink, drift, pivot, random } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

const { sin, cos } = Math,
  smooth = MathUtils.smoothstep
const soot = 0x211d1b,
  brass = 0xbd8c47,
  linen = 0xf0e6c9
const hinge = [0, 1.653, 0.043],
  wick = [-0.298, 2.46, 0.48]
const cloth = (x, y, z, i) =>
  color(linen).lerp(color(0x92806a), 0.29 - 0.48 * z + 0.14 * sin(52 * x + 3 * y) + 0.11 * random(i))

function dress(m) {
  for (const d of [-1, 1]) {
    const x = 0.137 * d,
      foot = d < 0 ? 19 : 22
    bind(
      sweep(
        m,
        [
          [x, 0.055, -0.133, 0.004],
          [x, 0.064, -0.1, 0.062, 0.06],
          [x, 0.073, -0.048, 0.076, 0.073],
          [x, 0.056, 0.026, 0.08, 0.056],
          [x + 0.012 * d, 0.044, 0.112, 0.074, 0.044],
          [x + 0.023 * d, 0.05, 0.185, 0.05, 0.035],
          [x + 0.028 * d, 0.081, 0.227, 0.002],
        ],
        (x, y) => color(y < 0.025 ? 0x171414 : 0x272934),
        14,
        [0, 1, 0]
      ),
      foot
    )
    const hose = sweep(
      m,
      [
        [x, 0.048, -0.045, 0.054],
        [x, 0.101, -0.052, 0.076],
        [x, 0.122, -0.054, 0.09],
        [x, 0.142, -0.054, 0.073],
        [x, 0.179, -0.056, 0.078],
        [x, 0.227, -0.048, 0.098],
        [x, 0.286, -0.027, 0.106],
        [x, 0.325, 0.016, 0.093],
        [x, 0.347, 0.037, 0.111],
        [x, 0.366, 0.055, 0.102],
        [x, 0.4, 0.072, 0.116],
        [x, 0.44, 0.081, 0.11],
        [x, 0.535, 0.029, 0.132],
        [x, 0.64, 0, 0.12],
      ],
      (x, y, z, i) =>
        color(y < 0.114 ? soot : 0x184571)
          .lerp(color(0x3681a2), 0.18 + z * 2 + random(i) * 0.21)
          .multiplyScalar(0.81 + 0.25 * cos(84 * y + 14 * z)),
      14
    )
    bind(hose, foot, 2, (x, y) => smooth(y, 0.13, 0.46))
  }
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
      lift = 1 - smooth(y, 0.45, 1.12)
    const fold = 1 + (0.035 + 0.023 * lift) * sin(11 * a + 1.6 * y) + 0.023 * cos(17 * a - y)
    return [
      (w * fold + h) * sin(a),
      y + lift * (0.059 * cos(a) + 0.014 * sin(5 * a)),
      (b * fold + h) * cos(a) + 0.054 - 0.091 * y,
    ]
  }
  const n = m.world.cpu ? 32 : 52
  rings(m, coat.length, n, section, (x, y, z, i) =>
    i < n * 3 ? color(i < n * 2 ? 0x534230 : brass) : cloth(x, y, z, i)
  )
  const collar = [
    [1.287, 0.213],
    [1.312, 0.218],
    [1.326, 0.209],
    [1.369, 0.169],
    [1.384, 0.172],
    [1.391, 0.157],
    [1.37, 0.127],
  ]
  rings(
    m,
    collar.length,
    28,
    (j, a) => {
      const [y, r] = collar[j],
        f = cos(a)
      return [r * sin(a), y - 0.038 * Math.max(0, f) ** 3, (r + 0.026) * f - 0.057]
    },
    (x, y, z, i) => color(i < 56 || i >= 112 ? brass : 0x413832)
  )
  for (const d of [-1, 1]) {
    const edge = coat
      .slice(3)
      .map((_, j) => [...section(j + 3, d * (0.045 + 0.46 * (j / 9) ** 4), 0.004), 0.008])
    sweep(m, edge, d < 0 ? 0x8c7255 : 0xfff3d0, 6, [1, 0, 0])
  }
  for (let j = 6; j <= 10; j++) m.oval(section(j, 0, 0.005), [0.019, 0.018, 0.014], brass, [], 8)
}

function pleat(m, rows, shade) {
  const n = 24
  const g = sweep(
    m,
    rows,
    (x, y, z, i) => {
      const row = Math.floor(i / n),
        fold = sin(1.57 * i + 0.81 * row)
      if (row >= rows.length - 2) return color(row === rows.length - 2 ? brass : soot)
      return cloth(x, y, z, i).multiplyScalar(shade * (0.946 + 0.076 * fold))
    },
    n,
    [1, 0, 0]
  )
  const p = g.attributes.position
  for (let i = 0; i < p.count; i++) {
    const row = Math.floor(i / n),
      [x, y, z] = rows[row],
      f = 0.062 * sin(1.57 * i + 0.81 * row)
    p.setXYZ(
      i,
      p.getX(i) + (p.getX(i) - x) * f,
      p.getY(i) + (p.getY(i) - y) * f,
      p.getZ(i) + (p.getZ(i) - z) * f
    )
  }
  g.computeVertexNormals()
}

function brand(m) {
  const start = m.shapes.length
  pleat(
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
    0.74
  )
  const shaft = (y) => [wick[0], y, wick[2] + (y - wick[1]) * 0.081]
  m.rod(
    shaft(0.575),
    shaft(2.427),
    0.022,
    0.017,
    (x, y, z, i) => color(0xc39344).multiplyScalar(0.72 + 0.54 * random(i)),
    11
  )
  for (const y of [0.57, 0.62, 0.94, 1.116, 2.29, 2.36])
    m.rod(shaft(y), shaft(y + 0.024), 0.029, 0.028, soot)
  m.lathe(
    wick,
    [
      [0, -0.127],
      [0.039, -0.114],
      [0.041, -0.08],
      [0.068, -0.038],
      [0.071, -0.008],
      [0.054, 0],
      [0, 0.008],
    ],
    0x493021,
    14
  )
  m.ring(shaft(2.429), 0.068, 0.009, brass, undefined, 14)
  // Each finger passes in front of the pole and hooks back against the palm.
  m.oval([-0.333, 1.029, 0.345], [0.046, 0.087, 0.053], 0x40332a, [], 11)
  for (let k = 0; k < 4; k++) {
    const y = 0.973 + 0.035 * k,
      z = shaft(y)[2]
    m.curl(
      [
        [-0.354, y, z - 0.024],
        [-0.336, y, z + 0.025],
        [-0.297, y, z + 0.04],
        [-0.264, y, z + 0.02],
        [-0.263, y, z - 0.01],
      ],
      [0.022, 0.021, 0.017, 0.015, 0.006],
      0x5f4834,
      8,
      6
    )
  }
  m.curl(
    [
      [-0.322, 1.069, 0.307],
      [-0.27, 1.058, 0.33],
      [-0.254, 1.027, 0.366],
    ],
    [0.026, 0.025, 0.01],
    0x79604b,
    7,
    7
  )
  for (let k = 0; k < 5; k++) {
    const a = k * 1.571,
      h = k === 4 ? 0.329 : 0.141 + random(k, 94) * 0.12
    const flame = rings(
      m,
      8,
      9,
      (j, t) => {
        const f = j / 7,
          r = 0.042 * (1 - f) * (0.63 + sin(f * 3)),
          reach = k === 4 ? 0 : 0.023 + sin(4 * f) * 0.017
        return [
          wick[0] + reach * sin(a) + r * sin(t),
          wick[1] - 0.027 + h * f,
          wick[2] + reach * cos(a) + r * cos(t) - 0.063 * f * f + 0.019 * sin(f * 6),
        ]
      },
      (x, y, z, i) =>
        color(k === 4 ? 0xfff5c0 : 0xffc34b).lerp(
          color(0xc43a1d),
          smooth(y, 2.47, k === 4 ? 2.76 : 2.61) + 0.11 * random(i)
        )
    )
    m.luminous(flame)
    bind(flame, 7, k % 2 ? 8 : 9, (x, y) => smooth(y, 2.445, 2.56))
  }
  assign(m, start, 7)
}

function sleeve(m) {
  const start = m.shapes.length
  pleat(
    m,
    [
      [0.132, 1.297, -0.063, 0.06],
      [0.211, 1.254, -0.082, 0.115],
      [0.253, 1.19, -0.102, 0.144],
      [0.277, 1.117, -0.119, 0.151],
      [0.303, 0.93, -0.187, 0.15],
      [0.312, 0.797, -0.282, 0.131],
      [0.31, 0.723, -0.35, 0.139],
      [0.306, 0.664, -0.409, 0.146],
      [0.304, 0.646, -0.428, 0.145],
      [0.304, 0.649, -0.42, 0.052],
    ],
    1
  )
  m.oval([0.305, 0.613, -0.464], [0.06, 0.066, 0.065], 0x392e26, [0.45], 10)
  for (let k = -1; k <= 1; k++) {
    const x = 0.304 + 0.037 * k
    m.curl(
      [
        [x, 0.598, -0.465],
        [x, 0.553, -0.501],
        [x, 0.528, -0.563],
        [x, 0.56, -0.595],
      ],
      [0.025, 0.023, 0.015, 0.001],
      0x584634,
      9,
      6
    )
  }
  m.curl(
    [
      [0.263, 0.635, -0.461],
      [0.253, 0.613, -0.522],
      [0.279, 0.58, -0.548],
    ],
    [0.026, 0.023, 0.006],
    0x70573d,
    8,
    6
  )
  assign(m, start, 10)
}

function ibis(m) {
  const start = m.shapes.length
  const head = [
    [1.22, -0.042, 0.117, 0.142],
    [1.356, -0.065, 0.134, 0.149],
    [1.442, -0.081, 0.135, 0.157],
    [1.529, -0.114, 0.152, 0.174],
    [1.609, -0.119, 0.17, 0.205],
    [1.683, -0.126, 0.158, 0.201],
    [1.737, -0.124, 0.133, 0.168],
    [1.769, -0.121, 0.096, 0.124],
    [1.789, -0.126, 0.054, 0.075],
    [1.796, -0.127, 0.001, 0.001],
  ]
  const neck = rings(
    m,
    head.length,
    26,
    (j, a) => {
      const [y, z, w, r] = head[j]
      return [sin(a) * w, y, z + r * cos(a)]
    },
    (x, y, z, i) =>
      color(0x887b5f).lerp(color(0x292320), smooth(y - 0.27 * z + 0.051 * random(i), 1.43, 1.723))
  )
  bind(neck, 2, 3, (x, y) => smooth(y, 1.346, 1.51))
  // Two fine black mandibles. Their inner faces catch the ember colour.
  for (const d of [-1, 1]) {
    const bill = rings(
      m,
      14,
      14,
      (j, a) => {
        const u = j / 13,
          f = u * (d > 0 ? 0.98 : 0.91),
          h = (0.009 + 0.027 * (1 - u) ** 2 + 0.026 * (1 - u) ** 10) * (j === 13 ? 0.12 : 1)
        return [
          (0.011 + 0.082 * (1 - u) ** 3) * (j === 13 ? 0.12 : 1) * cos(a),
          1.643 + 0.411 * f + 0.044 * sin(f * 2.72) + h * (0.76 * d + sin(a)),
          0.011 + 0.679 * f,
        ]
      },
      (x, y, z, i) =>
        color(d * sin((i * Math.PI) / 7) < -0.79 ? 0x7c3727 : 0x1d191b).multiplyScalar(
          0.78 + 0.55 * random(i)
        )
    )
    bind(bill, d === 1 ? 3 : 4)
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
    const eye = m.shapes.length,
      socket = [0.16 * d, 1.644, -0.071]
    m.oval(socket, [0.017, 0.041, 0.048], 0x211c18, [], 12)
    m.oval([0.171 * d, 1.644, -0.066], [0.011, 0.024, 0.027], 0xffe6b2, [], 12)
    m.oval([0.18 * d, 1.644, -0.057], [0.005, 0.015, 0.014], 0x141411, [], 10)
    m.oval([0.184 * d, 1.652, -0.051], [0.003, 0.006, 0.005], 0xffffee, [], 7)
    assign(m, eye, 5)
  }
  bind(
    m.curl(
      [
        [0, 1.62, 0.01],
        [0, 1.705, 0.11],
        [0, 1.802, 0.228],
      ],
      [0.028, 0.018, 0.001],
      0xad4b3d,
      9,
      8
    ),
    4
  )
  // Two ranks of ash-black hackles, longest in the middle of the nape.
  for (let j = -9; j <= 9; j++) {
    const f = j / 9,
      x = 0.168 * f,
      r = random(j, 6),
      h = 1.815 - 0.18 * f * f + 0.026 * r
    const y = 0.481 + 0.39 * f * f + 0.278 * r + (j % 2 ? 0.343 : 0)
    const feather = rings(
      m,
      m.world.cpu ? 9 : 13,
      8,
      (i, a) => {
        const t = i / (m.world.cpu ? 8 : 12),
          u = 1 - t,
          vane = sin(t * Math.PI) ** 0.64
        const back = 0.063 + 0.472 * (1 - u ** 2.4) + (0.089 * r - 0.051 * f * f) * t * t
        const ridge = 0.023 * vane * cos(a),
          width = 0.064 * vane * (1.42 - t)
        return [
          x * (0.63 + 0.61 * (1 - u ** 4)) + 0.04 * sin(j) * t * t + width * sin(a),
          h - 0.067 * u ** 9 - (h - y) * t * t + ridge * u,
          -back - ridge * t,
        ]
      },
      (x, y, z, i) =>
        color(j % 2 ? 0x2d2625 : 0x19191b).lerp(
          color(0x8d8069),
          0.12 * r + 0.28 * (i % 4 === 0) + 0.11 * random(i, j)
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
    origin: [0, 1.743, 0.127],
    joint: 3,
    animate({ b }, t, step, signal) {
      const turn = 0.19 * drift(t, 94, 1, 2.7),
        nod = 0.032 * sin(2 * step) - 0.117 * signal
      pivot(b[3], b[2], [0, 1.449, -0.085], nod, turn, 0.038 * sin(step))
      pivot(b[4], b[3], hinge, 0.083 + 0.24 * signal + 0.026 * cos(3 * t))
      const shut = 0.94 * blink(t, 94)
      b[5]
        .makeScale(1, 1 - shut, 1)
        .setPosition(0, 1.644 * shut, 0)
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
      pivot(b[8], b[7], wick, 0.22 * sin(15 * t), 0, 0.19 * cos(21 * t))
      pivot(b[9], b[7], wick, 0.17 * cos(17 * t), 0, 0.13 * sin(11 * t))
      pivot(b[10], b[2], [0.21, 1.235, -0.07], 0.086 * sin(step - 0.4), 0, 0.033 * cos(step))
    },
  }
}
