import { supporting } from '../cast.js'
import { deferSpan } from '../nativeSpan.js'
import { passenger } from './passenger.js'
import { Euler, Matrix4, Vector3 } from 'three'
import { TAU, clamp, color, mix } from '../../paint.js'
import { expression } from '../acting.js'
import { Model, ink, ivory } from '../art.js'
import { mount } from '../chorus.js'
import { digit } from '../extremities.js'
import { ribbon } from '../eyes.js'
import { fitPads } from '../footing.js'
import { sitter as studyHead } from '../sitter.js'
import { assign, bind, blink, palette, pulse } from '../rig.js'
import { placeParts, rings, surfaceSampler, sweep } from '../sculpt.js'

const skin = 0xe5bd92,
  madder = 0x973e37
const { sin, cos, exp, PI } = Math
const bell = (x, w) => exp(-((x / w) ** 2))
const rose = (x, y, z) => {
  const shoulder = bell(x - 0.39, 0.33) * bell(y - 2.36, 0.82)
  const light = clamp(0.43 + 0.39 * x + 0.2 * z + 0.34 * shoulder)
  const brush = sin(42 * x + 7 * y - 31 * z) * cos(17 * x - 11 * y)
  return color(0xc1675b)
    .lerp(color(0xf2bbad), light)
    .multiplyScalar(0.78 + 0.091 * y + 0.042 * brush + 0.021 * cos(79 * y + 53 * z))
}
const forearm = (x, y, z) =>
  color(skin)
    .lerp(color(0x87664b), clamp(0.29 - 0.85 * z + 0.31 * bell(y - 2.59, 0.158)))
    .multiplyScalar(0.91 + 0.063 * sin(26 * x - 16 * y + 17 * z) + 0.019 * sin(104 * y + 29 * z))

// The broad folds break up near the hem and gather under the raised arm.
function gown(m) {
  const outline = [
    [0.114, 0.478, 0.389, 0.046],
    [0.134, 0.52, 0.422, 0.048],
    [0.174, 0.515, 0.419, 0.048],
    [0.248, 0.498, 0.407, 0.045],
    [0.49, 0.456, 0.38, 0.032],
    [0.84, 0.429, 0.347, 0.021],
    [1.21, 0.395, 0.303, 0.01],
    [1.55, 0.364, 0.281, 0],
    [1.79, 0.323, 0.245, 0],
    [1.96, 0.306, 0.238, 0],
    [2.13, 0.322, 0.252, 0.009],
    [2.32, 0.372, 0.275, 0.021],
    [2.47, 0.427, 0.265, 0.049],
    [2.59, 0.464, 0.235, 0.066],
    [2.68, 0.451, 0.2, 0.073],
    [2.738, 0.383, 0.173, 0.08],
    [2.791, 0.218, 0.157, 0.084],
    [2.807, 0.136, 0.132, 0.087],
  ]
  const n = m.world.cpu ? 60 : 90
  const seam = (j, a) => {
    const [y, r, d, z] = outline[j]
    const s = sin(a),
      f = cos(a),
      gather = clamp((y - 1.64) * 1.25)
    const t = a - 0.19 * sin(1.74 * y + a) + 0.22 * gather * f
    const broad = sin(5 * t + 1.35 * y - 0.55 * cos(3 * a))
    const flute =
      (0.041 - 0.032 * gather) * (0.76 * broad + 0.33 * broad ** 3 + 0.25 * cos(11 * t + y)) +
      0.025 * gather * sin(12 * t + 13 * y) * bell(y - 2.43 + 0.13 * s, 0.24)
    return [
      s * (r + flute) - 0.048 * gather,
      y - 0.074 * s * gather + 0.11 * flute + 0.025 * sin(5 * a) * clamp(1 - y),
      z + f * (d + flute),
    ]
  }
  rings(m, outline.length, n, seam, (x, y, z, i) => (i < 2 * n ? color(madder) : rose(x, y, z)))
  for (const j of [1, 2, 17])
    m.curl(
      Array.from({ length: n + 1 }, (_, i) => seam(j, (i * TAU) / n)),
      [j === 17 ? 0.009 : 0.006],
      j === 1 ? madder : j === 17 ? 0x713b34 : 0xe4a28e,
      n,
      6
    )
  sweep(
    m,
    [
      [-0.048, 2.72, 0.078, 0.142],
      [-0.052, 2.799, 0.089, 0.125],
      [-0.047, 2.904, 0.109, 0.111],
      [-0.04, 3.038, 0.119, 0.115],
    ],
    skin,
    22
  )
  // Stagger the feet. The nearer shoe points further out from the hem.
  for (const side of [-1, 1]) {
    const first = m.shapes.length
    m.rod([0, 0.07, 0], [0, 0.51, 0], 0.086, 0.121, 0x533027, 15)
    sweep(
      m,
      [
        [0, 0.093, -0.127, 0.005],
        [0, 0.098, -0.085, 0.08, 0.092],
        [0, 0.104, 0, 0.098, 0.103],
        [0, 0.079, 0.096, 0.109, 0.079],
        [0, 0.058, 0.191, 0.104, 0.058],
        [0, 0.055, 0.317, 0.072, 0.055],
        [0, 0.077, 0.416, 0.025, 0.031],
        [0, 0.102, 0.45, 0.002, 0.002],
      ],
      0x552f21,
      16,
      [0, 1, 0]
    )
    placeParts(m, first, [side * 0.193, 0, 0.053 - side * 0.088], [0, 0.23 * side, 0])
  }
}

