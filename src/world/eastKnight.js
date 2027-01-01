// The upper silhouette has a narrow eye slit, a ribbed breast and a forked
// red tail. The open left hand and the planted right hand face opposite ways.
import { Group } from 'three'
import { color, clamp, TAU } from '../paint.js'
import { supporting } from './cast.js'
import { nativePad } from './nativeHand.js'
import { tubeDigit } from './nativeSpan.js'
import { sweep, rings } from './sculpt.js'
import { cueOffset } from './events.js'
import { pulse } from './rig.js'

const { sin, cos, exp } = Math
const glint = (x) => exp(-x * x)
const steel = (x, y, z) => {
  const line =
    0.49 * glint((x + 0.038 - 0.34 * (y - 0.963)) / 0.024) +
    0.22 * glint((x + 0.09 - 0.34 * (y - 0.963)) / 0.016)
  return color(0x12161a)
    .lerp(color(0x677276), clamp(0.31 + 0.108 * cos(19 * x - 13 * y) + 0.95 * z - 0.21 * x))
    .lerp(color(0xecf6e7), clamp(z * 8) * line)
}
const red = (x, y, z) =>
  color(0x712517).lerp(color(0xd47a57), clamp(0.48 + 0.2 * z - 0.33 * y + 0.18 * cos(x * 74 + 18 * y)))
const ridge = (x) => 0.37 + 0.112 * x

function silver(m) {
  // A common longitudinal profile for the back and the saddle under the
  // tail. The far end disappears under water but has a full caudal fin.
  const slices = [
    [-1.929, -0.189, 0.036, 0.024],
    [-1.742, -0.162, 0.093, 0.052],
    [-1.49, -0.132, 0.136, 0.077],
    [-1.233, -0.073, 0.194, 0.127],
    [-0.961, -0.042, 0.253, 0.173],
    [-0.647, -0.017, 0.298, 0.248],
    ...[-0.453, -0.221, 0, 0.187, 0.342, 0.515, 0.731].map((x) => [x, ridge(x) - 0.33, 0.33, 0.295]),
    [0.879, 0.195, 0.265, 0.248],
    [1.018, 0.276, 0.2, 0.194],
    [1.16, 0.366, 0.104, 0.118],
    [1.248, 0.44, 0.042, 0.052],
    [1.263, 0.457, 0, 0],
  ]
  const pelt = (x, y, z) => {
    const silver = glint((x - 0.374 - 1.41 * y) / 0.137)
    const scales = 0.079 * cos(y * 92 + 2.3 * cos(x * 49 + y * 5))
    return color(0x17292c)
      .lerp(color(0xbab79d), clamp(0.358 - 0.42 * y + 0.045 * x + scales))
      .lerp(color(0xece3ca), 0.66 * silver * glint((y - 0.135) / 0.136))
  }
  const body = rings(
    m,
    slices.length,
    m.world.cpu ? 24 : 44,
    (i, a) => {
      const [x, y, h, d] = slices[i]
      return [x, y + h * cos(a), d * sin(a)]
    },
    pelt
  )
  m.wash(body, [1320.5, 308.6, 34.4, 9.8], 0.165)
  sweep(
    m,
    [
      [-1.103, 0.074, 0, 0.003],
      [-0.9, 0.151, 0, 0.102, 0.029],
      [-0.608, 0.221, 0, 0.11, 0.028],
      [-0.442, 0.206, 0, 0.009],
    ],
    0x535d55,
    9
  )
  for (const d of [-1, 1]) {
    const fin = (path, r, c) =>
      m.curl(
        path.map(([x, y, z]) => [x, y, d * z]),
        r,
        c,
        14,
        6
      )
    m.oval([0.777, 0.264, 0.265 * d], [0.059, 0.039, 0.013], 0x3b2317, [0, d * 0.24, 0.31], 14)
    m.oval([0.781, 0.27, 0.276 * d], [0.032, 0.03, 0.012], 0x120d0d, [], 13)
    m.oval([0.777, 0.285, 0.286 * d], [0.011, 0.007, 0.004], 0xffefca, [], 8)
    fin(
      [
        [0.691, 0.275, 0.272],
        [0.758, 0.319, 0.256],
        [0.86, 0.345, 0.213],
      ],
      [0.002, 0.014, 0.002],
      0x39312b
    )
    fin(
      [
        [0.658, 0.329, 0.232],
        [0.748, 0.35, 0.233],
        [0.834, 0.365, 0.219],
      ],
      [0.002, 0.006, 0.001],
      0xe9e2c9
    )
    fin(
      [
        [0.807, 0.032, 0.236],
        [0.993, 0.181, 0.176],
        [1.21, 0.397, 0.079],
        [1.258, 0.443, 0.012],
      ],
      [0.002, 0.01, 0.009, 0.002],
      0x473c2d
    )
    for (let j = 0; j < 3; j++) {
      const x = 0.472 - j * 0.044
      fin(
        [
          [x, 0.286, 0.233],
          [x - 0.057, 0.166, 0.287],
          [x - 0.032, 0.041, 0.287],
          [x + 0.07, -0.012, 0.267],
        ],
        [0.002, 0.007, 0.009, 0.001],
        j === 1 ? 0xc9c9b0 : 0x535749
      )
    }
    sweep(
      m,
      [
        [0.674, 0.044, d * 0.263, 0.004],
        [0.574, -0.019, d * 0.315, 0.062, 0.024],
        [0.354, -0.156, d * 0.38, 0.031, 0.014],
        [0.295, -0.182, d * 0.417, 0.002],
      ],
      red,
      9
    )
    sweep(
      m,
      [
        [-1.745, -0.154, 0, 0.043],
        [-1.875, -0.158 + 0.061 * d, 0.027, 0.066, 0.022],
        [-2.05, -0.127 + 0.132 * d, 0.06, 0.004],
      ],
      0x505c55,
      9
    )
  }
}

