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

const skin = 0xd6c5a3
const period = 19.26
const sighAt = 13.34
const rest = new Matrix4()

function hairline(model, face) {
  const point = new Vector3()
  const tint = color(0x857357)
  const pigment = tint.clone()
  for (const shape of model.shapes) {
    const { position, joints, color: colors } = shape.attributes
    if (joints.getX(0) !== face.slot || joints.getY(0) !== 2) continue
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = point
      const angle = Math.atan2(x, z + 0.057)
      const aroundBrow = MathUtils.smoothstep(z, 0.13, 0.71) * (1 - MathUtils.smoothstep(y, 0.34, 0.9))
      const ringlet = 0.5 + 0.5 * Math.cos(9 * angle + 3 * y + 0.68 * Math.sin(9 * y))
      const fringe = aroundBrow * ringlet * (0.52 + 0.48 * MathUtils.smoothstep(-x, -0.29, 0.41))
      const lift = y > 0 ? 0 : -0.18 * y
      point.x = x * (1 + fringe * 0.096) + 0.023 * MathUtils.smoothstep(y, 0.35, 1)
      point.y = y + lift - fringe * 0.081
      point.z = z + fringe * 0.055
      pigment.fromBufferAttribute(colors, i).lerp(tint, 0.065 * fringe)
      colors.setXYZ(i, pigment.r, pigment.g, pigment.b)
      point.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, point.x, point.y, point.z)
    }
    shape.computeVertexNormals()
  }
}

