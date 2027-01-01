import { casting } from './cast.js'
import { nativePalm } from './nativeHand.js'
import { fairShoulders } from './fairShoulders.js'
import { CatmullRomCurve3, Matrix4, Vector3 } from 'three'
import { clamp, color, TAU } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { digit } from './extremities.js'
import { terrainY } from './grove.js'
import { height } from './map.js'
import { replacePortrait, portraitRig } from './portraitBody.js'
import { portrait, skins } from './portrait.js'
import { assign, pivot, pulse } from './rig.js'
import { rings, sweep } from './sculpt.js'
import { supportedPose } from './supportedPose.js'

const scale = 2.1
const period = 16.8
const breathAt = 9.48
const skin = skins[0]
const identity = new Matrix4()
const vec = (x, y, z) => new Vector3(x, y, z)

function wristFrame(matrix, point, forward, inward, width) {
  width.crossVectors(forward, inward).normalize()
  inward.crossVectors(width, forward).normalize()
  return matrix.makeBasis(width, forward, inward).setPosition(point)
}

function grippingHand(m, frame, arm) {
  const first = m.shapes.length
  const p = (d, l, n) => vec(d, l, n).applyMatrix4(frame).toArray()
  const base = color(skin),
    warm = color(0xb86e51)
  sweep(
    m,
    [
      [0, -0.023, 0, 0.021, 0.019],
      [0, 0.001, 0, 0.025, 0.022],
      [-0.001, 0.023, 0.002, 0.031, 0.021],
      [-0.004, 0.051, 0.004, 0.039, 0.021],
      [0, 0.077, 0.003, 0.039, 0.017],
      [0.001, 0.092, 0.008, 0.027, 0.011],
      [0.001, 0.098, 0.011, 0.008, 0.005],
    ].map(([d, l, n, r, s]) => [...p(d, l, n), r, s]),
    (_x, _y, _z, i) => base.clone().lerp(warm, 0.105 + 0.056 * Math.cos((i * TAU) / 16)),
    16,
    vec(0, 0, -1).transformDirection(frame).toArray()
  )
  nativePalm(m.shapes[first], casting(m), 16, arm.d)
  // The four fingers wrap around the stem from the forward side.
  for (let i = 0; i < 4; i++) {
    const u = (i - 1.5) * 0.019,
      forward = 0.103 - 0.003 * i
    const path = new CatmullRomCurve3([
      vec(u, 0.073 - 0.002 * i, 0.01),
      vec(u, forward, 0.02),
      vec(u - 0.001, forward + 0.009, 0.041),
      vec(u - 0.002, forward - 0.003, 0.061),
      vec(u - 0.002, forward - 0.025, 0.052),
    ])
    digit(
      m,
      (t) => path.getPoint(t).applyMatrix4(frame).toArray(),
      0.0098 - 0.00065 * i,
      skin,
      vec(0, 0, -1).transformDirection(frame).toArray(),
      0.86,
      1,
      i + 1
    )
  }
  const thumb = new CatmullRomCurve3([
    vec(-0.017, 0.023, 0.009),
    vec(-0.032, 0.045, 0.018),
    vec(-0.041, 0.058, 0.031),
    vec(-0.041, 0.064, 0.054),
    vec(-0.033, 0.073, 0.061),
  ])
  digit(
    m,
    (t) => thumb.getPoint(t).applyMatrix4(frame).toArray(),
    0.014,
    skin,
    vec(-1, 0, 0).transformDirection(frame).toArray(),
    0.86,
    1,
    0
  )
  assign(m, first, arm.id + 2)
}

