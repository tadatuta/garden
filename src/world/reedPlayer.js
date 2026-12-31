import { nativeHead } from './nativeHead.js'
import { supporting } from './cast.js'
import { DynamicDrawUsage, Group, Quaternion, Vector3 } from 'three'
import { clamp, color, TAU } from '../paint.js'
import { Model } from './art.js'
import { mount, resonator } from './chorus.js'
import { terrainY } from './grove.js'
import { pulse } from './rig.js'
import { rings, sweep, surfaceSampler, placeParts } from './sculpt.js'

const { sin, cos, exp } = Math
const mouth = [0.036, -0.245, 0.419]
const headCentre = [1.11, 5.37, -0.48]
const turn = 0.49
const cheek = (x, y) => exp(-(((Math.abs(x) - 0.235) / 0.139) ** 2) - ((y + 0.171) / 0.128) ** 2)
const speck = (x, y, z) => sin(81 * x + 48 * y) * cos(63 * z - 37 * y)
const skin = (x, y, z) =>
  color(0x81482c)
    .lerp(color(0xc47744), 0.31 * clamp(1.8 * z + 0.25) + 0.16 * cheek(x, y))
    .lerp(color(0x47291f), 0.15 * clamp(-2.1 * z + 0.44))
    .multiplyScalar(0.91 + 0.073 * sin(17 * x + 5 * y - 11 * z) + 0.031 * speck(x, y, z))
const robe = (x, y, z) =>
  color(0x233039)
    .lerp(color(0x4b4a40), 0.16 + 0.14 * sin(10 * x - 3 * y) + 0.09 * cos(24 * z + 8 * x - 3 * y))
    .multiplyScalar(0.82 + 0.15 * sin(23 * x + 7 * y + 14 * z) + 0.07 * speck(x, y, z))
const brass = (x, y, z) =>
  color(0x9a6328)
    .lerp(color(0xf0cf78), 0.36 + 0.19 * cos(7 * x + 4 * z) + 0.11 * sin(35 * y + 11 * z))
    .multiplyScalar(0.93 + 0.065 * speck(x, y, z))

const skullRows = [
  [-0.496, 0.007, 0.009, 0.061],
  [-0.457, 0.162, 0.153, 0.058],
  [-0.394, 0.252, 0.254, 0.043],
  [-0.328, 0.306, 0.305, 0.023],
  [-0.22, 0.353, 0.327, 0.013],
  [-0.105, 0.365, 0.353, 0],
  [0.012, 0.356, 0.354, -0.02],
  [0.118, 0.355, 0.347, -0.035],
  [0.222, 0.347, 0.337, -0.045],
  [0.322, 0.32, 0.313, -0.057],
  [0.41, 0.269, 0.259, -0.066],
  [0.479, 0.175, 0.156, -0.068],
  [0.518, 0.005, 0.007, -0.069],
]

