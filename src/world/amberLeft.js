import { MathUtils, Matrix4, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { sitterPigment } from './people.js'
import { blink, pivot, pulse } from './rig.js'
import { fitEggShoulders } from './eggShoulders.js'
import { supportedPose } from './supportedPose.js'

// Tiles 153 and 169. Cool, lowered lids and a long pale nose above the
// little red mouth. Only the brown crown is visible behind the forehead.
function portrait(w, o, face) {
  const tint = sitterPigment(w, o)
  const { position, joints } = o.geometry.attributes
  const p = new Vector3()
  const { smoothstep } = MathUtils
  const bell = (d) => Math.exp(-d * d)
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    if (bone >= 13 && bone <= 15) {
      // The second arm stays inside the chamber, below the shoulder.
      const shade = bone === 15 ? 0.31 : 0.38 + 0.62 * smoothstep(position.getY(i), 0.52, 0.63)
      tint.setXYZ(i, tint.getX(i) * shade, tint.getY(i) * shade, tint.getZ(i) * shade)
      continue
    }
    if (bone < 3 || bone > 12) continue
    p.fromBufferAttribute(position, i).applyMatrix4(face.inverse).divideScalar(face.h)
    const { x, y, z } = p
    const front = smoothstep(z, 0.19, 0.59)
    const hair = bone === 3 && joints.getY(i) === 2
    if (hair) {
      // Draw the hair back from the temples and tuck the ends at the nape.
      const sweep = front * smoothstep(y, -0.16, 0.39) * (1 - smoothstep(y, 0.58, 0.99))
      const fall = Math.max(0, -y - 0.33)
      p.y += 0.146 * sweep + 0.42 * fall
      p.z += 0.097 * fall * fall - 0.132 * sweep
      p.x = x * (1 - 0.09 * fall) - 0.065 * fall
      const sheen = 0.34 + 0.46 * smoothstep(y, -0.27, 1) + 0.07 * Math.sin(19 * x + 7 * y)
      tint.setXYZ(i, tint.getX(i) * sheen, tint.getY(i) * sheen * 1.12, tint.getZ(i) * sheen * 1.36)
    } else {
      const bridge = front * bell((x + 0.012) / 0.084) * bell((y + 0.146) / 0.225)
      const socket = front * bell((Math.abs(x) - 0.25) / 0.24) * bell((y - 0.076) / 0.145)
      const cheek = front * bell((x - 0.39) / 0.18) * bell((y + 0.21 - 0.19 * x) / 0.17)
      const lip = front * bell(x / 0.156) * bell((y + 0.49) / 0.059)
      p.z += 0.039 * bridge + 0.021 * cheek
      p.x *= 1 - 0.105 * lip
      const light = 0.94 + 0.12 * bridge - 0.17 * socket + 0.042 * cheek
      tint.setXYZ(
        i,
        tint.getX(i) * (light - 0.11 * socket + 0.18 * lip),
        tint.getY(i) * (light * 1.059 - 0.29 * lip - 0.064 * cheek),
        tint.getZ(i) * (light * 1.17 + 0.12 * socket - 0.22 * lip)
      )
    }
    p.multiplyScalar(face.h).applyMatrix4(face.frame)
    position.setXYZ(i, p.x, p.y, p.z)
  }
}

