import { MathUtils, Matrix4, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { fitEggShoulders } from './eggShoulders.js'
import { sitterPigment } from './people.js'
import { pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

// The visible leg emerges from warm shadow into a narrow pale light.
// The hair and the far arm are inferred inside the dark hollow.
function glaze(w, o) {
  const tint = sitterPigment(w, o)
  const { position, joints } = o.geometry.attributes
  const { face, legs } = o.actor.body
  const p = new Vector3()
  const smooth = MathUtils.smoothstep
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    const bone = joints.getX(i)
    const foot = 1 - smooth(p.y, 0.08, 0.22)
    const hand = bone === 14 || bone === 15 ? 1 - smooth(p.y, 0.792, 1.076) : 0
    const light = smooth(p.z, -0.12, 0.115)
    const outside = 1 - smooth(p.y, 0.31, 0.96)
    const knee = (1 - smooth(Math.abs(p.y - legs[0].knee[1]), 0.014, 0.162)) * light
    let value = 0.49 + 0.16 * light + 0.25 * outside + 0.24 * hand
    let warm = 0.52 * knee + 0.84 * foot + 0.89 * hand
    if (bone === 3 && joints.getY(i) === 2) {
      // The loose ends fall back from the cheek onto the nacre.
      p.applyMatrix4(face.inverse).divideScalar(face.h)
      const ends = smooth(-p.y, 0.42, 1.52)
      p.z -= 0.35 * ends
      p.x *= 1 + 0.09 * ends
      value = 0.29 + 0.4 * smooth(p.z, -0.81, 0.42)
      p.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, p.x, p.y, p.z)
    } else if (bone >= 3 && bone <= 12) {
      p.applyMatrix4(face.inverse).divideScalar(face.h)
      value = 0.53 + 0.29 * smooth(p.z, 0.11, 0.72)
      warm = 0.38 * (1 - smooth(Math.abs(p.y + 0.24), 0.04, 0.2))
    }
    tint.setXYZ(
      i,
      tint.getX(i) * value * (1 + 0.06 * warm),
      tint.getY(i) * value * (1 - 0.14 * warm),
      tint.getZ(i) * value * (0.97 - 0.18 * warm)
    )
  }
}

