// Left of the pair at the ladder, x 30960–31000, y 3540–3650.
// The temple, shoulder and long hanging arm catch the light. The other
// hand disappears in shadow. Its turn and the stagger of the feet are inferred.
import { BufferAttribute, MathUtils } from 'three'
import { color, fb, TAU } from '../../paint.js'
import { expression } from '../acting.js'
import { skinCage } from '../anatomy.js'
import { Model } from '../art.js'
import { cueOffset } from '../events.js'
import { foot, hand } from '../extremities.js'
import { modelJoint, modelTrunk } from '../figurePlanes.js'
import { assign, attach, bind, chain, pivot, pulse } from '../rig.js'
import { blend, rings, sweep } from '../sculpt.js'
import { sitter } from '../sitter.js'
import { torsoStudy } from '../torso.js'

const { smoothstep } = MathUtils
const { cos, sin } = Math
const skin = 0xb99971
const hips = [0, 0.89, 0]
const neck = [0.029, 1.5, 0.058]
const sigh = [19, 6.36]
const arms = [
  {
    id: 13,
    d: -1,
    shoulder: [-0.191, 1.351, 0.064],
    elbow: [-0.251, 1.046, -0.011],
    wrist: [-0.271, 0.778, 0.035],
  },
  {
    id: 16,
    d: 1,
    shoulder: [0.212, 1.383, -0.019],
    elbow: [0.251, 1.088, -0.104],
    wrist: [0.253, 0.987, 0.134],
  },
]

function trunk(m) {
  const rows = [
    [0.89, 0.16, 0.134],
    [0.939, 0.164, 0.132],
    [0.988, 0.15, 0.116],
    [1.035, 0.13, 0.104],
    [1.096, 0.128, 0.104],
    [1.146, 0.139, 0.109],
    [1.201, 0.151, 0.114],
    [1.253, 0.159, 0.116],
    [1.305, 0.168, 0.112],
    [1.337, 0.176, 0.106],
    [1.373, 0.181, 0.099],
    [1.403, 0.163, 0.091],
    [1.428, 0.13, 0.077],
    [1.45, 0.089, 0.065],
    [1.475, 0.061, 0.059],
    [1.517, 0.054, 0.054],
    [1.581, 0.048, 0.045],
  ]
  const g = rings(
    m,
    rows.length,
    24,
    (i, a) => {
      const [y, width, depth] = rows[i]
      const x = width * sin(a),
        z = depth * cos(a)
      const turn = smoothstep(y, 0.89, 1.37)
      const reach = smoothstep(y, 1.22, 1.57)
      const yaw = m.body.yaw * turn
      return [
        x * cos(yaw) + z * sin(yaw) + 0.037 * reach,
        y + x * m.body.dip * turn,
        z * cos(yaw) - x * sin(yaw) + 0.083 * reach - 0.021 * sin(3.2 * turn),
      ]
    },
    skin
  )
  modelTrunk(g, 24, { hip: 1, chest: 9, reach: 0.07, strength: 0.71 })
  chain(g, 24, [1, 2, 3], [0.08, 0.76, 1])
  return g
}

// The right hand hangs beside the thigh. The far forearm bends back
// into the light, leaving the first few fingertips visible in profile.
function limb(m, a, b, c, leg, d, id) {
  const upper = (t, r, h) => [...blend(a, b, t), r, h]
  const lower = (t, r, h) => [...blend(b, c, t), r, h]
  const rows = leg
    ? [
        upper(0.12, 0.077, 0.102),
        upper(0.24, 0.079, 0.099),
        upper(0.39, 0.074, 0.087),
        upper(0.57, 0.065, 0.076),
        upper(0.76, 0.054, 0.066),
        upper(0.91, 0.049, 0.056),
        upper(1, 0.05, 0.053),
        lower(0.11, 0.044, 0.049),
        lower(0.25, 0.049, 0.06),
        lower(0.4, 0.052, 0.062),
        lower(0.61, 0.041, 0.046),
        lower(0.8, 0.031, 0.035),
        lower(0.927, 0.032, 0.033),
      ]
    : [
        upper(0.068, 0.059, 0.062),
        upper(0.19, 0.058, 0.06),
        upper(0.37, 0.052, 0.053),
        upper(0.54, 0.047, 0.05),
        upper(0.75, 0.04, 0.044),
        upper(0.89, 0.037, 0.039),
        upper(1, 0.035, 0.036),
        lower(0.13, 0.038, 0.037),
        lower(0.26, 0.041, 0.04),
        lower(0.46, 0.036, 0.038),
        lower(0.69, 0.026, 0.031),
        lower(0.9, 0.022, 0.026),
        lower(1.02, 0.019, 0.021),
      ]
  const n = m.world.cpu ? 14 : 22
  const g = modelJoint(sweep(m, rows, skin, n), n, 6, leg)
  const start = m.shapes.length
  if (leg) {
    bind(g, 1)
    foot(m, c, false, d, skin)
    assign(m, start, 1)
    const curve = [
      [0, 0.853, 0.114],
      [0, 0.815, 0.084],
      [0, 0.79, 0.037],
      [0, 0.789, -0.038],
      [0, 0.809, -0.097],
      [0, 0.849, -0.123],
    ]
    return { g, n, cut: 0, side: d, curve, foot: m.shapes[start] }
  }
  chain(g, n, [2, id, id + 1, id + 2], [-0.1, 0.3, 0.7, 1])
  hand(m, b, c, d, skin, false, d < 0 ? 0.36 : 0.53, d < 0 ? -0.09 : 0.48)
  assign(m, start, id + 2)
  return { g, n, cut: 0, port: d < 0 ? 0 : 1 }
}

