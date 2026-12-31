import { Matrix4, Vector3 } from 'three'
import { clamp, TAU } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { portrait } from './portrait.js'
import { perchPortrait, portraitRig } from './portraitBody.js'
import { pivot, pulse } from './rig.js'
import { settleSeat, closedSeat } from './blueSeat.js'
import { supportedPose } from './supportedPose.js'

export const blueClosedPeriod = 18.2
export const blueClosedBreathAt = 11.63

const identity = new Matrix4()
const scale = 1.99
const yaw = -0.38
const headAt = new Vector3(-7.13, 7.34, 31.26)
const companion = new Vector3(-5.98, 7.1, 31.68)
const point = (p) => new Vector3(...p)
const bell = (t) => Math.exp(-t * t)

function shapeFace(model, face) {
  const centre = point(face.origin)
  const p = new Vector3()
  for (const [j, shape] of model.shapes.entries()) {
    const { position } = shape.attributes
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).sub(centre).divideScalar(face.h)
      const cheek = bell((p.y + 0.24) / 0.29)
      const jaw = clamp((-p.y - 0.42) * 1.7) * clamp((p.z - 0.07) * 2.8)
      const nose = bell(p.x / 0.14) * bell((p.y + 0.21) / 0.17) * clamp((p.z - 0.46) * 4.5)
      p.x *= 1 + 0.053 * cheek - 0.088 * jaw
      p.y += 0.029 * jaw
      p.z -= 0.042 * nose
      p.multiplyScalar(face.h).add(centre)
      position.setXYZ(i, ...p)
    }
    if (!j) shape.computeVertexNormals()
  }
}

function palmFrame(at, along, back) {
  const across = new Vector3().crossVectors(along, back).normalize()
  const normal = new Vector3().crossVectors(across, along).normalize()
  return new Matrix4().makeBasis(across, along, normal).setPosition(at)
}

// The crown tilts towards the neighbour with a hand to her cheek.
// Her shoulders are partly visible. The low seat and hands on the thighs are inferred.
export function blueClosed(w, o) {
  const a = o.actor
  const reference = portraitRig(w, a, 2, true, 'sit')
  const body = { ...reference.actor.body }
  const { origin } = body.face
  const model = new Model(w, a.u, a.v, 'Синий плод · склонённое светлое лицо')
  portrait(model, origin, 2, [0, 0, 0], {
    size: 0.133,
    length: 0.72,
    wig: 0xb7a88a,
    skin: 0xefe1ca,
  })
  const face = model.faces[0]
  face.voice = ['sigh', 5.1, 0.045, blueClosedPeriod, 1.07]
  face.breathPeriod = blueClosedPeriod
  face.breathAt = blueClosedBreathAt
  shapeFace(model, face)
  perchPortrait(w, o, reference, model, body)
  a.focusTarget = companion

  const { b } = a
  const waist = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.123, origin[2] - 0.037]
  const centre = point(origin)
  const homes = [
    { wrist: [-0.204, 0.491, 0.221], along: [0.13, 0.37, 0.92], pole: [-0.94, -0.18, -0.36] },
    { wrist: [0.188, 0.343, 0.221], along: [-0.12, 0.34, 0.93], pole: [0.275, -0.42, -0.8] },
  ]
  for (const [i, arm] of body.arms.entries()) {
    const { d, id, wrist, elbow, finger } = arm
    const home = homes[i]
    // The sitting rig models its low hand with the palm laid flat.
    const planted = wrist[1] < 0.095
    const along = (planted ? new Vector3(0.26, -0.172, 0.95) : point(wrist).sub(point(elbow))).normalize()
    const back = planted ? new Vector3(0, 1, 0) : new Vector3(d, 0, -0.18)
    back
      .addScaledVector(along, -back.dot(along))
      .normalize()
      .applyAxisAngle(along, planted ? -0.07 : -1.48)
    const bind = palmFrame(point(wrist), along, back).invert()
    b[id + 2]
      .copy(palmFrame(point(home.wrist), point(home.along).normalize(), new Vector3(0, 1, 0)))
      .multiply(bind)
    b[finger].copy(b[id + 2])
  }

  const worldHead = new Matrix4()
  const inverse = new Matrix4()
  const visitor = new Vector3()

  function update(actor, t, eye) {
    const phase = t % blueClosedPeriod
    const dip = pulse(phase, 2.71, 4.63, 7.19, 9.58)
    const relax = pulse(phase, 14.02, 14.86, 15.73, 16.64)
    const exhale = pulse(
      phase,
      blueClosedBreathAt - 0.18,
      blueClosedBreathAt + 0.16,
      blueClosedBreathAt + 0.39,
      blueClosedBreathAt + 1.13
    )
    const breath = 0.42 * Math.sin((3 * TAU * phase) / blueClosedPeriod) - 0.28 * exhale
    const noticed = eye ? t - (actor.noticedAt ?? -50) : -1
    const notice = pulse(noticed, 0.12, 0.38, 1.08, 1.98)
    const turn = pulse(noticed, 0.29, 0.68, 1.26, 2.15)
    if (notice || turn) visitor.copy(eye).applyMatrix4(inverse.copy(o.matrixWorld).invert()).sub(centre)
    const turnYaw = turn ? clamp(Math.atan2(visitor.x, visitor.z) - 0.12, -0.3, 0.3) : 0
    const turnPitch = turn
      ? clamp(-Math.atan2(visitor.y, Math.hypot(visitor.x, visitor.z)) - 0.27, -0.25, 0.25)
      : 0

    pivot(b[2], identity, waist, 0.039 + 0.014 * breath + 0.014 * dip, 0.016 * dip, -0.024 - 0.012 * dip)
    pivot(
      b[3],
      b[2],
      neck,
      0.232 + 0.074 * dip - 0.037 * relax + 0.45 * turnPitch * turn,
      0.147 + 0.045 * dip + 0.43 * turnYaw * turn,
      -0.302 - 0.046 * dip + 0.036 * relax + 0.057 * turn
    )
    for (const [i, arm] of body.arms.entries())
      plant(b, arm.id, arm.shoulder, arm.elbow, arm.wrist, b[2], b[arm.id + 2], homes[i].pole)

    if (notice) {
      worldHead.multiplyMatrices(o.matrixWorld, b[3]).multiply(face.frame)
      visitor.copy(eye).applyMatrix4(inverse.copy(worldHead).invert())
    }
    const lookX = notice ? clamp((1.3 * visitor.x) / Math.max(0.18, visitor.z), -0.83, 0.83) : 0.18
    const lookY = notice ? clamp((1.4 * visitor.y) / Math.max(0.18, visitor.z), -0.83, 0.83) : -0.55
    const flutter = pulse(phase, 8.69, 8.78, 8.87, 9.09)
    const lids = (0.964 + 0.03 * dip + 0.025 * flutter - 0.32 * relax) * (1 - 0.72 * notice)
    b[31].elements[7] = breath
    actor.fixation = 0.14 * (1 - notice)
    expression(
      b,
      face,
      clamp(lids),
      lookX,
      lookY,
      0.035 * relax + 0.12 * notice,
      0,
      0.012 + 0.09 * exhale,
      0.1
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
  settleSeat(o, closedSeat)
  return a
}
