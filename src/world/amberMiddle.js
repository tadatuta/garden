import { MathUtils, Matrix4, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { sitterPigment } from './people.js'
import { blink, pivot, pulse } from './rig.js'
import { fitEggShoulders } from './eggShoulders.js'
import { supportedPose } from './supportedPose.js'

// Atlas 153. The bead row crosses the high forehead. A short brown arc
// marks each lowered lid, with a warmer half-tone on the cheek at right.
function portrait(w, o, face, wrist) {
  const tint = sitterPigment(w, o)
  const { position, joints } = o.geometry.attributes
  const p = new Vector3()
  const { smoothstep } = MathUtils
  const bell = (d) => Math.exp(-d * d)
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    if (bone === 18) {
      // Uncurl the planted thumb as the heel of the palm takes weight.
      const thumb = smoothstep(wrist[0] - position.getX(i), 0.012, 0.029)
      position.setY(
        i,
        position.getY(i) + 0.016 * thumb * smoothstep(position.getZ(i) - wrist[2], 0.04, 0.1)
      )
    }
    if (bone >= 13 && bone <= 18) {
      // Both hands are deep inside the chamber, below the light at the lip.
      const value =
        bone < 16
          ? 0.34 + 0.55 * (1 - smoothstep(position.getZ(i), -0.09, 0.4))
          : (bone === 18 ? 0.19 : 0.33) + 0.56 * smoothstep(position.getY(i), 0, 0.65)
      tint.setXYZ(i, tint.getX(i) * value, tint.getY(i) * value, tint.getZ(i) * value)
      continue
    }
    if (bone < 3 || bone > 12) continue
    p.fromBufferAttribute(position, i).applyMatrix4(face.inverse).divideScalar(face.h)
    const { x, y, z } = p
    const front = smoothstep(z, 0.19, 0.57)
    if (bone === 3 && joints.getY(i) === 2) {
      // Comb the fringe up along the curve of the skull, off centre.
      const part = bell((x + 0.13 - 0.16 * y) / 0.11)
      const sweep = front * smoothstep(y, -0.12, 0.31) * (0.31 + 0.065 * part)
      p.y = 0.14 + (y - 0.14) * Math.cos(sweep) + 1.11 * (z + 0.057) * Math.sin(sweep)
      p.z = -0.057 + (z + 0.057) * Math.cos(sweep) - 0.9 * (y - 0.14) * Math.sin(sweep)
      p.x *= 1 - 0.065 * smoothstep(-y, 0, 0.4)
      const strand = Math.sin(33 * x + 9 * y - 3 * z)
      const light = 0.58 + 0.37 * smoothstep(y, -0.29, 0.88) + 0.065 * strand - 0.13 * part
      tint.setXYZ(i, tint.getX(i) * light, tint.getY(i) * light * 1.28, tint.getZ(i) * light * 1.09)
    } else {
      const brow = front * bell((x - 0.06) / 0.41) * bell((y - 0.44) / 0.25)
      const lid = front * bell((Math.abs(x) - 0.25) / 0.19) * bell((y - 0.044) / 0.112)
      const nose = front * bell((x + 0.01) / 0.098) * bell((y + 0.15) / 0.241)
      const cheek = front * bell((x - 0.269) / 0.21) * bell((y + 0.207 - x * 0.19) / 0.22)
      const lip = front * bell(x / 0.182) * bell((y + 0.49) / 0.08)
      p.z += 0.029 * nose + 0.027 * cheek + 0.021 * brow
      p.y -= 0.034 * nose
      p.x *= 1 - 0.11 * lip
      const light = 1.02 + 0.24 * brow - 0.18 * lid + 0.13 * nose - 0.19 * smoothstep(-y, 0.41, 0.79)
      tint.setXYZ(
        i,
        tint.getX(i) * (light + 0.19 * cheek + 0.11 * nose),
        tint.getY(i) * (light - 0.084 * cheek + 0.13 * lip),
        tint.getZ(i) * (light - 0.086 * lid + 0.14 * lip)
      )
    }
    p.multiplyScalar(face.h).applyMatrix4(face.frame)
    position.setXYZ(i, p.x, p.y, p.z)
  }
}