function skull(m) {
  const cuts = m.world.cpu ? 48 : 88
  const rows = skullRows.flatMap((row, i) => {
    const a = skullRows[i - 1] ?? row
    const b = skullRows[i + 1] ?? row
    const c = skullRows[i + 2] ?? b
    const steps = m.world.cpu ? 2 : 4
    if (i === skullRows.length - 1) return [row]
    return Array.from({ length: steps }, (_, j) => {
      const t = j / steps
      return row.map(
        (v, k) =>
          v +
          t *
            (0.5 * (b[k] - a[k]) +
              t * (2 * a[k] - 5 * v + 4 * b[k] - c[k] + t * (3 * (v - b[k]) + c[k] - a[k])) * 0.5)
      )
    })
  })
  return rings(
    m,
    rows.length,
    cuts,
    (i, a) => {
      const [y, rx, rz, centre] = rows[i]
      const x = rx * sin(a)
      const front = Math.max(0, cos(a))
      const nose =
        0.139 *
        exp(
          -((x / (0.047 + 0.033 * exp(-(((y + 0.105) / 0.052) ** 2)))) ** 2) - ((y + 0.032) / 0.129) ** 2
        )
      const socket = 0.042 * exp(-(((Math.abs(x) - 0.151) / 0.075) ** 2) - ((y - 0.077) / 0.052) ** 2)
      const brow = 0.043 * exp(-(((Math.abs(x) - 0.143) / 0.112) ** 2) - ((y - 0.148) / 0.037) ** 2)
      const chin = 0.038 * exp(-((x / 0.152) ** 2) - ((y + 0.381) / 0.063) ** 2)
      const hollow = exp(-(((Math.abs(x) - 0.239) / 0.07) ** 2) - ((y + 0.185) / 0.098) ** 2)
      const arch = exp(
        -(((Math.abs(x) - 0.198 + 0.37 * (y + 0.064)) / 0.082) ** 2) - ((y + 0.064) / 0.044) ** 2
      )
      const muzzle = 0.041 * exp(-(((x - mouth[0]) / 0.108) ** 2) - ((y + 0.23) / 0.072) ** 2)
      return [
        x + 0.01 * sin(4 * y) * front,
        y,
        centre +
          rz * cos(a) +
          front *
            (nose - socket + brow + chin + muzzle + 0.052 * cheek(x, y) + 0.014 * arch - 0.017 * hollow),
      ]
    },
    (x, y, z) => {
      const front = clamp(5 * z)
      const lids = exp(-(((Math.abs(x) - 0.151) / 0.092) ** 2) - ((y - 0.083) / 0.048) ** 2)
      const shaved = exp(-((x / 0.21) ** 2) - ((y + 0.351) / 0.115) ** 2)
      return skin(x, y, z)
        .lerp(color(0x3a2018), front * (0.44 * lids + 0.18 * shaved))
        .lerp(color(0xc88255), front * 0.21 * exp(-((x / 0.065) ** 2) - ((y + 0.065) / 0.13) ** 2))
        .lerp(color(0xa75a37), front * 0.25 * cheek(x, y))
        .lerp(
          color(0xe4b479),
          front * 0.27 * exp(-(((Math.abs(x) - 0.207) / 0.089) ** 2) - ((y + 0.041) / 0.028) ** 2)
        )
    }
  )
}