function tail(m) {
  const n = m.world.cpu ? 15 : 23
  sweep(
    m,
    [
      [-0.132, 0.616, 0, 0.031],
      [-0.095, 0.582, 0, 0.129, 0.116],
      [0.013, 0.576, 0, 0.2, 0.149],
      [0.151, 0.565, 0, 0.178, 0.149],
      [0.34, 0.586, 0, 0.176, 0.13],
      [0.537, 0.65, 0, 0.163, 0.092],
      [0.68, 0.783, 0, 0.142, 0.078],
      [0.755, 0.968, 0, 0.098, 0.066],
      [0.766, 1.171, 0, 0.076, 0.042],
      [0.735, 1.377, 0, 0.073, 0.046],
      [0.674, 1.533, 0, 0.068, 0.046],
      [0.611, 1.659, 0, 0.064, 0.036],
      [0.617, 1.797, 0, 0.037, 0.019],
      [0.705, 1.884, 0, 0.022, 0.016],
      [0.82, 1.89, 0, 0.014, 0.011],
      [0.883, 1.856, 0, 0.001],
    ],
    red,
    n
  )
  sweep(
    m,
    [
      [0.682, 1.462, 0, 0.036],
      [0.586, 1.55, 0, 0.081, 0.033],
      [0.464, 1.566, 0, 0.046, 0.022],
      [0.334, 1.511, 0, 0.027, 0.017],
      [0.299, 1.422, 0, 0.021, 0.013],
      [0.318, 1.371, 0, 0.001],
    ],
    red,
    n
  )
  for (const d of [-1, 1]) {
    sweep(
      m,
      [
        [0.742, 0.907, 0, 0.044],
        [0.745 + 0.082 * d, 1.016, 0, 0.031, 0.021],
        [0.745 + 0.142 * d, 1.084, 0, 0.017, 0.013],
        [0.745 + 0.218 * d, 1.113, 0, 0.001],
      ],
      red,
      8
    )
    for (let j = 0; j < 6; j++) {
      const x = 0.019 + j * 0.085
      m.curl(
        [
          [x - 0.053, 0.491 + 0.079 * x, d * (0.117 - 0.09 * x)],
          [x, 0.575 + 0.126 * x, d * (0.151 - 0.116 * x * x)],
          [x - 0.027, 0.641 + 0.106 * x, d * (0.145 - 0.103 * x * x)],
        ],
        [0.002, 0.008, 0.002],
        j % 2 ? 0xa4432d : 0xd7886c,
        11,
        6
      )
    }
  }
}

