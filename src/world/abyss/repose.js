import { supporting } from '../cast.js'
import { nativePalm } from '../nativeHand.js'
import { deferSpan, nativeSpan } from '../nativeSpan.js'
import { MathUtils, Vector3 } from 'three'
import { color, fb, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { X, Z, base } from '../map.js'
import { terrainY } from '../grove.js'
import { throneScale } from '../stature.js'

// The later sleeper was sculpted against the reduced curtain.
export const reposeScale = throneScale / 0.46
import { sitter } from '../sitter.js'
import { expression } from '../acting.js'
import { digit } from '../extremities.js'
import { sweep, rings } from '../sculpt.js'
import { assign, attach, bind, pivot, pulse } from '../rig.js'
import { period, plunges } from '../cycle.js'

const { cos, sin, exp } = Math
const { smoothstep } = MathUtils
const head = [1.343, 1.036, 0.79]
const roll = 1.1
const flesh = 0xb2a08a
const tint = color(flesh)
const linen = color(0x9a524d)
const wine = color(0x481923)
const ochre = color(0x765341)
const pale = color(0xdcceb3)
const bell = (x) => exp(-x * x)
const brush = (x, y, z) => fb(86 * x - 27 * y, 12 * y + 7 * z)
const skin = (x, y, z) =>
  tint
    .clone()
    .lerp(ochre, 0.12 + 0.21 * bell((y - 0.69) / 0.14) + 0.06 * brush(x, y, z))
    .lerp(pale, 0.12 * smoothstep(z, 0.71, 0.94))
const cloth = (x, y, z) =>
  linen
    .clone()
    .lerp(
      wine,
      0.42 +
        0.15 * cos(41 * x + 12 * y + 7 * z) +
        0.16 * brush(x, y, z) +
        0.12 * sin(88 * x + 54 * y + 21 * z)
    )
const column = (x) => x / (x ** 8 + (1 - x * x) ** 4) ** 0.125

// The reddish sheet drops over the side and trails onto the floor. The
// feet are hidden in the panel. Carry their volume through the far fold.
function bedding(w) {
  const m = new Model(w, 1718, 835, 'Складки под локтем')
  const floor = (x, z) =>
    (terrainY(w.ground, X(1718) + x * reposeScale, Z(835) + z * reposeScale) - base(1718, 835)) /
    reposeScale
  const n = w.cpu ? 86 : 132
  const layers = [
    [-0.021, 1.027],
    [0.043, 1.008],
    [0.13, 0.994],
    [0.27, 0.99],
    [0.405, 0.99],
    [0.51, 1],
    [0.578, 1.016],
    [0.608, 1.012],
    [0.624, 0.985],
    [0.633, 0.915],
    [0.633, 0.55],
    [0.633, 0.001],
  ]
  const sheet = (i, a) => {
    const [y, r] = layers[i]
    const x = 2.056 + 0.958 * r * column(cos(a)) + 0.014 * sin(37 * a + 6 * y)
    const fold = 0.041 * sin(24 * x - 4.5 * y) + 0.026 * cos(40 * x + 6 * y) + 0.021 * sin(18 * a)
    const z =
      0.796 +
      (0.364 + fold * (1 - 0.8 * smoothstep(y, 0.39, 0.63)) + 0.061 * bell((y - 0.554) / 0.062)) *
        r *
        column(sin(a))
    const trail = floor(x, z)
    return [
      x,
      y +
        (trail + 0.015) * (1 - smoothstep(y, 0, 0.5)) -
        0.053 * bell((x - 1.65) / 0.23) * bell((y - 0.53) / 0.13) * smoothstep(z, 1, 1.15),
      z,
    ]
  }
  rings(m, layers.length, n, (i, a) => sheet(i, -a), cloth)
  // The dark bolster is compressed below the tilted temple.
  const pillow = (i, a) => {
    const t = i / 22,
      f = sin(Math.PI * t) ** 0.3
    const x = 1.15 + 0.466 * t + 0.058 * column(cos(a)) * f
    const y = 0.907 + 0.275 * f * column(cos(a)) + 0.121 * (t - 0.5)
    const z = 0.55 + 0.104 * f * sin(a) + 0.009 * sin(32 * t + 6 * a) * f ** 5
    return [x, y, z]
  }
  rings(m, 23, 40, pillow, (x, y, z) =>
    color(0x393032).lerp(color(0x171c20), 0.46 + 0.27 * brush(x, y, z) + 0.16 * sin(87 * x + 18 * y))
  )
  for (const a of [0, Math.PI]) {
    const piping = Array.from({ length: 23 }, (_, i) => pillow(i, a))
    m.curl(
      piping,
      piping.map(() => 0.004),
      0x644a38,
      35,
      6
    )
  }
  const pleat = (i, a) => {
    const t = i / (n - 1),
      x = 1.726 + 1.31 * t + 0.101 * sin(a) * cos(4 * t)
    const swell =
      0.224 * bell((t - 0.23) / 0.23) + 0.171 * bell((t - 0.53) / 0.18) + 0.064 * bell((t - 0.855) / 0.13)
    const crease = 0.014 * sin(31 * t + 3.2 * a) + 0.008 * cos(58 * t - 4 * a)
    const hem = 1 - 0.93 * smoothstep(t, 0.91, 1)
    const r = hem * (0.331 + crease)
    return [
      x,
      0.606 + (cos(a) > 0 ? swell + 0.1 + crease : 0.055) * column(cos(a)) * hem,
      0.79 + r * column(sin(a)),
    ]
  }
  rings(m, n, 44, pleat, cloth)
  // Return the open edge of the cover down to the mattress.
  rings(
    m,
    11,
    44,
    (i, a) => {
      const [x, y, z] = pleat(0, a)
      const u = i / 10
      return [x - 0.019 * sin(u * Math.PI), 0.607 + (y - 0.607) * u, 0.79 + (z - 0.79) * u]
    },
    cloth
  )
  for (const t of [0, 1, 3]) {
    const edge = Array.from({ length: 37 }, (_, i) => pleat(t, (TAU * i) / 36))
    m.curl(
      edge,
      edge.map(() => (t === 1 ? 0.002 : 0.005)),
      t ? 0xcc8b73 : 0x632b2c,
      57,
      6
    )
  }
  // The gathered side of the canopy descends from the seat rim to the
  // foot of the bed, turning back to frame the opening beside the watcher.
  const drape = (i, a) => {
    const t = i / 48
    const f = (1 - cos(a)) * 0.5
    const wrinkle = 0.022 * sin(21 * f + t * 3) + 0.017 * sin(46 * f - 8 * t)
    const x = 0.8 + 1.245 * t + 0.14 * t * t + (0.64 * f + 0.035 * sin(16 * f)) * (0.22 + t * 0.78)
    const y = 4.02 - 3.32 * t + 0.127 * f * sin(4 * t) - 0.15 * f
    const z = -0.32 + (1.42 - 0.97 * f) * t + wrinkle * (t + 0.1) + 0.009 * sin(a)
    return [x, y, z]
  }
  rings(m, 49, 86, drape, (x, y, z) =>
    color(0x7e2425).lerp(wine, 0.43 + 0.22 * sin(30 * x + 19 * y + 31 * z) + 0.24 * brush(x, y, z))
  )
  for (const a of [0, 0.39, Math.PI]) {
    const edge = Array.from({ length: 49 }, (_, i) => drape(i, a))
    m.curl(
      edge,
      edge.map(() => (a ? 0.004 : 0.007)),
      a ? 0x994334 : 0xcc7960,
      56,
      6
    )
  }
  m.place(reposeScale)
  for (const x of [1.37, 1.83, 2.29, 2.755])
    w.block(X(1718) + x * reposeScale, Z(835) + 0.8 * reposeScale, 0.394 * reposeScale)
}

// Only the eyes, muzzle and hooked toes are clear above the coverlet.
function visitor(m) {
  const first = m.shapes.length
  const fur = (x, y, z) => color(0x181413).lerp(color(0x443229), 0.18 + 0.18 * brush(x, y, z))
  m.oval([1.897, 0.91, 0.96], [0.102, 0.078, 0.097], fur, [0, -0.27, 0.11], 28)
  m.oval([1.854, 0.942, 1.028], [0.082, 0.071, 0.058], fur, [0.13, -0.21, 0.22], 32)
  for (const d of [-1, 1]) {
    const x = 1.843 + d * 0.036,
      y = 0.952 + d * 0.008
    m.oval([x, y, 1.079], [0.015, 0.017, 0.009], 0xe3b447, [], 18)
    m.oval([x - 0.002, y, 1.086], [0.008, 0.012, 0.005], 0x150e0a, [], 15)
    m.oval([x + 0.002, y + 0.006, 1.09], [0.0027, 0.003, 0.002], 0xffefd0, [], 10)
  }
  m.oval([1.831, 0.929, 1.087], [0.013, 0.008, 0.009], 0x865033)
  for (let j = 0; j < 3; j++) {
    const x = 1.765 - j * 0.026
    m.curl(
      [
        [1.84, 0.875, 1.025],
        [x + 0.03, 0.86, 1.036],
        [x, 0.88, 1.027],
        [x - 0.022, 0.907, 0.995],
      ],
      [0.013, 0.01, 0.006, 0.0004],
      0x291913,
      15,
      7
    )
  }
  assign(m, first, 15)
}

function chest(m) {
  // The rib cage lies obliquely on the right upper arm. The back shoulder
  // is above and behind the supporting one. Axes are height and half depth.
  const rows = [
    [1.389, 0.997, 0.758, 0.052, 0.05],
    [1.436, 0.956, 0.744, 0.066, 0.069],
    [1.493, 0.926, 0.737, 0.079, 0.094],
    [1.521, 0.912, 0.739, 0.11, 0.147],
    [1.567, 0.892, 0.747, 0.149, 0.175],
    [1.612, 0.863, 0.75, 0.168, 0.185],
    [1.686, 0.826, 0.762, 0.163, 0.171],
    [1.736, 0.802, 0.772, 0.141, 0.155],
    [1.788, 0.788, 0.778, 0.127, 0.142],
    [1.83, 0.775, 0.78, 0.119, 0.136],
    [1.902, 0.768, 0.784, 0.128, 0.147],
    [1.944, 0.762, 0.788, 0.114, 0.127],
  ]
  // The shoulder above the supporting elbow is pushed towards the neck.
  // Subdivide along the rib arc, leaving both ends exactly on their supports.
  const stations = rows.flatMap((row, i) => {
    if (i === rows.length - 1) return [row]
    const a = rows[i - 1] ?? row,
      b = rows[i + 1],
      c = rows[i + 2] ?? b
    return [row, row.map((v, k) => (9 * (v + b[k]) - a[k] - c[k]) / 16)]
  })
  const tones = []
  const ribs = rings(
    m,
    stations.length,
    m.world.cpu ? 28 : 48,
    (i, a) => {
      const [x, y, z, r, d] = stations[i]
      const h = cos(a),
        f = sin(a)
      const side = bell((x - 1.62) / 0.069)
      const pectoral = 0.013 * side * bell((Math.abs(h) - 0.46) / 0.33) - 0.006 * side * bell(h / 0.105)
      const q = Math.abs(h)
      const collar = bell((x - 1.562 + 0.04 * q - 0.012 * h) / 0.022) * bell((q - 0.41) / 0.34)
      const neck = bell((x - 1.481) / 0.057) * bell((q - 0.48) / 0.18)
      const fold = bell((x - 1.681 - 0.013 * h) / 0.023) * bell((q - 0.42) / 0.29)
      const ribs = bell((x - 1.723 - 0.057 * q) / 0.044) * bell((q - 0.53) / 0.33)
      const blade = bell((x - 1.598 - 0.026 * h) / 0.062) * bell((q - 0.55) / 0.31)
      const spine = bell((x - 1.669) / 0.127) * bell((h + 0.042) / 0.126)
      const ridge =
        f > 0
          ? pectoral + 0.007 * collar + 0.004 * neck - 0.004 * fold + 0.006 * ribs
          : 0.008 * blade - 0.006 * spine
      const py = y + h * r,
        pz = z + f * (d + ridge)
      const lit =
        Math.max(0, f) * (0.109 * collar + 0.099 * side + 0.074 * ribs) + Math.max(0, -f) * 0.069 * blade
      const dark =
        Math.max(0, f) * 0.161 * fold + Math.max(0, -f) * 0.119 * spine + 0.19 * bell((x - 1.441) / 0.063)
      tones.push(skin(x, py, pz).multiplyScalar(0.979 + lit - dark + 0.049 * brush(x, py, pz)))
      return [x, py, pz]
    },
    (_x, _y, _z, i) => tones[i]
  )
  const breath = (x, y, z) => smoothstep(z, 0.71, 0.89) * bell((x - 1.638) / 0.139)
  deferSpan(ribs, supporting(true), 4, m.world.cpu ? 28 : 48)
  bind(ribs, 0, 14, breath)
  for (const d of [-1, 1]) {
    const y = 0.858 + 0.077 * d
    bind(m.oval([1.633, y, 0.915], [0.016, 0.013, 0.007], 0x8b6049, [0.48 * d, 0, 0], 20), 0, 14, breath)
    bind(m.oval([1.633, y, 0.921], [0.007, 0.005, 0.005], 0x6a4130, [], 14), 0, 14, breath)
  }
  sweep(
    m,
    [
      [1.554, 0.976, 0.643, 0.057],
      [1.613, 1.004, 0.622, 0.07],
      [1.687, 0.977, 0.572, 0.058],
      [1.783, 0.899, 0.537, 0.049],
      [1.856, 0.846, 0.523, 0.039],
      [1.888, 0.838, 0.53, 0.032],
      [1.978, 0.827, 0.573, 0.041],
      [2.116, 0.807, 0.652, 0.027],
      [2.17, 0.799, 0.68, 0.015],
    ],
    skin,
    20
  )
}

// Build in the plane of the cheek. Locate the actual side of this head,
// including locks and ear, before connecting the wrist to the fixed elbow.
function prop(m, face) {
  const v = new Vector3()
  const turn = 0.639
  const c = cos(turn),
    d = sin(turn)
  const at = (x, y, z) =>
    v
      .set(c * x + d * z, y, c * z - d * x)
      .applyMatrix4(face.frame)
      .toArray()
  let support = 0
  for (const g of m.shapes) {
    const p = g.attributes.position
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).applyMatrix4(face.inverse)
      if (Math.abs(v.y) < 0.068) support = Math.min(support, c * v.x - d * v.z)
    }
  }
  const start = m.shapes.length
  // The thickest curl lies outside the sampled temple band. Leave room
  // for its outer ridge on each topology when the palm turns inward.
  support += m.world.cpu ? 0.0067 : 0.0042
  const x = support - 0.018
  const wrist = at(x + 0.014, -0.068, -0.003)
  const arm = sweep(
    m,
    [
      [1.586, 0.836, 0.854, 0.059],
      [1.527, 0.814, 0.87, 0.067],
      [1.453, 0.765, 0.889, 0.058],
      [1.371, 0.712, 0.898, 0.046],
      [1.319, 0.679, 0.888, 0.043],
      [1.29, 0.677, 0.878, 0.042],
      [1.276, 0.703, 0.868, 0.041],
      [1.283, 0.764, 0.854, 0.046],
      [1.298, 0.822, 0.843, 0.042],
      [(wrist[0] + 1.298) / 2, (wrist[1] + 0.822) / 2, (wrist[2] + 0.843) / 2, 0.032],
      [...wrist, 0.026],
    ],
    skin,
    24
  )
  // Seat the actual elbow against the sheet, including the ulnar ridge.
  nativeSpan(arm, supporting(true), 0, 24, 0, 10, 5)
  const elbow = arm.attributes.position
  arm.computeBoundingBox()
  const dy = 0.6333 - arm.boundingBox.min.y
  for (let i = 0; i < elbow.count; i++) {
    const y = elbow.getY(i)
    elbow.setY(i, y + dy * (1 - smoothstep(y, 0.68, 0.8)))
  }
  arm.computeVertexNormals()
  const palm = sweep(
    m,
    [
      [...wrist, 0.024, 0.026],
      [...at(x + 0.006, -0.037, 0.001), 0.021, 0.04],
      [...at(x, -0.005, 0.001), 0.018, 0.04],
      [...at(x, 0.019, 0.001), 0.015, 0.035],
    ],
    skin,
    20,
    new Vector3(d, 0, c).transformDirection(face.frame).toArray()
  )
  // Slim the side of the palm against the cheek.
  const p = palm.attributes.position
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(face.inverse)
    const shift = Math.max(0, c * v.x - d * v.z - support + 0.0003)
    v.x -= c * shift
    v.z += d * shift
    v.applyMatrix4(face.frame)
    p.setXYZ(i, v.x, v.y, v.z)
  }
  nativePalm(palm, supporting(true), 20)
  for (let i = 0; i < 4; i++) {
    const length = [0.079, 0.092, 0.086, 0.07][i]
    digit(
      m,
      (t) => at(x + 0.001 + 0.004 * t + 0.019 * t * t, 0.009 + t * length, 0.029 - 0.019 * i + 0.004 * t),
      0.0107 - 0.0005 * i,
      flesh,
      [-0.45, -0.87, 0],
      0.86,
      1,
      i + 1
    )
  }
  digit(
    m,
    (t) => at(x + 0.012 + 0.016 * t, -0.056 + 0.052 * t, 0.014 + 0.042 * t - 0.008 * t * t),
    0.012,
    flesh,
    [0, 0, 1],
    0.86,
    1,
    0
  )
  assign(m, start, 13)
}