function face(part, head) {
  const m = part('Лицо музыканта')
  const flesh = skull(m)
  nativeHead(flesh, supporting())
  const at = surfaceSampler(flesh, -0.48, 0.29)
  for (const side of [-1, 1]) {
    const nostril = [side * 0.063, -0.118, at(side * 0.063, -0.118, 0.388)]
    m.oval(
      [nostril[0], nostril[1], nostril[2] + 0.001],
      [0.022, 0.011, 0.008],
      0x3a2119,
      [-0.48, 0, side * 0.24],
      18
    )
    m.curl(
      [
        [side * 0.094, -0.12, at(side * 0.094, -0.12, 0.35)],
        [side * 0.084, -0.098, at(side * 0.084, -0.098, 0.38)],
        [side * 0.055, -0.088, at(side * 0.055, -0.088, 0.4)],
      ],
      [0.003, 0.012, 0.002],
      0x9d5939,
      12,
      7
    )
    const ear = m.shapes.length
    m.oval([0, 0, 0], [0.049, 0.112, 0.063], skin, [0.15, 0, -side * 0.13], 26)
    m.oval([side * 0.038, 0.003, 0.014], [0.022, 0.064, 0.037], 0x523125, [-0.15, 0, 0], 20)
    m.curl(
      [
        [side * 0.041, -0.075, 0.019],
        [side * 0.051, -0.045, -0.026],
        [side * 0.054, 0.022, -0.032],
        [side * 0.044, 0.064, 0.002],
        [side * 0.04, 0.037, 0.042],
      ],
      [0.012, 0.014, 0.011, 0.013, 0.009],
      0x925535,
      23,
      8
    )
    placeParts(m, ear, [side * 0.345, -0.108, -0.067], [0, side * 0.19, 0])
  }
  const base = mount(m, head, [0, 0, 0])
  const p = base.geometry.attributes.position
  p.setUsage(DynamicDrawUsage)
  const count = flesh.attributes.position.count
  const rest = p.array.slice(0, count * 3)
  const weights = new Float32Array(count)
  for (let i = 0; i < count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    weights[i] = cheek(x, y) * clamp(4.5 * (z - 0.063)) * clamp((Math.abs(x) - 0.065) * 13)
  }
  let previous = -1
  const inflate = (air) => {
    if (Math.abs(air - previous) < 0.004) return
    previous = air
    for (let i = 0; i < count; i++) {
      const x = rest[3 * i],
        y = rest[3 * i + 1],
        z = rest[3 * i + 2]
      const fill = weights[i] * air
      p.setXYZ(i, x + Math.sign(x) * fill * 0.069, y - fill * 0.012, z + fill * 0.066)
    }
    p.needsUpdate = true
    base.geometry.computeVertexNormals()
  }
  const lids = part('Веки, брови и складки')
  const eyes = [-1, 1].map((side) => {
    const x = side * 0.148,
      y = side === 1 ? 0.079 : 0.086
    const z = at(x, y, 0.26)
    const eye = new Group()
    eye.position.set(x, y, z + 0.013)
    eye.rotation.y = side * 0.34
    head.add(eye)
    const white = part('Глаз музыканта')
    white.oval([0, 0, -0.004], [0.072, 0.029, 0.027], 0x483024, [0, 0, side * 0.09], 22)
    white.oval([0.002, 0, 0.006], [0.062, 0.018, 0.023], 0xdbc7a1, [0, 0, side * 0.09], 22)
    mount(white, eye, [0, 0, 0])
    const pupil = part('Радужка музыканта')
    pupil.oval([0, 0, 0], [0.019, 0.016, 0.007], 0x5a3b27, [], 18)
    pupil.oval([0, 0, 0.006], [0.01, 0.013, 0.003], 0x211b16, [], 16)
    pupil.oval([-0.004, 0.007, 0.009], [0.004, 0.003, 0.002], 0xeedbb7, [], 10)
    const iris = mount(pupil, eye, [0.012, 0.002, 0.028])
    const stroke = (coords, sizes, pigment) =>
      lids.curl(
        coords.map(([dx, dy, lift]) => [x + dx, y + dy, at(x + dx, y + dy, z) + lift]),
        sizes,
        pigment,
        19,
        7
      )
    stroke(
      [
        [-0.082, 0.003, 0],
        [-0.048, 0.034, 0.012],
        [0.009, 0.043, 0.013],
        [0.073, 0.012, 0],
      ],
      [0.001, 0.008, 0.008, 0.001],
      0x663624
    )
    stroke(
      [
        [-0.066, -0.011, 0],
        [-0.036, -0.028, 0.012],
        [0.022, -0.029, 0.013],
        [0.073, -0.006, 0],
      ],
      [0.001, 0.012, 0.011, 0.001],
      0xa26849
    )
    stroke(
      [
        [-0.079, 0.046, 0],
        [-0.047, 0.073, 0.01],
        [0.019, 0.076 + side * 0.006, 0.009],
        [0.08, 0.052, 0.002],
      ],
      [0.002, 0.014, 0.012, 0.001],
      0x462c21
    )
    return { eye, iris }
  })
  mount(lids, head, [0, 0, 0])
  const lips = part('Сжатые губы музыканта')
  lips.oval([0, 0, -0.012], [0.091, 0.055, 0.049], 0x965138, [0, 0, -0.09], 30)
  lips.ring([0.009, -0.002, 0.02], 0.036, 0.012, 0x6b382b, [0, 0, 0], 32).scale(1, 0.79, 1)
  lips.oval([0.007, -0.003, 0.018], [0.03, 0.022, 0.012], 0x321d18, [], 22)
  lips.curl(
    [
      [-0.075, 0.008, 0.012],
      [-0.051, 0.026, 0.026],
      [-0.013, 0.035, 0.036],
      [0.048, 0.023, 0.021],
    ],
    [0.002, 0.008, 0.009, 0.002],
    0xad6244
  )
  lips.curl(
    [
      [-0.069, -0.019, 0.003],
      [-0.036, -0.037, 0.025],
      [0.012, -0.036, 0.028],
      [0.056, -0.02, 0.015],
    ],
    [0.002, 0.006, 0.008, 0.002],
    0xbc7752
  )
  const embouchure = mount(lips, head, mouth)
  return (t, phase, breath, air) => {
    inflate(air + 0.075 * breath)
    embouchure.scale.set(1 - 0.065 * air, 1 + 0.12 * breath, 1)
    const close = Math.max(pulse(phase, 1.59, 1.69, 1.73, 1.87), pulse(phase, 6.61, 6.72, 6.76, 6.9))
    const glance = pulse(((t % 23) + 23) % 23, 16.9, 17.6, 18.3, 19.1)
    for (const { eye, iris } of eyes) {
      eye.scale.y = (1 - 0.93 * close) * (1 - 0.16 * air)
      iris.position.x = 0.009 - 0.019 * glance + 0.003 * sin(t * 0.76)
      iris.position.y = 0.003 + 0.004 * breath - 0.004 * air
    }
  }
}

