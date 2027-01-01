import { CatmullRomCurve3, Vector3, MathUtils } from 'three'
import { Model } from '../world/art.js'
import { X, Z } from '../world/map.js'
import { rings, sweep } from '../world/sculpt.js'
import { color, fb, TAU } from '../paint.js'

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
  const o = m.place()
  root.add(o)
  o.position.set(2.524, 8.684, 0.062)
  return o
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
}

export function ossuary({ w, fig, view }) {
  const m = new Model(w, 1417, 405, 'Череп над пологом')
  skull(m, w.cpu ? 112 : 176)
  drape(m)
  const arch = m.place()
  const ring = key(w, arch)
  w.block(X(1417) - 1.34, Z(405) - 0.45, 0.68)
  const at = (x, y, z) =>
    arch.position
      .clone()
      .add(new Vector3(x, y, z))
      .toArray()
  const prisoner = fig({
    name: 'Перегнувшийся через ключ',
    xyz: at(2.53, 8.54, -0.06),
    pelvis: true,
    size: 1.47,
    lean: 94,
    look: [18, 13],
    hair: 'gray',
    skin: 0x9c9074,
    block: false,
    armL: [78, 8, 26],
    armR: [112, 14, 16],
    legR: [-7, 12, 29, 18, 32],
  })
  const p = prisoner.position.clone()
  w.animate.push((t) => {
    const a = 0.039 * sin(0.95 * t)
    ring.rotation.z = a
    ring.position.x = 2.524 + 1.447 * sin(a)
    prisoner.position.x = p.x + 1.59 * sin(a)
    prisoner.rotation.z = a
  })
  fig({
    name: 'Синий привратник',
    xyz: at(-0.63, 8.25, 0),
    pelvis: true,
    size: 1.6,
    lean: 51,
    pose: 'crouch',
    yaw: 68,
    hat: 'hood',
    cloth: 0x214d68,
    skirt: 0x1b3449,
    skin: 0x29323a,
    block: false,
  })
  fig({
    name: 'Под зубами',
    xyz: at(-0.14, 2.27, 1.12),
    pelvis: true,
    size: 2.12,
    pose: 'hang',
    roll: 164,
    skin: 0xb08d62,
    block: false,
  })
  fig({
    name: 'Смотритель полога',
    at: [1395, 411],
    size: 2.56,
    pose: 'guard',
    yaw: 55,
    demon: 'bird',
    skin: 0x345481,
    hat: 'hood',
    cloth: 0x244277,
    skirt: 0x17253b,
  })
  fig({
    name: 'Второй у полога',
    at: [1449, 419],
    size: 2.42,
    pose: 'plead',
    yaw: -73,
    skin: 0x998460,
    hair: 'bald',
  })
  view('key', 'Череп и ключ', at(2.8, 8.47, 6), at(0.6, 6.89, 0))
}
