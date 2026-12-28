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

const skin = 0xc5b497
const period = 21.34
const sighAt = 10.42
const rest = new Matrix4()

function shapeNape(model, face) {
  const point = new Vector3()
  const pigment = color(0xffffff)
  const light = color(0x736646)
  const shadow = color(0x38372a)
  const earLight = color(0xd5bd7b)
  const smooth = MathUtils.smoothstep
  for (const shape of model.shapes) {
    const { position, joints, color: tint } = shape.attributes
    if (joints.getX(0) !== face.slot) continue
    const hair = joints.getY(0) === 2
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = point
      pigment.fromBufferAttribute(tint, i)
      if (hair) {
        const back = smooth(-z, 0.13, 0.75)
        const nape = back * (1 - smooth(y, -0.43, 0.23))
        const round = back * smooth(y, -0.23, 0.59) * (1 - smooth(y, 0.65, 1.09))
        const angle = Math.atan2(x, z + 0.057)
        const strand = 0.5 + 0.5 * Math.cos(16 * angle + 13 * y + 0.8 * Math.sin(7 * y))
        point.set(x * (1 + 0.034 * round), y - nape * (0.102 + 0.026 * strand), z - 0.048 * round)
        pigment.lerp(light, back * (0.025 + 0.089 * strand) * (1 - nape))
        point.multiplyScalar(face.h).applyMatrix4(face.frame)
        position.setXYZ(i, point.x, point.y, point.z)
      } else {
        const behindEar = smooth(-z, -0.02, 0.38) * (1 - smooth(y, -0.21, 0.29))
        const rim = smooth(Math.abs(x), 0.66, 0.74)
        const ear = rim * (1 - smooth(Math.abs(z + 0.043), 0.08, 0.2))
        pigment.lerp(shadow, 0.19 * behindEar * (1 - 0.82 * rim)).lerp(earLight, 0.19 * ear)
      }
      tint.setXYZ(i, pigment.r, pigment.g, pigment.b)
    }
    if (hair) shape.computeVertexNormals()
  }
}