// Letter-space coordinates also guide the opposing fingers and the thumb.
const overhead = { center: [-0.068, 3.466, 0.116], angle: [-1.139, 0.054, 0.049], half: [0.484, 0.32] }
const held = { center: [-0.09, 2.251, 0.479], angle: [-0.631, 0.157, -0.053], half: [0.183, 0.155] }
function letterPoint({ center, angle }) {
  const frame = new Matrix4().makeRotationFromEuler(new Euler(...angle, 'YXZ')).setPosition(...center)
  const v = new Vector3()
  return (x, y, z) => v.set(x, y, z).applyMatrix4(frame).toArray()
}
const above = letterPoint(overhead),
  below = letterPoint(held)
const sealPoint = [0.017, 0.086, 0.035]

function letter(m, high) {
  const pose = high ? overhead : held
  const start = m.shapes.length
  const [x, y] = pose.half
  const cockle = (u, v) => 0.005 * cos(8 * u - 5 * v) + 0.006 * u * v
  const corners = (u, v) => 1 - 0.048 * Math.abs(u * v) ** 8
  const paper = (u, v, layer) => [x * u * corners(u, v), y * v * corners(u, v), cockle(u, v) + layer]
  const fiber = (x, y, z) =>
    color(z > 0 ? ivory : 0xeee0c3).multiplyScalar(
      0.97 + 0.018 * cos(31 * x + 25 * y) + 0.013 * sin(114 * x - 37 * y)
    )
  const n = m.world.cpu ? 12 : 20
  for (const side of [-1, 1]) ribbon(m, n, 8, (u, v) => paper(u, side * (1 - 2 * v), side * 0.006), fiber)
  const edges = [(t) => [-1, t], (t) => [t, 1], (t) => [1, -t], (t) => [-t, -1]]
  for (const edge of edges) {
    ribbon(m, n, 2, (t, v) => paper(...edge(-t), 0.006 - 0.016 * v), 0xc7ae85)
    m.curl(
      Array.from({ length: 9 }, (_, i) => paper(...edge(i / 4 - 1), -0.005)),
      [0.0025],
      0xf3dfb8,
      n,
      5
    )
  }
  // The upper flap lies over the two folded corners, with a dark line at its free edge.
  const apex = high ? -0.18 : -0.3
  const fold = (u) => apex + (1 - apex) * Math.abs(u) ** 0.91
  ribbon(m, n, 6, (u, v) => paper(u, mix(1, fold(u), v), 0.011 + 0.003 * sin(PI * v)), 0xf5e9cf)
  for (const d of [-1, 1]) {
    for (const [u, v, tip] of [
      [d, 1, apex],
      [d, -1, apex + 0.025],
    ]) {
      m.curl(
        Array.from({ length: 7 }, (_, i) => {
          const t = i / 6
          return paper(u * (1 - t), mix(v, tip, t), v > 0 ? 0.011 : 0.007)
        }),
        [0.001, 0.003, 0.001],
        0xbba585,
        n,
        5
      )
    }
  }
  const [cx, cy] = high ? [x - 0.059, 0.031] : sealPoint
  const r = high ? 0.074 : 0.049
  for (const side of high ? [-1, 1] : [1]) {
    const z = side * 0.017
    m.oval([cx, cy, z], [r, r * 0.96, 0.014], 0xb93620, [], 24)
    const rim = Array.from({ length: 29 }, (_, i) => {
      const a = (i * TAU) / 28,
        radius = r * (0.83 + 0.054 * sin(5 * a) + 0.025 * cos(9 * a))
      return [cx + radius * sin(a), cy + 0.96 * radius * cos(a), z + side * (0.009 + 0.002 * cos(3 * a))]
    })
    m.curl(rim, [0.0035], 0xd4572e, 36, 6)
    m.curl(
      [
        [cx - 0.34 * r, cy - 0.25 * r, z + side * 0.012],
        [cx - 0.08 * r, cy + 0.34 * r, z + side * 0.014],
        [cx + 0.32 * r, cy + 0.22 * r, z + side * 0.013],
        [cx + 0.19 * r, cy - 0.3 * r, z + side * 0.014],
      ],
      [0.001, 0.004, 0.004, 0.001],
      0x862a1b,
      15,
      5
    )
  }
  placeParts(m, start, pose.center, pose.angle)
}