function breastplate(m) {
  const rows = [
    [0.566, -0.089, 0.106, 0.112],
    [0.621, -0.088, 0.14, 0.128],
    [0.69, -0.098, 0.174, 0.155],
    [0.816, -0.084, 0.186, 0.168],
    [0.906, -0.068, 0.171, 0.164],
    [0.993, -0.039, 0.123, 0.123],
    [1.031, -0.032, 0.081, 0.084],
    [1.149, -0.029, 0.073, 0.074],
  ]
  rings(
    m,
    rows.length,
    m.world.cpu ? 19 : 32,
    (i, a) => {
      const [y, x, r, d] = rows[i],
        rib = 1 + 0.035 * cos(a * 19)
      return [x + r * sin(a) * rib, y, d * cos(a) * rib]
    },
    (x, y, z) =>
      steel(x, y, z).lerp(
        color(0xf3ead6),
        0.63 * glint((y - 0.954) / 0.076) * Math.max(0, sin(137 * x + 32 * y)) ** 5
      )
  )
}
function sallet(m) {
  m.oval([0, 0.008, 0], [0.143, 0.143, 0.139], steel, [0, 0, 0.38], 32)
  m.oval([-0.117, 0.012, 0], [0.099, 0.057, 0.127], 0x11171b, [0, 0, 0.13], 27)
  sweep(
    m,
    [
      [-0.228, 0.029, 0, 0.003],
      [-0.172, 0.057, 0, 0.025, 0.081],
      [-0.11, 0.084, 0, 0.045, 0.124],
      [-0.022, 0.087, 0, 0.068, 0.114],
      [0.063, 0.081, 0, 0.063, 0.105],
      [0.125, 0.04, 0, 0.006],
    ],
    steel,
    18
  )
  for (const d of [-1, 1]) {
    const seam = (path, r, c) =>
      m.curl(
        path.map(([x, y, z]) => [x, y, d * z]),
        r,
        c,
        12,
        6
      )
    seam(
      [
        [-0.215, 0.021, 0.01],
        [-0.166, 0.04, 0.108],
        [-0.09, 0.072, 0.146],
        [0.02, 0.102, 0.105],
      ],
      [0.002, 0.006, 0.01, 0.002],
      0xeae8d3
    )
    seam(
      [
        [-0.196, 0.005, 0.06],
        [-0.145, -0.014, 0.123],
        [-0.056, 0.012, 0.136],
        [0.058, 0.085, 0.103],
      ],
      [0.003, 0.014, 0.013, 0.003],
      0x7b7d73
    )
    seam(
      [
        [-0.13, 0.063, 0.109],
        [-0.072, 0.092, 0.127],
        [-0.006, 0.145, 0.037],
      ],
      [0.002, 0.005, 0.002],
      0xd1ccbb
    )
    m.oval([-0.154, 0.022, d * 0.119], [0.023, 0.004, 0.008], 0xf2d3a8, [0, 0, 0.21], 9)
  }
}

