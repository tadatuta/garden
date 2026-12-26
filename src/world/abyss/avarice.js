import { MathUtils, Vector3 } from 'three'
import { color, fb } from '../../paint.js'
import { Model } from '../art.js'
import { X, Z, base } from '../map.js'
import { terrainY } from '../grove.js'
import { portrait } from '../portrait.js'
import { join, sweep } from '../sculpt.js'
import { assign, attach, bind, pivot, pulse } from '../rig.js'
import { expression } from '../acting.js'
import { period, strainAt } from '../cycle.js'

const { smoothstep } = MathUtils
const bell = (v, w) => Math.exp(-((v / w) ** 2))
const neck = [-2.219, 0.44, -0.26]

// The raised back is the broadest visible plane in the painting. Shape
// the two shoulder blades and the hollow between them in the same skin.
function back(m, limb, dye) {
  const torso = limb(
    m,
    [
      [-2.3, 0.314, -0.25, 0.063],
      [-2.251, 0.368, -0.25, 0.109, 0.111],
      [-2.19, 0.46, -0.256, 0.141, 0.198],
      [-2.121, 0.573, -0.256, 0.216, 0.292],
      [-2.037, 0.706, -0.247, 0.243, 0.31],
      [-1.935, 0.82, -0.238, 0.221, 0.274],
      [-1.814, 0.935, -0.227, 0.18, 0.226],
      [-1.682, 1.031, -0.226, 0.17, 0.21],
      [-1.553, 1.093, -0.225, 0.201, 0.24],
      [-1.411, 1.128, -0.221, 0.223, 0.261],
      [-1.297, 1.132, -0.217, 0.207, 0.222],
      [-1.216, 1.112, -0.214, 0.149, 0.158],
      [-1.164, 1.095, -0.214, 0.083, 0.099],
      [-1.143, 1.087, -0.215, 0.003],
    ],
    dye
  )
  const { position: p, color: c, normal: n } = torso.attributes
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const q = Math.abs(z + 0.226 - 0.048 * (x + 1.7))
    const dorsal = smoothstep(n.getY(i) - n.getX(i) * 0.65, 0.02, 0.71)
    const spine = bell(q, 0.042) * bell(x + 1.88, 0.46)
    const blade = bell(q - 0.148 + 0.29 * (y - 0.89), 0.076) * bell(x + 2.077, 0.169)
    const ridge = bell(q - 0.082, 0.058) * bell(x + 1.79, 0.342)
    const relief = dorsal * (0.028 * blade - 0.018 * spine + 0.013 * ridge)
    p.setX(i, x + relief * n.getX(i))
    p.setY(i, y + relief * n.getY(i))
    const gain = 0.905 + dorsal * (0.101 + 0.09 * blade - 0.14 * spine + 0.051 * ridge)
    c.setXYZ(i, c.getX(i) * gain, c.getY(i) * gain, c.getZ(i) * gain)
  }
  torso.computeVertexNormals()
  bind(torso, 2, 13, (x) => smoothstep(x, -2.02, -1.51))
  return torso
}

// Use a common flat datum for the heel, palm and pads, then fit them to
// the slope at each vertex. The upper arm and knee stay in chair space.
function rest(m, start, floor) {
  for (const g of m.shapes.slice(start)) {
    const { position: p } = g.attributes
    for (let i = 0; i < p.count; i++) {
      const y = p.getY(i)
      if (y < 0.31)
        p.setY(i, Math.max(0.0005, y) + (1 - smoothstep(y, 0.12, 0.31)) * floor(p.getX(i), p.getZ(i)))
    }
    g.computeVertexNormals()
  }
}

