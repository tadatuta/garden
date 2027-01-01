import { cueSpeed } from '../events.js'
import { MathUtils, Matrix4, Vector3 } from 'three'
import { calls } from '../calls.js'
import { color, mix, TAU } from '../../paint.js'
import { terrainY } from '../grove.js'
import { assign, bind, blink, chain, drift, pivot, pulse, random } from '../rig.js'
import { placeParts, rings, sweep } from '../sculpt.js'
import { alert } from '../wildlife.js'

const smooth = MathUtils.smoothstep
const sides = [-1, 1]
const umber = color(0x593318)
const ochre = color(0xb47732)
const straw = color(0xf5cd79)
const pearl = color(0xffefbf)
const ink = color(0x21160e)

// Link each raised bar to the exact latitudes used for the plumage.
function bar(m, g, n, row, angle, width, thickness, dye = 0x21150e) {
  const p = g.attributes.position
  const arc = []
  for (let i = -3; i <= 3; i++) {
    const j = (angle + (width * i) / 3 + 1) * n,
      k = Math.floor(j) % n
    const pt = (r) =>
      new Vector3()
        .fromBufferAttribute(p, r * n + k)
        .lerp(new Vector3().fromBufferAttribute(p, r * n + ((k + 1) % n)), j - Math.floor(j))
    arc.push(
      pt(row)
        .lerp(pt(row + 1), 0.33 * (i / 3) ** 2)
        .toArray()
    )
  }
  return m.curl(arc, [0.001, thickness, thickness, 0.001], dye, 8, 5)
}

// The dark scallops make a broken stripe from the back onto the three necks.
function mantle(m) {
  const n = m.world.cpu ? 24 : 40
  const body = sweep(
    m,
    [
      [-0.612, 0.941, 0, 0.007],
      [-0.547, 0.925, 0, 0.127, 0.119],
      [-0.446, 0.917, 0, 0.192, 0.181],
      [-0.321, 0.908, 0, 0.246, 0.222],
      [-0.176, 0.884, 0, 0.285, 0.258],
      [-0.062, 0.861, 0, 0.311, 0.291],
      [0.081, 0.852, 0, 0.319, 0.306],
      [0.198, 0.849, 0, 0.294, 0.279],
      [0.306, 0.845, 0, 0.247, 0.249],
      [0.401, 0.838, 0, 0.183, 0.194],
      [0.458, 0.834, 0, 0.099, 0.134],
      [0.481, 0.831, 0, 0.008],
    ],
    (x, y, z, i) =>
      umber.clone().lerp(straw, 0.86 * (1 - smooth(y, 0.58, 0.922)) + 0.113 * random(i, 22)),
    n
  )
  bind(body, 1)
  const start = m.shapes.length
  for (let k = 2; k < 10; k++) {
    const width = 0.047 + 0.022 * random(k, 22)
    bar(m, body, n, k, 0.75 + 0.009 * (random(k, 23) - 0.5), width, 0.01)
  }
  assign(m, start, 1)
}

function leg(m, d) {
  const near = d > 0
  const x = near ? -0.33 : 0.417,
    z = near ? 0.279 : -0.668
  const shank = sweep(
    m,
    [
      [-0.018, 0.715, d * 0.129, 0.107],
      [-0.031, 0.57, d * 0.175, 0.072],
      [near ? -0.132 : 0.004, 0.466, d * 0.225, 0.052],
      [near ? -0.179 : 0.057, 0.417, d * 0.258, 0.035],
      [near ? -0.196 : 0.112, 0.385, d * 0.282, 0.042],
      [near ? -0.213 : 0.178, 0.328, d * 0.316, 0.023],
      [x, 0.054, z, 0.018],
      [x, 0.036, z, 0.026],
    ],
    (x, y, z, i) =>
      umber
        .clone()
        .lerp(
          y > 0.45 ? straw : ochre,
          0.26 + 0.32 * Math.sin((TAU * i) / 12) + 0.09 * Math.cos(120 * y)
        ),
    12
  )
  bind(shank, 0, 1, (_, y) => smooth(y, 0.344, 0.613))
  m.oval([x, 0.041, z], [0.029, 0.026, 0.028], 0x653915, [], 10)
  for (const k of [-1, 0, 1, 2]) {
    const dx = d * (k === 2 ? 0.092 : -0.286 + 0.057 * k * k)
    const dz = k === 2 ? 0.056 : 0.116 * k - 0.04 * d
    const p = (t, y, r) => [x + dx * t, y, z + dz * t, r]
    sweep(
      m,
      [
        p(0, 0.043, 0.017),
        p(0.28, 0.026, 0.014),
        p(0.51, 0.029, 0.013),
        p(0.63, 0.028, 0.016),
        p(0.78, 0.027, 0.012),
        p(0.91, 0.022, 0.008),
        p(1, 0.013, 0.001),
      ],
      (_, y, z, i) => (i > 39 ? ink : umber.clone().lerp(ochre, 0.32)),
      8
    )
  }
}