export function fitAmberLeft(w, o, house) {
  o.name = 'Лицо над чёрной кромкой'
  o.position.copy(house.position).add(new Vector3(-0.62, 6.322, 1.69))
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
  portrait(w, o, face)
  b[27].elements[0] = 0.26
  b[30].fromArray([
    0.12, -0.17, 0.28, 0.19, 0.08, 0.24, -0.33, -0.09, -0.18, 0.04, -0.21, 0.25, -0.36, -0.58, 0.02,
    -0.24,
  ])
  b[31].elements.splice(4, 3, 0.15, 0.62, -0.25)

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
  const visitor = new Vector3()
  const frame = new Matrix4()

  function pose(_, t, eye) {
    const { breathPeriod = 23, breathAt = 5.4 } = a.body.face
    const phase = t % breathPeriod
    const cue = a.study?.(t)
    const listen = cue?.fix ?? 0
    const sigh = pulse(phase - breathAt, -0.19, 0.08, 0.39, 1.27)
    const breath =
      -0.77 * Math.cos((10 * Math.PI * phase) / breathPeriod) + (cue?.breath ?? 0) - 0.23 * sigh
    b[31].elements[7] = breath
    const noticed = t - (a.noticedAt ?? -20)
    const glance = pulse(noticed, 0.04, 0.31, 1.07, 2.05)
    const turn = pulse(noticed, 0.17, 0.71, 1.28, 2.24)
    const follow = pulse(phase, 0.59, 0.84, 1.58, 2.52)
    const lift = pulse(phase, 0.78, 1.34, 1.82, 2.98)
    pivot(b[1], b[0], waist, 0, hipTurn)
    pivot(b[2], b[1], waist, 0.97 + 0.024 * breath, 0.12 - hipTurn, 0.14, 0, 0.004 * breath)
    const pitch = -0.83 - 0.088 * lift + 0.19 * listen + 0.034 * sigh
    const yaw = 0.17 + 0.12 * lift + 0.15 * listen
    const tilt = 0.41 - 0.046 * lift + 0.015 * breath
    pivot(b[3], b[2], neck, pitch, yaw, tilt)
    let across = 0,
      up = 0
    if (glance || turn) {
      frame.multiplyMatrices(o.matrixWorld, b[3]).multiply(face.frame).invert()
      visitor.copy(eye).applyMatrix4(frame)
      across = MathUtils.clamp(Math.atan2(visitor.x, visitor.z), -0.73, 0.73)
      up = MathUtils.clamp(Math.atan2(visitor.y, Math.hypot(visitor.x, visitor.z)), -0.59, 0.79)
      pivot(b[3], b[2], neck, pitch - 0.18 * turn * up, yaw + 0.23 * turn * across, tilt)
    }
    const closed = 0.51 - 0.36 * follow - 0.56 * listen - 0.32 * glance + 0.21 * sigh
    expression(
      b,
      face,
      MathUtils.lerp(Math.max(0, closed), 1, blink(t, a.id)),
      MathUtils.lerp(0.06 + 0.29 * follow + 0.36 * listen, across, glance),
      MathUtils.lerp(-0.62 + 0.31 * follow - 0.18 * listen, up, glance),
      (cue?.brow ?? 0) + 0.12 * follow,
      -0.047 + 0.06 * lift,
      0.064 + 0.017 * breath + 0.19 * sigh,
      0.24 - 0.1 * follow
    )

    pivot(b[15], b[0], resting.wrist, -0.04, -1.36, -0.13, -0.074, -0.517, -0.271)
    plant(b, 13, resting.shoulder, resting.elbow, resting.wrist, b[2], b[15], elbowInside)
    pivot(b[25], b[15], resting.knuckle, 0.14, 0, -0.1)

    // Keep the wrist still as the shoulder moves with the breath.
    b[18].copy(rim)
    plant(b, 16, braced.shoulder, braced.elbow, braced.wrist, b[2], b[18], elbowBeside)
    pivot(b[26], b[18], braced.knuckle, 0.19, 0, 0)

    // The turned hips and folded legs fit behind the lower rim.
    pivot(b[21], b[1], leftLeg.ankle, 0.034, 2.053, 0, 0.343, 0.008, -0.182)
    pivot(b[24], b[1], rightLeg.ankle, 0, -0.548, 0, -0.183, 0.004, -0.529)
    plant(b, 19, leftLeg.hip, leftLeg.knee, leftLeg.ankle, b[1], b[21], leftKnee)
    plant(b, 22, rightLeg.hip, rightLeg.knee, rightLeg.ankle, b[1], b[24], rightKnee)
  }
  pose(a, 0, house.position)
  fitEggShoulders(o, w.cpu ? 24 : 32)
  supportedPose(w, a, pose)
}
