import { Matrix4, Vector3 } from 'three'
import { clamp, color, TAU } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { portrait } from './portrait.js'
import { perchPortrait, portraitRig } from './portraitBody.js'
import { pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

export const blueHiddenPeriod = 16.7
export const blueHiddenBreathAt = 9.36

const scale = 2.04
const rootYaw = -0.07
const headYaw = 0.39
const complexion = 0xeee0c7
const headAt = new Vector3(-8.91, 7.23, 30.48)
const companion = new Vector3(-7.53, 6.78, 33.98)
const identity = new Matrix4()
const vector = (p) => new Vector3(...p)
const bell = (t) => Math.exp(-t * t)

function finishPortrait(model, face) {
  const centre = vector(face.origin)
  const p = new Vector3()
  const hairShadow = color(0x785b37)
  const olive = color(0xa79a7d)
  const pigment = color(complexion)
  for (const [j, shape] of model.shapes.entries()) {
    const { position, color: tint, joints } = shape.attributes
    const hair = joints.getX(0) === face.slot && joints.getY(0) === 2
    const iris = [face.slot + 2, face.slot + 3].includes(joints.getX(0))
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).sub(centre).divideScalar(face.h)
      if (hair) {
        const sweep = bell((p.x + 0.43) / 0.32) * clamp((p.z - 0.06) * 2)
        p.x += 0.064 * clamp(p.y + 0.17) * clamp(0.85 - p.x)
        p.y -= 0.16 * sweep
        pigment.fromBufferAttribute(tint, i).lerp(hairShadow, 0.19 + 0.37 * sweep)
        tint.setXYZ(i, pigment.r, pigment.g, pigment.b)
      } else {
        const front = clamp((p.z - 0.11) * 2.85)
        const temples = bell((p.y - 0.28) / 0.43)
        const jaw = front * clamp((-p.y - 0.35) * 1.6)
        p.x *= 1 - 0.046 * temples - 0.067 * jaw
        p.z += 0.021 * front * bell(p.x / 0.16) * bell((p.y + 0.2) / 0.22)
        if (!j) {
          const socket = front * bell((Math.abs(p.x) - 0.3) / 0.22) * bell((p.y - 0.13) / 0.22)
          pigment.fromBufferAttribute(tint, i).lerp(olive, 0.21 * socket)
          tint.setXYZ(i, pigment.r, pigment.g, pigment.b)
        }
      }
      if (iris && tint.getZ(i) > tint.getX(i))
        tint.setXYZ(i, 1.05 * tint.getX(i), 0.63 * tint.getY(i), 0.38 * tint.getZ(i))
      p.multiplyScalar(face.h).add(centre)
      position.setXYZ(i, ...p)
    }
    shape.computeVertexNormals()
  }
}

function palmFrame(at, along, back) {
  const across = new Vector3().crossVectors(along, back).normalize()
  const normal = new Vector3().crossVectors(across, along)
  return new Matrix4().makeBasis(across, along, normal).setPosition(at)
}

