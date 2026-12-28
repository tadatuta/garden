import { Matrix4, MathUtils, Quaternion, Vector3 } from 'three'
import { clamp, color, TAU } from '../paint.js'
import { actorAt, expression, eyes, plant } from './acting.js'
import { Model } from './art.js'
import { digit } from './extremities.js'
import { terrainY } from './grove.js'
import { portrait } from './portrait.js'
import { portraitRig, replacePortrait } from './portraitBody.js'
import { bind, pivot, pulse } from './rig.js'
import { sweep } from './sculpt.js'
import { supportedPose } from './supportedPose.js'

const skin = 0xe9d5ac
const scale = 1.81
const yaw = -1.77
const period = 17.36
const breathAt = 11.26
const identity = new Matrix4()

function handFrame(out, wrist, fingers, normal) {
  const across = new Vector3().crossVectors(fingers, normal).normalize()
  normal.crossVectors(across, fingers)
  return out.makeBasis(across, fingers, normal).setPosition(wrist)
}

function hangingHand(m, arm) {
  const wrist = new Vector3(...arm.wrist)
  const along = wrist
    .clone()
    .sub(new Vector3(...arm.elbow))
    .normalize()
  const rest = handFrame(new Matrix4(), wrist, along, new Vector3(0, 0, 1))
  const first = m.shapes.length
  const ivory = color(skin)
  const glaze = color(0xc9936d)
  const dorsal = [0, 0, 1]
  sweep(
    m,
    [
      [0, -0.019, 0, 0.021, 0.017],
      [0, 0, 0, 0.024, 0.02],
      [0, 0.024, -0.003, 0.029, 0.02],
      [0.002, 0.05, -0.002, 0.038, 0.019],
      [0.003, 0.074, 0.002, 0.038, 0.017],
      [0.004, 0.089, 0.002, 0.035, 0.013],
      [0.006, 0.1, 0.001, 0.027, 0.008],
    ],
    (_x, y, z) => ivory.clone().lerp(glaze, clamp(0.13 - 1.8 * z + 0.14 * y)),
    m.world.cpu ? 13 : 19,
    dorsal
  )
  const lengths = [0.06, 0.079, 0.088, 0.075]
  for (const [i, length] of lengths.entries()) {
    const x = (i - 1.38) * 0.018
    const y = 0.092 - 0.0038 * (i - 1.75) ** 2
    const spread = [-0.02, -0.01, -0.003, 0.003][i]
    const bend = [0.028, 0.022, 0.017, 0.013][i]
    digit(
      m,
      (t) => [x + spread * t, y + length * (t - 0.047 * t ** 3), 0.002 - bend * t ** 2],
      0.008 + i * 0.00057,
      skin,
      dorsal
    )
  }
  digit(
    m,
    (t) => [0.027 + 0.032 * Math.sin(t * 1.37), 0.032 + 0.085 * t, -0.003 - 0.016 * t ** 2],
    0.0118,
    skin,
    dorsal
  )
  arm.knuckle = new Vector3(0.003, 0.087, 0).applyMatrix4(rest).toArray()
  for (const g of m.shapes.slice(first)) {
    bind(g, arm.id + 2, arm.finger, (_x, y) => MathUtils.smoothstep(y, 0.09, 0.147))
    g.applyMatrix4(rest)
  }
  return rest.invert()
}

