import { MathUtils, Matrix4, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { sitterPigment } from './people.js'
import { blink, pivot, pulse } from './rig.js'
import { fitEggShoulders } from './eggShoulders.js'
import { supportedPose } from './supportedPose.js'

// Tiles 153/169. A long, straight ridge above a small red mouth, a dark
// upper lid and an almost unbroken pale plane from cheek to temple.
function profile(w, o, face) {
  const tint = sitterPigment(w, o)
  const { position, joints } = o.geometry.attributes
  const p = new Vector3()
  const { smoothstep } = MathUtils
  const bell = (x) => Math.exp(-x * x)
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    if ((bone >= 13 && bone <= 18) || bone === 25 || bone === 26) {
      // Both hands are in the shadow behind the black rim.
      const shoulder = o.actor.body.arms[bone <= 15 || bone === 25 ? 0 : 1].shoulder
      p.fromBufferAttribute(position, i)
      const distance = Math.hypot(p.x - shoulder[0], p.y - shoulder[1], p.z - shoulder[2])
      const light = 1.15 - 0.76 * smoothstep(distance, 0.067, 0.34)
      tint.setXYZ(i, tint.getX(i) * light, tint.getY(i) * light, tint.getZ(i) * light)
      continue
    }
    if (bone < 3 || bone > 12) continue
    p.fromBufferAttribute(position, i).applyMatrix4(face.inverse).divideScalar(face.h)
    const { x, y, z } = p
    const front = smoothstep(z, 0.16, 0.59)
    if (bone === 3 && joints.getY(i) === 2) {
      // The far side disappears behind the jamb. Carry the hair back
      // from the visible temple and shorten it clear of the shoulder.
      const sweep = smoothstep(z, -0.16, 0.57) * (1 - smoothstep(y, 0.42, 0.97))
      const ends = Math.max(0, -y - 0.41)
      p.z -= 0.26 * sweep - 0.07 * ends
      p.y += 0.18 * sweep + 0.47 * ends
      p.x *= 1 - 0.083 * ends
      const light = 0.38 + 0.37 * smoothstep(y, -0.62, 0.93) + 0.055 * Math.sin(23 * x + 7 * z + 3 * y)
      tint.setXYZ(i, tint.getX(i) * light, tint.getY(i) * light * 1.13, tint.getZ(i) * light * 1.51)
    } else {
      const u = Math.abs(x)
      const bridge = front * bell(x / 0.098) * bell((y + 0.125) / 0.208)
      const tip = front * bell(x / 0.124) * bell((y + 0.266) / 0.085)
      const upper = front * bell((u - 0.263) / 0.195) * bell((y - 0.112 + 0.13 * u) / 0.079)
      const cheek = front * bell((u - 0.413) / 0.205) * bell((y + 0.226 - 0.2 * u) / 0.185)
      const lip = front * bell(x / 0.184) * bell((y + 0.49) / 0.076)
      const chin = front * bell(x / 0.214) * bell((y + 0.722) / 0.127)
      p.z += 0.05 * bridge + 0.043 * tip + 0.019 * lip + 0.026 * chin
      p.x *= 1 + 0.033 * cheek - 0.107 * lip
      p.y -= 0.024 * tip
      const light = 0.95 + 0.11 * bridge + 0.075 * cheek - 0.31 * upper + 0.045 * chin
      tint.setXYZ(
        i,
        tint.getX(i) * (light + 0.17 * lip + 0.078 * tip),
        tint.getY(i) * (1.042 * light - 0.27 * lip),
        tint.getZ(i) * (1.102 * light - 0.39 * lip + 0.08 * upper)
      )
    }
    p.multiplyScalar(face.h).applyMatrix4(face.frame)
    position.setXYZ(i, p.x, p.y, p.z)
  }
}

