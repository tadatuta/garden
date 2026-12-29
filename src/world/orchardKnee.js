import { BufferGeometry, MathUtils, Matrix4, Vector3 } from 'three'
import { color } from '../paint.js'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { fitEggShoulders } from './eggShoulders.js'
import { armRoll } from './fairShoulders.js'
import { terrainY } from './grove.js'
import { palmTarget } from './lawnSupports.js'
import { X, Z, height } from './map.js'
import { portrait } from './portrait.js'
import { portraitRig, replacePortrait } from './portraitBody.js'
import { pivot, pulse } from './rig.js'
import { rings } from './sculpt.js'
import { supportedPose } from './supportedPose.js'

const period = 19
const breathAt = 8.12
const yaw = 1.19
const skin = 0xd9c4a3
const { clamp, lerp, smoothstep } = MathUtils
const local = (x, y, z) => new Vector3(x, y, z).applyAxisAngle(new Vector3(0, 1, 0), -yaw).toArray()
const bell = (x) => Math.exp(-x * x)

// Tiles 139 and 155. The near foot is seen in profile below the suspended hand.
// The other knee, hidden by the fair-haired sitter, takes the weight in the grass.
function sitter(w, o) {
  const a = o.actor
  const reference = portraitRig(w, a, 1, false, 'kneel')
  const body = reference.actor.body
  const m = new Model(w, a.u, a.v, 'У яблони · на колене под веткой')
  portrait(m, body.face.origin, 1, [0.318, 0.276, 0.138], {
    size: 0.134,
    length: 0.69,
    wig: 0x412e20,
    skin,
    sitter: true,
  })
  replacePortrait(w, o, m, body, { reference, skin, margin: 0.45 })
  const { face } = body
  Object.assign(face, { voice: ['sigh', 5.2, 0.049, period, 1.03], breathAt, breathPeriod: period })
  const { position, joints, color: tint } = o.geometry.attributes
  const p = new Vector3()
  const foot = (i) => joints.getX(i) === 21 || joints.getX(i) === 24
  // Each foot ends in five separate nail-bearing digits after the shared skin.
  const toes = new Set()
  for (const id of [21, 24]) {
    let end = joints.count - 1
    while (end >= 0 && joints.getX(end) !== id) end--
    while (end >= 0 && joints.getX(end) === id) toes.add(end--)
  }
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    if (toes.has(i)) {
      position.setY(i, 2 * body.legs[bone === 21 ? 0 : 1].ankle[1] - position.getY(i) + 0.001)
    } else if (foot(i)) {
      const ankle = body.legs[bone === 21 ? 0 : 1].ankle
      const l = ankle[2] - position.getZ(i)
      position.setY(
        i,
        position.getY(i) +
          (bone === 21 ? 0.064 : 0.031) * smoothstep(l, -0.062, 0.032) +
          (bone === 21 ? 0.047 : 0.084) * smoothstep(l, 0.005, 0.152)
      )
    }
    p.fromBufferAttribute(position, i)
    let r = 1,
      g = 1,
      b = 1
    if (bone >= 3 && bone <= 12) {
      p.applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = p
      if (bone === 3 && joints.getY(i) === 2) {
        const stroke = Math.sin(23 * x - 8 * y + 5 * z + 2 * Math.sin(6 * y + 3 * x))
        const ear =
          smoothstep(Math.abs(x), 0.45, 0.68) * bell((z - 0.021) / 0.24) * (1 - smoothstep(y, 0.03, 0.26))
        p.y += 0.215 * ear
        p.z -= 0.118 * ear
        p.x *= 1 - 0.122 * ear
        const glint = 0.79 + 0.41 * smoothstep(y, -0.25, 0.92) + 0.14 * stroke
        r = glint
        g = glint * 1.064
        b = glint * 1.02
      } else {
        const front = smoothstep(z, 0.23, 0.62)
        const cheek = front * bell((Math.abs(x) - 0.39) / 0.19) * bell((y + 0.232) / 0.14)
        const socket = front * bell((Math.abs(x) - 0.27) / 0.15) * bell((y - 0.094) / 0.098)
        const lip = front * bell((y + 0.49) / 0.061) * bell(x / 0.158)
        const nose = front * bell(x / 0.088) * bell((y + 0.18) / 0.16)
        p.x *= 1 - 0.126 * smoothstep(-y, 0.18, 0.93)
        p.z += 0.04 * nose + 0.019 * cheek
        r += 0.092 * cheek + 0.124 * lip - 0.18 * socket + 0.083 * nose
        g += 0.104 * nose - 0.082 * lip - 0.237 * socket
        b -= 0.097 * cheek + 0.132 * lip + 0.19 * socket
      }
      p.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, p.x, p.y, p.z)
    } else {
      const shade = smoothstep(-p.z, 0.026, 0.14)
      const stroke = 0.026 * Math.sin(93 * p.x + 19 * p.y + 6 * p.z + 1.3 * Math.sin(32 * p.y))
      const light = 0.075 * bell((p.x - 0.051) / 0.087) * smoothstep(p.z, 0.055, 0.16)
      r += stroke + light - 0.17 * shade
      g += stroke + light - 0.123 * shade
      b += stroke + light - 0.071 * shade
    }
    tint.setXYZ(i, tint.getX(i) * r, tint.getY(i) * g, tint.getZ(i) * b)
  }
  const indices = o.geometry.index.array
  for (let i = 0; i < indices.length; i += 3)
    if (toes.has(indices[i])) [indices[i + 1], indices[i + 2]] = [indices[i + 2], indices[i + 1]]
  a.b[27].elements.splice(0, 8, 0.14, -0.26, 0.04, 0.18, -0.23, 0.06, 0.16, -0.05)
  a.b[30].fromArray([
    0.11, -0.23, 0.04, 0.19, -0.08, 0.07, 0.17, -0.06, 0.17, -0.04, 0.21, 0.1, 0.18, 0.27, 0.15, 0.07,
  ])
  a.b[31].elements.splice(0, 7, -0.18, -0.13, -0.14, -0.06, 0.12, 0.09, -0.11)
}

