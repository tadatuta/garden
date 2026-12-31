import { nativeTrunk } from '../nativeSpan.js'
import { supporting } from '../cast.js'
import { MathUtils, Vector3 } from 'three'
import { color, fb } from '../../paint.js'
import { Model } from '../art.js'
import { X, Z, base } from '../map.js'
import { terrainY } from '../grove.js'
import { sitter } from '../sitter.js'
import { skinCage } from '../anatomy.js'
import { rings, sweep } from '../sculpt.js'
import { assign, attach, bind, pivot, pulse } from '../rig.js'
import { expression } from '../acting.js'
import { period, strainAt } from '../cycle.js'

const { smoothstep } = MathUtils
const bell = (v, w) => Math.exp(-((v / w) ** 2))
const neck = [-2.219, 0.44, -0.26]
const limestone = color(0xe1d8c5)
const chalkLight = new Vector3(limestone.r, limestone.g, limestone.b)
const glaze = color(0x9c8b75)
const shadowInk = color(0x624b3c)
const lake = color(0xa67863)

// On the folded side of the body the distance from the ribs to the
// thigh is very short. Let each cross section follow its own two ends
// (back, belly), with the centre of the spine and half width in Z.
function back(m, dye) {
  const course = [
    [-1.133, 1.148, -1.605, 1.012, -0.218, 0.309],
    [-1.155, 1.244, -1.615, 0.985, -0.218, 0.298],
    [-1.242, 1.318, -1.633, 0.953, -0.219, 0.274],
    [-1.365, 1.36, -1.669, 0.888, -0.22, 0.243],
    [-1.509, 1.335, -1.704, 0.806, -0.223, 0.219],
    [-1.655, 1.26, -1.743, 0.741, -0.225, 0.213],
    [-1.787, 1.175, -1.78, 0.671, -0.226, 0.221],
    [-1.926, 1.089, -1.817, 0.605, -0.227, 0.25],
    [-2.077, 0.993, -1.858, 0.548, -0.234, 0.289],
    [-2.169, 0.921, -1.9, 0.5, -0.24, 0.312],
    [-2.235, 0.852, -1.938, 0.461, -0.247, 0.319],
    [-2.283, 0.777, -1.981, 0.429, -0.253, 0.308],
    [-2.302, 0.685, -2.024, 0.406, -0.256, 0.266],
    [-2.31, 0.597, -2.069, 0.386, -0.256, 0.212],
    [-2.311, 0.527, -2.11, 0.356, -0.254, 0.156],
    [-2.331, 0.434, -2.165, 0.301, -0.25, 0.111],
    [-2.34, 0.356, -2.254, 0.271, -0.25, 0.063],
  ]
  const torso = rings(
    m,
    course.length,
    24,
    (i, a) => {
      const [x, y, ax, ay, z, w] = course[i]
      const s = 0.5 - 0.5 * Math.cos(a)
      return [x + (ax - x) * s, y + (ay - y) * s, z - w * Math.sin(a)]
    },
    dye
  )
  bind(torso, 2, 13, (x) => smoothstep(x, -2.02, -1.51))
  return torso
}

// The chair hides most of the waist. Continue the visible sweep around
// both hips and into the compressed inside of the bend. The centre line
// passes through the release point used by the three coins.
const saddle = [
  [-1.1737, 1.09, -0.218],
  [-1.1857, 1.043, -0.219],
  [-1.202, 0.996, -0.219],
  [-1.3, 0.954, -0.219],
  [-1.403, 0.935, -0.219],
  [-1.498, 0.949, -0.219],
  [-1.57, 0.981, -0.219],
]

