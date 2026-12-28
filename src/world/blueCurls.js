import { BufferAttribute, Matrix4, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { clamp, color, TAU } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { portraitBody, portraitRig } from './portraitBody.js'
import { portrait, skins } from './portrait.js'
import { assign, pivot, pulse } from './rig.js'
import { tone } from './sculpt.js'
import { supportedPose } from './supportedPose.js'

export const blueCurlsPeriod = 18.6
export const blueCurlsBreathAt = 12.32
const scale = 1.99
const yaw = 0.05
const skin = 0x433d37
const hair = 0x252421
const identity = new Matrix4()
const headAt = new Vector3(-3.87, 8.27, 30.3)
const companion = new Vector3(-2.96, 7.94, 31.85)
const cherry = new Vector3(-2.993, 7.475, 33.877)
const point = (p) => new Vector3(...p)
const bell = (x) => Math.exp(-x * x)

function shapeFace(model, face) {
  const centre = point(face.origin)
  const p = new Vector3()
  const { h } = face
  const forehead = color(0x3d4446)
  const sclera = color(0xb09e82)
  for (const [index, g] of model.shapes.entries()) {
    const { position, color: pigment, joints } = g.attributes
    const white = joints.getX(0) === face.slot + 1
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).sub(centre).divideScalar(h)
      const upper = bell((p.y - 0.48) / 0.44)
      const jaw = clamp((-p.y - 0.36) * 1.48) * clamp((p.z + 0.1) * 2.4)
      p.x *= 1 + 0.086 * upper - 0.084 * jaw
      p.z += 0.035 * upper * clamp(p.z * 1.8)
      if (!index) {
        const glaze = 0.72 * upper * clamp((p.z - 0.18) * 1.8)
        pigment.setXYZ(
          i,
          pigment.getX(i) * (1 - glaze) + forehead.r * glaze,
          pigment.getY(i) * (1 - glaze) + forehead.g * glaze,
          pigment.getZ(i) * (1 - glaze) + forehead.b * glaze
        )
      }
      if (white)
        pigment.setXYZ(
          i,
          0.65 * pigment.getX(i) + 0.35 * sclera.r,
          0.65 * pigment.getY(i) + 0.35 * sclera.g,
          0.65 * pigment.getZ(i) + 0.35 * sclera.b
        )
      p.multiplyScalar(h).add(centre)
      position.setXYZ(i, p.x, p.y, p.z)
    }
    if (!index) g.computeVertexNormals()
  }
}

function ringlets(m, face) {
  const start = m.shapes.length
  const count = m.world.cpu ? 25 : 43
  for (let j = 0; j < count; j++) {
    const a = j * 2.39996
    const tilt = 0.26 + 0.98 * Math.sqrt((j + 0.5) / count)
    const normal = new Vector3(Math.sin(a) * Math.sin(tilt), Math.cos(tilt), Math.cos(a) * Math.sin(tilt))
    const side = new Vector3(Math.cos(a), 0, -Math.sin(a))
    const up = new Vector3().crossVectors(normal, side)
    const crown = 1 + 0.086 * bell((0.14 + 0.95 * normal.y - 0.48) / 0.44)
    const root = new Vector3(0.765 * crown * normal.x, 0.14 + 0.947 * normal.y, -0.057 + 0.874 * normal.z)
    const radius = 0.048 + 0.022 * (0.5 + 0.5 * Math.sin(j * 5.13))
    const path = Array.from({ length: 15 }, (_, i) => {
      const t = i / 14
      const turn = a + 5.78 * t
      const arc = Math.sin(Math.PI * t)
      return root
        .clone()
        .addScaledVector(side, radius * Math.cos(turn))
        .addScaledVector(up, radius * Math.sin(turn) * 0.83)
        .addScaledVector(normal, -0.025 + 0.068 * arc)
        .multiplyScalar(face.h)
        .add(point(face.origin))
        .toArray()
    })
    m.curl(
      path,
      [0.0006, 0.0022, 0.0021, 0.0016, 0.0003],
      tone(hair, 1.11 + 0.24 * Math.sin(j * 4.21)),
      15,
      6
    )
  }
  assign(m, start, face.slot)
}

function palmFrame(at, along, back) {
  const across = new Vector3().crossVectors(along, back).normalize()
  return new Matrix4().makeBasis(across, along, new Vector3().crossVectors(across, along)).setPosition(at)
}

