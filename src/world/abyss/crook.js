import { deferSpan } from '../nativeSpan.js'
import { nativeDigit, nativePalm } from '../nativeHand.js'
import { principal, fitSpan } from '../cast.js'
import { Vector3, Quaternion, MathUtils } from 'three'
import { color, fb } from '../../paint.js'
import { sweep } from '../sculpt.js'
import { bind, pivot, pulse } from '../rig.js'
import { catches } from '../cycle.js'

// The near arm bears against the rail (+Z). Its opposite arises below
// the far clavicle, passing outside the far rim before crossing the lap.
const shoulder = new Vector3(-1.03, 9.882, -0.723)
const upper = 1.851,
  lower = 1.748
export const contactPad = [-2.523, -0.339, 0.384]
const localWrist = new Vector3(-2.24, -0.664, -0.197)
const axis = new Vector3(),
  normal = new Vector3()
function bend(out, end) {
  axis.subVectors(end, shoulder)
  const span = axis.length()
  axis.divideScalar(span)
  const along = (upper * upper - lower * lower + span * span) / (2 * span)
  const radius = Math.sqrt(Math.max(0, upper * upper - along * along))
  normal.set(0, -0.26 - 1.39 * MathUtils.smoothstep(end.y, 9.32, 9.67), -1.05)
  normal.addScaledVector(axis, -normal.dot(axis)).normalize()
  return out.copy(shoulder).addScaledVector(axis, along).addScaledVector(normal, radius)
}
const wrist = localWrist
  .clone()
  .applyAxisAngle(new Vector3(0, 1, 0), -0.067)
  .add(new Vector3(-1.06, 10.341, 0.28))
const elbow = bend(new Vector3(), wrist)
const cobalt = color(0x1c4763),
  woad = color(0x4090ae),
  gold = color(0xd4a06b)
const dark = color(0x102633),
  blue = color(0x6fabb9)
