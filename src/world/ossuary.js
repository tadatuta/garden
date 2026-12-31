import { nativePad } from './nativeHand.js'
import { supporting } from './cast.js'
import { deferSpan, tubeDigit } from './nativeSpan.js'
import { modelTrunk } from './figurePlanes.js'
import { CatmullRomCurve3, Vector3, MathUtils } from 'three'
import { Model } from './art.js'
import { X, Z } from './map.js'
import { sitter as studyHead } from './sitter.js'
import { hand } from './extremities.js'
import { rings, sweep, placeParts } from './sculpt.js'
import { color, fb, TAU } from '../paint.js'
import { accents } from './chorus.js'
import { pulse } from './rig.js'

// The left edge of the open right panel. Coordinates on the crop
// [1345,322,155,284], measured at width 655. One orbit on each side
// opens into the same canal. The missing mandible leaves the upper
// cheek teeth and incisors exposed below the long nasal bone.
const bone = 0xe6d29e,
  ivory = 0xffedbc,
  shadow = 0x7d562c,
  iron = 0x60583d
const { sin, cos, exp, abs } = Math
const smooth = MathUtils.smoothstep
function skull(m, n) {
  const boundary = new CatmullRomCurve3(
    [
      [154, 270],
      [169, 256],
      [247, 264],
      [313, 285],
      [346, 334],
      [383, 370],
      [423, 398],
      [434, 418],
      [398, 409],
      [416, 433],
      [461, 476],
      [471, 499],
      [471, 511],
      [447, 506],
      [425, 477],
      [390, 464],
      [365, 454],
      [316, 449],
      [281, 435],
      [256, 416],
      [241, 382],
      [208, 350],
      [176, 345],
      [168, 327],
      [148, 315],
    ].map(([x, y]) => new Vector3((x - 300) * 0.0125, 2.22 + (737 - y) * 0.0125, 0)),
    true
  )
  const orbit = [-0.627, 7.025]
  const c = new Vector3(...orbit, 0)
  const outer = Array.from({ length: n }, (_, k) => boundary.getPointAt(k / n))
  const row = 28
  // Different depth profiles at the forehead, zygomatic arch and snout.
  const geometry = rings(
    m,
    2 * row + 1,
    n,
    (i, a) => {
      const edge = outer[Math.round((a * n) / TAU) % n]
      const f = i / row - 1
      const d = edge.clone().sub(c).normalize()
      const r = 0.298 - 0.032 * d.x * d.y + 0.014 * d.y
      const t = cos((abs(f) * Math.PI) / 2)
      const p = c.clone().addScaledVector(d, r).lerp(edge, t)
      const h = sin((abs(f) * Math.PI) / 2)
      const bridge = exp(-((p.y - 7.61 + 0.59 * (p.x + 0.34)) ** 2) * 10)
      const crest = exp(-((p.y - 6.41 + 0.45 * p.x) ** 2) * 115)
      const width = 0.254 + 0.504 * (1 - smooth(p.x, -0.84, 1.71)) + 0.102 * bridge + 0.113 * crest
      const lip = exp(-((t - 0.095) ** 2) * 105)
      const z =
        -Math.sign(f) *
        (0.86 * width * h + 0.092 * lip + 0.018 * h * (sin(p.x * 6 + p.y) + cos(p.y * 9) * sin(p.x * 3)))
      return [p.x, p.y, z]
    },
    (x, y, z, k) => {
      const rowIndex = Math.floor(k / n)
      const inner = Math.min(rowIndex, 2 * row - rowIndex)
      const unlit = 1 - smooth(inner, 0, 2.8)
      const stain = 1 - smooth(y + 0.52 * x, 6.09, 6.86)
      return color(bone)
        .lerp(color(shadow), 0.72 * stain)
        .multiplyScalar(
          (0.89 + 0.082 * fb(12 * x, 14 * y) + 0.051 * sin(48 * x + 81 * y) + 0.16 * z) *
            (1 - 0.64 * unlit)
        )
    }
  )
  // Both lips turn into a dark, open tunnel with a continuous bone rim.
  const p = geometry.attributes.position
  rings(
    m,
    9,
    n,
    (i, a) => {
      const k = Math.round((a * n) / TAU) % n
      const j = k + 2 * row * n
      return [p.getX(k), p.getY(k), p.getZ(j) * (1 - i / 8) + (p.getZ(k) * i) / 8]
    },
    (x, y, z) => color(shadow).multiplyScalar(0.16 + 0.44 * abs(z))
  )
  for (const side of [-1, 1]) {
    // Alveolar ridges, continuous above the cheek teeth and incisors.
    sweep(
      m,
      [
        [0.014, 6.033, 0.163 * side, 0.008],
        [0.165, 5.934, 0.218 * side, 0.119],
        [0.61, 5.824, 0.168 * side, 0.137],
        [0.96, 5.716, 0.122 * side, 0.106],
        [1.099, 5.691, 0.113 * side, 0.013],
      ],
      0xceb283,
      17
    )
    m.oval([1.944, 5.123, side * 0.101], [0.193, 0.129, 0.158], 0xcaa56e, [0, 0, -0.55], 18)
    for (let j = 0; j < 7; j++) {
      const t = j / 6
      const center = [0.134 + t * 0.88, 5.77 - 0.193 * t + 0.045 * sin(4 * t), side * (0.236 - 0.116 * t)]
      m.oval(
        center,
        [0.103, 0.163 - 0.039 * t, 0.094],
        j % 3 === 1 ? 0xaf854d : bone,
        [0.084 * side, 0.02, 0.085 - t * 0.35],
        12
      )
      m.curl(
        [
          [center[0] - 0.036, center[1] + 0.041, center[2] + side * 0.078],
          [center[0], center[1] - 0.066, center[2] + side * 0.082],
          [center[0] + 0.016, center[1] - 0.12, center[2] + side * 0.044],
        ],
        [0.01, 0.013, 0.003],
        0x866130,
        5,
        5
      )
    }
    for (let j = 0; j < 3; j++)
      m.oval(
        [1.916 + 0.056 * j, 5.016 - 0.011 * j, side * (0.046 + 0.081 * j)],
        [0.081, 0.171, 0.062],
        0xd2ac71,
        [-0.044 * side, 0.23, 0.35],
        13
      )
    m.curl(
      [
        [-1.77, 7.41, 0.31 * side],
        [-1.49, 7.56, 0.52 * side],
        [-1.08, 7.4, 0.63 * side],
        [-0.82, 7.32, 0.672 * side],
      ],
      [0.012, 0.054, 0.049, 0.019],
      ivory,
      21,
      8
    )
    m.curl(
      [
        [0.04, 6.24, 0.389 * side],
        [0.35, 6.16, 0.443 * side],
        [0.65, 6.092, 0.391 * side],
        [1.28, 5.671, 0.177 * side],
      ],
      [0.01, 0.051, 0.042, 0.001],
      0xd6b37a,
      23,
      9
    )
    m.oval([0.736, 6.181, 0.338 * side], [0.065, 0.026, 0.024], 0x614526, [0, 0.28, -0.43])
  }
  // Small irregular sutures, following the rounded surface.
  for (const j of [4, 7, 9, 2 * row - 6]) {
    const path = []
    for (let k = 0; k < 9; k++) {
      const index = j * n + Math.round(n * (0.035 + 0.007 * k))
      const v = new Vector3().fromBufferAttribute(p, index)
      v.addScaledVector(new Vector3().fromBufferAttribute(geometry.attributes.normal, index), 0.004)
      path.push(v.toArray())
    }
    m.curl(
      path,
      path.map((_, j) => (j === 0 || j === 8 ? 0.001 : 0.006)),
      0xbba173,
      14,
      5
    )
  }
}

