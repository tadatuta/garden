import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { sitterPigment } from './people.js'
import { blink, pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

// Tiles 169 and 185. The dark curls frame a pale forehead. A line of light
// runs down the nose, with a warmer edge under the nostril and at the lips.
function portrait(w, o, face, speaking, along) {
  const tint = sitterPigment(w, o)
  const { position, joints } = o.geometry.attributes
  const { smoothstep } = MathUtils
  const bell = (d) => Math.exp(-d * d)
  const p = new Vector3()
  const wrist = new Vector3(...speaking.wrist)
  const inward = new Vector3(1, 0, 0.18)
  inward.addScaledVector(along, -along.dot(inward)).normalize().applyAxisAngle(along, 0.07)
  const across = new Vector3().crossVectors(inward, along)
  const sole = [Infinity, Infinity]
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    const other = joints.getY(i)
    if (bone === 21 || bone === 24) {
      const side = (bone - 21) / 3
      sole[side] = Math.min(sole[side], position.getY(i))
    }
    if (bone === 15 && other === 25) {
      // Straight index, thumb at its base, and three folded fingers below.
      p.fromBufferAttribute(position, i).sub(wrist)
      const length = p.dot(along)
      const side = p.dot(across)
      const index = smoothstep(length, 0.108, 0.145) * smoothstep(-side, 0.017, 0.026)
      const thumb = smoothstep(-side, 0.039, 0.052) * smoothstep(length, 0.061, 0.099)
      p.addScaledVector(along, 0.009 * index - 0.011 * thumb)
      p.addScaledVector(inward, -0.008 * index + 0.006 * thumb)
      p.add(wrist)
      position.setXYZ(i, p.x, p.y, p.z)
      const edge = 0.84 + 0.53 * index + 0.14 * thumb + 0.14 * smoothstep(length, 0.084, 0.12)
      tint.setXYZ(i, tint.getX(i) * edge, tint.getY(i) * edge * 1.08, tint.getZ(i) * edge * 1.23)
      continue
    }
    if (bone < 3 || bone > 12) continue
    p.fromBufferAttribute(position, i).applyMatrix4(face.inverse).divideScalar(face.h)
    const { x, y, z } = p
    const front = smoothstep(z, 0.19, 0.58)
    if (bone === 3 && other === 2) {
      // Gather the otherwise long ends behind the ears. The back of
      // the head is hidden, so continue the curls down to the nape.
      const fall = Math.max(0, 0.12 - y)
      const curl = Math.sin(17 * x + 7 * y + 2.6 * Math.sin(9 * z - 8 * y))
      const wave = (0.031 * curl + 0.012) * smoothstep(Math.abs(x) + y, 0.06, 0.72)
      p.y += 0.66 * fall + wave + 0.079 * front * bell((y - 0.39) / 0.23)
      p.x *= 1.018 + wave - 0.084 * fall
      p.z += wave - (0.26 + 0.6 * z) * smoothstep(fall, 0, 2.72)
      const sheen = 0.39 + 0.24 * smoothstep(y, -0.42, 1.02) + 0.11 * curl
      tint.setXYZ(i, tint.getX(i) * sheen, tint.getY(i) * sheen * 1.07, tint.getZ(i) * sheen * 1.26)
    } else {
      const bridge = front * bell((x + 0.014) / 0.092) * bell((y + 0.13) / 0.24)
      const orbit = front * bell((Math.abs(x) - 0.245) / 0.19) * bell((y - 0.088) / 0.129)
      const ridge = front * bell((x - 0.32) / 0.21) * bell((y + 0.21 - 0.16 * x) / 0.128)
      const mouth = front * bell(x / 0.173) * bell((y + 0.49) / 0.074)
      const chin = front * bell(x / 0.24) * bell((y + 0.71) / 0.107)
      const light = 1.01 + 0.21 * bridge + 0.15 * ridge + 0.08 * chin - 0.19 * orbit
      p.z += 0.047 * bridge + 0.026 * ridge + 0.024 * chin
      p.y -= 0.027 * bridge - 0.094 * x * mouth
      p.x *= 1 - 0.054 * smoothstep(-y, 0.18, 0.79) + 0.074 * mouth
      tint.setXYZ(
        i,
        tint.getX(i) * (light + 0.26 * mouth),
        tint.getY(i) * (1.053 * light - 0.27 * mouth),
        tint.getZ(i) * (1.13 * light - 0.21 * mouth - 0.11 * orbit)
      )
    }
    p.multiplyScalar(face.h).applyMatrix4(face.frame)
    position.setXYZ(i, p.x, p.y, p.z)
  }
  return sole
}

