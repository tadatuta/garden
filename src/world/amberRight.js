import { MathUtils, Matrix4, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { blink, drift, pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

export function fitAmberRight(w, o, house) {
  o.position.copy(house.position).add(new Vector3(0.49, 6.329, 1.84))
  o.rotation.y = -0.7

  const a = o.actor
  const { b, body } = a
  const { arms, face, hips, legs, pelvis } = body
  const waist = [hips, pelvis, 0]
  const [x, y, z] = face.origin
  const neck = body.neck ?? [x, y - 0.108, z - 0.018]
  const [left, right] = arms
  const [leftLeg, rightLeg] = legs
  const leftElbow = [0.029, -0.067, 0.29]
  const rightElbow = [0.404, 0.128, -0.356]
  const leftKnee = [-0.61, 0.36, 0.53]
  const rightKnee = [0.37, 0.16, 0.9]
  const other = w.cast.find((sitter) => sitter?.u === 1065 && sitter.v === 764)
  const visitor = new Vector3()
  const gaze = new Vector3()
  const faceFrame = new Matrix4()
  const inverse = new Matrix4()
  const { clamp } = MathUtils

  pivot(b[18], b[0], right.wrist, 0, 0.026, 0.268, 0.09, 0.197, 0.441)
  pivot(b[21], b[0], leftLeg.ankle, 0, -0.23, 0, 0.036, 0, -0.23)
  pivot(b[24], b[0], rightLeg.ankle, 0, -0.26, 0, 0.01, 0, -0.64)
  const rightHand = b[18].clone()
  const leftFoot = b[21].clone()
  const rightFoot = b[24].clone()

  supportedPose(w, a, (_, t, eye) => {
    const breath = Math.sin(t * 1.482 + a.phase)
    const noticed = t - (a.noticedAt ?? -20)
    const glance = pulse(noticed, 0.045, 0.34, 1.23, 2.24)
    const turn = pulse(noticed, 0.17, 0.69, 1.39, 2.27)
    const aside = 0.032 * drift(t, a.id, 8, 4.72)

    b[1].identity()
    pivot(b[2], b[1], waist, 0.66 + 0.018 * breath, -0.1, 0.29, 0, 0.003 * breath)
    inverse.copy(o.matrixWorld).invert()
    visitor.copy(eye).applyMatrix4(inverse).sub(gaze.fromArray(face.origin).applyMatrix4(b[2]))
    const yaw = Math.atan2(visitor.x, visitor.z)
    const pitch = -Math.atan2(visitor.y, Math.hypot(visitor.x, visitor.z))
    pivot(
      b[3],
      b[2],
      neck,
      -0.69 + 0.016 * breath + turn * clamp(0.32 * pitch, -0.18, 0.12),
      -0.17 + aside + turn * clamp(0.43 * (yaw + 0.61), -0.16, 0.32),
      -0.11
    )

    // Follow the left sitter with the eyes while keeping the painted profile.
    if (other) {
      if (other.headPoint) gaze.copy(other.headPoint)
      else gaze.fromArray(other.body.face.origin)
      gaze.applyMatrix4(other.o.matrixWorld)
    } else gaze.set(-0.72, 7.13, 2.23).add(house.position)
    gaze.lerp(eye, glance).applyMatrix4(inverse)
    faceFrame.multiplyMatrices(b[3], face.frame).invert()
    gaze.applyMatrix4(faceFrame)
    const across = clamp(Math.atan2(gaze.x, gaze.z), -0.7, 0.7)
    const up = clamp(1.7 * Math.atan2(gaze.y, Math.hypot(gaze.x, gaze.z)), -0.69, 0.64)
    expression(b, face, blink(t, a.id), across, up, 0.02, 0.021, 0.016, 0.12)

    // Keep the weight on the seat and both feet as the chest leans in.
    b[18].copy(rightHand)
    b[26].copy(rightHand)
    b[21].copy(leftFoot)
    b[24].copy(rightFoot)
    pivot(b[15], b[0], left.wrist, 0.84, -0.186, 0.06, 0.03, -0.266, 0.067)
    b[25].copy(b[15])
    plant(b, 13, left.shoulder, left.elbow, left.wrist, b[2], b[15], leftElbow)
    plant(b, 16, right.shoulder, right.elbow, right.wrist, b[2], b[18], rightElbow)
    plant(b, 19, leftLeg.hip, leftLeg.knee, leftLeg.ankle, b[1], b[21], leftKnee)
    plant(b, 22, rightLeg.hip, rightLeg.knee, rightLeg.ankle, b[1], b[24], rightKnee)
  })
}
