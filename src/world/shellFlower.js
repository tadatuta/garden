import { casting } from './cast.js'
import { nativePalm } from './nativeHand.js'
import { fairShoulders, armRoll } from './fairShoulders.js'
import { CatmullRomCurve3, Matrix4, Vector3 } from 'three'
import { clamp, color, TAU } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { digit } from './extremities.js'
import { terrainY } from './grove.js'
import { palmTarget } from './lawnSupports.js'
import { height } from './map.js'
import { portrait } from './portrait.js'
import { portraitRig, replacePortrait } from './portraitBody.js'
import { assign, bind, pivot, pulse } from './rig.js'
import { rings, sweep } from './sculpt.js'
import { supportedPose } from './supportedPose.js'

const skin = 0xead0a9
const hair = 0x9f7847
const identity = new Matrix4()
export const shellFlowerPeriod = 15.64
const breathAt = 8.06
const vector = (...p) => new Vector3(...p)

function handFrame(out, point, forward, palm) {
  const across = vector().crossVectors(forward, palm).normalize()
  return out.makeBasis(across, forward, palm.crossVectors(across, forward)).setPosition(point)
}

function grippingHand(m, arm, wristFrame) {
  const first = m.shapes.length
  const back = vector(0, 0, -1).transformDirection(wristFrame).toArray()
  const inBind = (p) => p.applyMatrix4(wristFrame).toArray()
  const base = color(skin),
    blush = color(0xc48366)
  sweep(
    m,
    [
      [0, -0.025, 0, 0.021, 0.019],
      [0, 0.002, 0, 0.025, 0.021],
      [0.002, 0.023, 0, 0.029, 0.021],
      [0.002, 0.05, 0.003, 0.036, 0.021],
      [0, 0.074, 0.003, 0.038, 0.018],
      [-0.004, 0.089, 0.006, 0.029, 0.011],
      [-0.004, 0.097, 0.008, 0.012, 0.003],
    ].map(([x, y, z, a, b]) => [...inBind(vector(x, y, z)), a, b]),
    (x, y, z, i) => base.clone().lerp(blush, 0.12 + 0.07 * Math.cos((i * TAU) / 14)),
    14,
    back
  )
  nativePalm(m.shapes[first], casting(m), 14, arm.d)
  for (let i = 0; i < 4; i++) {
    const x = 0.026 - 0.019 * i,
      top = 0.107 - 0.004 * i
    const joints = new CatmullRomCurve3([
      vector(x, 0.076 - 0.002 * i, 0.008),
      vector(x, top, 0.015),
      vector(x + 0.002, top + 0.007, 0.038),
      vector(x + 0.004, top - 0.006, 0.058),
      vector(x + 0.006, top - 0.023 + 0.003 * i, 0.048),
    ])
    digit(m, (t) => inBind(joints.getPoint(t)), 0.0102 - 0.00065 * i, skin, back, 0.86, 1, i + 1)
  }
  const thumb = new CatmullRomCurve3([
    vector(0.018, 0.023, 0.006),
    vector(0.036, 0.046, 0.017),
    vector(0.044, 0.071, 0.034),
    vector(0.037, 0.096, 0.05),
    vector(0.019, 0.107, 0.052),
  ])
  digit(
    m,
    (t) => inBind(thumb.getPoint(t)),
    0.0125,
    skin,
    vector(1, 0, -0.35).transformDirection(wristFrame).toArray(),
    0.86,
    1,
    0
  )
  assign(m, first, arm.id + 2)
}

