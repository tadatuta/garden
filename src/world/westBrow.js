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

const skin = 0xd4c6a9
const period = 20.48
const sighAt = 15.16
const rest = new Matrix4()

function sweptHair(model, face) {
  const point = new Vector3()
  const pigment = color(0x2a241a)
  const ochre = color(0x786447)
  const smooth = MathUtils.smoothstep
  for (const shape of model.shapes) {
    const { position, joints, color: tint } = shape.attributes
    if (joints.getX(0) !== face.slot || joints.getY(0) !== 2) continue
    for (let i = 0; i < position.count; i++) {
      point.fromBufferAttribute(position, i).applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = point
      const forelock = smooth(z, 0.2, 0.76) * (1 - smooth(y, 0.52, 0.94))
      const sweep = forelock * Math.exp(-((x + 0.28 - (y - 0.54) * 0.69) ** 2) / 0.16)
      const crown = smooth(y, 0.41, 1.05)
      point.set(x - 0.043 * crown - 0.037 * sweep, y - 0.2 * sweep, z + 0.042 * sweep)
      point.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, point.x, point.y, point.z)
      const wash = (0.045 + 0.056 * Math.sin(19 * x - 11 * y + 4 * z) ** 2) * crown
      pigment.fromBufferAttribute(tint, i).lerp(ochre, wash)
      tint.setXYZ(i, pigment.r, pigment.g, pigment.b)
    }
    shape.computeVertexNormals()
  }
}

