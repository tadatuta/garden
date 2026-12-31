import { Matrix4, Vector3 } from 'three'
import { clamp, color, TAU } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { portrait } from './portrait.js'
import { perchPortrait, portraitRig } from './portraitBody.js'
import { pivot, pulse } from './rig.js'
import { settleSeat, profileSeat } from './blueSeat.js'
import { supportedPose } from './supportedPose.js'

export const blueLeftProfilePeriod = 21.4
export const blueLeftProfileBreathAt = 14.18

const scale = 1.99
const yaw = -1.06
const headYaw = 0.4
const skin = 0xeee0c8
const headAt = new Vector3(-7.53, 6.58, 33.98)
const identity = new Matrix4()
const point = (p) => new Vector3(...p)
const bell = (x) => Math.exp(-x * x)

function palmFrame(at, along, back) {
  const across = new Vector3().crossVectors(along, back).normalize()
  return new Matrix4().makeBasis(across, along, new Vector3().crossVectors(across, along)).setPosition(at)
}

function shapePortrait(model, face) {
  const p = new Vector3()
  const centre = point(face.origin)
  const umber = color(0x83714d)
  const ochre = color(0xb3a077)
  const pigment = ochre.clone()
  for (const [index, shape] of model.shapes.entries()) {
    const { position, color: tint, joints } = shape.attributes
    const locks = joints.getX(0) === face.slot && joints.getY(0) === 2
    const iris = joints.getX(0) === face.slot + 2 || joints.getX(0) === face.slot + 3
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).sub(centre).divideScalar(face.h)
      if (locks) {
        const temple = bell((p.x - 0.55) / 0.21) * clamp((p.z + 0.08) * 1.8)
        const hairline = bell((p.y - 0.62) / 0.21) * clamp((p.z - 0.2) * 2.1)
        p.y += 0.14 * hairline - 0.12 * temple
        p.x += 0.12 * hairline + 0.05 * clamp(p.y + 0.11)
        const shade = clamp(0.29 - 0.25 * p.y + 0.36 * p.x)
        pigment
          .fromBufferAttribute(tint, i)
          .lerp(umber, shade)
          .lerp(ochre, 0.14 * clamp(p.y))
        tint.setXYZ(i, pigment.r, pigment.g, pigment.b)
      } else {
        const front = clamp((p.z - 0.21) * 2.55)
        const jaw = front * bell((p.y + 0.69) / 0.23)
        const nose = front * bell(p.x / 0.123) * bell((p.y + 0.153) / 0.255)
        p.x *= 1 - 0.073 * jaw
        p.y -= 0.039 * jaw
        p.z += 0.035 * nose - 0.024 * jaw
        if (index === 0) {
          const malar = front * bell((Math.abs(p.x) - 0.36) / 0.15) * bell((p.y + 0.23) / 0.26)
          pigment.fromBufferAttribute(tint, i).lerp(ochre, 0.13 * malar)
          tint.setXYZ(i, pigment.r, pigment.g, pigment.b)
        }
        if (iris && tint.getZ(i) > tint.getX(i))
          tint.setXYZ(i, 1.19 * tint.getX(i), 0.76 * tint.getY(i), 0.56 * tint.getZ(i))
      }
      p.multiplyScalar(face.h).add(centre)
      position.setXYZ(i, ...p)
    }
    if (index === 0 || locks) shape.computeVertexNormals()
  }
}

