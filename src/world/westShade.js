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

const skin = 0xa18d69
const period = 21.14
const sighAt = 12.78
const rest = new Matrix4()

// Soften the forehead into the low, uneven hairline visible at the panel edge.
function finishProfile(model, face) {
  const point = new Vector3()
  const pigment = color(skin)
  const umber = color(0x524d35)
  const ochre = color(0x786742)
  const smooth = MathUtils.smoothstep
  for (const shape of model.shapes) {
    const { position, joints, color: tint } = shape.attributes
    const hair = joints.getX(0) === face.slot && joints.getY(0) === 2
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(face.inverse).divideScalar(face.h)
      pigment.fromBufferAttribute(tint, i)
      const { x, y, z } = point
      if (hair) {
        const crown = smooth(y, 0.23, 1.03)
        const brow = smooth(z, 0.36, 0.77) * (1 - smooth(y, 0.39, 0.84))
        const sweep = brow * Math.exp(-((x - 0.18 + 0.46 * (y - 0.43)) ** 2) / 0.13)
        point.set(x - 0.033 * crown, y - 0.079 * crown - 0.13 * sweep, z + 0.04 * sweep)
        pigment.lerp(ochre, crown * (0.042 + 0.065 * Math.sin(13 * x + 7 * z - 2 * y) ** 2))
      } else {
        const shade = smooth(Math.abs(x), 0.29, 0.67) * smooth(-y, 0.09, 0.74)
        pigment.lerp(umber, 0.16 * shade)
      }
      point.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, point.x, point.y, point.z)
      tint.setXYZ(i, pigment.r, pigment.g, pigment.b)
    }
    shape.computeVertexNormals()
  }
}

// The calves compress the soft tissue behind the bent knees. Shape the
// fold in the planted pose, then return those vertices to bind space.
function shapeKnee(o, { hip, knee, ankle, thigh }) {
  const { b } = o.actor
  const middle = new Vector3(...knee).applyMatrix4(b[thigh])
  const upper = new Vector3(...hip).applyMatrix4(b[thigh]).sub(middle).normalize()
  const lower = new Vector3(...ankle)
    .applyMatrix4(b[thigh + 1])
    .sub(middle)
    .normalize()
  const bend = upper.dot(lower)
  const backOfThigh = lower.clone().addScaledVector(upper, -bend).normalize()
  const backOfCalf = upper.clone().addScaledVector(lower, -bend).normalize()
  const { position, joints } = o.geometry.attributes
  const point = new Vector3()
  const matrix = new Matrix4()
  const smooth = MathUtils.smoothstep
  const soften = (distance) => smooth(distance, -0.072, 0.009) * (1 - smooth(distance, 0.112, 0.223))
  for (let i = 0; i < position.count; i++) {
    const first = joints.getX(i)
    const second = joints.getY(i)
    const shin = thigh + 1
    if (first !== thigh && second !== thigh && first !== shin && second !== shin) continue
    const mix = joints.getZ(i) / 255
    const calf = smooth((first === shin ? 1 - mix : 0) + (second === shin ? mix : 0), 0.29, 0.71)
    for (let j = 0; j < 16; j++)
      matrix.elements[j] = MathUtils.lerp(b[first].elements[j], b[second].elements[j], mix)
    point.fromBufferAttribute(position, i).applyMatrix4(matrix).sub(middle)
    const thighFold = Math.max(0, point.dot(backOfThigh)) * soften(point.dot(upper)) * (1 - calf)
    const calfFold = Math.max(0, point.dot(backOfCalf)) * soften(point.dot(lower)) * calf
    point
      .addScaledVector(backOfThigh, -0.76 * thighFold)
      .addScaledVector(backOfCalf, -0.76 * calfFold)
      .add(middle)
      .applyMatrix4(matrix.invert())
    position.setXYZ(i, point.x, point.y, point.z)
  }
}