const wrap = [
  [0.29, 0.327, -0.056, 0.157, 0.095],
  [0.32, 0.354, -0.05, 0.233, 0.134],
  [0.332, 0.368, -0.052, 0.28, 0.157],
  [0.346, 0.378, -0.046, 0.307, 0.148],
  [0.357, 0.385, -0.04, 0.312, 0.135],
  [0.374, 0.4, -0.024, 0.292, 0.116],
  [0.405, 0.414, -0.005, 0.263, 0.087],
  [0.435, 0.444, 0.015, 0.202, 0.058],
  [0.463, 0.462, 0.044, 0.102, 0.037],
  [0.466, 0.472, 0.053, 0.007, 0.018],
  [0.462, 0.47, 0.058, -0.09, 0],
  [0.439, 0.448, 0.056, -0.198, 0],
  [0.379, 0.396, 0.053, -0.303, 0],
  [0.287, 0.302, 0.05, -0.385, 0],
  [0.155, 0.168, 0.043, -0.447, 0],
  [0.004, 0.004, 0.045, -0.472, 0],
]

function turban(w, part, head) {
  const m = part('Белая чалма')
  const n = w.cpu ? 56 : 84
  const folds = (x, y, z) => 43 * y - 10 * x + 5 * cos(4.1 * z + 1.73 * x)
  const linen = (x, y, z) => {
    const seam = Math.max(0, cos(folds(x, y, z))) ** 10
    return color(0xddd8bd)
      .lerp(color(0x9ba29f), 0.13 + 0.19 * clamp(-1.5 * z) + 0.18 * seam)
      .multiplyScalar(0.92 + 0.044 * sin(21 * x + 13 * y - 19 * z) + 0.034 * speck(x, y, z))
  }
  const edge = (j, a) => {
    const [rx, ry, cy, cz, tip] = wrap[j]
    const c = cos(a),
      x = rx * sin(a)
    const y = cy + ry * c - 0.075 * x
    const z = cz + tip * c - (j < 8 ? 0.12 * Math.abs(sin(a)) : 0)
    const fold = (j < 6 ? 0.006 : 0.014) * sin(folds(x, y, z)) + 0.006 * cos(9 * a - 0.6 * j)
    return [x + fold * sin(a), y + fold * c, z]
  }
  rings(m, wrap.length, n, edge, (x, y, z, i) =>
    linen(x, y, z).multiplyScalar([0.61, 0.65, 0.69, 0.83, 1.04, 0.96][Math.floor(i / n)] ?? 1)
  )
  const rim = Array.from({ length: 29 }, (_, i) => edge(4, -1.99 + (i / 28) * 3.98))
  m.curl(rim, [0.005, 0.008, 0.011, 0.009, 0.004], linen, w.cpu ? 34 : 76, 7)
  // Three turns of the wrap meet under the tied ends at the right temple.
  for (let i = 0; i < 3; i++) {
    const j = 6 + 2 * i
    const run = Array.from({ length: 27 }, (_, k) => edge(j, -1.8 + (k / 26) * 2.86 + 0.07 * i))
    m.curl(run, [0.002, 0.006, 0.008, 0.005, 0.002], linen, w.cpu ? 30 : 58, 7)
  }
  m.oval([0.337, 0.326, 0.205], [0.071, 0.053, 0.06], 0xc1c6bc, [0.11, 0.27, -0.43], 24)
  const ribbon = (x, y, z) => linen(x, y, z).lerp(color(0x909fa2), 0.39 + 0.21 * sin(44 * z - 15 * y))
  for (const tail of [
    [
      [0.337, 0.328, 0.212, 0.041, 0.028],
      [0.345, 0.398, 0.181, 0.056, 0.031],
      [0.374, 0.466, 0.163, 0.065, 0.035],
      [0.413, 0.486, 0.136, 0.039, 0.019],
      [0.43, 0.468, 0.126, 0.004, 0.003],
    ],
    [
      [0.338, 0.329, 0.183, 0.043, 0.023],
      [0.403, 0.272, 0.209, 0.069, 0.027],
      [0.448, 0.197, 0.24, 0.073, 0.023],
      [0.492, 0.143, 0.249, 0.052, 0.018],
      [0.506, 0.113, 0.243, 0.028, 0.009],
      [0.507, 0.104, 0.237, 0.005, 0.003],
    ],
  ])
    sweep(m, tail, ribbon, w.cpu ? 16 : 26)
  mount(m, head, [0, 0, 0])
}