export function westCurl(w, o) {
  const a = o.actor
  const { b } = a
  const reference = portraitRig(w, a, 1, false, 'sit')
  const body = { ...reference.actor.body }
  const { origin } = body.face
  const model = new Model(w, a.u, a.v, 'У левой границы круга · кудрявый зритель')
  portrait(model, origin, 1, [0, 0, 0], {
    size: 0.122,
    skin,
    wig: 0x30291e,
    length: 0.51,
    sitter: true,
  })
  const face = model.faces[0]
  hairline(model, face)
  Object.assign(face, {
    voice: ['sigh', 3.8, 0.027, period, 0.93],
    breathAt: sighAt,
    breathPeriod: period,
  })
  replacePortrait(w, o, model, body, { reference, skin, margin: 0.27 })
  o.rotation.set(0, 1.82, 0, 'YXZ')

  const { position, joints } = o.geometry.attributes
  const [near, support] = body.arms
  const seat = []
  const soles = [[], []]
  const palm = []
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    if (joint === 1 && position.getY(i) < body.pelvis) seat.push(i)
    if (joint === 21 || joint === 24) soles[(joint - 21) / 3].push(i)
    if (joint === support.id + 2 || joint === support.finger) palm.push(i)
  }
  const point = new Vector3()
  const second = new Vector3()
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  // His legs and hands are hidden by the front row. Tuck the nearer
  // foot under its knee and brace the farther hand beside the hip.
  const planted = b.slice(19, 25).map(() => new Matrix4())
  const palmBase = palmTarget(support, -0.11, [0.299, 0.07, -0.031], [0.29, -0.51, 0.81], [0, -1, -0.26])
  const groundHand = new Matrix4()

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
    o.position.y = ground(o.position.x, o.position.z)
    o.updateWorldMatrix(true, false)
    b[1].identity()
    b[2].identity()
    o.position.y += 0.003 - gap(seat)
    o.updateWorldMatrix(true, false)
    for (const [i, { d, hip, knee, ankle, thigh }] of body.legs.entries()) {
      const foot = pivot(
        b[thigh + 2],
        rest,
        ankle,
        0,
        d * 0.09,
        d * 0.018,
        d * 0.012,
        0,
        i === 0 ? -0.11 : -0.17
      )
      foot.elements[13] += (0.003 - gap(soles[i])) / o.scale.y
      plant(b, thigh, hip, knee, ankle, rest, foot, [d * 0.23, 1, 0.2])
    }
    for (let i = 0; i < planted.length; i++) planted[i].copy(b[19 + i])
    groundHand.copy(palmBase)
    b[support.id + 2].copy(groundHand)
    b[support.finger].copy(groundHand)
    groundHand.elements[13] += (0.0035 - gap(palm)) / o.scale.y
  }
  a.fitGround()

  const pelvis = [body.hips, body.pelvis, 0]
  const nape = [origin[0], origin[1] - 0.115, origin[2] - 0.015]
  const nearHand = palmTarget(
    near,
    0.37,
    [-0.303, 0.353, 0.252],
    [0.1, -0.48, 0.87],
    [0.67, -0.64, -0.11]
  )
  const nearRoll = armRoll(near, -0.16)
  const supportRoll = armRoll(support, -0.13)
  const target = new Vector3(X(529), ground(X(529), Z(402)) + 1.51, Z(402))
  const aim = new Vector3()
  const inverse = new Matrix4()
  const watchShow = (phase) => pulse(phase, 0.54, 2.32, 5.48, 8.47)
  a.focusTarget = target
  a.study = (t) => ({ fix: 0.53 * watchShow(MathUtils.euclideanModulo(t, period)) })

  function pose(actor, t, eye) {
    const phase = MathUtils.euclideanModulo(t, period)
    const watch = watchShow(phase)
    const inhale = pulse(phase, 11.82, 13.04, 13.14, 13.51)
    const exhale = pulse(phase, sighAt - 0.29, 13.49, 13.74, 14.83)
    const breath = 0.31 * Math.sin((phase * 3 * TAU) / period) + 0.44 * inhale - 0.38 * exhale
    b[31].elements[7] = breath
    for (let i = 0; i < planted.length; i++) b[19 + i].copy(planted[i])
    pivot(b[2], rest, pelvis, 0.159 + 0.019 * watch, -0.16 + 0.032 * watch, -0.153, 0, 0.0028 * breath)
    inverse.multiplyMatrices(o.matrixWorld, b[2]).invert()
    const noticed = eye && actor.noticedAt != null ? t - actor.noticedAt : -1
    const glance = pulse(noticed, 0.03, 0.16, 1.11, 1.98)
    const turn = pulse(noticed, 0.18, 0.63, 1.2, 2.24)
    aim.copy(target).applyMatrix4(inverse).sub(point.fromArray(origin))
    const showYaw = Math.atan2(aim.x, aim.z)
    const showPitch = -Math.atan2(aim.y, Math.hypot(aim.x, aim.z))
    const baseYaw = MathUtils.lerp(-0.78, showYaw, 0.82 * watch)
    const basePitch = MathUtils.lerp(0.017, showPitch, 0.77 * watch) - 0.03 * inhale
    let visitorYaw = 0
    let visitorPitch = 0
    if (glance || turn) {
      aim.copy(eye).applyMatrix4(inverse).sub(point.fromArray(origin))
      const difference = Math.atan2(aim.x, aim.z) - baseYaw
      visitorYaw = clamp(Math.atan2(Math.sin(difference), Math.cos(difference)), -0.87, 0.99)
      visitorPitch = clamp(-Math.atan2(aim.y, Math.hypot(aim.x, aim.z)) - basePitch, -0.31, 0.28)
    }

    const yaw = baseYaw + 0.84 * turn * visitorYaw
    const pitch = basePitch + 0.79 * turn * visitorPitch
    pivot(b[3], b[2], nape, pitch, yaw, 0.042 - 0.053 * watch + 0.018 * exhale)
    const blink = (at) => pulse(phase, at, at + 0.069, at + 0.12, at + 0.239)
    expression(
      b,
      face,
      Math.max(blink(1.28), blink(6.1), blink(10.16), blink(13.17), blink(17.67)),
      clamp(
        1.83 * ((showYaw - baseYaw) * watch * (1 - glance) + (glance - 0.84 * turn) * visitorYaw),
        -1,
        1
      ),
      clamp(
        -1.68 * ((showPitch - basePitch) * watch * (1 - glance) + (glance - 0.79 * turn) * visitorPitch),
        -1,
        1
      ),
      0.08 + 0.24 * watch + 0.13 * glance,
      0.029 + 0.075 * watch,
      0.07 + 0.49 * exhale,
      0.047 + 0.13 * watch,
      -0.08 - 0.04 * watch
    )
    actor.fixation = a.study(phase).fix * (1 - glance)

    const hand = b[near.id + 2].copy(nearHand)
    hand.elements[13] += 0.009 * inhale
    b[near.finger].copy(hand)
    plant(b, near.id, near.shoulder, near.elbow, near.wrist, b[2], hand, [-1, -0.31, -0.13])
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
      [1, -0.18, -0.52]
    )
    b[support.id].multiply(supportRoll)
  }
  a.update = pose
  pose(a, 0)
  fairShoulders(o, 20)
  supportedPose(w, a, () => {})
  return o
}
