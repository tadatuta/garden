import { PlaneGeometry, MathUtils, Vector3 } from 'three'
import { color, TAU } from '../paint.js'
import { rings } from './sculpt.js'
import { Model } from './art.js'
import { X, Z } from './map.js'
import { fairSeat, paleSeat, closedSeat, profileSeat } from './blueSeat.js'
import { blueDuckFeet } from './scenes/blue.js'
import { terrainY } from './grove.js'

// Atlas 199, 215, 231. The bright circles continue over the crown, but
// turn dark as soon as the lip curves into the cut at the left.
export function blueFruit(w) {
  const m = new Model(w, 855, 877, 'Синяя кожура с золотыми кругами')
  const cols = w.cpu ? 72 : 136,
    rows = w.cpu ? 34 : 66
  const cx = X(855),
    cz = Z(877)
  const deep = color(0x10283b),
    sea = color(0x215778),
    pearl = color(0x8eabb6)
  const amber = color(0xb0925d),
    inner = color(0x07182c),
    cool = color(0x1b3c58)
  const relative = (x, y, z) => [x - cx, y, z - cz]
  const xyz = (a, t, inside = false) => {
    const c = Math.cos(a),
      s = Math.sin(a)
    const r = inside ? 0.081 : 0
    const cutX = -3.84 + (1.337 + r) * c
    const cutY = 4.66 + (1.82 + r) * s
    const cutZ = 36.16 - 0.19 * c - 0.25 * s
    const u = Math.min(1, t * 2)
    const v = (Math.max(0, t * 2 - 1) * Math.PI) / 2
    const radius = Math.cos(v)
    const shellX = -3.12 + (3.19 - r) * c * radius
    const shellY = 4.03 + (2.96 - r) * s * radius
    const shellZ = 34.02 - (2.27 - r) * Math.sin(v)
    const bow = Math.sin((Math.PI / 2) * u),
      back = 1 - Math.cos((Math.PI / 2) * u)
    const x = cutX + (shellX - cutX) * bow
    const y = cutY + (shellY - cutY) * bow
    const z =
      cutZ +
      (shellZ - cutZ) * back -
      r * (1 - u) -
      0.58 * Math.max(0, c) * Math.sin(Math.PI * u) -
      0.82 * MathUtils.smoothstep(y, 4.34, 4.78) * MathUtils.smoothstep(x, -3.32, -2.73) * (1 - back)
    const floor = w.ground ? terrainY(w.ground, x, z) : w.height(x, z)
    return relative(x, Math.max(floor + 0.006 + r, y), z)
  }
  // Below the main opening a single arm reaches out to the pale fish.
  // Replace a rectangular patch of each skin with rings around the slit.
  // The rim turns back into the fruit and follows the arm through the wall.
  const start = (cols * 3) / 4
  const width = Math.ceil((0.46 * cols) / TAU)
  const depth = Math.ceil(0.15 * rows)
  const border = []
  for (let i = 0; i < width; i++) border.push([i, 0])
  for (let j = 0; j < depth; j++) border.push([width, j])
  for (let i = width; i > 0; i--) border.push([i, depth])
  for (let j = depth; j > 0; j--) border.push([0, j])
  const borderPoint = (i, inside, k) => {
    const [u, v] = border[i % border.length]
    const a = (TAU * u) / cols,
      t = v / rows
    const centre = inside ? 0.22 : 0.178
    const mid = inside ? 0.057 : 0.072
    const phi = Math.atan2((t - mid) / 0.042, (a - centre) / 0.146)
    const angle = centre + (inside ? 0.166 : 0.15) * Math.cos(phi)
    const rise = mid + 0.042 * Math.sin(phi)
    return xyz(TAU * 0.75 + a + (angle - a) * k, t + (rise - t) * k, inside)
  }
  const throat = new PlaneGeometry(1, 1, border.length, 1)
  for (const inside of [false, true]) {
    const g = new PlaneGeometry(1, 1, cols, rows)
    const p = g.attributes.position
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++)
        p.setXYZ(j * (cols + 1) + i, ...xyz((i * TAU) / cols, j / rows, inside))
    const index = []
    for (let j = 0; j < rows; j++)
      for (let i = 0; i < cols; i++) {
        if (j < depth && i >= start && i < start + width) continue
        const off = (j * cols + i) * 6
        for (let k = 0; k < 6; k++) index.push(g.index.array[off + k])
      }
    g.setIndex(inside ? index.reverse() : index)
    const steps = w.cpu ? 2 : 4
    const fold = new PlaneGeometry(1, 1, border.length, steps)
    for (let i = 0; i <= border.length; i++) {
      for (let j = 0; j <= steps; j++)
        fold.attributes.position.setXYZ(j * (border.length + 1) + i, ...borderPoint(i, inside, j / steps))
      throat.attributes.position.setXYZ(
        (inside ? border.length + 1 : 0) + i,
        ...borderPoint(i, inside, 1)
      )
    }
    if (inside) fold.index.array.reverse()
    fold.computeVertexNormals()
    m.ink(fold, (x, y, z, i) =>
      inside ? inner : deep.clone().lerp(sea, 0.32 + 0.05 * Math.cos(i * 0.42))
    )
    g.computeVertexNormals()
    m.ink(g, (x, y, z, i) => {
      const t = Math.floor(i / (cols + 1)) / rows
      const a = ((i % (cols + 1)) / cols) * TAU
      const streak = 0.07 * Math.sin(14 * a + 4 * t) + 0.043 * Math.cos(28 * a - 11 * t)
      if (inside) return inner.clone().lerp(cool, Math.max(0, 0.89 - 3 * t + streak))
      const dye = deep.clone().lerp(sea, 0.11 + 0.102 * y + streak)
      return dye.lerp(pearl, Math.max(0, (y - 3.2) * 0.22 + streak))
    })
  }
  throat.computeVertexNormals()
  m.ink(throat, (x, y) => inner.clone().lerp(cool, Math.max(0, y - 1.9)))
  const lip = new PlaneGeometry(1, 1, cols, 1)
  for (let i = 0; i <= cols; i++)
    for (let j = 0; j < 2; j++)
      lip.attributes.position.setXYZ(j * (cols + 1) + i, ...xyz((TAU * i) / cols, 0, !!j))
  lip.computeVertexNormals()
  m.ink(lip, (x, y) => cool.clone().lerp(amber, Math.max(0, 0.11 * y - 0.12)))
  // Thin interrupted gold rings and blue studs lie on the curved skin.
  // Use the very same radial coordinates on both tiers.

  for (let j = 0; j < 6; j++) {
    const t = 0.061 + j * 0.084,
      count = 16 + j * 2
    for (let i = 0; i < count; i++) {
      const a = (TAU * (i + 0.5 * (j % 2))) / count
      // Set the two crown studs inside their rings, clear of the shin
      // under the bunch and of the fingers crossed beneath the cherry.
      const seat = j === 4 && i === 4 ? -0.03 : j === 5 && i === 5 ? -0.018 : 0
      const [x, y, z] = xyz(a, t + seat)
      if (y < 1.33 || (j < 2 && Math.abs(a - 4.89) < 0.32)) continue
      const path = []
      for (let k = 0; k <= 14; k++) {
        const b = (k * TAU) / 14
        const pt = xyz(a + (2.94 / count) * Math.cos(b), t + 0.039 * Math.sin(b))
        path.push(pt)
      }
      m.curl(
        path,
        path.map((_, k) => 0.007 + 0.003 * Math.cos(k * 0.57)),
        j % 2 ? 0x9b865e : 0x94754a,
        14,
        4
      )
      if ((i + j) % 3 === 0 || y > 5.1) {
        m.oval([x, y, z], [0.079, 0.083, 0.073], 0x0b3551, [], 9)
        m.oval([x - 0.023, y + 0.055, z + 0.039], [0.029, 0.03, 0.026], 0xb2c1bc, [], 7)
      }
    }
  }
  // A return of the rind runs under the sitter and divides before
  // the hanging heel. The shorter fold supports the far hand.
  for (const [x, y, z] of [
    [-3.64, 3.742, 36.136],
    [-3.747, 3.664, 35.852],
  ]) {
    const edge = relative(x, y - 0.075, z)
    m.curl(
      [
        relative(-5.04, 3.89, 36.42),
        relative(-4.72, 3.51, 36.22),
        relative(-4.07, 3.47, z),
        relative(x - 0.14, y - 0.118, z),
        edge,
      ],
      [0.119, 0.156, 0.11, 0.076, 0.052],
      0x173d56,
      26,
      10
    )
    m.oval(edge, [0.105, 0.075, 0.062], 0x335569, [], 22)
  }
  // The return on the shaded side supports the leaning figure. The lip is
  // hidden behind the standing neighbour on the panel. Two flat strips
  // beneath the soles curve together and roll back into the rind.
  const ledge = [
    // x, centre z, top, width to each side, thickness
    [-7.125, 34.75, 1.965, 0, 0],
    [-7.06, 34.785, 2.012, 0.195, 0.084],
    [-6.98, 34.831, 2.04, 0.32, 0.128],
    [-6.8, 34.843, 2.04, 0.394, 0.162],
    [-6.51, 35.02, 2.04, 0.624, 0.203],
    [-6.04, 35.08, 2.04, 0.628, 0.224],
    [-5.83, 34.94, 2.015, 0.514, 0.221],
    [-5.62, 34.78, 1.967, 0.493, 0.201],
    [-5.38, 34.61, 1.943, 0.421, 0.18],
    [-5.19, 34.47, 1.938, 0, 0],
  ]
  rings(
    m,
    ledge.length,
    16,
    (i, angle) => {
      const [x, z, top, width, d] = ledge[i]
      const c = Math.cos(angle),
        s = Math.sin(angle)
      const curve = Math.max(-1, Math.min(1, c * 2.67))
      return relative(x, top - d * (1 - curve) * 0.5, z + width * s)
    },
    (x, y, z) =>
      deep
        .clone()
        .lerp(sea, 0.14 + 0.54 * MathUtils.smoothstep(y, 1.89, 2.04) + 0.04 * Math.sin(z * 24 + 7 * x))
  )
  // The back of the rind rolls out under the kneeling figure's feet.
  // It rises slightly under the shins and turns in below the cherry pair.
  const returnLip = [
    [-5.56, 32.19, 5.5, 0, 0],
    [-5.43, 32.1, 5.62, 0.41, 0.13],
    [-5.21, 31.97, 5.676, 0.66, 0.18],
    [-4.92, 31.91, 5.681, 0.84, 0.23],
    [-4.61, 31.88, 5.683, 0.99, 0.28],
    [-4.32, 31.96, 5.639, 1.12, 0.34],
    [-3.95, 32.09, 5.639, 1.22, 0.38],
    [-3.66, 32.27, 5.639, 1.18, 0.41],
    [-3.48, 31.97, 5.702, 1.24, 0.44],
    [-3.38, 31.82, 5.744, 1.31, 0.42],
    // Two recesses leave the cherry listener's hanging feet free.
    [-3.16, 31.403, 5.744, 0.96, 0.38],
    [-3.018, 31.172, 5.744, 0.72, 0.37],
    [-2.545, 31.172, 5.744, 0.72, 0.35],
    [-2.29, 31.173, 5.744, 0.72, 0.34],
    [-2.22, 31.27, 5.89, 0.61, 0.45],
    [-2.185, 31.35, 6.124, 0.55, 0.54],
    [-2.106, 31.432, 6.3, 0.444, 0.61],
    [-1.93, 31.382, 6.3, 0.51, 0.72],
    [-1.769, 31.407, 6.3, 0.491, 0.75],
    [-1.683, 31.806, 6.3, 0.89, 0.75],
    [-1.598, 32.022, 6.3, 1.114, 0.77],
    [-1.52, 32.022, 6.3, 1.114, 0.77],
    [-1.23, 32.106, 6.3, 1.027, 0.74],
    [-0.97, 32.234, 6.3, 0.862, 0.61],
    [-0.72, 32.383, 6.3, 0.62, 0.48],
    [-0.345, 32.517, 6.3, 0.451, 0.375],
    [-0.223, 32.556, 6.3, 0.347, 0.297],
    [-0.108, 32.554, 6.254, 0.21, 0.208],
    [-0.052, 32.512, 6.16, 0, 0],
  ]
  rings(
    m,
    returnLip.length,
    20,
    (i, angle) => {
      const [x, z, top, width, d] = returnLip[i]
      const curve = MathUtils.clamp(Math.cos(angle) * 3.4, -1, 1)
      // Raise the fold under the seated figure, leaving its toes on the lower shelf.
      const depth = z + width * Math.sin(angle)
      const seat =
        (fairSeat - 6.3) *
        (1 - MathUtils.smoothstep(depth, 31.65, 32.15)) *
        (1 - MathUtils.smoothstep(Math.abs(x + 1.63), 0.22, 0.5))
      // The peering figure's toes point down at the back. Leave the
      // crown high under the knees and roll it away beneath the insteps.
      const toe =
        0.02 * MathUtils.smoothstep(x, -3.66, -3.38) * (1 - MathUtils.smoothstep(depth, 30.87, 31.25))
      return relative(x, top + seat - toe - d * (1 - curve) * 0.5, depth)
    },
    (x, y, z) =>
      sea
        .clone()
        .lerp(pearl, MathUtils.smoothstep(y, 5.24, 5.68) * 0.46 + 0.07 * Math.cos(19 * z + 3 * x))
  )
  // The short rear lobe slopes down below the two rows of feet.
  const rear = [
    // z, centre x, height, half-width, depth
    [28.48, -4.01, 5.828, 0, 0],
    [28.58, -4.018, 5.858, 0.375, 0.096],
    [28.758, -4.013, 5.857, 0.573, 0.163],
    [29.09, -3.991, 5.857, 0.683, 0.237],
    [29.29, -3.977, 5.857, 0.746, 0.264],
    [29.705, -3.939, 5.902, 0.815, 0.303],
    [29.943, -3.91, 5.902, 0.838, 0.365],
    [30.275, -3.886, 5.864, 0.768, 0.402],
    [30.617, -3.851, 5.73, 0.586, 0.379],
    [30.978, -3.857, 5.597, 0.46, 0.32],
    [31.321, -3.879, 5.522, 0.419, 0.206],
    [31.69, -3.936, 5.474, 0, 0],
  ]
  // On the shaded side the same return divides around two pairs of
  // legs. The low steps take the insteps, the higher steps take the knees
  // and pelvis. Keep the painted heads and hands fixed above these folds.
  function lobe(rows, level) {
    rings(
      m,
      rows.length,
      20,
      (i, angle) => {
        const [z, x, top, width, d] = rows[i]
        const curve = MathUtils.clamp(Math.cos(angle) * 3.4, -1, 1)
        return relative(x - width * Math.sin(angle), top - d * (1 - curve) * 0.5, z)
      },
      (x, y, z) =>
        sea
          .clone()
          .lerp(
            pearl,
            MathUtils.smoothstep(y, level - 0.5, level) * 0.53 + 0.07 * Math.cos(16 * x + 2 * z)
          )
    )
  }
  lobe(rear, 5.94)
  lobe(
    [
      [29.93, -6.21, 4.81, 0, 0],
      [30.08, -6.32, 4.938, 0.451, 0.12],
      [30.21, -6.36, 4.951, 0.59, 0.17],
      [30.61, -6.37, 4.951, 0.69, 0.22],
      [30.742, -6.37, 4.951, 0.73, 0.24],
      [31.142, -6.35, 4.992, 0.79, 0.31],
      [31.392, -6.34, 4.992, 0.94, 0.32],
      [31.713, -6.33, 4.975, 1.13, 0.41],
      [31.925, -6.094, 4.984, 1.27, 0.44],
      [32.353, -5.594, 5.112, 1.094, 0.41],
      [32.689, -5.27, 5.198, 0.97, 0.29],
      [32.955, -5.08, 5.16, 0.53, 0.24],
      [33.241, -4.97, 5.053, 0, 0],
    ],
    5.27
  )
  lobe(
    [
      [30.826, -7.336, 5.482, 0, 0],
      [31.009, -7.319, 5.567, 0.303, 0.23],
      [31.115, -7.322, 5.62, 0.397, 0.39],
      [31.365, -7.376, closedSeat, 0.474, 0.637],
      [31.564, -7.434, closedSeat, 0.499, 0.714],
      [31.905, -7.607, 5.606, 0.668, 0.72],
      [32.166, -7.801, 5.586, 0.748, 0.621],
      [32.535, -7.861, 5.586, 0.757, 0.473],
      [32.778, -7.794, 5.586, 0.678, 0.385],
      [33.178, -7.661, 5.586, 0.465, 0.265],
      [33.296, -7.643, 5.586, 0.31, 0.178],
      [33.441, -7.617, 5.48, 0, 0],
    ],
    5.73
  )
  lobe(
    [
      [28.57, -7.56, 5.15, 0, 0],
      [28.697, -7.553, 5.214, 0.415, 0.176],
      [28.821, -7.55, 5.221, 0.613, 0.205],
      [29.375, -7.553, 5.221, 0.703, 0.567],
      [29.712, -7.518, 5.266, 0.747, 0.64],
      [29.898, -7.501, 5.266, 0.722, 0.601],
      [30.264, -7.43, 5.244, 0.668, 0.536],
      [30.742, -7.29, 5.212, 0.493, 0.316],
      [31.21, -7.192, 5.224, 0.331, 0.171],
      [31.541, -7.105, 5.209, 0, 0],
    ],
    5.37
  )
  // The back of the fold widens beneath the last partly hidden face.
  lobe(
    [
      [28.587, -8.893, 4.751, 0, 0],
      [28.847, -8.916, 4.761, 0.499, 0.195],
      [29.017, -8.878, 4.764, 0.662, 0.228],
      [29.454, -8.71, 4.764, 0.922, 0.271],
      [29.877, -8.701, 4.81, 0.974, 0.32],
      [30.137, -8.654, 4.81, 0.968, 0.337],
      [30.412, -8.471, 4.779, 0.929, 0.296],
      [30.681, -8.214, 4.723, 0.733, 0.218],
      [31.074, -7.757, 4.704, 0, 0],
    ],
    5.02
  )
  // Below the two feet on the left the lip turns sharply down. Leave
  // the outside open where the next sitter's shins pass it.
  lobe(
    [
      [32.748, -7.443, 5.348, 0, 0],
      [32.983, -7.402, 5.422, 0.42, 0.33],
      [33.181, -7.366, 5.147, 0.399, 0.431],
      [33.439, -7.337, 4.832, 0.425, 0.364],
      [33.735, -7.448, 4.792, 0.401, 0.251],
      // Leave the free hand at the lower opening room to turn up behind
      // this seat. Its fingertips pass to the right of the narrow end.
      [33.922, -7.643, 4.824, 0.265, 0.206],
      [34.023, -7.731, profileSeat, 0.197, 0.159],
      [34.153, -7.716, profileSeat, 0.187, 0.143],
      [34.274, -7.707, 4.815, 0.146, 0.131],
      [34.387, -7.694, 4.704, 0, 0],
    ],
    4.926
  )
  // The low edge continues sideways around the hanging shins.
  lobe(
    [
      [31.945, -7.714, 5.138, 0, 0],
      [32.222, -8.011, 5.186, 0.463, 0.293],
      [32.571, -8.421, 4.951, 0.58, 0.36],
      [32.851, -8.705, 4.751, 0.618, 0.346],
      [33.097, -8.925, paleSeat, 0.744, 0.352],
      [33.378, -8.95, paleSeat, 0.647, 0.287],
      [33.493, -8.998, paleSeat, 0.521, 0.224],
      [33.622, -9.064, 4.632, 0.316, 0.135],
      [33.723, -9.1, 4.539, 0, 0],
    ],
    4.9
  )
  // A curled tip beneath the elbow of the figure cradling a cheek.
  m.curl(
    [
      relative(-5.14, 5.428, 32.5),
      relative(-5.418, 5.65, 32.27),
      relative(-5.57, 5.926, 32.1),
      relative(-5.692, 6.119, 31.984),
      relative(-5.768, 6.237, 31.904),
    ],
    [0.174, 0.183, 0.149, 0.092, 0.063],
    0x4a7287,
    20,
    12
  )
  m.oval(relative(-5.831, 6.187, 31.904), [0.182, 0.126, 0.077], 0x7094a3, [], 20)
  // The ochre toes fold over the narrow, upturned ends of the torn skin.
  for (const [i, [x, y, z]] of blueDuckFeet().entries()) {
    const seat = relative(x, y - 0.064, z)
    const fold = [
      relative(x + 0.36, y - 0.8, 34.5),
      relative(x + 0.35, y - 0.62, z - 0.42),
      relative(x + 0.11, y - 0.29, z - 0.06),
      seat,
    ]
    m.curl(fold, [0.135, 0.178, 0.117, 0.058], i ? 0x27485a : 0x386780, 22, 10)
    m.oval(seat, [0.084, 0.061, 0.074], 0x9e8863, [], 20)
  }
  return m.place(1, 0, 1.81, 0)
}

