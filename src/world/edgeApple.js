import { casting } from './cast.js'
import { nativePalm } from './nativeHand.js'
import { Matrix4, Ray, Vector3 } from 'three'
import { clamp, color, TAU } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { digit } from './extremities.js'
import { terrainY } from './grove.js'
import { palmTarget } from './lawnSupports.js'
import { height } from './map.js'
import { portrait } from './portrait.js'
import { portraitRig, replacePortrait } from './portraitBody.js'
import { assign, pivot, pulse } from './rig.js'
import { rings, sweep } from './sculpt.js'
import { supportedPose } from './supportedPose.js'

const skin = 0x302820
const period = 17.26
const breathAt = 7.64
const rest = new Matrix4()
const vector = (x, y, z) => new Vector3(x, y, z)

function fruit(m, centre, size, shade) {
  const rows = m.world.cpu ? 21 : 35
  const base = color(shade)
  const russet = color(0x632219)
  const ochre = color(0xdf8b51)
  const [cx, cy, cz] = centre
  rings(
    m,
    rows,
    m.world.cpu ? 24 : 36,
    (j, a) => {
      const lat = (Math.PI * j) / (rows - 1)
      const y = -Math.cos(lat)
      const lobe = 0.033 * Math.cos(5 * a + 0.7) * (0.43 + 0.57 * Math.abs(y))
      const r = Math.sin(lat) * (1 + 0.055 * y + lobe)
      return [
        cx + size[0] * (r * Math.cos(a) + y * 0.046),
        cy + size[1] * (y - 0.092 * Math.max(0, y) ** 13 + 0.043 * Math.max(0, -y) ** 14),
        cz - size[2] * r * Math.sin(a),
      ]
    },
    (x, y, z) => {
      const u = (x - cx) / size[0]
      const v = (y - cy) / size[1]
      const s = (z - cz) / size[2]
      const gloss = Math.exp(
        -(((u + 0.37) / 0.17) ** 2 + ((v - 0.51) / 0.28) ** 2 + ((s - 0.73) / 0.38) ** 2)
      )
      const strokes = Math.sin(x * 306 + y * 95 + z * 42) * Math.sin(y * 218 - z * 164)
      return base
        .clone()
        .lerp(russet, clamp(0.29 - 0.23 * v - 0.17 * s + 0.027 * strokes))
        .lerp(ochre, 0.55 * gloss + 0.027 * Math.max(0, -u + v))
    }
  )
  m.curl(
    [
      [cx + 0.002, cy + size[1] * 0.88, cz],
      [cx + 0.004, cy + size[1] * 1.02, cz - 0.001],
      [cx + 0.011, cy + size[1] * 1.12, cz - 0.007],
    ],
    [0.0038, 0.0031, 0.0016],
    0x654a2d,
    10,
    7
  )
}

function leaf(m, from, to, width, tone) {
  const root = new Vector3(...from)
  const end = new Vector3(...to)
  const axis = end.clone().sub(root)
  const across = vector(axis.y, -axis.x, 0).normalize()
  const number = m.world.cpu ? 7 : 10
  const dark = color(tone)
  const light = dark.clone().lerp(color(0xc7aa5b), 0.55)
  rings(
    m,
    number,
    8,
    (i, a) => {
      const t = i / (number - 1)
      const belly = Math.sin(Math.PI * t) ** 0.8
      const p = root
        .clone()
        .lerp(end, t)
        .addScaledVector(across, width * belly * Math.cos(a))
      p.z += belly * (-width * 0.27 * Math.sin(a) + 0.27 * width)
      return p.toArray()
    },
    (x, y, z, i) => dark.clone().lerp(light, 0.17 + 0.5 * Math.max(0, Math.sin(((i % 8) * TAU) / 8)))
  )
  const mid = root.clone().lerp(end, 0.55)
  mid.z += width * 0.56
  m.curl([from, mid.toArray(), to], [width * 0.07, width * 0.045, 0.00045], 0x817c42, 8, 5)
}

