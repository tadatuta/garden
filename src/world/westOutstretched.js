import { MathUtils, Matrix4, Vector3 } from 'three'
import { clamp, TAU } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { hand } from './extremities.js'
import { closeWrist } from './somaHand.js'
import { armRoll, fairShoulders } from './fairShoulders.js'
import { terrainY } from './grove.js'
import { palmTarget } from './lawnSupports.js'
import { height, X, Z } from './map.js'
import { portrait } from './portrait.js'
import { portraitRig, replacePortrait } from './portraitBody.js'
import { bind, pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

const skin = 0xb8a17d
const period = 16.58
const sighAt = 9.16
const rest = new Matrix4()

// Compress the popliteal surfaces where the folded calf approaches the thigh.
function shapeKnee(o, leg) {
  const { b } = o.actor
  const { hip, knee, ankle, thigh } = leg
  const middle = new Vector3(...knee).applyMatrix4(b[thigh])
  const upper = new Vector3(...hip).applyMatrix4(b[thigh]).sub(middle).normalize()
  const lower = new Vector3(...ankle)
    .applyMatrix4(b[thigh + 1])
    .sub(middle)
    .normalize()
  const cosine = upper.dot(lower)
  const inwardUp = lower.clone().addScaledVector(upper, -cosine).normalize()
  const inwardDown = upper.clone().addScaledVector(lower, -cosine).normalize()
  const { position, joints } = o.geometry.attributes
  const p = new Vector3(),
    a = new Vector3(),
    c = new Vector3()
  const transform = new Matrix4()
  const amount = (along) =>
    MathUtils.smoothstep(along, -0.072, 0.009) * (1 - MathUtils.smoothstep(along, 0.112, 0.223))
  for (let i = 0; i < position.count; i++) {
    const first = joints.getX(i)
    const second = joints.getY(i)
    const femur = first === thigh || second === thigh
    const shin = first === thigh + 1 || second === thigh + 1
    if (!femur && !shin) continue
    const mix = joints.getZ(i) / 255
    const calf = (first === thigh + 1 ? 1 - mix : 0) + (second === thigh + 1 ? mix : 0)
    for (let j = 0; j < 16; j++)
      transform.elements[j] = MathUtils.lerp(b[first].elements[j], b[second].elements[j], mix)
    p.fromBufferAttribute(position, i).applyMatrix4(transform).sub(middle)
    const section = MathUtils.smoothstep(calf, 0.29, 0.71)
    a.copy(inwardUp).multiplyScalar(Math.max(0, p.dot(inwardUp)) * amount(p.dot(upper)) * (1 - section))
    c.copy(inwardDown).multiplyScalar(Math.max(0, p.dot(inwardDown)) * amount(p.dot(lower)) * section)
    p.add(middle).addScaledVector(a, -0.76).addScaledVector(c, -0.76)
    p.applyMatrix4(transform.invert())
    position.setXYZ(i, p.x, p.y, p.z)
  }
}

// In the seated source pose the far arm bears weight behind the back.
// Opening it toward the riders reverses the fold under the deltoid.
// Diffuse the upper arm's weight over that fold and give the remainder
// to the chest, so the two sides of the axilla lift together.
function liftShoulder(o, { shoulder, id }) {
  const { joints, position } = o.geometry.attributes
  const triangles = o.geometry.index.array
  const weights = new Float32Array(position.count)
  const patch = []
  for (let i = 0; i < position.count; i++) {
    const a = joints.getX(i),
      b = joints.getY(i),
      t = joints.getZ(i) / 255
    weights[i] = (a === id ? 1 - t : 0) + (b === id ? t : 0)
    if (![1, 2, id].includes(a) || ![1, 2, id].includes(b)) continue
    const distance = Math.hypot(
      position.getX(i) - shoulder[0],
      position.getY(i) - shoulder[1],
      position.getZ(i) - shoulder[2]
    )
    if (distance < 0.206)
      patch.push({ i, gain: 0.78 * (1 - MathUtils.smoothstep(distance, 0.113, 0.206)) })
  }
  const degree = new Uint8Array(position.count)
  const sums = new Float32Array(position.count)
  for (const i of triangles) degree[i]++
  for (let pass = 0; pass < 4; pass++) {
    sums.fill(0)
    for (let i = 0; i < triangles.length; i++)
      sums[triangles[i]] += weights[triangles[i % 3 === 2 ? i - 2 : i + 1]]
    for (const { i, gain } of patch) weights[i] += gain * (sums[i] / degree[i] - weights[i])
  }
  for (const { i } of patch) {
    const w = Math.round(255 * weights[i])
    if (!w) continue
    if (joints.getX(i) === id) joints.setXYZ(i, id, 2, 255 - w)
    else joints.setXYZ(i, 2, id, w)
  }
}

export function westOutstretched(w, o) {
  const a = o.actor
  const { b } = a
  const reference = portraitRig(w, a, 1, false, 'sit')
  const body = { ...reference.actor.body }
  const { origin } = body.face
  const [near, far] = body.arms
  const model = new Model(w, a.u, a.v, 'У левой границы круга · зритель с раскрытой кистью')
  portrait(model, origin, 1, [0, 0, 0], {
    size: 0.116,
    length: 0.56,
    skin,
    wig: 0x30291e,
    sitter: true,
  })
  const face = model.faces[0]
  Object.assign(face, {
    voice: ['sigh', 4.1, 0.033, period, 0.94],
    breathAt: sighAt,
    breathPeriod: period,
  })

  // The far wrist is planted on the generic seated rig. Replace that hand
  // with an open one in the same bind frame, preserving the wrist join.
  const lift = ([x, y, z]) => [x, y + 0.16, z]
  hand(model, lift(far.elbow), lift(far.wrist), far.d, skin, false, 0.87)
  const palm = model.shapes.at(-1)
  palm.translate(0, -0.16, 0)
  bind(palm, far.id + 2, far.finger, (x, y, z) =>
    MathUtils.smoothstep(Math.hypot(x - far.wrist[0], y - far.wrist[1], z - far.wrist[2]), 0.085, 0.147)
  )
  closeWrist(palm, reference.geometry, body.nativeSkin.wrists[1])
  replacePortrait(w, o, model, body, {
    reference,
    arm: far,
    skin,
    margin: 0.34,
  })
  o.rotation.set(0, 1.69, 0, 'YXZ')
  o.scale.setScalar(1.16)

  const pelvis = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.123, origin[2] - 0.016]
  const target = new Vector3(X(541), height(X(541), Z(407)) + 1.36, Z(407))
  const aim = new Vector3(),
    p = new Vector3(),
    q = new Vector3()
  const inverse = new Matrix4()
  const soles = [[], []],
    seat = [],
    nearFingers = []
  const { position, joints } = o.geometry.attributes
  for (let i = 0; i < position.count; i++) {
    const j = joints.getX(i)
    if (j === 21 || j === 24) soles[(j - 21) / 3].push(i)
    if (j === 1 && position.getY(i) < body.pelvis) seat.push(i)
    if (j === near.id + 2 || j === near.finger) nearFingers.push(i)
  }
  const fixed = b.slice(19, 25).map((matrix) => matrix.clone())
  const footTargets = [
    [-0.13, 0.435, 0.09],
    [0.205, 0.776, 0.09],
  ]
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))

  function gap(indices) {
    let smallest = Infinity
    for (const i of indices) {
      p.fromBufferAttribute(position, i)
      q.copy(p).applyMatrix4(b[joints.getY(i)])
      p.applyMatrix4(b[joints.getX(i)])
        .lerp(q, joints.getZ(i) / 255)
        .applyMatrix4(o.matrixWorld)
      smallest = Math.min(smallest, p.y - ground(p.x, p.z))
    }
    return smallest
  }

  const nearPalmBase = palmTarget(
    near,
    -0.03,
    [-0.355, 0.122, -0.015],
    [0.1, -0.83, 0.55],
    [0.03, -1, -0.28]
  )
  const nearPalm = new Matrix4()
  function fitGround() {
    o.position.y = ground(o.position.x, o.position.z)
    o.updateWorldMatrix(true, false)
    b[1].identity()
    o.position.y += 0.006 - gap(seat)
    o.updateWorldMatrix(true, false)
    for (const [i, { hip, knee, ankle, thigh, d }] of body.legs.entries()) {
      const [x, z, yaw] = footTargets[i]
      const foot = pivot(b[thigh + 2], rest, ankle, -0.01, d * yaw, 0, x - ankle[0], 0, z - ankle[2])
      foot.elements[13] += (0.003 - gap(soles[i])) / o.scale.y
      plant(b, thigh, hip, knee, ankle, rest, foot, i === 0 ? [0.43, 1, -0.14] : [0.17, 1, 0.12])
    }
    for (let i = 0; i < fixed.length; i++) fixed[i].copy(b[19 + i])
    nearPalm.copy(nearPalmBase)
    b[near.id + 2].copy(nearPalm)
    b[near.finger].copy(nearPalm)
    nearPalm.elements[13] += (0.0035 - gap(nearFingers)) / o.scale.y
  }

  const nearRoll = armRoll(near, -0.04)
  const farRoll = armRoll(far, 0.23)
  a.focusTarget = target
  a.study = (t) => ({
    fix: 0.49 * pulse(MathUtils.euclideanModulo(t, period), 0.57, 2.18, 14.12, 16.36),
  })

  function pose(actor, t, eye) {
    const phase = MathUtils.euclideanModulo(t, period)
    const show = pulse(phase, 2.21, 3.52, 4.83, 6.37)
    const inhale = pulse(phase, 7.82, 8.68, 8.9, 9.26)
    const exhale = pulse(phase, sighAt - 0.29, 9.28, 9.59, 10.33)
    const breath = 0.24 * Math.sin((phase * 3 * TAU) / period) + 0.43 * inhale - 0.24 * exhale
    b[31].elements[7] = breath
    for (let i = 0; i < fixed.length; i++) b[19 + i].copy(fixed[i])
    pivot(
      b[2],
      rest,
      pelvis,
      0.19 + 0.015 * show - 0.011 * inhale,
      -0.145 - 0.017 * show,
      0.062,
      0,
      0.0017 * breath
    )

    const elapsed = eye && actor.noticedAt != null ? t - actor.noticedAt : -1
    const glance = pulse(elapsed, 0.023, 0.19, 1.26, 2.04)
    const turn = pulse(elapsed, 0.16, 0.63, 1.46, 2.22)
    inverse.multiplyMatrices(o.matrixWorld, b[2]).invert()
    aim.copy(target).applyMatrix4(inverse).sub(p.fromArray(origin))
    const sceneYaw = Math.atan2(aim.x, aim.z)
    const scenePitch = -Math.atan2(aim.y, Math.hypot(aim.x, aim.z))
    let visitorYaw = 0,
      visitorPitch = 0
    if (glance || turn) {
      aim.copy(eye).applyMatrix4(inverse).sub(p.fromArray(origin))
      visitorYaw = clamp(
        MathUtils.euclideanModulo(Math.atan2(aim.x, aim.z) - sceneYaw + Math.PI, TAU) - Math.PI,
        -1.03,
        1.03
      )
      visitorPitch = clamp(-Math.atan2(aim.y, Math.hypot(aim.x, aim.z)) - scenePitch, -0.41, 0.36)
    }
    const yaw = 0.91 * sceneYaw + 0.045 * show + 0.73 * visitorYaw * turn
    const pitch = 0.83 * scenePitch - 0.024 + 0.029 * exhale + 0.61 * visitorPitch * turn
    pivot(b[3], b[2], neck, pitch, yaw, 0.032 - 0.049 * turn)
    const blink = (at) => pulse(phase, at, at + 0.071, at + 0.128, at + 0.244)
    expression(
      b,
      face,
      Math.max(
        blink(1.14),
        blink(4.58),
        blink(7.31),
        blink(9.8),
        blink(13.01),
        0.76 * blink(13.36),
        blink(15.24)
      ),
      clamp(1.87 * (sceneYaw + glance * visitorYaw - yaw), -1, 1),
      clamp(-1.84 * (scenePitch + glance * visitorPitch - pitch), -1, 1),
      0.02 + 0.24 * show + 0.1 * glance,
      0.02 + 0.064 * show,
      0.08 + 0.58 * exhale,
      0.09 + 0.06 * show,
      0.08
    )
    actor.fixation = a.study(phase).fix * (1 - glance)

    b[near.id + 2].copy(nearPalm)
    b[near.finger].copy(nearPalm)
    plant(b, near.id, near.shoulder, near.elbow, near.wrist, b[2], nearPalm, [-0.94, -0.15, -0.22])
    b[near.id].multiply(nearRoll)

    // The sweep leaves the hand open in profile. The small rise
    // and release are read in the wrist and fingers as the scene draws attention.
    const farPalm = palmTarget(
      far,
      0,
      [0.063 + 0.013 * show, 0.6 + 0.025 * show - 0.014 * exhale, 0.579],
      [-0.022 + 0.066 * show, 0.092 + 0.064 * show, 0.993],
      [-0.99, -0.11, -0.08]
    )
    b[far.id + 2].copy(farPalm)
    pivot(b[far.finger], farPalm, far.knuckle, 0.06 - 0.06 * show + 0.048 * exhale, 0, 0)
    plant(b, far.id, far.shoulder, far.elbow, far.wrist, b[2], farPalm, [0.96, -0.31, -0.05])
    b[far.id].multiply(farRoll)
  }

  a.fitGround = fitGround
  fitGround()
  a.update = pose
  pose(a, 0)
  shapeKnee(o, body.legs[0])
  fairShoulders(o, 22, null, 'knee')
  liftShoulder(o, far)
  fairShoulders(o, 0, null, 'axilla')
  supportedPose(w, a, () => {})
  return o
}