// Each wing has an arched cross section. The underside is honey coloured,
// the upper coverts much darker. Two long fingers run past the last primary.
function wing(m, d) {
  const start = m.shapes.length
  const low = m.world.cpu
  function point(t, u, h = 0) {
    const arc = Math.sin(Math.PI * t)
    const span = 0.115 + 1.796 * t
    const y = 0.872 + (d > 0 ? 1.256 : 1.027) * t + 0.141 * arc
    const chord = 0.487 * (1 - t) ** 0.76 * (0.17 + 0.83 * smooth(t, 0, 0.221))
    const twist = (d > 0 ? 0.221 : -0.046) * u * pulse(t, 0.03, 0.257, 0.374, 0.723)
    return [
      -0.069 - 0.129 * arc + u * chord,
      y + twist + 0.076 * (1 - u * u) + h * 0.85,
      d * (span - h * 0.525),
    ]
  }
  const depth = (t, u) => (0.115 - 0.091 * t) * Math.sqrt(Math.max(0, 1 - u * u))
  const n = low ? 14 : 24
  rings(
    m,
    n,
    n,
    (i, a) => {
      const t = (0.701 * i) / (n - 1),
        u = Math.cos(a)
      return point(t, u, d * Math.sin(a) * depth(t, 0) * (1 - smooth(t, 0.47, 0.701)))
    },
    (x, y, z, i) => umber.clone().lerp(ochre, 0.34 + 0.12 * random(i))
  )
  for (let layer = 0; layer < 3; layer++) {
    const outer = layer === 0
    const count = outer ? 11 : 9
    for (let k = 0; k < count; k++) {
      const q = (2 * k) / (count - 1) - 1
      const root = outer ? 0.338 : 0.145 - 0.122 * (layer - 1)
      const tip = outer
        ? 0.782 + 0.061 * q - 0.144 * q * q + 0.015 * random(k)
        : 0.594 - 0.189 * (layer - 1) + 0.062 * q - 0.047 * q * q
      const length = low ? 7 : 11,
        width = low ? 6 : 10
      const gold = ochre.clone().lerp(straw, 0.24 + 0.85 * (1 - tip))
      const dye = umber.clone().lerp(ochre, 0.13 + 0.24 * random(k, layer))
      for (const side of outer ? [0] : sides) {
        const feather = rings(
          m,
          length,
          width,
          (i, a) => {
            const s = i / (length - 1),
              t = mix(root, tip, s)
            const curve = Math.sin(0.003 + 3.135 * s) ** 0.55
            const u = q * (0.722 + 0.278 * s) + 0.159 * curve * Math.cos(a)
            const thickness = side ? 0.016 : 0.034
            const h = side * (depth(t, u) + 0.005 * layer) + d * thickness * curve * Math.sin(a)
            return point(t, u, h)
          },
          (_, y, z, i) => {
            const s = Math.floor(i / width) / (length - 1)
            const a = (TAU * i) / width
            const sheen = (1 - Math.abs(Math.cos(a))) ** 3
            const crescent = pulse(s - 0.105 * Math.cos(a) ** 2, 0.596, 0.658, 0.712, 0.806)
            const underside = side < 0 || (!side && d * Math.sin(a) < 0)
            const base = underside && !outer ? gold : dye
            const edge = outer ? 0.61 : underside ? 0.64 : 0.23
            return base
              .clone()
              .multiplyScalar(0.79 + 0.27 * sheen + 0.15 * random(i, k))
              .lerp(outer ? ink : pearl, crescent * edge)
          }
        )
        if (!outer && (layer === 2 || k % 2)) {
          const row = Math.round(0.688 * (length - 1))
          const tint = side < 0 ? 0xffe3a0 : 0xb07b3a
          const span = 0.078 + 0.055 * random(k, layer)
          bar(m, feather, width, row, side * d === 1 ? 0.25 : 0.75, span, 0.007, tint)
        }
      }
    }
  }
  for (const k of [-1, 1]) {
    const shaft = [0.51, 0.624, 0.691, 0.748, 0.817, 0.889, 0.945, 1].map((t, i) => {
      const [x, y, z] = point(k < 0 ? t * 0.916 : t, 0.35)
      const r = [0.029, 0.051, 0.062, 0.048, 0.038, 0.024, 0.016, 0.004][i]
      return [
        x + 0.056 * k - (d > 0 ? 0.193 : -0.211) * smooth(t, 0.71, 1),
        y + (k < 0 ? -0.053 : 0.037) * t - 0.089 * smooth(t, 0.76, 1),
        z,
        r,
        r * 0.36,
      ]
    })
    sweep(
      m,
      shaft,
      (_, y, z) => umber.clone().lerp(ink, smooth(Math.abs(z), 1.19, 1.82)),
      low ? 7 : 12,
      [0, 1, 0]
    )
  }
  for (const g of m.shapes.slice(start))
    bind(g, d < 0 ? 9 : 10, d < 0 ? 21 : 22, (_x, _y, z) => smooth(Math.abs(z), 0.78, 1.38))
}