// Right panel, u 1758–1794, v 744–774. Keep the cheek at rest against
// the palm. A shallow breath and a brief opening of the lids follow the pit.
export function repose(w) {
  bedding(w)
  const m = new Model(w, 1718, 835, 'Под пологом · голова на ладони')
  sitter(
    m,
    head,
    1,
    [0.14, -0.155, roll],
    { skin: flesh, wig: 0x362820, size: 0.127, length: 0.52 },
    { tension: 0.21, lean: -0.45, flush: 0.35 }
  )
  const face = m.faces[0]
  face.voice = ['sigh', 5.8, 0.069, period, 0.71]
  face.breathPeriod = period
  face.breathAt = plunges[0].t + 0.68
  prop(m, face)
  chest(m)
  visitor(m)
  assign(m, 0, 0)
  const o = m.place(reposeScale)
  o.material = w.flesh
  o.actor = attach(
    w,
    o,
    ({ b }, time) => {
      const t = time % period
      const stir = pulse(
        t,
        face.breathAt - 0.54,
        face.breathAt,
        face.breathAt + 0.42,
        face.breathAt + 1.45
      )
      const rise = 0.5 - 0.5 * cos((TAU * 5 * t) / period)
      pivot(b[14], b[0], [1.64, 0.78, 0.75], 0, 0, 0, 0, 0.004 * rise, 0.007 * rise + 0.003 * stir)
      pivot(b[15], b[0], [1.9, 0.886, 0.968], -0.043 * stir, -0.068 * stir, 0, 0, 0.002 * rise)
      expression(b, face, 0.986 - 0.39 * stir, -0.48, -0.43, 0.045 * stir, -0.16, 0.085 + 0.14 * stir)
    },
    { key: 'reclining-witness', face, u: 1773, v: 753 }
  )
}