function earDisk(w, part, head) {
  const m = part('Диск у щеки')
  const coin = (x, y, z) => brass(x, y, z).lerp(color(0xf4df94), 0.08 + 0.21 * x)
  const start = m.shapes.length
  m.lathe(
    [0, 0, 0],
    [
      [0, -0.017],
      [0.102, -0.028],
      [0.169, -0.016],
      [0.186, -0.002],
      [0.186, 0.009],
      [0.169, 0.024],
      [0.126, 0.039],
      [0, 0.049],
    ],
    coin,
    44
  )
  m.ring([0, 0.005, 0], 0.176, 0.009, 0xc8a14d)
  placeParts(m, start, [0, 0, 0], [Math.PI / 2, 0, 0])
  m.oval([-0.016, 0.037, 0.052], [0.043, 0.057, 0.009], 0x34251b, [0, 0, 0.31], 18)
  for (let i = 0; i < 5; i++) {
    const a = (i * TAU) / 5 + 0.16
    m.oval(
      [-0.017 + 0.04 * sin(a), 0.041 + 0.045 * cos(a), 0.051],
      [0.017, 0.021, 0.006],
      0x30241a,
      [0, 0, -a],
      13
    )
  }
  for (const a of [0.13, 1.57, 2.7, 4.63]) {
    m.oval([0.181 * sin(a), 0.181 * cos(a), 0.017], [0.019, 0.021, 0.015], 0xe2c682, [], 13)
  }
  const disk = mount(m, head, [-0.432, -0.28, 0.021])
  disk.rotation.set(-0.012, -0.71, -0.13)
  const cord = part('Шнур диска')
  cord.curl(
    [
      [-0.365, -0.109, -0.014],
      [-0.48, -0.116, 0.055],
      [-0.465, -0.174, 0.075],
      [-0.397, -0.244, 0.143],
      [-0.283, -0.358, 0.245],
      [-0.144, -0.421, 0.297],
      [0.059, -0.46, 0.203],
    ],
    [0.008, 0.013, 0.01, 0.007, 0.006, 0.006, 0.002],
    0xc3ac7c,
    w.cpu ? 22 : 38,
    7
  )
  mount(cord, head, [0, 0, 0])
  return disk
}

const collarCentre = new Vector3(2.19, 4.71, 0.247)
const shawmAxis = new Vector3(4.46, 6, -0.08).normalize()
const collarFrame = new Quaternion().setFromUnitVectors(new Vector3(0, 1, 0), shawmAxis)
const collarPoint = (y, r, a) =>
  new Vector3(r * sin(a), y, r * cos(a)).applyQuaternion(collarFrame).add(collarCentre).toArray()

