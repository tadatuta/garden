import { Matrix4, Vector3 } from 'three'
import { clamp, TAU } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { perchPortrait, portraitRig } from './portraitBody.js'
import { portrait } from './portrait.js'
import { pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

export const blueCheekPeriod = 15.6
export const blueCheekBreathAt = 9.07
const scale = 1.81
const skin = 0xeed9be
const hair = 0x895f32
const unit = new Matrix4()
const vec = (p) => new Vector3(...p)

function handFrame(at, axis, back) {
  const y = axis.clone().normalize()
  const x = new Vector3().crossVectors(y, back).normalize()
  const z = new Vector3().crossVectors(x, y)
  return new Matrix4().makeBasis(x, y, z).setPosition(at)
}

function shapeFace(model, face) {
  const centre = vec(face.origin)
  const point = new Vector3()
  const bell = (x) => Math.exp(-x * x)
  for (const [j, shape] of model.shapes.entries()) {
    const { color: pigment, joints, position } = shape.attributes
    const iris = [face.slot + 2, face.slot + 3].includes(joints.getX(0))
    const locks = joints.getX(0) === face.slot && joints.getY(0) === 2
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).sub(centre).divideScalar(face.h)
      if (locks) {
        const drop = clamp((-point.y - 0.18) * 0.95)
        const nearHand = clamp((point.x - 0.28) * 1.8)
        point.y += drop * (0.63 * nearHand - 0.11 * (1 - nearHand))
        point.z += drop * (0.18 - 0.32 * nearHand)
        const pressed = nearHand * bell((point.y + 0.1) / 0.58) * bell((point.z - 0.14) / 0.44)
        point.x -= 0.2 * pressed
      } else {
        const front = clamp((point.z - 0.17) * 3)
        const jaw = front * clamp((-point.y - 0.35) * 1.6)
        const nose = front * bell(point.x / 0.16) * bell((point.y + 0.17) / 0.24)
        point.x = point.x * (1 - 0.095 * jaw) - 0.018 * jaw
        point.z += 0.035 * jaw - 0.053 * nose
        if (j === 0) {
          const blush = front * bell((Math.abs(point.x) - 0.46) / 0.17) * bell((point.y + 0.27) / 0.18)
          pigment.setXYZ(
            i,
            pigment.getX(i),
            pigment.getY(i) * (1 - 0.073 * blush),
            pigment.getZ(i) * (1 - 0.11 * blush)
          )
        }
      }
      if (iris && pigment.getZ(i) > pigment.getX(i))
        pigment.setXYZ(i, 1.08 * pigment.getX(i), 0.53 * pigment.getY(i), 0.29 * pigment.getZ(i))
      point.multiplyScalar(face.h).add(centre)
      position.setXYZ(i, point.x, point.y, point.z)
    }
    if (j === 0 || locks) shape.computeVertexNormals()
  }
}