function lobes(m, origin, tip, width, curl, colors, leaf = false) {
  const root = vector(...origin),
    axis = vector(...tip).sub(root)
  const aside = vector(0, 0, 1).cross(axis).normalize()
  const toLight = axis.clone().cross(aside).normalize()
  const rows = m.world.cpu ? 14 : 24,
    sides = 12
  const [pigment, shade, light] = colors.map(color)
  rings(
    m,
    rows,
    sides,
    (j, a) => {
      const t = j / (rows - 1),
        sway = Math.sin(Math.PI * t)
      const rim =
        width * (0.005 + (leaf ? sway ** 0.87 * (1.3 - 0.54 * t) : sway ** 0.59 * (0.42 + 0.92 * t)))
      const ruffle = 1 + 0.058 * Math.sin(14 * t + 3 * a)
      return root
        .clone()
        .addScaledVector(axis, t)
        .addScaledVector(aside, rim * Math.sin(a) * ruffle + 0.014 * sway * t)
        .addScaledVector(
          toLight,
          curl * t * t + (0.12 + 0.19 * (1 - t)) * rim * Math.cos(a) - 0.19 * rim * Math.sin(a) ** 2
        )
        .toArray()
    },
    (x, y, z, i) => {
      const t = Math.floor(i / sides) / (rows - 1),
        a = (TAU * (i % sides)) / sides
      const streak = Math.sin(86 * x + 5 * Math.sin(65 * y)) * Math.cos(96 * y + 40 * z)
      const rib = Math.exp(-23 * Math.sin(a) ** 2) * Math.sin(Math.PI * t)
      const edge = Math.abs(Math.sin(a)) ** 6
      return pigment
        .clone()
        .lerp(shade, clamp(0.3 - 0.22 * Math.cos(a) + 0.11 * edge - 0.1 * t))
        .lerp(light, clamp(0.11 + 0.11 * t + (leaf ? 0.48 * rib : 0.27 * edge) + 0.068 * streak))
    }
  )
}

function flower(m, stem, inverse) {
  // Thread the stem across all four bent fingers, then let it turn
  // upwards beyond the thumb. Keep the flower in the same wrist frame.
  const at = stem(0.071)
  const p = (x, y, z) => [at[0] + x, at[1] + y, at[2] + z]
  const end = stem(-0.077)
  m.curl(
    [
      [end[0] - 0.16, end[1] - 0.166, end[2] + 0.129],
      [end[0] - 0.024, end[1] - 0.08, end[2] + 0.091],
      end,
      stem(-0.046),
      stem(-0.022),
      stem(0),
      stem(0.023),
      stem(0.046),
      at,
      p(0.009, 0.095, -0.002),
      p(0.017, 0.158, -0.019),
    ],
    [0.004, 0.008, 0.009, 0.009, 0.007],
    0x4f5b2c,
    64,
    8
  )
  const blue = [0x135878, 0x102c42, 0x5b9cb9]
  const slate = [0x8d7371, 0x5f4850, 0xc4a49b]
  const green = [0x536129, 0x30391d, 0x9c9949]
  const cup = p(0.017, 0.152, -0.018)
  lobes(m, cup, p(-0.124, 0.377, -0.037), 0.07, -0.02, blue)
  lobes(m, cup, p(0.181, 0.149, 0.029), 0.062, 0.048, blue)
  lobes(m, cup, p(-0.037, 0.079, 0.012), 0.024, 0.021, blue)
  lobes(m, cup, p(0.108, 0.295, -0.044), 0.038, 0.028, slate)
  lobes(m, cup, p(-0.141, 0.142, -0.018), 0.035, 0.039, slate)
  lobes(m, p(0.01, 0.089, -0.003), p(-0.267, 0.053, 0.021), 0.047, -0.007, green, true)
  lobes(m, p(0.012, 0.066, -0.004), p(0.155, 0.049, -0.062), 0.027, 0.024, green, true)
  lobes(m, cup, p(0.087, 0.219, -0.054), 0.029, 0.014, green, true)
  m.oval(p(-0.017, 0.174, 0.001), [0.026, 0.019, 0.012], 0xcbbb81, [0, 0, 0.19], 13)
  m.oval(p(-0.024, 0.184, 0.011), [0.012, 0.016, 0.007], 0x233031, [0, 0, 0.29], 11)
  for (const shape of m.shapes) shape.applyMatrix4(inverse)
}

