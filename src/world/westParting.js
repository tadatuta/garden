import { MathUtils, Matrix4, Vector3 } from 'three'
import { clamp, color, TAU } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { armRoll, fairShoulders } from './fairShoulders.js'
import { terrainY } from './grove.js'
import { palmTarget } from './lawnSupports.js'
import { height, X, Z } from './map.js'
import { portrait } from './portrait.js'
import { portraitRig, replacePortrait } from './portraitBody.js'
import { pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

const skin = 0xc8bd9f
const period = 19.82
const sighAt = 10.86
const rest = new Matrix4()

function partHair(model, face) {
  const point = new Vector3()
  const umber = color(0x2a281e)
  const reflected = color(0x756b4e)
  const scalp = color(0x8f8064)
  const pigment = color(0xffffff)
  const smooth = MathUtils.smoothstep
  for (const shape of model.shapes) {
    const { position, joints, color: tint } = shape.attributes
    const hair = joints.getX(0) === face.slot && joints.getY(0) === 2
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = point
      pigment.fromBufferAttribute(tint, i)
      if (hair) {
        const front = smooth(z, 0.23, 0.67)
        const brow = front * smooth(y, 0.16, 0.49) * (1 - smooth(y, 0.63, 0.93))
        const fall = brow * smooth(x, 0.04, 0.55)
        const angle = Math.atan2(x, z + 0.057)
        const seam = (angle - 0.416 + 0.13 * (y - 0.59)) / 0.067
        const part = Math.exp(-seam * seam) * smooth(y, 0.48, 0.75) * front
        const strand = 0.5 + 0.5 * Math.cos(26 * angle + 5 * y + 6 * x * y)
        point.x += 0.096 * brow + 0.039 * fall
        point.y -= 0.112 * fall + 0.034 * part
        point.z += 0.047 * fall - 0.024 * part
        pigment
          .lerp(umber, 0.32)
          .lerp(reflected, brow * (0.03 + 0.16 * strand))
          .lerp(scalp, 0.29 * part)
      } else {
        const plane = smooth(z, 0.34, 0.68) * smooth(-x, -0.12, 0.38) * smooth(y, -0.53, -0.18)
        pigment.lerp(reflected, 0.087 * plane)
      }
      point.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, point.x, point.y, point.z)
      tint.setXYZ(i, pigment.r, pigment.g, pigment.b)
    }
    shape.computeVertexNormals()
  }
}