function leg(m, limb, dye, d, floor, torso) {
  const first = m.shapes.length
  const z = -0.218 + d * 0.146
  const thigh = limb(
    m,
    [
      [-1.104, 1.142, z, 0.005],
      [-1.134, 1.143, z, 0.093, 0.084],
      [-1.19, 1.133, z, 0.149, 0.133],
      [-1.3, 1.102, z, 0.189, 0.165],
      [-1.423, 1.012, z, 0.177, 0.157],
      [-1.527, 0.884, z, 0.16, 0.145],
      [-1.628, 0.736, z, 0.136, 0.124],
      [-1.696, 0.592, z, 0.107, 0.101],
      [-1.724, 0.501, z, 0.107, 0.103],
      [-1.717, 0.439, z, 0.096, 0.094],
      [-1.678, 0.37, z, 0.095, 0.09],
      [-1.637, 0.302, z, 0.098, 0.091],
      [-1.621, 0.222, z, 0.077, 0.068],
      [-1.622, 0.143, z, 0.055, 0.053],
      [-1.627, 0.103, z, 0.06, 0.059],
      [-1.638, 0.066, z, 0.05, 0.046],
      [-1.645, 0.044, z, 0.018],
    ],
    dye
  )
  for (const g of [thigh, torso]) join(g, [-1.335, 1.09, z], [0.358, 0.292, 0.232], 0.67)
  bind(thigh, 0, 13, (_, y) => smoothstep(y, 0.429, 0.953))

  // The ball and heel take the weight. The inner arch clears the bank.
  const foot = sweep(
    m,
    [
      [-1.566, 0.059, z, 0.007, 0.01],
      [-1.581, 0.056, z, 0.042, 0.044],
      [-1.615, 0.056, z, 0.058, 0.056],
      [-1.656, 0.063, z, 0.067, 0.065],
      [-1.701, 0.062, z, 0.054, 0.064],
      [-1.753, 0.051, z, 0.044, 0.071],
      [-1.801, 0.037, z, 0.038, 0.086],
      [-1.837, 0.029, z, 0.03, 0.09],
      [-1.859, 0.025, z, 0.021, 0.078],
      [-1.866, 0.024, z, 0.003, 0.059],
    ],
    dye,
    24
  )
  for (const g of [thigh, foot]) join(g, [-1.634, 0.088, z], [0.102, 0.102, 0.083])
  for (const [j, side] of [-0.064, -0.027, 0.006, 0.036, 0.063].entries()) {
    const r = [0.021, 0.018, 0.016, 0.0145, 0.013][j]
    const end = [-1.919, -1.917, -1.904, -1.892, -1.88][j]
    const s = z + d * side
    m.curl(
      [
        [-1.816, 0.031, s],
        [-1.851, 0.023, s],
        [end + 0.018, r + 0.002, s + d * 0.003],
        [end + 0.008, r * 0.85, s + d * 0.004],
        [end, r * 0.87, s + d * 0.004],
      ],
      [r * 1.06, r, r * 0.96, r * 0.86, 0.002],
      dye,
      13,
      9
    )
    m.oval([end + 0.015, r * 1.86, s + d * 0.004], [r * 0.59, 0.003, r * 0.57], 0xf1cea4, [0, 0, 0.18], 9)
  }
  rest(m, first, floor)
}

function support(m, limb, dye, d, floor, torso) {
  const first = m.shapes.length
  const shoulder = [-2.029, 0.611, -0.234 + d * 0.221]
  const z = -0.261 + d * 0.333
  const elbow = -0.228 + d * 0.35
  const forearm = limb(
    m,
    [
      [-2.019, 0.696, shoulder[2], 0.035],
      [...shoulder, 0.105, 0.101],
      [-2.041, 0.523, shoulder[2] + d * 0.054, 0.093],
      [-2.067, 0.388, elbow - d * 0.032, 0.074, 0.07],
      [-2.082, 0.283, elbow, 0.058],
      [-2.077, 0.244, elbow, 0.06],
      [-2.04, 0.206, elbow, 0.065],
      [-1.991, 0.175, elbow, 0.067, 0.059],
      [-1.901, 0.117, z, 0.047],
      [-1.831, 0.064, z, 0.035, 0.04],
      [-1.788, 0.041, z, 0.034, 0.037],
      [-1.764, 0.034, z, 0.027, 0.039],
    ],
    dye
  )
  for (const g of [torso, forearm]) join(g, shoulder, [0.174, 0.164, 0.166])
  bind(forearm, 0, 2, (_, y) => smoothstep(y, 0.19, 0.52))
  sweep(
    m,
    [
      [-1.813, 0.054, z, 0.025, 0.03],
      [-1.778, 0.035, z, 0.034, 0.042],
      [-1.738, 0.027, z, 0.029, 0.058],
      [-1.7, 0.024, z, 0.025, 0.063],
      [-1.679, 0.021, z, 0.022, 0.057],
      [-1.663, 0.018, z, 0.005, 0.044],
    ],
    dye,
    18
  )
  for (let i = 0; i < 4; i++) {
    const q = (1.5 - i) * d
    const tip = [-1.589, -1.576, -1.588, -1.612][i]
    const r = 0.014 - i * 0.0009
    const s = z + 0.027 * q
    m.curl(
      [
        [-1.705, 0.026, s],
        [-1.676, 0.024, s],
        [-1.647, 0.018, s + q * 0.004],
        [tip - 0.026, r * 1.2, s + q * 0.011],
        [tip - 0.009, r * 0.92, s + q * 0.015],
        [tip, r * 0.91, s + q * 0.016],
      ],
      [r * 1.22, r * 1.1, r, r, r, 0.001],
      dye,
      16,
      8
    )
    m.oval([tip - 0.013, r * 1.88, s + q * 0.014], [0.009, 0.0024, r * 0.61], 0xf2d1aa, [0, 0, -0.16], 9)
  }
  m.curl(
    [
      [-1.771, 0.032, z + 0.024 * d],
      [-1.742, 0.024, z + 0.053 * d],
      [-1.716, 0.019, z + 0.077 * d],
      [-1.681, 0.015, z + 0.096 * d],
      [-1.668, 0.014, z + 0.095 * d],
    ],
    [0.024, 0.022, 0.016, 0.015, 0.002],
    dye,
    16,
    9
  )
  rest(m, first, floor)
}