export function westBrow(w, o) {
  const a = o.actor
  const { b } = a
  const reference = portraitRig(w, a, 1, false, 'sit')
  const body = { ...reference.actor.body }
  const { origin } = body.face
  const model = new Model(w, a.u, a.v, 'У левой границы круга · зритель с низким лбом')
  // Black-brown hair frames a narrow, pale face above the curls of the nearer sitter.
  portrait(model, origin, 5, [0, 0, 0], {
    size: 0.122,
    skin,
    wig: 0x2a241a,
    length: 0.49,
    sitter: true,
  })
  const face = model.faces[0]
  sweptHair(model, face)
  Object.assign(face, {
    voice: ['sigh', 4.1, 0.026, period, 0.98],
    breathAt: sighAt,
    breathPeriod: period,
  })
  replacePortrait(w, o, model, body, { reference, skin, margin: 0.24 })
  // Keep the dark forelock under the portrait shader’s age tint.
  b[27].elements[0] = 0.32

  // The two people in front of him hide the rest of the figure.
  const { position, joints } = o.geometry.attributes
  const [near, brace] = body.arms
  const seat = []
  const soles = [[], []]
  const palm = []
  for (let i = 0; i < position.count; i++) {
    const joint = joints.getX(i)
    if (joint === 1 && position.getY(i) < body.pelvis) seat.push(i)
    if (joint === 21 || joint === 24) soles[(joint - 21) / 3].push(i)
    if (joint === brace.id + 2 || joint === brace.finger) palm.push(i)
  }
  const point = new Vector3()
  const second = new Vector3()
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const feet = b.slice(19, 25).map(() => new Matrix4())
  const palmBase = palmTarget(brace, -0.06, [0.345, 0.071, -0.073], [0.2, -0.29, 0.94], [0, -1, -0.12])
  const plantedPalm = new Matrix4()

  function clearance(indices) {
    let closest = Infinity
    for (const i of indices) {
      point.fromBufferAttribute(position, i)
      second.copy(point).applyMatrix4(b[joints.getY(i)])
      point
        .applyMatrix4(b[joints.getX(i)])
        .lerp(second, joints.getZ(i) / 255)
        .applyMatrix4(o.matrixWorld)
      closest = Math.min(closest, point.y - ground(point.x, point.z))
    }
    return closest
  }

  a.fitGround = () => {
    const { x, z } = o.position
    o.position.y = ground(x, z)
    o.updateWorldMatrix(true, false)
    b[1].identity()
    b[2].identity()
    o.position.y += 0.0032 - clearance(seat)
    o.updateWorldMatrix(true, false)
    for (const [i, { d, hip, knee, ankle, thigh }] of body.legs.entries()) {
      const foot = pivot(
        b[thigh + 2],
        rest,
        ankle,
        0,
        0.12 * d,
        0.014 * d,
        0.026 * d,
        0,
        i ? -0.24 : -0.12
      )
      foot.elements[13] += (0.0032 - clearance(soles[i])) / o.scale.y
      plant(b, thigh, hip, knee, ankle, rest, foot, [d * 0.26, 1, 0.18])
    }
    for (let i = 0; i < feet.length; i++) feet[i].copy(b[19 + i])
    b[brace.id + 2].copy(palmBase)
    b[brace.finger].copy(palmBase)
    plantedPalm.copy(palmBase).elements[13] += (0.0038 - clearance(palm)) / o.scale.y
  }
  a.fitGround()

  const pelvis = [body.hips, body.pelvis, 0]
  const nape = [origin[0], origin[1] - 0.115, origin[2] - 0.018]
  const handRest = palmTarget(
    near,
    0.19,
    [-0.346, 0.544, 0.355],
    [0.21, -0.51, 0.82],
    [0.62, -0.77, -0.13]
  )
  const nearRoll = armRoll(near, -0.15)
  const braceRoll = armRoll(brace, -0.16)
  const target = new Vector3(X(516), ground(X(516), Z(401)) + 1.7, Z(401))
  const aim = new Vector3()
  const inverse = new Matrix4()
  const watchShow = (t) => pulse(t, 1.83, 4.33, 7.46, 10.1)
  a.focusTarget = target
  a.study = (t) => ({ fix: 0.65 * watchShow(MathUtils.euclideanModulo(t, period)) })

  function pose(actor, t, eye) {
    const phase = MathUtils.euclideanModulo(t, period)
    const watch = watchShow(phase)
    const listen = pulse(phase, 6.48, 7.34, 7.91, 9.06)
    const inhale = pulse(phase, 13.48, 14.89, 14.98, 15.35)
    const exhale = pulse(phase, sighAt - 0.29, 15.39, 15.63, 16.92)
    const breath = 0.29 * Math.sin((phase * 3 * TAU) / period) + 0.47 * inhale - 0.36 * exhale
    b[31].elements[7] = breath
    for (let i = 0; i < feet.length; i++) b[19 + i].copy(feet[i])
    pivot(b[2], rest, pelvis, 0.095 + 0.031 * listen, -0.124 + 0.039 * watch, 0.074, 0, 0.0027 * breath)
    inverse.multiplyMatrices(o.matrixWorld, b[2]).invert()
    aim.copy(target).applyMatrix4(inverse).sub(point.fromArray(origin))
    const showYaw = Math.atan2(aim.x, aim.z)
    const showPitch = -Math.atan2(aim.y, Math.hypot(aim.x, aim.z))
    const baseYaw = MathUtils.lerp(-0.73, showYaw, 0.79 * watch)
    const basePitch = MathUtils.lerp(0.045, showPitch, 0.71 * watch) - 0.044 * inhale
    const elapsed = eye && actor.noticedAt != null ? t - actor.noticedAt : -1
    const glance = pulse(elapsed, 0.014, 0.13, 1.16, 1.91)
    const turn = pulse(elapsed, 0.16, 0.64, 1.27, 2.21)
    let visitorYaw = 0
    let visitorPitch = 0
    if (glance || turn) {
      aim.copy(eye).applyMatrix4(inverse).sub(point.fromArray(origin))
      const delta = Math.atan2(aim.x, aim.z) - baseYaw
      visitorYaw = clamp(Math.atan2(Math.sin(delta), Math.cos(delta)), -0.82, 1.08)
      visitorPitch = clamp(-Math.atan2(aim.y, Math.hypot(aim.x, aim.z)) - basePitch, -0.32, 0.31)
    }
    pivot(
      b[3],
      b[2],
      nape,
      basePitch + 0.77 * turn * visitorPitch,
      baseYaw + 0.83 * turn * visitorYaw,
      -0.068 + 0.06 * listen
    )
    const blink = (at) => pulse(phase, at, at + 0.069, at + 0.108, at + 0.225)
    expression(
      b,
      face,
      Math.max(blink(0.58), blink(5.61), blink(8.59), blink(12.12), blink(15.03), blink(18.64)),
      clamp(
        1.84 * ((showYaw - baseYaw) * watch * (1 - glance) + (glance - 0.83 * turn) * visitorYaw),
        -1,
        1
      ),
      clamp(
        -1.66 * ((showPitch - basePitch) * watch * (1 - glance) + (glance - 0.77 * turn) * visitorPitch),
        -1,
        1
      ),
      0.07 + 0.26 * listen + 0.17 * glance,
      0.01 + 0.063 * listen,
      0.05 + 0.57 * exhale,
      0.075 + 0.105 * watch,
      0.045 + 0.06 * listen
    )
    actor.fixation = a.study(phase).fix * (1 - glance)

    const hand = b[near.id + 2].copy(handRest)
    hand.elements[13] += 0.019 * listen + 0.009 * inhale
    hand.elements[14] += 0.021 * listen
    b[near.finger].copy(hand)
    plant(b, near.id, near.shoulder, near.elbow, near.wrist, b[2], hand, [-0.96, -0.54, -0.04])
    b[near.id].multiply(nearRoll)
    b[brace.id + 2].copy(plantedPalm)
    b[brace.finger].copy(plantedPalm)
    plant(b, brace.id, brace.shoulder, brace.elbow, brace.wrist, b[2], plantedPalm, [1, -0.19, -0.22])
    b[brace.id].multiply(braceRoll)
  }
  a.update = pose
  pose(a, 0)
  fairShoulders(o, 20)
  supportedPose(w, a, () => {})
  return o
}