function fitting(w, part, parent, atLips) {
  const m = part('Золотая муфта шалмея')
  m.lathe(
    [0, 0, 0],
    [
      [0.228, -0.56],
      [0.347, -0.56],
      [0.396, -0.538],
      [0.414, -0.508],
      [0.41, -0.46],
      [0.378, -0.43],
      [0.389, -0.332],
      [0.402, -0.058],
      [0.406, 0.209],
      [0.4, 0.415],
      [0.416, 0.443],
      [0.419, 0.504],
      [0.387, 0.548],
      [0.257, 0.56],
    ],
    brass,
    56
  )
  for (const [y, r, c] of [
    [-0.521, 0.386, 0xdac384],
    [-0.449, 0.394, 0x5b391e],
    [0.438, 0.405, 0x684523],
    [0.502, 0.409, 0xdbbb6e],
  ])
    m.ring([0, y, 0], r, 0.011, c, undefined, 52)
  for (const a of [0.014, 1.61, 3.3, 5.02]) {
    for (const [rows, r, rr] of [
      [15, 0.133, 0.014],
      [9, 0.077, 0.012],
    ]) {
      for (let i = 0; i < rows; i++) {
        const t = (TAU * (i + 0.12 * sin(i * 2.5))) / rows
        const u = a + (r * sin(t)) / 0.403
        const y = 0.202 + r * cos(t)
        rings(
          m,
          2,
          w.cpu ? 7 : 11,
          (j, angle) => {
            const r = j === 0 ? rr : 0.001
            const theta = u + (r * cos(angle)) / 0.406
            const h = y + r * sin(angle) * (0.92 + 0.12 * cos(i))
            const radius = 0.407 + (j === 0 ? 0.002 : 0.004)
            return [radius * sin(theta), h, radius * cos(theta)]
          },
          0x30231a
        )
      }
    }
  }
  const o = mount(m, parent, collarCentre.toArray())
  o.quaternion.copy(collarFrame)
  const lead = part('Боковой мундштук')
  const socket = collarPoint(0.025, 0.401, -1.08)
  const p = new Vector3(...atLips)
  const a = new Vector3(...socket)
  const branch = a.clone().sub(p).normalize()
  const collarEnd = a.clone().addScaledVector(branch, 0.035)
  const lipsEnd = p.clone().addScaledVector(branch, -0.008)
  lead.curl(
    [
      lipsEnd.toArray(),
      p.clone().lerp(a, 0.27).toArray(),
      p
        .clone()
        .lerp(a, 0.62)
        .add(new Vector3(0, -0.029, 0.007))
        .toArray(),
      collarEnd.toArray(),
    ],
    [0.028, 0.029, 0.036, 0.057],
    brass,
    25,
    14
  )
  lead.rod(
    p.clone().addScaledVector(branch, 0.018).toArray(),
    p.clone().addScaledVector(branch, 0.049).toArray(),
    0.057,
    0.063,
    0xd4b77a,
    27
  )
  lead.rod(
    a.clone().addScaledVector(branch, -0.063).toArray(),
    collarEnd.toArray(),
    0.064,
    0.071,
    brass,
    24
  )
  mount(lead, parent, [0, 0, 0])
}

function body(w, part, parent) {
  const m = part('Тёмная одежда музыканта')
  // The lower body is screened by the drum. The mantle follows a bent
  // back and spreads over the folded legs before settling at ground level.
  const shape = [
    [0.08, 1.15, -2.26, 0.49, 0.35],
    [0.18, 1.13, -2.22, 0.64, 0.45],
    [0.4, 1.12, -2.19, 0.65, 0.47],
    [0.75, 1.1, -2.16, 0.68, 0.45],
    [1.09, 1.11, -2.21, 0.63, 0.45],
    [1.47, 1.31, -2.18, 0.57, 0.42],
    [1.91, 1.39, -2.15, 0.52, 0.39],
    [2.32, 1.33, -2.13, 0.48, 0.355],
    [2.67, 1.26, -2.08, 0.5, 0.35],
    [3.01, 1.22, -2.01, 0.52, 0.35],
    [3.36, 1.18, -1.89, 0.58, 0.37],
    [3.71, 1.14, -1.76, 0.61, 0.37],
    [3.99, 1.13, -1.66, 0.63, 0.33],
    [4.23, 1.08, -1.6, 0.6, 0.35],
    [4.4, 1.08, -1.49, 0.52, 0.35],
    [4.54, 1.12, -1.33, 0.39, 0.34],
    [4.65, 1.11, -1.16, 0.28, 0.31],
    [4.69, 1.1, -1.05, 0.22, 0.23],
  ]
  const coat = (j, a) => {
    const [y, x, z, rx, rz] = shape[j]
    const drop = clamp((4.63 - y) / 0.52)
    const pleat = 1 + drop * (0.07 * sin(8 * a + 0.82 * y) + 0.028 * cos(16 * a - 1.25 * y))
    return [x + rx * pleat * sin(a), y + 0.028 * drop * cos(7 * a + y), z + rz * pleat * cos(a)]
  }
  rings(m, shape.length, w.cpu ? 40 : 70, coat, (x, y, z) =>
    robe(x, y, z).lerp(color(0x141c20), 0.32 * clamp(1.8 - 0.89 * y))
  )
  for (const a of [-2.28, -0.68, 0.73, 2.1]) {
    const nodes = [1, 3, 5, 7, 10, 12, 14, 16].map((j) => coat(j, a + 0.15 * sin(j * 0.41)))
    m.curl(nodes, [0.002, 0.012, 0.013, 0.02, 0.012, 0.008, 0.001], robe, w.cpu ? 26 : 48, 8)
  }
  for (const [o, s, tilt] of [
    [[0.84, 0.119, -2.18], [0.239, 0.118, 0.441], -0.17],
    [[1.46, 0.124, -2.13], [0.25, 0.123, 0.445], 0.21],
  ])
    m.oval(o, s, 0x282218, [0, tilt, 0], 25)
  const mantle = mount(m, parent, [0, 0, 0])
  const upper = part('Шея и ворот музыканта')
  sweep(
    upper,
    [
      [1.1, 4.47, -1.35, 0.27, 0.27],
      [1.11, 4.62, -1.16, 0.26, 0.21],
      [1.1, 4.73, -0.98, 0.222, 0.178],
      [1.11, 4.85, -0.785, 0.189, 0.153],
      [1.12, 4.98, -0.65, 0.201, 0.149],
      [1.13, 5.07, -0.601, 0.182, 0.149],
    ],
    (x, y, z) => skin(x, y - 4.72, z + 0.73).lerp(color(0x522a1c), 0.25),
    w.cpu ? 18 : 36
  )
  upper.curl(
    [
      [0.84, 4.61, -1.269],
      [0.93, 4.51, -1.041],
      [1.139, 4.5, -0.97],
      [1.315, 4.55, -1.06],
      [1.367, 4.65, -1.207],
    ],
    [0.016, 0.035, 0.037, 0.027, 0.012],
    (x, y, z) => robe(x, y, z).lerp(color(0x84755a), 0.23),
    29,
    10
  )
  mount(upper, parent, [0, 0, 0])
  return mantle
}

