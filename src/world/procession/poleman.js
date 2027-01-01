import { nativeHead } from '../nativeHead.js'
import { nativeSpan, tubeDigit } from '../nativeSpan.js'
import { nativePad } from '../nativeHand.js'
import { supporting } from '../cast.js'
import { modelTrunk } from '../figurePlanes.js'
import { Group, Object3D, Quaternion, Vector3 } from 'three'
import { TAU, clamp, color } from '../../paint.js'
import { Model } from '../art.js'
import { mount } from '../chorus.js'
import { pulse } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

const up = new Vector3(0, 1, 0)
const profileAxis = new Vector3(0, 0, 1)
const cycle = 21.8
const seat = [0.02, 0.76, 0]
const shaftBase = [-0.094, 0.849, 0.227]
const shaftTip = [-1.24, 2.64, 0.142]

const hide = (x, y, z) => {
  const glaze = clamp(0.33 + 0.18 * Math.sin(16 * y - 5 * x + 8 * z) + 0.18 * Math.cos(23 * z - 9 * x))
  const flecks = Math.sin(83 * x - 39 * y + 55 * z) * Math.cos(111 * y + 77 * x)
  return color(0x211c19)
    .lerp(color(0x454a3f), glaze)
    .multiplyScalar(0.89 + 0.14 * flecks)
}
const horn = (x, y, z) =>
  color(0x211c17).lerp(color(0x4c4233), 0.18 + 0.15 * Math.sin(87 * y + 12 * x + 8 * z))
const wood = (x, y, z) =>
  color(0x2a231a).lerp(color(0x4b3c2a), 0.37 + 0.23 * Math.sin(541 * x + 10 * y + 238 * z))

function trunk(m, sides) {
  // Side contours follow the short waist and the rounded back in the crop.
  const outline = [
    [0.76, 0.014, 0.026, 0.008],
    [0.782, -0.004, 0.223, 0.111],
    [0.813, -0.009, 0.289, 0.133],
    [0.859, 0.018, 0.312, 0.137],
    [0.907, 0.064, 0.323, 0.123],
    [0.958, 0.083, 0.314, 0.111],
    [1.014, 0.079, 0.318, 0.115],
    [1.075, 0.066, 0.335, 0.132],
    [1.137, 0.044, 0.331, 0.144],
    [1.195, 0.029, 0.306, 0.151],
    [1.245, 0.006, 0.267, 0.144],
    [1.286, -0.012, 0.214, 0.117],
    [1.322, 0.008, 0.147, 0.077],
    [1.338, 0.047, 0.087, 0.018],
    [1.338, 0.067, 0.068, 0.001],
  ]
  const torso = rings(
    m,
    outline.length,
    sides,
    (j, a) => {
      const [y, left, right, depth] = outline[j]
      const c = Math.cos(a),
        s = Math.sin(a)
      const shoulderBlade = Math.exp(-(((y - 1.213) / 0.114) ** 2 + ((c - 0.56) / 0.35) ** 2))
      const waist = Math.exp(-(((y - 0.936) / 0.091) ** 2))
      const glute = Math.exp(-(((y - 0.835) / 0.074) ** 2 + ((c - 0.66) / 0.29) ** 2))
      const groove = Math.exp(-((s / 0.204) ** 2)) * Math.max(0, c)
      const back = (0.016 * shoulderBlade + 0.012 * glute - 0.007 * groove) * Math.abs(s)
      const x = (left + right) / 2 + ((right - left) * c) / 2 + back
      return [
        x - seat[0],
        y - seat[1],
        -s * (depth + 0.007 * shoulderBlade + 0.009 * glute - 0.008 * waist),
      ]
    },
    hide
  )
  modelTrunk(torso, sides, {
    hip: 2.4,
    chest: 8.8,
    reach: 0.134,
    support: -1,
    strength: 0.63,
    front: Math.PI,
  })
}