function raised(m) {
  sweep(
    m,
    [
      [-0.324, 2.656, 0.065, 0.105],
      [-0.421, 2.636, 0.064, 0.145],
      [-0.526, 2.601, 0.087, 0.122],
      [-0.643, 2.569, 0.109, 0.101],
      [-0.725, 2.575, 0.127, 0.092],
      [-0.753, 2.641, 0.139, 0.097],
      [-0.74, 2.743, 0.145, 0.1],
      [-0.693, 2.903, 0.149, 0.082],
      [-0.627, 3.08, 0.155, 0.056],
      [-0.591, 3.198, 0.159, 0.049, 0.056],
      [-0.575, 3.241, 0.164, 0.041, 0.069],
      [-0.544, 3.302, 0.167, 0.041, 0.083],
      [-0.49, 3.345, 0.17, 0.036, 0.085],
      [-0.445, 3.365, 0.171, 0.016, 0.068],
    ],
    forearm,
    m.world.cpu ? 12 : 22
  )
  deferSpan(m.shapes.at(-1),supporting(),0,m.world.cpu?12:22,0,9,5)
  sweep(
    m,
    [
      [-0.284, 2.645, 0.064, 0.125],
      [-0.372, 2.659, 0.068, 0.18],
      [-0.434, 2.647, 0.072, 0.167],
      [-0.461, 2.633, 0.074, 0.172],
      [-0.474, 2.63, 0.075, 0.143],
    ],
    rose,
    24
  )
  // The fingers press on the underside. The thumb hooks around the left edge.
  for (let j = 0; j < 4; j++) {
    const u = [-0.249, -0.219, -0.23, -0.259][j]
    const v = [0.003, -0.027, -0.057, -0.083][j]
    digit(
      m,
      (t) => above(mix(-0.407, u, t), v + 0.008 * sin(PI * t), -0.107 + 0.083 * sin(1.63 * t)),
      0.022 - 0.001 * j,
      skin,
      [0, -1, 0],0.86,1,j+1
    )
  }
  digit(
    m,
    (t) => above(-0.505 - 0.036 * sin(PI * t) + 0.041 * t ** 5, -0.038 + 0.102 * t, -0.143 + 0.165 * t),
    0.027,
    skin,
    [-1, 0, 0],0.86,1,0
  )
  letter(m, true)
}

