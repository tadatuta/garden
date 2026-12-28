import { Matrix4, Vector3 } from 'three'
import { clamp, color, TAU } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { portrait } from './portrait.js'
import { perchPortrait, portraitRig } from './portraitBody.js'
import { pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

export const blueHighPeriod = 19.4
export const blueHighBreathAt = 12.54

const scale = 1.99
const rootYaw = 0.08
const headYaw = 0.48
const skin = 0xefe3cc
const headAt = new Vector3(-7.47, 7.64, 30.27)
const pastCompanion = new Vector3(-4.32, 7.51, 34.39)
const identity = new Matrix4()
const point = (p) => new Vector3(...p)
const bell = (x) => Math.exp(-x * x)

function handFrame(at, along, back) {
  const across = new Vector3().crossVectors(along, back).normalize()
  const normal = new Vector3().crossVectors(across, along)
  return new Matrix4().makeBasis(across, along, normal).setPosition(at)
}

function shapeFace(model, face) {
  const centre = point(face.origin)
  const p = new Vector3()
  const walnut = color(0x664a30)
  const halfTone = color(0x9b8f74)
  const pigment = walnut.clone()
  for (const [j, shape] of model.shapes.entries()) {
    const { position, color: tint, joints } = shape.attributes
    const iris = [face.slot + 2, face.slot + 3].includes(joints.getX(0))
    const locks = joints.getX(0) === face.slot && joints.getY(0) === 2
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).sub(centre).divideScalar(face.h)
      if (locks) {
        // Sweep the cap over the left temple and deepen the far side of the part.
        const u = p.x
        p.x += 0.056 * clamp(p.y + 0.1) * clamp(0.9 - u)
        p.y -= 0.077 * bell((u + 0.5) / 0.205) * clamp((p.z - 0.21) * 2)
        const turn = clamp((u + 0.04) * 1.46)
        pigment.fromBufferAttribute(tint, i).lerp(walnut, 0.31 * turn)
        tint.setXYZ(i, pigment.r, pigment.g, pigment.b)
      } else {
        const front = clamp((p.z - 0.12) * 2.8)
        const jaw = front * clamp((-p.y - 0.36) * 1.55)
        const bridge = front * bell(p.x / 0.155) * bell((p.y + 0.2) / 0.19)
        p.x *= 1 - 0.08 * jaw
        p.y += 0.024 * jaw
        p.z += 0.023 * bridge - 0.022 * jaw
        if (!j) {
          const socket = front * bell((Math.abs(p.x) - 0.29) / 0.18) * bell((p.y - 0.17) / 0.14)
          pigment.fromBufferAttribute(tint, i).lerp(halfTone, 0.18 * socket)
          tint.setXYZ(i, pigment.r, pigment.g, pigment.b)
        }
      }
      if (iris && tint.getZ(i) > tint.getX(i))
        tint.setXYZ(i, 1.08 * tint.getX(i), 0.63 * tint.getY(i), 0.42 * tint.getZ(i))
      p.multiplyScalar(face.h).add(centre)
      position.setXYZ(i, ...p)
    }
    if (!j || locks) shape.computeVertexNormals()
  }
}

