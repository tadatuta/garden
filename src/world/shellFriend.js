import { casting } from './cast.js'
import { nativePalm } from './nativeHand.js'
import { shoulderTurn } from './shoulderTurn.js'
import { fairShoulders } from './fairShoulders.js'
import { CatmullRomCurve3, Matrix4, Vector3 } from 'three'
import { clamp, color, TAU } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { limbs, torso } from './clearance.js'
import { digit } from './extremities.js'
import { terrainY } from './grove.js'
import { height } from './map.js'
import { portrait } from './portrait.js'
import { portraitRig, replacePortrait } from './portraitBody.js'
import { assign, pivot, pulse } from './rig.js'
import { sweep } from './sculpt.js'
import { supportedPose } from './supportedPose.js'

const skin = 0xe7cc9f
const scale = 2.14
const period = 18.32
const breathAt = 11.06
const identity = new Matrix4()
const point = (x, y, z) => new Vector3(x, y, z)
const bell = (x) => Math.exp(-x * x)

function portraitFinish(model, face) {
  const centre = point(...face.origin)
  const p = point()
  const pigment = color(skin)
  const reddish = color(0x8f6942)
  const gold = color(0xa88d5d)
  const shadow = color(0x514231)
  for (const [j, shape] of model.shapes.entries()) {
    const { position, color: tint, joints } = shape.attributes
    const hair = joints.getX(0) === face.slot && joints.getY(0) === 2
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).sub(centre).divideScalar(face.h)
      pigment.fromBufferAttribute(tint, i)
      if (hair) {
        const temple = bell((Math.abs(p.x) - 0.66) / 0.23) * clamp((p.z + 0.29) / 0.61)
        const crown = clamp((p.y - 0.28) / 0.78)
        const sweep = crown * clamp(p.z + 0.4)
        p.x += (0.078 + 0.031 * p.x) * sweep
        p.z -= 0.088 * sweep
        p.y += 0.112 * temple * clamp((p.y + 0.13) / 0.65)
        const ends = clamp((-p.y - 0.67) / 1.26)
        p.y += (0.25 + 0.073 * p.x) * ends
        p.x -= 0.063 * ends * Math.sin(9 * p.y + 4 * p.z)
        pigment.lerp(reddish, 0.19 + 0.23 * sweep)
        pigment.lerp(gold, 0.21 * crown)
        pigment.lerp(shadow, 0.38 * temple * clamp((0.73 - p.y) / 0.61) + 0.32 * ends)
      } else if (j === 0) {
        const front = clamp((p.z - 0.24) / 0.5)
        const jaw = front * bell((p.y + 0.69) / 0.3)
        const cheek = front * bell((Math.abs(p.x) - 0.38) / 0.24) * bell((p.y + 0.25) / 0.27)
        p.x *= 1 + 0.053 * jaw
        p.y += 0.021 * jaw
        p.z += 0.027 * cheek - 0.02 * jaw
        pigment.lerp(gold, 0.14 * cheek)
      }
      position.setXYZ(i, ...p.multiplyScalar(face.h).add(centre))
      tint.setXYZ(i, pigment.r, pigment.g, pigment.b)
    }
    shape.computeVertexNormals()
  }
}

function handFrame(out, wrist, along, inward) {
  const across = point().crossVectors(along, inward).normalize()
  return out.makeBasis(across, along, point().crossVectors(across, along)).setPosition(wrist)
}

function restingHand(m, frame, arm) {
  const first = m.shapes.length
  const ivory = color(skin)
  const warm = color(0xc4936c)
  const back = [0, 0, -1]
  sweep(
    m,
    [
      [0, -0.021, 0, 0.019, 0.017],
      [0, 0, 0, 0.024, 0.02],
      [-0.001, 0.022, -0.001, 0.029, 0.019],
      [-0.001, 0.046, -0.002, 0.037, 0.019],
      [0, 0.067, -0.002, 0.038, 0.017],
      [-0.002, 0.084, 0.001, 0.033, 0.011],
      [-0.003, 0.092, 0.004, 0.017, 0.008],
    ],
    (x, y, z) => ivory.clone().lerp(warm, clamp(0.15 + 3.2 * z - 0.3 * y)),
    m.world.cpu ? 12 : 18,
    back
  )
  nativePalm(m.shapes[first], casting(m), m.world.cpu ? 12 : 18, arm.d)
  // The fingertips turn over the shoulder. The thumb stays on the near side.
  for (const [i, length] of [0.077, 0.085, 0.077, 0.063].entries()) {
    const x = (i - 1.42) * 0.0195
    const y = 0.083 - 0.005 * (i - 1) ** 2
    const path = new CatmullRomCurve3([
      point(x, y, 0.001 + 1.5 * x * x),
      point(x + 0.006 * (i - 1.2), y + length * 0.41, -0.003 + 0.7 * x * x),
      point(x + 0.009 * (i - 1.1), y + length * 0.78, 0.012 + (0.016 * i) / 3),
      point(x + 0.011 * (i - 1.1), y + length, 0.019 + (0.017 * i) / 3),
    ])
    digit(m, (t) => path.getPoint(t).toArray(), 0.0104 - 0.00052 * i, skin, back, 0.86, 1, i + 1)
  }
  const thumb = new CatmullRomCurve3([
    point(0.021, 0.021, 0.008),
    point(0.042, 0.046, 0.009),
    point(0.061, 0.068, 0.021),
    point(0.064, 0.091, 0.024),
  ])
  digit(m, (t) => thumb.getPoint(t).toArray(), 0.0133, skin, [0.55, 0, -0.83], 0.86, 1, 0)
  for (const shape of m.shapes.slice(first)) shape.applyMatrix4(frame)
  assign(m, first, arm.id + 2)
}

