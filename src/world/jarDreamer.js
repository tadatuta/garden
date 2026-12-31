import { MathUtils, Matrix4, Vector3 } from 'three'
import { expression, plant } from './acting.js'
import { Model } from './art.js'
import { fitEggShoulders } from './eggShoulders.js'
import { terrainY } from './grove.js'
import { palmTarget } from './lawnSupports.js'
import { height } from './map.js'
import { portrait } from './portrait.js'
import { replacePortrait } from './portraitBody.js'
import { pivot, pulse } from './rig.js'
import { supportedPose } from './supportedPose.js'

const period = 23
const breathAt = 8.65
const yaw = -1.94
const skin = 0xdcc5a7
const { clamp, lerp, smoothstep } = MathUtils
const bell = (x) => Math.exp(-x * x)
const local = (x, y, z) => new Vector3(x, y, z).applyAxisAngle(new Vector3(0, 1, 0), -yaw).toArray()

// Tile 186. Pale parting over the brow, cool closed lids and the short
// stroke of light along the nose. The dark hair continues behind the neck.
function paint(w, o) {
  const a = o.actor
  const body = { ...a.body }
  const m = new Model(w, a.u, a.v, 'Розовый сосуд · лицо с закрытыми глазами')
  portrait(m, body.face.origin, 2, [-0.237, 0.757, -0.195], {
    size: 0.139,
    length: 1.74,
    wig: 0x65482d,
    skin,
    sitter: true,
  })
  replacePortrait(w, o, m, body, { skin })
  const face = body.face
  Object.assign(face, { voice: ['sigh', 5.1, 0.043, period, 1.08], breathAt, breathPeriod: period })
  const { position, color, joints } = o.geometry.attributes
  const p = new Vector3()
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    let r = 1,
      g = 1,
      b = 1
    p.fromBufferAttribute(position, i)
    if (bone >= 3 && bone <= 12) {
      p.applyMatrix4(face.inverse).divideScalar(face.h)
      const { x, y, z } = p
      if (bone === 3 && joints.getY(i) === 2) {
        const fall = smoothstep(-y, 0.08, 1.48)
        const wave = Math.sin(25 * x + 7 * z + 2.21 * y + 1.62 * Math.sin(5 * y + 3 * x))
        const part = bell((x - 0.13 + 0.59 * z) / 0.31) * smoothstep(y, 0.46, 0.86)
        const sheen = bell((y - 0.73) / 0.24) * smoothstep(z, 0.14, 0.59)
        const gold = 0.84 + 0.18 * wave + 0.88 * part + 0.6 * sheen - 0.29 * fall
        p.x *= 1 + 0.075 * fall
        p.z -= 0.095 * fall
        r = gold
        g = gold * 1.11
        b = gold * 1.16
      } else {
        const front = smoothstep(z, 0.24, 0.57)
        const lid = front * bell((Math.abs(x) - 0.251) / 0.195) * bell((y - 0.045) / 0.108)
        const cheek = front * bell((Math.abs(x) - 0.357) / 0.206) * bell((y + 0.223) / 0.189)
        const ridge = front * bell((x + 0.027) / 0.079) * bell((y + 0.19) / 0.205)
        const lip = front * bell(x / 0.176) * bell((y + 0.483) / 0.067)
        const brow = front * bell(x / 0.38) * bell((y - 0.421) / 0.21)
        // Keep the arc of the upper lashes in front of the lower rim.
        // The pale lower edge disappears as the two margins meet.
        if (bone === 3 && joints.getY(i) === 7) {
          const f = clamp((Math.abs(x) / 0.975 - 0.259) / 0.125, -1, 1)
          const weight = joints.getZ(i) / 255
          p.y += weight * (0.006 + 0.0076 * f + 0.006 * f * f)
          p.z += weight * (0.024 + 0.032 * (1 - weight))
          const light = 0.24 * bell((weight - 0.61) / 0.27)
          r += light
          g += light
          b += light
        }
        p.z += 0.054 * ridge + 0.036 * cheek
        p.x *= 1 + 0.044 * cheek - 0.023 * smoothstep(-y, 0.26, 0.88)
        r += 0.105 * cheek + 0.18 * lip - 0.074 * lid + 0.15 * ridge + 0.097 * brow
        g += 0.15 * ridge - 0.112 * lip - 0.042 * lid + 0.119 * brow
        b += 0.107 * ridge - 0.12 * lip - 0.126 * cheek + 0.154 * brow
      }
      p.multiplyScalar(face.h).applyMatrix4(face.frame)
      position.setXYZ(i, p.x, p.y, p.z)
    } else {
      const cool = smoothstep(-p.z, 0.02, 0.15)
      const shade = 0.17 * cool + 0.13 * bell((p.y - 0.38) / 0.16)
      const wall = 0.179 * smoothstep(p.x, 0.112, 0.27) * smoothstep(p.y, 0.08, 0.35)
      const warm = bell((p.x - 0.14) / 0.081) * smoothstep(p.y, 0.35, 0.6)
      const stroke = 0.023 * Math.sin(112 * p.x + 13 * p.z + 23 * p.y + Math.sin(39 * p.y))
      r += stroke - 0.86 * wall - shade + 0.12 * warm
      g += stroke - wall - 0.8 * shade + 0.05 * warm
      b += stroke - wall - 0.37 * shade - 0.036 * warm
    }
    color.setXYZ(i, color.getX(i) * r, color.getY(i) * g, color.getZ(i) * b)
  }
  a.b[27].elements.splice(0, 8, 0.11, -0.13, 0.24, -0.08, 0.055, -0.12, -0.19, 0.18)
  a.b[30].fromArray([
    0.12, -0.07, 0.13, 0.2, -0.03, 0.09, 0.14, 0.08, -0.09, -0.18, 0.15, 0.22, 0.01, 0.09, 0.26, 0.21,
  ])
  a.b[31].elements.splice(0, 7, -0.07, 0.08, -0.12, -0.09, 0.13, -0.06, -0.1)
}

