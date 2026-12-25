import { Vector3, Matrix4 } from 'three'

// Skin and depth pass share the same final joint palette. Work in bind
// units so a large foreground figure and a small bather keep their proportions.
const v = () => new Vector3()
const root = v(),
  end = v(),
  ray = v(),
  to = v(),
  axis = v(),
  offset = v()
const correction = new Matrix4(),
  inverse = new Matrix4()
const core = [
  [0.032, 0.144],
  [0.196, 0.126],
  [0.349, 0.14],
  [0.45, 0.135],
]
function torso(a) {
  const { pelvis, theta, hips, face } = a.body
  const balls = (a.shell ??= Array.from({ length: 5 }, () => ({ centre: v(), local: v() })))
  for (let i = 0; i < 5; i++) {
    const ball = balls[i]
    if (i === 4) ball.local.fromArray(face.origin).applyMatrix4(a.b[3])
    else {
      const h = core[i][0]
      ball.local
        .set(hips * (1 - h * 2.7), pelvis + h * Math.cos(theta), h * Math.sin(theta) - 0.011)
        .applyMatrix4(a.b[i < 2 ? 1 : 2])
    }
    ball.radius = i === 4 ? face.h * 0.83 : core[i][1]
    ball.centre.copy(ball.local).applyMatrix4(a.o.matrixWorld)
  }
  a.size = a.o.matrixWorld.getMaxScaleOnAxis()
}

// Rotate the entire downstream chain about its pivot. Find the tangent
// to the expanded torso sphere, or a grazing endpoint for a short bone.
function avoid(a, i, from, until, radius, limit, finger, d, balls) {
  const { b } = a
  root.fromArray(from).applyMatrix4(b[i])
  end.fromArray(until).applyMatrix4(b[i])
  ray.subVectors(end, root)
  const length = ray.length()
  if (length < 1e-6) return
  ray.divideScalar(length)
  for (let pass = 0; pass < 3; pass++) {
    let touched = false
    for (const ball of balls) {
      const r = ball.radius + radius
      to.subVectors(ball.local, root)
      const distance2 = to.lengthSq()
      if (distance2 > (length + r) ** 2) continue
      const t = ray.dot(to)
      if (t <= 0 || distance2 - t * t >= r * r) continue
      const distance = Math.sqrt(distance2)
      const tangent = Math.sqrt(Math.max(0, distance2 - r * r))
      const bound = tangent > length ? (distance2 + length * length - r * r) / (2 * length) : tangent
      if (t <= bound) continue
      axis.crossVectors(to, ray)
      if (axis.lengthSq() < 1e-10) axis.set(0, 0, d)
      axis.normalize()
      const angle = Math.acos(Math.min(1, bound / distance)) - Math.acos(Math.min(1, t / distance))
      correction.makeRotationAxis(axis, Math.min(angle + 0.0001, 0.75))
      offset.copy(root).applyMatrix4(correction).negate().add(root)
      correction.setPosition(offset)
      for (let j = i; j <= limit; j++) b[j].premultiply(correction)
      b[finger].premultiply(correction)
      ray.transformDirection(correction)
      touched = true
    }
    if (!touched) break
  }
}
// The knee may swivel around the hip–ankle line. Both feet and the
// pelvis stay in place, even on a moving saddle. Prefer the smallest
// deflection when two neighbouring figures compete for space.
const kneePoint = v(),
  candidate = v(),
  tipCoords = []
function overlap(p, q, c, r) {
  ray.subVectors(q, p)
  to.subVectors(c, p)
  const t = Math.min(1, Math.max(0, to.dot(ray) / Math.max(1e-8, ray.lengthSq())))
  return Math.max(0, r - to.addScaledVector(ray, -t).length())
}
function legCost(joint) {
  let cost = 0
  for (let i = 2; i < local.length; i++) {
    const { local: c, radius } = local[i]
    if (c.distanceToSquared(root) > 1.65 ** 2) continue
    cost += overlap(root, joint, c, radius + 0.07) ** 2 + overlap(joint, end, c, radius + 0.054) ** 2
  }
  return cost
}
function kneeRoom({ b }, { hip, knee, ankle, thigh: i }) {
  root.fromArray(hip).applyMatrix4(b[i])
  kneePoint.fromArray(knee).applyMatrix4(b[i])
  end.fromArray(ankle).applyMatrix4(b[i + 1])
  let best = legCost(kneePoint)
  if (best < 1e-7) return
  axis.subVectors(end, root).normalize()
  let angle = 0
  for (const step of [0.07, 0.16, 0.28, 0.42, 0.56]) {
    for (const sign of [-1, 1]) {
      candidate
        .subVectors(kneePoint, root)
        .applyAxisAngle(axis, sign * step)
        .add(root)
      const cost = legCost(candidate) + 0.00025 * step ** 2
      if (cost < best) {
        best = cost
        angle = sign * step
      }
    }
  }
  if (angle) {
    correction.makeRotationAxis(axis, angle)
    correction.setPosition(offset.copy(root).applyMatrix4(correction).negate().add(root))
    b[i].premultiply(correction)
    b[i + 1].premultiply(correction)
  }
}
const pool = [],
  local = []