function support(w, o) {
  const a = o.actor
  const fixed = a.b.slice(0, 25).map(() => new Matrix4())
  const { position, joints } = o.geometry.attributes
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const p = new Vector3(),
    q = new Vector3()
  const groups = [[], [], []]
  for (let i = 0; i < joints.count; i++) {
    const bone = joints.getX(i)
    if (bone === 21 || bone === 24) groups[(bone - 21) / 3].push(i)
    if (bone === 22 || bone === 23) groups[2].push(i)
  }
  function gap(group) {
    let min = Infinity
    for (const i of groups[group]) {
      p.fromBufferAttribute(position, i)
      q.copy(p).applyMatrix4(fixed[joints.getY(i)])
      p.applyMatrix4(fixed[joints.getX(i)])
        .lerp(q, joints.getZ(i) / 255)
        .applyMatrix4(o.matrixWorld)
      min = Math.min(min, p.y - ground(p.x, p.z))
    }
    return min
  }
  a.fitGround = () => {
    o.position.y = ground(o.position.x, o.position.z)
    for (let pass = 0; pass < 5; pass++) {
      o.updateWorldMatrix(true, false)
      for (const [i, { hip, knee, ankle, thigh }] of a.body.legs.entries()) {
        const foot = fixed[thigh + 2]
        const [x, z] = i ? [0.184, -0.229] : [-0.182, 0.501]
        pivot(
          foot,
          fixed[0],
          ankle,
          i ? -0.676 : -3.086,
          i ? 0.061 : -0.075,
          i ? 0 : -0.111,
          x - ankle[0],
          0,
          z - ankle[2]
        )
        foot.elements[13] += (0.003 - gap(i)) / o.scale.y
        plant(fixed, thigh, hip, knee, ankle, fixed[1], foot, i ? [0.132, 0, 1] : [-0.13, 1, 0.5], true)
      }
      if (pass < 4) o.position.y += 0.003 - gap(2)
    }
  }
  a.fitGround()
  return fixed
}