// Tile 202. The left hand emerges beyond the plate. Seat and folded
// legs are hidden. Find the bank under each foot and the finger pads.
function support(w, o) {
  const a = o.actor
  const { arms, legs, pelvis } = a.body
  const fixed = a.b.slice(0, 27).map(() => new Matrix4())
  const { position, joints } = o.geometry.attributes
  const ground = (x, z) => (w.ground ? terrainY(w.ground, x, z) : height(x, z))
  const groups = { 1: [], 18: [], 21: [], 24: [] }
  for (let i = 0; i < position.count; i++) {
    const j = joints.getX(i)
    if (j !== 1 || position.getY(i) < pelvis) groups[j]?.push(i)
  }
  const p = new Vector3(),
    q = new Vector3()
  function gap(group) {
    let low = Infinity
    for (const i of groups[group]) {
      p.fromBufferAttribute(position, i)
      q.copy(p).applyMatrix4(fixed[joints.getY(i)])
      p.applyMatrix4(fixed[group])
        .lerp(q, joints.getZ(i) / 255)
        .applyMatrix4(o.matrixWorld)
      low = Math.min(low, p.y - ground(p.x, p.z))
    }
    return low
  }
  a.fitGround = () => {
    const { x, z } = o.position
    o.position.y = ground(x, z)
    o.updateWorldMatrix(true, false)
    for (let i = 19; i <= 24; i++) fixed[i].identity()
    o.position.y += 0.004 - gap(1)
    o.updateWorldMatrix(true, false)
    const { wrist } = arms[1]
    const at = local(0.149, 0.058, 0.42)
    pivot(fixed[18], fixed[0], wrist, -0.058, -yaw - 0.19, 0.035, at[0] - wrist[0], 0, at[2] - wrist[2])
    fixed[26].copy(fixed[18])
    fixed[18].elements[13] += (0.003 - gap(18)) / o.scale.y
    fixed[26].copy(fixed[18])
    for (const { d, thigh, hip, knee, ankle } of legs) {
      const foot = fixed[thigh + 2]
      pivot(foot, fixed[0], ankle, 0.074, 0.06 * d, 0.05)
      foot.elements[13] += (0.003 - gap(thigh + 2)) / o.scale.y
      plant(fixed, thigh, hip, knee, ankle, fixed[1], foot, [0.18 * d, 1, 0.2], true)
    }
  }
  a.fitGround()
  return fixed
}

// Soften the fold between the sacrum and the raised thigh. Keep the
// bottom of the seat, the knee under the hand and the shoulder joins.
function waistFold(o, passes) {
  const { position, joints } = o.geometry.attributes
  const { pelvis } = o.actor.body
  const patch = new Map()
  for (let i = 0; i < position.count; i++) {
    const j = joints.getX(i)
    if (j !== 1 && j !== 19 && j !== 22) continue
    const weight =
      0.52 *
      smoothstep(position.getY(i), 0.015, 0.093) *
      (1 - smoothstep(position.getY(i) - pelvis, 0.047, 0.187)) *
      (1 - smoothstep(position.getZ(i), 0.006, 0.174))
    if (weight) patch.set(i, { weight, edges: new Set(), point: new Vector3() })
  }
  const index = o.geometry.index.array
  for (let i = 0; i < index.length; i += 3) {
    for (let j = 0; j < 3; j++)
      patch
        .get(index[i + j])
        ?.edges.add(index[i + ((j + 1) % 3)])
        .add(index[i + ((j + 2) % 3)])
  }
  const p = new Vector3()
  for (let pass = 0; pass < passes; pass++) {
    for (const [i, { weight, edges, point }] of patch) {
      if (!edges.size) continue
      point.set(0, 0, 0)
      for (const j of edges) point.add(p.fromBufferAttribute(position, j))
      point.divideScalar(edges.size).lerp(p.fromBufferAttribute(position, i), 1 - weight)
    }
    for (const [i, { point, edges }] of patch)
      if (edges.size) position.setXYZ(i, point.x, point.y, point.z)
  }
}

