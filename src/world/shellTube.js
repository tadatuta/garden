import { fairShoulders } from './fairShoulders.js'
import { MathUtils, Matrix4, Vector3 } from 'three'
import { clamp, TAU } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { portrait } from './portrait.js'
import { perchPortrait, portraitRig } from './portraitBody.js'
import { pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

const skin = 0xead8b4
const scale = 1.81
const period = 16.48
const breathAt = 7.21
const identity = new Matrix4()
const tubeEnd = new Vector3(-24.6, 0.946, 44.84)

export function shellTube(w, o) {
  const a = o.actor
  const { b } = a
  const reference = portraitRig(w, a, 2, false, 'kneel')
  const body = { ...reference.actor.body }
  const { origin } = body.face
  const [raised, support] = body.arms
  const model = new Model(w, a.u, a.v, 'Розовый плод · лицо в прозрачной трубке')
  portrait(model, origin, 2, [0, 0, 0], {
    size: 0.123,
    length: 0.82,
    wig: 0xb59b64,
    skin,
    sitter: true,
  })
  const face = model.faces[0]
  Object.assign(face, {
    voice: ['sigh', 5.4, 0.052, period, 1.08],
    breathPeriod: period,
    breathAt,
  })
  perchPortrait(w, o, reference, model, body, { skin, margin: 0.32 })
  // In this deep lean the armpit has to follow the ribs. Bring the
  // upper torso and shoulder socket together before the two arm bends.
  const { position, joints } = o.geometry.attributes
  for (let i = 0; i < joints.count; i++) {
    const first = joints.getX(i)
    const second = joints.getY(i)
    if ((first === 1 && second === 2) || (first === 2 && second === 1)) {
      const y = position.getY(i) - body.pelvis
      const h = Math.cos(body.theta) * y + Math.sin(body.theta) * position.getZ(i)
      const chest = Math.round(255 * MathUtils.smoothstep(h, 0.105, 0.407))
      joints.setZ(i, second === 2 ? chest : 255 - chest)
    } else if (first === 1 && (second === 13 || second === 16)) joints.setX(i, 2)
    else if (second === 1 && (first === 13 || first === 16)) joints.setY(i, 2)
  }
  o.position.set(-22.76, 0.67, 41.1)
  o.rotation.set(0, -0.36, 0, 'YXZ')
  o.scale.setScalar(scale)
  o.updateWorldMatrix(true, false)

  const pelvis = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.123, origin[2] - 0.034]
  const inverse = o.matrixWorld.clone().invert()
  const head = new Matrix4()
  const faceInverse = new Matrix4()
  const pos = new Vector3()
  const gaze = new Vector3()
  const local = new Vector3()
  const target = new Vector3()
  const anchor = new Vector3(-22.4954, 1.194, 41.8159).applyMatrix4(inverse)
  const hand = new Matrix4()
  const along = new Vector3(...support.wrist).sub(new Vector3(...support.elbow)).normalize()
  const palm = new Vector3(-1, 0, 0.18)
  palm.addScaledVector(along, -palm.dot(along)).normalize().applyAxisAngle(along, 0.23)
  const across = new Vector3().crossVectors(along, palm)
  const braceBind = new Matrix4()
    .makeBasis(across, along, palm)
    .setPosition(...support.wrist)
    .invert()
  const tangent = new Vector3(-0.194, 0, -0.981).transformDirection(inverse)
  const inward = new Vector3(-0.174, -1, 1.073).transformDirection(inverse)
  tangent.addScaledVector(inward, -inward.dot(tangent)).normalize()
  across.crossVectors(tangent, inward)
  const brace = new Matrix4().makeBasis(across, tangent, inward).setPosition(anchor).multiply(braceBind)

  // Each ankle is fitted to a different slope of the concave shell.
  const kneeling = [
    [-0.025, 0.181, -0.28, 0.047, -0.024, -0.001, -0.092, -0.28],
    [0.007, 0.022, -0.121, 0.008, -0.006, 0.001, 0.05, -0.363],
  ]
  const feet = body.legs.map(({ thigh, ankle }, i) => {
    const [x, y, z, pitch, yaw, roll] = kneeling[i]
    const foot = new Matrix4()
    pivot(foot, identity, ankle, pitch, yaw, roll, x, y, z)
    b[thigh + 2].copy(foot)
    return foot
  })
  const kneePoles = kneeling.map(([, , , , , , side, slope]) => [side, slope, 1])
  a.focusTarget = () => tubeEnd

  function pose(actor, t, visitor) {
    const frame = t % period
    const peer = pulse(frame, 2.44, 4.17, 5.42, 6.56)
    const release = pulse(frame, 6.09, 6.93, 7.42, 8.96)
    const settle = pulse(frame, 9.68, 11.09, 12.19, 14.41)
    const breath = 0.39 * Math.sin((TAU * frame * 3) / period) + 0.24 * release - 0.19 * settle
    b[31].elements[7] = breath
    pivot(b[1], identity, pelvis, 0.08, 0.02, 0, 0, -0.057, -0.07)
    pivot(
      b[2],
      b[1],
      pelvis,
      0.89 + 0.027 * peer - 0.019 * settle,
      -0.022 + 0.043 * peer,
      -0.031,
      0,
      0.004 * breath,
      0.018 * peer
    )
    for (const [i, { thigh, hip, knee, ankle }] of body.legs.entries())
      plant(b, thigh, hip, knee, ankle, b[1], feet[i], kneePoles[i])

    const noticed = visitor != null && actor.noticedAt != null ? t - actor.noticedAt : -1
    const eyes = pulse(noticed, 0.028, 0.24, 1.19, 2.16)
    const turn = pulse(noticed, 0.18, 0.53, 1.36, 2.24)
    let yaw = 0,
      pitch = 0
    if (turn) {
      pos.copy(visitor).applyMatrix4(inverse)
      local.fromArray(neck).applyMatrix4(b[2])
      pos.sub(local)
      yaw = clamp(Math.atan2(pos.x, pos.z), -0.4, 0.52)
      pitch = clamp(-Math.atan2(pos.y, Math.hypot(pos.x, pos.z)), -0.25, 0.32)
    }
    pivot(
      b[3],
      b[2],
      neck,
      -0.73 + 0.028 * peer - 0.11 * turn + 0.37 * pitch * turn,
      0.31 - 0.102 * peer + 0.31 * yaw * turn,
      0.48 - 0.049 * peer - 0.072 * turn
    )
    head.multiplyMatrices(o.matrixWorld, b[3]).multiply(face.frame)
    gaze.copy(tubeEnd)
    if (eyes) gaze.lerp(visitor, 0.83 * eyes)
    gaze.applyMatrix4(faceInverse.copy(head).invert())
    const blinkAt = (at) => pulse(frame, at, at + 0.07, at + 0.111, at + 0.235)
    expression(
      b,
      face,
      Math.max(blinkAt(1.28), blinkAt(5.81), blinkAt(8.92), 0.72 * blinkAt(9.19), blinkAt(14.01)),
      clamp((1.42 * gaze.x) / Math.max(0.24, gaze.z), -0.82, 0.82),
      clamp((1.49 * gaze.y) / Math.max(0.24, gaze.z), -0.79, 0.79),
      0.19 + 0.16 * peer + 0.11 * eyes,
      0.25 + 0.12 * settle,
      0.09 + 0.31 * release,
      0.15 + 0.07 * peer,
      0.075 - 0.04 * eyes
    )
    actor.fixation = (0.64 + 0.22 * peer) * (1 - eyes)

    // The visible hand lifts by the cheek. The other palm carries
    // the small forward shift against the inside of the shell.
    target
      .set(-0.148 - 0.017 * settle, -0.102 - 0.019 * settle, -0.044 - 0.012 * peer)
      .add(local.fromArray(origin))
      .applyMatrix4(b[3])
      .add(local.set(-0.101, -0.033, -0.041))
    pivot(
      hand,
      identity,
      raised.wrist,
      -0.61,
      -0.29,
      0.64 + 0.085 * settle,
      target.x - raised.wrist[0],
      target.y - raised.wrist[1],
      target.z - raised.wrist[2]
    )
    b[raised.id + 2].copy(hand)
    plant(b, raised.id, raised.shoulder, raised.elbow, raised.wrist, b[2], hand, [-0.16, 0.05, -1])
    pivot(b[raised.finger], hand, raised.knuckle, 0.073 + 0.15 * settle)

    b[support.id + 2].copy(brace)
    b[support.finger].copy(brace)
    plant(
      b,
      support.id,
      support.shoulder,
      support.elbow,
      support.wrist,
      b[2],
      brace,
      [0.749, 0.659, 0.064]
    )
  }

  a.update = pose
  pose(a, 0)
  fairShoulders(o, 14, null, 'axilla')
  supportedPose(w, a, () => {})
  return o
}
