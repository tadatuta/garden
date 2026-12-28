import { BufferGeometry, MathUtils, Matrix4, Vector3 } from 'three'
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
import { surfaceSampler } from './sculpt.js'
import { supportedPose } from './supportedPose.js'

const skin = 0xd3be9a
const period = 17.86
const sighAt = 8.34
const rest = new Matrix4()
const bell = (x) => Math.exp(-x * x)

function finishPortrait(model, face) {
  const p = new Vector3()
  const pigment = color(skin)
  const umber = color(0x645943)
  const ochre = color(0x9f8766)
  for (const shape of model.shapes) {
    const { position, joints, color: tint } = shape.attributes
    const hair = joints.getX(0) === face.slot && joints.getY(0) === 2
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).applyMatrix4(face.inverse).divideScalar(face.h)
      pigment.fromBufferAttribute(tint, i)
      if (hair) {
        const aboveEar = bell((Math.abs(p.x) - 0.66) / 0.29) * bell((p.y + 0.2) / 0.64)
        const nape = MathUtils.smoothstep(-p.y, 0.22, 1.4) * clamp(0.54 - p.z)
        const sweep = MathUtils.smoothstep(p.y, 0.35, 0.98) * clamp(p.z + 0.41)
        p.x *= 1 + 0.11 * aboveEar
        p.y -= 0.145 * nape - 0.051 * aboveEar
        p.z -= 0.058 * sweep + 0.036 * nape
        p.x += 0.039 * sweep
        pigment.lerp(umber, 0.22 * aboveEar + 0.25 * nape)
        pigment.lerp(ochre, 0.15 * sweep)
      } else {
        const front = MathUtils.smoothstep(p.z, 0.3, 0.69)
        const nose = front * bell(p.x / 0.093) * bell((p.y + 0.22) / 0.18)
        const chin = front * bell(p.x / 0.28) * bell((p.y + 0.73) / 0.2)
        const temple = front * bell((Math.abs(p.x) - 0.46) / 0.27) * bell((p.y + 0.04) / 0.4)
        p.z += 0.046 * nose + 0.025 * chin
        p.y -= 0.017 * nose
        pigment.lerp(umber, 0.18 * temple)
      }
      p.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, p.x, p.y, p.z)
      tint.setXYZ(i, pigment.r, pigment.g, pigment.b)
    }
    shape.computeVertexNormals()
  }
}