function branch(m, grip, aerial, exit, inverse) {
  const begin = m.shapes.length
  const blue = color(0x284e62),
    shadow = color(0x163841),
    glint = color(0x699b9e)
  const tint = (x, y, z, i) =>
    blue
      .clone()
      .lerp(glint, 0.12 + 0.15 * Math.sin((i * TAU) / 12))
      .lerp(shadow, 0.13 + 0.1 * Math.cos(12 * x - 38 * y + 8 * z))
  const point = (dx, dy, dz) => grip.clone().add(vec(dx, dy, dz))
  const fork = [
    point(-2.18, 0.61, -0.06),
    point(-1.72, 0.72, -0.31),
    point(-1.29, 0.71, -0.37),
    point(-0.83, 0.58, -0.33),
    point(-0.39, 0.37, -0.16),
    grip.clone().addScaledVector(aerial, 0.17),
    grip,
    grip.clone().addScaledVector(aerial, -0.15),
    vec(-20.49, 3.87, 39.02),
    vec(-20.78, 4.48, 39.65),
    vec(-21.35, 4.67, 40.54),
    vec(-21.75, 4.19, 41.25),
    vec(...exit),
  ]
  const curve = new CatmullRomCurve3(fork)
  sweep(
    m,
    curve.getPoints(m.world.cpu ? 88 : 150).map((p, i, all) => {
      const t = i / (all.length - 1)
      // The pinched part is thinner than the thorny portion of the cane.
      const swell = clamp((p.distanceTo(grip) - 0.13) / 0.19)
      const r = 0.012 + (0.0085 + 0.0135 * swell) * Math.sin(Math.PI * t) ** 0.64
      return [...p.toArray(), r, 0.78 * r]
    }),
    tint,
    12
  )
  const berryTone = color(0x171d21),
    muted = color(0x4a4644),
    pearl = color(0x8d9ca5)
  for (const [i, at] of [0.055, 0.128, 0.205].entries()) {
    const top = curve.getPoint(at)
    const c = top.clone().add(vec(-0.145 + 0.014 * i, -0.202 - 0.021 * i, 0.066))
    const r = 0.105 + 0.015 * i
    m.curl(
      [
        top.toArray(),
        top
          .clone()
          .add(vec(-0.075, 0.09, 0.003))
          .toArray(),
        c
          .clone()
          .add(vec(0, 0.235, -0.011))
          .toArray(),
        c
          .clone()
          .add(vec(0, 0.09, 0))
          .toArray(),
      ],
      [0.013, 0.01, 0.01, 0.007],
      0x233f39,
      19,
      7
    )
    m.oval(
      c.toArray(),
      [r, 1.12 * r, 0.88 * r],
      (x, y, z) => {
        const dx = (x - c.x) / r,
          dy = (y - c.y) / r,
          dz = (z - c.z) / r
        const spot = Math.exp(-18 * ((dx + 0.28) ** 2 + (dy - 0.43) ** 2 + (dz - 0.66) ** 2))
        return berryTone
          .clone()
          .lerp(muted, clamp(0.16 + 0.13 * dy - 0.1 * dx))
          .lerp(pearl, 0.43 * spot)
      },
      [0.1, 0.47 * i, -0.12],
      m.world.cpu ? 18 : 28
    )
    m.oval(
      c
        .clone()
        .add(vec(0.02, -r * 1.08, 0.007))
        .toArray(),
      [0.032, 0.037, 0.023],
      0x282423,
      [],
      11
    )
  }
  for (const shape of m.shapes.slice(begin)) shape.applyMatrix4(inverse)
}

function blade(m, from, to, width, bend, tint, underside, marking = false) {
  const origin = vec(...from),
    tip = vec(...to),
    axis = tip.clone().sub(origin)
  const broad = vec(0, 0, 1).cross(axis).normalize()
  const turn = broad.clone().cross(axis).normalize()
  const dark = color(underside),
    light = color(tint),
    blue = color(0x61939b)
  const rows = m.world.cpu ? 16 : 25,
    sides = 16
  rings(
    m,
    rows,
    sides,
    (j, a) => {
      const t = j / (rows - 1),
        s = Math.sin(Math.PI * t)
      const rib = width * (0.008 + s ** (marking ? 0.73 : 0.97)) * (1.3 - 0.61 * t)
      return origin
        .clone()
        .addScaledVector(axis, t)
        .addScaledVector(broad, rib * Math.sin(a) + bend * s)
        .addScaledVector(turn, 0.11 * rib * Math.cos(a) + 0.046 * s)
        .toArray()
    },
    (x, y, z, i) => {
      const t = Math.floor(i / sides) / (rows - 1),
        a = ((i % sides) * TAU) / sides
      const spot = Math.exp(-(((t - 0.53) / 0.24) ** 4 + ((Math.sin(a) - 0.04) / 0.66) ** 4))
      return light
        .clone()
        .lerp(dark, 0.14 + 0.25 * (1 - Math.cos(a)) + 0.09 * Math.cos(4 * a))
        .lerp(blue, marking ? spot * (0.53 + 0.24 * Math.cos(a)) : 0)
        .multiplyScalar(0.96 + 0.05 * Math.sin(46 * x + 19 * y) * Math.cos(76 * z + 29 * x))
    }
  )
}