function fingering(w, part, parent) {
  const m = part('Рука на шалмее')
  const umber = (x, y, z) =>
    skin(x - 0.91, y - 4.7, z).lerp(color(0xa46847), 0.18 + 0.1 * sin(34 * y + 11 * x))
  sweep(
    m,
    [
      [0.67, 4.31, -1.53, 0.207, 0.209],
      [0.596, 4.22, -1.48, 0.207, 0.234],
      [0.557, 4.129, -1.428, 0.194, 0.197],
      [0.582, 4.075, -1.405, 0.173, 0.166],
      [0.677, 4.066, -1.386, 0.166, 0.144],
      [0.761, 4.095, -1.365, 0.142, 0.143],
    ],
    robe,
    w.cpu ? 14 : 25
  )
  sweep(
    m,
    [
      [0.65, 4.089, -1.46, 0.128, 0.119],
      [0.741, 4.13, -1.408, 0.133, 0.119],
      [0.808, 4.199, -1.39, 0.134, 0.123],
      [0.909, 4.287, -1.355, 0.139, 0.128],
      [1.022, 4.374, -1.248, 0.137, 0.114],
      [1.13, 4.436, -0.937, 0.124, 0.096],
      [1.22, 4.487, -0.75, 0.103, 0.066],
      [1.314, 4.535, -0.566, 0.077, 0.062],
      [1.387, 4.568, -0.382, 0.061, 0.051],
      [1.444, 4.609, -0.247, 0.068, 0.052],
      [1.516, 4.656, -0.145, 0.093, 0.056],
      [1.569, 4.67, -0.098, 0.063, 0.043],
      [1.602, 4.672, -0.067, 0.043, 0.021],
    ],
    umber,
    w.cpu ? 18 : 30,
    [0, 1, 0]
  )
  m.curl(
    [
      [1.362, 4.599, -0.371],
      [1.422, 4.664, -0.236],
      [1.479, 4.702, -0.121],
      [1.552, 4.731, -0.053],
    ],
    [0.001, 0.011, 0.01, 0.002],
    0x9f674a,
    21,
    7
  )
  m.curl(
    [
      [1.46, 4.66, -0.169],
      [1.46, 4.751, -0.104],
      [1.447, 4.821, -0.049],
      [1.476, 4.872, -0.032],
      [1.499, 4.89, -0.047],
    ],
    [0.034, 0.034, 0.027, 0.02, 0.007],
    umber,
    22,
    10
  )
  mount(m, parent, [0, 0, 0])

  return [-0.09, -0.168, -0.25, -0.322].map((y, i) => {
    const digit = part('Палец на муфте')
    const root = [1.552 + 0.009 * i, 4.733 - 0.038 * i, -0.107 + 0.012 * i]
    const end = collarPoint(y, 0.403 - 0.004 * i, -1.73 - 0.102 * i)
    const v = end.map((p, j) => p - root[j])
    digit.curl(
      [
        [0, 0, 0],
        [v[0] * 0.37, v[1] * 0.34, v[2] * 0.29],
        [v[0] * 0.72, v[1] * 0.73 - 0.016, v[2] * 0.63],
        [v[0] - 0.007, v[1] - 0.003, v[2] - 0.017],
        v,
      ],
      [0.028 - 0.002 * i, 0.024 - 0.001 * i, 0.02 - 0.001 * i, 0.013 - 0.001 * i, 0.001],
      (x, y, z) => umber(x + root[0], y + root[1], z + root[2]),
      23,
      10
    )
    digit.oval(
      [v[0] - 0.024, v[1] + 0.01, v[2] - 0.009],
      [0.019 - 0.002 * i, 0.01, 0.005],
      0xb17d5d,
      [0, -0.55, 0.17],
      13
    )
    return mount(digit, parent, root)
  })
}