const { smoothstep } = MathUtils
const bell = (x, w) => Math.exp(-((x / w) ** 2))
const claws = [
  [-2.305, 0.093, 0.01],
  [-2.513, 0.028, 0.034],
  [-2.72, -0.041, 0.015],
]
const knuckles = claws.map(([x]) => [x, -0.444, 0.49])
const thumb = [-2.41, -0.535, -0.159]
export function feedingArm(m) {
  const n = m.world.cpu ? 16 : 32
  const row = (a, b, t, r, d) => [...a.clone().lerp(b, t).toArray(), r, d]
  const u = (...v) => row(shoulder, elbow, ...v),
    l = (...v) => row(elbow, wrist, ...v)
  const rows = [
    u(-0.17, 0.024, 0.023),
    u(-0.122, 0.221, 0.214),
    u(-0.051, 0.28, 0.251),
    u(0.038, 0.291, 0.266),
    u(0.12, 0.275, 0.24),
    u(0.21, 0.25, 0.214),
    u(0.32, 0.24, 0.22),
    u(0.44, 0.238, 0.215),
    u(0.56, 0.231, 0.206),
    u(0.68, 0.216, 0.189),
    u(0.774, 0.19, 0.163),
    u(0.874, 0.17, 0.166),
    u(0.933, 0.18, 0.168),
    u(1, 0.17, 0.166),
    l(0.068, 0.167, 0.151),
    l(0.14, 0.181, 0.154),
    l(0.221, 0.2, 0.173),
    l(0.338, 0.19, 0.168),
    l(0.47, 0.16, 0.143),
    l(0.585, 0.14, 0.133),
    l(0.72, 0.124, 0.114),
    l(0.86, 0.104, 0.103),
    l(0.936, 0.107, 0.109),
    l(1, 0.114, 0.109),
    l(1.048, 0.072, 0.077),
    l(1.058, 0, 0),
  ]
  const arm = sweep(
    m,
    rows,
    (x, y, z, i) => {
      const j = Math.floor(i / n),
        angle = ((i % n) * Math.PI * 2) / n
      const grain = fb(angle * 5, j * 0.37)
      const shade = bell(j - 13, 2.1) + 0.7 * bell(j - 21, 1.56)
      const edge = bell(j - 17, 4.4) * bell(Math.cos(angle + 0.48), 0.39)
      return woad
        .clone()
        .lerp(cobalt, 0.29 + 0.36 * shade + 0.15 * grain)
        .lerp(blue, 0.32 * edge)
        .lerp(gold, 0.09 * bell(y - 9.19, 0.36))
        .multiplyScalar(0.94 + 0.13 * Math.sin(angle) + 0.062 * fb(67 * x + 27 * z, 9 * y - 14 * z))
    },
    n
  )
  fitSpan(arm, principal(), 0, n, 3, 13)
  fitSpan(arm, principal(), 1, n, 13, 23)
  deferSpan(arm, principal(), 0, n, 0, rows.length - 1, 13)
  bind(arm, 17, 18, (_x, _y, _z, i) => smoothstep(Math.floor(i / n), 11, 15))
  // The palm and the victim's thighs share a frame while loaded. Each
  // hooked fingertip turns from its own knuckle when the jaws take over.
  const skin = (x, y, z) =>
    cobalt
      .clone()
      .lerp(woad, 0.54 + 0.18 * fb(21 * x + 5 * z, y * 18))
      .lerp(gold, 0.12 * bell(y + 0.65, 0.094))
  const hand = sweep(
    m,
    [
      [-2.189, -0.678, -0.271, 0, 0],
      [-2.22, -0.662, -0.235, 0.084, 0.092],
      [...localWrist.toArray(), 0.109, 0.119],
      [-2.309, -0.65, -0.116, 0.112, 0.145],
      [-2.405, -0.622, -0.01, 0.108, 0.207],
      [-2.48, -0.609, 0.11, 0.091, 0.232],
      [-2.5, -0.58, 0.21, 0.079, 0.248],
      [-2.506, -0.528, 0.34, 0.091, 0.257],
      [-2.516, -0.49, 0.419, 0.084, 0.268],
      [-2.519, -0.465, 0.479, 0.071, 0.242],
      [-2.519, -0.448, 0.514, 0.054, 0.182],
      [-2.519, -0.44, 0.54, 0.002, 0.002],
    ],
    skin,
    n,
    [1, 0, 0]
  )
  fitSpan(hand, principal(), 5, n, 2, 11)
  const points = hand.attributes.position
  for (let i = 0; i < points.count; i++) {
    const z = points.getZ(i)
    points.setY(i, points.getY(i) + 0.075 * bell(z - 0.376, 0.104) + 0.026 * bell(z + 0.022, 0.09))
  }
  hand.computeVertexNormals()
  bind(hand, 16)
  nativePalm(hand, principal(), n)
  const digit = (rows, k) => {
    const sides = m.world.cpu ? 10 : 16
    const g = sweep(
      m,
      rows,
      (x, y, z, i) => {
        const at = Math.floor(i / sides)
        const nail = smoothstep(at, 4, 7)
        return skin(x, y, z)
          .lerp(dark, 0.87 * nail)
          .lerp(blue, 0.22 * bell(at - 5, 0.7))
          .multiplyScalar(0.97 + 0.11 * Math.sin(104 * y + 42 * z))
      },
      sides,
      [1, 0, 0]
    )
    bind(g, 16, 19 + k, (_x, _y, _z, i) => smoothstep(Math.floor(i / sides), 0, 2))
    nativeDigit(g, principal(), sides, k === 3 ? 0 : k + 1)
  }
  for (const [i, [x, h, dx]] of claws.entries())
    digit(
      [
        [x, -0.5, 0.391, 0.045],
        [x, -0.444, 0.49, 0.069],
        [x + 0.012, -0.397, 0.576, 0.056],
        [x + dx * 0.44, -0.307, 0.636, 0.051],
        [x + dx * 0.72, -0.21, 0.645, 0.043],
        [x + dx, -0.118 + h, 0.63, 0.035],
        [x + dx, -0.063 + h, 0.604, 0.03],
        [x + dx - 0.016, 0.003 + h, 0.567, 0.017],
        [x + dx - 0.052, 0.044 + h, 0.508, 0],
      ],
      i
    )
  digit(
    [
      [-2.332, -0.666, -0.112, 0.046],
      [-2.399, -0.602, -0.148, 0.08],
      [...thumb, 0.067],
      [-2.423, -0.436, -0.251, 0.059],
      [-2.456, -0.296, -0.276, 0.049],
      [-2.469, -0.2, -0.268, 0.038],
      [-2.49, -0.116, -0.256, 0.027],
      [-2.51, -0.057, -0.19, 0.018],
      [-2.534, -0.013, -0.119, 0],
    ],
    3
  )
}

const origin = new Vector3(),
  to = new Vector3(),
  from = new Vector3(),
  q = new Quaternion()
function segment(out, a, b, c, d) {
  q.setFromUnitVectors(from.subVectors(b, a).normalize(), to.subVectors(d, c).normalize())
  out.makeRotationFromQuaternion(q).setPosition(origin.copy(a).applyQuaternion(q).negate().add(c))
}
const hand = new Vector3(),
  joint = new Vector3()
export function carryArm(b, t) {
  hand.copy(localWrist).applyMatrix4(b[16])
  bend(joint, hand)
  segment(b[17], shoulder, elbow, shoulder, joint)
  segment(b[18], elbow, wrist, joint, hand)
  const spread = pulse(t, 5.08, 5.7, catches[0], 11.58) + pulse(t, 13.014, 13.63, catches[1], 23.76)
  for (let i = 0; i < knuckles.length; i++) pivot(b[19 + i], b[16], knuckles[i], 0.81 * spread, 0, 0)
  pivot(b[22], b[16], thumb, -0.86 * spread, 0, 0)
}
