import { MathUtils, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { blink, drift, pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

export function fitAmberMiddle(w, o, house) {
  o.position.copy(house.position).add(new Vector3(0.06, 6.329, 1.08))
  o.rotation.y = -0.04

  const a = o.actor
  const { b, body } = a
  const { arms, face, hips, legs, pelvis } = body
  const waist = [hips, pelvis, 0]
  const [x, y, z] = face.origin
  const neck = body.neck ?? [x, y - 0.108, z - 0.018]
  const [left, right] = arms
  const [leftLeg, rightLeg] = legs
  const leftElbow = [-1, -0.56, -0.62]
  const rightElbow = [0.85, -0.13, -0.82]
  const leftKnee = [-0.38, 1, 0.12]
  const rightKnee = [0.19, 0.79, 0.48]
  const { clamp } = MathUtils
  const visitor = new Vector3()
  const head = new Vector3()

  // The two people at the rim hide the limbs. Fold the knees behind
  // them and carry the weight on the seat and the rear hand.
  pivot(b[21], b[0], leftLeg.ankle, 0, -0.28, 0, -0.028, 0, -0.294)
  pivot(b[24], b[0], rightLeg.ankle, 0, 0.1, 0, -0.098, 0, -0.528)
  pivot(b[18], b[0], right.wrist, 0, -0.04, 0, 0.002, 0.001, 0.235)
  b[26].copy(b[18])
  const supports = [18, 21, 24, 26].map((i) => [i, b[i].clone()])

  supportedPose(w, a, (_, t, eye) => {
    const breath = Math.sin(t * 1.519 + a.phase)
    const attentionTime = t - (a.noticedAt ?? -20)
    const glance = pulse(attentionTime, 0.045, 0.31, 1.21, 2.28)
    const turn = pulse(attentionTime, 0.17, 0.65, 1.39, 2.32)
    const cue = a.study?.(t)
    const listen = cue?.fix ?? 0
    const aside = 0.028 * drift(t, a.id, 13, 4.62)

    b[1].identity()
    pivot(b[2], b[1], waist, 0.49 + 0.016 * breath + 0.049 * listen, -0.04, 0.048, 0, 0.003 * breath)
    visitor.copy(eye)
    o.worldToLocal(visitor)
    visitor.sub(head.fromArray(face.origin).applyMatrix4(b[2]))
    const look = Math.atan2(visitor.x, visitor.z)
    const pitch = -Math.atan2(visitor.y, Math.hypot(visitor.x, visitor.z))
    pivot(
      b[3],
      b[2],
      neck,
      -0.23 + 0.055 * listen + turn * clamp(0.42 * (pitch - 0.44), -0.24, 0.12),
      0.33 + aside + turn * clamp(0.62 * look, -0.3, 0.3),
      -0.06
    )
    expression(
      b,
      face,
      0.15 + 0.85 * blink(t, a.id),
      aside + glance * clamp(1.24 * look, -0.63, 0.63),
      -0.63 + glance * clamp(0.83 - pitch, -0.13, 0.75),
      cue?.brow ?? 0,
      cue?.smile ?? 0,
      cue?.part ?? 0,
      0.27 - 0.15 * glance
    )

    for (const [i, matrix] of supports) b[i].copy(matrix)
    pivot(b[15], b[0], left.wrist, 0.51, -0.56, -0.28, -0.103, -0.34, -0.18)
    b[25].copy(b[15])
    plant(b, 13, left.shoulder, left.elbow, left.wrist, b[2], b[15], leftElbow)
    plant(b, 16, right.shoulder, right.elbow, right.wrist, b[2], b[18], rightElbow)
    plant(b, 19, leftLeg.hip, leftLeg.knee, leftLeg.ankle, b[1], b[21], leftKnee)
    plant(b, 22, rightLeg.hip, rightLeg.knee, rightLeg.ankle, b[1], b[24], rightKnee)
  })
}