export function orchardKnee(w, o) {
  sitter(w, o)
  const a = o.actor
  const { b, body } = a
  const { arms, face, pelvis } = body
  o.rotation.set(0, yaw, 0, 'YXZ')
  o.scale.setScalar(1.759)
  o.position.set(X(1285), 0, Z(610))
  const block = w.blocks?.[a.collider]
  if (block) {
    block[0] = o.position.x
    block[1] = o.position.z
    block[2] = 0.145 * o.scale.x
  }
  const fixed = support(w, o)
  const waist = [0, pelvis, 0]
  const [x, y, z] = face.origin
  const neck = [x, y - 0.12, z - 0.028]
  const reach = palmTarget(
    arms[0],
    0.23,
    local(0.079, 1.453, 0.216),
    local(-0.063, 1, 0.05),
    local(0.19, 0, 1)
  )
  const rest = palmTarget(
    arms[1],
    0.23,
    local(0.497, 0.416, 0.145),
    local(-0.14, -1, 0.131),
    local(-0.7, 0, 0.9)
  )
  const poles = [local(-0.55, 0, 0.83), local(1, 0, -0.24)]
  const upper = arms.map((arm, i) => armRoll(arm, i ? 1.49 : 0.935))
  const turns = arms.map(({ elbow, wrist }, i) =>
    armRoll({ shoulder: elbow, elbow: wrist }, i ? -0.69 : -2.51)
  )
  const visitor = new Vector3(),
    inverse = new Matrix4()
  function pose(actor, t, eye) {
    const s = t % period
    const look = pulse(s, 2.24, 2.59, 6.95, 7.51)
    const turn = pulse(s, 2.57, 4.35, 7.21, 8.83)
    const sigh = pulse(s, breathAt - 0.19, breathAt + 0.23, breathAt + 0.64, breathAt + 1.37)
    const lower = pulse(s, 10.21, 12.54, 13.7, 17.36)
    const air = 0.51 * Math.sin((8 * Math.PI * s) / period) + 0.25 * turn - 0.44 * sigh
    b[31].elements[7] = air
    b[1].copy(fixed[1])
    for (let i = 19; i <= 24; i++) b[i].copy(fixed[i])
    pivot(
      b[2],
      b[1],
      waist,
      0.019 + 0.032 * lower - 0.013 * air,
      0.15 - yaw - 0.043 * turn,
      -0.684 + 0.049 * turn - 0.026 * lower
    )
    b[15].copy(reach)
    b[15].elements[13] -= 0.081 * lower
    b[18].copy(rest)
    b[18].elements[13] += 0.053 * turn + 0.006 * air
    for (const [i, { id, shoulder, elbow, wrist, finger, knuckle }] of arms.entries()) {
      plant(b, id, shoulder, elbow, wrist, b[2], b[id + 2], poles[i], true)
      b[id].multiply(upper[i])
      b[id + 1].multiply(turns[i])
      pivot(b[finger], b[id + 2], knuckle, 0, i ? 0.065 * turn : 0.118 * lower)
    }
    const elapsed = eye ? t - (actor.noticedAt ?? -20) : -1
    const glance = pulse(elapsed, 0.04, 0.29, 0.98, 1.73)
    const follow = pulse(elapsed, 0.21, 0.67, 1.24, 2.13)
    const angle = -1.218 * turn,
      pitch = -0.607 * turn + 0.013 * air + 0.08 * lower
    const roll = 0.116 * turn
    pivot(b[3], b[2], neck, pitch, angle, roll)
    let across = 0,
      above = 0
    if (glance || follow) {
      inverse.copy(o.matrixWorld).multiply(b[3]).multiply(face.frame).invert()
      visitor.copy(eye).applyMatrix4(inverse)
      across = clamp(Math.atan2(visitor.x, visitor.z), -0.9, 0.83)
      above = clamp(Math.atan2(visitor.y, Math.hypot(visitor.x, visitor.z)), -0.71, 0.78)
      pivot(b[3], b[2], neck, pitch - 0.23 * follow * above, angle + 0.36 * follow * across, roll)
    }
    const blink = (at) => pulse(s, at, at + 0.079, at + 0.127, at + 0.29)
    expression(
      b,
      face,
      Math.max(blink(2.39), blink(7.21), blink(12.15), blink(16.27)),
      lerp(0.1 - 1.04 * look, across, glance),
      lerp(-0.51 + 1.24 * look - 0.39 * turn, above, glance),
      0.091 + 0.24 * turn,
      0.117 + 0.1 * turn,
      0.13 + 0.31 * sigh + 0.041 * air,
      0.5 - 0.34 * turn - 0.21 * glance
    )
  }
  a.update = pose
  pose(a, 0)
  const { joints, normal } = o.geometry.attributes
  const initial = normal.array.slice()
  fitEggShoulders(o, w.cpu ? 16 : 26, arms[0])
  for (let i = 0; i < joints.count; i++)
    if (joints.getX(i) >= 3 && joints.getX(i) <= 12)
      normal.setXYZ(i, initial[3 * i], initial[3 * i + 1], initial[3 * i + 2])
  blendWrists(o)
  fairLegs(o, w.cpu ? 9 : 14)
  a.fitGround()
  pose(a, 0)
  twig(w, o)
  supportedPose(w, a, () => {})
  return o
}

