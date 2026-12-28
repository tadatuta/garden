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

const skin = 0xcdbd9d
const period = 18.74
const sighAt = 11.38
const rest = new Matrix4()

function tintPortrait(model, face) {
  const point = new Vector3()
  const pigment = color(skin)
  const glaze = color(0x746449)
  const light = color(0x8b7956)
  const taper = MathUtils.smoothstep
  for (const shape of model.shapes) {
    const { position, joints, color: tint } = shape.attributes
    const hair = joints.getX(0) === face.slot && joints.getY(0) === 2
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(face.inverse).divideScalar(face.h)
      pigment.fromBufferAttribute(tint, i)
      const { x, y, z } = point
      if (hair) {
        const temple = taper(Math.abs(x), 0.35, 0.67) * taper(y, -0.27, 0.29)
        const crown = taper(y, 0.31, 0.99)
        point.x = x * (1 + 0.085 * temple) + 0.048 * crown
        point.y = y - 0.049 * crown - 0.07 * taper(-y, 0.1, 0.9) * taper(-z, 0, 0.65)
        point.z = z + 0.039 * temple
        const locks = 0.5 + 0.5 * Math.sin(27 * x + 7 * z + y * 9)
        pigment.lerp(light, 0.105 * crown * locks + 0.045 * temple)
      } else {
        const temple = taper(Math.abs(x), 0.25, 0.69) * taper(y, -0.53, -0.12) * taper(z, 0.38, 0.65)
        pigment.lerp(glaze, 0.115 * temple)
      }
      point.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, point.x, point.y, point.z)
      tint.setXYZ(i, pigment.r, pigment.g, pigment.b)
    }
    shape.computeVertexNormals()
  }
}