// Fair the shoulder joins in this deep bend before transferring the
// surface back to bind coordinates. The joined indices and rig stay shared.
function fairShoulders(geometry, b, arms) {
  const { position, joints } = geometry.attributes
  const jointsAt = arms.map(({ shoulder }) => new Vector3(...shoulder))
  const working = new Map()
  const at = new Vector3()
  const matrix = new Matrix4()
  const vertices = new Map()
  function blend(index) {
    const first = b[joints.getX(index)].elements
    const second = b[joints.getY(index)].elements
    const weight = joints.getZ(index) / 255
    for (let j = 0; j < 16; j++) matrix.elements[j] = MathUtils.lerp(first[j], second[j], weight)
    return matrix
  }
  function posed(index) {
    if (!vertices.has(index))
      vertices.set(index, new Vector3().fromBufferAttribute(position, index).applyMatrix4(blend(index)))
    return vertices.get(index)
  }
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    if (bone !== 1 && bone !== 2 && bone !== 13 && bone !== 16) continue
    at.fromBufferAttribute(position, i)
    const distance = Math.min(at.distanceTo(jointsAt[0]), at.distanceTo(jointsAt[1]))
    if (distance >= 0.213) continue
    const gain = 0.72 * (1 - MathUtils.smoothstep(distance, 0.094, 0.213))
    working.set(i, { point: posed(i), gain, neighbours: new Set(), next: new Vector3() })
  }
  const triangles = geometry.index.array
  for (let i = 0; i < triangles.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const corner = working.get(triangles[i + j])
      if (!corner) continue
      corner.neighbours.add(posed(triangles[i + ((j + 1) % 3)]))
      corner.neighbours.add(posed(triangles[i + ((j + 2) % 3)]))
    }
  }
  for (let pass = 0; pass < 12; pass++) {
    for (const { point, gain, neighbours, next } of working.values()) {
      next.set(0, 0, 0)
      for (const neighbour of neighbours) next.add(neighbour)
      next.multiplyScalar(1 / neighbours.size).lerp(point, 1 - gain)
    }
    for (const { point, next } of working.values()) point.copy(next)
  }
  for (const [i, { point }] of working) {
    point.applyMatrix4(blend(i).invert())
    position.setXYZ(i, point.x, point.y, point.z)
  }
  geometry.computeVertexNormals()
}

