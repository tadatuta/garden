import { Group, Matrix4, Sphere, Vector3 } from 'three'
import { color, TAU } from '../paint.js'
import { expression } from './acting.js'
import { Model } from './art.js'
import { terrainY } from './grove.js'
import { individuality } from './individuality.js'
import { palmTarget } from './lawnSupports.js'
import { height } from './map.js'
import { person } from './people.js'
import { blink, pivot, pulse, random } from './rig.js'
import { rings, sweep } from './sculpt.js'
import { supportedPose } from './supportedPose.js'

const x = 1.85,
  z = 37.36,
  scale = 2.61,
  period = 12.4
const stem = 0x636029
const shadowBlue = color(0x122c36)
const petalBlue = color(0x345e77)
const v = (x, y, z) => new Vector3(x, y, z)
const from = (p) => new Vector3(...p)

function frame(origin, direction, cross) {
  const y = direction.clone().normalize()
  const z = new Vector3().crossVectors(cross, y).normalize()
  const x = new Vector3().crossVectors(y, z)
  return new Matrix4().makeBasis(x, y, z).setPosition(origin)
}

function segment(start, end, cross) {
  return frame(start, end.clone().sub(start), cross)
}

function chain(start, end, pole, upper, lower) {
  const aim = end.clone().sub(start)
  const span = aim.length()
  aim.divideScalar(span)
  const reach = (upper ** 2 - lower ** 2 + span ** 2) / (2 * span)
  const sideways = pole.clone().addScaledVector(aim, -pole.dot(aim)).normalize()
  return start
    .clone()
    .addScaledVector(aim, reach)
    .addScaledVector(sideways, Math.sqrt(upper ** 2 - reach ** 2))
}

function berry(w) {
  const m = new Model(w, 922, 837, 'Янтарно-розовое соплодие над пятками')
  const ochre = color(0xc88452),
    dusk = color(0x79514b),
    blush = color(0xcb8b7e)
  const sides = w.cpu ? 40 : 64
  rings(
    m,
    29,
    sides,
    (j, a) => {
      const t = (Math.PI * j) / 28
      const ripple = 1 + 0.027 * Math.sin(7 * a + 4 * t) + 0.019 * Math.sin(11 * a - t)
      return [
        Math.sin(t) * Math.cos(a) * 0.53 * ripple,
        0.49 * Math.cos(t),
        0.43 * Math.sin(t) * Math.sin(a) * ripple,
      ]
    },
    (x, y, z) => dusk.clone().lerp(ochre, 0.43 + 0.32 * y + 0.19 * z)
  )
  // Irregular cell borders carry the dark drawing around the far side.
  for (const [row, n] of [
    [0, 5],
    [1, 8],
    [2, 10],
    [3, 9],
  ]) {
    const t = 0.52 + row * 0.528
    for (let j = 0; j < n; j++) {
      const key = 63 * row + j
      const a = (TAU * (j + 0.39 * (row % 2))) / n + 0.11 * (random(key, 12) - 0.5)
      const b = t + 0.09 * (random(key, 13) - 0.5)
      const centre = [
        0.51 * Math.sin(b) * Math.cos(a),
        0.469 * Math.cos(b),
        0.416 * Math.sin(b) * Math.sin(a),
      ]
      const axis = new Vector3(...centre).normalize()
      const tangent = v(-Math.sin(a), 0, Math.cos(a))
      const e = m.oval(
        [0, 0, 0],
        [0.152, 0.121, 0.064],
        (u, h, q) =>
          ochre
            .clone()
            .lerp(blush, 0.31 + 0.38 * random(key, 15) + h)
            .lerp(dusk, Math.max(0, (0.03 - q) * 11)),
        [],
        w.cpu ? 8 : 12
      )
      e.applyMatrix4(
        new Matrix4()
          .makeBasis(tangent, axis.clone().cross(tangent).normalize(), axis)
          .setPosition(...centre)
      )
    }
  }
  for (let j = 0; j < 6; j++) {
    const a = (j * TAU) / 6
    const lobe = (r, y) => [r * Math.sin(a), y, r * Math.cos(a)]
    sweep(
      m,
      [
        [...lobe(0.035, 0.51), 0.008, 0.009],
        [...lobe(0.144, 0.5), 0.108, 0.044],
        [...lobe(0.253, 0.467), 0.115, 0.054],
        [...lobe(0.344, 0.374), 0.078, 0.04],
        [...lobe(0.382, 0.32), 0.005, 0.006],
      ],
      (x, y, z) => shadowBlue.clone().lerp(petalBlue, 1.12 * y - 0.23),
      10,
      [0, 1, 0]
    )
  }
  m.curl(
    [
      [0.027, 0.44, -0.03],
      [0.036, 0.57, -0.019],
      [0.084, 0.68, -0.085],
    ],
    [0.036, 0.025, 0.016],
    stem,
    8,
    7
  )
  return m.place(1, 0, 0, 0)
}