// The pale profile and the sweep at the temple appear behind the figure at
// the rim. The peel hides the seated posture and the hands beside the thighs.
export function blueLeftProfile(w, o) {
  const a = o.actor
  const reference = portraitRig(w, a, 2, true, 'sit')
  const body = { ...reference.actor.body, arms: reference.actor.body.arms.map((arm) => ({ ...arm })) }
  const { origin } = body.face
  const model = new Model(w, a.u, a.v, 'Синий плод · светлый профиль за краем')
  portrait(model, origin, 2, [0, 0, 0], { skin, wig: 0xaa9267, size: 0.134, length: 1.04, sitter: true })
  const face = model.faces[0]
  shapePortrait(model, face)
  face.voice = ['sigh', 4.9, 0.043, blueLeftProfilePeriod, 0.96]
  face.breathPeriod = blueLeftProfilePeriod
  face.breathAt = blueLeftProfileBreathAt

  perchPortrait(w, o, reference, model, body, { skin, margin: 0.25 })
  const { b } = a
  const waist = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.118, origin[2] - 0.016]
  const centre = point(origin)
  for (const { d, thigh, hip, knee, ankle } of body.legs) {
    pivot(b[thigh], identity, hip, d < 0 ? 0.71 : 0.39, 0.045 * d)
    pivot(b[thigh + 1], b[thigh], knee, d < 0 ? -0.027 : 0.32)
    pivot(b[thigh + 2], b[thigh + 1], ankle, d < 0 ? -0.32 : -0.34)
  }

  const palms = [
    { at: [-0.231, 0.278, 0.278], along: [-0.11, -0.4, 0.91], pole: [-0.84, -0.47, -0.16] },
    { at: [0.264, 0.265, 0.272], along: [-0.36, -0.2, 0.91], pole: [0.87, -0.43, -0.32] },
  ]
  for (const [i, arm] of body.arms.entries()) {
    const { id, d, elbow, wrist, finger } = arm
    const planted = wrist[1] < 0.095
    const along = (planted ? new Vector3(0.26, -0.172, 0.95) : point(wrist).sub(point(elbow))).normalize()
    if (planted) arm.knuckle = point(wrist).addScaledVector(along, 0.076).toArray()
    const back = planted ? new Vector3(0, 1, 0) : new Vector3(d, 0, -0.18)
    back
      .addScaledVector(along, -back.dot(along))
      .normalize()
      .applyAxisAngle(along, planted ? -0.07 : 1.48 * d)
    const bind = palmFrame(point(wrist), along, back).invert()
    const target = palms[i]
    b[id + 2]
      .copy(palmFrame(point(target.at), point(target.along).normalize(), new Vector3(0, 1, 0)))
      .multiply(bind)
    b[finger].copy(b[id + 2])
  }

  const headWorld = new Matrix4()
  const inverse = new Matrix4()
  const visitor = new Vector3()
  const blink = (phase, at) => pulse(phase, at, at + 0.075, at + 0.112, at + 0.283)
  function update(actor, t, eye) {
    const phase = t % blueLeftProfilePeriod
    const look = pulse(phase, 1.85, 3.27, 6.07, 7.86)
    const listen = pulse(phase, 8.39, 9.82, 11.12, 12.93)
    const exhale = pulse(
      phase,
      blueLeftProfileBreathAt - 0.25,
      blueLeftProfileBreathAt + 0.16,
      blueLeftProfileBreathAt + 0.48,
      blueLeftProfileBreathAt + 1.16
    )
    const breath = 0.32 * Math.sin((3 * TAU * phase) / blueLeftProfilePeriod) - 0.35 * exhale
    const noticed = eye ? t - (actor.noticedAt ?? -50) : -1
    const notice = pulse(noticed, 0.07, 0.32, 1.08, 1.96)
    const turn = pulse(noticed, 0.24, 0.57, 1.24, 2.08)
    if (turn) visitor.copy(eye).applyMatrix4(inverse.copy(o.matrixWorld).invert()).sub(centre)
    const yawTo = turn ? clamp(Math.atan2(visitor.x, visitor.z) - headYaw, -0.24, 0.24) : 0

    pivot(b[2], identity, waist, 0.032 + 0.015 * breath + 0.019 * listen, -0.015 * look, -0.024)
    pivot(
      b[3],
      b[2],
      neck,
      0.088 + 0.042 * listen - 0.035 * turn,
      headYaw - 0.068 * look + 0.016 * listen + yawTo * turn,
      0.031 - 0.034 * listen
    )
    for (const [i, { id, shoulder, elbow, wrist }] of body.arms.entries())
      plant(b, id, shoulder, elbow, wrist, b[2], b[id + 2], palms[i].pole)

    if (notice) {
      headWorld.multiplyMatrices(o.matrixWorld, b[3]).multiply(face.frame)
      visitor.copy(eye).applyMatrix4(inverse.copy(headWorld).invert())
    }
    const lookX = -0.19 - 0.24 * look + notice * (0.19 + clamp(visitor.x / 0.24, -0.83, 0.83))
    const lookY = 0.02 - 0.16 * listen + notice * (clamp(visitor.y / 0.24, -0.79, 0.79) - 0.02)
    const lids = blink(phase, 2.13) + blink(phase, 7.98) + blink(phase, 12.87) + blink(phase, 18.91)
    b[31].elements[7] = breath
    expression(
      b,
      face,
      lids,
      lookX,
      lookY,
      0.11 * listen + 0.15 * notice,
      -0.033,
      0.014 + 0.14 * exhale,
      0.23
    )
  }

  o.scale.setScalar(scale)
  o.rotation.set(0, yaw, 0, 'YXZ')
  a.update = update
  update(a, 0)
  o.position
    .copy(headAt)
    .sub(centre.clone().applyMatrix4(b[3]).multiplyScalar(scale).applyQuaternion(o.quaternion))
  o.updateWorldMatrix(true, false)
  supportedPose(w, a, () => {})
  a.update(a, 0)
  settleSeat(o, profileSeat)
  return a
}
