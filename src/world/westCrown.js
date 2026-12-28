import { MathUtils, Matrix4, Vector3 } from 'three'
import { clamp, color, TAU } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { armRoll, fairShoulders } from './fairShoulders.js'
import { terrainY } from './grove.js'
import { palmTarget } from './lawnSupports.js'
import { height, X, Z } from './map.js'
import { portrait } from './portrait.js'
import { portraitRig, replacePortrait } from './portraitBody.js'
import { pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

const skin = 0xcfbea1
const period = 21.38
const sighAt = 15.83
const rest = new Matrix4()

function crown(model, face) {
  const p = new Vector3()
  const dye = color(0xffffff)
  const amber = color(0x827050)
  const umber = color(0x37291e)
  const rose = color(0xad765c)
  const smooth = MathUtils.smoothstep
  for (const shape of model.shapes) {
    const { position, joints, color: tint } = shape.attributes
    const hair = joints.getX(0) === face.slot && joints.getY(0) === 2
    const features = joints.getX(0) === face.slot && !hair
    if (!hair && !features) continue
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = p
      const front = smooth(z, 0.22, 0.72)
      dye.fromBufferAttribute(tint, i)
      if (hair) {
        // The raised part separates a broad wave over the brow from the
        // narrower lock that follows the farther temple.
        const angle = Math.atan2(x, z + 0.057)
        const brow = front * (1 - smooth(y, 0.56, 1.02))
        const wave = brow * Math.exp(-((angle + 0.28 - 0.59 * (y - 0.45)) ** 2) / 0.07)
        const temple = brow * Math.exp(-((angle - 0.63 + 0.34 * (y - 0.26)) ** 2) / 0.08)
        const part = front * smooth(y, 0.54, 0.9) * Math.exp(-((angle - 0.25) ** 2) / 0.013)
        const sweep = 0.5 + 0.5 * Math.cos(19 * angle - 8 * y + 4 * x * y)
        p.x -= 0.077 * wave
        p.y += 0.039 * smooth(y, 0.6, 1.17) - 0.18 * wave - 0.09 * temple - 0.032 * part
        p.z += 0.052 * wave + 0.034 * temple - 0.027 * part
        dye.lerp(umber, 0.18).lerp(amber, 0.23 * part + 0.1 * (wave + temple) * sweep)
        p.multiplyScalar(face.h).applyMatrix4(face.frame)
        position.setXYZ(i, p.x, p.y, p.z)
      } else {
        const nose = Math.exp(-((x / 0.12) ** 2) - ((y + 0.25) / 0.12) ** 2)
        const cheek = Math.exp(-(((Math.abs(x) - 0.3) / 0.19) ** 2) - ((y + 0.25) / 0.12) ** 2)
        dye.lerp(rose, front * (0.21 * nose + 0.065 * cheek))
      }
      tint.setXYZ(i, dye.r, dye.g, dye.b)
    }
    if (hair) shape.computeVertexNormals()
  }
}