function crown(m, centre) {
  const first = m.shapes.length
  const at = (x, y, z) => [centre[0] + x, centre[1] + y, centre[2] + z]
  fruit(m, at(0.008, 0.089, 0), [0.099, 0.094, 0.096], 0xac4121)
  const stalk = [
    at(0.085, -0.161, 0.034),
    at(0.096, -0.097, 0.052),
    at(0.1, -0.034, 0.074),
    at(0.102, 0.032, 0.078),
    at(0.085, 0.103, 0.088),
    at(0.073, 0.172, 0.074),
    at(0.059, 0.213, 0.05),
    at(0.037, 0.24, 0.019),
  ]
  const reed = m.curl(
    stalk,
    [0.0019, 0.0031, 0.0041, 0.004, 0.0043, 0.0038, 0.0032, 0.0014],
    0x647040,
    m.world.cpu ? 22 : 36,
    8
  )
  const tint = reed.attributes.color
  for (let i = 0; i < tint.count; i++) {
    const tone = color(0x43512b).lerp(color(0xaca05c), 0.13 + 0.59 * Math.max(0, Math.sin((i * TAU) / 8)))
    tint.setXYZ(i, tone.r, tone.g, tone.b)
  }
  m.curl(
    [at(0.09, 0.098, 0.086), at(0.08, 0.065, 0.094), at(0.061, 0.052, 0.095)],
    [0.003, 0.0025, 0.001],
    0x8d8a50,
    11,
    7
  )
  m.curl(
    [
      at(-0.091, 0.046, 0.026),
      at(-0.081, 0.01, 0.038),
      at(-0.069, -0.017, 0.044),
      at(-0.04, -0.035, 0.043),
    ],
    [0.0012, 0.0021, 0.0023, 0.001],
    0x707841,
    12,
    6
  )
  for (const [x, y, z, u, v, w, width, tone] of [
    [0.096, -0.066, 0.061, 0.048, -0.037, 0.085, 0.013, 0x777a3a],
    [0.096, -0.073, 0.059, 0.063, -0.11, 0.094, 0.012, 0x77753d],
    [0.094, -0.084, 0.061, 0.12, -0.046, 0.079, 0.011, 0x676f37],
    [0.093, -0.099, 0.055, 0.124, -0.124, 0.069, 0.011, 0x596633],
    [0.093, -0.113, 0.049, 0.071, -0.146, 0.09, 0.009, 0x797840],
    [-0.069, -0.006, 0.044, -0.116, -0.028, 0.048, 0.014, 0x68753d],
    [-0.077, 0.015, 0.016, -0.107, 0.054, 0.032, 0.011, 0x63703b],
  ])
    leaf(m, at(x, y, z), at(u, v, w), width, tone)
  assign(m, first, 0)
}

