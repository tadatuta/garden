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

const skin = 0xb3a58a
const period = 20.73
const sighAt = 13.46
const rest = new Matrix4()

function finishNape(model, face) {
  const p = new Vector3()
  const dye = color(0xffffff)
  const ridge = color(0x564b32)
  const shade = color(0x29261b)
  const halfTone = color(0x786b4f)
  const smooth = MathUtils.smoothstep
  for (const shape of model.shapes) {
    const { position, joints, color: tint } = shape.attributes
    if (joints.getX(0) !== face.slot) continue
    const hair = joints.getY(0) === 2
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = p
      const back = smooth(-z, -0.1, 0.71)
      dye.fromBufferAttribute(tint, i)
      if (hair) {
        const angle = Math.atan2(x, z + 0.12)
        const high = smooth(y, 0.47, 1.17)
        const edge = back * (1 - smooth(y, -0.47, 0.29))
        const sweep = 0.5 + 0.5 * Math.cos(18 * angle + 8.5 * y - 3.7 * z)
        // The crown in the panel is low and broad, with its sweep falling
        // into the shadow at the back of the head.
        p.x = x * (1 + 0.046 * back) - 0.021 * high
        p.y = y - 0.081 * high - edge * (0.075 + 0.032 * sweep)
        p.z = z - 0.025 * back * smooth(y, -0.34, 0.28)
        dye.lerp(shade, 0.22 * edge).lerp(ridge, (0.045 + 0.083 * sweep) * (0.4 + 0.6 * high))
        p.multiplyScalar(face.h).applyMatrix4(face.frame)
        position.setXYZ(i, p.x, p.y, p.z)
      } else {
        dye.lerp(halfTone, 0.15 * back * (1 - smooth(y, -0.35, 0.13)))
      }
      tint.setXYZ(i, dye.r, dye.g, dye.b)
    }
    if (hair) shape.computeVertexNormals()
  }
}

