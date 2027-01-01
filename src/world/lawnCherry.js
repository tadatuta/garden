import { casting } from './cast.js'
import { nativePalm } from './nativeHand.js'
import { Matrix4, Sphere, Vector3 } from 'three'
import { clamp, color, TAU } from '../paint.js'
import { expression, eyes, plant } from './acting.js'
import { Model } from './art.js'
import { digit } from './extremities.js'
import { terrainY } from './grove.js'
import { height } from './map.js'
import { portrait, skins } from './portrait.js'
import { replacePortrait } from './portraitBody.js'
import { assign, pivot, pulse } from './rig.js'
import { rings, sweep } from './sculpt.js'
import { supportedPose } from './supportedPose.js'

const scale = 2.04
const skin = skins[2]
const identity = new Matrix4()
const cherryCentre = new Vector3(-0.038, 0.128, 0.055)
export const lawnCherryPeriod = 16.8
const breathAt = 9.73

const handY = new Vector3()
const handX = new Vector3()
const handZ = new Vector3()
function handFrame(out, point, along, palm) {
  handY.copy(along).normalize()
  handX.crossVectors(handY, palm).normalize()
  return out.makeBasis(handX, handY, handZ.crossVectors(handX, handY)).setPosition(point)
}

function raisedHand(m, arm, bind) {
  const first = m.shapes.length
  const back = [0, 0, -1]
  const shade = color(0xd39b83)
  sweep(
    m,
    [
      [0, -0.024, 0, 0.018, 0.018],
      [0, -0.004, 0, 0.023, 0.021],
      [0.001, 0.021, 0.002, 0.03, 0.022],
      [0.001, 0.045, 0.005, 0.038, 0.021],
      [0.001, 0.063, 0.007, 0.039, 0.018],
      [-0.001, 0.078, 0.007, 0.037, 0.016],
      [-0.001, 0.087, 0.008, 0.023, 0.01],
    ],
    (x, y, z) => color(skin).lerp(shade, clamp(0.04 + 4.1 * z)),
    m.world.cpu ? 12 : 18,
    back
  )
  nativePalm(m.shapes[first], casting(m), m.world.cpu ? 12 : 18, arm.d)
  // The index and thumb meet the skin of the cherry. The other three
  // fingers are open and follow the rise of the wrist.
  const fingers = [
    [
      [-0.026, 0.071, 0.007],
      [-0.031, 0.112, 0.016],
      [-0.032, 0.146, 0.023],
      [-0.038, 0.157, 0.0309],
    ],
    [
      [-0.01, 0.08, 0.009],
      [-0.014, 0.112, 0.002],
      [-0.011, 0.15, 0.01],
      [-0.017, 0.159, 0.02],
    ],
    [
      [0.009, 0.08, 0.009],
      [0.012, 0.11, 0.007],
      [0.012, 0.14, 0.01],
      [0.008, 0.145, 0.029],
    ],
    [
      [0.027, 0.07, 0.006],
      [0.034, 0.095, 0.011],
      [0.041, 0.116, 0.017],
      [0.037, 0.122, 0.037],
    ],
    [
      [-0.026, 0.032, 0.01],
      [-0.059, 0.068, 0.023],
      [-0.0622, 0.088, 0.063],
      [-0.0551, 0.1031, 0.0678],
    ],
  ]
  for (const [i, points] of fingers.entries()) {
    digit(
      m,
      (t) =>
        points[0].map((_, j) => {
          const s = 1 - t
          return (
            s ** 3 * points[0][j] +
            3 * s * s * t * points[1][j] +
            3 * s * t * t * points[2][j] +
            t ** 3 * points[3][j]
          )
        }),
      [0.0107, 0.0105, 0.0098, 0.009, 0.0151][i],
      skin,
      i === 4 ? [-1, 0, 0] : back,
      0.86,
      1,
      i === 4 ? 0 : i + 1
    )
  }
  for (const g of m.shapes.slice(first)) g.applyMatrix4(bind)
  assign(m, first, arm.finger)
}

function heldCherry(w, u, v) {
  const m = new Model(w, u, v, 'Вишня в правой руке')
  const umber = color(0x6e291c)
  const red = color(0xaa3c25)
  const light = color(0xe98b51)
  const [cx, cy, cz] = cherryCentre.toArray()
  const rows = w.cpu ? 17 : 26
  rings(
    m,
    rows,
    w.cpu ? 24 : 36,
    (j, a) => {
      const q = (Math.PI * j) / (rows - 1)
      const top = Math.max(0, -Math.cos(q))
      const r = 0.027 * Math.sin(q) * (1 + 0.036 * Math.cos(2 * a + 0.5) + 0.07 * top)
      const y = -0.0275 * Math.cos(q) - 0.005 * top ** 12
      return [cx + r * Math.cos(a) + 0.086 * y, cy + y, cz + 0.96 * r * Math.sin(a)]
    },
    (x, y, z) => {
      const sheen = Math.exp(
        -(
          ((x - cx + 0.011) / 0.008) ** 2 +
          ((y - cy - 0.012) / 0.009) ** 2 +
          ((z - cz + 0.023) / 0.01) ** 2
        )
      )
      const grain = 0.022 * Math.sin(493 * x + 81 * y) * Math.sin(301 * y - 117 * z)
      return red
        .clone()
        .lerp(umber, clamp(0.32 - 9 * (y - cy) + 4 * (z - cz) + grain))
        .lerp(light, 0.76 * sheen + 0.04)
    }
  )
  m.curl(
    [
      [cx + 0.002, cy + 0.022, cz],
      [cx + 0.003, cy + 0.034, cz - 0.002],
      [cx + 0.012, cy + 0.04, cz - 0.004],
    ],
    [0.0022, 0.0018, 0.001],
    0x776645,
    9,
    6
  )
  return m
}

