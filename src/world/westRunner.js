import { Euler, MathUtils, Matrix4, Vector3 } from 'three'
import { TAU, clamp, color } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { casting } from './cast.js'
import { digit } from './extremities.js'
import { armRoll, fairShoulders } from './fairShoulders.js'
import { terrainY } from './grove.js'
import { palmTarget } from './lawnSupports.js'
import { height } from './map.js'
import { nativeDigitT, nativePalm } from './nativeHand.js'
import { person } from './people.js'
import { portrait } from './portrait.js'
import { replacePortrait } from './portraitBody.js'
import { bind, pivot, pulse } from './rig.js'
import { sweep } from './sculpt.js'
import { supportedPose } from './supportedPose.js'

const skin = 0xd3bd98
const period = 16.78
const sighAt = 8.36
const yaw = 1.85
const scale = 1.2
const grip = [-26.2256, 2.4519, -18.755]
const gripWrist = [-26.242, 2.301, -18.728]
const billFocus = new Vector3(-26.83, 2.95, -18.78)
const rest = new Matrix4()
const bell = (x) => Math.exp(-x * x)
const vector = (xyz) => new Vector3(...xyz)

function gripHand(model, bindFromWorld, arm) {
  const handStart = model.shapes.length
  const contact = vector(grip)
  const at = (x, y, z) => new Vector3(x, y, z).add(contact).applyMatrix4(bindFromWorld).toArray()
  const back = new Vector3(-0.63, -0.14, 0.77).transformDirection(bindFromWorld).toArray()
  const gloss = color(skin)
  const shade = color(0xaf7c62)
  const { id, finger } = arm
  const palm = [
    [-0.015, -0.169, 0.028, 0.021, 0.022],
    [-0.0164, -0.151, 0.027, 0.023, 0.026],
    [-0.02, -0.123, 0.024, 0.021, 0.035],
    [-0.011, -0.096, 0.021, 0.02, 0.041],
    [-0.017, -0.072, 0.018, 0.018, 0.042],
    [-0.022, -0.05, 0.014, 0.014, 0.039],
    [-0.019, -0.039, 0.008, 0.011, 0.033],
    [-0.008, -0.027, 0.004, 0.0055, 0.02],
    [0.0001, -0.0179, 0.001, 0.0003, 0.003],
  ]
  // The hollow beside the index sits against the lower face of the bill.
  const pad = sweep(
    model,
    palm.map(([x, y, z, depth, width]) => [...at(x, y, z), depth / scale, width / scale]),
    (x, y, z, i) => gloss.clone().lerp(shade, 0.16 + 0.12 * Math.cos((i * Math.PI) / 9)),
    18,
    back
  )
  nativePalm(pad, casting(model), 18, arm.d)
  bind(pad, id + 2)
  const thenar = [
    [0.009, -0.141, 0.043, 0.017],
    [0.012, -0.11, 0.051, 0.021],
    [0.01, -0.081, 0.054, 0.016],
    [0.002, -0.065, 0.054, 0.013],
  ]
  bind(
    sweep(
      model,
      thenar.map(([x, y, z, radius]) => [...at(x, y, z), radius / scale, (0.87 * radius) / scale]),
      () => gloss,
      14,
      back
    ),
    id + 2
  )
  // The opposed thumb comes around the visible flank. The four fingers
  // fan out on the far side, leaving the narrow line of horn visible.
  const thumb = digit(
    model,
    (t) =>
      at(0.003 + 0.023 * Math.sin(Math.PI * t) - 0.008 * t, -0.077 + 0.091 * t, 0.055 - 0.032 * t ** 2),
    0.015 / scale,
    skin,
    back,
    0.86,
    1,
    0
  )
  bind(thumb, id + 2)
  const fingers = [thumb]
  for (const [j, [x, y, z, length, spread]] of [
    [-0.025, -0.048, -0.03, 0.101, -0.031],
    [-0.037, -0.048, -0.011, 0.112, -0.046],
    [-0.039, -0.055, 0.01, 0.092, -0.067],
    [-0.042, -0.061, 0.03, 0.079, -0.067],
  ].entries()) {
    const g = digit(
      model,
      (t) => at(x + spread * t + 0.014 * t ** 2, y + length * t, z - 0.024 * Math.sin(t * 2.15)),
      (0.0126 - 0.00075 * j) / scale,
      skin,
      back,
      0.86,
      1,
      j + 1
    )
    fingers.push(g)
    bind(g, id + 2, finger, (_x, _y, _z, i) => MathUtils.smoothstep(nativeDigitT(g, i), 0.25, 0.91))
  }
  const parts = model.shapes.slice(handStart)
  const count = (g) => g.attributes.position.count
  const total = parts.reduce((sum, g) => sum + count(g), 0)
  const digits = fingers.map((g) => {
    const end = parts.slice(0, parts.indexOf(g) + 1).reduce((sum, part) => sum + count(part), 0)
    return [end - Math.ceil(count(g) / 4), end]
  })
  return { total, palm: [0, count(pad)], digits }
}

