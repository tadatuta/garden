import { casting } from './cast.js'
import { nativePalm } from './nativeHand.js'
import { shoulderTurn } from './shoulderTurn.js'
import { fairShoulders } from './fairShoulders.js'
import { Euler, MathUtils, Matrix4, Vector3 } from 'three'
import { clamp, color, TAU } from '../paint.js'
import { actorAt, expression, eyes, plant } from './acting.js'
import { Model } from './art.js'
import { digit } from './extremities.js'
import { X, Z } from './map.js'
import { portrait } from './portrait.js'
import { perchPortrait, portraitRig } from './portraitBody.js'
import { bind, pivot, pulse } from './rig.js'
import { rings, sweep } from './sculpt.js'
import { supportedPose } from './supportedPose.js'

const skin = 0xe6cba1
const scale = 2.53
const period = 16.2
const breathAt = 8.62
const yaw = -1.04
const headPitch = -0.92
const headTurn = -0.12
const headRoll = 0.04
const lipWorld = new Vector3(-22.86, 3.62, 42.045)
const identity = new Matrix4()

function frame(out, at, along, outward) {
  const across = new Vector3().crossVectors(along, outward).normalize()
  return out.makeBasis(across, along, new Vector3().crossVectors(across, along)).setPosition(at)
}

function liftedHand(model, arm, handFrame) {
  const first = model.shapes.length
  const ivory = color(skin)
  const blush = color(0xc58b64)
  const back = [0, 0, 1]
  sweep(
    model,
    [
      [0, -0.025, 0, 0.018, 0.014],
      [0, -0.012, 0, 0.023, 0.018],
      [0, 0.012, 0, 0.026, 0.018],
      [0, 0.031, -0.002, 0.033, 0.019],
      [0, 0.057, 0.001, 0.038, 0.018],
      [-0.002, 0.076, 0.001, 0.035, 0.016],
      [-0.004, 0.094, -0.002, 0.029, 0.011],
      [-0.005, 0.103, -0.002, 0.016, 0.005],
    ],
    (_x, y, z) => ivory.clone().lerp(blush, clamp(0.16 + 2.8 * z - 0.42 * y)),
    model.world.cpu ? 12 : 18,
    back
  )
  nativePalm(model.shapes[first], casting(model), model.world.cpu ? 12 : 18, arm.d)

  for (const [i, length] of [0.057, 0.081, 0.092, 0.08].entries()) {
    const x = (i - 1.54) * 0.0187,
      y = 0.092 - 0.0044 * (i - 1.65) ** 2
    const spread = [-0.021, -0.014, -0.006, 0.012][i]
    const bend = [0.027, 0.012, 0.005, 0.018][i]
    digit(
      model,
      (t) => [x + spread * t, y + length * (t - 0.064 * t ** 3), 0.002 - bend * t ** 2],
      0.0087 + i * 0.00055,
      skin,
      back,
      0.86,
      1,
      4 - i
    )
  }
  digit(
    model,
    (t) => [0.023 + 0.041 * Math.sin(1.6 * t), 0.025 + 0.112 * t, 0.008 - 0.032 * t ** 2],
    0.013,
    skin,
    [0.6, 0, 0.8],
    0.86,
    1,
    0
  )
  arm.knuckle = new Vector3(-0.003, 0.085, -0.005).applyMatrix4(handFrame).toArray()
  for (const shape of model.shapes.slice(first)) {
    bind(shape, arm.id + 2, arm.finger, (_x, y) => 0.9 * MathUtils.smoothstep(y, 0.095, 0.155))
    shape.applyMatrix4(handFrame)
  }
}

// A low ridge of the inner rind supports the sitter. Its shallow lobes
// leave the space under the front opening free for the people below.
function lining(w, seatLift) {
  const m = new Model(w, 621, 929, 'Внутренний гребень розовой скорлупы')
  const dark = color(0x54201f),
    middle = color(0x79332b)
  const dye = (x, y, z) =>
    dark.clone().lerp(middle, 0.36 + 0.13 * Math.cos(14 * x + 17 * z) + 0.11 * Math.sin(9 * y - 21 * z))
  const rows = w.cpu ? 12 : 20
  const lobes = [
    [-22.05, 1.58, 40.66, 0.34, 0.366, 0.46, 1.28, seatLift],
    [-22.98, 1.341, 39.58, 0.34, 0.125, 0.4, 0.09],
    [-21.65, 1.312, 39.54, 0.32, 0.13, 0.42, 0.09],
    [-21.14, 2.153, 41.36, 0.74, 0.11, 0.25, 0.04],
  ]
  for (const [cx, cy, cz, rx, ry, rz, taper, lift = 0] of lobes) {
    rings(
      m,
      rows,
      w.cpu ? 22 : 36,
      (j, a) => {
        const t = (j / (rows - 1)) * Math.PI,
          y = -Math.cos(t)
        // The underside sweeps back over the head in the lower opening.
        const recess = taper > 1 ? MathUtils.smoothstep(-y, -0.91, -0.27) : 0
        const swept = taper * MathUtils.smoothstep(-y, 0.35, 1)
        const reach = recess * (1 - MathUtils.smoothstep(-y, 0.35, 1))
        const side = Math.sin(t) ** 0.75 * (1 + 0.045 * Math.sin(3 * a) * Math.sin(t))
        return [
          cx - X(621) + rx * (1 - 0.44 * recess) * side * Math.sin(a),
          // Raise just the bearing surface under the seated hip. Keep
          // the space above the head in the lower opening unchanged.
          cy + ry * y + lift * MathUtils.smoothstep(y, 0.27, 0.91),
          cz - Z(929) + rz * side * Math.cos(a) * (1 - 0.55 * reach) - swept - 0.39 * reach,
        ]
      },
      dye
    )
  }
  m.place(1, 0, 0, 0)
}

