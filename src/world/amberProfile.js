import { MathUtils, Matrix4, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { sitterPigment } from './people.js'
import { blink, pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

// Tiles 169 and 185. The light on the forehead continues into the hair.
// Only a narrow rim of darker curls shows behind the exposed ear.
function portrait(w, o, face) {
  const tint = sitterPigment(w, o)
  const { position, joints } = o.geometry.attributes
  const { smoothstep } = MathUtils
  const p = new Vector3()
  const bell = (d) => Math.exp(-d * d)
  const sole = [Infinity, Infinity]
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    if (bone === 21 || bone === 24) {
      const side = (bone - 21) / 3
      sole[side] = Math.min(sole[side], position.getY(i))
    }
    if (bone <= 2 || (bone >= 13 && bone <= 18)) {
      // The reach template has a raised arm. Let the light fall away
      // along the arm now that the wrist is down inside the room.
      let light = 1
      if (bone >= 13) {
        const shoulder = o.actor.body.arms[bone < 16 ? 0 : 1].shoulder
        p.fromBufferAttribute(position, i)
        const reach = Math.hypot(p.x - shoulder[0], p.y - shoulder[1], p.z - shoulder[2])
        light = 1.15 - 0.68 * smoothstep(reach, 0.08, 0.54)
      }
      const cool = smoothstep(position.getY(i), 1.04, 1.41)
      tint.setXYZ(
        i,
        tint.getX(i) * light,
        tint.getY(i) * light * (1 + 0.12 * cool),
        tint.getZ(i) * light * (1 + 0.29 * cool)
      )
      continue
    }
    if (bone < 3 || bone > 12) continue
    p.fromBufferAttribute(position, i).applyMatrix4(face.inverse).divideScalar(face.h)
    const { x, y, z } = p
    const front = smoothstep(z, 0.19, 0.62)
    if (bone === 3 && joints.getY(i) === 2) {
      const sweep = smoothstep(z, -0.23, 0.53) * (1 - smoothstep(y, 0.31, 1.13))
      const ends = Math.max(0, 0.12 - y)
      p.y += 0.26 * sweep + 0.35 * ends
      p.z -= 0.41 * sweep + 0.16 * smoothstep(z, -0.57, 0) * (1 - smoothstep(y, 0.07, 0.43))
      p.z += 0.13 * smoothstep(-z, 0.51, 1.03) * (1 - smoothstep(y, -0.57, -0.19))
      p.x *= 0.96 - 0.09 * ends
      const stroke = Math.sin(23 * x + 8 * y - 4 * Math.sin(4 * z + y))
      const light = 0.64 + 0.37 * smoothstep(y, -0.52, 0.81) + 0.051 * stroke
      const gold = light * (0.32 + 1.19 * tint.getX(i))
      tint.setXYZ(i, gold, gold * 0.929, gold * 0.762)
    } else {
      const bridge = front * bell(x / 0.1) * bell((y + 0.136) / 0.26)
      const eye = front * bell((Math.abs(x) - 0.26) / 0.18) * bell((y - 0.084) / 0.138)
      const cheek = front * bell((x - 0.41) / 0.22) * bell((y + 0.25 - 0.19 * x) / 0.22)
      const lip = front * bell(x / 0.21) * bell((y + 0.49) / 0.063)
      const chin = front * bell(x / 0.24) * bell((y + 0.73) / 0.128)
      const fleck = front * bell((x + 0.039) / 0.031) * bell((y - 0.56) / 0.022)
      p.z += 0.034 * bridge + 0.037 * cheek + 0.038 * chin
      p.y -= 0.032 * bridge + 0.068 * x * lip
      p.x *= 1 - 0.09 * smoothstep(-y, 0.21, 0.84)
      const light = 1.018 + 0.104 * bridge + 0.078 * cheek + 0.08 * chin - 0.18 * eye - 0.82 * fleck
      tint.setXYZ(
        i,
        tint.getX(i) * (light + 0.24 * lip),
        tint.getY(i) * (1.107 * light - 0.25 * lip),
        tint.getZ(i) * (1.269 * light - 0.29 * lip - 0.07 * eye)
      )
    }
    p.multiplyScalar(face.h).applyMatrix4(face.frame)
    position.setXYZ(i, p.x, p.y, p.z)
  }
  return sole
}

export function fitAmberProfile(w, o, house) {
  o.name = 'Светлый профиль в нижнем проёме'
  const a = o.actor
  const { b, body } = a
  const { arms, face, legs } = body
  const waist = [body.hips, body.pelvis, 0]
  const [x, y, z] = face.origin
  const neck = body.neck ?? [x, y - 0.108, z - 0.018]
  const visitor = new Vector3()
  const gaze = new Vector3()
  const bearer = w.cast.find((sitter) => sitter?.u === 1068 && sitter.v === 776)
  const faceFrame = new Matrix4()
  const { clamp, lerp } = MathUtils
  const [left, right] = arms
  const leftPole = [-0.63, -0.12, -0.82]
  const rightPole = [0.7, 0.1, -0.76]
  const leftKnee = [-0.19, 0, 1]
  const rightKnee = [0.24, 0, 1]

  const sole = portrait(w, o, face)
  b[27].elements.splice(0, 2, 0.21, -0.24)
  b[30].fromArray([
    -0.11, -0.23, 0.23, 0.19, -0.23, 0.29, 0.03, -0.17, -0.19, 0.16, -0.37, 0.24, 0.07, -0.19, 0.12,
    -0.11,
  ])
  b[31].elements.splice(4, 3, 0.17, 0.42, -0.31)

  // Rest both soles on the flat inner floor, accounting for each mesh.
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
    const { breathPeriod = 23, breathAt = 7.3 } = a.body.face
    const phase = t % breathPeriod
    const cue = a.study?.(t)
    const answer = pulse(phase, 5.73, 6.57, 7.22, 8.92)
    const open = pulse(phase, 6.01, 6.78, 7.62, 8.96)
    const sigh = pulse(phase - breathAt, -0.17, 0.14, 0.38, 1.14)
    const breath =
      0.74 * Math.sin((10 * Math.PI * phase) / breathPeriod - 1.28) + (cue?.breath ?? 0) - 0.32 * sigh
    b[31].elements[7] = breath
    const noticed = t - (a.noticedAt ?? -20)
    const glance = pulse(noticed, 0.06, 0.34, 1.24, 2.14)
    const turn = pulse(noticed, 0.18, 0.71, 1.31, 2.23)

    pivot(b[1], b[0], waist, 0, 0, 0.018, 0, -0.007, -0.008)
    pivot(b[2], b[1], waist, 0.06 - 0.013 * breath + 0.022 * answer, -0.12, -0.03, 0, 0.003 * breath)
    const pitch = 0.29 + (cue?.pitch ?? 0) + 0.097 * answer + 0.023 * sigh
    const yaw = -0.55 + (cue?.yaw ?? 0) - 0.083 * answer
    const tilt = -0.213 + 0.074 * answer + 0.014 * breath
    pivot(b[3], b[2], neck, pitch, yaw, tilt)
    faceFrame.copy(o.matrixWorld).multiply(b[3]).multiply(face.frame).invert()
    if (turn) {
      visitor.copy(eye).applyMatrix4(faceFrame)
      const side = clamp(Math.atan2(visitor.x, visitor.z), -0.68, 0.89)
      const lift = clamp(Math.atan2(visitor.y, Math.hypot(visitor.x, visitor.z)), -0.62, 0.55)
      pivot(b[3], b[2], neck, pitch - 0.22 * turn * lift, yaw + 0.32 * turn * side, tilt)
      faceFrame.copy(o.matrixWorld).multiply(b[3]).multiply(face.frame).invert()
    }

    // The listener looks past the doorway toward the figure outside.
    if (bearer) {
      const target = bearer.body.face
      gaze
        .set(0, target.h * target.eyeline, target.h * 0.63)
        .applyMatrix4(target.frame)
        .applyMatrix4(bearer.b[target.slot])
        .applyMatrix4(bearer.o.matrixWorld)
    } else gaze.set(-1.9, 2.93, 3.82).add(house.position)
    if (a.focusTarget && cue?.fix) {
      const other = a.focusTarget
      visitor.fromArray(other.body.face.origin).applyMatrix4(other.b[3]).applyMatrix4(other.o.matrixWorld)
      gaze.lerp(visitor, cue.fix)
    }
    gaze.lerp(eye, glance).applyMatrix4(faceFrame)
    const across = clamp(Math.atan2(gaze.x, gaze.z), -0.69, 0.69)
    const up = clamp(1.5 * Math.atan2(gaze.y, Math.hypot(gaze.x, gaze.z)), -0.63, 0.57)
    expression(
      b,
      face,
      lerp(0.08 + 0.12 * sigh - 0.076 * glance, 1, blink(t, a.id)),
      across,
      up,
      0.085 + (cue?.brow ?? 0) + 0.1 * answer,
      0.05 - 0.07 * answer,
      0.085 + 0.023 * breath + 0.19 * sigh,
      0.085 - 0.066 * answer,
      -0.13 + 0.09 * open
    )

    // The arms descend out of view, with a small opening of the nearer hand.
    pivot(b[15], b[0], left.wrist, 0, 0, 0, 0.424 - 0.012 * answer, -0.394, -0.152)
    pivot(b[18], b[0], right.wrist, 0, 0, 0, 0.091, -1.063 + 0.043 * answer, -0.064 + 0.044 * answer)
    plant(b, 13, left.shoulder, left.elbow, left.wrist, b[2], b[15], leftPole)
    plant(b, 16, right.shoulder, right.elbow, right.wrist, b[2], b[18], rightPole)
    pivot(b[15], b[14], left.wrist, 0.09, -0.18, 0.07)
    pivot(b[18], b[17], right.wrist, -0.1 + 0.12 * open, 0.1 + 0.16 * open, -0.05)
    pivot(b[25], b[15], left.knuckle, 0.17, 0, 0.08)
    pivot(b[26], b[18], right.knuckle, 0.23 - 0.19 * open, 0, 0.04)

    const [leftLeg, rightLeg] = legs
    b[21].copy(feet[0])
    b[24].copy(feet[1])
    plant(b, 19, leftLeg.hip, leftLeg.knee, leftLeg.ankle, b[1], b[21], leftKnee)
    plant(b, 22, rightLeg.hip, rightLeg.knee, rightLeg.ankle, b[1], b[24], rightKnee)
  })
}