export function westCrown(w, o) {
  const a = o.actor
  const { b } = a
  const reference = portraitRig(w, a, 1, false, 'sit')
  const body = { ...reference.actor.body }
  const { origin } = body.face
  const model = new Model(w, a.u, a.v, 'У левой границы круга · зритель в заднем ряду')
  portrait(model, origin, 1, [0, 0, 0], {
    skin,
    size: 0.119,
    wig: 0x30291e,
    length: 0.58,
    sitter: true,
  })
  const face = model.faces[0]
  crown(model, face)
  Object.assign(face, {
    voice: ['sigh', 3.6, 0.023, period, 0.95],
    breathAt: sighAt,
    breathPeriod: period,
  })
  replacePortrait(w, o, model, body, { reference, skin, margin: 0.24 })

  // The heads in front occlude the arms and legs in the panel. Seat him
  // on the turf with staggered feet and a hand braced beside the hip.
  const [near, brace] = body.arms
  const { position, joints } = o.geometry.attributes
  const seat = []
  const soles = [[], []]
  const palm = []
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    if (joint === 1 && position.getY(i) < body.pelvis) seat.push(i)
    if (joint === 21 || joint === 24) soles[(joint - 21) / 3].push(i)
    if (joint === brace.id + 2 || joint === brace.finger) palm.push(i)
  }
  const point = new Vector3()
  const second = new Vector3()
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const planted = b.slice(19, 25).map(() => new Matrix4())
  const groundHand = new Matrix4()
  const braceHand = palmTarget(brace, -0.06, [0.329, 0.065, -0.107], [0.24, -0.21, 0.96], [0, -1, -0.12])
  const nearHand = palmTarget(
    near,
    0.39,
    [-0.317, 0.435, 0.365],
    [0.16, -0.31, 0.94],
    [0.65, -0.74, -0.13]
  )

  function gap(indices) {
    let clearance = Infinity
    for (const i of indices) {
      point.fromBufferAttribute(position, i)
      second.copy(point).applyMatrix4(b[joints.getY(i)])
      point
        .applyMatrix4(b[joints.getX(i)])
        .lerp(second, joints.getZ(i) / 255)
        .applyMatrix4(o.matrixWorld)
      clearance = Math.min(clearance, point.y - ground(point.x, point.z))
    }
    return clearance
  }

  a.fitGround = () => {
    const { x, z } = o.position
    o.position.y = ground(x, z)
    o.updateWorldMatrix(true, false)
    b[1].identity()
    b[2].identity()
    o.position.y += 0.0033 - gap(seat)
    o.updateWorldMatrix(true, false)
    for (const [i, { d, hip, knee, ankle, thigh }] of body.legs.entries()) {
      const foot = pivot(
        b[thigh + 2],
        rest,
        ankle,
        -0.035,
        d * 0.098,
        d * 0.021,
        d * 0.014,
        0,
        i === 0 ? 0.198 : -0.041
      )
      foot.elements[13] += (0.0033 - gap(soles[i])) / o.scale.y
      plant(b, thigh, hip, knee, ankle, rest, foot, [d * 0.19, 1, 0.13])
    }
    for (let i = 0; i < planted.length; i++) planted[i].copy(b[19 + i])
    b[brace.id + 2].copy(braceHand)
    b[brace.finger].copy(braceHand)
    groundHand.copy(braceHand)
    groundHand.elements[13] += (0.0037 - gap(palm)) / o.scale.y
  }
  a.fitGround()

  const pelvis = [body.hips, body.pelvis, 0]
  const nape = [origin[0], origin[1] - 0.117, origin[2] - 0.017]
  const nearRoll = armRoll(near, -0.14)
  const braceRoll = armRoll(brace, -0.12)
  const targetX = X(533)
  const targetZ = Z(396)
  const target = new Vector3(targetX, ground(targetX, targetZ) + 1.46, targetZ)
  const aim = new Vector3()
  const inverse = new Matrix4()
  const watch = (phase) => pulse(phase, 1.48, 3.53, 7.25, 9.94)
  a.focusTarget = target
  a.study = (t) => ({ fix: 0.51 * watch(MathUtils.euclideanModulo(t, period)) })

  function pose(actor, t, eye) {
    const phase = MathUtils.euclideanModulo(t, period)
    const interest = watch(phase)
    const inhale = pulse(phase, 14.33, 15.41, 15.51, 15.98)
    const exhale = pulse(phase, sighAt - 0.29, 16.04, 16.31, 17.29)
    const breath = 0.28 * Math.sin((phase * 4 * TAU) / period) + 0.41 * inhale - 0.43 * exhale
    b[31].elements[7] = breath
    for (let i = 0; i < planted.length; i++) b[19 + i].copy(planted[i])
    pivot(
      b[2],
      rest,
      pelvis,
      0.019 + 0.018 * interest,
      -0.066 + 0.037 * interest,
      0.025,
      0,
      0.0026 * breath
    )
    inverse.multiplyMatrices(o.matrixWorld, b[2]).invert()
    const noticed = eye && actor.noticedAt != null ? t - actor.noticedAt : -1
    const glance = pulse(noticed, 0.02, 0.15, 1.07, 1.93)
    const turn = pulse(noticed, 0.19, 0.62, 1.15, 2.17)
    aim.copy(target).applyMatrix4(inverse).sub(point.fromArray(origin))
    const showYaw = Math.atan2(aim.x, aim.z)
    const showPitch = -Math.atan2(aim.y, Math.hypot(aim.x, aim.z))
    const baseYaw = MathUtils.lerp(-0.22, showYaw, 0.76 * interest)
    const basePitch = MathUtils.lerp(0.065, showPitch, 0.74 * interest) - 0.027 * inhale
    let visitorYaw = 0
    let visitorPitch = 0
    if (glance || turn) {
      aim.copy(eye).applyMatrix4(inverse).sub(point.fromArray(origin))
      const difference = Math.atan2(aim.x, aim.z) - baseYaw
      visitorYaw = clamp(Math.atan2(Math.sin(difference), Math.cos(difference)), -0.94, 1.04)
      visitorPitch = clamp(-Math.atan2(aim.y, Math.hypot(aim.x, aim.z)) - basePitch, -0.35, 0.29)
    }

    pivot(
      b[3],
      b[2],
      nape,
      basePitch + 0.76 * turn * visitorPitch,
      baseYaw + 0.83 * turn * visitorYaw,
      -0.028 + 0.036 * interest - 0.022 * exhale
    )
    const blink = (at) => pulse(phase, at, at + 0.061, at + 0.109, at + 0.231)
    expression(
      b,
      face,
      Math.max(blink(2.12), blink(6.43), blink(11.59), blink(15.64), blink(19.81)),
      clamp(
        1.76 * ((showYaw - baseYaw) * interest * (1 - glance) + (glance - 0.83 * turn) * visitorYaw),
        -1,
        1
      ),
      clamp(
        -1.7 *
          ((showPitch - basePitch) * interest * (1 - glance) + (glance - 0.76 * turn) * visitorPitch),
        -1,
        1
      ),
      0.07 + 0.24 * interest + 0.13 * glance,
      0.032 + 0.071 * interest,
      0.055 + 0.47 * exhale,
      0.046 + 0.11 * interest,
      -0.07 + 0.057 * glance
    )
    actor.fixation = a.study(t).fix * (1 - glance)

    for (const [i, { id, shoulder, elbow, wrist, finger }] of body.arms.entries()) {
      const hand = b[id + 2].copy(i === 0 ? nearHand : groundHand)
      b[finger].copy(hand)
      plant(b, id, shoulder, elbow, wrist, b[2], hand, i === 0 ? [-1, -0.59, -0.15] : [1, -0.19, -0.51])
      b[id].multiply(i === 0 ? nearRoll : braceRoll)
    }
  }
  a.update = pose
  pose(a, 0)
  fairShoulders(o, 20)
  supportedPose(w, a, () => {})
  return o
}
