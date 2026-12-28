import { BufferAttribute, Matrix4, Vector3 } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { clamp, TAU } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { portraitBody, portraitRig } from './portraitBody.js'
import { portrait } from './portrait.js'
import { pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

const scale = 1.81
const yaw = -0.09
const period = 17.2
const breathAt = 10.78
const identity = new Matrix4()
const point = (coordinates) => new Vector3(...coordinates)

function handFrame(at, along, back) {
  const y = along.clone().normalize()
  const x = new Vector3().crossVectors(y, back).normalize()
  const z = new Vector3().crossVectors(x, y)
  return new Matrix4().makeBasis(x, y, z).setPosition(at)
}

function shapeFace(model, face) {
  const p = new Vector3()
  const h = face.h
  const centre = point(face.origin)
  const bell = (x) => Math.exp(-(x * x))
  for (const g of model.shapes) {
    const { position, joints, color } = g.attributes
    const iris = [face.slot + 2, face.slot + 3].includes(joints?.getX(0))
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).sub(centre).divideScalar(h)
      const front = clamp(3.2 * (p.z - 0.18))
      const chin = clamp((-p.y - 0.26) * 1.45) * front
      const bridge = bell(p.x / 0.17) * bell((p.y + 0.205) / 0.182) * front
      p.x = p.x * (1 - 0.14 * chin - 0.1 * bridge) - 0.017 * chin
      p.z = p.z - 0.068 * bridge + 0.025 * chin
      p.y += 0.018 * chin
      p.multiplyScalar(h).add(centre)
      position.setXYZ(i, p.x, p.y, p.z)
      if (iris && color.getZ(i) > color.getX(i))
        color.setXYZ(i, 1.18 * color.getX(i), 0.48 * color.getY(i), 0.26 * color.getZ(i))
    }
    if (g === model.shapes[0]) g.computeVertexNormals()
  }
}