const black = color(0x090c0c)
const yellow = color(0xb8a672)
// Cool the lower half almost to black. Keep the pale broken edge
// running from the near shoulder down the arm to the knuckles.
function halfLight(g) {
  const { position: p, normal: n, color: c } = g.attributes
  const art = new BufferAttribute(new Float32Array(3 * p.count), 3)
  const dye = color(0)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      y = p.getY(i),
      z = p.getZ(i)
    const u = x + 0.63 * z
    const dry = fb(51 * u + 9 * y, 14 * y - 16 * z)
    const plane = Math.max(0, 0.43 * n.getX(i) + 0.74 * n.getY(i) + 0.48 * n.getZ(i))
    const arm = smoothstep(-x, 0.166, 0.244) * smoothstep(y, 0.56, 0.68)
    const high = smoothstep(y, 1.04, 1.4)
    const value = (0.056 + 0.084 * high + 0.094 * arm) * (1 + 0.19 * dry + 0.56 * plane)
    dye
      .fromBufferAttribute(c, i)
      .lerp(black, 1 - value)
      .lerp(yellow, (0.034 + 0.057 * high + 0.044 * arm) * plane ** 4 * (1 + 0.4 * dry))
      .multiplyScalar(0.59 + 0.41 * smoothstep(y, 0, 0.35))
    c.setXYZ(i, dye.r, dye.g, dye.b)
    art.setXYZ(i, u, y, -0.28)
  }
  g.setAttribute('art', art)
}

function hesitate({ b, face }, time) {
  const t = cueOffset(time, sigh, sigh[1])
  // The eyes follow the neighbour's reach at 4.49. Keep the chin up
  // for another beat before the shoulders and hanging hand yield.
  const look = pulse(t, -2.64, -2.04, -0.68, 0.28)
  const wait = pulse(t, -2.42, -1.68, -0.37, 0.73)
  const release = pulse(t, -0.19, 0.68, 1.32, 3.51)
  const above = pulse(t, 5.03, 6.79, 7.6, 9.87)
  const rise = 0.5 - 0.5 * cos((TAU * 4 * (t + sigh[1])) / sigh[0])
  pivot(
    b[2],
    b[1],
    hips,
    0.043 * release - 0.023 * above,
    0.061 * wait,
    0.024 * release - 0.015 * wait,
    0,
    0.005 * rise - 0.009 * release
  )
  pivot(
    b[3],
    b[2],
    neck,
    0.16 * release - 0.22 * above,
    0.27 * wait + 0.09 * above,
    -0.052 * wait + 0.033 * release
  )
  const blink =
    pulse(t, -4.21, -4.12, -4.07, -3.94) + pulse(t, 0.1, 0.21, 0.31, 0.53) + pulse(t, 8.86, 8.94, 9, 9.21)
  const lips = pulse(t, -0.14, 0.14, 0.52, 1.56)
  expression(
    b,
    face,
    blink,
    0.19 + 0.5 * look,
    -0.13 - 0.46 * look + 0.69 * above,
    0.26 * wait - 0.18 * release,
    -0.16,
    0.035 + 0.42 * lips,
    0.17 * release
  )
  for (const { id, d, shoulder, elbow, wrist } of arms) {
    pivot(b[id], b[2], shoulder, 0.027 * release - 0.035 * wait, 0, d * (0.017 * rise + 0.04 * wait))
    pivot(b[id + 1], b[id], elbow, (d < 0 ? -0.048 : -0.14) * wait + 0.074 * release, d * 0.072 * above)
    pivot(b[id + 2], b[id + 1], wrist, -0.07 * release, 0.11 * wait, d * 0.064 * release)
  }
}

export function ladderShadow(w, gable, origin, b) {
  const u = 1425,
    v = 165
  const m = new Model(w, u, v, 'В тени слева от лестницы')
  m.body = { pose: 'stand', arms, pelvis: hips[1], theta: 0, hips: 0, dip: 0.118, yaw: 0.19 }
  const torso = trunk(m)
  const limbs = [
    limb(m, [-0.081, 0.885, 0], [-0.113, 0.473, 0.031], [-0.119, 0.079, -0.098], true, -1),
    limb(m, [0.081, 0.895, 0], [0.116, 0.486, 0.093], [0.123, 0.079, 0.02], true, 1),
    ...arms.map(({ shoulder, elbow, wrist, d, id }) => limb(m, shoulder, elbow, wrist, false, d, id)),
  ]
  const study = torsoStudy(m.body, 5, w.cpu, true)
  const body = skinCage(
    m,
    torso,
    24,
    0,
    16,
    [
      [15, 7, 6, 5],
      [3, 7, 6, 5],
    ],
    limbs,
    (p, c, j) => {
      if (p.y < 0.08) p.y = Math.max(0, p.y - 0.002 * (1 - smoothstep(p.y, 0.01, 0.08)))
      else study.model(p, c, j)
    },
    study.sharpen
  )
  study.finish(body)
  sitter(
    m,
    [0.055, 1.603, 0.097],
    5,
    [-0.054, 0.64, 0.12],
    { skin, wig: 0x514635, length: 0.34, size: 0.119, sitter: true },
    { tension: 0.67, lean: 0.2, flush: 0.21 }
  )
  for (const g of m.shapes) halfLight(g)
  const o = m.place(0.255 * b, gable.rotation.y + 0.48, 0, 0)
  o.position.copy(origin).applyQuaternion(gable.quaternion).add(gable.position)
  o.material = w.flesh
  o.actor = attach(w, o, hesitate, { key: 'ladder-shadow', face: m.faces[0], u, v })
  return o.actor
}