function strawberry(m) {
  const base = vec(-18.46, 4.98, 37.31)
  const tip = vec(-17.55, 3.81, 37.27)
  const axis = tip.clone().sub(base)
  const radial = vec(0, 0, 1)
  const width = radial.clone().cross(axis).normalize()
  const slices = m.world.cpu ? 80 : 144,
    rows = m.world.cpu ? 57 : 94
  const seeds = Array.from({ length: 107 }, (_, i) => [
    (i * 2.399963) % TAU,
    0.07 + (0.87 * (i + 0.5)) / 107,
  ])
  const vermilion = color(0xa32e22),
    sunlight = color(0xd35b38),
    burgundy = color(0x68251d)
  const dent = (t, a) => {
    let near = 1
    for (const [angle, y] of seeds) {
      if (Math.abs(t - y) > 0.06) continue
      const dist = (t - y) ** 2 + (1 - Math.cos(a - angle)) * 0.12
      if (dist < near) near = dist
    }
    return Math.exp(-near / 0.000078)
  }
  const fruitAt = (t, a, recess = 0) => {
    const swell = 0.66 * Math.sin(Math.PI * t ** 1.23) ** 0.58 * (1.14 - 0.46 * t)
    const r = Math.max(
      0.002,
      swell * (1 + 0.051 * Math.sin(3 * a + 2 * t) + 0.025 * Math.cos(7 * a - 3 * t)) - recess
    )
    return base
      .clone()
      .addScaledVector(axis, t)
      .addScaledVector(width, r * Math.cos(a))
      .addScaledVector(radial, 0.74 * r * Math.sin(a))
  }
  rings(
    m,
    rows,
    slices,
    (j, a) => fruitAt(j / (rows - 1), a, 0.014 * dent(j / (rows - 1), a)).toArray(),
    (x, y, z, i) => {
      const t = Math.floor(i / slices) / (rows - 1),
        a = ((i % slices) * TAU) / slices
      const striation = Math.sin(89 * a + 10 * t) * Math.cos(91 * t - 13 * a)
      return vermilion
        .clone()
        .lerp(sunlight, clamp(0.5 - 0.33 * t + 0.2 * Math.sin(a)))
        .lerp(burgundy, clamp(0.13 + 0.21 * t + 0.23 * dent(t, a) - 0.21 * Math.sin(a)))
        .multiplyScalar(0.98 + 0.063 * striation + 0.042 * Math.sin(30 * x + 17 * y + 57 * z))
    }
  )
  for (const [i, [a, t]] of seeds.entries()) {
    const p = fruitAt(t, a, 0.013)
    const tail = fruitAt(t + 0.01, a + 0.004, 0.008)
    m.rod(p.toArray(), tail.toArray(), 0.0058, 0.0032, i % 5 ? 0xe1a479 : 0x8b3928, 7)
  }
  // Thin curved sepals and the much paler lobes around the stalk.
  const hub = base.clone().add(vec(-0.038, 0.028, 0.062))
  for (const [i, end] of [
    [-19.09, 5.12, 37.29],
    [-18.87, 5.47, 37.34],
    [-18.49, 5.6, 37.13],
    [-18.07, 5.26, 37.09],
    [-18.81, 4.25, 37.26],
    [-19.01, 4.54, 37.12],
    [-18.49, 4.71, 36.94],
  ].entries())
    blade(m, hub.toArray(), end, 0.058 + 0.012 * (i % 3), 0.052 - 0.019 * i, 0x647641, 0x33472a)
  for (const [i, [end, w]] of [
    [[-17.87, 5.68, 37.48], 0.14],
    [[-17.32, 5.37, 37.36], 0.115],
    [[-19.36, 4.83, 37.63], 0.121],
    [[-18.97, 4.09, 37.89], 0.121],
    [[-18.22, 5.05, 37.63], 0.064],
    [[-18.47, 4.7, 37.66], 0.063],
  ].entries())
    blade(m, hub.toArray(), end, w, 0.043 - 0.017 * i, 0xe0d9ba, 0xa3a996, i === 0 || i === 2)
  for (const [mid, end] of [
    [
      [-18.33, 5.74, 37.28],
      [-17.74, 6.06, 37.16],
    ],
    [
      [-17.61, 5.67, 37.38],
      [-16.92, 5.96, 37.27],
    ],
    [
      [-18.94, 5.06, 37.23],
      [-19.41, 5.18, 37.04],
    ],
  ])
    m.curl([hub.toArray(), mid, end], [0.012, 0.009, 0.0015], 0xded5aa, 24, 6)

  const root = [-17.34, 4.29, 37.29]
  const hook = [-16.94, 3.38, 37.41]
  const star = [-17.5, 3.03, 37.62]
  for (let i = 0; i < 14; i++) {
    const t = i / 13
    const p = fruitAt(0.21 + 0.37 * t, 0.24 + 0.62 * t)
    m.curl(
      [
        p.toArray(),
        [-17.36 + 0.22 * t, 4.39 - 0.29 * t, 37.64 - 0.12 * t],
        [-17.01 + 0.13 * t, 4.57 - 0.72 * t, 37.62 - 0.18 * t],
        [-16.39 - 0.42 * t, 4.71 - 1.05 * t, 37.39 + 0.24 * t],
      ],
      [0.009, 0.011, 0.007, 0.0017],
      i < 5 ? 0xc1906d : 0x7a3e2d,
      26,
      6
    )
  }
  m.curl(
    [root, [-16.98, 3.83, 37.4], hook, [-17.12, 3.01, 37.57], star],
    [0.075, 0.061, 0.036, 0.025, 0.02],
    0x743728,
    41,
    10
  )
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6 + 0.24,
      len = i % 2 ? 0.28 : 0.22
    blade(
      m,
      star,
      [star[0] + len * Math.cos(a), star[1] + len * Math.sin(a), star[2] + 0.08 + 0.05 * Math.cos(2 * a)],
      0.071,
      0.034,
      i % 2 ? 0x26779d : 0x4b9fba,
      0x234960
    )
  }
  m.oval(star, [0.079, 0.082, 0.058], 0x337c9a, [], 13)
}