function offer(m) {
  // The open cuff hangs well below the elbow, showing the crimson lining.
  const rows = [
    [0.418, 1.061, 0.334, 0.016, 0.023],
    [0.417, 1.129, 0.339, 0.064, 0.081],
    [0.411, 1.331, 0.353, 0.096, 0.109],
    [0.389, 1.583, 0.368, 0.137, 0.148],
    [0.354, 1.831, 0.384, 0.174, 0.182],
    [0.346, 1.986, 0.389, 0.192, 0.207],
    [0.348, 2.094, 0.384, 0.204, 0.218],
    [0.373, 2.187, 0.352, 0.176, 0.196],
    [0.418, 2.238, 0.286, 0.129, 0.129],
    [0.429, 2.262, 0.26, 0.031, 0.038],
  ]
  const sides = m.world.cpu ? 32 : 56
  const cuff = (j, a) => {
    const [x, y, z, r, d] = rows[j]
    const roll = clamp((y - 1.68) * 1.62)
    const fold = 1 + 0.092 * cos(5 * a + 2.2 * y) + 0.052 * sin(9 * a - 2 * y) * roll
    return [x + r * sin(a) * fold, y - 0.062 * cos(a) * roll, z + d * cos(a) * fold]
  }
  rings(m, rows.length, sides, cuff, (x, y, z, i) => {
    const turn = clamp((Math.floor(i / sides) - 6) / 3)
    return rose(x, y, z).lerp(color(madder), turn * (0.48 + 0.2 * sin(((i % sides) * TAU) / sides)))
  })
  m.curl(
    Array.from({ length: sides + 1 }, (_, i) => cuff(7, (i * TAU) / sides)),
    [0.009],
    0xe6a491,
    sides,
    6
  )
  sweep(
    m,
    [
      [0.372, 2.08, 0.343, 0.091],
      [0.247, 2.059, 0.483, 0.072],
      [0.162, 2.064, 0.536, 0.054],
      [0.107, 2.07, 0.559, 0.069, 0.043],
      [0.034, 2.079, 0.573, 0.085, 0.042],
      [-0.016, 2.084, 0.579, 0.083, 0.035],
      [-0.045, 2.086, 0.581, 0.071, 0.021],
    ],
    skin,
    18,
    [0, -1, 0]
  )
  deferSpan(m.shapes.at(-1),supporting(),0,18,0,2)
  // Index pad bears the back. The remaining fingers turn under the lower fold.
  for (let j = 0; j < 4; j++) {
    const y = [-0.129, -0.158, -0.175, -0.194][j]
    const z = [-0.024, -0.025, 0.008, 0.044][j]
    digit(
      m,
      (t) =>
        below(
          mix(0.075 - 0.005 * j, [-0.112, -0.13, -0.119, -0.087][j], t),
          mix(-0.159 - 0.023 * j, y, t) - 0.008 * sin(PI * t),
          mix(-0.058 + 0.031 * j, z, sin(1.62 * t))
        ),
      0.022 - 0.001 * j,
      skin,
      [0, -1, 0],0.86,1,j+1
    )
  }
  digit(
    m,
    (t) =>
      below(0.195 - 0.077 * t + 0.014 * sin(PI * t), -0.204 + 0.187 * t, 0.018 + 0.023 * sin(2.6 * t)),
    0.03,
    skin,
    [0, 0, 1],0.86,1,0
  )
  letter(m, false)
}