function solve(a, neighbours) {
  local.length = 0
  for (const ball of a.shell) local.push(ball)
  if (neighbours.length) {
    inverse.copy(a.o.matrixWorld).invert()
    for (const other of neighbours) {
      if (other === a) continue
      for (const ball of other.shell) {
        const dst = (pool[local.length] ??= { local: v() })
        dst.local.copy(ball.centre).applyMatrix4(inverse)
        dst.radius = (ball.radius * other.size) / a.size
        if (dst.local.distanceToSquared(a.shell[2].local) < 1.45 ** 2) local.push(dst)
      }
    }
  }
  if (local.length > 5 || a.pose === 'bend' || a.pose === 'sit')
    for (const leg of a.body.legs) kneeRoom(a, leg)
  for (const { id: i, shoulder, elbow, wrist, knuckle, finger, d } of a.body.arms) {
    const last = i + 2
    avoid(a, i, shoulder, elbow, 0.05, last, finger, d, local)
    avoid(a, i + 1, elbow, wrist, 0.046, last, finger, d, local)
    const tip = end.fromArray(knuckle).lerp(to.fromArray(wrist), -1.08)
    avoid(a, last, wrist, tip.toArray(tipCoords), 0.036, last, finger, d, local)
  }
}
// A shoulder socket already inside a neighbour cannot be rescued
// by bending the elbow. Split the available space at pelvis height,
// and unbend the spine about the pelvis before solving either arm.
// Keep the expression bones, both fingers, and the shoulders together.
const up = v().set(0, 1, 0),
  normal = v(),
  base = v()
function makeRoom(a, others) {
  if (!others.length) return
  const { b, body } = a
  inverse.copy(a.o.matrixWorld).invert()
  base.set(body.hips, body.pelvis, 0).applyMatrix4(b[1])
  for (const other of others) {
    normal.copy(other.shell[0].centre).applyMatrix4(inverse).sub(a.shell[0].local)
    if (Math.abs(normal.y) > 0.61) continue
    normal.y = 0
    const distance = normal.length()
    const limit = (distance * a.size) / (a.size + other.size)
    if (limit > 0.96 || limit < 0.135) continue
    normal.normalize()
    axis.crossVectors(up, normal)
    let angle = 0
    // Project onto the vertical plane through the pair. Test the
    // proposed rotation analytically instead of nudging a planted foot.
    for (const { shoulder } of body.arms) {
      root.fromArray(shoulder).applyMatrix4(b[2]).sub(base)
      const along = root.dot(normal),
        allowed = limit - 0.061
      if (along < allowed) continue
      const reach = Math.hypot(along, root.y)
      angle = Math.max(angle, Math.atan2(along, root.y) - Math.asin(allowed / reach))
    }
    if (angle <= 0) continue
    correction.makeRotationAxis(axis, -Math.min(0.78, angle))
    correction.setPosition(offset.copy(base).applyMatrix4(correction).negate().add(base))
    for (let j = 2; j <= 18; j++) b[j].premultiply(correction)
    b[25].premultiply(correction)
    b[26].premultiply(correction)
    torso(a)
  }
}
const cells = new Map()
export function clearLimbs(cast, t) {
  cells.clear()
  for (const a of cast) {
    if (!a.body?.arms) continue
    if (!a.shell || a.last === t) torso(a)
    const c = a.shell[2].centre
    a.cell = Math.floor(c.x / 5) + 128 * Math.floor(c.z / 5)
    if (!cells.has(a.cell)) cells.set(a.cell, [])
    cells.get(a.cell).push(a)
  }
  for (const a of cast) {
    if (!a.shell || a.last !== t) continue
    const close = (a.nearBodies ??= [])
    close.length = 0
    for (let j = -1; j <= 1; j++)
      for (let i = -1; i <= 1; i++) {
        const group = cells.get(a.cell + 128 * j + i)
        if (group)
          for (const b of group)
            if (
              b !== a &&
              a.shell[2].centre.distanceToSquared(b.shell[2].centre) <
                (a.size * 1.17 + b.size * 0.64) ** 2
            )
              close.push(b)
      }
    makeRoom(a, close)
  }
  for (const a of cast) {
    if (!a.shell || a.last !== t) continue
    const neighbours = a.nearBodies
    // Fade excursions before contact on the next gesture. A final
    // segment test still protects the initial frame and rapid approaches.
    let room = 1
    for (const other of neighbours) {
      const gap = (a.shell[2].centre.distanceTo(other.shell[2].centre) - 0.23 * other.size) / a.size
      room = Math.min(room, Math.max(0.08, (gap - 0.22) * 1.65))
    }
    a.room = room
    solve(a, neighbours)
  }
}