function bell(m, at, width, length, tilt, phase) {
  const n = m.world.cpu ? 30 : 50
  const profile = [
    [0.004, 0],
    [0.1, 0.02],
    [0.27, 0.12],
    [0.38, 0.28],
    [0.47, 0.48],
    [0.64, 0.72],
    [0.87, 0.87],
    [1, 0.93],
    [0.94, 0.96],
    [0.76, 0.83],
    [0.53, 0.67],
    [0.36, 0.48],
    [0.29, 0.25],
    [0.004, 0.09],
  ]
  rings(
    m,
    profile.length,
    n,
    (j, a) => {
      const [r, t] = profile[j]
      const lobe = Math.cos(5 * a + phase)
      const flare = t ** 3 * (0.11 * lobe + 0.035 * Math.cos(10 * a + 1.7))
      return [
        at[0] + tilt * t + width * (r + flare) * Math.cos(a),
        at[1] - length * (t + 0.14 * lobe * t ** 4),
        at[2] + width * (r + flare) * Math.sin(a),
      ]
    },
    (_x, _y, _z, i) => {
      const j = Math.floor(i / n),
        a = ((i % n) * TAU) / n
      const rib = 0.24 * Math.cos(5 * a + phase)
      return shadowBlue.clone().lerp(petalBlue, (j < 8 ? 0.58 : 0.23) + rib + 0.1 * Math.cos(a * 13 + j))
    }
  )
  m.oval(at, [0.28 * width, 0.14 * length, 0.28 * width], 0x3f5130, [], 8)
}

function flowers(w, kind) {
  const m = new Model(
    w,
    925,
    857,
    ['Синий колокольчик с соплодия', 'Синий бутон и чашечка', 'Свисающие колокольчики на теле'][kind]
  )
  const heads = [
    [[0.47, -0.37, 0.095, 0.232, 0.47, 0.025]],
    [
      [0.21, 0.028, 0.12, 0.095, 0.25, 0.085],
      [-0.045, -0.13, 0.15, 0.102, 0.165, -0.06],
    ],
    [
      [-0.15, -0.145, 0.29, 0.15, 0.31, -0.11],
      [0.085, -0.182, 0.32, 0.173, 0.38, 0.016],
      [0.25, -0.23, 0.27, 0.146, 0.3, 0.105],
    ],
  ][kind]
  for (const [i, [x, y, z, width, length, tilt]] of heads.entries()) {
    m.curl(
      [
        [0, 0, 0],
        [0.57 * x, y + 0.14, z * 0.48],
        [x - 0.05, y + 0.075, z * 0.92],
        [x, y, z],
      ],
      [0.021, 0.016, 0.012, 0.01],
      kind === 2 ? 0x355f5f : stem,
      14,
      7
    )
    bell(m, [x, y, z], width, length, tilt, i * 1.1)
  }
  if (kind === 1) {
    for (const d of [-1, 1]) {
      sweep(
        m,
        [
          [0, 0, 0.036, 0.02],
          [0.055 * d, -0.095, 0.123, 0.071, 0.025],
          [0.15 * d, -0.154, 0.169, 0.049, 0.024],
          [0.21 * d, -0.07, 0.16, 0.004],
        ],
        0x465028,
        9
      )
    }
  }
  return m.place(1, 0, 0, 0)
}

function mouthFlower(w) {
  const m = new Model(w, 924, 903, 'Розовые лопасти у лица и загнутый стебель')
  m.curl(
    [
      [0, 0, 0],
      [0.026, -0.15, 0.104],
      [0.09, -0.26, 0.115],
      [0.21, -0.37, 0.101],
      [0.34, -0.38, 0.065],
    ],
    [0.012, 0.019, 0.022, 0.017, 0.003],
    0x282c23,
    16,
    8
  )
  for (const d of [-1, 1]) {
    for (const y of [-1, 1]) {
      sweep(
        m,
        [
          [0.058, -0.235, 0.117, 0.009],
          [0.058 + 0.049 * d, -0.23 + 0.016 * y, 0.129, 0.035, 0.019],
          [0.058 + 0.09 * d, -0.23 + 0.043 * y, 0.117, 0.039, 0.024],
          [0.058 + 0.123 * d, -0.23 + 0.058 * y, 0.097, 0.024, 0.014],
          [0.058 + 0.155 * d, -0.23 + 0.078 * y, 0.076, 0.005, 0.003],
        ],
        (x, y, z) => color(y > -0.23 ? 0xb17e6f : 0x785b48).multiplyScalar(0.86 + 1.6 * z),
        11
      )
    }
  }
  return m.place(1, 0, 0, 0)
}