function locks(m) {
  const umber = 0x30211a
  const cap = (a, t, lift = 0) => {
    const front = Math.max(0, cos(a)),
      back = Math.max(0, -cos(a))
    const edge = 0.25 + 0.44 * front - 0.94 * back - 0.18 * bell(a - 1.32, 0.52) + 0.075 * sin(5 * a)
    const arc = t * Math.acos(clamp((edge - 0.15) / 0.91, -1, 1))
    const drift = a + 0.16 * sin(3 * t + 2 * a) * sin(PI * t)
    const curl = sin(11 * a - 6 * t + 0.8 * sin(5 * a))
    const r = sin(arc),
      swell = lift + 0.022 * curl * r
    return [
      (0.76 + swell) * r * sin(drift),
      0.15 + (0.91 + 0.5 * swell) * cos(arc),
      -0.062 + (0.88 + swell) * r * cos(drift),
    ]
  }
  const n = m.world.cpu ? 54 : 84,
    rows = m.world.cpu ? 18 : 26
  const hair = (x, y, z) =>
    color(umber).multiplyScalar(0.97 + 0.18 * sin(17 * x + 9 * y - 6 * z) + 0.12 * cos(23 * z - 6 * y))
  rings(
    m,
    rows,
    n,
    (j, a) => cap(a > PI ? a - TAU : a, Math.min(1, (rows - 1 - j) / (rows - 2)), j ? 0 : -0.042),
    hair
  )
  // Nested waves over the crown, with smaller hooked ends around the temples and nape.
  const count = m.world.cpu ? 26 : 43
  for (let i = 0; i < count; i++) {
    const a = -PI + (TAU * (i + 0.24 * sin(i * 2.37))) / count
    const phase = sin(i * 4.63)
    const front = Math.max(0, cos(a))
    const length = 0.29 + 0.19 * front + 0.08 * phase
    const path = (t, strand) =>
      cap(
        a + (0.19 + phase * 0.055) * sin(t * 7.3 + 0.9 * front) * t + strand,
        0.65 - 0.26 * front + length * t + 0.114 * sin(t * TAU) * t,
        0.026 + 0.041 * sin(PI * t) + 0.033 * t + strand * 0.58
      )
    m.curl(
      Array.from({ length: 16 }, (_, j) => path(j / 15, 0)),
      [0.004, 0.041, 0.067, 0.058, 0.039, 0.004],
      color(umber).multiplyScalar(0.94 + 0.21 * phase),
      23,
      8
    )
    for (const strand of m.world.cpu ? [0.039] : [0.029, 0.059])
      m.curl(
        Array.from({ length: 13 }, (_, j) => path(j / 12, strand)),
        [0.001, 0.009, 0.013, 0.008, 0.001],
        color(0x4b3325).multiplyScalar(0.92 + 0.17 * phase),
        21,
        6
      )
  }
  for (const d of [-1, 1])
    for (let i = 0; i < 7; i++) {
      const a = d * (0.42 + i * 0.347)
      const drop = 0.022 + i * 0.01
      const loop = (t, strand) => {
        const curl = 6.7 * t + i * 0.46
        const p = cap(
          a + d * (0.13 * sin(curl) * t + strand),
          0.82 + drop * t + 0.24 * t - 0.1 * cos(curl) * t,
          0.027 + 0.072 * t + strand
        )
        p[1] -= drop * t
        return p
      }
      for (const strand of [0, 0.031])
        m.curl(
          Array.from({ length: 15 }, (_, j) => loop(j / 14, strand)),
          strand ? [0.001, 0.009, 0.008, 0.002] : [0.009, 0.039, 0.043, 0.025, 0.004],
          strand ? 0x4b3224 : 0x30211a,
          20,
          7
        )
    }
}