// A grey figure folded over the lower inner arc of the key ring. The
// chest goes out on the near side, knees and feet hang behind the metal.
function burden(m) {
  const skin = 0x9a8d70
  const back = sweep(
    m,
    [
      [0.293, -0.014, -0.268, 0.075, 0.087],
      [0.25, 0.18, -0.161, 0.149, 0.107],
      [0.19, 0.216, -0.092, 0.173, 0.149],
      [0.106, 0.19, 0.018, 0.143, 0.103],
      [0.028, 0.143, 0.118, 0.148, 0.105],
      [-0.039, 0.061, 0.22, 0.177, 0.114],
      [-0.112, -0.051, 0.267, 0.191, 0.146],
      [-0.165, -0.134, 0.281, 0.119, 0.095],
      [-0.186, -0.207, 0.294, 0.071, 0.065],
    ],
    skin,
    22,
    [0.89, -0.4, 0]
  )
  modelTrunk(back, 22, { hip: 2, chest: 5.63, reach: -0.157, strength: 0.97 })
  studyHead(
    m,
    [-0.224, -0.293, 0.312],
    5,
    [2.209, -0.49, 0.35],
    { skin, wig: 0x52483a, length: 0.45 },
    { tension: 0.62, lean: -0.25, flush: 0.15 }
  )
  for (const d of [-1, 1]) {
    const knee = [0.305 + 0.114 * d, -0.244, -0.267 + 0.08 * d],
      ankle = [0.558 + 0.113 * d, -0.559, -0.155 + d * 0.056]
    sweep(
      m,
      [
        [0.151 + 0.084 * d, 0.148, -0.219, 0.079],
        [0.185 + 0.088 * d, 0.147, -0.169, 0.103],
        [0.225 + 0.095 * d, 0.063, -0.219, 0.099],
        [0.244 + 0.1 * d, -0.065, -0.25, 0.074],
        [...knee, 0.058],
        [knee[0] + 0.077, -0.326, knee[2] + 0.034, 0.076],
        [ankle[0] - 0.032, -0.5, ankle[2] - 0.011, 0.044],
        [...ankle, 0.034],
        [ankle[0] + 0.007, -0.64, ankle[2] + 0.044, 0.05],
        [ankle[0] - 0.016, -0.72, ankle[2] + 0.067, 0.04],
        [ankle[0] - 0.03, -0.744, ankle[2] + 0.077, 0.004],
      ],
      skin,
      15
    )
    deferSpan(m.shapes.at(-1), supporting(), 2, 15, 0, 7, 4)
    const elbow = [-0.248 + d * 0.169, -0.324, 0.312 + d * 0.071],
      wrist = [-0.354 + 0.15 * d, -0.557 + d * 0.032, 0.354 + 0.08 * d]
    sweep(
      m,
      [
        [-0.075 + 0.083 * d, -0.024, 0.251, 0.031],
        [-0.103 + 0.165 * d, -0.066, 0.282 + 0.06 * d, 0.078],
        [-0.148 + 0.18 * d, -0.165, 0.296 + 0.054 * d, 0.059],
        [...elbow, 0.043],
        [(elbow[0] + wrist[0]) * 0.5, -0.42, 0.344 + 0.071 * d, 0.046],
        [...wrist, 0.026],
      ],
      skin,
      14
    )
    deferSpan(m.shapes.at(-1), supporting(), 0, 14, 0, 5, 3)
    hand(m, elbow, wrist, d, skin, false, 0.81)
  }
}
function key(w, root) {
  const m = new Model(w, 1417, 405, 'Ключ над мертвецами')
  const brass = (x, y, z) =>
    color(0x94896c).multiplyScalar(0.69 + 0.43 * sin(31 * z + 2 * y) + 0.094 * fb(x * 13, 27 * y))
  m.ring([0, 0, 0], 0.414, 0.065, brass, [0, 0, 0], 48)
  m.rod([0, -0.384, 0], [0, -1.806, 0], 0.077, 0.109, brass, 24)
  for (const y of [-0.429, -0.492, -1.74, -1.784])
    m.ring([0, y, 0], y < -1 ? 0.104 : 0.086, 0.016, 0xc9b990, undefined, 21)
  m.oval([0, -1.807, 0], [0.078, 0.009, 0.078], 0x191911)
  for (const [x, y, a, b] of [
    [0.181, -1.63, 0.295, 0.1],
    [0.282, -1.397, 0.094, 0.47],
    [0.468, -1.21, 0.4, 0.105],
    [0.466, -1.415, 0.081, 0.416],
    [0.625, -1.47, 0.092, 0.556],
  ]) {
    m.box([x, y, 0], [a, b, 0.109], brass)
    m.box([x - 0.5 * a + 0.009, y, 0.058], [0.012, b, 0.005], 0xc1b994)
  }
  for (const d of [-1, 1]) m.rod([d * 0.178, 1.447, -0.08], [0.03 * d, 0.436, 0], 0.012, 0.013, iron, 7)
  const captive = m.shapes.length
  burden(m)
  placeParts(m, captive, [-0.082, -0.41, 0], [0, 0, 0])
  for (const g of m.shapes) g.deleteAttribute('joints')
  const o = m.place()
  root.add(o)
  o.position.set(2.524, 8.684, 0.062)
  const chime = accents(w, 'keyChafe', o, 13.2, [3.91, 9.37], [0, 0.42, 0])
  w.animate.push((t) => {
    const phase = t % 13.2
    const swing =
      0.044 * pulse(phase, 2.61, 3.91, 4.1, 5.935) - 0.032 * pulse(phase, 7.697, 9.37, 9.57, 12.75)
    o.rotation.z = swing
    o.position.x = 2.524 + 1.447 * sin(swing)
    o.position.y = 10.131 - 1.447 * cos(swing)
    chime(t)
  })
}