function legs(m, sides) {
  // The painting loses both shins against the animal. Continue the visible
  // hip to an astride seat, sinking the heels outside the mount's flanks.
  for (const side of [-1, 1]) {
    const p = (x, y, z, r, d) => [x + (side < 0 ? 0.047 : 0), y, side * z, r, d]
    sweep(
      m,
      [
        p(0.115, 0.848, 0.092, 0.027, 0.032),
        p(0.073, 0.811, 0.134, 0.065, 0.056),
        p(0.014, 0.779, 0.179, 0.065, 0.048),
        p(-0.051, 0.724, 0.229, 0.055, 0.041),
        p(-0.111, 0.66, 0.255, 0.044, 0.041),
        p(-0.141, 0.615, 0.271, 0.044, 0.038),
        p(-0.133, 0.573, 0.275, 0.037, 0.033),
        p(-0.121, 0.527, 0.278, 0.039, 0.035),
        p(-0.129, 0.461, 0.276, 0.035, 0.031),
        p(-0.152, 0.421, 0.277, 0.025, 0.025),
        p(-0.176, 0.398, 0.282, 0.028, 0.031),
        p(-0.218, 0.392, 0.294, 0.022, 0.043),
        p(-0.268, 0.392, 0.306, 0.019, 0.037),
        p(-0.297, 0.396, 0.312, 0.011, 0.022),
        p(-0.309, 0.397, 0.314, 0.001, 0.002),
      ],
      hide,
      sides
    )
    nativeSpan(m.shapes.at(-1), supporting(), 2, sides, 0, 9, 5)
  }
}

function likeness(m, sides) {
  // The short, downturned profile is visible. The far cheek and the small
  // folds around the eye sockets continue the same planes in depth.
  sweep(
    m,
    [
      [0.097, -0.067, 0, 0.055, 0.066],
      [0.058, -0.032, 0, 0.057, 0.061],
      [0.024, 0.008, 0, 0.067, 0.063],
      [-0.015, 0.006, 0.001, 0.086, 0.066],
      [-0.049, -0.014, 0.004, 0.077, 0.057],
      [-0.077, -0.035, 0.004, 0.063, 0.041],
      [-0.092, -0.058, 0.004, 0.036, 0.029],
      [-0.103, -0.066, 0.002, 0.016, 0.017],
      [-0.111, -0.064, 0.002, 0.001, 0.001],
    ],
    hide,
    sides
  )
  nativeHead(m.shapes.at(-1), supporting(), [0, 0, 0], -1)
  for (const d of [-1, 1]) {
    m.oval([-0.066, -0.015, d * 0.049], [0.026, 0.017, 0.012], 0x151614, [0, d * 0.37, -0.21], 16)
    m.oval([-0.069, -0.018, d * 0.057], [0.012, 0.006, 0.005], 0x5f5445, [0, d * 0.44, -0.28], 14)
    m.oval([-0.075, -0.017, d * 0.061], [0.004, 0.006, 0.003], 0x100f0d, [], 10)
    m.curl(
      [
        [-0.093, -0.008, d * 0.045],
        [-0.069, 0.005, d * 0.058],
        [-0.041, 0.006, d * 0.062],
      ],
      [0.001, 0.007, 0.003],
      hide,
      11,
      7
    )
    m.curl(
      [
        [-0.103, -0.07, d * 0.016],
        [-0.084, -0.061, d * 0.035],
        [-0.061, -0.055, d * 0.046],
      ],
      [0.001, 0.004, 0.001],
      0x13100f,
      12,
      7
    )
  }
  // The near point broadens into the brow. The second remains a fine hook
  // with a dark terminal at the position visible beside it in the painting.
  sweep(
    m,
    [
      [-0.017, 0.06, 0.031, 0.028],
      [-0.026, 0.103, 0.039, 0.025, 0.02],
      [-0.018, 0.147, 0.044, 0.017, 0.013],
      [-0.001, 0.192, 0.041, 0.012, 0.009],
      [0.019, 0.23, 0.033, 0.006],
      [0.029, 0.261, 0.025, 0.001],
    ],
    horn,
    sides
  )
  sweep(
    m,
    [
      [0.043, 0.048, -0.042, 0.02],
      [0.038, 0.099, -0.051, 0.013],
      [0.053, 0.15, -0.058, 0.009],
      [0.073, 0.193, -0.064, 0.007],
      [0.1, 0.231, -0.063, 0.005],
      [0.134, 0.258, -0.06, 0.0035],
    ],
    horn,
    sides
  )
  m.oval([0.134, 0.258, -0.06], [0.014, 0.009, 0.008], horn, [0, 0, 0.4], 11)
}