export function westParting(w, o) {
  const a = o.actor
  const { b } = a
  const reference = portraitRig(w, a, 1, false, 'sit')
  const body = { ...reference.actor.body }
  const { origin } = body.face
  const model = new Model(w, a.u, a.v, 'У левой границы круга · зритель с пробором')
  portrait(model, origin, 1, [0, 0, 0], {
    skin,
    size: 0.122,
    wig: 0x302a1e,
    length: 0.64,
    sitter: true,
  })
  const face = model.faces[0]
  partHair(model, face)
  Object.assign(face, {
    voice: ['sigh', 3.9, 0.026, period, 0.984],
    breathAt: sighAt,
    breathPeriod: period,
  })
  replacePortrait(w, o, model, body, { reference, skin, margin: 0.28 })

  // Only the head clears the front row. Keep the knees near each other
  // and let the far palm carry part of the weight behind the hip.
  const [near, support] = body.arms
  const { position, joints } = o.geometry.attributes
  const seat = []
  const soles = [[], []]
  const palm = []
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    if (joint === 1 && position.getY(i) < body.pelvis) seat.push(i)
    if (joint === 21 || joint === 24) soles[(joint - 21) / 3].push(i)
    if (joint === support.id + 2 || joint === support.finger) palm.push(i)
  }
  const point = new Vector3()
  const blended = new Vector3()
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const planted = b.slice(19, 25).map(() => new Matrix4())
  // The seated rig sculpts the braced hand with a different axis from
  // its forearm. Align the palm itself with the grass.
  const palmFrame = (at, along, inside, roll = 0) => {
    inside.addScaledVector(along, -inside.dot(along)).normalize().applyAxisAngle(along, roll)
    return new Matrix4()
      .makeBasis(along, inside, new Vector3().crossVectors(along, inside))
      .setPosition(...at)
  }
  const palmBind = palmFrame(
    support.wrist,
    new Vector3(0.26, -0.172, 0.95).normalize(),
    new Vector3(0, -1, 0),
    -0.07
  )
  const palmBase = palmFrame(
    [0.307, 0.07, -0.076],
    new Vector3(0.29, -0.031, 0.956).normalize(),
    new Vector3(0, -1, 0)
  ).multiply(palmBind.invert())
  const groundHand = new Matrix4()

  function gap(indices) {
    let clearance = Infinity
    for (const i of indices) {
      point.fromBufferAttribute(position, i)
      blended.copy(point).applyMatrix4(b[joints.getY(i)])
      point
        .applyMatrix4(b[joints.getX(i)])
        .lerp(blended, joints.getZ(i) / 255)
        .applyMatrix4(o.matrixWorld)
      clearance = Math.min(clearance, point.y - ground(point.x, point.z))
    }
    return clearance
  }

  a.fitGround = () => {
    o.position.y = ground(o.position.x, o.position.z)
    o.updateWorldMatrix(true, false)
    b[1].identity()
    b[2].identity()
    o.position.y += 0.003 - gap(seat)
    o.updateWorldMatrix(true, false)
    for (const [i, { d, hip, knee, ankle, thigh }] of body.legs.entries()) {
      const foot = pivot(
        b[thigh + 2],
        rest,
        ankle,
        0,
        d * 0.09,
        0.031 * d,
        -0.011 * d,
        0,
        i === 0 ? -0.073 : 0.018
      )
      foot.elements[13] += (0.0032 - gap(soles[i])) / o.scale.y
      plant(b, thigh, hip, knee, ankle, rest, foot, [d * 0.14, 1, 0.18])
    }
    for (let i = 0; i < planted.length; i++) planted[i].copy(b[19 + i])
    groundHand.copy(palmBase)
    b[support.id + 2].copy(groundHand)
    b[support.finger].copy(groundHand)
    groundHand.elements[13] += (0.0033 - gap(palm)) / o.scale.y
  }
  a.fitGround()

  const pelvis = [body.hips, body.pelvis, 0]
  const nape = [origin[0], origin[1] - 0.114, origin[2] - 0.02]
  const relaxedHand = palmTarget(
    near,
    1.48,
    [-0.287, 0.33, 0.257],
    [0.19, -0.51, 0.82],
    [0.54, -0.67, -0.39]
  )
  const handAxis = new Vector3(...near.wrist).sub(new Vector3(...near.elbow)).normalize()
  const curlAxis = new Vector3()
    .crossVectors(handAxis, new Vector3(-near.d, 0, 0.18))
    .normalize()
    .applyAxisAngle(handAxis, near.d * 1.48)
  const nearRoll = armRoll(near, -0.17)
  const supportRoll = armRoll(support, -0.12)
  const target = new Vector3(X(520), ground(X(520), Z(399)) + 1.29, Z(399))
  const aim = new Vector3()
  const inverse = new Matrix4()
  const watchShow = (t) => pulse(t, 1.12, 3.14, 6.31, 8.97)
  a.focusTarget = target
  a.study = (t) => ({ fix: 0.51 * watchShow(MathUtils.euclideanModulo(t, period)) })

  function pose(actor, t, eye) {
    const phase = MathUtils.euclideanModulo(t, period)
    const watch = watchShow(phase)
    const inhale = pulse(phase, 9.59, 10.48, 10.63, 10.98)
    const exhale = pulse(phase, sighAt - 0.29, 10.99, 11.18, 12.06)
    const breath = 0.29 * Math.sin((phase * 4 * TAU) / period) + 0.47 * inhale - 0.34 * exhale
    b[31].elements[7] = breath
    for (let i = 0; i < planted.length; i++) b[19 + i].copy(planted[i])
    pivot(
      b[2],
      rest,
      pelvis,
      0.131 + 0.024 * watch - 0.014 * inhale,
      -0.103 + 0.033 * watch,
      -0.089,
      0,
      0.003 * breath
    )

    inverse.multiplyMatrices(o.matrixWorld, b[2]).invert()
    aim.copy(target).applyMatrix4(inverse).sub(point.fromArray(origin))
    const showYaw = Math.atan2(aim.x, aim.z)
    const showPitch = -Math.atan2(aim.y, Math.hypot(aim.x, aim.z))
    const baseYaw = MathUtils.lerp(-0.48, showYaw, 0.76 * watch)
    const basePitch = MathUtils.lerp(0.051, showPitch, 0.73 * watch) - 0.038 * inhale
    const noticed = eye && actor.noticedAt != null ? t - actor.noticedAt : -1
    const glance = pulse(noticed, 0.025, 0.17, 1.12, 1.89)
    const turn = pulse(noticed, 0.17, 0.64, 1.28, 2.19)
    let visitorYaw = 0
    let visitorPitch = 0
    if (glance || turn) {
      aim.copy(eye).applyMatrix4(inverse).sub(point.fromArray(origin))
      const difference = Math.atan2(aim.x, aim.z) - baseYaw
      visitorYaw = clamp(Math.atan2(Math.sin(difference), Math.cos(difference)), -0.88, 0.98)
      visitorPitch = clamp(-Math.atan2(aim.y, Math.hypot(aim.x, aim.z)) - basePitch, -0.28, 0.31)
    }
    pivot(
      b[3],
      b[2],
      nape,
      basePitch + 0.82 * turn * visitorPitch,
      baseYaw + 0.84 * turn * visitorYaw,
      -0.046 + 0.029 * watch + 0.017 * exhale
    )
    const blink = (at) => pulse(phase, at, at + 0.068, at + 0.107, at + 0.224)
    expression(
      b,
      face,
      Math.max(blink(1.08), blink(5.51), blink(10.72), blink(14.07), blink(17.33)),
      clamp(
        1.78 * ((showYaw - baseYaw) * watch * (1 - glance) + (glance - 0.84 * turn) * visitorYaw),
        -1,
        1
      ),
      clamp(
        -1.69 * ((showPitch - basePitch) * watch * (1 - glance) + (glance - 0.82 * turn) * visitorPitch),
        -1,
        1
      ),
      0.07 + 0.21 * watch + 0.16 * glance,
      0.042 + 0.064 * watch,
      0.061 + 0.52 * exhale,
      0.041 + 0.11 * watch,
      0.048 - 0.076 * watch
    )
    actor.fixation = a.study(t).fix * (1 - glance)

    const hand = b[near.id + 2].copy(relaxedHand)
    hand.elements[13] += 0.018 * watch + 0.006 * inhale
    hand.elements[14] += 0.016 * watch
    const fingers = b[near.finger].makeRotationAxis(curlAxis, 0.12 - 0.09 * watch)
    fingers.setPosition(
      point.fromArray(near.knuckle).applyMatrix4(fingers).negate().add(blended.fromArray(near.knuckle))
    )
    fingers.premultiply(hand)
    plant(b, near.id, near.shoulder, near.elbow, near.wrist, b[2], hand, [-1, -0.42, -0.16])
    b[near.id].multiply(nearRoll)
    b[support.id + 2].copy(groundHand)
    b[support.finger].copy(groundHand)
    plant(
      b,
      support.id,
      support.shoulder,
      support.elbow,
      support.wrist,
      b[2],
      groundHand,
      [1, -0.21, -0.47]
    )
    b[support.id].multiply(supportRoll)
  }
  a.update = pose
  pose(a, 0)
  fairShoulders(o, 20)
  supportedPose(w, a, () => {})
  return o
}