export function fitAmberRight(w, o, house) {
  o.name = 'Светлый профиль справа в верхнем окне'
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
  const { clamp, lerp } = MathUtils
  const across = (p) => clamp(Math.atan2(p.x, p.z), -0.72, 0.72)
  const up = (p) => clamp(1.7 * Math.atan2(p.y, Math.hypot(p.x, p.z)), -0.69, 0.64)
  profile(w, o, face)
  b[30].fromArray([
    -0.12, -0.17, 0.31, 0.19, -0.26, 0.36, -0.29, -0.14, -0.27, 0.19, -0.11, 0.24, -0.3, -0.47, 0.17,
    0.08,
  ])
  b[31].elements.splice(4, 3, 0.24, 0.47, -0.29)

  pivot(b[18], b[0], right.wrist, 0.68, 0.32, 0.115, 0.042, 0.13, 0.474)
  pivot(b[21], b[0], leftLeg.ankle, 0, -0.23, 0, 0.036, 0, -0.23)
  pivot(b[24], b[0], rightLeg.ankle, 0, -0.26, 0, 0.01, 0, -0.64)
  const rightHand = b[18].clone()
  const leftFoot = b[21].clone()
  const rightFoot = b[24].clone()

  function pose(_, t, eye) {
    const phase = t % 23
    const attend = pulse(phase, 0.51, 0.76, 1.82, 2.62)
    const lean = pulse(phase, 0.74, 1.54, 2.03, 3.26)
    const nod = pulse(phase, 5.64, 6.2, 6.34, 7.29)
    const breath = 0.73 * Math.sin((10 * Math.PI * phase) / 23) + 0.21 * lean - 0.18 * nod
    b[31].elements[7] = breath
    const noticed = t - (a.noticedAt ?? -20)
    const glance = pulse(noticed, 0.045, 0.34, 1.23, 2.24)
    const turn = pulse(noticed, 0.17, 0.69, 1.39, 2.27)

    b[1].identity()
    pivot(b[2], b[1], waist, 0.732 + 0.012 * breath + 0.029 * lean, -0.09, 0.342, 0, 0.003 * breath)
    const pitch = -0.946 + 0.072 * nod - 0.033 * lean
    const yaw = -0.195 + 0.085 * lean
    const tilt = -0.115 + 0.03 * lean
    pivot(b[3], b[2], neck, pitch, yaw, tilt)
    faceFrame.copy(o.matrixWorld).multiply(b[3]).multiply(face.frame).invert()
    if (turn) {
      visitor.copy(eye).applyMatrix4(faceFrame)
      const look = clamp(Math.atan2(visitor.x, visitor.z), -0.72, 1)
      const lift = clamp(Math.atan2(visitor.y, Math.hypot(visitor.x, visitor.z)), -0.65, 0.56)
      pivot(b[3], b[2], neck, pitch - 0.26 * lift * turn, yaw + 0.35 * look * turn, tilt)
      faceFrame.copy(o.matrixWorld).multiply(b[3]).multiply(face.frame).invert()
    }

    // Follow the left sitter with the eyes while keeping the painted profile.
    if (other) {
      const target = other.body.face
      gaze
        .set(0, target.h * (0.42 - 0.37 * attend), 0.58 * target.h)
        .applyMatrix4(target.frame)
        .applyMatrix4(other.b[target.slot])
        .applyMatrix4(other.o.matrixWorld)
    } else gaze.set(-0.72, 7.13, 2.23).add(house.position)
    gaze.applyMatrix4(faceFrame)
    visitor.copy(eye).applyMatrix4(faceFrame)
    expression(
      b,
      face,
      blink(t, a.id),
      lerp(across(gaze), across(visitor), glance),
      lerp(up(gaze), up(visitor), glance),
      0.057 + 0.14 * attend - 0.11 * nod,
      -0.036 + 0.085 * lean,
      0.103 + 0.035 * breath + 0.09 * nod,
      0.048 + 0.19 * nod
    )

    // Keep the weight on the seat and both feet as the chest leans in.
    b[18].copy(rightHand)
    b[26].copy(rightHand)
    b[21].copy(leftFoot)
    b[24].copy(rightFoot)
    pivot(b[15], b[0], left.wrist, 0.84, -0.186, 0.06, 0.03, -0.266, 0.067)
    pivot(b[25], b[15], left.knuckle, 0.13 + 0.08 * lean)
    plant(b, 13, left.shoulder, left.elbow, left.wrist, b[2], b[15], leftElbow)
    plant(b, 16, right.shoulder, right.elbow, right.wrist, b[2], b[18], rightElbow)
    plant(b, 19, leftLeg.hip, leftLeg.knee, leftLeg.ankle, b[1], b[21], leftKnee)
    plant(b, 22, rightLeg.hip, rightLeg.knee, rightLeg.ankle, b[1], b[24], rightKnee)
  }
  pose(a, 0, house.position)
  fitEggShoulders(o, w.cpu ? 24 : 32)
  supportedPose(w, a, pose)
}