function hipFlower(m, reference, joint) {
  const first = m.shapes.length
  const {
    index,
    attributes: { position, joints },
  } = reference.geometry
  const side = []
  for (let i = 0; i < index.count; i += 3) {
    const triangle = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
    if (
      !triangle.some(
        (j) => joints.getX(j) === joint && position.getY(j) > 0.57 && position.getY(j) < 0.84
      )
    )
      continue
    side.push(triangle.map((j) => vector().fromBufferAttribute(position, j)))
  }
  // Wind the stem around the actual thigh section. At the front the
  // loop sags, leaving overlapping shoots just above the blue flower.
  const ray = new Ray()
  const hit = vector()
  const surface = (angle, y, clearance = 0.0038) => {
    ray.origin.set(0.133, y, 0.026)
    ray.direction.set(Math.sin(angle), 0, Math.cos(angle))
    let radius = 0.035
    for (const [a, b, c] of side)
      if (ray.intersectTriangle(a, b, c, false, hit))
        radius = Math.max(radius, hit.distanceTo(ray.origin))
    return ray.at(radius + clearance, vector())
  }
  const level = (angle) => 0.72 + (0.043 * (1 - Math.cos(angle + 0.36))) / 2
  const vine = Array.from({ length: 33 }, (_, i) => {
    const a = -1.29 + (i * (TAU + 0.33)) / 32
    return surface(a, level(a) + 0.033 * Math.max(0, 1 - i * 0.22)).toArray()
  })
  m.curl(vine, [0.0014, 0.0029, 0.003, 0.0024, 0.0021, 0.0012], 0x8d7e48, m.world.cpu ? 34 : 46, 8)
  for (const [angle, lift, swing, width, tone] of [
    [-0.87, 0.027, -0.23, 0.009, 0x707637],
    [-0.67, 0.05, -0.095, 0.009, 0x827f3f],
    [-0.54, 0.049, 0.17, 0.01, 0x858544],
    [-0.31, 0.045, 0.33, 0.009, 0x6e7942],
    [0.12, 0.032, 0.28, 0.009, 0x79793f],
    [0.67, 0.039, 0.25, 0.009, 0x847e43],
    [1.19, 0.025, 0.32, 0.0075, 0x6b773c],
    [1.26, -0.023, 0.34, 0.007, 0x68703a],
  ]) {
    const y = level(angle)
    leaf(m, surface(angle, y).toArray(), surface(angle + swing, y + lift, 0.017).toArray(), width, tone)
  }
  const front = 0.49
  const flower = surface(front, 0.675, 0.02).toArray()
  m.curl(
    [
      surface(front + 0.18, level(front + 0.18)).toArray(),
      surface(front + 0.1, 0.698, 0.012).toArray(),
      flower,
    ],
    [0.003, 0.0026, 0.0018],
    0x7a7946,
    11,
    7
  )
  for (const [i, shade] of [0x487c87, 0x697c7f, 0x788580, 0x35666e, 0xa29a86].entries()) {
    const a = (i * TAU) / 5 - 0.05
    const s = Math.sin(a),
      c = Math.cos(a)
    const length = [0.034, 0.026, 0.023, 0.028, 0.033][i]
    const wide = [0.015, 0.013, 0.012, 0.014, 0.015][i]
    const petal = m.oval(
      [flower[0] + s * length * 0.67, flower[1] + c * length * 0.67, flower[2] + 0.001],
      [wide, length * 0.75, 0.0058],
      shade,
      [0.24 * c, -0.22 * s, -a],
      m.world.cpu ? 8 : 13
    )
    const { position, color: tint } = petal.attributes
    for (let j = 0; j < position.count; j++) {
      const q = ((position.getX(j) - flower[0]) * s + (position.getY(j) - flower[1]) * c) / length
      const dye = color(0x293f3d)
        .lerp(color(shade), clamp(0.39 + 0.59 * q))
        .lerp(color(0xaec4b7), clamp((q - 0.79) * 0.5))
      tint.setXYZ(j, dye.r, dye.g, dye.b)
    }
  }
  m.oval(flower, [0.009, 0.008, 0.006], 0x8c8854, [], 10)
  assign(m, first, joint)
}