export function westSeated(w, o) {
  const a = o.actor
  const { b } = a
  const reference = portraitRig(w, a, 1, false, 'sit')
  const body = { ...reference.actor.body }
  const { origin } = body.face
  const model = new Model(w, a.u, a.v, 'У левой границы круга · сидящий зритель')
  portrait(model, origin, 5, [0, 0, 0], {
    size: 0.123,
    length: 0.72,
    wig: 0x362d23,
    skin,
    sitter: true,
  })
  const face = model.faces[0]
  finishPortrait(model, face)
  Object.assign(face, {
    voice: ['sigh', 4.6, 0.036, period, 0.96],
    breathPeriod: period,
    breathAt: sighAt,
  })
  replacePortrait(w, o, model, body, { reference, skin, margin: 0.33 })
  o.rotation.set(0, 1.35, 0, 'YXZ')
  o.scale.setScalar(1.18)
  o.position.x = X(471)
  o.position.z = Z(423)

  const { position, joints } = o.geometry.attributes
  const [onKnee, onGround] = body.arms
  const thighSlot = body.legs[0].thigh
  const soles = [[], []]
  const seat = []
  const palms = [[], []]
  const kneeIndices = []
  const kneeVertices = new Set()
  const isKnee = (i) => {
    const joint = joints.getX(i)
    return joint >= thighSlot && joint <= thighSlot + 1 && position.getZ(i) > 0.23
  }
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    if (joint === 1 && position.getY(i) < body.pelvis) seat.push(i)
    if (joint === 21 || joint === 24) soles[(joint - 21) / 3].push(i)
    if (joint === onKnee.id + 2 || joint === onKnee.finger) palms[0].push(i)
    if (joint === onGround.id + 2 || joint === onGround.finger) palms[1].push(i)
  }
  const indices = o.geometry.index.array
  for (let i = 0; i < indices.length; i += 3) {
    const x = indices[i],
      y = indices[i + 1],
      z = indices[i + 2]
    if (!isKnee(x) && !isKnee(y) && !isKnee(z)) continue
    kneeIndices.push(x, y, z)
    kneeVertices.add(x).add(y).add(z)
  }
  const top = position.clone()
  const knee = new BufferGeometry().setIndex(kneeIndices).setAttribute('position', top)
  const p = new Vector3(),
    q = new Vector3()
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const pelvis = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.126, origin[2] - 0.018]
  const firstFoot = [-0.154, 0.855, -0.46, -0.035]
  const otherFoot = [0.117, 0.755, -0.36, 0.14]
  const support = palmTarget(onGround, -0.07, [0.298, 0.067, -0.21], [0.22, -0.25, 0.94], [0, -1, -0.25])
  const lowered = new Matrix4()
  const groundHand = new Matrix4()
  const legs = b.slice(19, 25).map(() => new Matrix4())
  const rolls = [armRoll(onKnee, -0.28), armRoll(onGround, -0.1)]

  function vertex(i) {
    p.fromBufferAttribute(position, i)
    q.copy(p).applyMatrix4(b[joints.getY(i)])
    return p.applyMatrix4(b[joints.getX(i)]).lerp(q, joints.getZ(i) / 255)
  }

  function groundGap(vertices) {
    let gap = Infinity
    for (const i of vertices) {
      vertex(i).applyMatrix4(o.matrixWorld)
      gap = Math.min(gap, p.y - ground(p.x, p.z))
    }
    return gap
  }

  function fitGround() {
    o.position.y = ground(o.position.x, o.position.z)
    o.updateWorldMatrix(true, false)
    b[1].identity()
    for (let i = 19; i < 25; i++) b[i].identity()
    chest(0, 0, 0)
    for (let pass = 0; pass < 2; pass++) {
      o.position.y += 0.0028 - groundGap(seat)
      o.updateWorldMatrix(true, false)
      for (const [i, { d, hip, knee, ankle, thigh }] of body.legs.entries()) {
        const [x, z, pitch, yaw] = i === 0 ? firstFoot : otherFoot
        const foot = pivot(
          b[thigh + 2],
          rest,
          ankle,
          pitch,
          yaw,
          d * 0.036,
          x - ankle[0],
          0,
          z - ankle[2]
        )
        const pole = [d * 0.13, 1, 0.12]
        plant(b, thigh, hip, knee, ankle, rest, foot, pole)
        foot.elements[13] += (0.0025 - groundGap(soles[i])) / o.scale.y
        plant(b, thigh, hip, knee, ankle, rest, foot, pole)
      }
    }

    // Place the supporting hand against the triangulated slope, and
    // drape the other palm over this detail level's raised knee.
    const hand = b[onGround.id + 2].copy(support)
    b[onGround.finger].copy(hand)
    hand.elements[13] += (0.0033 - groundGap(palms[1])) / o.scale.y
    b[onGround.finger].copy(hand)
    groundHand.copy(hand)
    for (const i of kneeVertices) {
      vertex(i)
      top.setXYZ(i, p.x, p.z, p.y)
    }
    const sampleKnee = surfaceSampler(knee, 0.23, 0.68)
    const centre = p.fromArray(body.legs[0].knee).applyMatrix4(b[thighSlot])
    const handX = centre.x - 0.025
    const handZ = centre.z - 0.12
    lowered.copy(
      palmTarget(onKnee, 1.48, [handX, centre.y + 0.065, handZ], [0.16, -0.23, 0.96], [0, -1, -0.24])
    )
    b[onKnee.id + 2].copy(lowered)
    b[onKnee.finger].copy(lowered)
    let gap = Infinity
    for (const i of palms[0]) {
      vertex(i)
      gap = Math.min(gap, p.y - sampleKnee(p.x, p.z, -Infinity))
    }
    if (Number.isFinite(gap)) lowered.elements[13] += 0.0028 / o.scale.y - gap
    for (let i = 0; i < legs.length; i++) legs[i].copy(b[19 + i])
  }

  const aim = new Vector3()
  const inverse = new Matrix4()
  const target = new Vector3(X(546), height(X(546), Z(413)) + 1.72, Z(413))
  a.focusTarget = target
  a.study = (t) => ({
    fix: 0.49 * pulse(MathUtils.euclideanModulo(t, period), 0.45, 1.66, 15.55, 17.72),
  })

  function chest(attend, inhale, breath) {
    pivot(b[2], rest, pelvis, -0.226 + 0.011 * attend - 0.009 * inhale, -0.045, 0.02, 0, 0.0021 * breath)
  }

  function pose(actor, t, eye) {
    const phase = MathUtils.euclideanModulo(t, period)
    const attend = pulse(phase, 2.33, 3.87, 4.44, 6.02)
    const inhale = pulse(phase, 7.05, 8.02, 8.14, 8.46)
    const exhale = pulse(phase, sighAt - 0.29, 8.47, 8.77, 9.53)
    const breath = 0.28 * Math.sin((phase * 3 * TAU) / period) + 0.4 * inhale - 0.25 * exhale
    b[31].elements[7] = breath
    for (let i = 0; i < legs.length; i++) b[19 + i].copy(legs[i])
    chest(attend, inhale, breath)

    const elapsed = eye && actor.noticedAt != null ? t - actor.noticedAt : -1
    const glance = pulse(elapsed, 0.025, 0.19, 1.23, 2.06)
    const turn = pulse(elapsed, 0.19, 0.6, 1.37, 2.2)
    inverse.multiplyMatrices(o.matrixWorld, b[2]).invert()
    aim.copy(target).applyMatrix4(inverse).sub(p.fromArray(origin))
    const aimYaw = Math.atan2(aim.x, aim.z)
    const aimPitch = -Math.atan2(aim.y, Math.hypot(aim.x, aim.z))
    let visitorYaw = 0
    let visitorPitch = 0
    if (glance || turn) {
      aim.copy(eye).applyMatrix4(inverse).sub(p.fromArray(origin))
      visitorYaw = clamp(
        MathUtils.euclideanModulo(Math.atan2(aim.x, aim.z) - aimYaw + Math.PI, TAU) - Math.PI,
        -0.93,
        0.93
      )
      visitorPitch = clamp(-Math.atan2(aim.y, Math.hypot(aim.x, aim.z)) - aimPitch, -0.32, 0.41)
    }
    const yaw = 0.87 * aimYaw + 0.026 * attend + 0.72 * turn * visitorYaw
    const pitch = 0.74 * aimPitch - 0.088 + 0.028 * exhale + 0.58 * turn * visitorPitch
    pivot(b[3], b[2], neck, pitch, yaw, -0.038 + 0.028 * turn)
    const blink = (at) => pulse(phase, at, at + 0.075, at + 0.129, at + 0.259)
    expression(
      b,
      face,
      Math.max(blink(1.82), blink(5.16), blink(8.88), blink(12.24), blink(15.73), 0.67 * blink(16.04)),
      clamp(1.85 * (aimYaw + glance * visitorYaw - yaw), -1, 1),
      clamp(-1.98 * (aimPitch + glance * visitorPitch - pitch), -1, 1),
      0.06 + 0.19 * attend + 0.09 * glance,
      0.019 + 0.055 * attend,
      0.19 + 0.53 * exhale,
      0.081 + 0.086 * attend,
      -0.095
    )
    actor.fixation = a.study(phase).fix * (1 - glance)

    for (const [i, arm] of body.arms.entries()) {
      const { id, shoulder, elbow, wrist, finger } = arm
      const hand = b[id + 2].copy(i === 0 ? lowered : groundHand)
      b[finger].copy(hand)
      const pole = i === 0 ? [-1, -0.38, -0.28] : [0.76, -0.21, -0.66]
      plant(b, id, shoulder, elbow, wrist, b[2], hand, pole)
      b[id].multiply(rolls[i])
    }
  }

  a.fitGround = fitGround
  fitGround()
  a.update = pose
  pose(a, 0)
  fairShoulders(o, 20)
  supportedPose(w, a, () => {})
  return o
}