export function shellLegs(w, o) {
  const a = o.actor
  const { b } = a
  const reference = portraitRig(w, a, 4, false, 'kneel')
  const body = { ...reference.actor.body, arms: reference.actor.body.arms.map((arm) => ({ ...arm })) }
  const [support, hanging] = body.arms
  const { origin } = body.face
  const model = new Model(w, a.u, a.v, 'Розовая скорлупа · колени у правого пролома')
  portrait(model, origin, 4, [0, 0, 0], {
    size: 0.118,
    length: 0.3,
    wig: 0xa07b4f,
    skin,
    sitter: true,
  })
  const face = model.faces[0]
  Object.assign(face, {
    voice: ['sigh', 3.65, 0.035, period, 0.97],
    breathPeriod: period,
    breathAt,
  })
  const hangingBind = hangingHand(model, hanging)
  replacePortrait(w, o, model, body, { reference, arm: hanging, skin, margin: 0.34 })

  const pelvis = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.121, origin[2] - 0.034]
  o.position.set(-21.07, 1.37 - scale * body.pelvis, 41.88)
  o.rotation.set(0, yaw, 0, 'YXZ')
  o.scale.setScalar(scale)
  o.updateWorldMatrix(true, false)
  const inverse = o.matrixWorld.clone().invert()
  const floor = (x, z) => (w.ground ? terrainY(w.ground, x, z) : w.height(x, z))
  const point = new Vector3()
  const other = new Vector3()
  const local = new Vector3()
  const fingers = new Vector3()
  const outward = new Vector3()
  const gaze = new Vector3()
  const target = new Vector3()
  const twist = new Quaternion()
  const segmentStart = new Vector3()
  const segmentEnd = new Vector3()
  const direction = new Vector3()
  const referenceDirection = new Vector3()
  const stretch = new Vector3()
  function alignSegment(matrix, parent, from, to) {
    segmentStart.fromArray(from).applyMatrix4(matrix)
    segmentEnd.fromArray(to).applyMatrix4(matrix).sub(segmentStart)
    referenceDirection.fromArray(to).sub(direction.fromArray(from))
    const length = segmentEnd.length() / referenceDirection.length()
    referenceDirection.transformDirection(parent)
    twist.setFromUnitVectors(referenceDirection, segmentEnd.normalize())
    matrix.makeRotationFromQuaternion(twist).multiply(parent).setPosition(0, 0, 0)
    matrix.scale(stretch.setScalar(length / parent.getMaxScaleOnAxis()))
    matrix.setPosition(segmentStart.sub(direction.fromArray(from).applyMatrix4(matrix)))
  }
  function fitArm(arm, hand, pole) {
    const { id, shoulder, elbow, wrist } = arm
    plant(b, id, shoulder, elbow, wrist, b[2], hand, pole)
    alignSegment(b[id], b[2], shoulder, elbow)
    alignSegment(b[id + 1], b[id], elbow, wrist)
  }
  const head = new Matrix4()
  const faceInverse = new Matrix4()
  const { position, joints } = o.geometry.attributes

  // The legs keep their load on the kneecaps. Find the shin and the
  // pointed foot contacts on the actual terrain for either tessellation.
  function clearance(first, last, before) {
    let gap = Infinity
    for (let i = 0; i < position.count; i++) {
      const id = joints.getX(i)
      if (id < first || id > last) continue
      local.fromBufferAttribute(position, i)
      if (before && local.distanceToSquared(before) > 0.0196) continue
      point
        .copy(local)
        .applyMatrix4(b[id])
        .lerp(other.copy(local).applyMatrix4(b[joints.getY(i)]), joints.getZ(i) / 255)
        .applyMatrix4(o.matrixWorld)
      gap = Math.min(gap, point.y - floor(point.x, point.z))
    }
    return gap
  }
  pivot(b[1], identity, pelvis, 0.43, -0.24, -0.034)
  const ankles = [
    [-20.07, 42.37, -0.041, -0.62, 0.054],
    [-20.053, 42.72, 0.052, -0.09, -0.028],
  ]
  for (const [i, { thigh, hip, knee, ankle }] of body.legs.entries()) {
    const [x, z, pitch, turn, roll] = ankles[i]
    const foot = b[thigh + 2]
    const at = new Vector3(x, floor(x, z) + 0.13, z).applyMatrix4(inverse)
    const place = () =>
      pivot(foot, identity, ankle, pitch, turn, roll, at.x - ankle[0], at.y - ankle[1], at.z - ankle[2])
    place()
    at.y += (0.002 - clearance(thigh + 2, thigh + 2)) / scale
    place()
    const pole = [0, -1, 0]
    const bindKnee = new Vector3(...knee)
    // Tip the bend towards the front of the fruit only as far as
    // needed to take the weight on the knee and keep the shin clear.
    let low = 0
    let high = 1.5
    for (let step = 0; step < 16; step++) {
      const tilt = (low + high) / 2
      pole[0] = tilt * (i === 0 ? -1 : 1)
      plant(b, thigh, hip, knee, ankle, b[1], foot, pole)
      const gap = clearance(thigh, thigh + 1, bindKnee)
      if (gap < 0.002) low = tilt
      else high = tilt
    }
  }
  const kneeCentre = new Vector3()
  for (const { thigh, knee } of body.legs) kneeCentre.add(point.fromArray(knee).applyMatrix4(b[thigh]))
  kneeCentre.multiplyScalar(0.5).applyMatrix4(o.matrixWorld)
  if (w.blocks?.[a.collider]) w.blocks[a.collider].splice(0, 3, kneeCentre.x, kneeCentre.z, 0.34)

  const supportWrist = new Vector3(-21.56, 0.873, 41.28)
  const supportFingers = new Vector3(-0.28, -0.26, -0.96).normalize().transformDirection(inverse)
  const upward = new Vector3(-0.28, 1, -0.41).transformDirection(inverse)
  const bindAlong = other.fromArray(support.wrist).sub(point.fromArray(support.elbow)).normalize()
  const supportBind = handFrame(
    new Matrix4(),
    local.fromArray(support.wrist),
    bindAlong,
    new Vector3(-0.56, 0.22, -0.8)
  ).invert()
  const brace = b[support.id + 2]
  handFrame(
    brace,
    point.copy(supportWrist).applyMatrix4(inverse),
    supportFingers,
    outward.copy(upward)
  ).multiply(supportBind)
  b[support.finger].copy(brace)

  const wrist = new Vector3(-21.36, 1.157, 42.265)
  const defaultLook = new Vector3(-22.26, 1.34, 41.3)
  const pulseBlink = (t, at) => pulse(t, at, at + 0.079, at + 0.126, at + 0.264)
  a.focusTarget = () => actorAt(w, 627, 938) ?? defaultLook

  function pose(actor, t, visitor) {
    const time = t % period
    const listen = pulse(time, 3.16, 4.54, 6.29, 8.09)
    const release = pulse(time, 9.61, 10.85, 11.48, 13.08)
    const flex = pulse(time, 11.03, 11.94, 12.81, 14.67)
    const breath =
      0.36 * Math.sin((3 * TAU * time) / period) +
      0.34 * pulse(time, 8.67, 9.7, 10.29, 11.11) -
      0.37 * release
    b[31].elements[7] = breath
    pivot(
      b[2],
      b[1],
      pelvis,
      0.9 - 0.016 * listen + 0.025 * release,
      -0.41 + 0.026 * listen,
      0.046,
      0,
      0.004 * breath
    )
    pivot(b[3], b[2], neck, -0.44, 0.33, 0.11)

    const elapsed = visitor && actor.noticedAt != null ? t - actor.noticedAt : -1
    const lead = pulse(elapsed, 0.025, 0.19, 1.13, 1.95)
    const turn = pulse(elapsed, 0.16, 0.54, 1.26, 2.07)
    head.multiplyMatrices(o.matrixWorld, b[3]).multiply(face.frame)
    faceInverse.copy(head).invert()
    const partner = actor.focusTarget()
    if (partner.isVector3) target.copy(partner)
    else eyes(partner, target)
    gaze.copy(target).applyMatrix4(faceInverse)
    const yaw = clamp(Math.atan2(gaze.x, gaze.z), -0.62, 0.62)
    const pitch = clamp(Math.atan2(gaze.y, Math.hypot(gaze.x, gaze.z)), -0.53, 0.45)
    let visitorYaw = 0
    let visitorPitch = 0
    if (lead || turn) {
      gaze.copy(visitor).applyMatrix4(faceInverse)
      visitorYaw = clamp(Math.atan2(gaze.x, gaze.z), -0.58, 0.58)
      visitorPitch = clamp(Math.atan2(gaze.y, Math.hypot(gaze.x, gaze.z)), -0.39, 0.43)
    }
    pivot(
      b[3],
      b[2],
      neck,
      -0.44 - 0.117 * listen * pitch - 0.14 * turn * visitorPitch + 0.043 * release,
      0.33 + 0.132 * listen * yaw + 0.19 * turn * visitorYaw,
      0.11 - 0.024 * listen
    )
    expression(
      b,
      face,
      Math.max(
        pulseBlink(time, 1.48),
        pulseBlink(time, 5.88),
        pulseBlink(time, 10.34),
        0.74 * pulseBlink(time, 10.67),
        pulseBlink(time, 15.83)
      ),
      1.27 * yaw * (1 - lead) + 1.34 * visitorYaw * lead,
      1.41 * pitch * (1 - lead) + 1.43 * visitorPitch * lead,
      0.05 + 0.17 * listen + 0.12 * lead,
      0.033 + 0.08 * release,
      0.086 + 0.32 * release,
      0.081 + 0.1 * listen,
      -0.063 * listen + 0.092 * lead
    )
    actor.fixation = (0.59 + 0.29 * listen) * (1 - lead)

    const hand = b[hanging.id + 2]
    point
      .copy(wrist)
      .add(local.set(-0.016 * flex, 0.032 * release, 0.011 * listen))
      .applyMatrix4(inverse)
    fingers
      .set(-0.11 - 0.08 * flex, -1, 0.105 + 0.11 * release)
      .normalize()
      .transformDirection(inverse)
    outward.set(0.02, 0.19, 1).transformDirection(inverse)
    handFrame(hand, point, fingers, outward).multiply(hangingBind)
    fitArm(hanging, hand, [0.72, 0.16, -0.58])
    pivot(b[hanging.finger], hand, hanging.knuckle, -0.07 + 0.11 * flex, 0.029 * release, 0)
    fitArm(support, brace, [-0.68, -0.4, 0.31])
  }

  a.update = pose
  pose(a, 0)
  fairShoulders(o.geometry, b, body.arms)
  o.geometry.computeBoundingSphere()
  o.geometry.boundingSphere.radius += 0.34
  supportedPose(w, a, () => {})
  return o
}