// Atlas 183/199. The curls and an open eye show above the cherry group.
// The lower figure is concealed. The raised return of the rind takes the shins.
export function blueCurls(w, o) {
  const a = o.actor
  const reference = portraitRig(w, a, 3, false, 'kneel')
  const body = { ...reference.actor.body }
  const { origin } = body.face
  const model = new Model(w, a.u, a.v, 'Синий плод · лицо с тёмными кудрями')
  portrait(model, origin, 3, [0, 0, 0], { size: 0.126, skin, wig: hair })
  const face = model.faces[0]
  face.voice = ['sigh', 5.9, 0.044, blueCurlsPeriod, 0.95]
  face.breathPeriod = blueCurlsPeriod
  face.breathAt = blueCurlsBreathAt
  shapeFace(model, face)
  ringlets(model, face)
  model.wash(model.shapes[0], [880, 763, 12.4, 15.1], 0.047)
  for (const g of model.shapes)
    if (!g.hasAttribute('art'))
      g.setAttribute('art', new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3))

  const torso = portraitBody(reference.geometry)
  const complexion = torso.attributes.color
  const oldSkin = color(skins[3])
  const newSkin = color(skin)
  for (let i = 0; i < complexion.count; i++)
    complexion.setXYZ(
      i,
      (complexion.getX(i) * newSkin.r) / oldSkin.r,
      (complexion.getY(i) * newSkin.g) / oldSkin.g,
      (complexion.getZ(i) * newSkin.b) / oldSkin.b
    )
  for (const [key, cached] of w.poses) if (cached === o) w.poses.set(key, o.clone(false))
  o.geometry = mergeGeometries([torso, model.mesh(w.flesh).geometry])
  o.geometry.sitter = body
  o.geometry.computeBoundingSphere()
  o.geometry.boundingSphere.radius += 0.16
  o.name = model.name
  body.face = face
  a.body = body
  a.pose = 'kneel'
  a.carrier = true
  if (a.collider === w.blocks?.length - 1) w.blocks.pop()
  delete a.collider

  const { b } = a
  const waist = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.119, origin[2] - 0.038]
  const hands = body.arms.map((arm) => {
    const { d, id, elbow, wrist, finger } = arm
    const cuff = point(wrist).sub(point(elbow)).normalize()
    const back = new Vector3(d, 0, -0.18)
    back
      .addScaledVector(cuff, -back.dot(cuff))
      .normalize()
      .applyAxisAngle(cuff, 0.23 * d)
    const bind = palmFrame(point(wrist), cuff, back).invert()
    const rest = new Vector3(0.235 * d, d < 0 ? 0.513 : 0.547, d < 0 ? 0.168 : 0.192)
    const along = new Vector3(-0.05 * d, -0.818, 0.572).normalize()
    const target = b[id + 2].copy(palmFrame(rest, along, new Vector3(d, 0.09, 0.21))).multiply(bind)
    b[finger].copy(target)
    return target
  })
  const centre = point(origin)
  const gaze = new Vector3()
  const towardsVisitor = new Vector3()
  const faceSpace = new Matrix4()
  const inverse = new Matrix4()
  const period = blueCurlsPeriod
  const breathAt = blueCurlsBreathAt
  const blinkAt = (t, at) => pulse(t, at, at + 0.078, at + 0.124, at + 0.282)

  a.focusTarget = cherry
  a.update = (actor, t, eye) => {
    const phase = t % period
    const attention = pulse(phase, 2.5, 3.63, 6.47, 8.31)
    const follow = pulse(phase, 2.87, 4.15, 6.81, 8.64)
    const exhale = pulse(phase, breathAt - 0.18, breathAt + 0.16, breathAt + 0.48, breathAt + 1.17)
    const breath = Math.sin((3 * TAU * phase) / period)
    const elapsed = eye ? t - (actor.noticedAt ?? -50) : -1
    const notice = pulse(elapsed, 0.05, 0.29, 1.18, 1.93)
    const turn = pulse(elapsed, 0.27, 0.68, 1.33, 2.11)
    let turnYaw = 0,
      turnPitch = 0
    if (turn) {
      towardsVisitor.copy(eye).applyMatrix4(inverse.copy(o.matrixWorld).invert()).sub(centre)
      const delta = Math.atan2(towardsVisitor.x, towardsVisitor.z) - 0.31
      turnYaw = clamp(Math.atan2(Math.sin(delta), Math.cos(delta)), -0.33, 0.33)
      turnPitch = clamp(
        -Math.atan2(towardsVisitor.y, Math.hypot(towardsVisitor.x, towardsVisitor.z)) - 0.16,
        -0.24,
        0.24
      )
    }
    pivot(b[2], identity, waist, 0.034 + 0.012 * breath + 0.017 * follow, 0.018 * follow, -0.009 * follow)
    pivot(
      b[3],
      b[2],
      neck,
      0.126 - 0.059 * follow + 0.52 * turnPitch * turn,
      0.282 + 0.12 * follow + 0.57 * turnYaw * turn,
      -0.092 + 0.027 * follow
    )
    for (const [i, arm] of body.arms.entries())
      plant(b, arm.id, arm.shoulder, arm.elbow, arm.wrist, b[2], hands[i], [0.93 * arm.d, -0.28, -0.33])

    gaze.copy(cherry).lerp(companion, attention * 0.83)
    if (notice) gaze.lerp(eye, notice * 0.76)
    faceSpace.multiplyMatrices(o.matrixWorld, b[3]).multiply(face.frame)
    gaze.applyMatrix4(inverse.copy(faceSpace).invert())
    const depth = Math.max(0.17, gaze.z)
    const lookX = clamp(0.12 + (1.75 * gaze.x) / depth, -0.94, 0.94)
    const lookY = clamp(0.016 + (1.65 * gaze.y) / depth, -0.88, 0.88)
    const lids = Math.max(
      blinkAt(phase, 1.26),
      blinkAt(phase, 5.51),
      blinkAt(phase, 9.46),
      blinkAt(phase, 14.78),
      0.68 * blinkAt(phase, 15.13)
    )
    actor.fixation = (0.49 + 0.2 * attention) * (1 - notice)
    b[31].elements[7] = 0.46 * breath - 0.33 * exhale
    expression(
      b,
      face,
      lids,
      lookX,
      lookY,
      0.05 + 0.13 * attention + 0.08 * notice,
      0,
      0.016 + 0.123 * exhale,
      0.031 + 0.061 * follow,
      0.045
    )
  }

  o.rotation.set(0, yaw, 0, 'YXZ')
  o.scale.setScalar(scale)
  a.update(a, 0)
  o.position
    .copy(headAt)
    .sub(centre.clone().applyMatrix4(b[3]).multiplyScalar(scale).applyQuaternion(o.quaternion))
  o.updateWorldMatrix(true, false)
  supportedPose(w, a, () => {})
  a.update(a, 0)
  return a
}