// Atlas 183/199. Both eyes remain visible above the shoulders in the group.
// The bent legs and the hands below the waist are inferred from the overlap.
export function blueHigh(w, o) {
  const a = o.actor
  const reference = portraitRig(w, a, 2, true, 'kneel')
  const body = { ...reference.actor.body }
  const { origin } = body.face
  const model = new Model(w, a.u, a.v, 'Синий плод · светлая голова над соседями')
  portrait(model, origin, 2, [0, 0, 0], {
    size: 0.131,
    skin,
    wig: 0xa08d66,
    length: 0.72,
  })
  const face = model.faces[0]
  face.voice = ['sigh', 5.4, 0.042, blueHighPeriod, 1.04]
  face.breathPeriod = blueHighPeriod
  face.breathAt = blueHighBreathAt
  shapeFace(model, face)
  perchPortrait(w, o, reference, model, body, { skin, margin: 0.17 })
  a.focusTarget = pastCompanion

  const { b } = a
  const hips = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.115, origin[2] - 0.037]
  const centre = point(origin)
  const palms = body.arms.map((arm) => {
    const { d, wrist, elbow } = arm
    const bindAlong = point(wrist).sub(point(elbow)).normalize()
    const bindBack = new Vector3(d, 0, -0.18).applyAxisAngle(bindAlong, 0.23 * d)
    const bind = handFrame(point(wrist), bindAlong, bindBack).invert()
    const along = new Vector3(-0.09 * d, -0.945, 0.315).normalize()
    const back = new Vector3(d * 0.52, 0.18, 0.83)
    const at = new Vector3(d * 0.244, 0.529, 0.122)
    return { arm, pole: [0.67 * d, -0.56, -0.48], rest: handFrame(at, along, back).multiply(bind) }
  })
  const worldHead = new Matrix4()
  const inverse = new Matrix4()
  const target = new Vector3()
  const blinkAt = (phase, start) => pulse(phase, start, start + 0.079, start + 0.115, start + 0.271)
  a.update = (actor, t, eye) => {
    const phase = t % blueHighPeriod
    const listen = pulse(phase, 1.85, 3.82, 6.39, 8.62)
    const settle = pulse(phase, 9.36, 10.76, 11.82, 13.73)
    const exhale = pulse(
      phase,
      blueHighBreathAt - 0.17,
      blueHighBreathAt + 0.15,
      blueHighBreathAt + 0.53,
      blueHighBreathAt + 1.18
    )
    const breath = 0.32 * Math.sin((3 * TAU * phase) / blueHighPeriod) - 0.36 * exhale
    const notice = eye ? t - (actor.noticedAt ?? -50) : -1
    const eyesFirst = pulse(notice, 0.07, 0.29, 1.19, 2.09)
    const headLater = pulse(notice, 0.26, 0.65, 1.28, 2.15)
    if (headLater) target.copy(eye).applyMatrix4(inverse.copy(o.matrixWorld).invert()).sub(centre)
    const turn = headLater ? clamp(Math.atan2(target.x, target.z) - headYaw, -0.23, 0.23) : 0
    const lift = headLater ? clamp(-Math.atan2(target.y, Math.hypot(target.x, target.z)), -0.17, 0.17) : 0

    pivot(b[2], identity, hips, 0.036 + 0.018 * breath + 0.017 * listen, 0.031 * listen, -0.009 * listen)
    pivot(
      b[3],
      b[2],
      neck,
      0.047 + 0.038 * settle + lift * headLater,
      headYaw + 0.086 * listen - 0.039 * settle + turn * headLater,
      0.115 + 0.033 * listen
    )
    for (const { arm, rest, pole } of palms) {
      b[arm.id + 2].copy(rest)
      b[arm.finger].copy(rest)
      plant(b, arm.id, arm.shoulder, arm.elbow, arm.wrist, b[2], rest, pole)
    }

    worldHead.multiplyMatrices(o.matrixWorld, b[3]).multiply(face.frame)
    target.copy(pastCompanion)
    if (eyesFirst) target.lerp(eye, 0.82 * eyesFirst)
    target.applyMatrix4(inverse.copy(worldHead).invert())
    const lookX = clamp(0.3 + (1.74 * target.x) / Math.max(0.18, target.z), -0.84, 0.88)
    const lookY = clamp(0.08 + (1.43 * target.y) / Math.max(0.18, target.z), -0.8, 0.8)
    const lids = Math.max(
      blinkAt(phase, 1.16),
      blinkAt(phase, 5.32),
      blinkAt(phase, 9.6),
      blinkAt(phase, 14.29),
      0.7 * blinkAt(phase, 14.61),
      blinkAt(phase, 17.97)
    )
    actor.fixation = (0.56 + 0.15 * listen) * (1 - eyesFirst)
    b[31].elements[7] = breath
    expression(b, face, lids, lookX, lookY, 0.075 + 0.19 * listen, 0, 0.01 + 0.13 * exhale, 0.065)
  }

  o.scale.setScalar(scale)
  o.rotation.set(0, rootYaw, 0, 'YXZ')
  a.update(a, 0)
  o.position
    .copy(headAt)
    .sub(centre.clone().applyMatrix4(b[3]).multiplyScalar(scale).applyQuaternion(o.quaternion))
  o.updateWorldMatrix(true, false)
  supportedPose(w, a, () => {})
  a.update(a, 0)
  return a
}