// Atlas 183/199 shows the russet part and one eye between two nearer heads.
// The folded legs, the backward feet and the low hands are inferred.
export function blueHidden(w, o) {
  const a = o.actor
  const reference = portraitRig(w, a, 2, true, 'kneel')
  const body = { ...reference.actor.body }
  const { origin } = body.face
  const model = new Model(w, a.u, a.v, 'Синий плод · лицо между соседями')
  portrait(model, origin, 2, [0, 0, 0], {
    size: 0.124,
    skin: complexion,
    wig: 0x9b8152,
    length: 0.84,
  })
  const face = model.faces[0]
  face.voice = ['sigh', 4.6, 0.038, blueHiddenPeriod, 1.1]
  face.breathPeriod = blueHiddenPeriod
  face.breathAt = blueHiddenBreathAt
  finishPortrait(model, face)

  perchPortrait(w, o, reference, model, body, { skin: complexion, margin: 0.13 })
  // The return loop from the lawn can climb behind the fold. Although
  // the sitter has no ground collider, the shins are at head height there.
  a.pathObstacles = body.legs.flatMap(({ knee, ankle }) => [vector(knee), vector(ankle)])
  a.focusTarget = companion
  const { b } = a
  const waist = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.113, origin[2] - 0.036]
  const centre = vector(origin)
  const hands = body.arms.map((arm) => {
    const { d, wrist, elbow } = arm
    const bindAlong = vector(wrist).sub(vector(elbow)).normalize()
    const bindBack = new Vector3(d, 0, -0.18).applyAxisAngle(bindAlong, 0.23 * d)
    const bind = palmFrame(vector(wrist), bindAlong, bindBack).invert()
    const at = new Vector3(d * 0.225, d < 0 ? 0.536 : 0.49, d < 0 ? 0.118 : 0.153)
    const along = new Vector3(-0.08 * d, -0.966, 0.247).normalize()
    const back = new Vector3(0.6 * d, 0.12, 0.86)
    return {
      arm,
      pole: [0.54 * d, -0.58, -0.59],
      rest: palmFrame(at, along, back).multiply(bind),
    }
  })

  const worldHead = new Matrix4()
  const inverse = new Matrix4()
  const target = new Vector3()
  const blink = (phase, at) => pulse(phase, at, at + 0.072, at + 0.116, at + 0.246)

  a.update = (actor, t, eye) => {
    const phase = t % blueHiddenPeriod
    const peer = pulse(phase, 1.9, 3.7, 5.45, 7.88)
    const rest = pulse(phase, 11.78, 12.9, 14.33, 15.95)
    const exhale = pulse(phase, blueHiddenBreathAt - 0.23, blueHiddenBreathAt, 9.74, 10.48)
    const breath = 0.31 * Math.sin((3 * TAU * phase) / blueHiddenPeriod) - 0.3 * exhale
    const noticed = eye ? t - (actor.noticedAt ?? -50) : -1
    const eyesFirst = pulse(noticed, 0.075, 0.31, 0.89, 1.89)
    const headLater = pulse(noticed, 0.25, 0.66, 1.13, 2.06)
    if (headLater) target.copy(eye).applyMatrix4(inverse.copy(o.matrixWorld).invert()).sub(centre)
    const turn = headLater ? clamp(Math.atan2(target.x, target.z) - headYaw, -0.22, 0.21) : 0
    const lift = headLater ? clamp(-Math.atan2(target.y, Math.hypot(target.x, target.z)), -0.14, 0.18) : 0

    pivot(
      b[2],
      identity,
      waist,
      0.052 + 0.02 * peer + 0.012 * breath,
      0.057 + 0.027 * peer,
      -0.016 - 0.016 * rest
    )
    pivot(
      b[3],
      b[2],
      neck,
      0.099 - 0.05 * peer + 0.036 * rest + 0.52 * lift * headLater,
      headYaw + 0.057 * peer - 0.092 * rest + turn * headLater,
      -0.12 - 0.036 * peer + 0.057 * rest + 0.037 * headLater
    )
    for (const { arm, rest: palm, pole } of hands) {
      b[arm.id + 2].copy(palm)
      b[arm.finger].copy(palm)
      plant(b, arm.id, arm.shoulder, arm.elbow, arm.wrist, b[2], palm, pole)
    }

    worldHead.multiplyMatrices(o.matrixWorld, b[3]).multiply(face.frame)
    target.copy(companion)
    if (eyesFirst) target.lerp(eye, 0.81 * eyesFirst)
    target.applyMatrix4(inverse.copy(worldHead).invert())
    const lookX = clamp(0.12 + (1.57 * target.x) / Math.max(0.18, target.z), -0.82, 0.82)
    const lookY = clamp((1.44 * target.y) / Math.max(0.18, target.z), -0.78, 0.78)
    const lids = Math.max(
      blink(phase, 0.78),
      blink(phase, 4.1),
      blink(phase, 7.87),
      0.72 * blink(phase, 8.16),
      blink(phase, 12.63),
      blink(phase, 15.58),
      0.11 * rest
    )
    actor.fixation = (0.58 + 0.18 * peer) * (1 - eyesFirst)
    b[31].elements[7] = breath
    expression(
      b,
      face,
      lids,
      lookX,
      lookY,
      0.065 + 0.16 * peer,
      0,
      0.012 + 0.13 * exhale,
      0.05 + 0.05 * rest
    )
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