export function westCorner(w, o) {
  const a = o.actor
  const { b } = a
  const reference = portraitRig(w, a, 1, false, 'sit')
  const body = { ...reference.actor.body }
  const { origin } = body.face
  const model = new Model(w, a.u, a.v, 'У левой границы круга · зритель у рамы')
  portrait(model, origin, 5, [0, 0, 0], {
    skin,
    size: 0.118,
    wig: 0x2b281c,
    length: 0.49,
    sitter: true,
  })
  const face = model.faces[0]
  finishNape(model, face)
  Object.assign(face, {
    voice: ['sigh', 3.55, 0.022, period, 0.91],
    breathAt: sighAt,
    breathPeriod: period,
  })
  replacePortrait(w, o, model, body, { reference, skin, margin: 0.25 })
  b[27].elements[0] = 0.17

  // Below the hair and a sliver of skin, the pose is hidden behind the others.
  // Sit with staggered soles, a braced palm and the other hand beside the thigh.
  const [loose, braceSource] = body.arms
  const braceAxis = new Vector3(0.26, -0.172, 0.95).normalize()
  const brace = {
    ...braceSource,
    knuckle: new Vector3(...braceSource.wrist).addScaledVector(braceAxis, 0.086).toArray(),
  }
  body.arms = [loose, brace]
  const looseHand = palmTarget(
    loose,
    1.48,
    [-0.337, 0.368, 0.381],
    [0.21, -0.31, 0.925],
    [0.91, 0.31, -0.09]
  )
  // The low hand already bends at the wrist in its bind pose.
  const palmFrame = (at, forward, inside, roll = 0) => {
    inside.addScaledVector(forward, -inside.dot(forward)).normalize().applyAxisAngle(forward, roll)
    return new Matrix4()
      .makeBasis(forward, inside, new Vector3().crossVectors(forward, inside))
      .setPosition(...at)
  }
  const palmBind = palmFrame(brace.wrist, braceAxis, new Vector3(0, -1, 0), -0.07)
  const braceBase = palmFrame(
    [0.365, 0.074, -0.166],
    new Vector3(0.16, -0.31, 0.93).normalize(),
    new Vector3(0.017, -1, -0.02)
  ).multiply(palmBind.invert())
  const braceHand = new Matrix4()
  const fixed = b.slice(19, 25).map(() => new Matrix4())
  const rolls = [armRoll(loose, -0.16), armRoll(brace, -0.15)]
  const { position, joints } = o.geometry.attributes
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const point = new Vector3()
  const blended = new Vector3()
  const seat = []
  const soles = [[], []]
  const palm = []
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    if (joint === 1 && position.getY(i) < body.pelvis) seat.push(i)
    if (joint === 21 || joint === 24) soles[(joint - 21) / 3].push(i)
    if (joint === brace.id + 2 || joint === brace.finger) palm.push(i)
  }

  function clearance(indices) {
    let gap = Infinity
    for (const i of indices) {
      point.fromBufferAttribute(position, i)
      blended.copy(point).applyMatrix4(b[joints.getY(i)])
      point
        .applyMatrix4(b[joints.getX(i)])
        .lerp(blended, joints.getZ(i) / 255)
        .applyMatrix4(o.matrixWorld)
      gap = Math.min(gap, point.y - ground(point.x, point.z))
    }
    return gap
  }

  a.fitGround = () => {
    const { x, z } = o.position
    o.position.y = ground(x, z)
    o.updateWorldMatrix(true, false)
    b[1].identity()
    b[2].identity()
    for (let j = 19; j < 25; j++) b[j].identity()
    for (let pass = 0; pass < 2; pass++) {
      o.position.y += 0.0035 - clearance(seat)
      o.updateWorldMatrix(true, false)
      for (const [i, { d, hip, knee, ankle, thigh }] of body.legs.entries()) {
        const foot = pivot(
          b[thigh + 2],
          rest,
          ankle,
          i === 0 ? 0.095 : 0.131,
          d * 0.14,
          d * 0.012,
          i === 0 ? 0.116 : 0.016,
          0,
          (i === 0 ? 0.759 : 0.785) - ankle[2]
        )
        foot.elements[13] += (0.0034 - clearance(soles[i])) / o.scale.y
        plant(b, thigh, hip, knee, ankle, rest, foot, [d * 0.21, 1, 0.12])
      }
    }
    for (let i = 0; i < fixed.length; i++) fixed[i].copy(b[19 + i])
    b[brace.id + 2].copy(braceBase)
    b[brace.finger].copy(braceBase)
    braceHand.copy(braceBase).elements[13] += (0.0038 - clearance(palm)) / o.scale.y
  }
  a.fitGround()

  const pelvis = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.114, origin[2] - 0.021]
  const x = X(506)
  const z = Z(404)
  const show = new Vector3(x, ground(x, z) + 2.1, z)
  const aim = new Vector3()
  const inverse = new Matrix4()
  const interestAt = (phase) => pulse(phase, 1.58, 3.61, 6.42, 9.1)
  a.focusTarget = show
  a.study = (t) => ({ fix: 0.54 * interestAt(MathUtils.euclideanModulo(t, period)) })

  function pose(actor, t, eye) {
    const phase = MathUtils.euclideanModulo(t, period)
    const interest = interestAt(phase)
    const inhale = pulse(phase, 12.05, 13.05, 13.24, 13.75)
    const exhale = pulse(phase, sighAt - 0.29, 13.71, 13.99, 14.98)
    const breath = 0.26 * Math.sin((TAU * 4 * phase) / period) + 0.4 * inhale - 0.43 * exhale
    b[31].elements[7] = breath
    for (let i = 0; i < fixed.length; i++) b[19 + i].copy(fixed[i])
    pivot(
      b[2],
      rest,
      pelvis,
      0.112 + 0.021 * interest,
      0.029 + 0.036 * interest,
      -0.036,
      0,
      0.0024 * breath
    )

    inverse.multiplyMatrices(o.matrixWorld, b[2]).invert()
    aim.copy(show).applyMatrix4(inverse).sub(point.fromArray(origin))
    const showYaw = Math.atan2(aim.x, aim.z)
    const showPitch = -Math.atan2(aim.y, Math.hypot(aim.x, aim.z))
    const baseYaw = MathUtils.lerp(0.34, showYaw, 0.73 * interest)
    const basePitch = MathUtils.lerp(0.024, showPitch, 0.72 * interest) - 0.038 * inhale
    const elapsed = eye && actor.noticedAt != null ? t - actor.noticedAt : -1
    const glance = pulse(elapsed, 0.018, 0.15, 1.11, 1.91)
    const turn = pulse(elapsed, 0.19, 0.66, 1.23, 2.18)
    let visitorYaw = 0
    let visitorPitch = 0
    if (glance || turn) {
      aim.copy(eye).applyMatrix4(inverse).sub(point.fromArray(origin))
      const delta = Math.atan2(aim.x, aim.z) - baseYaw
      visitorYaw = clamp(Math.atan2(Math.sin(delta), Math.cos(delta)), -1.09, 0.81)
      visitorPitch = clamp(-Math.atan2(aim.y, Math.hypot(aim.x, aim.z)) - basePitch, -0.37, 0.26)
    }
    pivot(
      b[3],
      b[2],
      neck,
      basePitch + 0.8 * turn * visitorPitch,
      baseYaw + 0.84 * turn * visitorYaw,
      0.039 - 0.026 * interest - 0.024 * turn
    )
    const blink = (at) => pulse(phase, at, at + 0.067, at + 0.108, at + 0.233)
    expression(
      b,
      face,
      Math.max(blink(0.92), blink(5.14), blink(9.63), blink(13.54), blink(17.11), blink(19.43)),
      clamp(
        1.83 * ((showYaw - baseYaw) * interest * (1 - glance) + (glance - 0.84 * turn) * visitorYaw),
        -1,
        1
      ),
      clamp(
        -1.75 *
          ((showPitch - basePitch) * interest * (1 - glance) + (glance - 0.8 * turn) * visitorPitch),
        -1,
        1
      ),
      0.056 + 0.16 * interest + 0.13 * glance,
      0.027 + 0.056 * interest,
      0.046 + 0.49 * exhale,
      0.067 + 0.09 * interest,
      -0.048
    )
    actor.fixation = 0.54 * interest * (1 - glance)

    for (const [i, { d, id, finger, shoulder, elbow, wrist }] of body.arms.entries()) {
      const hand = b[id + 2].copy(i === 0 ? looseHand : braceHand)
      b[finger].copy(hand)
      plant(b, id, shoulder, elbow, wrist, b[2], hand, [
        d,
        i === 0 ? -0.67 : -0.23,
        i === 0 ? -0.36 : -0.18,
      ])
      b[id].multiply(rolls[i])
    }
  }
  a.update = pose
  pose(a, 0)
  fairShoulders(o, 20)
  supportedPose(w, a, () => {})
  return o
}