const blue = 0x174562,
  midnight = 0x102335
// Bell-shaped cowls. The front of the fabric turns under into a dark
// aperture with two raised lids; the back continues to a point.
function cowl(m, at, yaw, tilt = 0) {
  const start = m.shapes.length
  const profile = [
    [0.01, -0.218, -0.108],
    [0.226, -0.176, -0.119],
    [0.183, -0.066, -0.054],
    [0.173, 0.074, -0.003],
    [0.121, 0.181, 0.003],
    [0.033, 0.199, -0.027],
    [0.002, 0.189, -0.04],
  ]
  rings(
    m,
    profile.length,
    28,
    (i, a) => {
      const [r, y, z] = profile[i],
        w = r * (1 + 0.074 * sin(5 * a + 0.4 * i))
      return [sin(a) * w, y - 0.034 * cos(a), z + cos(a) * w]
    },
    (x, y, z) => color(blue).multiplyScalar(0.78 + 0.17 * cos(x * 43 + y * 11) + y)
  )
  m.oval([0, -0.037, 0.142], [0.105, 0.139, 0.036], 0x101720, [-0.31, 0, 0], 18)
  m.curl(
    [
      [-0.118, -0.082, 0.117],
      [-0.095, 0.036, 0.136],
      [0, 0.096, 0.142],
      [0.101, 0.032, 0.134],
      [0.126, -0.093, 0.118],
    ],
    [0.008, 0.018, 0.023, 0.018, 0.009],
    0x4a7d94,
    16,
    7
  )
  for (const d of [-1, 1]) m.oval([d * 0.043, -0.004, 0.177], [0.023, 0.009, 0.009], 0xab9870)
  placeParts(m, start, at, [tilt, yaw, 0])
}
function handler(m) {
  // The iron point lodges in the lower lip of the orbit. Both fingers
  // close around the same rigid shaft at known distances from its end.
  const at = (t) => [-0.846 + t * 2.44, 6.789 + t * 2.943, 0.582 + t * 0.763]
  m.rod(at(0.045), at(1), 0.025, 0.016, iron, 15)
  m.rod(at(0), at(0.088), 0.003, 0.059, 0x908774, 10)
  m.rod(at(0.088), at(0.113), 0.059, 0.028, 0x675b48, 10)
  m.rod(at(0.939), at(1.005), 0.015, 0.001, 0xc5bd94)
  const suit = m.shapes.length
  sweep(
    m,
    [
      [-0.326, 8.132, 0.216, 0.047],
      [-0.313, 8.169, 0.214, 0.167],
      [-0.238, 8.274, 0.19, 0.207],
      [-0.152, 8.413, 0.241, 0.176],
      [-0.037, 8.523, 0.313, 0.201],
      [0.041, 8.638, 0.463, 0.11],
      [0.045, 8.639, 0.504, 0.063],
    ],
    blue,
    21
  )
  deferSpan(m.shapes.at(-1), supporting(), 4, 21)
  cowl(m, [0.087, 8.689, 0.565], 0.697, 0.45)
  for (const d of [-1, 1]) {
    const t = 0.537 + 0.049 * d
    const [x, y, z] = at(t)
    const handStart = m.shapes.length
    const arm = [
      [0.035 + d * 0.137, 8.514, 0.389, 0.09],
      [0.069 + d * 0.169, 8.494, 0.431, 0.097],
      [0.162 + d * 0.178, 8.501, 0.713, 0.071],
      [x - 0.099, y - 0.038, z - 0.194, 0.047],
      [x - 0.039, y - 0.019, z - 0.036, 0.032],
    ]
    deferSpan(sweep(m, arm, midnight, 14), supporting(), 0, 14)
    for (let j = -2; j <= 2; j++) {
      const [a, b, c] = at(t + j * 0.0052)
      m.curl(
        [
          [a - 0.045, b, c - 0.031],
          [a - 0.032, b + 0.008, c + 0.02],
          [a + 0.019, b - 0.008, c + 0.03],
          [a + 0.028, b - 0.008, c],
        ],
        [0.013, 0.012, 0.009, 0.006],
        blue,
        7,
        6
      )
      tubeDigit(m.shapes.at(-1), supporting(), j + 2)
    }
    placeParts(m, handStart, [0, 0.112, 0], [0, 0, 0])
    sweep(
      m,
      [
        [-0.256, 8.22, 0.215 + d * 0.072, 0.119],
        [-0.104, 8.265, 0.462 + d * 0.101, 0.124],
        [0.147, 8.184, 0.539 + d * 0.13, 0.091],
        [0.113, 8.077, 0.541 + d * 0.13, 0.067],
        [-0.224, 8.035, 0.511 + d * 0.157, 0.041],
        [-0.309, 8.097, 0.489 + d * 0.168, 0.006],
      ],
      midnight,
      15
    )
    deferSpan(m.shapes.at(-1), supporting(), 2, 15)
  }
  placeParts(m, suit, [0, -0.112, 0], [0, 0, 0])
}

