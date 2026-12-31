import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three'
import { clamp } from '../paint.js'
import { expression } from './acting.js'
import { Model } from './art.js'
import { fairShoulders } from './fairShoulders.js'
import { person } from './people.js'
import { portrait } from './portrait.js'
import { perchPortrait } from './portraitBody.js'
import { pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

const name = 'На ветке над пятнистым панцирем'
const skin = 0xcba382
const period = 16.42
const sighAt = 10.36
const rest = new Matrix4()
const forward = new Vector3(0, 0, 1)
const up = new Vector3(0, 1, 0)
const vec = (point) => new Vector3(...point)

function basis(at, along, normal) {
  const y = along.clone().normalize()
  const x = new Vector3().crossVectors(y, normal).normalize()
  return new Matrix4().makeBasis(x, y, new Vector3().crossVectors(x, y)).setPosition(at)
}

export function westHanger(w, shell) {
  shell.updateWorldMatrix(true, false)
  const scale = 1.12
  const o = person(w, 496.75, 361, scale, 0, 'open', 1, shell.position.y + 2.3, 0, 0, false)
  const a = o.actor
  const { b } = a
  const body = { ...a.body }
  const { origin } = body.face
  const portraitModel = new Model(w, a.u, a.v, name)
  portrait(portraitModel, origin, 1, [0, 0, 0], {
    skin,
    wig: 0x5e462a,
    length: 0.39,
    size: 0.13,
    sitter: true,
  })
  const face = portraitModel.faces[0]
  Object.assign(face, {
    voice: ['sigh', 3.65, 0.026, period, 0.94],
    breathAt: sighAt,
    breathPeriod: period,
  })
  perchPortrait(w, o, o, portraitModel, body, { skin, margin: 0.32 })

  const pelvis = new Vector3(body.hips, body.pelvis, 0)
  const centre = shell.localToWorld(new Vector3(0.488, 2.375, 0.22))
  o.quaternion.setFromRotationMatrix(
    basis(centre, new Vector3(0.14, -0.985, 0.04), new Vector3(0.27, 0.07, 0.96))
  )
  o.scale.setScalar(scale)
  o.position.copy(centre).sub(pelvis.clone().multiplyScalar(scale).applyQuaternion(o.quaternion))
  o.updateWorldMatrix(true, false)

  const inverse = o.matrixWorld.clone().invert()
  const local = (point) => shell.localToWorld(vec(point)).applyMatrix4(inverse)
  const direction = (point) =>
    vec(point).transformDirection(shell.matrixWorld).transformDirection(inverse)
  const fixed = b.slice(19, 25).map(() => new Matrix4())
  for (const { d, hip, knee, ankle, thigh } of body.legs) {
    const paintedLeft = d > 0
    const hipAt = vec(hip),
      kneeBind = vec(knee),
      ankleBind = vec(ankle)
    const upper = kneeBind.clone().sub(hipAt)
    const lower = ankleBind.clone().sub(kneeBind)
    // The branch passes through the two knee folds. The shins turn behind it
    // at different depths and both feet continue left in the painted view.
    const kneeAt = local(paintedLeft ? [0.414, 2.877, 0.047] : [0.582, 2.895, 0.047])
    const shin = direction(paintedLeft ? [-0.53, -0.48, -0.69] : [-0.44, -0.41, -0.8])
    const ankleAt = kneeAt.clone().addScaledVector(shin, lower.length())
    const femur = kneeAt.clone().sub(hipAt)
    const thighBone = fixed[thigh - 19]
    const calfBone = fixed[thigh - 18]
    const footBone = fixed[thigh - 17]
    thighBone
      .copy(basis(hipAt, femur, shin.clone().negate()))
      .scale(new Vector3(1, femur.length() / upper.length(), 1))
      .multiply(basis(hipAt, upper, forward).invert())
    calfBone.copy(basis(kneeAt, shin, femur)).multiply(basis(kneeBind, lower, forward).invert())
    const toes = direction(paintedLeft ? [-0.91, 0.05, -0.41] : [-0.87, -0.03, -0.49])
    const footTurn = new Quaternion().setFromUnitVectors(
      forward.clone().transformDirection(calfBone),
      toes
    )
    const instep = up.clone().transformDirection(calfBone).applyQuaternion(footTurn)
    footBone.copy(basis(ankleAt, instep, toes)).multiply(basis(ankleBind, up, forward).invert())
  }

  // Under load the inner thighs flatten together. Draw the medial skin
  // away from the other leg and soften the compressed side of each fold.
  const { position, joints } = o.geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const primary = joints.getX(i)
    const secondary = joints.getY(i)
    const leg = body.legs.find(({ thigh }) =>
      [primary, secondary].some((bone) => bone >= thigh && bone < thigh + 3)
    )
    if (!leg) continue
    const x = position.getX(i)
    const y = position.getY(i)
    const z = position.getZ(i)
    const h = body.pelvis - y
    const medial =
      (1 - MathUtils.smoothstep(leg.d * (x - body.hips), 0.027, 0.106)) *
      MathUtils.smoothstep(h, 0.019, 0.085) *
      (1 - MathUtils.smoothstep(h, 0.164, 0.301))
    const back = 1 - MathUtils.smoothstep(z - leg.knee[2], -0.043, -0.016)
    const bend = (1 - MathUtils.smoothstep(Math.abs(y - leg.knee[1]), 0.027, 0.148)) * back
    position.setXYZ(i, x + leg.d * 0.028 * medial, y, z + 0.025 * bend)
  }

  const arms = body.arms.map(({ d, id, finger, shoulder, elbow, wrist, knuckle }) => {
    const paintedLeft = d > 0
    const start = vec(shoulder),
      joint = vec(elbow),
      end = vec(wrist)
    const along = joint.clone().sub(start)
    const lower = end.clone().sub(joint)
    const palm = new Vector3(-d, 0, 0.18)
    const axis = lower.clone().normalize()
    palm
      .addScaledVector(axis, -palm.dot(axis))
      .normalize()
      .applyAxisAngle(axis, 0.56 * d)
    const humerus = direction(paintedLeft ? [-0.95, 0.027, 0.32] : [0.986, 0.075, -0.148])
    const forearm = direction(paintedLeft ? [-0.945, -0.22, 0.24] : [0.926, 0.146, 0.35])
    const fingers = direction(paintedLeft ? [-0.86, -0.35, 0.35] : [0.91, 0.34, 0.24])
    const forearmFacing = direction(paintedLeft ? [-0.08, -0.17, 1] : [-0.08, 0.23, 1])
    return {
      d,
      id,
      finger,
      start,
      knuckle: vec(knuckle),
      humerus,
      forearm,
      fingers,
      forearmFacing,
      palm,
      length: along.length(),
      reach: lower.length(),
      upperBind: basis(start, along, forward).invert(),
      lowerBind: basis(joint, lower, forward).invert(),
      handBind: basis(end, axis, palm).invert(),
      curlAxis: new Vector3().crossVectors(axis, palm).normalize(),
    }
  })

  const target = shell.localToWorld(new Vector3(0.17, 1.22, 0.52))
  const look = (t) => pulse(t, 2.03, 3.57, 5.09, 7.86)
  const nape = [origin[0], origin[1] - 0.1, origin[2] - 0.015]
  const headFrame = new Matrix4()
  const aim = new Vector3()
  const point = new Vector3()
  a.focusTarget = target
  a.study = (t) => ({ fix: 0.48 * look(MathUtils.euclideanModulo(t, period)) })

  function pose(actor, t, eye) {
    const phase = MathUtils.euclideanModulo(t, period)
    const check = look(phase)
    const inhale = pulse(phase, 8.79, 9.98, 10.26, 10.56)
    const exhale = pulse(phase, sighAt - 0.29, 10.49, 10.74, 11.39)
    const breath = 0.27 * Math.sin((phase * 3 * Math.PI * 2) / period) + 0.55 * inhale - 0.41 * exhale
    b[31].elements[7] = breath
    for (let i = 0; i < fixed.length; i++) b[19 + i].copy(fixed[i])
    pivot(
      b[2],
      rest,
      pelvis.toArray(),
      -0.057 + 0.024 * inhale,
      -0.49 + 0.041 * check,
      0.042 + 0.021 * breath
    )

    headFrame.multiplyMatrices(o.matrixWorld, b[2]).invert()
    aim.copy(target).applyMatrix4(headFrame).sub(point.fromArray(origin))
    const targetYaw = Math.atan2(aim.x, aim.z)
    const targetPitch = -Math.atan2(aim.y, Math.hypot(aim.x, aim.z))
    const yaw = 0.24 + 0.32 * check * clamp(targetYaw - 0.24, -0.48, 0.52)
    const pitch = -0.09 + 0.25 * check * clamp(targetPitch + 0.09, -0.43, 0.43)
    const noticed = eye && actor.noticedAt != null ? t - actor.noticedAt : -1
    const glance = pulse(noticed, 0.03, 0.17, 1.16, 1.94)
    const turn = pulse(noticed, 0.16, 0.62, 1.24, 2.27)
    let visitorYaw = 0
    let visitorPitch = 0
    if (glance || turn) {
      aim.copy(eye).applyMatrix4(headFrame).sub(point.fromArray(origin))
      const difference = Math.atan2(aim.x, aim.z) - yaw
      visitorYaw = clamp(Math.atan2(Math.sin(difference), Math.cos(difference)), -0.63, 0.69)
      visitorPitch = clamp(-Math.atan2(aim.y, Math.hypot(aim.x, aim.z)) - pitch, -0.47, 0.32)
    }
    pivot(
      b[3],
      b[2],
      nape,
      pitch + 0.68 * turn * visitorPitch,
      yaw + 0.77 * turn * visitorYaw,
      -0.22 + 0.08 * turn + 0.024 * exhale
    )
    const blink = (at) => pulse(phase, at, at + 0.069, at + 0.105, at + 0.215)
    expression(
      b,
      face,
      Math.max(blink(1.96), blink(5.81), blink(10.28), blink(13.77)),
      clamp(
        1.81 * (check * (targetYaw - yaw) * (1 - glance) + (glance - 0.77 * turn) * visitorYaw),
        -1,
        1
      ),
      clamp(
        -1.65 * (check * (targetPitch - pitch) * (1 - glance) + (glance - 0.68 * turn) * visitorPitch),
        -1,
        1
      ),
      0.15 + 0.15 * check + 0.33 * glance - 0.09 * exhale,
      0.085 - 0.057 * exhale,
      0.075 + 0.57 * exhale,
      0.09 + 0.12 * inhale,
      -0.065
    )
    actor.fixation = a.study(t).fix * (1 - glance)

    for (const arm of arms) {
      const { d, id, finger, upperBind, lowerBind, handBind } = arm
      const start = arm.start.clone().applyMatrix4(b[2])
      const elbow = start.clone().addScaledVector(arm.humerus, arm.length)
      const wrist = elbow.clone().addScaledVector(arm.forearm, arm.reach)
      const handDirection = arm.fingers.clone().addScaledVector(up, 0.045 * d * check - 0.025 * breath)
      b[id].copy(basis(start, arm.humerus, forward)).multiply(upperBind)
      b[id + 1].copy(basis(elbow, arm.forearm, arm.forearmFacing)).multiply(lowerBind)
      const palm = arm.palm
        .clone()
        .transformDirection(b[id + 1])
        .applyAxisAngle(arm.forearm, d * 0.14)
      b[id + 2].copy(basis(wrist, handDirection, palm)).multiply(handBind)
      b[finger].makeRotationAxis(arm.curlAxis, 0.035 + 0.067 * exhale)
      b[finger].setPosition(point.copy(arm.knuckle).sub(arm.knuckle.clone().applyMatrix4(b[finger])))
      b[finger].premultiply(b[id + 2])
    }
  }
  a.update = pose
  pose(a, 0)
  fairShoulders(o, 22, null, 'hip')
  supportedPose(w, a, () => {})
  return o
}