export function westShade(w, o) {
  const a = o.actor
  const { b } = a
  const reference = portraitRig(w, a, 1, false, 'sit')
  const body = { ...reference.actor.body }
  const { origin } = body.face
  const model = new Model(w, a.u, a.v, 'У левой границы круга · зритель в тени')
  portrait(model, origin, 4, [0, 0, 0], {
    skin,
    size: 0.123,
    wig: 0x2b271b,
    length: 0.42,
    sitter: true,
  })
  const face = model.faces[0]
  finishProfile(model, face)
  Object.assign(face, {
    voice: ['sigh', 3.4, 0.023, period, 0.91],
    breathAt: sighAt,
    breathPeriod: period,
  })
  replacePortrait(w, o, model, body, { reference, skin, margin: 0.26 })
  b[27].elements[0] = 0.26

  // The other sitters hide this figure below the neck. Reconstruct the
  // weight on the seat, with both feet tucked in and the palms on the bank.
  const { position, joints } = o.geometry.attributes
  const supports = new Map([1, 15, 18, 21, 24, 25, 26].map((joint) => [joint, []]))
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    if (joint === 1 && position.getY(i) >= body.pelvis) continue
    supports.get(joint)?.push(i)
  }
  const point = new Vector3()
  const blended = new Vector3()
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const fixed = b.slice(19, 25).map(() => new Matrix4())
  const footZ = [0.467, 0.621]
  const palmBases = [
    palmTarget(body.arms[0], 1.29, [-0.338, 0.071, 0.075], [-0.19, -0.44, 0.87], [0.29, -1, -0.25]),
    palmTarget(body.arms[1], -0.11, [0.312, 0.071, -0.093], [0.24, -0.55, 0.8], [-0.17, -1, -0.27]),
  ]
  const palms = palmBases.map((palm) => palm.clone())
  const rolls = body.arms.map((arm, i) => armRoll(arm, i ? -0.14 : -0.18))

  function gap(...slots) {
    let clearance = Infinity
    for (const slot of slots) {
      for (const i of supports.get(slot)) {
        point.fromBufferAttribute(position, i)
        blended.copy(point).applyMatrix4(b[joints.getY(i)])
        point
          .applyMatrix4(b[slot])
          .lerp(blended, joints.getZ(i) / 255)
          .applyMatrix4(o.matrixWorld)
        clearance = Math.min(clearance, point.y - ground(point.x, point.z))
      }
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
    for (let pass = 0; pass < 2; pass++) {
      o.position.y += 0.003 - gap(1)
      o.updateWorldMatrix(true, false)
      for (const [i, { d, hip, knee, ankle, thigh }] of body.legs.entries()) {
        const foot = pivot(
          b[thigh + 2],
          rest,
          ankle,
          0,
          0.21 * d,
          0.018 * d,
          0.021 * d,
          0,
          footZ[i] - ankle[2]
        )
        foot.elements[13] += (0.003 - gap(thigh + 2)) / o.scale.y
        plant(b, thigh, hip, knee, ankle, rest, foot, [0.24 * d, 1, 0.1])
      }
    }
    for (let i = 0; i < fixed.length; i++) fixed[i].copy(b[19 + i])
    for (const [i, { id, finger }] of body.arms.entries()) {
      b[id + 2].copy(palmBases[i])
      b[finger].copy(palmBases[i])
      palms[i].copy(palmBases[i]).elements[13] += (0.0036 - gap(id + 2, finger)) / o.scale.y
    }
  }
  a.fitGround()

  const seat = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.119, origin[2] - 0.021]
  const aim = new Vector3()
  const inverse = new Matrix4()
  const target = new Vector3(X(523), ground(X(523), Z(404)) + 1.52, Z(404))
  const watchShow = (t) => pulse(t, 1.47, 3.84, 7.62, 10.36)
  a.focusTarget = target
  a.study = (t) => ({ fix: 0.63 * watchShow(MathUtils.euclideanModulo(t, period)) })

  function pose(actor, t, eye) {
    const phase = MathUtils.euclideanModulo(t, period)
    const watch = watchShow(phase)
    const inhale = pulse(phase, 11.31, 12.42, 12.57, 13.01)
    const exhale = pulse(phase, sighAt - 0.29, 12.97, 13.22, 14.36)
    const breath = 0.27 * Math.sin((phase * 3 * TAU) / period) + 0.43 * inhale - 0.34 * exhale
    b[31].elements[7] = breath
    for (let i = 0; i < fixed.length; i++) b[19 + i].copy(fixed[i])
    pivot(
      b[2],
      rest,
      seat,
      0.143 + 0.028 * watch - 0.018 * inhale,
      -0.044 + 0.033 * watch,
      -0.062,
      0,
      -0.011 + 0.0028 * breath
    )

    inverse.multiplyMatrices(o.matrixWorld, b[2]).invert()
    aim.copy(target).applyMatrix4(inverse).sub(point.fromArray(origin))
    const showYaw = Math.atan2(aim.x, aim.z)
    const showPitch = -Math.atan2(aim.y, Math.hypot(aim.x, aim.z))
    const yaw = MathUtils.lerp(0.32, showYaw, 0.76 * watch)
    const pitch = MathUtils.lerp(0.045, showPitch, 0.73 * watch) - 0.039 * inhale
    const elapsed = eye && actor.noticedAt != null ? t - actor.noticedAt : -1
    const glance = pulse(elapsed, 0.016, 0.14, 1.19, 2.02)
    const turn = pulse(elapsed, 0.18, 0.65, 1.33, 2.23)
    let visitorYaw = 0
    let visitorPitch = 0
    if (glance || turn) {
      aim.copy(eye).applyMatrix4(inverse).sub(point.fromArray(origin))
      const difference = Math.atan2(aim.x, aim.z) - yaw
      visitorYaw = clamp(Math.atan2(Math.sin(difference), Math.cos(difference)), -0.97, 0.72)
      visitorPitch = clamp(-Math.atan2(aim.y, Math.hypot(aim.x, aim.z)) - pitch, -0.39, 0.36)
    }
    const headYaw = yaw + 0.83 * turn * visitorYaw
    const headPitch = pitch + 0.78 * turn * visitorPitch
    pivot(b[3], b[2], neck, headPitch, headYaw, -0.073 + 0.031 * watch + 0.022 * turn)
    const blink = (at) => pulse(phase, at, at + 0.077, at + 0.124, at + 0.249)
    expression(
      b,
      face,
      Math.max(blink(1.08), blink(5.87), blink(10.14), blink(12.89), blink(16.49), blink(19.45)),
      clamp(1.96 * (yaw + watch * (1 - glance) * (showYaw - yaw) + glance * visitorYaw - headYaw), -1, 1),
      clamp(
        -1.82 * (pitch + watch * (1 - glance) * (showPitch - pitch) + glance * visitorPitch - headPitch),
        -1,
        1
      ),
      0.046 + 0.105 * watch + 0.19 * glance,
      0.018 + 0.064 * watch,
      0.088 + 0.51 * exhale,
      0.105 + 0.073 * watch,
      -0.082
    )
    actor.fixation = a.study(phase).fix * (1 - glance)

    for (const [i, { d, id, finger, shoulder, elbow, wrist }] of body.arms.entries()) {
      const hand = b[id + 2].copy(palms[i])
      b[finger].copy(hand)
      plant(b, id, shoulder, elbow, wrist, b[2], hand, [d, -0.18, -0.21])
      b[id].multiply(rolls[i])
    }
  }

  a.update = pose
  pose(a, 0)
  for (const leg of body.legs) shapeKnee(o, leg)
  fairShoulders(o, 26, null, 'axilla')
  supportedPose(w, a, () => {})
  return o
}