function drape(m) {
  // Blasted masonry carries the skull. Leave a dark opening under its
  // forward rim, above the canopy and the suspended creature.
  const stone = (x, y, z) =>
    color(0x29251e).multiplyScalar(0.66 + 0.39 * fb(x * 4, y * 9) + 0.16 * sin(z * 17 + x * 3))
  for (let i = 0; i < 15; i++) {
    const x = -1.349 + (i % 2) * 0.022 - 0.011 * i
    m.box([x, i * 0.491 - 0.217, -0.46], [0.762 + 0.06 * cos(i), 0.499, 0.862], stone, [
      0,
      0.036 * sin(i),
      0,
    ])
  }
  m.rod([-1.463, 6.484, -0.409], [1.137, 5.551, -0.147], 0.142, 0.068, iron, 11)
  for (const x of [-1.719, -1.221]) {
    m.rod([x, -0.48, 0.017], [x, 6.52, 0.017], 0.094, 0.057, 0x332b1e, 13)
    for (let i = 0; i < 3; i++) m.ring([x, 4.949 + i * 0.49, 0.017], 0.078, 0.013, iron, undefined, 16)
  }
  // Ropes tie both corners of the cloth to the ruined wall and jaw.
  for (const d of [-1, 1]) {
    const a = [0.707 + 1.143 * d, 5.516 + 0.39 * d, 0.077]
    m.rod(a, d < 0 ? [-1.452, 5.913, -0.094] : [1.52, 5.441, -0.138], 0.013, 0.009, iron)
  }
  m.rod([-0.41, 6.059, 0.061], [-0.16, 2.22, 1.16], 0.012, 0.006, 0xcfa765)
  m.rod([-0.683, 6.055, -0.286], [2.52, 10.131, -0.078], 0.029, 0.014, iron)
  m.rod([2.316, 10.125, -0.077], [2.729, 10.134, -0.077], 0.017, 0.013, iron)
  // A tattered maroon cloth falls in a deep catenary under the teeth.
  rings(
    m,
    27,
    56,
    (i, a) => {
      const f = i / 26
      const u = sin(a)
      return [
        0.707 + u * (1.143 - 0.402 * f),
        4.576 - 1.754 * f + 0.39 * u + (0.94 + 0.219 * f) * u * u - 0.069 * sin(8 * u + f * 3),
        0.077 + 0.086 * cos(a) + 0.095 * sin(18 * u + f * 4) + 0.137 * f,
      ]
    },
    (x, y, z) => color(0x652f37).multiplyScalar(0.334 + 0.63 * z + 0.118 * fb(x * 19, y * 14))
  )
  for (const d of [-1, 1]) {
    const x = d > 0 ? 2.353 : -1.206,
      y = d > 0 ? 4.422 : 3.075
    sweep(
      m,
      [
        [x + 0.25 * d, y - 0.46, 0.09, 0.009],
        [x + 0.144 * d, y - 0.342, 0.142, 0.117],
        [x + 0.115 * d, y - 0.221, 0.162, 0.174],
        [x + 0.077 * d, y - 0.127, 0.136, 0.123],
        [x, y - 0.093, 0.133, 0.113],
      ],
      blue,
      18
    )
    deferSpan(m.shapes.at(-1), supporting(), 4, 18)
    cowl(m, [x, y, 0.214], -d * 0.914, 0.231)
    const grip = [x - 0.239 * d, y - 0.334, 0.371]
    sweep(
      m,
      [
        [x + 0.032 * d, y - 0.124, 0.177, 0.071],
        [x + 0.095 * d, y - 0.294, 0.292, 0.08],
        [x - 0.079 * d, y - 0.373, 0.383, 0.049],
        [...grip, 0.028],
      ],
      blue,
      12
    )
    deferSpan(m.shapes.at(-1), supporting(), 0, 12)
    m.rod([x - 0.018 * d, y - 0.046, 0.338], [x - 0.556 * d, y - 0.756, 0.429], 0.011, 0.008, 0xbbaa79)
    nativePad(m.oval(grip, [0.056, 0.043, 0.039], 0x2c5266), supporting())
  }
  // The two small apparitions have long tails that wind back around
  // the left pillar and the suspension of the maroon cloth.
  m.curl(
    [
      [2.6, 3.973, 0.088],
      [2.79, 3.849, 0.028],
      [2.66, 4.283, 0.121],
      [2.031, 4.55, 0.014],
      [1.79, 5.04, 0.074],
      [1.637, 5.401, 0.032],
    ],
    [0.039, 0.022, 0.014, 0.013, 0.008, 0.002],
    blue,
    31,
    8
  )
  m.curl(
    [
      [-1.45, 2.625, 0.094],
      [-1.52, 2.52, 0.131],
      [-1.689, 2.659, 0.106],
      [-1.709, 2.833, 0.012],
    ],
    [0.046, 0.038, 0.027, 0.009],
    blue,
    17,
    8
  )
  // A pair of legs protrudes from a vessel in the shadow below the jaw.
  const begin = m.shapes.length
  m.lathe(
    [0, 0, 0],
    [
      [0.01, 0.37],
      [0.272, 0.37],
      [0.378, -0.311],
      [0.387, -0.35],
      [0.338, -0.357],
      [0.229, 0.308],
      [0.003, 0.312],
    ],
    0x684a25,
    24
  )
  for (const d of [-1, 1]) {
    const z = 0.103 * d
    sweep(
      m,
      [
        [0, -0.01, z, 0.11],
        [0.07, -0.276, z, 0.106],
        [0.09, -0.412, z, 0.071],
        [0.036, -0.537, z, 0.076],
        [-0.109, -0.733, z, 0.045],
        [-0.128, -0.827, z, 0.038],
        [-0.083, -0.88, z, 0.055],
        [0.047, -0.921, z, 0.046],
        [0.071, -0.935, z, 0.003],
      ],
      0xac9064,
      14
    )
    deferSpan(m.shapes.at(-1), supporting(), 2, 14, 0, 5, 2)
  }
  placeParts(m, begin, [-0.336, 5.42, 0.423], [0.081, 0, 1.109])
}
export function ossuary(w) {
  const m = new Model(w, 1417, 405, 'Под черепом лошади')
  skull(m, w.cpu ? 112 : 176)
  handler(m)
  drape(m)
  const root = m.place()
  key(w, root)
  w.block(X(1417) - 1.201, Z(405) - 0.454, 0.749)
  return root
}