// Keep the rings continuous where the forward ankle folds and where the
// lifted thigh meets the pelvis. Work in the planted pose before skinning.
function fairLegs(o, passes) {
  const {
    geometry,
    actor: { b, body },
  } = o
  const { joints, position, normal } = geometry.attributes
  const surface = new BufferGeometry().setIndex(geometry.index).setAttribute('position', position.clone())
  const posed = surface.attributes.position
  const p = new Vector3(),
    mix = new Matrix4()
  const hip = new Vector3(...body.legs[0].hip)
  const ankles = body.legs.map((leg) => new Vector3(...leg.ankle))
  const patch = new Map()
  for (let i = 0; i < position.count; i++) {
    const j = joints.getX(i)
    if (j > 2 && (j < 19 || j > 24)) continue
    const w = joints.getZ(i) / 255
    const a = b[j].elements,
      c = b[joints.getY(i)].elements
    for (let k = 0; k < 16; k++) mix.elements[k] = lerp(a[k], c[k], w)
    p.fromBufferAttribute(position, i)
    let weight = 0
    if (j === 19 || j === 1) {
      weight = 0.49 * (1 - smoothstep(p.distanceTo(hip), 0.111, 0.217))
    } else if (j === 20 || j === 21 || j === 23 || j === 24) {
      weight = 0.68 * (1 - smoothstep(p.distanceTo(ankles[j >= 23 ? 1 : 0]), 0.056, 0.125))
    }
    p.applyMatrix4(mix)
    posed.setXYZ(i, p.x, p.y, p.z)
    if (weight)
      patch.set(i, { inv: mix.clone().invert(), weight, neighbors: new Set(), next: new Vector3() })
  }
  const ids = geometry.index.array
  for (let k = 0; k < ids.length; k += 3)
    for (let j = 0; j < 3; j++) {
      patch
        .get(ids[k + j])
        ?.neighbors.add(ids[k + ((j + 1) % 3)])
        .add(ids[k + ((j + 2) % 3)])
    }
  for (let k = 0; k < passes; k++) {
    for (const [i, { neighbors, weight, next }] of patch) {
      next.set(0, 0, 0)
      for (const j of neighbors) next.add(p.fromBufferAttribute(posed, j))
      next.divideScalar(neighbors.size).lerp(p.fromBufferAttribute(posed, i), 1 - weight)
    }
    for (const [i, { next }] of patch) posed.setXYZ(i, next.x, next.y, next.z)
  }
  surface.computeVertexNormals()
  for (const [i, { inv }] of patch) {
    p.fromBufferAttribute(posed, i).applyMatrix4(inv)
    position.setXYZ(i, p.x, p.y, p.z)
    p.fromBufferAttribute(surface.attributes.normal, i).transformDirection(inv)
    normal.setXYZ(i, p.x, p.y, p.z)
  }
}