export function reedPlayer(w, parent) {
  const part = (name) => new Model(w, 1585, 702, name)
  const root = new Group()
  root.name = 'Музыкант в белой чалме'
  parent.add(root)
  const pivot = new Group()
  const atLips = new Vector3(...mouth)
    .applyAxisAngle(new Vector3(0, 1, 0), turn)
    .add(new Vector3(...headCentre))
  pivot.position.copy(atLips)
  pivot.rotation.y = turn
  root.add(pivot)
  const head = new Group()
  head.position.set(-mouth[0], -mouth[1], -mouth[2])
  pivot.add(head)

  const mantle = body(w, part, root)
  // Drape the lower folds over the bank without moving the fixed lips.
  root.updateWorldMatrix(true, false)
  const cloth = mantle.geometry.attributes.position
  const v = new Vector3()
  for (let i = 0; i < cloth.count; i++) {
    if (cloth.getY(i) > 1.35) continue
    v.fromBufferAttribute(cloth, i).applyMatrix4(root.matrixWorld)
    const lift = (terrainY(w.ground, v.x, v.z) - root.matrixWorld.elements[13]) / parent.scale.y
    cloth.setY(i, cloth.getY(i) + (lift + 0.001) * clamp((1.35 - cloth.getY(i)) / 1.07))
  }
  mantle.geometry.computeVertexNormals()
  const fingers = fingering(w, part, root)
  const animateFace = face(part, head)
  turban(w, part, head)
  const disk = earDisk(w, part, head)
  fitting(w, part, root, atLips.toArray())
  resonator(w, 'reedLips', head, mouth)

  const animate = (t) => {
    const phase = ((t % 9.6) + 9.6) % 9.6
    const breath = pulse(phase, 1.85, 2.16, 2.24, 2.42)
    const pressure = pulse(phase, 2.4, 2.68, 4.18, 4.5)
    const air = pressure * (0.89 + 0.051 * sin(15 * phase) + 0.023 * sin(26 * phase))
    mantle.scale.y = 1 + 0.005 * breath + 0.002 * sin(1.37 * t)
    pivot.rotation.set(
      -0.023 * breath + 0.006 * sin(1.21 * t),
      turn + 0.011 * sin(0.83 * t) - 0.017 * air,
      0.014 * breath - 0.01 * air
    )
    disk.rotation.z = -0.13 + 0.016 * sin(1.97 * t + 0.3) + 0.01 * breath
    for (let i = 0; i < fingers.length; i++) {
      const ease = pulse(phase, 2.53 + i * 0.082, 2.67 + i * 0.09, 2.71 + i * 0.09, 2.85 + i * 0.095)
      fingers[i].rotation.y =
        -0.024 * breath - 0.029 * ease - 0.005 * pressure * (0.5 + 0.5 * sin(9 * t - i))
    }
    animateFace(t, phase, breath, air)
  }
  animate(0)
  w.animate.push(animate)
  return root
}