function holdingHand(m, arm) {
  const first = m.shapes.length
  const wrist = new Vector3(...arm.wrist)
  const along = wrist
    .clone()
    .sub(new Vector3(...arm.elbow))
    .normalize()
  const inside = vector(-1, 0, 0.18)
    .addScaledVector(along, -vector(-1, 0, 0.18).dot(along))
    .normalize()
  const side = vector().crossVectors(along, inside).normalize()
  const frame = new Matrix4().makeBasis(side, along, inside).setPosition(wrist)
  const knuckle = vector(0, 0.073, 0.006).applyMatrix4(frame)
  arm.knuckle = knuckle.toArray()
  const palm = color(skin)
  const warm = color(0x584033)
  sweep(
    m,
    [
      [0, -0.021, 0, 0.022, 0.017],
      [0, 0.001, 0, 0.025, 0.021],
      [0.002, 0.024, 0.001, 0.029, 0.021],
      [0.002, 0.048, 0.005, 0.036, 0.019],
      [0.002, 0.071, 0.008, 0.038, 0.015],
      [0, 0.088, 0.012, 0.033, 0.011],
      [0, 0.096, 0.013, 0.022, 0.008],
    ],
    (x, y, z) => palm.clone().lerp(warm, clamp(0.12 + 9 * z)),
    16,
    [0, 0, -1]
  )
  nativePalm(m.shapes[first], casting(m), 16, arm.d)
  const fingers = [
    [
      [-0.027, 0.078, 0.01],
      [-0.041, 0.117, 0.017],
      [-0.045, 0.14, 0.034],
      [-0.036, 0.151, 0.052],
    ],
    [
      [-0.008, 0.082, 0.01],
      [-0.022, 0.129, 0.011],
      [-0.023, 0.157, 0.034],
      [-0.019, 0.156, 0.058],
    ],
    [
      [0.011, 0.085, 0.01],
      [0.01, 0.133, 0.012],
      [0.018, 0.157, 0.034],
      [0.016, 0.158, 0.053],
    ],
    [
      [0.028, 0.078, 0.01],
      [0.039, 0.117, 0.017],
      [0.035, 0.145, 0.027],
      [0.039, 0.142, 0.04],
    ],
    [
      [-0.017, 0.028, 0.005],
      [-0.049, 0.041, 0.034],
      [-0.054, 0.06, 0.058],
      [-0.051, 0.076, 0.071],
    ],
  ]
  for (const [i, points] of fingers.entries()) {
    digit(
      m,
      (t) =>
        points[0].map((_, j) => {
          const u = 1 - t
          return (
            u ** 3 * points[0][j] +
            3 * u * u * t * points[1][j] +
            3 * u * t * t * points[2][j] +
            t ** 3 * points[3][j]
          )
        }),
      [0.0108, 0.011, 0.0103, 0.0093, 0.014][i],
      skin,
      i === 4 ? [-1, 0, 0] : [0, 0, -1],
      0.86,
      1,
      i === 4 ? 0 : i + 1
    )
  }
  for (const g of m.shapes.slice(first)) g.applyMatrix4(frame)
  assign(m, first, arm.id + 2)
  const startFruit = m.shapes.length
  const held = [0, 0.103, 0.073]
  fruit(m, held, [0.056, 0.059, 0.053], 0xab4222)
  const tilt = pivot(new Matrix4(), frame, held, 2.15)
  for (const g of m.shapes.slice(startFruit)) g.applyMatrix4(tilt)
  assign(m, startFruit, arm.finger)
  return frame.invert()
}