export function avarice(w, u, v, { limb, skin }) {
  const m = new Model(w, u, v, 'У края ямы · скупость')
  const x0 = X(u),
    z0 = Z(v),
    level = base(u, v)
  const floor = (x, z) => terrainY(w.ground, x0 + x, z0 + z) - level
  const dye = (x, y, z) => {
    const joint =
      bell(y - 0.493, 0.091) * bell(x + 1.74, 0.11) + bell(y - 0.244, 0.081) * bell(x + 2.102, 0.091)
    const shadow = 1 - smoothstep(y, 0.018, 0.27)
    const scumble = fb(16 * z + 7 * x, 6 * y - 2 * x)
    return color(skin)
      .lerp(color(0xb46749), 0.29 * joint + 0.17 * shadow)
      .multiplyScalar(0.969 - 0.118 * shadow + 0.079 * scumble)
  }
  const torso = back(m, limb, dye)
  for (const d of [-1, 1]) {
    leg(m, limb, dye, d, floor, torso)
    support(m, limb, dye, d, floor, torso)
  }
  const head = m.shapes.length
  portrait(m, [-2.35, 0.254, -0.24], 4, [0.461, -2.02, -0.26], { size: 0.193, length: 0.57, skin })
  const face = m.faces[0]
  const local = new Vector3()
  bind(m.shapes[head], face.slot, 14, (x, y, z) => {
    local.set(x, y, z).applyMatrix4(face.inverse).divideScalar(face.h)
    return smoothstep(-local.y, 0.45, 0.73) * smoothstep(local.z, -0.23, 0.27)
  })
  face.voice = ['groan', 7.9, 0.132, period, 0.734, 'sigh']
  face.breathAt = 10.96
  face.breathPeriod = period
  assign(m, 0, 0)
  const left = m.place()
  left.material = w.flesh
  attach(
    w,
    left,
    ({ b }) => {
      const { beat: t } = w.judgement.pose
      const { brace, push } = strainAt(t, b[13])
      const inhale = pulse(t, 9.67, face.breathAt, 11.04, 12.32)
      const flinch = pulse(t, 15.75, 16.08, 16.48, 18.16)
      const close = pulse(t, 15.75, 15.83, 16.03, 16.31)
      pivot(
        b[2],
        b[0],
        [-2.077, 0.244, -0.228],
        -0.024 * brace,
        0.026 * flinch,
        0.031 * push,
        0,
        0.022 * inhale + 0.014 * brace
      )
      pivot(
        b[face.slot],
        b[2],
        neck,
        0.089 * push,
        0.188 * brace - 0.24 * flinch,
        0.122 * push - 0.13 * flinch,
        0,
        0.032 * brace + 0.021 * flinch
      )
      const part = 0.105 + 0.73 * push + 0.33 * inhale + 0.24 * flinch
      expression(
        b,
        face,
        Math.max(close, 0.94 * push),
        -0.38 + 0.83 * flinch,
        -0.21 + 0.36 * inhale + 0.56 * flinch,
        -0.68 * brace + 0.57 * flinch,
        -0.43 - 0.26 * push,
        part
      )
      b[14]
        .makeTranslation(0, -0.046 * face.h * part, 0)
        .premultiply(face.frame)
        .premultiply(b[face.slot])
        .multiply(face.inverse)
    },
    { face, u, v }
  )
  return left
}