// The stalk remains on the tree when the fingers drop. Set its height from
// the longest pad in the painted pose, once for each level of detail.
function twig(w, o) {
  const { b } = o.actor
  const { position, joints } = o.geometry.attributes
  const p = new Vector3()
  const tip = new Vector3(0, -Infinity, 0)
  for (let i = 0; i < position.count; i++)
    if (joints.getX(i) === 15) {
      p.fromBufferAttribute(position, i).applyMatrix4(b[15]).applyMatrix4(o.matrixWorld)
      if (p.y > tip.y) tip.copy(p)
    }
  const radius = 0.07
  const centre = tip.clone()
  centre.y += 0.946 * radius
  const m = new Model(w, 1285, 610, 'Яблоко на тонкой ветке')
  const rows = w.cpu ? 17 : 27
  const dark = color(0x732312),
    red = color(0xb64420),
    gold = color(0xf8dc9f)
  rings(
    m,
    rows,
    w.cpu ? 24 : 36,
    (i, a) => {
      const theta = (Math.PI * i) / (rows - 1),
        h = -Math.cos(theta)
      const r = radius * Math.sin(theta) * (1 + 0.043 * h + 0.026 * Math.cos(5 * a + 0.78 * h))
      return [
        r * Math.cos(a),
        radius * (h + 0.059 * Math.max(-h, 0) ** 12 - 0.143 * Math.max(h, 0) ** 16),
        -r * Math.sin(a),
      ]
    },
    (x, y, z) => {
      const u = x / radius,
        v = y / radius,
        f = z / radius
      const stroke = Math.sin(Math.atan2(u, f) * 21 + v * 2)
      const gleam =
        bell((v - 0.37) / 0.22) * bell((u + 0.41) / 0.105) +
        0.44 * bell((v - 0.4) / 0.28) * bell((u + 0.59) / 0.056)
      return dark
        .clone()
        .lerp(red, clamp(0.53 + 0.19 * f + 0.31 * v + 0.088 * stroke, 0, 1))
        .lerp(gold, 0.86 * gleam * smoothstep(f, 0.14, 0.55))
    }
  )
  const join = new Vector3(31.34, 3.67, 2.6).sub(centre)
  m.curl(
    [
      [0, 0.052, 0],
      [-0.004, 0.084, -0.007],
      [0.018, 0.118, -0.016],
    ],
    [0.004, 0.0047, 0.0043],
    0x564323,
    9,
    8
  )
  m.curl(
    [
      [-0.093, 0.181, -0.015],
      [-0.023, 0.147, -0.012],
      [0.017, 0.118, -0.016],
      [0.148, 0.145, -0.061],
      [0.304, 0.194, -0.139],
      join.toArray(),
    ],
    [0.0015, 0.004, 0.009, 0.011, 0.014, 0.017],
    0x382f19,
    22,
    10
  )
  m.place(1, 0, 0, centre.y).position.copy(centre)
}

// The open palm overlaps the end of the forearm. Align both surfaces to
// the same rounded section at the wrist, fading into the thenar fold.
function blendWrists(o) {
  const {
    geometry,
    actor: { b, body },
  } = o
  const { position, joints, normal, color: tint } = geometry.attributes
  const p = new Vector3(),
    n = new Vector3(),
    mix = new Matrix4()
  const tone = color(skin)
  for (const { id, elbow, wrist, knuckle } of body.arms) {
    const base = new Vector3(...wrist).applyMatrix4(b[id + 2])
    const axis = base
      .clone()
      .sub(new Vector3(...elbow).applyMatrix4(b[id + 1]))
      .normalize()
    axis
      .add(
        new Vector3(...knuckle)
          .applyMatrix4(b[id + 2])
          .sub(base)
          .normalize()
      )
      .normalize()
    for (let i = 0; i < position.count; i++) {
      const j = joints.getX(i)
      if (j !== id + 1 && j !== id + 2) continue
      p.fromBufferAttribute(position, i)
      const first = b[j].elements,
        second = b[joints.getY(i)].elements,
        w = joints.getZ(i) / 255
      for (let k = 0; k < 16; k++) mix.elements[k] = lerp(first[k], second[k], w)
      p.applyMatrix4(mix).sub(base)
      const distance = p.length()
      if (distance > 0.072) continue
      const blend = 1 - smoothstep(distance, 0.028, 0.072)
      p.addScaledVector(axis, -p.dot(axis)).normalize().transformDirection(mix.invert())
      n.fromBufferAttribute(normal, i).lerp(p, blend).normalize()
      normal.setXYZ(i, n.x, n.y, n.z)
      tint.setXYZ(
        i,
        lerp(tint.getX(i), tone.r * 0.973, blend),
        lerp(tint.getY(i), tone.g * 0.942, blend),
        lerp(tint.getZ(i), tone.b * 0.915, blend)
      )
    }
  }
}
