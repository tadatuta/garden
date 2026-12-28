import { Matrix4, Vector3 } from 'three'
import { clamp, TAU } from '../paint.js'
import { actorAt, expression, eyes, plant } from './acting.js'
import { Model } from './art.js'
import { terrainY } from './grove.js'
import { height } from './map.js'
import { portrait } from './portrait.js'
import { portraitRig, replacePortrait } from './portraitBody.js'
import { pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

const skin = 0xe6d0a9
const cycle = 16.48
const breathAt = 8.62
const rest = new Matrix4()
const placements = [
  [-0.137, 0.118, -0.17, -0.19, 0.012],
  [0.129, -0.131, 0.093, 0.16, -0.011],
]

export function edgeListener(w, o, pear) {
  const a = o.actor
  const { b } = a
  const reference = portraitRig(w, a, 2, false)
  const source = reference.actor.body
  const body = { ...source }
  const { origin } = source.face
  const model = new Model(w, a.u, a.v, 'У края сада · слушатель за поднятой рукой')
  portrait(model, origin, 2, [0, 0, 0], {
    skin,
    size: 0.124,
    wig: 0x9d8259,
    length: 0.71,
    sitter: true,
  })
  const face = model.faces[0]
  Object.assign(face, {
    voice: ['sigh', 5.2, 0.045, cycle, 0.97],
    breathAt,
    breathPeriod: cycle,
  })
  replacePortrait(w, o, model, body, { reference, skin, margin: 0.26 })
  a.pose = 'open'
  o.position.set(-30.84, 0, 39.81)
  o.rotation.set(0, -0.16, 0)
  o.scale.setScalar(2.55)

  const floor = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const { position, joints } = o.geometry.attributes
  const soles = [[], []]
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    if (joint === 21 || joint === 24) soles[(joint - 21) / 3].push(i)
  }
  const point = new Vector3()
  const feet = [new Matrix4(), new Matrix4()]
  a.fitGround = () => {
    const { x, z } = o.position
    o.position.y = floor(x, z) + 0.044
    o.updateWorldMatrix(true, false)
    for (const [i, { ankle }] of body.legs.entries()) {
      const [fx, fz, pitch, yaw, roll] = placements[i]
      const foot = pivot(feet[i], rest, ankle, pitch, yaw, roll, fx - ankle[0], 0, fz - ankle[2])
      let gap = Infinity
      for (const j of soles[i]) {
        point.fromBufferAttribute(position, j).applyMatrix4(foot).applyMatrix4(o.matrixWorld)
        gap = Math.min(gap, point.y - floor(point.x, point.z))
      }
      foot.elements[13] += (0.0025 - gap) / o.scale.y
    }
    const collider = w.blocks?.[a.collider]
    if (collider) {
      collider[0] = x
      collider[1] = z
    }
  }
  a.fitGround()

  const pelvis = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.119, origin[2] - 0.018]
  const inverse = new Matrix4()
  const hand = new Matrix4()
  const look = new Vector3()
  const live = new Vector3()
  let paintedGaze
  a.focusTarget = () => (pear ??= actorAt(w, 499, 892))
  a.study = (t) => ({
    fix:
      0.58 * pulse(t % cycle, 0.32, 1.38, 14.88, 16.11) + 0.22 * pulse(t % cycle, 2.12, 3.38, 4.78, 6.14),
  })

  function pose(actor, t, eye) {
    const frame = ((t % cycle) + cycle) % cycle
    const listen = pulse(frame, 2.12, 3.38, 4.78, 6.14)
    const nod = pulse(frame, 4.29, 4.68, 4.86, 5.51)
    const lift = pulse(frame, 6.96, 8.22, 8.8, 10.36)
    const inhale = pulse(frame, 7.13, 8.21, 8.43, 8.84)
    const exhale = pulse(frame, breathAt - 0.29, 8.72, 9.03, 9.72)
    const breath = 0.29 * Math.sin((frame * 3 * TAU) / cycle) + 0.41 * inhale - 0.25 * exhale
    b[31].elements[7] = breath

    pivot(b[1], rest, pelvis, 0.005, -0.023, 0.014 - 0.011 * lift, 0.009, 0.002, -0.008)
    for (const [i, { hip, knee, ankle, thigh, d }] of body.legs.entries()) {
      b[thigh + 2].copy(feet[i])
      plant(b, thigh, hip, knee, ankle, b[1], feet[i], [d * 0.13, 0, 1])
    }
    pivot(
      b[2],
      b[1],
      pelvis,
      0.018 + 0.018 * listen,
      -0.038 - 0.024 * listen,
      0.045 - 0.024 * lift,
      0,
      0.003 * breath
    )

    const noticed = eye && actor.noticedAt != null ? t - actor.noticedAt : -1
    const glance = pulse(noticed, 0.03, 0.2, 1.26, 2.03)
    const headTurn = pulse(noticed, 0.14, 0.56, 1.4, 2.28)
    inverse.multiplyMatrices(o.matrixWorld, b[2]).invert()
    const peer = a.focusTarget()
    if (peer) {
      const target = peer.body.face
      paintedGaze ??= new Vector3().fromArray(target.origin).applyMatrix4(peer.b[target.slot])
      const follow = pulse(frame, 0.32, 1.38, 14.88, 16.11)
      look.copy(paintedGaze).applyMatrix4(peer.o.matrixWorld).lerp(eyes(peer, live), follow)
    } else look.set(-31.94, o.position.y + 4.28, 41.26)
    look.applyMatrix4(inverse).sub(point.fromArray(origin))
    const aimYaw = clamp(Math.atan2(look.x, look.z), -0.9, 0.2)
    const aimPitch = clamp(-Math.atan2(look.y, Math.hypot(look.x, look.z)), -0.29, 0.32)
    let visitorYaw = aimYaw
    let visitorPitch = aimPitch
    if (glance || headTurn) {
      look.copy(eye).applyMatrix4(inverse).sub(point.fromArray(origin))
      visitorYaw += clamp(Math.atan2(look.x, look.z) - aimYaw, -0.61, 1.08)
      visitorPitch += clamp(-Math.atan2(look.y, Math.hypot(look.x, look.z)) - aimPitch, -0.42, 0.42)
    }
    const yaw = -0.082 + 0.76 * aimYaw - 0.055 * listen + 0.82 * headTurn * (visitorYaw - aimYaw)
    const pitch = 0.016 + 0.63 * aimPitch + 0.082 * nod + 0.74 * headTurn * (visitorPitch - aimPitch)
    pivot(b[3], b[2], neck, pitch, yaw, -0.061 - 0.034 * listen + 0.051 * headTurn)
    const blink = (at) => pulse(frame, at, at + 0.079, at + 0.12, at + 0.252)
    expression(
      b,
      face,
      Math.max(blink(1.21), blink(5.18), blink(9.62), blink(13.48)),
      clamp(1.85 * (aimYaw + glance * (visitorYaw - aimYaw) - yaw), -1, 1),
      clamp(-1.76 * (aimPitch + glance * (visitorPitch - aimPitch) - pitch), -1, 1),
      0.06 + 0.32 * listen + 0.12 * glance,
      0.018 + 0.13 * lift,
      0.08 + 0.54 * exhale,
      0.056 + 0.09 * listen,
      -0.14 - 0.11 * listen
    )
    actor.fixation = a.study(frame).fix * (1 - glance)

    // The canvas hides both arms below the neck. One hand rises a
    // little as he breathes out. The elbows stay near the flanks.
    for (const arm of body.arms) {
      const { d, id, shoulder, elbow, wrist, finger, knuckle } = arm
      const gesture = d < 0 ? lift : 0
      pivot(
        hand,
        rest,
        wrist,
        -0.061 + 0.32 * gesture,
        d * (0.07 + 0.14 * gesture),
        -d * (0.052 + 0.16 * gesture),
        d * (0.129 + 0.009 * gesture),
        (d < 0 ? 0.064 : 0.122) + 0.058 * gesture,
        (d < 0 ? 0.024 : -0.073) + 0.043 * gesture
      )
      b[id + 2].multiplyMatrices(b[2], hand)
      plant(b, id, shoulder, elbow, wrist, b[2], b[id + 2], [d, 0, d < 0 ? -0.19 : 0.17])
      pivot(b[finger], b[id + 2], knuckle, 0.035 + 0.12 * gesture, 0, d * 0.03 * gesture)
    }
  }
  a.update = pose
  pose(a, 0)
  supportedPose(w, a, () => {})
  return o
}