function mouth(m, slot, surface) {
  const span = 0.207
  const at = (t) => {
    const x = span * t + 0.005
    const bow = (1 - t * t) ** 0.7
    const mid = -0.522 + 0.026 * t
    return [x, mid + 0.044 * bow, mid - 0.075 * bow, bow]
  }
  const width = m.world.cpu ? 19 : 30
  // The interior spans both lips and travels with the lower jaw.
  const hollow = ribbon(
    m,
    width,
    8,
    (t, v) => {
      const [x, hi, lo, bow] = at(t)
      const y = mix(hi, lo, v)
      return [x, y, surface(x, y, 0.66) + 0.007 - 0.062 * bow * sin(PI * v)]
    },
    (x, y) => color(0x45241b).lerp(color(0x79382b), 0.45 * bell(y + 0.561, 0.055) * bell(x, 0.16))
  )
  bind(hollow, slot, slot + 8, (_, y, __, i) => (y < -0.38 ? Math.floor(i / (width + 1)) / 8 : 0))
  for (const upper of [true, false]) {
    const lip = ribbon(
      m,
      width,
      5,
      (t, row) => {
        const v = upper ? 1 - row : row
        const [x, hi, lo, bow] = at(t)
        const edge = upper ? hi : lo
        const y = edge + bow * v * (upper ? 0.051 : -0.094)
        const z = surface(x, edge, 0.66) + 0.007
        return [x, y, mix(z, surface(x, y, z) - 0.005, v) + 0.036 * bow * sin(PI * v)]
      },
      (x, y, z, i) => {
        const row = Math.floor(i / (width + 1)) / 5
        const v = upper ? 1 - row : row
        return color(upper ? 0x824335 : 0xb8795b).lerp(color(skin), v ** 1.62)
      }
    )
    bind(lip, upper ? slot : slot + 8, slot, (_, y, __, i) =>
      upper ? 0 : 0.68 * (Math.floor(i / (width + 1)) / 5) ** 3
    )
  }
  // A short glimpse of the upper teeth, shaded under the raised lip.
  ribbon(
    m,
    14,
    3,
    (t, v) => {
      const [x, hi] = at(t * 0.64)
      const y = hi - 0.037 * v * (1 - 0.84 * t ** 2)
      return [x, y, surface(x, hi, 0.66) + 0.004 - 0.024 * v]
    },
    (x, y, z) => color(0xc1a783).multiplyScalar(0.93 + 0.056 * cos(134 * x) + 0.041 * sin(14 * y + 8 * z))
  )
}

function likeness(m) {
  const origin = [0.004, 0.171, 0.027],
    size = 0.269,
    angles = [0.212, -0.593, 0.063]
  const scale = [size * 1.014, size, size]
  studyHead(
    m,
    origin,
    5,
    angles,
    { skin, wig: 0x30211a, size, length: 0.96 },
    { tension: 0.21, lean: -0.24, flush: 0.39 }
  )
  const { slot, inverse, frame } = m.faces[0]
  // Keep the portrait's eyelids and brow rig. Replace the stock hair and mouth in the same bind frame.
  m.shapes = m.shapes.filter((g) => {
    const joints = g.attributes.joints,
      next = joints.getY(0)
    return next !== 2 && next !== slot + 7
  })
  const local = new Matrix4()
    .makeScale(...scale)
    .invert()
    .multiply(inverse)
  const [face] = m.shapes
  const p = new Vector3()
  for (const g of m.shapes) {
    g.applyMatrix4(local)
    const pos = g.attributes.position
    for (let i = 0; i < pos.count; i++) {
      p.fromBufferAttribute(pos, i)
      const { x, y, z } = p
      const front = clamp((z - 0.25) * 3.5)
      const bridge = front * 0.143 * bell(x, 0.12) * bell(y + 0.283, 0.156)
      const cheek = front * 0.039 * bell(Math.abs(x) - 0.346, 0.117) * bell(y + 0.216, 0.147)
      p.z += bridge + cheek
      p.y -= 0.27 * bridge
      pos.setXYZ(i, p.x, p.y, p.z)
    }
    g.computeVertexNormals()
  }
  const surface = surfaceSampler(face, -0.76, -0.38)
  const high = m.shapes.length
  mouth(m, slot, surface)
  const pos = face.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i),
      y = pos.getY(i),
      z = pos.getZ(i)
    const front = clamp((z - 0.3) * 3)
    const recess = front * 0.111 * bell(x - 0.008, 0.17) * bell(y + 0.554 - 0.14 * x, 0.097)
    pos.setZ(i, z - recess)
  }
  face.computeVertexNormals()
  locks(m)
  assign(m, high, slot)
  const lipSource = new Vector3(0.005 * scale[0], -0.526 * size, 0.687 * size).applyMatrix4(frame)
  placeParts(m, 0, origin, angles, scale)
  return lipSource.toArray()
}