// Atlas 199/200. The dark, almost level eyes, high forehead and warm hair
// show above the two people with the cherry. The low kneel is inferred.
export function bluePeering(w, o) {
  const a = o.actor
  const reference = portraitRig(w, a, 2, true, 'kneel')
  const body = { ...reference.actor.body }
  const { origin } = body.face
  const model = new Model(w, a.u, a.v, 'Синий плод · светлое лицо за вишней')
  portrait(model, origin, 2, [0, 0, 0], {
    size: 0.128,
    length: 1.19,
    wig: 0x9b865e,
    skin: 0xead9bf,
  })
  const face = model.faces[0]
  face.voice = ['sigh', 5.8, 0.052, period, 1.09]
  face.breathPeriod = period
  face.breathAt = breathAt
  shapeFace(model, face)
  model.wash(model.shapes[0], [888.4, 769.8, 11.4, 18.7], 0.07)
  for (const g of model.shapes)
    if (!g.hasAttribute('art'))
      g.setAttribute('art', new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3))

  for (const [key, cached] of w.poses) if (cached === o) w.poses.set(key, o.clone(false))
  o.geometry = mergeGeometries([portraitBody(reference.geometry), model.mesh(w.flesh).geometry])
  o.geometry.sitter = body
  o.geometry.computeBoundingSphere()
  o.geometry.boundingSphere.radius += 0.12
  o.name = model.name
  body.face = face
  a.body = body
  a.carrier = true
  if (a.collider === w.blocks?.length - 1) w.blocks.pop()
  delete a.collider

  o.scale.setScalar(scale)
  o.rotation.set(0, yaw, 0, 'YXZ')
  o.position.set(-2.912, 5.725, 31.478)
  o.updateWorldMatrix(true, false)
  const inverse = o.matrixWorld.clone().invert()
  const local = (p) => point(p).applyMatrix4(inverse)
  const direction = (p) => point(p).transformDirection(inverse)
  const rests = [
    [
      [-3.465, 6.56, 31.92],
      [-0.19, -0.85, 0.49],
      [0.05, 0.51, 0.86],
      [-0.57, -0.7, -0.41],
    ],
    [
      [-2.687, 6.57, 31.88],
      [0.04, -0.94, 0.34],
      [0.13, 0.31, 0.94],
      [0.61, -0.76, -0.23],
    ],
  ]
  const { b } = a
  // Ease the soft underside of the shins onto the return of the rind.
  for (const leg of body.legs) b[leg.thigh + 1].elements[13] = -0.008
  const arms = body.arms.map((arm, i) => {
    const [position, along, back, pole] = rests[i]
    const cuff = point(arm.wrist).sub(point(arm.elbow)).normalize()
    const bindBack = new Vector3(arm.d, 0, -0.18).applyAxisAngle(cuff, 0.23 * arm.d)
    const bind = handFrame(point(arm.wrist), cuff, bindBack).invert()
    b[arm.id + 2].copy(handFrame(local(position), direction(along), direction(back))).multiply(bind)
    b[arm.finger].copy(b[arm.id + 2])
    return { ...arm, pole: direction(pole).toArray() }
  })
  const waist = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.122, origin[2] - 0.041]
  const companion = new Vector3(-3.273, 7.83, 33.333)
  const cherry = new Vector3(-2.993, 7.475, 33.877)
  const toHead = new Matrix4()
  const centre = point(origin)
  const focus = new Vector3()
  const lookedAt = new Vector3()
  a.focusTarget = companion
  a.update = (actor, t, eye) => {
    const phase = t % period
    const glimpse = pulse(phase, 2.09, 3.36, 6.87, 8.75)
    const follow = pulse(phase, 2.44, 3.94, 7.22, 9.06)
    const breath = Math.sin((2 * TAU * phase) / period)
    const exhale = pulse(phase, breathAt - 0.19, breathAt + 0.09, breathAt + 0.42, breathAt + 1.14)
    const noticed = t - (actor.noticedAt ?? -50)
    const eyesFirst = eye ? pulse(noticed, 0.06, 0.28, 1.16, 1.91) : 0
    const headLater = eye ? pulse(noticed, 0.23, 0.62, 1.29, 2.03) : 0
    let turn = 0,
      lift = 0
    if (eyesFirst || headLater) {
      lookedAt.copy(eye).applyMatrix4(inverse).sub(centre)
      turn = clamp(Math.atan2(lookedAt.x, lookedAt.z) + 0.22, -0.34, 0.34)
      lift = clamp(Math.atan2(lookedAt.y, Math.hypot(lookedAt.x, lookedAt.z)), -0.24, 0.24)
    }
    pivot(b[2], identity, waist, 0.009 * breath - 0.017 * follow, 0.026 * follow, -0.011 * follow)
    pivot(
      b[3],
      b[2],
      neck,
      0.058 + 0.093 * follow - 0.49 * lift * headLater,
      -0.217 + 0.068 * follow + 0.56 * turn * headLater,
      -0.025 + 0.029 * follow
    )
    for (const arm of arms)
      plant(b, arm.id, arm.shoulder, arm.elbow, arm.wrist, b[2], b[arm.id + 2], arm.pole)

    toHead.multiplyMatrices(o.matrixWorld, b[3]).invert()
    focus.copy(companion).lerp(cherry, glimpse)
    if (eyesFirst) focus.lerp(eye, eyesFirst * 0.73)
    focus.applyMatrix4(toHead).sub(centre)
    const lookX = clamp(-0.15 + (1.48 * focus.x) / Math.max(0.14, focus.z), -0.89, 0.89)
    const lookY = clamp(0.06 + (1.66 * focus.y) / Math.max(0.14, focus.z), -0.86, 0.86)
    const blinkAt = (start) => pulse(phase, start, start + 0.078, start + 0.121, start + 0.284)
    const lids = Math.max(
      blinkAt(1.16),
      blinkAt(5.39),
      blinkAt(9.72),
      blinkAt(14.4),
      0.55 * blinkAt(14.75)
    )
    b[31].elements[7] = 0.48 * breath - 0.2 * exhale
    expression(
      b,
      face,
      lids,
      lookX,
      lookY,
      0.074 * glimpse + 0.065 * eyesFirst,
      0,
      0.012 + 0.11 * exhale,
      0.105 + 0.06 * glimpse
    )
  }
  a.restYaw = -0.217
  a.restPitch = 0.058
  supportedPose(w, a, () => {})
  a.update(a, 0)
  return a
}