export function lawnCherry(w, o, listener) {
  const a = o.actor
  const { b } = a
  const body = { ...a.body, arms: a.body.arms.map((arm) => ({ ...arm })) }
  const [right, left] = body.arms
  const { origin } = body.face
  const name = 'Синий плод · сидящая девушка с вишней'
  const model = new Model(w, a.u, a.v, name)
  portrait(model, origin, 2, [0, 0, 0], {
    size: 0.126,
    length: 3.43,
    wig: 0xbda16a,
    skin,
  })
  const face = model.faces[0]
  Object.assign(face, {
    voice: ['sigh', 5.3, 0.056, lawnCherryPeriod, 1.036],
    breathPeriod: lawnCherryPeriod,
    breathAt,
  })

  const rightWrist = new Vector3(...right.wrist)
  const leftWrist = new Vector3(...left.wrist)
  const bindAlong = rightWrist
    .clone()
    .sub(new Vector3(...right.elbow))
    .normalize()
  const bindInward = new Vector3(1, 0, 0.18)
  bindInward
    .addScaledVector(bindAlong, -bindInward.dot(bindAlong))
    .normalize()
    .applyAxisAngle(bindAlong, -1.48)
  const rightBind = handFrame(new Matrix4(), rightWrist, bindAlong, bindInward)
  right.knuckle = new Vector3(0, 0.078, 0.007).applyMatrix4(rightBind).toArray()
  const rightInverse = rightBind.clone().invert()
  const leftAlong = new Vector3(0.26, -0.172, 0.95).normalize()
  const leftInward = new Vector3(0, -1, 0)
  leftInward
    .addScaledVector(leftAlong, -leftInward.dot(leftAlong))
    .normalize()
    .applyAxisAngle(leftAlong, -0.07)
  const leftInverse = handFrame(new Matrix4(), leftWrist, leftAlong, leftInward).invert()
  left.knuckle = leftWrist
    .clone()
    .addScaledVector(leftAlong, 0.077)
    .addScaledVector(leftInward, 0.002)
    .toArray()
  raisedHand(model, right, rightBind)

  replacePortrait(w, o, model, body, { arm: right })
  o.rotation.set(0, 1, 0)
  o.scale.setScalar(scale)
  o.position.set(-12.8, 0, 38.9)
  if (w.blocks?.[a.collider]) {
    w.blocks[a.collider][0] = o.position.x
    w.blocks[a.collider][1] = o.position.z
  }
  o.boundingSphere = new Sphere(new Vector3(0, 0.51, 0.25), 0.92)

  const fruit = heldCherry(w, a.u, a.v).place()
  fruit.matrixAutoUpdate = false
  o.add(fruit)

  const floor = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const { position, joints } = o.geometry.attributes
  const seat = []
  const soles = [[], []]
  const p = new Vector3()
  const p2 = new Vector3()
  const support = b.map(() => new Matrix4())
  for (let i = 0; i < joints.count; i++) {
    const joint = joints.getX(i)
    if (joint === 1 && position.getY(i) < body.pelvis) seat.push(i)
    if (joint === 21 || joint === 24) soles[(joint - 21) / 3].push(i)
  }
  function gap(indices) {
    let low = Infinity
    for (const i of indices) {
      p.fromBufferAttribute(position, i)
      p2.copy(p).applyMatrix4(support[joints.getY(i)])
      p.applyMatrix4(support[joints.getX(i)])
        .lerp(p2, joints.getZ(i) / 255)
        .applyMatrix4(o.matrixWorld)
      low = Math.min(low, p.y - floor(p.x, p.z))
    }
    return low
  }
  function fitGround() {
    for (const joint of support) joint.identity()
    o.position.y = floor(o.position.x, o.position.z)
    o.updateWorldMatrix(true, false)
    o.position.y += -0.009 - gap(seat)
    o.updateWorldMatrix(true, false)
    for (const [i, { hip, knee, ankle, thigh }] of body.legs.entries()) {
      const near = i === 0
      const target = support[thigh + 2]
      pivot(
        target,
        identity,
        ankle,
        near ? -0.15 : -0.19,
        near ? 0.06 : 0.28,
        near ? 0.23 : -0.06,
        (near ? -0.265 : 0.307) - ankle[0],
        0,
        (near ? 0.898 : 0.799) - ankle[2]
      )
      target.elements[13] += (0.003 - gap(soles[i])) / scale
      plant(support, thigh, hip, knee, ankle, identity, target, near ? [-0.14, 1, 0] : [0.36, 1, 0])
    }
  }
  const hip = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.12, origin[2] - 0.029]
  const rightPose = new Matrix4()
  // The left fingertips stay on the lip of the opened fruit.
  const leftPose = handFrame(
    new Matrix4(),
    new Vector3(0.142, 0.3513, 0.3),
    new Vector3(-0.29, -0.2, 0.94),
    new Vector3(0.15, -1, -0.04)
  ).multiply(leftInverse)
  const look = new Vector3()
  const aim = new Vector3()
  const berry = new Vector3()
  const visitor = new Vector3()
  const inverse = new Matrix4()
  const faceWorld = new Matrix4()

  function pose(actor, t, eye) {
    const phase = t % lawnCherryPeriod
    const weigh = pulse(phase, 1.31, 3.03, 5.42, 7.16)
    const peer = pulse(phase, 8.22, 9.18, 10.62, 12.24)
    const exhale = pulse(phase, breathAt - 0.3, breathAt + 0.13, breathAt + 0.32, breathAt + 0.98)
    const air = 0.58 * Math.sin((3 * TAU * phase) / lawnCherryPeriod) - 0.27 * exhale
    b[31].elements[7] = air
    b[1].identity()
    pivot(
      b[2],
      identity,
      hip,
      0.084 + 0.013 * weigh + 0.009 * air,
      0.006 + 0.047 * peer,
      -0.022 - 0.017 * peer
    )
    for (let i = 19; i <= 24; i++) b[i].copy(support[i])

    handFrame(
      rightPose,
      p.set(-0.105 + 0.012 * weigh, 0.585 + 0.029 * weigh - 0.012 * peer, 0.235 + 0.009 * peer),
      p2.set(0.16 + 0.12 * weigh, 0.956, 0.237 - 0.032 * weigh),
      aim.set(-0.79 + 0.08 * weigh, -0.12, 0.61)
    )
    b[right.id + 2].copy(rightPose).multiply(rightInverse)
    b[right.finger].copy(b[right.id + 2])
    plant(b, right.id, right.shoulder, right.elbow, right.wrist, b[2], b[right.id + 2], [-0.56, -1, 0.13])

    b[left.id + 2].copy(leftPose)
    b[left.finger].copy(leftPose)
    plant(b, left.id, left.shoulder, left.elbow, left.wrist, b[2], leftPose, [0.43, -0.92, 0.04])

    const noticed = eye && actor.noticedAt != null ? t - actor.noticedAt : -1
    const glance = 0.87 * pulse(noticed, 0.13, 0.58, 1.23, 2.03)
    inverse.copy(o.matrixWorld).invert()
    berry.copy(cherryCentre).applyMatrix4(rightPose)
    look.copy(berry)
    if (peer) {
      eyes(listener, visitor)
      look.lerp(visitor.applyMatrix4(inverse), 0.7 * peer)
    }
    if (glance) look.lerp(visitor.copy(eye).applyMatrix4(inverse), glance)
    aim.copy(look).applyMatrix4(inverse.copy(b[2]).invert()).sub(p.fromArray(origin))
    const yaw = clamp(Math.atan2(aim.x, aim.z), -1.12, 1.06)
    const nod = clamp(-Math.atan2(aim.y, Math.hypot(aim.x, aim.z)), -0.24, 0.65)
    pivot(b[3], b[2], neck, 0.074 + 0.58 * nod, 0.68 * yaw - 0.036, -0.081 + 0.043 * peer)
    faceWorld.multiplyMatrices(b[3], face.frame)
    aim.copy(look).applyMatrix4(inverse.copy(faceWorld).invert())
    aim.y -= face.h * face.eyeline
    const blinkAt = (at) => pulse(phase, at, at + 0.075, at + 0.118, at + 0.257)
    const lids = Math.max(blinkAt(0.91), blinkAt(4.47), blinkAt(7.74), blinkAt(10.17), blinkAt(13.39))
    expression(
      b,
      face,
      lids,
      clamp((1.45 * aim.x) / Math.max(0.24, aim.z), -0.9, 0.9),
      clamp((1.37 * aim.y) / Math.max(0.24, aim.z), -0.9, 0.9),
      0.078 + 0.14 * peer + 0.2 * glance,
      0.045 + 0.13 * peer,
      0.025 + 0.26 * exhale,
      (0.35 + 0.17 * weigh) * (1 - 0.53 * peer) * (1 - glance)
    )
    actor.fixation = (0.64 + 0.25 * weigh - 0.24 * peer) * (1 - glance)
  }

  function cherry(out = new Vector3()) {
    return o.localToWorld(out.copy(cherryCentre).applyMatrix4(fruit.matrix))
  }

  a.focusTarget = cherry
  a.fitGround = fitGround
  a.update = pose
  fitGround()
  pose(a, 0)
  supportedPose(w, a, () => {})
  const follow = () => {
    fruit.matrix.multiplyMatrices(b[right.finger], rightBind)
    fruit.matrixWorldNeedsUpdate = true
  }
  w.afterHands.push(follow)
  follow()
  return { cherry, period: lawnCherryPeriod }
}