function grip(m, side, wrist) {
  const p = (x, y, z) => [x, y, z * side]
  m.oval(p(0.008, 0, 0.031), [0.027, 0.042, 0.016], hide, [0, 0.18 * side, -0.23], 19)
  nativePad(m.shapes.at(-1), supporting())
  m.curl([wrist, p(0.033, 0.004, 0.04), p(0.011, -0.003, 0.032)], [0.018, 0.02, 0.022], hide, 12, 9)
  for (let i = 0; i < 4; i++) {
    const y = 0.024 - i * 0.018
    const r = 0.0092 - i * 0.0008
    m.curl(
      [
        p(0.005, y, 0.035),
        p(-0.019, y + 0.003, 0.026),
        p(-0.027, y + 0.002, 0.003),
        p(-0.02, y, -0.017),
        p(0.001, y, -0.021),
        p(0.01, y + 0.001, -0.016),
      ],
      [r, r, r * 0.87, r * 0.75, r * 0.65, 0.002],
      hide,
      17,
      8
    )
    tubeDigit(m.shapes.at(-1), supporting(), i + 1)
  }
  m.curl(
    [
      p(0.027, -0.013, 0.037),
      p(0.034, 0.012, 0.023),
      p(0.025, 0.03, 0.006),
      p(0.018, 0.031, -0.012),
      p(0.001, 0.023, -0.024),
    ],
    [0.014, 0.013, 0.011, 0.009, 0.002],
    hide,
    16,
    9
  )
  tubeDigit(m.shapes.at(-1), supporting(), 0)
}

function brace(part, root, trunk, hand, shoulder, elbow, wrist, side, sides) {
  const top = new Vector3(...shoulder).sub(new Vector3(...seat))
  const hinge = new Vector3(...elbow)
  const end = new Vector3(...wrist)
  root.updateMatrixWorld(true)
  root.worldToLocal(hand.localToWorld(end))
  const a = hinge.distanceTo(new Vector3(...shoulder))
  const b = hinge.distanceTo(end)
  const bone = (name, length, rows, parent) => {
    const m = part(name)
    sweep(
      m,
      rows.map(([t, r, d, z = 0]) => [0, t * length, z, r, d]),
      hide,
      sides
    )
    nativeSpan(m.shapes[0], supporting(), parent === root ? 7 : 8, sides)
    return mount(m, parent, [0, 0, 0])
  }
  const upper = bone(
    'Плечо всадника',
    a,
    [
      [-0.209, 0.002, 0.003],
      [-0.157, 0.034, 0.031],
      [-0.076, 0.044, 0.037],
      [0.03, 0.052, 0.045],
      [0.21, 0.054, 0.046, side * 0.005],
      [0.45, 0.046, 0.037, side * 0.004],
      [0.68, 0.037, 0.031],
      [0.89, 0.031, 0.027],
      [1, 0.03, 0.026],
      [1.08, 0.023, 0.021],
      [1.16, 0.001, 0.001],
    ],
    root
  )
  const lower = bone(
    'Предплечье всадника',
    b,
    [
      [-0.09, 0.002, 0.002],
      [-0.035, 0.023, 0.021],
      [0.08, 0.031, 0.026],
      [0.25, 0.039, 0.028],
      [0.49, 0.032, 0.025],
      [0.75, 0.024, 0.021],
      [0.97, 0.019, 0.017],
      [1.04, 0.014, 0.014],
    ],
    upper
  )
  lower.position.y = a
  const start = new Vector3(),
    direction = new Vector3(),
    bend = new Vector3(),
    joint = new Vector3()
  const forearm = new Quaternion()
  return () => {
    start.copy(top).applyMatrix4(trunk.matrix)
    end
      .set(...wrist)
      .applyMatrix4(hand.matrix)
      .applyMatrix4(hand.parent.matrix)
    direction.subVectors(end, start)
    const distance = direction.length()
    direction.divideScalar(distance)
    bend.subVectors(hinge, start).addScaledVector(direction, -bend.dot(direction)).normalize()
    const reach = (a * a - b * b + distance * distance) / (2 * distance)
    joint
      .copy(start)
      .addScaledVector(direction, reach)
      .addScaledVector(bend, Math.sqrt(Math.max(0, a * a - reach * reach)))
    upper.position.copy(start)
    upper.quaternion.setFromUnitVectors(up, direction.subVectors(joint, start).normalize())
    forearm.setFromUnitVectors(up, direction.subVectors(end, joint).normalize())
    lower.quaternion.copy(upper.quaternion).invert().multiply(forearm)
  }
}