export function fitAmberMiddle(w, o, house) {
  o.name = 'Лицо в глубине окна'
  o.position.copy(house.position).add(new Vector3(0.06, 6.325, 1.08))
  o.rotation.y = -0.04

  const a = o.actor
  const { b, body } = a
  const { arms, face, hips, legs, pelvis } = body
  const waist = [hips, pelvis, 0]
  const [x, y, z] = face.origin
  const neck = body.neck ?? [x, y - 0.108, z - 0.018]
  // Protract the supporting shoulder slightly. The elbow can now clear
  // the tilted rib cage while the heel of the hand remains on the seat.
  const [left, far] = arms
  const right = { ...far, shoulder: far.shoulder.slice() }
  right.shoulder[0] += 0.016
  a.body = { ...body, arms: [left, right] }
  const [leftLeg, rightLeg] = legs
  const leftElbow = [-1, -0.56, -0.62]
  const rightElbow = [0.85, -0.13, -0.82]
  const leftKnee = [-0.56, 1, 0.12]
  const rightKnee = [0.19, 0.79, 0.48]
  const { clamp, lerp } = MathUtils
  const visitor = new Vector3()
  const frame = new Matrix4()
  portrait(w, o, face, right.wrist)
  b[27].elements[0] = 0.21
  b[30].fromArray([
    0.23, -0.28, 0.24, 0.12, -0.18, 0.28, -0.35, 0.05, -0.27, 0.17, -0.46, 0.24, 0.08, -0.51, -0.17,
    -0.09,
  ])
  b[31].elements.splice(4, 3, 0.29, 0.25, 0.42)

  // The two people at the rim hide the limbs. Fold the knees behind
  // them and carry the weight on the seat and the rear hand.
  pivot(b[21], b[0], leftLeg.ankle, 0, -0.28, 0, -0.028, 0, -0.294)
  pivot(b[24], b[0], rightLeg.ankle, 0, 0.1, 0, -0.098, 0, -0.528)
  pivot(b[18], b[0], right.wrist, -0.162, -0.04, 0, -0.051, -0.03, 0.296)
  b[26].copy(b[18])
  const supports = [18, 21, 24, 26].map((i) => [i, b[i].clone()])

  function pose(_, t, eye) {
    const { breathPeriod = 23, breathAt = 5.7 } = face
    const phase = t % breathPeriod
    const cue = a.study?.(t)
    const listen = cue?.fix ?? 0
    const sigh = pulse(phase - breathAt, -0.23, 0.09, 0.38, 1.42)
    const breath =
      0.71 * Math.sin((10 * Math.PI * phase) / breathPeriod) + (cue?.breath ?? 0) - 0.34 * sigh
    b[31].elements[7] = breath
    // The eyes open first towards the profile at right, then turn down
    // through the opening as the voices from the lower room answer.
    const glanceRight = pulse(phase, 0.46, 0.83, 1.74, 2.56)
    const lift = pulse(phase, 0.68, 1.46, 1.92, 3.22)
    const attentionTime = t - (a.noticedAt ?? -20)
    const glance = pulse(attentionTime, 0.045, 0.31, 1.21, 2.28)
    const turn = pulse(attentionTime, 0.17, 0.65, 1.39, 2.32)

    b[1].identity()
    pivot(
      b[2],
      b[1],
      waist,
      0.49 - 0.019 * breath + 0.057 * listen,
      -0.04 + 0.049 * lift,
      0.317,
      0,
      0.003 * breath
    )
    const pitch = -0.28 - 0.134 * lift + (cue?.pitch ?? 0) + 0.036 * sigh
    const yaw = 0.41 + 0.183 * lift - 0.093 * listen
    const tilt = -0.134 + 0.049 * lift + 0.014 * breath
    pivot(b[3], b[2], neck, pitch, yaw, tilt)
    let across = 0,
      up = 0
    if (glance || turn) {
      frame.multiplyMatrices(o.matrixWorld, b[3]).multiply(face.frame).invert()
      visitor.copy(eye).applyMatrix4(frame)
      across = clamp(Math.atan2(visitor.x, visitor.z), -0.74, 0.74)
      up = clamp(Math.atan2(visitor.y, Math.hypot(visitor.x, visitor.z)), -0.78, 0.66)
      pivot(b[3], b[2], neck, pitch - 0.27 * turn * up, yaw + 0.34 * turn * across, tilt)
    }
    const closed = lerp(0.94 - 0.77 * glanceRight - 1.53 * listen, 0.11, glance)
    expression(
      b,
      face,
      lerp(closed, 1, blink(t, a.id)),
      lerp(0.61 * glanceRight - 0.36 * listen, across, glance),
      lerp(-0.48 + 0.52 * glanceRight - 0.58 * listen, up, glance),
      (cue?.brow ?? 0) + 0.18 * glanceRight,
      (cue?.smile ?? 0) - 0.031,
      0.024 + 0.21 * sigh,
      0.12
    )

    for (const [i, matrix] of supports) b[i].copy(matrix)
    pivot(b[15], b[0], left.wrist, 0.51, -0.56, -0.28, -0.103, -0.34, -0.18)
    pivot(b[25], b[15], left.knuckle, 0.064 + 0.042 * sigh, 0, 0)
    plant(b, 13, left.shoulder, left.elbow, left.wrist, b[2], b[15], leftElbow)
    plant(b, 16, right.shoulder, right.elbow, right.wrist, b[2], b[18], rightElbow)
    plant(b, 19, leftLeg.hip, leftLeg.knee, leftLeg.ankle, b[1], b[21], leftKnee)
    plant(b, 22, rightLeg.hip, rightLeg.knee, rightLeg.ankle, b[1], b[24], rightKnee)
  }
  pose(a, 0, house.position)
  fitEggShoulders(o, w.cpu ? 24 : 32)
  supportedPose(w, a, pose)
}