export function eastKnight(w, parent, { model, add, source, turn, arm }) {
  const rider = new Group()
  parent.add(rider)
  const m = model(w, 'Серебристая рыба')
  silver(m)
  // Bend the submerged caudal fin away from the swimmer's shins.
  for (const g of m.shapes) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i)
      const s = Math.max(0, -x - 1) ** 2
      p.setX(i, x + 0.45 * s)
      p.setZ(i, p.getZ(i) - 0.75 * s)
    }
    g.computeVertexNormals()
  }
  const fish = add(m, rider)
  const body = model(w, 'Морской рыцарь')
  tail(body)
  breastplate(body)
  arm(body, [0.058, 0.97, 0.093], [0.248, 0.738, 0.15], [0.264, 0.422, 0.201], steel)
  body.oval([0.272, 0.393, 0.208], [0.042, 0.06, 0.025], steel, [0, 0, 0.08])
  nativePad(body.shapes.at(-1), supporting())
  const skin = (x, z) => ridge(x) - 0.33 + 0.33 * Math.sqrt(1 - (z / 0.295) ** 2)
  for (let i = -2; i <= 2; i++) {
    const x = 0.284 + i * 0.048,
      z = 0.218 + 0.008 * i
    body.curl(
      [
        [0.267 + i * 0.01, 0.4, 0.207],
        [0.276 + i * 0.028, 0.356, 0.21],
        [x, skin(x, z) + 0.0135, z],
      ],
      [0.014, 0.011, 0.007],
      steel,
      10,
      6
    )
    tubeDigit(body.shapes.at(-1), supporting(), i + 2)
  }
  const tailcoat = add(body, rider)
  const armament = model(w, 'Рыцарь · протянутая рука')
  arm(armament, [0, 0, 0], [-0.21, -0.209, -0.062], [-0.453, -0.322, -0.023], steel)
  armament.oval([-0.491, -0.313, -0.023], [0.055, 0.033, 0.025], steel, [0, 0, -0.195])
  nativePad(armament.shapes.at(-1), supporting())
  for (let j = 0; j < 4; j++) {
    const y = -0.29 - j * 0.014
    armament.curl(
      [
        [-0.511, y, -0.019],
        [-0.561, y + 0.013, -0.018 + j * 0.004],
        [-0.645 + j * 0.01, y + 0.009, -0.021 + j * 0.011],
        [-0.653 + j * 0.011, y - 0.014, -0.014 + j * 0.012],
      ],
      [0.013, 0.011, 0.007, 0.003],
      steel,
      10,
      6
    )
    tubeDigit(armament.shapes.at(-1), supporting(), 4 - j)
  }
  armament.curl(
    [
      [-0.483, -0.332, 0.003],
      [-0.519, -0.371, 0.023],
      [-0.562, -0.401, 0.027],
    ],
    [0.017, 0.012, 0.005],
    steel,
    7,
    6
  )
  tubeDigit(armament.shapes.at(-1), supporting(), 0)
  // Seat the far pauldron on the outside of the fluted breastplate.
  const glove = add(armament, rider, [-0.173, 0.945, -0.109])
  const hat = model(w, 'Поднятое забрало')
  sallet(hat)
  const helm = add(hat, rider, [-0.033, 1.215, 0])
  source(helm, 'visor', turn, 'chain', 6.8, 0.045, 1.47, [-0.097, 0.006, 0.091])
  w.animate.push((t) => {
    const a = (TAU * t) / turn[0],
      dt = cueOffset(t, turn, 3)
    const listen = pulse(dt, -0.55, 0.49, 1.16, 2.54)
    rider.position.set(3.245 + 0.048 * sin(2 * a), 0.022 * sin(3 * a), 0.354 + 0.026 * sin(4 * a))
    rider.rotation.y = 0.045 * sin(4 * a)
    rider.rotation.z = 0.019 * sin(2 * a)
    glove.rotation.z = -0.103 * pulse(dt, -2.9, -1.8, -0.76, 0.897) + 0.046 * sin(a * 5)
    helm.rotation.set(0.047 * sin(a * 4), 0.226 + 0.42 * listen, -0.053 - 0.105 * listen, 'YXZ')
  })
  return { fish, tailcoat, helm, glove }
}