function model(p, c, bones) {
  // The common saddle in skinCage uses the ordinary pelvis joint.
  // This actor shares joint 13 with the point of release instead.
  for (const b of bones) if (b[0] === 1) b[0] = 13
  const { x, y, z } = p
  const q = Math.abs(z + 0.218 + 0.048 * Math.max(0, -1.52 - x))
  const shoulder = bell(x + 2.043, 0.113) * bell(y - 0.631, 0.097) * smoothstep(q, 0.13, 0.278)
  const elbow = bell(x + 2.114, 0.049) * bell(y - 0.251, 0.047)
  const flexor = bell(x + 1.994, 0.083) * bell(y - 0.184, 0.049) * smoothstep(q, 0.197, 0.351)
  p.x -= 0.011 * shoulder + 0.008 * elbow
  p.z += (z + 0.246) * (0.095 * shoulder + 0.018 * flexor)
  const dorsal = smoothstep(y - 0.69 * (x + 1.84), 0.869, 1.08)
  const spine = bell(q, 0.042) * bell(x + 1.88, 0.46)
  const blade = bell(q - 0.148 + 0.29 * (y - 0.89), 0.076) * bell(x + 2.077, 0.169)
  const bladeEdge = bell(q - 0.103 + 0.44 * (y - 0.89), 0.035) * bell(x + 1.972, 0.15)
  const ridge = bell(q - 0.082, 0.058) * bell(x + 1.79, 0.342)
  // A foreshortened back, with the full rib arch turning under the
  // axilla on both sides. The anterior fold is narrow over the thigh.
  const ribs =
    bell(x + 1.889 - 0.33 * (y - 0.804), 0.081) * bell(y - 0.838, 0.145) * bell(q - 0.225, 0.071)
  const tuck =
    bell(x + 1.711 + 0.387 * (y - 0.829), 0.043) * bell(y - 0.838, 0.113) * bell(q - 0.177, 0.062)
  const dimples =
    bell(x + 1.464 + 0.19 * (z + 0.218), 0.062) * bell(q - 0.083, 0.035) * smoothstep(y, 1.19, 1.285)
  const arch = bell(q - 0.123, 0.073) * bell(x + 1.616 - 0.33 * q, 0.079) * bell(y - 0.876, 0.063)
  p.z += (z + 0.222) * (0.056 * ribs - 0.038 * tuck - 0.047 * arch)
  p.y -= 0.008 * dimples
  const relief = dorsal * (0.03 * blade - 0.009 * bladeEdge - 0.018 * spine + 0.017 * ridge)
  p.x -= 0.61 * relief
  p.y += 0.79 * relief
  // In profile the lit patch crosses both the outer hip and the
  // top of the leg. Keep the inside fold much shorter than that curve.
  const crest = bell(x + 1.504 + 0.24 * q, 0.106) * bell(q - 0.163, 0.084) * smoothstep(y, 1.05, 1.224)
  const sacrum = bell(x + 1.421, 0.124) * bell(q, 0.087) * smoothstep(y, 1.123, 1.314)
  const seat = smoothstep(x, -1.54, -1.285) * smoothstep(y, 0.819, 1.109)
  const hip = seat * bell(q - 0.131, 0.111)
  const cleft = seat * bell(q, 0.031) * bell(y - 1.181, 0.115)
  const fold = bell(y - 0.973 + 0.325 * q, 0.029) * bell(q - 0.137, 0.091) * smoothstep(x, -1.449, -1.265)
  const flank = bell(q - 0.286, 0.097) * bell(x + 1.465, 0.143) * bell(y - 1.073, 0.178)
  const hipTurn =
    bell(q - 0.203, 0.089) * bell(x + 1.387, 0.14) * bell(y - 1.105, 0.121) * smoothstep(q, 0.052, 0.12)
  p.x += 0.04 * hip - 0.026 * cleft - 0.008 * fold
  p.y += 0.014 * crest - 0.011 * sacrum + 0.018 * hip - 0.006 * cleft + 0.006 * fold + 0.014 * hipTurn
  p.z += (z + 0.218) * (0.052 * flank - 0.044 * fold + 0.046 * hipTurn)
  const light = bell(x + 1.391 - 0.24 * q, 0.19) * bell(y - 1.119, 0.136) * smoothstep(q, 0.069, 0.231)
  const umber =
    0.157 * tuck +
    0.119 * dimples +
    0.144 * arch +
    0.124 * dorsal * spine +
    0.036 * dorsal * bladeEdge +
    0.092 * sacrum +
    0.28 * cleft +
    0.157 * fold +
    0.114 * bell(x + 1.67, 0.117) * bell(y - 0.863, 0.111)
  const value =
    1 + dorsal * (0.077 * blade + 0.048 * ridge) + 0.054 * crest + 0.045 * hip + 0.083 * ribs - umber
  c.multiplyScalar(value + 0.067 * shoulder + 0.045 * flexor - 0.089 * elbow)
  c.lerp(chalkLight, 0.34 * light + 0.22 * hipTurn)
  c.z += 0.026 * sacrum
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

function leg(m, dye, d, floor) {
  const first = m.shapes.length
  const z = -0.218 + d * 0.146
  // Turn the section gradually under the seat. At the knee its long
  // axis follows the bend before the calf runs back towards the heel.
  const course = [
    [-1.126, 1.052, -1.558, 0.931, 0.151],
    [-1.159, 0.986, -1.6, 0.862, 0.149],
    [-1.23, 0.933, -1.642, 0.801, 0.146],
    [-1.309, 0.881, -1.703, 0.754, 0.137],
    [-1.4, 0.817, -1.748, 0.682, 0.129],
    [-1.487, 0.726, -1.789, 0.615, 0.119],
    [-1.557, 0.627, -1.815, 0.559, 0.107],
    [-1.606, 0.536, -1.834, 0.499, 0.104],
    [-1.622, 0.474, -1.831, 0.445, 0.102],
    [-1.611, 0.431, -1.798, 0.391, 0.09],
    [-1.591, 0.391, -1.763, 0.344, 0.088],
    [-1.541, 0.335, -1.736, 0.288, 0.096],
    [-1.538, 0.271, -1.708, 0.234, 0.082],
    [-1.55, 0.219, -1.695, 0.202, 0.065],
    [-1.566, 0.143, -1.678, 0.143, 0.053],
    [-1.564, 0.107, -1.69, 0.099, 0.059],
    [-1.589, 0.076, -1.687, 0.056, 0.046],
    [-1.627, 0.049, -1.663, 0.039, 0.018],
  ]
  const thigh = rings(
    m,
    course.length,
    20,
    (i, a) => {
      const [x, y, ax, ay, w] = course[i]
      const s = 0.5 + 0.5 * Math.sin(a)
      const spread = 0.01 * (1 - smoothstep(i, 0, 4))
      const outside = d * Math.cos(a)
      const knee = bell(i - 7.31, 0.91)
      const cap = knee * bell(s - 1, 0.17)
      const condyle = bell(i - 8.08 + 0.33 * outside, 0.86) * bell(outside - 0.71, 0.284)
      const calf = bell(i - 11.22 + 0.31 * outside, 1.179) * bell(s - 0.13, 0.291)
      const tendon = bell(i - 12.68, 1.17) * bell(s - 1, 0.095)
      const inner = bell(i - 5.83, 1.24) * bell(outside + 0.714, 0.355) * s
      const outer = bell(i - 3.72, 1.83) * bell(outside - 0.764, 0.453)
      const gain =
        1 +
        0.093 * inner +
        0.082 * outer +
        0.091 * calf +
        0.068 * tendon +
        0.095 * cap -
        0.082 * knee * bell(s, 0.21)
      const t = 0.5 + (s - 0.5) * gain
      // Drop the inner arc below the common saddle before it narrows.
      const inside = 0.103 * smoothstep(-outside, 0.01, 1) * (1 - smoothstep(i, -1, 3))
      return [
        x + (ax - x) * t,
        y + (ay - y) * t - inside,
        z + d * spread + w * Math.cos(a) * (gain + 0.088 * condyle),
      ]
    },
    dye
  )
  bind(thigh, 0, 13, (_, y) => smoothstep(y, 0.429, 0.953))

  // The ball and heel take the weight. The inner arch clears the bank.
  sweep(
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
  return { g: thigh, n: 20, cut: 0, side: -d, curve: saddle }
}

function support(m, dye, d, floor) {
  const first = m.shapes.length
  const z = -0.261 + d * 0.333
  const elbow = -0.228 + d * 0.35
  const forearm = sweep(
    m,
    [
      [-2.048, 0.442, -0.249 + d * 0.326, 0.089, 0.078],
      [-2.067, 0.388, elbow - d * 0.032, 0.074, 0.07],
      [-2.079, 0.322, elbow - d * 0.011, 0.063],
      [-2.082, 0.283, elbow, 0.058],
      [-2.077, 0.244, elbow, 0.06],
      [-2.063, 0.224, elbow, 0.064],
      [-2.04, 0.206, elbow, 0.065],
      [-1.991, 0.175, elbow, 0.067, 0.059],
      [-1.945, 0.145, (z + elbow) / 2, 0.058, 0.053],
      [-1.901, 0.117, z, 0.047],
      [-1.831, 0.064, z, 0.035, 0.04],
      [-1.788, 0.041, z, 0.034, 0.037],
      [-1.764, 0.034, z, 0.027, 0.039],
    ],
    dye,
    16
  )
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
  return { g: forearm, n: 16, cut: 0, port: d < 0 ? 0 : 1 }
}

export function avarice(w, u, v, { skin }) {
  const m = new Model(w, u, v, 'У края ямы · скупость')
  const x0 = X(u),
    z0 = Z(v),
    level = base(u, v)
  const floor = (x, z) => terrainY(w.ground, x0 + x, z0 + z) - level
  const dye = (x, y, z) => {
    const joint =
      bell(y - 0.493, 0.091) * bell(x + 1.74, 0.11) + bell(y - 0.244, 0.081) * bell(x + 2.102, 0.091)
    const shadow = 1 - smoothstep(y, 0.018, 0.27)
    // The scumble follows the arc of the folded flank before turning
    // with the shins. It stays on the body as the pelvis strains.
    const arc = y + 0.58 * (x + 1.52) ** 2
    const scumble = fb(16 * z + 8 * arc, 4.7 * x - 2.9 * y)
    const stroke = fb(29 * z + 17 * arc, 6.9 * x + 8.4 * y)
    const turn = bell(y - 1.094, 0.313) * smoothstep(x, -1.816, -1.329)
    const shade = bell(z + 0.218, 0.115) * (1 - smoothstep(y, 0.56, 1.067))
    const calf = bell(x + 1.596, 0.097) * bell(y - 0.367, 0.149)
    const wrist = bell(x + 1.824 + 0.11 * (y - 0.064), 0.087) * bell(y - 0.087, 0.044)
    const palm = bell(x + 1.707, 0.109) * (1 - smoothstep(y, 0.026, 0.11))
    return color(skin)
      .lerp(glaze, 0.44 + 0.17 * turn)
      .lerp(shadowInk, 0.31 * shade + 0.14 * palm)
      .lerp(lake, 0.23 * joint + 0.12 * shadow)
      .lerp(limestone, 0.15 * calf + 0.15 * wrist)
      .multiplyScalar(0.962 - 0.097 * shadow + 0.064 * scumble + 0.023 * stroke)
  }
  const torso = back(m, dye)
  const parts = []
  for (const d of [-1, 1]) {
    parts.push(leg(m, dye, d, floor), support(m, dye, d, floor))
  }
  // Let the same subdivision pass soften the two shoulder sockets.
  m.body = { arms: [-1, 1].map((d) => ({ shoulder: [-2.029, 0.611, -0.234 + d * 0.264] })) }
  skinCage(
    m,
    nativeTrunk(torso, supporting()),
    24,
    0,
    16,
    [
      [5, 9, 5, 3],
      [14, 9, 5, 3],
    ],
    parts,
    model,
    (p) => p.y > 0.9 && p.x > -1.78
  )
  const head = m.shapes.length
  sitter(
    m,
    [-2.35, 0.254, -0.24],
    4,
    [0.461, -2.02, -0.26],
    { size: 0.193, length: 0.57, skin },
    { tension: 0.88, lean: -0.52, flush: 0.54 }
  )
  const face = m.faces[0]
  const local = new Vector3()
  bind(m.shapes[head], face.slot, 14, (x, y, z) => {
    local.set(x, y, z).applyMatrix4(face.inverse).divideScalar(face.h)
    return smoothstep(-local.y, 0.45, 0.73) * smoothstep(local.z, -0.23, 0.27)
  })
  face.voice = ['groan', 7.9, 0.123, period, 0.681, 'sigh']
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
      const release = pulse(t, face.breathAt, 11.27, 11.56, 12.32)
      pivot(
        b[2],
        b[0],
        [-2.077, 0.244, -0.228],
        -0.024 * brace + 0.014 * release,
        0.026 * flinch,
        0.031 * push,
        0,
        0.022 * inhale + 0.014 * brace
      )
      pivot(
        b[face.slot],
        b[2],
        neck,
        0.089 * push - 0.058 * inhale + 0.037 * release,
        0.188 * brace - 0.24 * flinch,
        0.122 * push - 0.13 * flinch - 0.047 * release,
        0,
        0.032 * brace + 0.021 * flinch
      )
      const part = Math.max(
        0.105 + 0.73 * push + 0.33 * inhale + 0.24 * flinch,
        b.vocal?.[face.slot] ?? 0
      )
      expression(
        b,
        face,
        Math.max(close, 0.94 * push),
        -0.38 + 0.83 * flinch,
        -0.21 + 0.36 * inhale + 0.56 * flinch,
        -0.68 * brace + 0.57 * flinch + 0.17 * release,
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