export function courier(w) {
  const part = (name) => new Model(w, 1753, 938, name)
  const robe = part('Гонец в розовом')
  gown(robe)
  sweep(
    robe,
    [
      [0.212, 2.605, 0.073, 0.099],
      [0.315, 2.572, 0.095, 0.171],
      [0.394, 2.461, 0.128, 0.168],
      [0.436, 2.311, 0.159, 0.151],
      [0.477, 2.139, 0.202, 0.157],
      [0.469, 2.046, 0.227, 0.157],
      [0.399, 2.041, 0.323, 0.152],
    ],
    rose,
    24
  )
  const body = robe.place(1, -0.48)
  if (w.ground) fitPads(w.ground, body, 0.18, 0.66, 0)
  passenger(w, body)
  w.block(body.position.x, body.position.z, 0.51)
  const limb = (name, build, pivot) => {
    const m = part(name)
    build(m)
    for (const g of m.shapes) g.translate(...pivot.map((v) => -v))
    return mount(m, body, pivot)
  }
  const arm = limb('Письмо над головой', raised, [-0.372, 2.658, 0.068])
  const sleeve = limb('Письмо в ладони', offer, [0.465, 2.073, 0.223])
  const h = part('Лицо гонца')
  const lipSource = likeness(h)
  const head = mount(h, body, [-0.046, 2.893, 0.097])
  head.material = w.flesh
  head.userData.mouth = lipSource
  const seal = below(...sealPoint).map((v, i) => v - sleeve.position.getComponent(i))
  sleeve.userData.seal = seal
  const b = palette()
  head.onBeforeRender = (_r, _s, _c, _g, material) => {
    if (!material.defines?.ARTICULATED) return
    material.uniforms.bones.value = b
    material.uniformsNeedUpdate = true
  }
  const move = (time) => {
    const t = time % 21,
      air = sin((5 * TAU * t) / 21)
    const start = pulse(t, 2.59, 2.97, 3.33, 4.71)
    const check = pulse(t, 4.48, 5.13, 5.54, 6.43)
    const read = pulse(t, 6.31, 7.88, 10.76, 12.42)
    const insist = pulse(t, 13.06, 14.44, 16.81, 19.53)
    const returnLook = pulse(t, 17.34, 18.19, 18.81, 20.24)
    head.rotation.set(
      0.013 * air + 0.206 * read - 0.052 * start - 0.059 * check,
      0.302 * read - 0.085 * insist - 0.091 * check + 0.083 * returnLook,
      0.068 * start - 0.043 * insist,
      'YXZ'
    )
    arm.rotation.z = -0.012 * air - 0.096 * start - 0.045 * insist
    sleeve.rotation.set(
      -0.043 * insist,
      0.097 * insist - 0.068 * read,
      -0.018 * air - 0.137 * insist - 0.081 * read
    )
    body.scale.y = 1 + 0.003 * air + 0.004 * start
    expression(
      b,
      h.faces[0],
      Math.max(blink(t, 938) * pulse(t, 0, 0.4, 20.5, 21), pulse(t, 2.581, 2.668, 2.711, 2.88)),
      -0.34 + 0.91 * read - 0.29 * check + 0.46 * returnLook,
      -0.16 - 0.56 * read + 0.24 * start + 0.56 * check,
      0.39 + 0.46 * start - 0.34 * read + 0.17 * returnLook,
      -0.44,
      0.2 + 0.78 * start + 0.19 * insist,
      0.105 * read,
      -0.2 - 0.18 * start + 0.3 * returnLook
    )
  }
  move(0)
  w.animate.push(move)
  return body
}