export function jarDreamer(w, o) {
  paint(w, o)
  const a = o.actor
  const { body, b } = a
  const { arms, pelvis, face } = body
  o.scale.setScalar(1.79)
  o.rotation.set(0, yaw, 0, 'YXZ')
  o.position.set(25.37, 0, 18.53)
  const block = w.blocks?.[a.collider]
  if (block) {
    block[0] = o.position.x
    block[1] = o.position.z
    block[2] = 0.184 * o.scale.x
  }
  waistFold(o, w.cpu ? 7 : 13)
  const fixed = support(w, o)
  const waist = [0, pelvis, 0]
  const [x, y, z] = face.origin
  const neck = [x, y - 0.117, z - 0.027]
  const rest = palmTarget(
    arms[0],
    1.48,
    local(-0.273, 0.505, -0.284),
    local(-0.94, -0.1, -0.38),
    local(0, -1, 0)
  )
  const poles = [local(0.18, -0.84, -0.93), local(0.365, 0, -1)]
  const visitor = new Vector3(),
    inverse = new Matrix4()
  function pose(actor, t, eye) {
    const s = t % period
    const lift = pulse(s, 3.27, 5.49, 6.37, 9.15)
    const sigh = pulse(s, breathAt - 0.19, breathAt + 0.21, breathAt + 0.55, breathAt + 1.5)
    const dip = pulse(s, 12.8, 15.71, 16.48, 20.6)
    const air = 0.46 * Math.sin((8 * Math.PI * s) / period) + 0.26 * lift - 0.41 * sigh
    b[31].elements[7] = air
    b[1].identity()
    for (let i = 18; i <= 24; i++) b[i].copy(fixed[i])
    b[26].copy(fixed[26])
    pivot(b[2], b[1], waist, 0.19 + 0.028 * dip - 0.009 * air, 1 + 0.036 * lift, -0.218 + 0.022 * lift)
    b[15].copy(rest)
    b[15].elements[13] += 0.047 * lift
    pivot(b[25], b[15], arms[0].knuckle, 0, 0.066 * lift + 0.061 * sigh)
    for (const [i, { id, shoulder, elbow, wrist }] of arms.entries())
      plant(b, id, shoulder, elbow, wrist, b[2], b[id + 2], poles[i], true)
    const elapsed = eye ? t - (actor.noticedAt ?? -20) : -1
    const glance = pulse(elapsed, 0.06, 0.34, 0.95, 1.68)
    const follow = pulse(elapsed, 0.23, 0.84, 1.17, 2.39)
    const pitch = 0.083 * dip - 0.106 * lift + 0.009 * air
    const turn = 0.116 * lift - 0.043 * dip
    const roll = 0.081 * lift - 0.03 * dip
    pivot(b[3], b[2], neck, pitch, turn, roll)
    let vx = 0,
      vy = 0
    if (glance || follow) {
      inverse.copy(o.matrixWorld).multiply(b[3]).multiply(face.frame).invert()
      visitor.copy(eye).applyMatrix4(inverse)
      vx = clamp(Math.atan2(visitor.x, visitor.z), -0.78, 0.81)
      vy = clamp(Math.atan2(visitor.y, Math.hypot(visitor.x, visitor.z)), -0.71, 0.65)
      pivot(
        b[3],
        b[2],
        neck,
        pitch - 0.19 * follow * vy,
        turn + 0.23 * follow * vx,
        roll + 0.061 * follow
      )
    }
    const flutter = pulse(s, 4.07, 4.31, 5.94, 6.64)
    expression(
      b,
      face,
      (1 - 0.081 * flutter) * (1 - 0.78 * glance),
      lerp(-0.11, vx, glance),
      lerp(-0.43, vy, glance),
      0.08 * lift + 0.2 * glance,
      0.079 + 0.051 * sigh,
      0.061 + 0.28 * sigh + 0.033 * air,
      0.16
    )
  }
  supportedPose(w, a, pose, [0, 0.01, 0.016, -0.008, -0.002], [1, 0.16])
  pose(a, 0)
  const { normal, joints } = o.geometry.attributes
  const saved = normal.array.slice()
  fitEggShoulders(o, w.cpu ? 14 : 24, arms[0])
  for (let i = 0; i < joints.count; i++)
    if (joints.getX(i) === 3 && joints.getY(i) >= 7 && joints.getY(i) <= 9)
      normal.setXYZ(i, saved[i * 3], saved[i * 3 + 1], saved[i * 3 + 2])
  return o
}