export function blueHandstand(w, o) {
  // The raised arms of the standing study give the clavicles an overhead
  // bind pose. Keep the existing actor and its registration in the cast.
  const study = person(
    {
      ...w,
      scene: new Group(),
      poses: new Map(w.poses),
      cast: [],
      forms: [],
      block() {},
    },
    o.actor.u,
    o.actor.v,
    1,
    0,
    'lift',
    1,
    10,
    0,
    0,
    false
  )
  const a = o.actor
  for (const [key, model] of w.poses) if (model === o) w.poses.set(key, o.clone(false))
  o.geometry = study.geometry.clone()
  a.body = { ...study.actor.body, face: { ...study.actor.body.face } }
  o.geometry.sitter = a.body
  a.pose = 'lift'
  individuality(a)
  a.b[27].elements[0] = 0.25
  a.b[30].elements[1] = 0.28
  a.b[30].elements[5] = 0.29
  Object.assign(a.body.face, {
    voice: ['sigh', 5.2, 0.075, period, 0.91],
    breathPeriod: period,
    breathAt: 3.22,
  })
  a.eyesCovered = true
  a.carrier = true
  const { b, body } = a
  const { position, joints, color: pigment } = o.geometry.attributes
  for (let i = 0; i < pigment.count; i++) {
    const id = joints.getX(i)
    const hair = id === 3 && joints.getY(i) === 2
    pigment.setXYZ(
      i,
      (hair ? 1.27 : 1.13) * pigment.getX(i),
      (hair ? 1.31 : 1.21) * pigment.getY(i),
      (hair ? 1.29 : 1.24) * pigment.getZ(i)
    )
  }
  o.name = 'Стойка на руках с синими колокольчиками'
  o.position.set(x, 0, z)
  o.rotation.set(0, 0, 0)
  o.scale.setScalar(scale)
  o.boundingSphere = new Sphere(v(0.08, 1.08, 0.1), 1.19)
  o.updateWorldMatrix(true, false)
  if (w.blocks?.[a.collider]) w.blocks[a.collider] = [x + 0.19, z + 0.17, 0.67]

  const fruit = berry(w)
  const upperBell = flowers(w, 0)
  const sideBell = flowers(w, 1)
  const waistBells = flowers(w, 2)
  const atMouth = mouthFlower(w)
  const terrain = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const local = (x, y, z) => v(x / scale, y / scale, z / scale)
  const inverse = new Matrix4()
  const point = v(0, 0, 0)
  const pelvis = [body.hips, body.pelvis, 0]
  const neck = [body.face.origin[0], body.face.origin[1] - 0.108, body.face.origin[2] - 0.033]
  const top = v(1, 0, 0)
  const down = v(-1, 0, 0)
  const arms = body.arms.map((arm) => makeLimb(arm.id, arm.shoulder, arm.elbow, arm.wrist))
  const legs = body.legs.map((leg) => makeLimb(leg.thigh, leg.hip, leg.knee, leg.ankle))
  const pads = []
  let groundOffset = 0

  function makeLimb(id, start, joint, end) {
    const begin = from(start),
      mid = from(joint),
      tip = from(end)
    return {
      id,
      begin,
      tip,
      upper: begin.distanceTo(mid),
      lower: mid.distanceTo(tip),
      upperBind: segment(begin, mid, top).invert(),
      lowerBind: segment(mid, tip, top).invert(),
    }
  }

  function fitLimb(limb, parent, target, pole) {
    const { id, begin, tip, upper, lower, upperBind, lowerBind } = limb
    const start = begin.clone().applyMatrix4(parent)
    const end = tip.clone().applyMatrix4(target)
    const joint = chain(start, end, pole, upper, lower)
    b[id].copy(segment(start, joint, down)).multiply(upperBind)
    b[id + 1].copy(segment(joint, end, down)).multiply(lowerBind)
    b[id + 2].copy(target)
  }

  function fitGround() {
    o.updateWorldMatrix(true, false)
    inverse.copy(o.matrixWorld).invert()
    groundOffset = terrain(o.position.x + 0.17, o.position.z + 0.1) - height(x + 0.17, z + 0.1)
    for (const [i, arm] of body.arms.entries()) {
      const x = o.position.x + (i ? -0.43 : 0.75)
      const z = o.position.z + (i ? 0.075 : 0.14)
      const y = terrain(x, z)
      const dx = (terrain(x + 0.1, z) - terrain(x - 0.1, z)) / 0.2
      const dz = (terrain(x, z + 0.1) - terrain(x, z - 0.1)) / 0.2
      const palm = palmTarget(
        arm,
        -0.07,
        point
          .set(x, y + 0.069, z)
          .applyMatrix4(inverse)
          .toArray(),
        [i ? -0.52 : 0.52, dx * (i ? -0.52 : 0.52) + 0.85 * dz, 0.85],
        [dx, -1, dz]
      )
      let gap = Infinity
      for (let j = 0; j < position.count; j++) {
        if (joints.getX(j) !== arm.id + 2) continue
        point.fromBufferAttribute(position, j).applyMatrix4(palm).applyMatrix4(o.matrixWorld)
        gap = Math.min(gap, point.y - terrain(point.x, point.z))
      }
      palm.elements[13] += (0.003 - gap) / scale
      pads[i] = palm
    }
    fit(a, 0)
    follow(0)
  }

  function fit(actor, t) {
    const time = t % period
    const balance = pulse(time, 1.06, 2.14, 3.01, 4.97) - 0.72 * pulse(time, 6.38, 7.61, 8.81, 10.25)
    const breath = Math.sin((2 * TAU * t) / period)
    const shift = local(
      0.09 + 0.031 * balance,
      3.48 + groundOffset + 0.012 * breath,
      -0.04 + 0.029 * balance
    )
    const invert = new Matrix4().makeRotationZ(Math.PI - 0.066 + 0.018 * balance)
    invert.setPosition(point.fromArray(pelvis).applyMatrix4(invert).negate().add(shift))
    b[1].copy(invert)
    pivot(
      b[2],
      b[1],
      pelvis,
      0.075 + 0.013 * breath,
      -0.095 + 0.022 * balance,
      -0.012,
      0,
      0.005 * breath,
      0.006 * breath
    )
    const { face } = body
    pivot(
      b[3],
      b[2],
      neck,
      -0.28 - face.angles[0] + 0.022 * balance,
      0.085 - face.angles[1] - 0.037 * balance,
      -0.06
    )
    expression(b, face, blink(t, actor.id), -0.13 + 0.12 * balance, -0.21, -0.11, 0, 0.036, 0.07)
    b[31].elements[7] = 0.65 * breath
    for (const [i, arm] of arms.entries()) {
      fitLimb(arm, b[2], pads[i], v(i ? -0.14 : 0.26, 0, -0.97))
      b[body.arms[i].finger].copy(pads[i])
    }
    for (const [i, leg] of legs.entries()) {
      const ankle = local(
        i ? -0.023 : 0.4,
        4.92 + groundOffset + (i ? 0.0105 : -0.0135) + 0.022 * balance,
        (i ? -0.27 : -0.56) + 0.019 * breath
      )
      const foot = frame(ankle, v(i ? -0.15 : 0.13, -0.97, -0.36), v(-1, i ? 0.15 : -0.18, 0))
      foot.multiply(new Matrix4().makeTranslation(-leg.tip.x, -leg.tip.y, -leg.tip.z))
      fitLimb(leg, b[1], foot, v(i ? -0.16 : 0.045, i ? 0.02 : -0.17, 0.98))
    }
  }

  const faceMark = v(0.014, -0.495, 0.755).multiplyScalar(body.face.h).applyMatrix4(body.face.frame)
  function follow(t) {
    fruit.position.copy(legs[0].tip).applyMatrix4(b[legs[0].id + 2])
    fruit.position.lerp(point.copy(legs[1].tip).applyMatrix4(b[legs[1].id + 2]), 0.5)
    // Balance the lower rind on the two unequal heel pads. The foot
    // frames are rigid, so one offset in world units follows both heels
    // throughout the sway, including the small roll of the fruit.
    o.localToWorld(fruit.position).add(v(0.061, 0.6687, -0.04))
    fruit.rotation.z = 0.009 * Math.sin((TAU * t) / period)
    upperBell.position.copy(fruit.position).add(v(0.41, -0.253, 0.036))
    upperBell.rotation.z = 0.069 * Math.sin((TAU * t) / period - 0.28)
    sideBell.position.copy(o.localToWorld(point.set(-0.193, 0.92, 0.12).applyMatrix4(b[1])))
    waistBells.position.copy(o.localToWorld(point.set(-0.075, 1.045, 0.12).applyMatrix4(b[2])))
    waistBells.rotation.z = 0.052 * Math.sin((TAU * t) / period - 0.78)
    atMouth.position.copy(o.localToWorld(point.copy(faceMark).applyMatrix4(b[3])))
    atMouth.rotation.z = 0.03 * Math.sin((TAU * t) / period - 0.44)
  }

  a.update = () => {}
  a.fitGround = fitGround
  fitGround()
  supportedPose(w, a, fit)
  w.afterHands.push((t) => {
    if (a.last === t) follow(t)
  })
  return fruit
}