export function fitAmberPointer(w, o, house) {
  o.name = 'Указующий в проёме'
  o.position.copy(house.position).add(new Vector3(-0.86, 0.637, 1.35))
  o.rotation.y = -0.06
  const a = o.actor
  const { b, body } = a
  const {
    arms: [speaking, quiet],
    face,
    hips,
    legs,
    pelvis,
  } = body
  const waist = [hips, pelvis, 0]
  const [x, y, z] = face.origin
  const neck = body.neck ?? [x, y - 0.108, z - 0.018]
  const speakingElbow = [-0.65, -0.79, -0.08]
  const quietElbow = [0.87, -0.04, -0.24]
  const wrist = new Vector3()
  const handAxis = new Vector3(...speaking.wrist).sub(new Vector3(...speaking.elbow)).normalize()
  const pointing = new Vector3()
  const turnHand = new Quaternion()
  const wristOffset = new Vector3()
  const gaze = new Vector3()
  const inverse = new Matrix4()
  const { clamp, lerp } = MathUtils
  const sole = portrait(w, o, face, speaking, handAxis)
  b[27].elements.splice(0, 2, 0.34, -0.08)
  b[30].fromArray([
    -0.05, -0.21, 0.38, 0.18, -0.17, 0.39, 0.24, 0.29, -0.14, 0.03, 0.17, 0.31, -0.37, -0.46, -0.14, 0.11,
  ])
  b[31].elements.splice(4, 3, 0.19, 0.27, 0.14)

  // The lower room has a level floor. Keep the staggered stance on
  // that plane for either mesh, independently of the turn at the waist.
  const floor = (house.position.y + 0.64 - o.position.y) / o.scale.y
  const footrests = legs.map(({ ankle, d }, i) =>
    pivot(new Matrix4(), b[0], ankle, 0, d * 0.13, 0, d * 0.012, floor - sole[i] + 0.00015, 0)
  )

  supportedPose(w, a, (_, t, eye) => {
    const { breathPeriod = 23, breathAt = 5.87 } = face
    const phase = t % breathPeriod
    const beat = phase - breathAt
    const air = (10 * Math.PI * phase) / breathPeriod
    const sigh = pulse(beat, -0.24, 0.06, 0.41, 1.14)
    const breath = 0.81 * Math.sin(air + 0.19 * Math.sin(air)) - 0.28 * sigh
    b[31].elements[7] = breath
    const noticed = t - (a.noticedAt ?? -30)
    const glance = pulse(noticed, 0.02, 0.29, 1.09, 1.86)
    const turn = pulse(noticed, 0.17, 0.63, 1.19, 2.12)
    // Look down at the hand as it settles, then look out before raising it again.
    const down = pulse(phase, 0.46, 0.8, 1.61, 2.24)
    const nod = pulse(phase, 0.61, 1.21, 1.74, 2.63)
    const lower = pulse(phase, 0.89, 1.63, 2.01, 3.27) + 0.54 * pulse(beat, 0.67, 1.48, 3.4, 5.27)
    const lift = pulse(beat, -0.99, -0.19, 0.21, 1.01)
    const release = pulse(phase, 0.99, 1.81, 2.23, 3.37) + 0.48 * pulse(beat, 0.89, 1.63, 3.37, 5.44)
    pivot(b[1], b[0], waist, 0.022, -0.025, 0.021, -0.013 + 0.008 * lower, -0.007, 0.016)
    pivot(b[2], b[1], waist, 0.14 - 0.01 * breath + 0.016 * lift, -0.063 + 0.042 * lower, 0.067)
    const pitch = 0.09 + 0.097 * nod - 0.074 * lift + 0.026 * sigh
    const yaw = -0.055 + 0.071 * nod - 0.092 * lift
    const tilt = 0.31 - 0.063 * nod + 0.011 * breath
    pivot(b[3], b[2], neck, pitch, yaw, tilt)
    let across = 0,
      up = 0
    if (glance || turn) {
      inverse.multiplyMatrices(o.matrixWorld, b[3]).multiply(face.frame).invert()
      gaze.copy(eye).applyMatrix4(inverse)
      across = clamp(Math.atan2(gaze.x, gaze.z), -0.81, 0.81)
      up = clamp(Math.atan2(gaze.y, Math.hypot(gaze.x, gaze.z)), -0.66, 0.69)
      pivot(b[3], b[2], neck, pitch - 0.24 * turn * up, yaw + 0.34 * turn * across, tilt)
    }
    expression(
      b,
      face,
      lerp(0.03 + 0.13 * down, 1, blink(t, a.id)),
      lerp(-0.33 + 0.21 * down - 0.18 * lift, across, glance),
      lerp(-0.19 - 0.44 * down + 0.17 * lift, up, glance),
      0.25 + 0.21 * lift - 0.12 * down,
      0.044 + 0.072 * lift,
      0.26 + 0.19 * sigh - 0.13 * nod + 0.026 * breath,
      0.04 + 0.07 * sigh,
      0.22
    )

    // The raised hand's ownership is uncertain. Keep it on this figure's
    // right arm, with the thumb above the palm and the index below the chin.
    wrist.set(-0.132 - 0.015 * lift, 1.396 - 0.092 * lower + 0.013 * lift, 0.406 - 0.019 * lower)
    pointing.set(-0.51 + 0.18 * lower, 0.49 - 0.19 * lower, 0.69 + 0.12 * lower).normalize()
    turnHand.setFromUnitVectors(handAxis, pointing)
    wristOffset.fromArray(speaking.wrist).applyQuaternion(turnHand)
    b[15].makeRotationFromQuaternion(turnHand).setPosition(wrist.sub(wristOffset))
    pivot(b[25], b[15], speaking.knuckle, 0.038 * release, 0, 0.18 * release - 0.037 * lift)
    pivot(b[18], b[2], quiet.wrist, 0.16, -0.07, -0.036, 0.025, 0.007, -0.055)
    pivot(b[26], b[18], quiet.knuckle, 0.1 + 0.07 * release, 0, -0.09)
    plant(b, 13, speaking.shoulder, speaking.elbow, speaking.wrist, b[2], b[15], speakingElbow)
    plant(b, 16, quiet.shoulder, quiet.elbow, quiet.wrist, b[2], b[18], quietElbow)
    for (const [i, leg] of legs.entries()) {
      b[leg.thigh + 2].copy(footrests[i])
      plant(b, leg.thigh, leg.hip, leg.knee, leg.ankle, b[1], b[leg.thigh + 2])
    }
  })
}