// The grape cluster and the compound fruit touch in projection. Across the
// depth of the path the ochre stalk bows between two moving supports.
export function fruitStalk(w, crown, holder) {
  const model = new Model(w, 935, 857, 'Черешок между гроздью и соплодием')
  const sections = w.cpu ? 12 : 22
  const line = Array.from({ length: sections + 1 }, (_, i) => {
    const t = i / sections
    return [0.13 * Math.sin(Math.PI * t), t, 0.042 * Math.sin(TAU * t)]
  })
  const gold = color(0xbaa25d),
    brown = color(0x6d592d)
  model.curl(
    line,
    line.map((_, i) => 0.061 - (0.008 * i) / sections),
    (x, y, z) =>
      brown.clone().lerp(gold, 0.38 + 0.17 * Math.cos(46 * x + 4 * y) + 0.31 * Math.cos(18 * z - y)),
    sections,
    9
  )
  const stalk = model.place()
  const direction = new Vector3(),
    up = new Vector3(0, 1, 0)
  const follow = () => {
    crown.updateWorldMatrix(true, false)
    stalk.position.set(0, 0.465, 0).applyMatrix4(crown.matrixWorld)
    holder.grapeStem(direction).sub(stalk.position)
    stalk.scale.y = direction.length()
    stalk.quaternion.setFromUnitVectors(up, direction.normalize())
    stalk.updateMatrixWorld()
  }
  ;(w.afterHands ??= []).push(follow)
}
