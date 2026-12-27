import { Matrix4, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { blink, pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

export function fitAmberLeft(w, o, house) {
  o.position.copy(house.position).add(new Vector3(-0.62, 6.329, 1.69))
  o.rotation.y = -0.18
  o.updateWorldMatrix(true, false)
  house.updateWorldMatrix(true, false)

  const a = o.actor
  const { b, body } = a
  const { face, hips, pelvis } = body
  const waist = [hips, pelvis, 0]
  const [x, y, z] = face.origin
  const neck = body.neck ?? [x, y - 0.108, z - 0.018]
  const [resting, braced] = body.arms
  const [leftLeg, rightLeg] = body.legs

  // Locate the planted wrist in the shell frame, including the dark lip.
  const local = new Matrix4().copy(o.matrixWorld).invert().multiply(house.matrixWorld)
  const wrist = new Vector3(-0.2, 6.443, 2.466).applyMatrix4(local)
  const delta = wrist.sub(new Vector3(...braced.wrist))
  const elbowInside = [-0.81, -0.2, -1]
  const elbowBeside = [0.83, -0.31, -0.5]
  const hipTurn = 0.192
  const hipAxis = new Vector3(0, 1, 0)
  const leftKnee = new Vector3(-1, 0.3, 0.09).applyAxisAngle(hipAxis, hipTurn).toArray()
  const rightKnee = new Vector3(1, 0.22, 0.08).applyAxisAngle(hipAxis, hipTurn).toArray()

  const rim = new Matrix4()
  pivot(rim, b[0], braced.wrist, 0.048, -0.42, -0.07, ...delta)

  supportedPose(w, a, (_, t) => {
    const breath = Math.sin(t * 1.373 + a.phase)
    const attention = pulse(t - (a.noticedAt ?? -20), 0.04, 0.54, 1.21, 2.21)
    pivot(b[1], b[0], waist, 0, hipTurn)
    pivot(b[2], b[1], waist, 0.97 + 0.024 * breath, 0.12 - hipTurn, 0.14, 0, 0.004 * breath)
    pivot(b[3], b[2], neck, -0.68 - 0.11 * attention, 0.18 + 0.14 * attention, 0.31)
    expression(b, face, 0.22 + 0.78 * blink(t, a.id), 0.04, -0.7 + 0.37 * attention, 0, 0, 0.021, 0.31)

    pivot(b[15], b[0], resting.wrist, -0.04, -1.36, -0.13, -0.074, -0.465, -0.271)
    plant(b, 13, resting.shoulder, resting.elbow, resting.wrist, b[2], b[15], elbowInside)
    pivot(b[25], b[15], resting.knuckle, 0.14, 0, -0.1)

    // Keep the wrist still as the shoulder moves with the breath.
    b[18].copy(rim)
    plant(b, 16, braced.shoulder, braced.elbow, braced.wrist, b[2], b[18], elbowBeside)
    pivot(b[26], b[18], braced.knuckle, 0.19, 0, 0)

    // The turned hips and folded legs fit behind the lower rim.
    pivot(b[21], b[1], leftLeg.ankle, 0.034, 2.053, 0, 0.343, 0.015, -0.182)
    pivot(b[24], b[1], rightLeg.ankle, 0, -0.548, 0, -0.183, 0, -0.529)
    plant(b, 19, leftLeg.hip, leftLeg.knee, leftLeg.ankle, b[1], b[21], leftKnee)
    plant(b, 22, rightLeg.hip, rightLeg.knee, rightLeg.ankle, b[1], b[24], rightKnee)
  })
}
