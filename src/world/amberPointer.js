import { MathUtils, Matrix4, Quaternion, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { blink, drift, pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

export function fitAmberPointer(w, o, house) {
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
  const speakingElbow = [-0.54, -1, -0.24]
  const quietElbow = [0.87, -0.04, -0.24]
  const wrist = new Vector3()
  const handAxis = new Vector3()
    .fromArray(speaking.wrist)
    .sub(new Vector3().fromArray(speaking.elbow))
    .normalize()
  const pointing = new Vector3(-0.64, 0.72, 0.22).normalize()
  const turnHand = new Quaternion().setFromUnitVectors(handAxis, pointing)
  const wristOffset = new Vector3().fromArray(speaking.wrist).applyQuaternion(turnHand)
  const visitor = new Vector3()
  const head = new Vector3()
  const footrests = legs.map((leg) =>
    pivot(new Matrix4(), b[0], leg.ankle, 0, leg.d * 0.13, 0, leg.d * 0.012, 0, 0)
  )

  // The raised hand is partly hidden in the painting. Follow the index
  // back to the darker figure and place the wrist below the tilted chin.
  supportedPose(w, a, (_, t, eye) => {
    const breath = Math.sin(1.46 * t + a.phase)
    const phrase = pulse(t % 23, 5.14, 5.87, 6.62, 7.46)
    const attention = pulse(t - (a.noticedAt ?? -30), 0, 0.44, 0.91, 1.74)
    const aside = 0.016 * drift(t, a.id, 16, 3.71)
    pivot(b[1], b[0], waist, 0.022, -0.025, 0.021, -0.013, -0.007, 0.016)
    pivot(b[2], b[1], waist, 0.14 + 0.008 * breath + 0.013 * phrase, -0.063, 0.067, 0, 0, 0.013)
    visitor.copy(eye)
    o.worldToLocal(visitor)
    visitor.sub(head.fromArray(face.origin).applyMatrix4(b[2]))
    const toward = MathUtils.clamp(0.47 + Math.atan2(visitor.x, visitor.z), -0.41, 0.46)
    pivot(b[3], b[2], neck, 0.12 + 0.028 * phrase, -0.045 + aside + 0.42 * toward * attention, 0.23)
    expression(
      b,
      face,
      0.05 + 0.95 * blink(t, a.id),
      -0.21 + 0.82 * toward * attention,
      -0.28,
      0.19,
      0.08,
      0.29 + 0.17 * phrase,
      0.07
    )

    wrist.set(-0.192 - 0.016 * phrase, 1.294 + 0.019 * phrase, 0.409 + 0.018 * phrase)
    b[15].makeRotationFromQuaternion(turnHand)
    b[15].setPosition(wrist.sub(wristOffset))
    b[25].copy(b[15])
    pivot(b[18], b[2], quiet.wrist, 0.16, -0.07, -0.036, 0.025, 0.007, -0.055)
    pivot(b[26], b[18], quiet.knuckle, 0.1, 0, -0.09)
    plant(b, 13, speaking.shoulder, speaking.elbow, speaking.wrist, b[2], b[15], speakingElbow)
    plant(b, 16, quiet.shoulder, quiet.elbow, quiet.wrist, b[2], b[18], quietElbow)

    for (const [i, leg] of legs.entries()) {
      b[leg.thigh + 2].copy(footrests[i])
      plant(b, leg.thigh, leg.hip, leg.knee, leg.ankle, b[1], b[leg.thigh + 2])
    }
  })
}