export function fitPassenger(w, o) {
  const actor = o.actor
  const { b, body } = actor
  actor.carrier = true
  glaze(w, o)
  b[27].fromArray([
    0.21, -0.08, 0.16, 0.13, 0.23, -0.26, -0.16, -0.25, 0, -1, 0, -2, -0.18, 0.3, -0.17, 4.29,
  ])
  b[30].fromArray([
    -0.08, -0.27, 0.48, 0.11, 0.29, 0.14, -0.27, 0.27, -0.34, 0.24, 0, 0.26, -0.24, 0.12, 0, 0.32,
  ])
  b[31].elements.splice(0, 7, 0.04, 0.16, 0.19, -0.26, -0.09, -0.23, 0.36)
  const shell = w.scene.getObjectByName('Две створки мидии')
  o.updateWorldMatrix(true, false)
  const inverse = o.matrixWorld.clone().invert()
  shell.updateWorldMatrix(true, false)
  const local = new Matrix4().multiplyMatrices(inverse, shell.matrixWorld)
  const pelvis = [body.hips, body.pelvis, 0]
  const [x, y, z] = body.face.origin
  const neck = [x, y - 0.108, z - 0.018]
  const [near, far] = body.arms
  const { shoulder, elbow, wrist, id, finger } = near
  const forward = new Vector3(...wrist).sub(new Vector3(...elbow)).normalize()
  const palm = new Vector3(1, 0, 0.18)
  const across = new Vector3()
  palm.addScaledVector(forward, -palm.dot(forward)).normalize().applyAxisAngle(forward, 0.07)
  const bind = new Matrix4()
    .makeBasis(forward, palm, across.crossVectors(forward, palm))
    .setPosition(...wrist)
    .invert()
  const lip = new Vector3()
  const anchor = new Vector3()
  const frame = new Matrix4()
  let lid
  function grip() {
    // The lid is built after the figure. Start the shoulder fitting from
    // the wrist at rest, then follow the very same vertex through the lift.
    if (!lid) {
      lid = shell.getObjectByName('Верхняя створка мидии')
      if (lid) lip.fromBufferAttribute(lid.geometry.attributes.position, 24 * 73 + 28)
    }
    if (lid) {
      frame.multiplyMatrices(inverse, lid.matrixWorld)
      anchor.set(0.046, -0.165, 0.118).add(lip)
    } else {
      frame.copy(local)
      anchor.set(-1.0621, 2.9329, 1.4419)
    }
    anchor.applyMatrix4(frame)
    forward.set(-0.24, 0.96, -0.18).transformDirection(frame)
    palm.set(0, 0, -1).transformDirection(frame)
    palm.addScaledVector(forward, -palm.dot(forward)).normalize()
    b[id + 2]
      .makeBasis(forward, palm, across.crossVectors(forward, palm))
      .setPosition(anchor)
      .multiply(bind)
    b[finger].copy(b[id + 2])
    plant(b, id, shoulder, elbow, wrist, b[2], b[id + 2], [1, 0, -0.63], true)
  }

  function pose(a, t, eye) {
    const { breathPeriod = 12.8, breathAt = 4.23 } = a.body.face
    const s = t % breathPeriod
    const cue = a.study?.(t)
    const attention = pulse(t - (a.noticedAt ?? -10), 0.07, 0.45, 1.33, 2.05)
    const listen = (cue?.fix ?? 0) * (1 - attention)
    const lift = pulse(s, 1.4, 2.04, 2.51, 3.8)
    const sigh = pulse(s - breathAt, -0.26, 0.05, 0.32, 1.25)
    const air = 0.41 * Math.sin((6 * Math.PI * s) / breathPeriod) + (cue?.breath ?? 0) - 0.36 * sigh
    b[31].elements[7] = air
    b[27].elements[10] = 0.49 * lift
    b[1].identity()
    pivot(b[2], b[1], pelvis, 0.005 * air, 0.19 + 0.02 * lift, -0.015, 0, 0.031, -0.008)
    let glance = 0
    if (attention) {
      anchor.copy(eye).applyMatrix4(inverse).sub(across.fromArray(body.face.origin))
      glance = (attention * anchor.x) / Math.max(0.01, Math.hypot(anchor.x, anchor.z))
    }
    pivot(b[3], b[2], neck, 0.12 - 0.15 * listen, -0.05 - 0.23 * listen + 0.18 * glance, 0.034 * sigh)
    const blink = (at) => pulse(s, at, at + 0.07, at + 0.13, at + 0.29)
    expression(
      b,
      body.face,
      Math.max(blink(1.67), blink(breathAt + 0.37), blink(9.84)),
      -0.09 - pulse(s, 2.04, 2.38, 2.64, 3.3) * 0.36 * (1 - attention) + 0.49 * glance,
      0.09 + 0.62 * listen,
      cue?.brow ?? 0,
      cue?.smile ?? 0,
      (cue?.part ?? 0) + 0.27 * sigh,
      0.14 * sigh
    )
    // The near calf and the far heel bear on different parts of the rolled lip.
    for (const { hip, knee, ankle, thigh, d } of body.legs) {
      const front = d < 0
      anchor.set(front ? 3.53 : 3.26, front ? 2.128 : 2.174, front ? 1.04 : 0.32).applyMatrix4(local)
      pivot(
        b[thigh + 2],
        b[0],
        ankle,
        front ? 0.59 - 0.04 * sigh : 0.55 + 0.092 * lift,
        d * 0.17,
        d * 0.07,
        anchor.x - ankle[0],
        anchor.y - ankle[1],
        anchor.z - ankle[2]
      )
      plant(b, thigh, hip, knee, ankle, b[1], b[thigh + 2], front ? [0.13, 0, 1] : [0.26, 0, 1])
    }
    // The hidden elbow rests below the shoulder on the slope of the nacre.
    anchor.set(1.22, 2.07, 0.04).applyMatrix4(local)
    pivot(
      b[far.id + 2],
      b[0],
      far.wrist,
      0.47,
      -0.22,
      0.17,
      anchor.x - far.wrist[0],
      anchor.y - far.wrist[1],
      anchor.z - far.wrist[2]
    )
    pivot(b[far.finger], b[far.id + 2], far.knuckle, 0, 0, 0.18 * sigh)
    plant(b, far.id, far.shoulder, far.elbow, far.wrist, b[2], b[far.id + 2], [1, 0, -1.82])
    grip()
  }
  pose(actor, 0)
  fitEggShoulders(o, w.cpu ? 24 : 32)
  supportedPose(w, actor, pose)
}