export function shellFriend(w, o, peer) {
  const a = o.actor
  const { b } = a
  const reference = portraitRig(w, a, 2, true)
  const body = { ...reference.actor.body, arms: reference.actor.body.arms.map((arm) => ({ ...arm })) }
  const [free, touch] = body.arms
  const { origin } = body.face
  const m = new Model(w, a.u, a.v, 'Розовый плод · склонённая фигура с русыми волосами')
  portrait(m, origin, 2, [0, 0, 0], { size: 0.129, length: 1.36, wig: 0x886a47, skin, sitter: true })
  const face = m.faces[0]
  portraitFinish(m, face)
  Object.assign(face, {
    voice: ['sigh', 5.2, 0.047, period, 0.965],
    breathPeriod: period,
    breathAt,
  })

  const wrist = point(...touch.wrist)
  const forward = wrist
    .clone()
    .sub(point(...touch.elbow))
    .normalize()
  const palm = point(-1, 0, 0.18)
  const bind = handFrame(new Matrix4(), wrist, forward, palm)
  touch.knuckle = point(0, 0.084, 0.002).applyMatrix4(bind).toArray()
  restingHand(m, bind, touch)
  const wristInverse = bind.clone().invert()
  replacePortrait(w, o, m, body, { reference, arm: touch, skin, margin: 0.26 })
  o.position.set(-21.65, 0, 36.52)
  o.rotation.set(0, -0.79, 0, 'YXZ')
  o.scale.setScalar(scale)
  const block = w.blocks?.[a.collider]
  if (block) {
    block[0] = o.position.x
    block[1] = o.position.z
  }

  const floor = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const { position, joints } = o.geometry.attributes
  const inverse = new Matrix4()
  const p = point()
  const feet = body.legs.map(({ thigh }) => {
    const sole = []
    for (let i = 0; i < position.count; i++)
      if (joints.getX(i) === thigh + 2 && position.getY(i) < 0.054) sole.push(i)
    return { sole, matrix: new Matrix4() }
  })
  function localFloor(x, z) {
    p.set(x, 0, z).applyMatrix4(o.matrixWorld)
    return (floor(p.x, p.z) - o.position.y) / scale
  }
  function fitGround() {
    const { x, z } = o.position
    o.position.y = floor(x, z) - 0.015
    o.updateWorldMatrix(true, false)
    inverse.copy(o.matrixWorld).invert()
    for (const [i, { d, ankle }] of body.legs.entries()) {
      const { sole, matrix } = feet[i]
      const x = d < 0 ? -0.151 : 0.132
      const z = d < 0 ? 0.139 : -0.139
      const pitch = Math.atan2(localFloor(x, z - 0.09) - localFloor(x, z + 0.09), 0.18)
      const roll = Math.atan2(localFloor(x + 0.05, z) - localFloor(x - 0.05, z), 0.1)
      pivot(matrix, identity, ankle, pitch, 0.14 * d, roll, x - ankle[0], localFloor(x, z), z - ankle[2])
      let gap = Infinity
      for (const vert of sole) {
        p.fromBufferAttribute(position, vert).applyMatrix4(matrix).applyMatrix4(o.matrixWorld)
        gap = Math.min(gap, p.y - floor(p.x, p.z))
      }
      matrix.elements[13] += (0.002 - gap) / scale
    }
  }
  a.fitGround = fitGround

  const pelvis = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.144, origin[2] - 0.024]
  const surface = point()
  const normal = point()
  const along = point()
  const at = point()
  const target = point()
  const armEnd = new Matrix4()
  const headWorld = new Matrix4()
  const headInverse = new Matrix4()
  // Roll the upper arm clear of the ribs as she leans in. The elbow
  // and the fingers resting on her companion stay on their targets.
  const turnShoulder = shoulderTurn(touch)
  const roll = new Matrix4()
  const contactPole = [1, -0.15, -0.73]
  a.focusTarget = (out = target) => {
    const otherFace = peer.body.face
    return out
      .fromArray(otherFace.origin)
      .applyMatrix4(peer.b[otherFace.slot])
      .applyMatrix4(peer.o.matrixWorld)
  }

  function reachShoulder() {
    peer.shoulderContact(surface, normal, along)
    along.negate()
    // Align the palm to the contour so only the pads approach the skin.
    along.addScaledVector(normal, -along.dot(normal)).normalize()
    at.copy(surface)
      .addScaledVector(along, -0.125 * scale)
      .addScaledVector(normal, 0.045 * scale)
    at.applyMatrix4(inverse)
    along.transformDirection(inverse)
    normal.negate().transformDirection(inverse)
    const hand = b[touch.id + 2]
    handFrame(hand, at, along, normal).multiply(wristInverse)
    plant(b, touch.id, touch.shoulder, touch.elbow, touch.wrist, b[2], hand, contactPole)
    b[touch.id].multiply(roll)
    b[touch.finger].copy(hand)
  }

  function pose(actor, t, visitor) {
    const frame = t % period
    const listen = pulse(frame, 2.5, 3.8, 6.1, 7.9)
    roll.copy(turnShoulder(o.geometry.sitter?.nativeSkin ? 0.63 - 0.193 * listen : 0.34))
    const answer = pulse(frame, 9.69, 10.62, 11.45, 12.31)
    const breath = 0.39 * Math.sin((3 * TAU * frame) / period) - 0.27 * answer
    b[31].elements[7] = breath
    pivot(b[1], identity, pelvis, 0.016, 0, -0.022, 0, -0.026)
    pivot(
      b[2],
      b[1],
      pelvis,
      0.17 + 0.023 * listen,
      0.062 - 0.035 * listen,
      0.025 + 0.029 * listen,
      0,
      0.006 * breath
    )
    for (const [i, { hip, knee, ankle, thigh, d }] of body.legs.entries()) {
      const { matrix } = feet[i]
      b[thigh + 2].copy(matrix)
      plant(b, thigh, hip, knee, ankle, b[1], matrix, [d * 0.11, 0, 1])
    }
    const noticed = visitor && actor.noticedAt != null ? t - actor.noticedAt : -1
    const eyes = pulse(noticed, 0.03, 0.22, 1.14, 1.91)
    const turn = pulse(noticed, 0.19, 0.57, 1.31, 2.05)
    headWorld.multiplyMatrices(o.matrixWorld, b[2])
    headInverse.copy(headWorld).invert()
    at.copy(a.focusTarget(target)).applyMatrix4(headInverse).sub(p.fromArray(origin))
    const yaw = clamp(Math.atan2(at.x, at.z), -0.38, 0.28)
    const pitch = clamp(-Math.atan2(at.y, Math.hypot(at.x, at.z)), -0.1, 0.42)
    let glanceYaw = 0
    let glancePitch = 0
    if (eyes || turn) {
      at.copy(visitor).applyMatrix4(headInverse).sub(p.fromArray(origin))
      glanceYaw = clamp(Math.atan2(at.x, at.z) - yaw, -0.45, 0.6)
      glancePitch = clamp(-Math.atan2(at.y, Math.hypot(at.x, at.z)) - pitch, -0.35, 0.27)
    }
    pivot(
      b[3],
      b[2],
      neck,
      0.034 + 0.82 * pitch + 0.032 * listen + 0.61 * glancePitch * turn,
      yaw + 0.25 * (1 - turn) + 0.56 * glanceYaw * turn,
      0.172 + 0.04 * listen - 0.06 * turn
    )
    headWorld.multiplyMatrices(o.matrixWorld, b[3]).multiply(face.frame)
    at.copy(a.focusTarget(target))
    if (eyes) at.lerp(visitor, 0.74 * eyes)
    at.applyMatrix4(headInverse.copy(headWorld).invert())
    const blinkAt = (time) => pulse(frame, time, time + 0.078, time + 0.122, time + 0.267)
    expression(
      b,
      face,
      Math.max(blinkAt(0.94), blinkAt(4.87), blinkAt(8.26), blinkAt(12.5), 0.81 * blinkAt(16.96)),
      clamp((1.47 * at.x) / Math.max(0.2, at.z), -0.87, 0.87),
      clamp((1.76 * at.y) / Math.max(0.2, at.z), -0.82, 0.82),
      0.32 + 0.11 * eyes + 0.06 * answer,
      0.26 + 0.13 * listen - 0.04 * eyes,
      0.13 + 0.2 * answer,
      0.11 + 0.14 * listen,
      0.04 + 0.072 * listen
    )
    actor.fixation = (0.7 + 0.2 * listen) * (1 - eyes)

    at.fromArray(free.shoulder)
      .applyMatrix4(b[2])
      .add(p.set(-0.172, -0.555, -0.048))
    armEnd.makeTranslation(...at.sub(p.fromArray(free.wrist)))
    plant(b, free.id, free.shoulder, free.elbow, free.wrist, b[2], armEnd, [-0.72, -0.16, -0.78])
    b[free.id + 2].copy(b[free.id + 1])
    pivot(b[free.finger], b[free.id + 2], free.knuckle, 0.062 + 0.039 * answer, 0, -0.029)
    reachShoulder()
  }

  fitGround()
  a.update = pose
  pose(a, 0)
  fairShoulders(o, 16, null, 'axilla')
  supportedPose(w, a, () => {})
  w.afterHands.push((t) => {
    if (a.last !== t) return
    reachShoulder()
    torso(a)
    limbs(a)
  })
  return o
}