function shoulderBlades(o, body) {
  const { position, joints, color: tint } = o.geometry.attributes
  const pigment = color(skin)
  const umber = color(0x927353)
  for (let i = 0; i < position.count; i++) {
    if (joints.getX(i) > 2) continue
    const x = position.getX(i) - body.hips
    const y = position.getY(i) - body.pelvis
    const z = position.getZ(i)
    const back = MathUtils.smoothstep(-z, 0.037, 0.108)
    if (!back) continue
    const rightBlade = bell((x + 0.099 + 0.34 * (y - 0.392)) / 0.051) * bell((y - 0.392) / 0.105)
    const leftBlade = bell((x - 0.079 - 0.31 * (y - 0.348)) / 0.047) * bell((y - 0.348) / 0.089)
    const furrow = bell((x + 0.016) / 0.029) * bell((y - 0.261) / 0.222)
    position.setZ(i, z - back * (0.017 * rightBlade + 0.009 * leftBlade - 0.006 * furrow))
    pigment.fromBufferAttribute(tint, i).lerp(umber, back * (0.14 * furrow + 0.064 * rightBlade))
    tint.setXYZ(i, pigment.r, pigment.g, pigment.b)
  }
  o.geometry.computeVertexNormals()
}

export function westRunner(w) {
  const o = person(w, 572, 435, scale, yaw, 'open', 2, undefined, 0, 0, false)
  const a = o.actor
  const { b } = a
  const body = { ...a.body, arms: a.body.arms.map((arm) => ({ ...arm })) }
  const [raised, free] = body.arms
  const { origin } = body.face
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const model = new Model(w, a.u, a.v, 'Западная граница Круга · бегущий у клюва')
  portrait(model, origin, 5, [0, 0, 0], { size: 0.129, length: 0.54, wig: 0x2d2821, skin, sitter: true })
  const face = model.faces[0]
  Object.assign(face, {
    voice: ['sigh', 4.4, 0.032, period, 0.98],
    breathPeriod: period,
    breathAt: sighAt,
  })
  const neck = [origin[0], origin[1] - 0.131, origin[2] - 0.022]
  const hip = [body.hips, body.pelvis, 0]
  const fingerHinge = new Vector3()
  const p = new Vector3(),
    local = new Matrix4()
  const worldYaw = new Matrix4().makeRotationY(-yaw)
  const head = new Matrix4(),
    chestInverse = new Matrix4()
  const headEuler = new Euler(0, 0, 0, 'YXZ')
  const toLocal = (point) => vector(point).applyMatrix4(local).toArray()
  const direction = (xyz) => vector(xyz).transformDirection(local).toArray()
  const fist = new Matrix4()
  const shoulderFrame = new Matrix4()
  const reserve = [new Matrix4(), new Matrix4()]
  const roll = armRoll(raised, -0.39)
  const view = new Vector3(),
    eyeLocal = new Vector3()
  const feet = [
    { x: -25.852, z: -18.589, pitch: 0.034, toeYaw: 1.58, lift: 0.002 },
    { x: -27.012, z: -19.122, pitch: 1.22, toeYaw: 1.35, lift: 0.047 },
  ]

  function placeRoot() {
    o.scale.setScalar(scale)
    o.position.y = ground(o.position.x, o.position.z)
    o.updateWorldMatrix(true, false)
    local.copy(o.matrixWorld).invert()
    fist.copy(
      palmTarget(
        raised,
        0.56,
        toLocal(gripWrist),
        direction([-0.23, 0.97, -0.05]),
        direction([0.72, 0.17, -0.66])
      )
    )
  }

  placeRoot()
  const bindFromWorld = fist.clone().invert().multiply(local)
  const fingerAxis = new Vector3(1, 0, 0).transformDirection(bindFromWorld)
  const gripMesh = gripHand(model, bindFromWorld, raised)
  fingerHinge.set(grip[0] - 0.035, grip[1] - 0.05, grip[2] - 0.006).applyMatrix4(bindFromWorld)
  raised.knuckle = fingerHinge.toArray()
  replacePortrait(w, o, model, body, { arm: raised, skin, margin: 0.49 })
  shoulderBlades(o, body)
  const { position, joints } = o.geometry.attributes
  const handBase = position.count - gripMesh.total
  const offset = ([start, end]) => [start + handBase, end + handBase]
  o.userData.grip = { palm: offset(gripMesh.palm), fingertips: gripMesh.digits.map(offset) }
  const soles = body.legs.map(() => [])
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    if (bone === joints.getY(i) && (bone === 21 || bone === 24)) soles[(bone - 21) / 3].push(i)
  }

  function fitGround() {
    placeRoot()
    for (const [i, { ankle }] of body.legs.entries()) {
      const { x, z, pitch, toeYaw, lift } = feet[i]
      const [lx, ly, lz] = toLocal([x, ground(x, z) + ankle[1] * o.scale.y, z])
      const foot = reserve[i]
      pivot(
        foot,
        rest,
        ankle,
        pitch,
        toeYaw - yaw,
        i === 0 ? 0.034 : 0.07,
        lx - ankle[0],
        ly - ankle[1],
        lz - ankle[2]
      )
      let gap = Infinity
      for (const j of soles[i]) {
        p.fromBufferAttribute(position, j).applyMatrix4(foot).applyMatrix4(o.matrixWorld)
        gap = Math.min(gap, p.y - ground(p.x, p.z))
      }
      foot.elements[13] += (lift - gap) / o.scale.y
    }
  }

  function pose(actor, t, eye) {
    const phase = MathUtils.euclideanModulo(t, period)
    const weight = pulse(phase, 2.65, 4.18, 5.45, 7.32)
    const inhale = pulse(phase, 7.22, 8.12, 8.23, 8.47)
    const exhale = pulse(phase, sighAt - 0.29, 8.49, 8.88, 9.64)
    const breath = 0.23 * Math.sin((phase * 3 * TAU) / period) + 0.53 * inhale - 0.33 * exhale
    const prepareGrip = pulse(phase, 11.02, 11.69, 12.02, 13.65)
    b[31].elements[7] = breath
    pivot(
      b[1],
      rest,
      hip,
      0.07,
      0.012 * weight,
      0.016,
      0.044 - 0.012 * weight,
      -0.23 - 0.011 * weight,
      -0.093 + 0.012 * weight
    )
    pivot(
      b[2],
      b[1],
      hip,
      0.9 - 0.027 * weight + 0.013 * inhale,
      0.208 + 0.017 * weight,
      -0.194,
      0,
      0.005 * breath
    )
    for (const [i, { hip, knee, ankle, thigh }] of body.legs.entries()) {
      b[thigh + 2].copy(reserve[i])
      plant(b, thigh, hip, knee, ankle, b[1], b[thigh + 2], i === 0 ? [-0.2, 0.07, 1] : [0.24, -0.28, 1])
    }

    const hand = b[raised.id + 2].copy(fist)
    shoulderFrame.copy(b[2])
    shoulderFrame.elements[12] -= 0.057 + 0.006 * prepareGrip
    plant(b, raised.id, raised.shoulder, raised.elbow, raised.wrist, shoulderFrame, hand, [
      -0.78,
      0.1,
      -1 + 0.12 * prepareGrip,
    ])
    b[raised.id].multiply(roll)
    const finger = b[raised.finger].makeRotationAxis(fingerAxis, -0.058 * prepareGrip)
    finger
      .setPosition(p.copy(fingerHinge).applyMatrix4(finger).negate().add(fingerHinge))
      .premultiply(hand)
    const otherHand = palmTarget(
      free,
      0.56,
      toLocal([-25.59 - 0.013 * weight, 1.415 + 0.024 * inhale, -19.26 - 0.014 * exhale]),
      direction([0.71, -0.48, 0.54]),
      direction([0.38, 0.28, -0.88])
    )
    b[free.id + 2].copy(otherHand)
    b[free.finger].copy(otherHand)
    plant(b, free.id, free.shoulder, free.elbow, free.wrist, b[2], otherHand, [1.0, -0.48, 0.31])

    const elapsed = eye && actor.noticedAt != null ? t - actor.noticedAt : -1
    const cycle = pulse(phase, 0, 0.55, period - 0.56, period)
    const glance = cycle * pulse(elapsed, 0.02, 0.19, 1.31, 2.13)
    const turn = cycle * pulse(elapsed, 0.21, 0.63, 1.43, 2.21)
    eyeLocal.fromArray(origin).applyMatrix4(b[2]).applyMatrix4(o.matrixWorld)
    const baseYaw = 3.92 - 0.05 * prepareGrip
    const basePitch = -0.68 + 0.037 * exhale
    let lookYaw = 0,
      lookPitch = 0
    if (glance || turn) {
      view.copy(eye).sub(eyeLocal)
      lookYaw = clamp(
        MathUtils.euclideanModulo(Math.atan2(view.x, view.z) - baseYaw + Math.PI, TAU) - Math.PI,
        -0.71,
        0.71
      )
      lookPitch = clamp(-Math.atan2(view.y, Math.hypot(view.x, view.z)) - basePitch, -0.3, 0.64)
    }
    head.makeRotationFromEuler(
      headEuler.set(
        basePitch + 0.68 * turn * lookPitch,
        baseYaw + 0.7 * turn * lookYaw,
        -0.15 + 0.06 * turn
      )
    )
    chestInverse.extractRotation(b[2]).invert()
    head.premultiply(worldYaw).premultiply(chestInverse)
    headEuler.setFromRotationMatrix(head, 'YXZ')
    pivot(b[face.slot], b[2], neck, headEuler.x, headEuler.y, headEuler.z)
    const blink = (at) => pulse(phase, at, at + 0.077, at + 0.122, at + 0.258)
    view.copy(billFocus).sub(eyeLocal)
    const towardBill =
      MathUtils.euclideanModulo(Math.atan2(view.x, view.z) - baseYaw + Math.PI, TAU) - Math.PI
    const toBillPitch = Math.atan2(view.y, Math.hypot(view.x, view.z)) + basePitch
    expression(
      b,
      face,
      Math.max(blink(2.23), blink(5.04), blink(8.9), blink(12.26), 0.81 * blink(12.58), blink(15.23)),
      clamp(towardBill + 2.3 * (glance - 0.67 * turn) * lookYaw, -1, 1),
      clamp(toBillPitch - 2.15 * (glance - 0.65 * turn) * lookPitch, -1, 1),
      0.19 + 0.18 * prepareGrip + 0.12 * glance,
      0.025,
      0.17 + 0.55 * exhale,
      0.085 + 0.08 * prepareGrip,
      -0.12
    )
  }

  a.fitGround = fitGround
  fitGround()
  a.update = pose
  a.focusTarget = billFocus
  pose(a, 0)
  fairShoulders(o, 18, null, 'hip')
  supportedPose(w, a, () => {})
  return o
}