// Three eyes on the tail. The large one is a tilted fan of bare shafts
// and the other two have the same ivory beads set directly on their rims.
function tail(m) {
  const start = m.shapes.length
  const n = m.world.cpu ? 14 : 24
  const vane = sweep(
    m,
    [
      [-0.373, 0.947, 0, 0.109, 0.109],
      [-0.529, 0.929, 0.012, 0.152, 0.131],
      [-0.691, 0.894, 0.074, 0.183, 0.124],
      [-0.874, 0.832, 0.138, 0.172, 0.109],
      [-1.032, 0.746, 0.244, 0.144, 0.093],
      [-1.236, 0.606, 0.363, 0.114, 0.072],
      [-1.403, 0.509, 0.472, 0.074, 0.052],
      [-1.526, 0.472, 0.573, 0.044, 0.027],
      [-1.701, 0.464, 0.71, 0.022, 0.02],
      [-1.869, 0.541, 0.843, 0.015, 0.016],
    ],
    (x, y, z, i) => {
      const h = Math.sin((TAU * i) / n)
      return umber
        .clone()
        .lerp(ochre, 0.26 + 0.139 * random(i))
        .lerp(pearl, 0.81 * (1 - smooth(h, -1, -0.68)))
        .lerp(ink, 0.67 * pulse(h, -0.65, -0.5, -0.39, -0.22))
    },
    n
  )
  bind(vane, 1, 23, (x) => smooth(-x, 0.405, 0.808))
  const row = m.shapes.length
  for (const d of sides) for (let i = 1; i < 6; i++) bar(m, vane, n, i, 0.25 + d * 0.114, 0.074, 0.012)
  for (const g of m.shapes.slice(row)) bind(g, 1, 23, (x) => smooth(-x, 0.405, 0.808))
  const fan = m.shapes.length
  sweep(
    m,
    [
      [-0.132, 0.443, 0, 0.01],
      [-0.075, 0.467, 0, 0.029],
      [0.023, 0.474, 0.002, 0.021],
      [0.037, 0.541, 0, 0.016],
    ],
    0x643910,
    8
  )
  for (const [x, y, r, count] of [
    [-0.19, 0.631, 0.149, 26],
    [0.025, 0.567, 0.081, 15],
    [-0.089, 0.444, 0.073, 14],
  ]) {
    const depth = 0.35 * r
    m.oval([x, y, 0], [r, r * 1.09, depth], 0x774519, [], 14)
    for (const d of sides) {
      m.oval([x, y, d * depth * 0.87], [r * 0.49, r * 0.53, depth * 0.24], 0x543014, [], 12)
      m.oval([x, y, d * depth * 1.09], [r * 0.17, r * 0.202, depth * 0.19], 0x21160e, [], 10)
      m.oval([x + r * 0.092, y + r * 0.091, d * depth * 1.24], [0.008, 0.01, 0.005], 0xffedaa, [], 7)
    }
    for (let i = 0; i < count; i++) {
      const t = i / (count - 1),
        large = count > 20
      const a = large ? -0.15 + 4.136 * t : (TAU * i) / count
      const span = large ? 0.208 + 0.198 * Math.sin(Math.PI * t) ** 1.42 : r
      const tip = [
        x + span * Math.cos(a),
        y + 1.086 * span * Math.sin(a),
        large ? 0.062 * Math.cos(3 * a) : 0.003,
      ]
      if (large)
        sweep(
          m,
          [
            [x + 0.108 * Math.cos(a - 0.19), y + 0.094 * Math.sin(a - 0.19), 0, 0.009],
            [mix(x, tip[0], 0.71), mix(y, tip[1], 0.71), tip[2] * 0.51, 0.005],
            [...tip, 0.002],
          ],
          i % 3 ? 0x4c2812 : 0x70471c,
          5
        )
      const s = large ? 0.011 + 0.004 * Math.sin(Math.PI * t) : 0.007
      m.oval(tip, [s, s, s], 0xffefb0, [], 7)
    }
  }
  placeParts(m, fan, [-1.731, 0, 0.74], [0, 0.735, 0])
  assign(m, fan, 24)
  assign(m, start, 23)
}