export function westWitness(w, o) {
  const a = o.actor
  const { b } = a
  const reference = portraitRig(w, a, 1, false, 'sit')
  const body = { ...reference.actor.body }
  const { origin } = body.face
  const model = new Model(w, a.u, a.v, 'У левой границы круга · зритель с тёмными волосами')
  portrait(model, origin, 1, [0, 0, 0], {
    skin,
    size: 0.124,
    length: 0.78,
    wig: 0x30291e,
    sitter: true,
  })
  const face = model.faces[0]
  tintPortrait(model, face)
  Object.assign(face, {
    voice: ['sigh', 4.5, 0.034, period, 1.025],
    breathAt: sighAt,
    breathPeriod: period,
  })
  replacePortrait(w, o, model, body, { reference, skin, margin: 0.31 })
  o.rotation.set(0, 1.49, 0, 'YXZ')

  // The preceding sitters hide his torso and limbs in the painting.
  const pelvis = [body.hips, body.pelvis, 0]
  const nape = [origin[0], origin[1] - 0.113, origin[2] - 0.022]
  const { position, joints } = o.geometry.attributes
  const soles = [[], []]
  const seat = []
  const palm = []
  const [near, support] = body.arms
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    if (joint === 1 && position.getY(i) < body.pelvis) seat.push(i)
    if (joint === 21 || joint === 24) soles[(joint - 21) / 3].push(i)
    if (joint === support.id + 2 || joint === support.finger) palm.push(i)
  }
  const point = new Vector3()
  const second = new Vector3()
  const planted = b.slice(19, 25).map(() => new Matrix4())
  const groundHand = palmTarget(support, -0.07, [0.292, 0.068, 0.018], [0.24, -0.19, 0.95], [0, -1, -0.2])
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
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
  const palmBase = groundHand.clone()
  a.fitGround = () => {
    o.position.y = ground(o.position.x, o.position.z)
    o.updateWorldMatrix(true, false)
    b[1].identity()
    b[2].identity()
    o.position.y += 0.0028 - gap(seat)
    o.updateWorldMatrix(true, false)
    for (const [i, { d, hip, knee, ankle, thigh }] of body.legs.entries()) {
      const foot = pivot(
        b[thigh + 2],
        rest,
        ankle,
        0,
        d * 0.11,
        0.023 * d,
        0.012 * d,
        0,
        i === 0 ? 0.037 : -0.018
      )
      foot.elements[13] += (0.0028 - gap(soles[i])) / o.scale.y
      plant(b, thigh, hip, knee, ankle, rest, foot, [d * 0.14, 1, 0.14])
    }
    for (let i = 0; i < planted.length; i++) planted[i].copy(b[19 + i])
    groundHand.copy(palmBase)
    b[support.id + 2].copy(groundHand)
    b[support.finger].copy(groundHand)
    groundHand.elements[13] += (0.0032 - gap(palm)) / o.scale.y
  }
  a.fitGround()

  const offset = new Vector3()
  const inverse = new Matrix4()
  const target = new Vector3(X(523), ground(X(523), Z(405)) + 1.6, Z(405))
  const wrist = palmTarget(near, 1.48, [-0.258, 0.614, 0.344], [0.13, -0.42, 0.9], [0.2, -1, -0.31])
  const nearRoll = armRoll(near, -0.22)
  const supportRoll = armRoll(support, -0.13)
  const lookAtShow = (t) => pulse(t, 2.03, 4.29, 7.43, 9.77)
  a.focusTarget = target
  a.study = (t) => ({
    fix: 0.72 * lookAtShow(MathUtils.euclideanModulo(t, period)),
  })

  function pose(actor, t, eye) {
    const phase = MathUtils.euclideanModulo(t, period)
    const elapsed = eye && actor.noticedAt != null ? t - actor.noticedAt : -1
    const glance = pulse(elapsed, 0.022, 0.15, 1.24, 2.05)
    const turn = pulse(elapsed, 0.2, 0.67, 1.36, 2.25)
    const watch = lookAtShow(phase)
    const inhale = pulse(phase, 9.89, 11.03, 11.16, 11.54)
    const exhale = pulse(phase, sighAt - 0.29, 11.52, 11.83, 12.75)
    const breath = 0.37 * Math.sin((phase * 3 * TAU) / period) + 0.45 * inhale - 0.31 * exhale
    b[31].elements[7] = breath
    for (let i = 0; i < planted.length; i++) b[19 + i].copy(planted[i])
    pivot(
      b[2],
      rest,
      pelvis,
      0.069 + 0.028 * watch - 0.012 * inhale,
      -0.204 + 0.065 * watch,
      -0.096,
      0,
      0.003 * breath
    )

    inverse.multiplyMatrices(o.matrixWorld, b[2]).invert()
    offset.copy(target).applyMatrix4(inverse).sub(point.fromArray(origin))
    const showYaw = Math.atan2(offset.x, offset.z)
    const showPitch = -Math.atan2(offset.y, Math.hypot(offset.x, offset.z))
    const yaw = MathUtils.lerp(-0.98, showYaw, 0.86 * watch)
    const pitch = MathUtils.lerp(0.04, showPitch, 0.74 * watch) - 0.046 * inhale
    let visitorYaw = 0
    let visitorPitch = 0
    if (glance || turn) {
      offset.copy(eye).applyMatrix4(inverse).sub(point.fromArray(origin))
      const difference = Math.atan2(offset.x, offset.z) - yaw
      visitorYaw = clamp(Math.atan2(Math.sin(difference), Math.cos(difference)), -0.52, 1.08)
      visitorPitch = clamp(-Math.atan2(offset.y, Math.hypot(offset.x, offset.z)) - pitch, -0.34, 0.34)
    }
    pivot(
      b[3],
      b[2],
      nape,
      pitch + 0.84 * turn * visitorPitch,
      yaw + 0.88 * turn * visitorYaw,
      0.043 - 0.083 * watch + 0.017 * turn
    )
    const blink = (at) => pulse(phase, at, at + 0.076, at + 0.116, at + 0.233)
    expression(
      b,
      face,
      Math.max(blink(0.73), blink(3.44), blink(7.1), blink(11.34), blink(15.18)),
      clamp(1.78 * ((showYaw - yaw) * watch * (1 - glance) + (glance - 0.88 * turn) * visitorYaw), -1, 1),
      clamp(-1.71 * ((showPitch - pitch) * watch + (glance - 0.84 * turn) * visitorPitch), -1, 1),
      0.11 + 0.18 * watch + 0.19 * glance,
      0.035 + 0.051 * watch,
      0.09 + 0.55 * exhale,
      0.055 + 0.105 * watch,
      -0.065
    )
    actor.fixation = a.study(phase).fix * (1 - glance)

    const hand = b[near.id + 2].copy(wrist)
    hand.elements[13] += 0.012 * watch
    hand.elements[14] += 0.013 * watch
    b[near.finger].copy(hand)
    plant(b, near.id, near.shoulder, near.elbow, near.wrist, b[2], hand, [-0.68, -1, -0.13])
    b[near.id].multiply(nearRoll)
    b[support.id + 2].copy(groundHand)
    b[support.finger].copy(groundHand)
    plant(
      b,
      support.id,
      support.shoulder,
      support.elbow,
      support.wrist,
      b[2],
      groundHand,
      [1, -0.34, 0.14]
    )
    b[support.id].multiply(supportRoll)
  }
  a.update = pose
  pose(a, 0)
  fairShoulders(o, 20)
  supportedPose(w, a, () => {})
  return o
}