// The left temple tips into the raised hand and its elbow descends to
// the edge of the rind. The kneel and the other hand are behind the crowd.
export function blueCheek(w, o) {
  const a = o.actor
  const reference = portraitRig(w, a, 2, true, 'kneel')
  const body = {
    ...reference.actor.body,
    arms: reference.actor.body.arms.map((arm) => ({ ...arm })),
  }
  const [free, support] = body.arms
  const model = new Model(w, a.u, a.v, 'Синий плод · лицо на ладони')
  const centre = vec(body.face.origin)
  portrait(model, body.face.origin, 2, [0, 0, 0], {
    size: 0.129,
    skin,
    wig: hair,
    length: 1.36,
  })
  const face = model.faces[0]
  face.breathPeriod = blueCheekPeriod
  face.breathAt = blueCheekBreathAt
  face.voice = ['sigh', 5.5, 0.049, blueCheekPeriod, 1.02]
  shapeFace(model, face)

  const bindAxis = (arm) => vec(arm.wrist).sub(vec(arm.elbow)).normalize()
  const supportAxis = bindAxis(support)
  const bind = handFrame(
    vec(support.wrist),
    supportAxis,
    new Vector3(1, 0, -0.18).applyAxisAngle(supportAxis, 0.23)
  )
  // At the temple the simplified hair shell sits 4 mm farther out in
  // head coordinates. Carry the contact in the head frame during blinks.
  const temple = w.cpu ? 0.166 : 0.162
  const contact = handFrame(
    centre.clone().add(new Vector3(temple, -0.107, 0.063)),
    new Vector3(-0.29, 0.952, -0.095),
    new Vector3(1, 0.23, 0.048)
  ).multiply(bind.invert())
  const freeAxis = bindAxis(free)
  const freeBack = new Vector3(-1, 0, -0.18).applyAxisAngle(freeAxis, -0.23)
  const freeBind = handFrame(vec(free.wrist), freeAxis, freeBack).invert()
  perchPortrait(w, o, reference, model, body, { skin, margin: 0.21 })

  o.scale.setScalar(scale)
  o.rotation.set(0, 0.11, 0, 'YXZ')
  const { b } = a
  const waist = [body.hips, body.pelvis, 0]
  const neck = [centre.x, centre.y - 0.121, centre.z - 0.036]
  const headAt = new Vector3(-5.98, 7.1, 31.68)
  const focus = new Vector3(-7.08, 5.65, 35.57)
  const pointer = new Vector3(-5.43, 7.33, 32.25)
  const watch = new Vector3()
  const viewed = new Vector3()
  const headSpace = new Matrix4()
  const inverse = new Matrix4()
  const supportPole = [0.255, -1, 0.085]
  const freePole = [-0.79, -0.04, -0.48]
  const freeFrame = new Matrix4()
  const blinkAt = (t, start) => pulse(t, start, start + 0.08, start + 0.116, start + 0.269)
  a.focusTarget = focus

  function pose(phase, glance, headTurn, headLift) {
    const follow = pulse(phase, 2.05, 3.51, 6.14, 7.79)
    const breath = Math.sin((2 * TAU * phase) / blueCheekPeriod)
    pivot(b[2], unit, waist, 0.068 + 0.003 * breath, 0.057 + 0.007 * follow, -0.102 - 0.003 * follow)
    pivot(
      b[3],
      b[2],
      neck,
      0.052 - 0.008 * follow + headLift * glance,
      -0.258 + 0.013 * follow + headTurn * glance,
      -0.467 + 0.005 * follow
    )
  }
  pose(0, 0, 0, 0)
  o.position
    .copy(headAt)
    .sub(centre.clone().applyMatrix4(b[3]).multiplyScalar(scale).applyQuaternion(o.quaternion))
  o.updateWorldMatrix(true, false)
  inverse.copy(o.matrixWorld).invert()
  freeFrame
    .copy(
      handFrame(
        vec([-6.415, 5.73, 31.63]).applyMatrix4(inverse),
        vec([0.31, -0.73, 0.607]).transformDirection(inverse),
        vec([-0.36, -0.23, -0.9]).transformDirection(inverse)
      )
    )
    .multiply(freeBind)

  a.update = (actor, t, eye) => {
    const phase = t % blueCheekPeriod
    const notice = eye ? t - (actor.noticedAt ?? -50) : -1
    const glance = pulse(notice, 0.24, 0.61, 1.28, 1.98)
    const eyesFirst = pulse(notice, 0.065, 0.33, 1.19, 1.86)
    const blink = Math.max(
      blinkAt(phase, 0.86),
      blinkAt(phase, 4.76),
      blinkAt(phase, 10.48),
      blinkAt(phase, 13.74)
    )
    const exhale = pulse(
      phase,
      blueCheekBreathAt - 0.14,
      blueCheekBreathAt + 0.16,
      blueCheekBreathAt + 0.48,
      blueCheekBreathAt + 1.02
    )
    const interest = pulse(phase, 1.73, 3.13, 6.02, 7.53)
    let turn = 0
    let lift = 0
    if (glance) {
      viewed.copy(eye).applyMatrix4(inverse).sub(centre)
      turn = clamp(Math.atan2(viewed.x, viewed.z) + 0.2, -0.033, 0.033)
      lift = clamp(-Math.atan2(viewed.y, Math.hypot(viewed.x, viewed.z)), -0.015, 0.015)
    }
    pose(phase, glance, turn, lift)
    b[support.id + 2].multiplyMatrices(b[3], contact)
    b[free.id + 2].copy(freeFrame)
    b[support.finger].copy(b[support.id + 2])
    b[free.finger].copy(freeFrame)
    plant(
      b,
      support.id,
      support.shoulder,
      support.elbow,
      support.wrist,
      b[2],
      b[support.id + 2],
      supportPole
    )
    plant(b, free.id, free.shoulder, free.elbow, free.wrist, b[2], freeFrame, freePole)

    watch.copy(focus).lerp(pointer, 0.28 * interest)
    if (eyesFirst) watch.lerp(eye, 0.7 * eyesFirst)
    headSpace.multiplyMatrices(o.matrixWorld, b[3]).multiply(face.frame).invert()
    watch.applyMatrix4(headSpace)
    const lookX = clamp((1.6 * watch.x) / Math.max(0.26, watch.z), -0.82, 0.82)
    const lookY = clamp(0.08 + (1.22 * watch.y) / Math.max(0.26, watch.z), -0.71, 0.79)
    b[31].elements[7] = 0.31 * Math.sin((2 * TAU * phase) / blueCheekPeriod) - 0.43 * exhale
    expression(b, face, blink, lookX, lookY, 0.032 * interest, 0.012, 0.017 + 0.074 * exhale, 0.16)
  }
  supportedPose(w, a, () => {})
  a.update(a, 0)
  return a
}