function curls(m, origin, h) {
  const start = m.shapes.length
  const centre = vector(...origin)
  for (let i = 0; i < 16; i++) {
    const phase = 1.07 + (4.12 * i) / 15
    const nape = (0.5 - 0.5 * Math.cos(phase)) ** 2
    const r = 0.095 + 0.06 * nape + 0.016 * Math.sin(4.13 * i)
    const path = []
    for (let j = 0; j < 12; j++) {
      const t = j / 11,
        a = t * 4.8 + 0.51 + 0.48 * Math.sin(i * 2.04)
      const height = 0.29 - 0.69 * nape - t * (0.26 + 0.27 * nape) + r * Math.cos(a)
      const angle = phase + 1.64 * r * Math.sin(a) * (0.22 + 0.78 * t)
      const radius = 0.92 + 0.27 * Math.sin(Math.PI * t) - 0.1 * t + 0.13 * nape
      path.push(
        vector(0.71 * radius * Math.sin(angle), height, -0.062 + 0.86 * radius * Math.cos(angle))
          .multiplyScalar(h)
          .add(centre)
          .toArray()
      )
    }
    m.curl(
      path,
      [0.0015, 0.0062, 0.0068, 0.0047, 0.0004],
      color(hair).multiplyScalar(0.81 + 0.24 * Math.sin(i * 2.21)),
      21,
      6
    )
  }
  for (const g of m.shapes.slice(start)) bind(g, 3)
}