export function westEar(w, o) {
  const a = o.actor
  const { b } = a
  const reference = portraitRig(w, a, 1, false, 'sit')
  const body = { ...reference.actor.body }
  const { origin } = body.face
  const model = new Model(w, a.u, a.v, 'У левой границы круга · зритель с тёмным затылком')
  portrait(model, origin, 2, [0, 0, 0], {
    size: 0.122,
    skin,
    wig: 0x29271d,
    length: 0.57,
    sitter: true,
  })
  const face = model.faces[0]
  shapeNape(model, face)
  Object.assign(face, {
    voice: ['sigh', 3.88, 0.023, period, 0.91],
    breathAt: sighAt,
    breathPeriod: period,
  })
  replacePortrait(w, o, model, body, { reference, skin, margin: 0.26 })
  o.rotation.set(0, 1.08, 0, 'YXZ')
  b[27].elements[0] = 0.21

  // The portrait shows the head between the other sitters. Set the
  // hidden hips on the bank and keep the bracing hand behind the near row.
  const [resting, referenceBrace] = body.arms
  const palmAxis = new Vector3(0.26, -0.172, 0.95).normalize()
  const brace = {
    ...referenceBrace,
    knuckle: new Vector3(...referenceBrace.wrist).addScaledVector(palmAxis, 0.086).toArray(),
  }
  body.arms = [resting, brace]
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
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const point = new Vector3()
  const blended = new Vector3()
  const planted = b.slice(19, 25).map(() => new Matrix4())
  // The support hand is sculpted along the bank in the bind pose.
  const palmFrame = (at, forward, inside, roll = 0) => {
    inside.addScaledVector(forward, -inside.dot(forward)).normalize().applyAxisAngle(forward, roll)
    return new Matrix4()
      .makeBasis(forward, inside, new Vector3().crossVectors(forward, inside))
      .setPosition(...at)
  }
  const palmBind = palmFrame(brace.wrist, palmAxis, new Vector3(0, -1, 0), -0.07)
  const palmBase = palmFrame(
    [0.329, 0.079, -0.113],
    new Vector3(0.31, 0.121, 0.95).normalize(),
    new Vector3(0.058, -1, 0.109)
  ).multiply(palmBind.invert())
  const groundHand = new Matrix4()

  function gap(indices) {
    let clearance = Infinity
    for (const i of indices) {
      point.fromBufferAttribute(position, i)
      blended.copy(point).applyMatrix4(b[joints.getY(i)])
      point
        .applyMatrix4(b[joints.getX(i)])
        .lerp(blended, joints.getZ(i) / 255)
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
    for (let i = 19; i < 25; i++) b[i].identity()
    o.position.y += 0.0035 - gap(seat)
    for (let pass = 0; pass < 2; pass++) {
      o.updateWorldMatrix(true, false)
      for (const [i, { d, hip, knee, ankle, thigh }] of body.legs.entries()) {
        const foot = pivot(
          b[thigh + 2],
          rest,
          ankle,
          0,
          0.12 * d,
          0.016 * d,
          0.024 * d,
          0,
          (i === 0 ? 0.727 : 0.735) - ankle[2]
        )
        foot.elements[13] += (0.0036 - gap(soles[i])) / o.scale.y
        plant(b, thigh, hip, knee, ankle, rest, foot, [d * 0.23, 1, 0.16])
      }
      if (!pass) o.position.y += 0.0035 - gap(seat)
    }
    for (let i = 0; i < planted.length; i++) planted[i].copy(b[19 + i])
    b[brace.id + 2].copy(palmBase)
    b[brace.finger].copy(palmBase)
    groundHand.copy(palmBase).elements[13] += (0.0037 - gap(palm)) / o.scale.y
  }
  a.fitGround()

  const pelvis = [body.hips, body.pelvis, 0]
  const nape = [origin[0], origin[1] - 0.113, origin[2] - 0.017]
  const handRest = palmTarget(
    resting,
    0.18,
    [-0.327, 0.311, 0.326],
    [0.12, -0.43, 0.9],
    [0.7, -0.68, -0.29]
  )
  const wristRoll = armRoll(resting, -0.13)
  const braceRoll = armRoll(brace, -0.12)
  const target = new Vector3(X(515), ground(X(515), Z(389)) + 1.34, Z(389))
  const aim = new Vector3()
  const inverse = new Matrix4()
  a.focusTarget = target
  a.study = (t) => {
    const phase = MathUtils.euclideanModulo(t, period)
    return {
      fix: 0.51 * pulse(phase, 1.64, 4.09, 7.48, 9.42),
    }
  }

  function pose(actor, t, eye) {
    const phase = MathUtils.euclideanModulo(t, period)
    const watch = a.study(t).fix
    const inhale = pulse(phase, 9.28, 10.1, 10.24, 10.62)
    const exhale = pulse(phase, sighAt - 0.29, 10.59, 10.83, 11.74)
    const breath = 0.27 * Math.sin((phase * 4 * TAU) / period) + 0.5 * inhale - 0.39 * exhale
    b[31].elements[7] = breath
    for (let i = 0; i < planted.length; i++) b[19 + i].copy(planted[i])
    pivot(b[2], rest, pelvis, 0.132 + 0.035 * watch, 0.149 + 0.023 * watch, -0.065, 0, 0.0024 * breath)

    inverse.multiplyMatrices(o.matrixWorld, b[2]).invert()
    aim.copy(target).applyMatrix4(inverse).sub(point.fromArray(origin))
    const showYaw = Math.atan2(aim.x, aim.z)
    const showPitch = -Math.atan2(aim.y, Math.hypot(aim.x, aim.z))
    const baseYaw = MathUtils.lerp(0.85, showYaw, 1.45 * watch)
    const basePitch = MathUtils.lerp(0.057, showPitch, 1.43 * watch) - 0.036 * inhale

    const elapsed = eye && actor.noticedAt != null ? t - actor.noticedAt : -1
    const glance = pulse(elapsed, 0.032, 0.17, 1.07, 1.78)
    const turn = pulse(elapsed, 0.18, 0.69, 1.2, 2.18)
    let visitorYaw = 0
    let visitorPitch = 0
    if (glance || turn) {
      aim.copy(eye).applyMatrix4(inverse).sub(point.fromArray(origin))
      const delta = Math.atan2(aim.x, aim.z) - baseYaw
      visitorYaw = clamp(Math.atan2(Math.sin(delta), Math.cos(delta)), -1.3, 0.68)
      visitorPitch = clamp(-Math.atan2(aim.y, Math.hypot(aim.x, aim.z)) - basePitch, -0.34, 0.26)
    }
    const yaw = baseYaw + 0.81 * turn * visitorYaw
    const pitch = basePitch + 0.77 * turn * visitorPitch
    pivot(b[3], b[2], nape, pitch, yaw, 0.027 + 0.044 * watch - 0.045 * turn)
    const blink = (at) => pulse(phase, at, at + 0.068, at + 0.115, at + 0.229)
    expression(
      b,
      face,
      Math.max(
        blink(1.43),
        blink(5.94),
        blink(10.27),
        blink(13.42),
        blink(16.72),
        0.84 * blink(17.06),
        blink(19.24)
      ),
      clamp(
        1.86 * ((showYaw - baseYaw) * watch * (1 - glance) + (glance - 0.81 * turn) * visitorYaw),
        -1,
        1
      ),
      clamp(
        -1.68 * ((showPitch - basePitch) * watch * (1 - glance) + (glance - 0.77 * turn) * visitorPitch),
        -1,
        1
      ),
      0.075 + 0.38 * watch + 0.17 * glance,
      0.014 + 0.094 * watch,
      0.05 + 0.56 * exhale,
      0.053 + 0.18 * watch,
      0.053
    )
    actor.fixation = watch * (1 - glance)

    const hand = b[resting.id + 2].copy(handRest)
    hand.elements[13] += 0.008 * inhale
    b[resting.finger].copy(hand)
    plant(b, resting.id, resting.shoulder, resting.elbow, resting.wrist, b[2], hand, [-1, -0.31, -0.16])
    b[resting.id].multiply(wristRoll)
    b[brace.id + 2].copy(groundHand)
    b[brace.finger].copy(groundHand)
    plant(b, brace.id, brace.shoulder, brace.elbow, brace.wrist, b[2], groundHand, [1, -0.18, -0.53])
    b[brace.id].multiply(braceRoll)
  }

  a.update = pose
  pose(a, 0)
  fairShoulders(o, 20)
  supportedPose(w, a, () => {})
  return o
}