// Each skull is sculpted in its own bill frame. In the bind pose both
// fishing bills are high enough to stay clear of the foot fitting pass.
function head(m, path, yaw, pitch, [neck, skull, lids, jaw]) {
  const n = m.world.cpu ? 14 : 24
  const throat = sweep(
    m,
    path,
    (_, _y, _z, i) => {
      const a = (TAU * i) / n,
        s = Math.sin(a),
        j = Math.floor(i / n)
      const fleck = j % 2 === 0 ? smooth(-s, 0.35, 0.96) : 0
      const ventral = smooth(s, 0.54, 0.95) * smooth(j, 1, 4)
      const gold = umber.clone().lerp(ochre, 0.19 + 0.42 * random(i, 3))
      return gold.lerp(pearl, (0.83 + 0.12 * random(i, 4)) * ventral).lerp(ink, 0.81 * fleck)
    },
    n
  )
  const weights = [0.069, 0.531, 0.944]
  chain(throat, n, [1, neck, skull], weights)
  // A neck bar follows its own section, even when the bill turns away.
  for (let j = 1; j < path.length - 2; j++) {
    const ratio = j / (path.length - 1)
    const width = mix(0.126, 0.064, ratio) * (0.87 + 0.22 * random(j, 7))
    const stripe = bar(m, throat, n, j, 0.75, width, 0.005, j % 3 ? 0x432512 : 0xa76a32)
    const k = ratio < weights[1] ? 0 : 1
    bind(stripe, k ? neck : 1, k ? skull : neck, smooth(ratio, weights[k], weights[k + 1]))
  }
  const start = m.shapes.length
  sweep(
    m,
    [
      [-0.128, -0.022, 0, 0.009],
      [-0.111, -0.013, 0, 0.047, 0.045],
      [-0.077, -0.008, 0, 0.071, 0.065],
      [-0.038, 0, 0, 0.087, 0.081],
      [0.002, 0, 0, 0.092, 0.084],
      [0.044, 0.001, 0, 0.083, 0.078],
      [0.079, -0.001, 0, 0.062, 0.055],
      [0.118, -0.006, 0, 0.036, 0.033],
      [0.15, -0.007, 0, 0.009],
    ],
    (x, y, z, i) =>
      umber
        .clone()
        .lerp(ochre, 0.24 * random(i, 2))
        .lerp(pearl, 0.92 * smooth(-y, 0.019, 0.055)),
    n
  )
  for (const d of sides) {
    m.curl(
      [
        [-0.056, 0.039, 0.068 * d],
        [0.006, 0.052, 0.071 * d],
        [0.052, 0.043, 0.061 * d],
        [0.085, 0.014, 0.049 * d],
      ],
      [0.001, 0.006, 0.004, 0.001],
      0x865626,
      10,
      6
    )
    m.oval([0.123, 0.019, d * 0.034], [0.024, 0.006, 0.006], 0x20150f, [0, 0.152 * d, 0.045], 9)
    const eye = m.shapes.length
    m.oval([0.019, 0.014, d * 0.081], [0.031, 0.029, 0.009], 0xa77735, [], 13)
    m.oval([0.021, 0.014, d * 0.087], [0.023, 0.024, 0.009], 0x0f0d09, [], 13)
    m.oval([0.027, 0.023, d * 0.096], [0.005, 0.006, 0.003], 0xffefbe, [], 8)
    assign(m, eye, lids)
  }
  for (const lower of [false, true]) {
    const shift = lower ? -0.014 : -0.011
    const shell = rings(
      m,
      7,
      n,
      (j, a) => {
        const x = [0.054, 0.11, 0.185, 0.35, 0.511, 0.636, 0.705][j]
        const h = [0.049, 0.041, 0.028, 0.017, 0.01, 0.005, 0.001][j]
        const y = Math.sin(a)
        const height = y * (lower ? (y > 0 ? -0.63 : -0.01) : y < 0 ? -1 : -0.01)
        return [x * (lower ? 0.966 : 1), shift + height * h - 0.022 * x * x, h * Math.cos(a)]
      },
      (x, y, z, i) =>
        umber
          .clone()
          .lerp(ink, 0.24 + smooth(x, 0.133, 0.706) * 0.6)
          .lerp(ochre, 0.24 * Math.abs(Math.cos((TAU * i) / n)))
    )
    bind(shell, lower ? jaw : skull)
  }
  assign(m, start, skull)
  const origin = path.at(-1).slice(0, 3)
  placeParts(m, start, origin, [0, yaw, pitch])
  const frame = pivot(new Matrix4(), new Matrix4(), [0, 0, 0], 0, yaw, pitch, ...origin)
  const inverse = frame.clone().invert(),
    pose = new Matrix4(),
    point = new Vector3()
  const upper = new Vector3(0.705, -0.023, 0).applyMatrix4(frame)
  const bottom = new Vector3(0.681, -0.026, 0).applyMatrix4(frame)
  return (a, t, turn, tilt, nod, open, lower) => {
    const { b, id, ground, o } = a
    pivot(b[neck], b[1], path[1], 0.036 * turn, 0.107 * turn, nod, 0, -0.43 * lower)
    pose.multiplyMatrices(b[neck], frame)
    pivot(b[skull], pose, [0, 0, 0], 0.143 * turn, 0.31 * turn, tilt, 0, -0.57 * lower)
    b[skull].multiply(inverse)
    pose.multiplyMatrices(b[skull], frame)
    pivot(b[jaw], pose, [0.074, -0.013, 0], 0, 0, -0.064 - 0.179 * open).multiply(inverse)
    if (ground && lower) {
      point.copy(upper).applyMatrix4(b[skull]).applyMatrix4(o.matrixWorld)
      const topGap = point.y - terrainY(ground, point.x, point.z)
      point.copy(bottom).applyMatrix4(b[jaw]).applyMatrix4(o.matrixWorld)
      const gap = Math.min(topGap, point.y - terrainY(ground, point.x, point.z))
      if (gap < 0.046) {
        const rise = (0.046 - gap) / o.scale.y
        b[skull].elements[13] += rise
        b[jaw].elements[13] += rise
        pose.elements[13] += rise
        b[neck].elements[13] += 0.436 * rise
      }
    }
    const shut = 0.957 * blink(t, id + skull)
    b[lids]
      .makeScale(1, 1 - shut, 1)
      .setPosition(0, 0.014 * shut, 0)
      .premultiply(pose)
      .multiply(inverse)
  }
}