export function edgeApple(w, o) {
  const a = o.actor
  const { b } = a
  const reference = portraitRig(w, a, 3, true)
  const body = {
    ...reference.actor.body,
    arms: reference.actor.body.arms.map((arm) => ({ ...arm })),
  }
  const [crossing, carrying] = body.arms
  const { origin } = body.face
  const m = new Model(w, a.u, a.v, 'У края сада · фигура с красным плодом на голове')
  portrait(m, origin, 3, [0, 0, 0], {
    skin,
    size: 0.127,
    wig: 0x24231d,
    length: 0.72,
    sitter: true,
  })
  const face = m.faces[0]
  Object.assign(face, {
    voice: ['sigh', 5.7, 0.057, period, 0.93],
    breathPeriod: period,
    breathAt,
  })
  const crownTop = m.shapes.reduce((top, shape) => {
    shape.computeBoundingBox()
    return Math.max(top, shape.boundingBox.max.y)
  }, origin[1])
  crown(m, [origin[0] + 0.001, crownTop - 0.004, origin[2] - 0.023])
  // The depth of the smaller fruit is obscured by the hip on the panel.
  const handInverse = holdingHand(m, carrying)
  hipFlower(m, reference, 22)
  replacePortrait(w, o, m, body, {
    reference,
    arm: carrying,
    skin,
    margin: 0.37,
  })
  o.position.set(-29.55, 0, 42.74)
  o.rotation.set(0, -0.22, 0)
  o.scale.setScalar(2.56)
  const floor = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const soles = [[], []]
  const { position, joints } = o.geometry.attributes
  for (let i = 0; i < position.count; i++) {
    if (joints.getX(i) === 21) soles[0].push(i)
    else if (joints.getX(i) === 24) soles[1].push(i)
  }
  const point = vector()
  const feet = [new Matrix4(), new Matrix4()]
  const placements = [
    {
      x: -0.141,
      z: -0.116,
      pitch: 0.009,
      yaw: -0.74,
      roll: -0.01,
      pole: [-0.11, 0, 1],
    },
    {
      x: 0.068,
      z: 0.174,
      pitch: 0.082,
      yaw: 0.13,
      roll: 0.022,
      pole: [0.09, 0, 1],
    },
  ]
  function fitGround() {
    const { x, z } = o.position
    o.position.y = floor(x, z) + 0.052
    o.updateWorldMatrix(true, false)
    for (const [i, { ankle }] of body.legs.entries()) {
      const { x, z, pitch, yaw, roll } = placements[i]
      const matrix = feet[i]
      pivot(matrix, rest, ankle, pitch, yaw, roll, x - ankle[0], 0, z - ankle[2])
      let gap = Infinity
      for (const k of soles[i]) {
        point.fromBufferAttribute(position, k).applyMatrix4(matrix).applyMatrix4(o.matrixWorld)
        gap = Math.min(gap, point.y - floor(point.x, point.z))
      }
      matrix.elements[13] += (0.0035 - gap) / o.scale.y
    }
    const block = w.blocks?.[a.collider]
    if (block) {
      point.set(-0.05, 0, 0.084).applyMatrix4(o.matrixWorld)
      block[0] = point.x
      block[1] = point.z
      block[2] = 0.35
    }
  }
  a.fitGround = fitGround
  fitGround()
  const pelvis = [body.hips, body.pelvis, 0]
  const neck = [origin[0], origin[1] - 0.137, origin[2] - 0.031]
  const inverse = new Matrix4()
  const visitor = vector()
  const attention = vector()
  const toward = new Matrix4()
  const along = vector(0.4, -0.83, -0.36).normalize()
  const palm = vector(0.56, 0.78, 0.11)
  palm.addScaledVector(along, -palm.dot(along)).normalize()
  const wide = vector().crossVectors(along, palm).normalize()
  const carryPose = new Matrix4()
    .makeBasis(wide, along, palm)
    .setPosition(0.23, 0.97, -0.108)
    .multiply(handInverse)
  const crossPose = palmTarget(
    crossing,
    -0.07,
    [0.018, 1.065, 0.205],
    [0.68, -0.72, 0.07],
    [0, -0.14, -1]
  )
  a.focusTarget = (out = vector()) => out.set(-31.33, o.position.y + 4.88, 43.36)
  function pose(actor, t, eye) {
    const frame = ((t % period) + period) % period
    const gather = pulse(frame, 2.08, 3.44, 4.98, 6.27)
    const incline = pulse(frame, 2.44, 3.83, 5.12, 6.56)
    const inhale = pulse(frame, 6.12, 7.31, breathAt - 0.19, 8.19)
    const exhale = pulse(frame, breathAt - 0.29, breathAt + 0.15, 8.21, 8.94)
    const settle = pulse(frame, 10.38, 11.88, 12.75, 14.31)
    const breath = 0.27 * Math.sin((frame * 3 * TAU) / period) + 0.32 * inhale - 0.24 * exhale
    b[31].elements[7] = breath
    pivot(
      b[1],
      rest,
      pelvis,
      -0.007 + 0.012 * settle,
      -0.042 + 0.02 * incline,
      -0.036,
      0.022 - 0.019 * settle,
      -0.008 - 0.014 * settle,
      -0.012 + 0.009 * settle
    )
    for (const [i, { hip, knee, ankle, thigh }] of body.legs.entries()) {
      b[thigh + 2].copy(feet[i])
      plant(b, thigh, hip, knee, ankle, b[1], feet[i], placements[i].pole)
    }
    pivot(
      b[2],
      b[1],
      pelvis,
      -0.031 - 0.02 * incline - 0.007 * breath,
      0.028 - 0.049 * incline,
      -0.079 + 0.018 * settle,
      0,
      0.0042 * breath
    )
    const noticing = eye && actor.noticedAt != null ? t - actor.noticedAt : -1
    const eyes = pulse(noticing, 0.025, 0.16, 1.29, 1.91)
    const turn = pulse(noticing, 0.19, 0.57, 1.36, 2.04)
    inverse.multiplyMatrices(o.matrixWorld, b[2]).invert()
    actor.focusTarget(attention).applyMatrix4(inverse).sub(point.fromArray(origin))
    const aimYaw = Math.atan2(attention.x, attention.z)
    const aimPitch = -Math.atan2(attention.y, Math.hypot(attention.x, attention.z))
    let glanceYaw = 0
    let glancePitch = 0
    if (eyes || turn) {
      visitor.copy(eye).applyMatrix4(inverse).sub(point.fromArray(origin))
      glanceYaw = clamp(Math.atan2(visitor.x, visitor.z) + 0.71, -0.21, 1.08)
      glancePitch = clamp(-Math.atan2(visitor.y, Math.hypot(visitor.x, visitor.z)) + 0.13, -0.31, 0.41)
    }
    const yaw = -0.71 - 0.103 * incline + 0.61 * turn * glanceYaw
    const pitch = -0.13 - 0.042 * incline + 0.019 * exhale + 0.68 * turn * glancePitch
    pivot(b[3], b[2], neck, pitch, yaw, 0.132 - 0.033 * incline - 0.053 * turn)
    // Slot zero follows the skull for the fruit and stem without the
    // individualized shapes applied to the face and hair.
    b[0].copy(b[3])
    const blink = (at) => pulse(frame, at, at + 0.076, at + 0.128, at + 0.238)
    expression(
      b,
      face,
      Math.max(blink(0.97), blink(5.74), blink(7.94), blink(12.18), blink(15.85)),
      clamp(1.68 * (aimYaw - yaw + eyes * glanceYaw) - 0.24 * gather, -1, 1),
      clamp(-1.64 * (aimPitch - pitch + eyes * glancePitch) + 0.15 * gather, -1, 1),
      0.18 + 0.23 * gather + 0.12 * eyes,
      0.07 + 0.16 * incline,
      0.31 + 0.51 * exhale,
      0.07 + 0.087 * gather,
      -0.11 + 0.16 * gather
    )
    actor.fixation = (0.48 + 0.36 * gather) * (1 - eyes)
    b[15].multiplyMatrices(b[2], crossPose)
    b[15].elements[12] += 0.012 * settle - 0.015 * incline
    b[15].elements[13] += 0.016 * incline + 0.006 * inhale
    b[15].elements[14] += 0.011 * settle
    plant(
      b,
      crossing.id,
      crossing.shoulder,
      crossing.elbow,
      crossing.wrist,
      b[2],
      b[15],
      [-0.72, -0.72, 0.63]
    )
    pivot(
      b[25],
      b[15],
      crossing.knuckle,
      0.045 * settle + 0.024 * exhale,
      0.025 * incline,
      -0.05 * incline
    )
    pivot(toward, carryPose, carrying.wrist, -0.058 * settle, -0.048 * settle, 0.037 * settle)
    toward.elements[12] += 0.015 * settle
    toward.elements[13] += 0.012 * settle
    toward.elements[14] -= 0.014 * settle
    b[18].multiplyMatrices(b[1], toward)
    plant(
      b,
      carrying.id,
      carrying.shoulder,
      carrying.elbow,
      carrying.wrist,
      b[2],
      b[18],
      [0.75, -0.17, -0.5]
    )
    b[26].copy(b[18])
  }
  a.update = pose
  pose(a, 0)
  supportedPose(w, a, () => {})
  return o
}
