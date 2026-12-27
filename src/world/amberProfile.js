import { MathUtils, Matrix4, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { blink, pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

export function fitAmberProfile(w, o, house) {
  const a = o.actor
  const { b, body } = a
  const { arms, face, legs } = body
  const waist = [body.hips, body.pelvis, 0]
  const [x, y, z] = face.origin
  const neck = body.neck ?? [x, y - 0.108, z - 0.018]
  const visitor = new Vector3()
  const gaze = new Vector3()
  const inverse = new Matrix4()
  const faceFrame = new Matrix4()
  const { clamp } = MathUtils
  const [left, right] = arms
  const leftPole = [-0.63, -0.12, -0.82]
  const rightPole = [0.7, 0.1, -0.76]
  const leftKnee = [-0.19, 0, 1]
  const rightKnee = [0.24, 0, 1]

  // Rest both soles on the flat inner floor, accounting for each mesh.
  const { position, joints } = o.geometry.attributes
  const sole = [Infinity, Infinity]
  for (let i = 0; i < position.count; i++) {
    const slot = joints.getX(i)
    if (slot === 21 || slot === 24) {
      const index = (slot - 21) / 3
      sole[index] = Math.min(sole[index], position.getY(i))
    }
  }
  const feet = legs.map((leg, i) => {
    const lift = (house.position.y + 0.64 - o.position.y) / o.scale.y - sole[i] + 0.00015
    return pivot(
      new Matrix4(),
      b[0],
      leg.ankle,
      0,
      i === 0 ? -0.07 : 0.13,
      0,
      0,
      lift,
      i === 0 ? 0.055 : -0.055
    )
  })

  supportedPose(w, a, (_, t, eye) => {
    const breath = Math.sin(t * 1.42 + a.phase)
    const answer = pulse(t % 23, 5.5, 6.4, 7.6, 8.9)
    const noticed = t - (a.noticedAt ?? -20)
    const glance = pulse(noticed, 0.06, 0.34, 1.24, 2.14)
    const turn = pulse(noticed, 0.18, 0.71, 1.31, 2.23)

    pivot(b[1], b[0], waist, 0, 0, 0.018, 0, -0.007, -0.008)
    pivot(b[2], b[1], waist, 0.06 + 0.014 * breath, -0.12, -0.03)
    inverse.copy(o.matrixWorld).invert()
    visitor.copy(eye).applyMatrix4(inverse).sub(gaze.fromArray(face.origin).applyMatrix4(b[2]))
    const yaw = Math.atan2(visitor.x, visitor.z)
    const pitch = -Math.atan2(visitor.y, Math.hypot(visitor.x, visitor.z))
    pivot(
      b[3],
      b[2],
      neck,
      0.28 - 0.031 * answer + turn * clamp(0.32 * pitch, -0.12, 0.16),
      -0.65 - 0.043 * answer + turn * clamp(0.42 * (yaw + 0.48), -0.13, 0.28),
      -0.065
    )

    // The listener looks past the doorway toward the figure outside.
    gaze.set(-2.25, 2.93 - 0.06 * answer, 3.82).add(house.position)
    gaze.lerp(eye, glance).applyMatrix4(inverse)
    faceFrame.multiplyMatrices(b[3], face.frame).invert()
    gaze.applyMatrix4(faceFrame)
    const across = clamp(Math.atan2(gaze.x, gaze.z), -0.69, 0.69)
    const up = clamp(1.5 * Math.atan2(gaze.y, Math.hypot(gaze.x, gaze.z)), -0.63, 0.57)
    expression(
      b,
      face,
      blink(t, a.id),
      across,
      up,
      0.025 + 0.08 * answer,
      0.023,
      0.027 + 0.019 * breath,
      0.13
    )

    // The arms descend out of view, with a small opening of the nearer hand.
    pivot(b[15], b[0], left.wrist, 0, 0, 0, 0.424 - 0.012 * answer, -0.394, -0.152)
    pivot(b[18], b[0], right.wrist, 0, 0, 0, 0.091, -1.063, -0.064 + 0.033 * answer)
    plant(b, 13, left.shoulder, left.elbow, left.wrist, b[2], b[15], leftPole)
    plant(b, 16, right.shoulder, right.elbow, right.wrist, b[2], b[18], rightPole)
    pivot(b[15], b[14], left.wrist, 0.09, -0.18, 0.07)
    pivot(b[18], b[17], right.wrist, -0.1, 0.1, -0.05)
    pivot(b[25], b[15], left.knuckle, 0.17, 0, 0.08)
    pivot(b[26], b[18], right.knuckle, 0.2 - 0.1 * answer, 0, 0.04)

    const [leftLeg, rightLeg] = legs
    b[21].copy(feet[0])
    b[24].copy(feet[1])
    plant(b, 19, leftLeg.hip, leftLeg.knee, leftLeg.ankle, b[1], b[21], leftKnee)
    plant(b, 22, rightLeg.hip, rightLeg.knee, rightLeg.ankle, b[1], b[24], rightKnee)
  })
}