export function twinNecks(m) {
  mantle(m)
  tail(m)
  for (const d of sides) {
    leg(m, d)
    wing(m, d)
  }
  const sing = head(
    m,
    [
      [0.27, 0.865, -0.112, 0.128],
      [0.412, 0.814, -0.135, 0.108],
      [0.55, 0.758, -0.156, 0.084],
      [0.684, 0.724, -0.151, 0.069],
      [0.786, 0.73, -0.14, 0.063],
      [0.858, 0.76, -0.126, 0.057],
      [0.912, 0.827, -0.111, 0.052],
      [0.932, 0.922, -0.1, 0.051],
      [0.918, 1.028, -0.091, 0.047],
      [0.889, 1.122, -0.079, 0.045],
      [0.865, 1.219, -0.074, 0.048],
      [0.872, 1.293, -0.075, 0.054],
      [0.92, 1.357, -0.08, 0.061],
    ],
    0.15,
    0.558,
    [2, 3, 6, 12]
  )
  const left = head(
    m,
    [
      [0.205, 0.893, 0.144, 0.12],
      [0.311, 0.851, 0.217, 0.097],
      [0.41, 0.819, 0.312, 0.081],
      [0.485, 0.781, 0.41, 0.071],
      [0.531, 0.741, 0.518, 0.057],
      [0.539, 0.721, 0.621, 0.052],
      [0.583, 0.707, 0.712, 0.05],
      [0.615, 0.688, 0.786, 0.057],
      [0.601, 0.657, 0.873, 0.062],
    ],
    -1.799,
    -0.232,
    [13, 14, 15, 16]
  )
  const right = head(
    m,
    [
      [0.321, 0.862, 0.021, 0.119],
      [0.441, 0.839, 0.035, 0.096],
      [0.537, 0.803, 0.105, 0.076],
      [0.619, 0.762, 0.177, 0.067],
      [0.704, 0.72, 0.236, 0.061],
      [0.786, 0.694, 0.273, 0.052],
      [0.865, 0.688, 0.279, 0.049],
      [0.941, 0.678, 0.267, 0.056],
      [1.014, 0.657, 0.25, 0.061],
    ],
    0.146,
    -0.232,
    [17, 18, 19, 20]
  )
  const period = 16.71,
    at = 4.29,
    pitch = 0.812
  return {
    voice: ['crow', 11.9, 0.171, period, pitch],
    voiceCue: [period, at],
    voicePoint: [1.014, 1.411, -0.094],
    update(a, t, eye) {
      const { id, b, phase } = a
      const s = ((t % period) - at) * pitch * cueSpeed(id, Math.floor(t / period))
      const frame = s * 20,
        i = Math.floor(frame),
        env = calls.crow.samples
      const call = mix(env[i] ?? 0, env[i + 1] ?? 0, frame - i)
      const stretch = pulse(s, -0.687, -0.041, 1.795, 2.68)
      const look = (eye ? alert(a, t, eye) : 0) + 0.684 * drift(t, id, 49, 2.17, 0.232)
      const dip = -b[1].elements[1] / Math.sin(0.286)
      const breath = Math.sin(t * 2.92 + phase)
      // The two lower throats probe in turn. Their companion calls during
      // a slow wing lift and has no part in the double dip of the breast.
      pivot(
        b[1],
        b[0],
        [0, 0.742, 0],
        0.021 * breath,
        0.037 * look,
        -0.068 * dip + 0.032 * stretch,
        0,
        0.014 * breath
      )
      sing(
        a,
        t,
        look,
        0.061 * call + 0.164 * stretch + 0.053 * drift(t, id, 50, 1.15),
        0.116 * stretch + 0.061 * dip,
        call,
        0
      )
      const reach = pulse((t + phase) % 7.41, 1.93, 2.64, 3.48, 4.03)
      left(
        a,
        t,
        0.438 * drift(t, id, 51, 1.13),
        -0.568 - 0.083 * dip,
        -0.086 * dip,
        dip,
        0.159 + 0.163 * dip
      )
      right(
        a,
        t,
        0.432 * drift(t, id, 52, 1.65),
        -0.526 - 0.164 * reach,
        -0.114 * reach,
        reach,
        0.168 + 0.193 * reach
      )
      for (const d of sides) {
        const beat = t * 10.6 + phase + 0.069 * d
        const fan = pulse((t + phase) % 8.94, 3.64, 4.28, 5.33, 6.36)
        const sway =
          0.047 * Math.sin(2.36 * t + phase) - 0.134 * stretch + fan * (0.205 + 0.211 * Math.sin(beat))
        const wing = b[d < 0 ? 9 : 10]
        pivot(wing, b[1], [-0.018, 0.947, d * 0.174], d * sway, -0.24 * d * sway, 0.033 * breath)
        pivot(
          b[d < 0 ? 21 : 22],
          wing,
          [-0.112, 1.567, 0.971 * d],
          d * (0.044 * breath + 0.185 * fan * Math.sin(beat - 0.896)),
          0,
          0.057 * stretch
        )
      }
      pivot(
        b[23],
        b[1],
        [-0.476, 0.939, 0],
        0.041 * breath,
        0.051 * Math.sin(t * 2.12),
        0.032 * breath - 0.056 * stretch
      )
      pivot(
        b[24],
        b[23],
        [-1.731, 0.464, 0.71],
        0.086 * breath,
        0.129 * Math.sin(t * 2.12 - 0.623),
        0.095 * stretch
      )
    },
  }
}