export function poleman(w, root) {
  const rider = new Group()
  rider.name = 'Всадник с длинным шестом'
  root.add(rider)
  const part = (name) => new Model(w, 1423, 214, name)
  const sides = w.cpu ? 12 : 22
  const bodyForm = part('Сутулый торс всадника')
  trunk(bodyForm, w.cpu ? 28 : 46)
  const body = mount(bodyForm, rider, seat)
  const legForm = part('Ноги верхом')
  legs(legForm, sides)
  mount(legForm, rider, [0, 0, 0])
  const headForm = part('Голова с двумя остриями')
  likeness(headForm, sides)
  const head = mount(headForm, body, [-0.003 - seat[0], 1.349 - seat[1], 0.004])
  const mouth = new Object3D()
  mouth.name = 'Дыхание всадника'
  mouth.position.set(-0.103, -0.067, 0.004)
  head.add(mouth)

  const poleVector = new Vector3(...shaftTip).sub(new Vector3(...shaftBase))
  const length = poleVector.length()
  const rest = new Quaternion().setFromUnitVectors(up, poleVector.normalize())
  const poleForm = part('Шест с тёмным диском')
  poleForm.rod([0, -0.061, 0], [0, length, 0], 0.0121, 0.0074, wood, 12)
  poleForm.oval([0, length, 0], [0.069, 0.044, 0.019], horn, [0.05, 0.12, -0.26], 22)
  const pole = mount(poleForm, rider, shaftBase)
  pole.quaternion.copy(rest)
  const contact = (side, offset, shoulder, elbow, wrist) => {
    const form = part(side > 0 ? 'Нижний хват шеста' : 'Верхний хват шеста')
    grip(form, side, wrist)
    const hand = mount(form, pole, [0, offset, 0])
    return { hand, follow: brace(part, rider, body, hand, shoulder, elbow, wrist, side, sides) }
  }
  const lower = contact(1, 0, [0.089, 1.226, 0.115], [0.022, 1.027, 0.177], [0.044, 0.029, 0.052])
  const upper = contact(
    -1,
    0.229,
    [0.068, 1.213, -0.107],
    [-0.091, 1.032, -0.075],
    [0.039, -0.021, -0.052]
  )
  const tip = new Object3D()
  tip.name = 'Диск на конце шеста'
  tip.position.y = length
  pole.add(tip)
  const bearing = new Object3D()
  bearing.name = 'Точка опоры всадника'
  bearing.position.fromArray(seat)
  rider.add(bearing)

  const sway = new Quaternion()
  const move = (time) => {
    const t = time % cycle
    const pull = pulse(t, 4.92, 6.12, 6.68, 8.37)
    const watch = pulse(t, 10.31, 12.67, 13.81, 16.44)
    const yieldGrip = pulse(t, 16.75, 17.78, 18.11, 20.26)
    const air = Math.sin((TAU * t * 4) / cycle)
    body.rotation.set(0.024 * watch - 0.007 * air, 0.045 * watch, -0.035 * pull + 0.016 * yieldGrip)
    head.rotation.set(0.034 * pull, 0.19 * watch - 0.032 * yieldGrip, -0.058 * pull + 0.021 * air)
    pole.position.set(
      shaftBase[0] + 0.025 * pull - 0.011 * yieldGrip,
      shaftBase[1] + 0.031 * pull,
      shaftBase[2] + 0.023 * pull
    )
    sway.setFromAxisAngle(up, -0.039 * pull + 0.042 * yieldGrip)
    pole.quaternion.copy(sway).multiply(rest)
    sway.setFromAxisAngle(profileAxis, -0.037 * pull + 0.018 * yieldGrip)
    pole.quaternion.premultiply(sway)
    body.updateMatrix()
    pole.updateMatrix()
    lower.follow()
    upper.follow()
  }
  move(0)
  w.animate.push(move)
  return { rider, bearing, mouth, lowerGrip: lower.hand, upperGrip: upper.hand, tip }
}