export function shellFlower(w, o) {
  const a = o.actor
  const reference = portraitRig(w, a, 0, true)
  const body = { ...reference.actor.body }
  const [holding, free] = body.arms
  const roll = armRoll(free, 0.34)
  const { origin } = body.face
  const m = new Model(w, a.u, a.v, 'Луг · фигура с синим цветком')
  portrait(m, origin, 0, [0, 0, 0], { size: 0.13, length: 0.99, wig: hair, skin, sitter: true })
  curls(m, origin, m.faces[0].h)
  Object.assign(m.faces[0], {
    voice: ['sigh', 5.8, 0.052, shellFlowerPeriod, 0.93],
    breathPeriod: shellFlowerPeriod,
    breathAt,
  })

  const bindWrist = handFrame(
    new Matrix4(),
    vector(...holding.wrist),
    vector(...holding.wrist)
      .sub(vector(...holding.elbow))
      .normalize(),
    vector(1, 0, 0.18)
  )
  grippingHand(m, holding, bindWrist)
  const unbindWrist = bindWrist.clone().invert()
  replacePortrait(w, o, m, body, { reference, arm: holding, skin, margin: 0.43 })
  const scale = 1.91
  o.position.set(-23.05, 0, 37.79)
  o.rotation.set(0, 0.95, 0)
  o.scale.setScalar(scale)
  const block = w.blocks?.[a.collider]
  if (block) [block[0], block[1], block[2]] = [o.position.x, o.position.z, 0.269]

  const { b } = a
  const point = vector()
  const inverse = new Matrix4(),
    headInverse = new Matrix4()
  const floor = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const feet = body.legs.map(() => new Matrix4())
  const farHand = new Matrix4()
  const farWrist = vector(-22.443, 3.121, 38.529)
  const farAlong = vector(0.49, -0.56, 0.67)
  const farPalm = vector(0.37, -0.59, -0.72)
  const { position, joints } = o.geometry.attributes
  const soles = feet.map(() => [])
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    if ((bone === 21 || bone === 24) && position.getY(i) < 0.057) soles[(bone - 21) / 3].push(i)
  }
  function floorInRig(x, z) {
    point.set(x, 0, z).applyMatrix4(o.matrixWorld)
    return (floor(point.x, point.z) - o.position.y) / scale
  }
  function fitGround() {
    o.position.y = floor(o.position.x, o.position.z) - 0.092
    o.updateWorldMatrix(true, false)
    inverse.copy(o.matrixWorld).invert()
    farHand.copy(
      palmTarget(
        free,
        0,
        farWrist.clone().applyMatrix4(inverse).toArray(),
        farAlong.clone().transformDirection(inverse).toArray(),
        farPalm.clone().transformDirection(inverse).toArray()
      )
    )
    for (const [i, { d, ankle }] of body.legs.entries()) {
      const x = d < 0 ? -0.157 : 0.112,
        z = d < 0 ? 0.17 : -0.086
      const pitch = Math.atan2(floorInRig(x, z - 0.09) - floorInRig(x, z + 0.09), 0.18)
      const roll = Math.atan2(floorInRig(x + 0.065, z) - floorInRig(x - 0.065, z), 0.13)
      const foot = feet[i]
      pivot(
        foot,
        identity,
        ankle,
        pitch,
        d < 0 ? -0.17 : 0.14,
        roll,
        x - ankle[0],
        floorInRig(x, z),
        z - ankle[2]
      )
      let gap = Infinity
      for (const j of soles[i]) {
        point.fromBufferAttribute(position, j).applyMatrix4(foot).applyMatrix4(o.matrixWorld)
        gap = Math.min(gap, point.y - floor(point.x, point.z))
      }
      foot.elements[13] += (0.003 - gap) / scale
    }
  }

  const pelvis = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.139, origin[2] - 0.025]
  const visitorLocal = vector(),
    aim = vector(),
    target = vector()
  const friend = vector(-22.02, 4.5, 36.85),
    carrier = vector(-19.15, 4.53, 37.42)
  const flowerAt = vector(-22.53, 3.48, 38.32)
  const flowerHand = new Matrix4()
  const flowerForward = vector(),
    flowerPalm = vector()

  function pose(actor, t, visitor) {
    const phase = t % shellFlowerPeriod
    const listen = pulse(phase, 1.6, 3.23, 5.25, 6.91)
    const regard = pulse(phase, 2.02, 3.61, 5.6, 7.28)
    const exhale = pulse(phase, breathAt - 0.29, breathAt, breathAt + 0.31, breathAt + 0.94)
    const breath = 0.41 * Math.sin((3 * TAU * phase) / shellFlowerPeriod) - 0.26 * exhale
    b[31].elements[7] = breath
    pivot(b[1], identity, pelvis, 0.015, -0.075, -0.018, -0.018, 0.002, -0.025)
    pivot(b[2], b[1], pelvis, 0.058 + 0.016 * listen, 0.125, 0.104 - 0.033 * listen, 0, 0.004 * breath)
    for (const [i, { thigh, hip, knee, ankle, d }] of body.legs.entries()) {
      b[thigh + 2].copy(feet[i])
      plant(b, thigh, hip, knee, ankle, b[1], feet[i], [0.16 * d, 0, 1])
    }

    const noticed = visitor != null && actor.noticedAt != null ? t - actor.noticedAt : -1
    const firstLook = pulse(noticed, 0.02, 0.19, 1.19, 1.88)
    const headTurn = pulse(noticed, 0.12, 0.43, 1.31, 2.05)
    headInverse.multiplyMatrices(o.matrixWorld, b[2]).invert()
    aim
      .copy(friend)
      .lerp(carrier, 0.34 + 0.41 * regard)
      .applyMatrix4(headInverse)
      .sub(point.fromArray(origin))
    const targetYaw = Math.atan2(aim.x, aim.z)
    const targetPitch = -Math.atan2(aim.y, Math.hypot(aim.x, aim.z))
    let glanceYaw = 0,
      glancePitch = 0
    if (firstLook || headTurn) {
      visitorLocal.copy(visitor).applyMatrix4(headInverse).sub(point.fromArray(origin))
      glanceYaw = clamp(Math.atan2(visitorLocal.x, visitorLocal.z) - targetYaw, -1.14, 0.58)
      glancePitch = clamp(
        -Math.atan2(visitorLocal.y, Math.hypot(visitorLocal.x, visitorLocal.z)) - targetPitch,
        -0.38,
        0.53
      )
    }
    const yaw = clamp(0.38 * targetYaw, 0.23, 0.5) + 0.16 * listen + 0.57 * headTurn * glanceYaw
    const pitch = -0.035 + 0.87 * targetPitch + 0.023 * exhale + 0.62 * headTurn * glancePitch
    pivot(b[3], b[2], neck, pitch, yaw, 0.151 - 0.034 * listen - 0.05 * headTurn, -0.013, -0.021, -0.024)
    const blinkAt = (at) => pulse(phase, at, at + 0.069, at + 0.12, at + 0.251)
    expression(
      b,
      body.face,
      Math.max(blinkAt(0.93), blinkAt(4.32), blinkAt(8.12), 0.73 * blinkAt(8.43), blinkAt(12.59)),
      clamp(2.6 * (targetYaw - yaw + glanceYaw * firstLook), -1, 1),
      clamp(-2.95 * (targetPitch - pitch + glancePitch * firstLook), -1, 1),
      0.28 + 0.17 * listen + 0.16 * firstLook,
      0.1 + 0.074 * listen,
      0.22 + 0.46 * exhale + 0.085 * listen,
      0.09 + 0.11 * listen,
      0.12 - 0.09 * exhale
    )
    actor.fixation = (0.72 + 0.16 * regard) * (1 - firstLook)

    target.copy(flowerAt).addScaledVector(aim.set(0.018, 0.023, 0.006), listen)
    target.y += 0.007 * breath
    target.applyMatrix4(inverse)
    flowerForward.set(0.72, 0.58, 0.38).normalize().transformDirection(inverse)
    flowerPalm.set(-0.13, 0.28, -1).transformDirection(inverse)
    handFrame(flowerHand, target, flowerForward, flowerPalm).multiply(unbindWrist)
    b[holding.id + 2].copy(flowerHand)
    plant(
      b,
      holding.id,
      holding.shoulder,
      holding.elbow,
      holding.wrist,
      b[2],
      flowerHand,
      [-0.87, -1, 0.53]
    )
    b[holding.finger].copy(flowerHand)

    b[free.id + 2].copy(farHand)
    plant(b, free.id, free.shoulder, free.elbow, free.wrist, b[2], b[free.id + 2], [0.825, 0.538, -0.173])
    b[free.id].multiply(roll)
    pivot(b[free.finger], b[free.id + 2], free.knuckle, -0.09 - 0.032 * breath)
    shoulderBasis.multiplyMatrices(o.matrixWorld, b[2])
  }

  const shoulder = vector(0.204, 1.445, 0.057)
  const shoulderBasis = new Matrix4()
  a.shoulderContact = (out, normal, along) => {
    normal.set(0.46, 0.88, 0.11).transformDirection(shoulderBasis)
    along.set(0.87, -0.46, 0.08).transformDirection(shoulderBasis)
    return out.copy(shoulder).applyMatrix4(shoulderBasis).addScaledVector(normal, -0.044)
  }
  a.fitGround = fitGround
  a.focusTarget = (out = aim) => out.copy(friend)
  fitGround()
  pose(a, 0)
  fairShoulders(o, 22, null, 'axilla')

  const plantModel = new Model(w, a.u, a.v, 'Синий цветок с двумя зелёными листьями')
  const held = b[holding.id + 2]
  const stem = (x) =>
    vector(x, 0.084 + 0.21 * x, 0.023)
      .applyMatrix4(bindWrist)
      .applyMatrix4(held)
      .applyMatrix4(o.matrixWorld)
      .toArray()
  const bindFlower = new Matrix4().multiplyMatrices(o.matrixWorld, held).invert()
  flower(plantModel, stem, bindFlower)
  const prop = plantModel.place(1, 0, 0, 0)
  prop.position.set(0, 0, 0)
  prop.matrixAutoUpdate = false
  o.add(prop)
  a.update = pose
  supportedPose(w, a, () => {})
  const follow = () => {
    prop.matrix.copy(held)
    prop.matrixWorldNeedsUpdate = true
    prop.updateWorldMatrix(true, false)
  }
  w.afterHands.push(follow)
  follow()
  return o
}