export function shellUpturned(w, o) {
  const a = o.actor
  const b = a.b
  const reference = portraitRig(w, a, 1, false, 'sit')
  const body = { ...reference.actor.body, arms: reference.actor.body.arms.map((arm) => ({ ...arm })) }
  const [raised, free] = body.arms
  const { origin } = body.face
  const pelvis = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.126, origin[2] - 0.024]
  const model = new Model(w, a.u, a.v, 'Розовая скорлупа · лицо у края пролома')
  portrait(model, origin, 1, [0, 0, 0], { size: 0.121, length: 0.49, wig: 0xa9844d, skin, sitter: true })
  model.wash(model.shapes[0], [602, 902, 17.1, 15.0], 0.045)
  const face = model.faces[0]
  Object.assign(face, {
    voice: ['sigh', 4.3, 0.046, period, 1.07],
    breathPeriod: period,
    breathAt,
  })

  // Turn the humerus as the elbow lifts past the chest.
  const twist = shoulderTurn(raised)
  const restWrist = new Vector3(...raised.wrist)
  const restAlong = restWrist
    .clone()
    .sub(new Vector3(...raised.elbow))
    .normalize()
  const rest = frame(new Matrix4(), restWrist, restAlong, new Vector3(0, 0, 1))
  liftedHand(model, raised, rest)
  const handInverse = rest.clone().invert()
  perchPortrait(w, o, reference, model, body, { arm: raised, skin, margin: 0.42 })
  o.rotation.set(0, yaw, 0, 'YXZ')
  o.scale.setScalar(scale)

  const lip = new Vector3(0, -0.49, 0.73).multiplyScalar(face.h).applyMatrix4(face.frame)
  const p = new Vector3(),
    target = new Vector3(),
    look = new Vector3(),
    visitorRay = new Vector3(),
    inverse = new Matrix4(),
    head = new Matrix4(),
    relative = new Matrix4(),
    faceInverse = new Matrix4(),
    angle = new Euler(0, 0, 0, 'YXZ'),
    headAngle = new Euler(0, 0, 0, 'YXZ'),
    pelvisBase = new Matrix4(),
    handAlong = new Vector3(),
    handOutward = new Vector3()
  const fallback = new Vector3(-23.11, 4.1, 42.28)
  a.focusTarget = () => actorAt(w, 607, 938) ?? fallback

  function alignHead(pitch, turn, roll) {
    head.makeRotationFromEuler(headAngle.set(pitch, turn, roll))
    angle.setFromRotationMatrix(relative.copy(b[2]).invert().multiply(head), 'YXZ')
    pivot(b[3], b[2], neck, angle.x, angle.y, angle.z)
  }
  function chest(inhale, ease) {
    pivot(pelvisBase, identity, pelvis, 0.115, -0.04, -0.11)
    pivot(b[1], identity, pelvis, 0.24, -0.075, -0.06, -0.09, 0.067, -0.145)
    pivot(
      b[2],
      pelvisBase,
      pelvis,
      0.74 - 0.005 * ease - 0.012 * inhale,
      -0.13,
      -0.35 + 0.005 * ease,
      0,
      0.005 * inhale
    )
  }

  chest(0, 0)
  alignHead(headPitch, headTurn, headRoll)
  o.position.set(0, 0, 0)
  o.updateWorldMatrix(true, false)
  o.position.copy(lipWorld).sub(p.copy(lip).applyMatrix4(b[3]).applyMatrix4(o.matrixWorld))
  o.updateWorldMatrix(true, false)
  inverse.copy(o.matrixWorld).invert()

  const feet = body.legs.map(() => new Matrix4())
  const ankles = [
    [-22.8, 1.66, 39.57],
    [-21.52, 1.64, 39.58],
  ]
  const kneePoles = [
    [-0.55, 0.65, 0.52],
    [0.62, 0.5, 0.55],
  ]
  for (const [i, { d, ankle }] of body.legs.entries()) {
    p.fromArray(ankles[i]).applyMatrix4(inverse)
    pivot(
      feet[i],
      identity,
      ankle,
      -0.12,
      d * 0.21,
      d * 0.05,
      p.x - ankle[0],
      p.y - ankle[1],
      p.z - ankle[2]
    )
  }
  const raisedPole = [-0.62, -0.67, -0.45]
  const freePole = [0.92, -0.16, 0.8]
  const wristWorld = new Vector3(-23.19, 3.32, 41.97)
  const freeWorld = new Vector3(-21.34, 2.47, 41.2)

  function pose(actor, t, visitor) {
    const time = t % period
    const attend = pulse(time, 4.69, 5.66, 7.26, 8.73)
    const answer = pulse(time, 7.78, 8.42, 9.02, 10.38)
    const ease = pulse(time, 10.98, 11.73, 12.89, 14.67)
    const breath =
      0.44 * Math.sin((3 * TAU * time) / period) +
      0.3 * pulse(time, 7.03, 7.77, 8.13, 8.65) -
      0.34 * answer
    b[31].elements[7] = breath
    chest(breath, ease)

    const elapsed = visitor && actor.noticedAt != null ? t - actor.noticedAt : -1
    const lead = pulse(elapsed, 0.018, 0.24, 1.24, 1.97)
    const turn = pulse(elapsed, 0.17, 0.56, 1.28, 2.08)
    const partner = a.focusTarget()
    if (partner.isVector3) target.copy(partner)
    else eyes(partner, target)
    alignHead(headPitch, headTurn, headRoll)
    faceInverse.multiplyMatrices(b[3], face.frame).invert().multiply(inverse)
    look.copy(target).applyMatrix4(faceInverse)
    const gazeYaw = clamp(Math.atan2(look.x, look.z), -0.53, 0.52)
    const gazePitch = clamp(-Math.atan2(look.y, Math.hypot(look.x, look.z)), -0.37, 0.4)
    let visitorYaw = 0,
      visitorPitch = 0
    if (lead || turn) {
      visitorRay.copy(visitor).applyMatrix4(faceInverse)
      visitorYaw = clamp(Math.atan2(visitorRay.x, visitorRay.z), -0.56, 0.59)
      visitorPitch = clamp(-Math.atan2(visitorRay.y, Math.hypot(visitorRay.x, visitorRay.z)), -0.43, 0.73)
    }
    alignHead(
      headPitch - 0.028 * attend + 0.045 * answer + 0.17 * turn * visitorPitch,
      headTurn + 0.089 * attend * gazeYaw + 0.21 * turn * visitorYaw,
      headRoll + 0.027 * attend - 0.024 * turn
    )
    const blinkAt = (at) => pulse(time, at, at + 0.082, at + 0.122, at + 0.268)
    expression(
      b,
      face,
      Math.max(blinkAt(2.67), blinkAt(6.21), blinkAt(9.07), 0.78 * blinkAt(9.43), blinkAt(13.84)),
      clamp(1.61 * gazeYaw * (1 - lead) + 1.3 * visitorYaw * lead, -1, 1),
      clamp(-1.42 * gazePitch * (1 - lead) - 1.09 * visitorPitch * lead, -1, 1),
      0.08 + 0.17 * attend + 0.11 * lead,
      0.032 + 0.11 * answer,
      0.12 + 0.39 * answer + 0.08 * attend,
      0.079 + 0.12 * ease,
      0.06 * attend - 0.08 * lead
    )
    a.fixation = (0.76 + 0.15 * attend) * (1 - lead)

    p.copy(wristWorld)
      .addScaledVector(handAlong.set(-0.027, 0.037, -0.01), attend)
      .addScaledVector(handAlong.set(-0.022, 0.003, 0.012), ease)
      .applyMatrix4(inverse)
    handAlong.set(-0.36 - 0.038 * attend, 0.874, 0.143 - 0.1 * ease).transformDirection(inverse)
    handOutward.set(0.05 - 0.073 * answer, 0.12, 1).transformDirection(inverse)
    const hand = b[raised.id + 2]
    frame(hand, p, handAlong, handOutward).multiply(handInverse)
    plant(b, raised.id, raised.shoulder, raised.elbow, raised.wrist, b[2], hand, raisedPole)
    b[raised.id].multiply(twist(-0.78 + 0.164 * attend))
    pivot(b[raised.finger], hand, raised.knuckle, -0.043 * attend + 0.085 * ease, 0.032 * answer, 0)

    p.copy(freeWorld).applyMatrix4(inverse)
    const other = b[free.id + 2]
    pivot(
      other,
      identity,
      free.wrist,
      0.18,
      -0.39,
      0.12,
      p.x - free.wrist[0],
      p.y - free.wrist[1],
      p.z - free.wrist[2]
    )
    plant(b, free.id, free.shoulder, free.elbow, free.wrist, b[2], other, freePole)
    pivot(b[free.finger], other, free.knuckle, 0.13, 0, 0)
    for (const [i, { thigh, hip, knee, ankle }] of body.legs.entries()) {
      b[thigh + 2].copy(feet[i])
      plant(b, thigh, hip, knee, ankle, b[1], feet[i], kneePoles[i])
    }
  }
  a.update = pose
  pose(a, 0)
  fairShoulders(o, 40, null, 'axilla')
  supportedPose(w, a, () => {})
  lining(w, body.nativeSkin ? 0.088 : 0)
  return o
}
