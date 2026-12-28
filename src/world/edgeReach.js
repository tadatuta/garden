import { Matrix4, Vector3 } from 'three'
import { clamp, TAU } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { hand } from './extremities.js'
import { terrainY } from './grove.js'
import { palmTarget } from './lawnSupports.js'
import { height } from './map.js'
import { portrait } from './portrait.js'
import { portraitRig, replacePortrait } from './portraitBody.js'
import { bind, pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

const skin = 0xeee0c4
const period = 15.84
const breathAt = 5.43
const rest = new Matrix4()
const vector = (x, y, z) => new Vector3(x, y, z)

function rightHand(m, arm) {
  const wrist = vector(...arm.wrist)
  const along = wrist
    .clone()
    .sub(vector(...arm.elbow))
    .normalize()
  const normal = vector(0, 0, 1).addScaledVector(along, -along.z).normalize()
  const across = vector().crossVectors(along, normal)
  const frame = new Matrix4().makeBasis(across, along, normal).setPosition(wrist)
  const start = m.shapes.length
  hand(m, [0, 0, 0], [0, 1, 0], -1, skin, false, 0.3, Math.PI / 2)
  for (const shape of m.shapes.slice(start)) {
    shape.translate(0, -1, 0)
    bind(shape, arm.id + 2, arm.finger, (_, y) => clamp((y - 0.067) / 0.076))
    shape.applyMatrix4(frame)
  }
  arm.knuckle = vector(0, 0.076, 0).applyMatrix4(frame).toArray()
  const fingers = vector(-0.83, 0.55, 0.09).normalize()
  const palm = vector(0.18, 0.12, 1)
  palm.addScaledVector(fingers, -palm.dot(fingers)).normalize()
  return new Matrix4()
    .makeBasis(vector().crossVectors(fingers, palm), fingers, palm)
    .setPosition(-0.646, 1.727, 0.146)
    .multiply(frame.invert())
}

// Mirror the private reach mesh to retain the continuous raised
// deltoid and the skin at the open armpit on the visible side.
function reflectedReach(w, a) {
  const reference = portraitRig(w, a, 1, false, 'reach')
  const mesh = reference.geometry
  mesh.scale(-1, 1, 1)
  const triangles = mesh.index.array
  for (let i = 0; i < triangles.length; i += 3)
    [triangles[i + 1], triangles[i + 2]] = [triangles[i + 2], triangles[i + 1]]
  const source = reference.actor.body
  const reflect = ([x, y, z]) => [-x, y, z]
  const body = {
    ...source,
    hips: -source.hips,
    yaw: -source.yaw,
    dip: -source.dip,
    arms: source.arms.map(({ shoulder, elbow, wrist, knuckle, d, ...arm }) => ({
      ...arm,
      shoulder: reflect(shoulder),
      elbow: reflect(elbow),
      wrist: reflect(wrist),
      knuckle: reflect(knuckle),
      d: -d,
    })),
    legs: source.legs.map(({ hip, knee, ankle, d, thigh }) => ({
      hip: reflect(hip),
      knee: reflect(knee),
      ankle: reflect(ankle),
      d: -d,
      thigh,
    })),
  }
  if (source.spineFrames) {
    const mirror = new Matrix4().makeScale(-1, 1, 1)
    body.spineFrames = source.spineFrames.map((bone) => bone.clone().premultiply(mirror).multiply(mirror))
  }
  return { reference, body, origin: reflect(source.face.origin) }
}

export function edgeReach(w, o) {
  const a = o.actor
  const { b } = a
  const { reference, body, origin } = reflectedReach(w, a)
  const [lowered, raised] = body.arms
  const m = new Model(w, a.u, a.v, 'У края сада · фигура с поднятой ладонью')
  portrait(m, origin, 2, [0, 0, 0], {
    skin,
    size: 0.129,
    wig: 0xa78352,
    length: 0.74,
    sitter: true,
  })
  const face = m.faces[0]
  Object.assign(face, {
    voice: ['sigh', 5.4, 0.053, period, 1.04],
    breathAt,
    breathPeriod: period,
  })
  const raisedHand = rightHand(m, raised)
  replacePortrait(w, o, m, body, { reference, arm: raised, skin, margin: 0.4 })
  o.position.set(-30.89, 0, 42.39)
  o.rotation.set(0, -0.098, 0)
  o.scale.setScalar(2.51)

  const floor = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const { position, joints } = o.geometry.attributes
  const soles = [[], []]
  for (let i = 0; i < position.count; i++) {
    const j = joints.getX(i)
    if (j === 21 || j === 24) soles[(j - 21) / 3].push(i)
  }
  const point = vector()
  const feet = [new Matrix4(), new Matrix4()]
  const placements = [
    [0.109, 0.119, 0.008, 0.113, -0.012],
    [-0.116, -0.073, -0.1, -0.87, 0.021],
  ]
  function fitGround() {
    const { x, z } = o.position
    o.position.y = floor(x, z) + 0.052
    o.updateWorldMatrix(true, false)
    for (const [i, { ankle }] of body.legs.entries()) {
      const [x, z, pitch, yaw, roll] = placements[i]
      const foot = pivot(feet[i], rest, ankle, pitch, yaw, roll, x - ankle[0], 0, z - ankle[2])
      let gap = Infinity
      for (const j of soles[i]) {
        point.fromBufferAttribute(position, j).applyMatrix4(foot).applyMatrix4(o.matrixWorld)
        gap = Math.min(gap, point.y - floor(point.x, point.z))
      }
      foot.elements[13] += (0.0035 - gap) / o.scale.y
    }
    const block = w.blocks?.[a.collider]
    if (block) {
      block[0] = x
      block[1] = z
    }
  }
  a.fitGround = fitGround
  fitGround()

  const pelvis = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.128, origin[2] - 0.028]
  const handPose = new Matrix4()
  const loweredPose = palmTarget(
    lowered,
    0.56,
    [0.246, 1.035, -0.145],
    [-0.41, -0.88, -0.22],
    [0.06, -0.21, 1]
  )
  const inverse = new Matrix4()
  const look = vector()
  // The palm and head turn towards the space above the group in the panel.
  a.focusTarget = (out = vector()) => out.set(-33.37, o.position.y + 5.8, 44.62)
  function pose(actor, t, eye) {
    const frame = ((t % period) + period) % period
    const reach = pulse(frame, 2.16, 3.53, 4.29, 6.19)
    const inhale = pulse(frame, 3.94, 5.02, 5.29, 5.74)
    const exhale = pulse(frame, breathAt - 0.29, 5.56, 5.87, 6.64)
    const settle = pulse(frame, 8.21, 9.36, 10.34, 12.57)
    const breath = 0.25 * Math.sin((frame * 3 * TAU) / period) + 0.36 * inhale - 0.22 * exhale
    b[31].elements[7] = breath

    pivot(b[1], rest, pelvis, -0.011, -0.062, 0.015 + 0.038 * settle, 0.024, -0.019, 0.006)
    for (const [i, { hip, knee, ankle, thigh, d }] of body.legs.entries()) {
      b[thigh + 2].copy(feet[i])
      plant(b, thigh, hip, knee, ankle, b[1], feet[i], [d * 0.12, 0, 1])
    }
    pivot(
      b[2],
      b[1],
      pelvis,
      -0.018 - 0.021 * reach,
      0.062 - 0.023 * reach,
      -0.119 + 0.045 * settle,
      0,
      0.0038 * breath
    )

    const notice = eye && actor.noticedAt != null ? t - actor.noticedAt : -1
    const eyes = pulse(notice, 0.026, 0.19, 1.47, 2.26)
    const turn = pulse(notice, 0.17, 0.63, 1.56, 2.39)
    inverse.multiplyMatrices(o.matrixWorld, b[2]).invert()
    actor.focusTarget(look).applyMatrix4(inverse).sub(point.fromArray(origin))
    const aimYaw = Math.atan2(look.x, look.z)
    const aimPitch = -Math.atan2(look.y, Math.hypot(look.x, look.z))
    let glanceYaw = 0
    let glancePitch = 0
    if (eyes) {
      look.copy(eye).applyMatrix4(inverse).sub(point.fromArray(origin))
      glanceYaw = clamp(Math.atan2(look.x, look.z) - aimYaw, -0.42, 1.18)
      glancePitch = clamp(-Math.atan2(look.y, Math.hypot(look.x, look.z)) - aimPitch, -0.48, 0.52)
    }
    const yaw = -0.58 - 0.064 * reach + 0.61 * turn * glanceYaw
    const pitch = -0.25 - 0.069 * reach + 0.027 * settle + 0.64 * turn * glancePitch
    pivot(b[3], b[2], neck, pitch, yaw, -0.096 - 0.048 * reach + 0.073 * turn)
    const blink = (at) => pulse(frame, at, at + 0.077, at + 0.13, at + 0.249)
    expression(
      b,
      face,
      Math.max(blink(1.05), blink(6.37), blink(10.12), blink(13.79)),
      clamp(1.54 * (aimYaw - yaw + eyes * glanceYaw), -1, 1),
      clamp(-1.52 * (aimPitch - pitch + eyes * glancePitch), -1, 1),
      0.14 + 0.38 * reach + 0.12 * eyes,
      0.05 + 0.11 * settle,
      0.14 + 0.43 * exhale,
      0.075 + 0.1 * reach,
      -0.12 + 0.14 * settle
    )
    actor.fixation = (0.47 + 0.31 * reach) * (1 - eyes)

    pivot(handPose, raisedHand, raised.wrist, 0.053 * reach, -0.06 * reach, 0.045 * settle)
    handPose.elements[12] -= 0.013 * reach
    handPose.elements[13] += 0.016 * reach - 0.013 * settle
    handPose.elements[14] += 0.012 * settle
    b[raised.id + 2].multiplyMatrices(b[2], handPose)
    plant(
      b,
      raised.id,
      raised.shoulder,
      raised.elbow,
      raised.wrist,
      b[2],
      b[raised.id + 2],
      [-0.94, -0.57, 0.12]
    )
    pivot(
      b[raised.finger],
      b[raised.id + 2],
      raised.knuckle,
      -0.057 * reach,
      0.029 * settle,
      0.022 * reach
    )

    // The neighbouring figure masks this arm in the panel. The hand
    // settles behind the line of the hip, free of both torsos.
    b[lowered.id + 2].multiplyMatrices(b[2], loweredPose)
    b[lowered.id + 2].elements[12] += 0.01 * settle
    plant(
      b,
      lowered.id,
      lowered.shoulder,
      lowered.elbow,
      lowered.wrist,
      b[2],
      b[lowered.id + 2],
      [0.88, -0.2, -0.43]
    )
    b[lowered.finger].copy(b[lowered.id + 2])
  }
  a.update = pose
  pose(a, 0)
  supportedPose(w, a, () => {})
  return o
}