export function lawnStrawHat(w, o) {
  const a = o.actor
  const reference = portraitRig(w, a, 0, true)
  const body = { ...reference.actor.body }
  const [free, reach] = body.arms
  const name = 'Луг · фигура с земляникой и тремя ягодами'
  const m = new Model(w, a.u, a.v, name)
  const { origin } = body.face
  portrait(m, origin, 0, [0, 0, 0], { size: 0.127, length: 0.92, wig: 0x8b7853, skin })
  body.face = m.faces[0]
  Object.assign(body.face, {
    voice: ['sigh', 5.9, 0.061, period, 0.94],
    breathPeriod: period,
    breathAt,
  })
  const wrist = vec(...reach.wrist)
  const forward = wrist
    .clone()
    .sub(vec(...reach.elbow))
    .normalize()
  const inward = vec(-1, 0, 0.18)
  const width = vec()
  const bindWrist = wristFrame(new Matrix4(), wrist, forward, inward, width)
  grippingHand(m, bindWrist, reach)
  const inverseWrist = bindWrist.clone().invert()
  const stemBind = vec(-0.004, 0.084, 0.033).applyMatrix4(bindWrist)

  o.position.set(-18.75, 0, 37.53)
  o.rotation.set(0, -1.18, 0, 'YXZ')
  o.scale.setScalar(scale)
  const block = w.blocks?.[a.collider]
  if (block) {
    block[0] = o.position.x
    block[1] = o.position.z
  }
  const { b } = a
  const pelvis = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.138, origin[2] - 0.032]
  const p = vec(),
    inverse = new Matrix4()
  const floor = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const floorUnder = (x, z) => {
    p.set(x, 0, z).applyMatrix4(o.matrixWorld)
    return (floor(p.x, p.z) - o.position.y) / scale
  }
  const { position, joints } = reference.geometry.attributes
  const feet = body.legs.map(() => new Matrix4())
  function fitGround() {
    o.position.y = floor(o.position.x, o.position.z) - 0.035
    o.updateWorldMatrix(true, false)
    inverse.copy(o.matrixWorld).invert()
    for (const [i, { d, ankle, thigh }] of body.legs.entries()) {
      const x = d < 0 ? -0.145 : 0.101
      const z = d < 0 ? -0.108 : 0.124
      const pitch = Math.atan2(floorUnder(x, z - 0.09) - floorUnder(x, z + 0.09), 0.18)
      const roll = Math.atan2(floorUnder(x + 0.05, z) - floorUnder(x - 0.05, z), 0.1)
      const foot = feet[i]
      pivot(
        foot,
        identity,
        ankle,
        pitch,
        d < 0 ? -0.22 : 0.19,
        roll,
        x - ankle[0],
        floorUnder(x, z),
        z - ankle[2]
      )
      let gap = Infinity
      for (let j = 0; j < position.count; j++) {
        if (joints.getX(j) !== thigh + 2 || position.getY(j) > 0.048) continue
        p.fromBufferAttribute(position, j).applyMatrix4(foot).applyMatrix4(o.matrixWorld)
        gap = Math.min(gap, p.y - floor(p.x, p.z))
      }
      foot.elements[13] += (0.002 - gap) / scale
    }
  }

  const wristAt = vec(-19.94, 3.49, 38.27)
  const aerial = vec(-0.49, 0.83, -0.25).normalize()
  const dir = vec(-0.94, -0.27, 0.25)
  dir.addScaledVector(aerial, -dir.dot(aerial)).normalize()
  const palm = vec().crossVectors(aerial, dir).normalize()
  const targetDir = vec(),
    targetPalm = vec()
  const freeHand = new Matrix4()
  const visitorLocal = vec()
  const gaze = vec(-21.17, 3.59, 37.88)

  function pose(actor, t, visitor) {
    const frame = t % period
    const lower = pulse(frame, 3.24, 4.6, 6.46, 7.68)
    const breathing =
      0.43 * Math.sin((3 * TAU * frame) / period) + 0.37 * pulse(frame, 7.9, 8.94, 9.2, 10.4)
    const exhale = pulse(frame, breathAt - 0.29, breathAt, breathAt + 0.34, breathAt + 0.89)
    b[31].elements[7] = breathing
    pivot(b[1], identity, pelvis, -0.046, -0.047, -0.053, 0.003, -0.023, -0.015)
    pivot(b[2], b[1], pelvis, 0.497 + 0.025 * lower, -0.035, 0.069 - 0.014 * lower, 0, 0.006 * breathing)

    const noticed = visitor != null && actor.noticedAt != null ? t - actor.noticedAt : -1
    const eyes = pulse(noticed, 0.035, 0.27, 1.25, 2.03)
    const turn = pulse(noticed, 0.15, 0.56, 1.23, 2.09)
    if (eyes) visitorLocal.copy(visitor).applyMatrix4(inverse).sub(p.fromArray(origin).applyMatrix4(b[2]))
    const yaw = eyes ? clamp(Math.atan2(visitorLocal.x, visitorLocal.z) - 0.118, -0.47, 0.54) : 0
    const pitch = eyes
      ? clamp(-Math.atan2(visitorLocal.y, Math.hypot(visitorLocal.x, visitorLocal.z)) - 0.66, -0.36, 0.24)
      : 0
    pivot(
      b[3],
      b[2],
      neck,
      0.192 + 0.055 * lower + 0.54 * pitch * turn,
      0.116 - 0.129 * lower + 0.55 * yaw * turn,
      0.034 - 0.018 * lower - 0.025 * turn
    )
    const blinkAt = (at) => pulse(frame, at, at + 0.077, at + 0.127, at + 0.264)
    expression(
      b,
      body.face,
      Math.max(blinkAt(1.56), blinkAt(5.77), blinkAt(9.31), 0.74 * blinkAt(9.62), blinkAt(13.48)),
      clamp(-0.17 - 0.31 * lower + 0.72 * yaw * eyes, -1, 1),
      clamp(-0.2 - 0.25 * lower - 0.72 * pitch * eyes, -1, 1),
      0.11 + 0.1 * eyes - 0.08 * exhale,
      -0.055 + 0.06 * lower,
      0.11 + 0.32 * exhale,
      0.13 + 0.12 * lower
    )
    actor.fixation = (0.55 + 0.28 * lower) * (1 - eyes)

    for (const [i, leg] of body.legs.entries()) {
      const { thigh, hip, knee, ankle, d } = leg
      b[thigh + 2].copy(feet[i])
      plant(b, thigh, hip, knee, ankle, b[1], feet[i], [0.12 * d, 0, 1])
    }

    pivot(freeHand, b[1], free.wrist, -0.44, -0.08, 0.18, -0.101, 0.079, 0.303 + 0.016 * lower)
    b[free.id + 2].copy(freeHand)
    plant(b, free.id, free.shoulder, free.elbow, free.wrist, b[2], freeHand, [-0.76, -0.51, -0.35])
    pivot(b[free.finger], freeHand, free.knuckle, 0.055 + 0.073 * exhale)

    const hand = b[reach.id + 2]
    const position = p
      .copy(wristAt)
      .addScaledVector(aerial, 0.008 * lower)
      .applyMatrix4(inverse)
    wristFrame(
      hand,
      position,
      targetDir.copy(dir).transformDirection(inverse),
      targetPalm.copy(palm).transformDirection(inverse),
      width
    ).multiply(inverseWrist)
    plant(b, reach.id, reach.shoulder, reach.elbow, reach.wrist, b[2], hand, [0.89, -0.25, 0.43])
    b[reach.finger].copy(hand)
  }

  fitGround()
  pose(a, 0)
  const ornaments = new Model(w, a.u, a.v, 'Земляника со светлыми долями и синей розеткой')
  strawberry(ornaments)
  for (const shape of ornaments.shapes) shape.translate(-0.23, -0.06, 0.08)
  // The leafy stalk curves in behind the head and rests across the shoulder.
  ornaments.curl(
    [
      [-18.728, 4.948, 37.452],
      [-18.99, 4.64, 37.49],
      [-19.11, 4.38, 37.55],
      [-19.18, 4.15, 37.57],
      [-19.2124, 4.0282, 37.55],
    ],
    [0.048, 0.044, 0.032, 0.026, 0.009],
    0x47502e,
    33,
    9
  )
  const backToBind = new Matrix4().multiplyMatrices(o.matrixWorld, b[2]).invert()
  for (const shape of ornaments.shapes) shape.applyMatrix4(backToBind)
  assign(ornaments, 0, 2)
  m.shapes.push(...ornaments.shapes)
  replacePortrait(w, o, m, body, { reference, arm: reach, margin: 0.5 })
  fairShoulders(o, 7)

  const twigModel = new Model(w, a.u, a.v, 'Синий стебель с тремя тёмными ягодами')
  const exit = [-21.76, 3.87, 41.51]
  backToBind.multiplyMatrices(o.matrixWorld, b[reach.id + 2]).invert()
  const stem = stemBind
    .clone()
    .applyMatrix4(b[reach.id + 2])
    .applyMatrix4(o.matrixWorld)
  branch(twigModel, stem, aerial, exit, backToBind)
  const twig = twigModel.place(1, 0, 0, 0)
  twig.position.set(0, 0, 0)
  twig.matrixAutoUpdate = false
  o.add(twig)
  a.focusTarget = () => gaze
  a.fitGround = fitGround
  a.update = pose
  supportedPose(w, a, () => {})
  const follow = () => {
    twig.matrix.copy(b[reach.id + 2])
    twig.matrixWorldNeedsUpdate = true
    twig.updateWorldMatrix(true, false)
  }
  w.afterHands.push(follow)
  follow()
  return o
}
