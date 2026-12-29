import { props } from './solids.js'
import { Vector3, Matrix4, MathUtils } from 'three'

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
export function torso(a) {
  const { pelvis, theta, hips, face } = a.body
  const balls = (a.shell ??= Array.from({ length: a.pose === 'guard' ? 5 : 9 }, () => ({
    centre: v(),
    local: v(),
  })))
  for (let i = 0; i < 5; i++) {
    const ball = balls[i]
    if (i === 4) ball.local.fromArray(face.origin).applyMatrix4(a.b[3])
    else {
      const h = core[i][0]
      ball.local.set(hips * (1 - h * 2.7), pelvis + h * Math.cos(theta), h * Math.sin(theta) - 0.011)
      if (a.body.spineFrames) ball.local.applyMatrix4(a.body.spineFrames[i])
      ball.local.applyMatrix4(a.b[i < 2 ? 1 : 2])
    }
    ball.radius = i === 4 ? face.h * 0.83 : core[i][1]
    ball.centre.copy(ball.local).applyMatrix4(a.o.matrixWorld)
  }
  // Two lobes on either side of the sternum, and two behind the pelvic
  // girdle. A single enlarged sphere would close the space beneath the arm.
  // Follow the actual twist and dip of the same cross section as the skin.
  for (let i = 5; i < balls.length; i++) {
    const ball = balls[i]
    const upper = i < 7,
      side = i % 2 === 1 ? -1 : 1
    const h = upper ? 0.389 : -0.014
    const x = side * (upper ? 0.074 : 0.083)
    const t = upper ? h / 0.528 : 0
    const z =
      (upper ? (a.body.feminine ? 0.119 : 0.078) : -0.101) -
      x * Math.sin(t * a.body.yaw) -
      0.022 * Math.sin(5.31 * t)
    const y = h + t * x * a.body.dip
    ball.radius = upper ? (a.body.feminine ? 0.071 : 0.068) : 0.084
    ball.hip = !upper
    if (!upper && a.pose === 'bend') {
      // The loaded thighs hang beneath the inclined spine. Follow the
      // pelvis itself, not the full angle of the shoulder girdle.
      ball.radius = 0.096
      ball.local.set(x + hips, pelvis + 0.029, -0.081).applyMatrix4(a.b[1])
      ball.centre.copy(ball.local).applyMatrix4(a.o.matrixWorld)
      continue
    }
    ball.local.set(
      x * Math.cos(t * a.body.yaw) + hips * (1 - 1.44 * t) + 0.007 * Math.sin(6.1 * t),
      pelvis + y * Math.cos(theta) - z * Math.sin(theta),
      y * Math.sin(theta) + z * Math.cos(theta)
    )
    if (upper && a.body.spineFrames) ball.local.applyMatrix4(a.body.spineFrames[i])
    ball.local.applyMatrix4(a.b[upper ? 2 : 1])
    ball.centre.copy(ball.local).applyMatrix4(a.o.matrixWorld)
  }
  a.size = a.o.matrixWorld.getMaxScaleOnAxis()
}

// Each obstacle cuts a cap out of the unit sphere of possible directions.
// The closest legal endpoint is on one cap rim or the intersection of
// two rims. Solve both simultaneously to avoid oscillating between a
// fruit and a ribcage. Preserve the shoulder socket and all bone lengths.
const caps = [],
  ideal = v(),
  trial = v(),
  best = v(),
  jointLine = v(),
  cross = v()
function freeDirection(balls, radius, length, d) {
  let n = 0
  for (let i = 0; i < balls.length; i++) {
    const ball = balls[i],
      r = ball.radius + radius
    to.subVectors(ball.local, root)
    const dist = to.length()
    if (dist >= length + r || dist < 1e-6) continue
    const tangent = Math.sqrt(Math.max(0, dist * dist - r * r))
    const bound = tangent > length ? (dist * dist + length * length - r * r) / (2 * length) : tangent
    const c = (caps[n++] ??= { dir: v() })
    c.dir.copy(to).divideScalar(dist)
    c.bound = bound / dist
    c.weight = i < mandatory ? 1e6 : 1e3
  }
  let loss = Infinity
  const consider = (vector) => {
    let cost = 1 - ideal.dot(vector)
    if (cost >= loss) return
    for (let j = 0; j < n; j++) {
      const c = caps[j],
        over = c.dir.dot(vector) - c.bound
      if (over > 0) cost += over * over * c.weight
      if (cost >= loss) return
    }
    loss = cost
    best.copy(vector)
  }
  consider(ray)
  for (let i = 0; i < n; i++) {
    const { dir: u, bound: h } = caps[i]
    if (u.dot(ideal) < h && loss < 0.0001) continue
    trial.copy(ideal).addScaledVector(u, -ideal.dot(u))
    if (trial.lengthSq() < 1e-10) trial.set(d, 0, 0).addScaledVector(u, -u.x * d)
    trial.setLength(Math.sqrt(1 - h * h)).addScaledVector(u, h)
    consider(trial)
    for (let j = 0; j < i; j++) {
      const { dir: w, bound: k } = caps[j]
      const m = u.dot(w),
        den = 1 - m * m
      if (den < 1e-7) continue
      jointLine
        .copy(u)
        .multiplyScalar((h - k * m) / den)
        .addScaledVector(w, (k - h * m) / den)
      const height = 1 - jointLine.lengthSq()
      if (height < 0) continue
      cross.crossVectors(u, w).multiplyScalar(Math.sqrt(height / den))
      consider(trial.copy(jointLine).add(cross))
      consider(trial.copy(jointLine).sub(cross))
    }
  }
  return best
}

// Remember directions in the actor's own frame. A turn of the mount
// should never drag its rider's hand through the body. On seeks solve
// the requested pose directly, with no dependence on the old frame.
const source = v()
function steer(target, from, limit) {
  const dot = from.dot(target)
  if (dot >= Math.cos(limit)) return
  axis.crossVectors(from, target)
  if (axis.lengthSq() < 1e-12) {
    if (dot > 0) return
    axis.set(0, 1, 0).cross(from)
    if (axis.lengthSq() < 1e-12) axis.set(1, 0, 0)
  }
  target.copy(from).applyAxisAngle(axis.normalize(), limit)
}

// Rotate the entire downstream chain about its pivot. Find the tangent
// to the expanded torso sphere, or a grazing endpoint for a short bone.
function avoid(a, i, from, until, radius, last, finger, d, balls) {
  const { b } = a
  root.fromArray(from).applyMatrix4(b[i])
  end.fromArray(until).applyMatrix4(b[i])
  ray.subVectors(end, root)
  const length = ray.length()
  if (length < 1e-6) return
  ray.divideScalar(length)
  source.copy(ray)
  const prior = a.clearance[i]
  const dt = a.clearance.dt
  const limit = dt * (i === last - 2 ? 2.6 : i === last - 1 ? 3.8 : 5)
  // Approach the next gesture from the last reachable side of a prop.
  // In particular, keep the same tangent when two rims are equally near.
  if (prior && limit < Math.PI) steer(ray, prior.dir, limit)
  ideal.copy(ray)
  for (let pass = 0; pass < 2; pass++) {
    const count = balls.length
    let touched = false
    for (let n = count - 1; n >= 0; n--) {
      const ball = balls[n]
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
      ray.applyAxisAngle(axis, Math.min(angle + 0.0001, 0.75))
      touched = true
    }
    if (!touched) break
    if (pass === 1) ray.copy(freeDirection(balls, radius, length, d))
  }
  if (prior && limit < Math.PI) {
    steer(ray, prior.dir, limit)
    // Two obstructed directions can alternate even within the speed
    // limit. Brake abrupt reversals, leaving smooth strokes untouched.
    if (dt > 0 && dt < 0.12) {
      to.subVectors(ray, prior.dir).multiplyScalar(1 / dt)
      if (to.dot(prior.velocity) < 0) {
        const brake = MathUtils.smoothstep(to.distanceToSquared(prior.velocity), 0.36, 4)
        ray.lerp(prior.dir, brake * Math.exp(-8 * dt)).normalize()
      }
    }
  }
  // Apply just the net swing. Composing intermediate tangencies can
  // introduce a sudden roll about the bone even with a stable endpoint.
  axis.crossVectors(source, ray)
  if (axis.lengthSq() < 1e-12) return
  correction.makeRotationAxis(axis.normalize(), source.angleTo(ray))
  correction.setPosition(offset.copy(root).applyMatrix4(correction).negate().add(root))
  for (let j = i; j <= last; j++) b[j].premultiply(correction)
  b[finger].premultiply(correction)
}
function remember(a) {
  const history = a.clearance
  function save(i, from, until) {
    root.fromArray(from).applyMatrix4(a.b[i])
    const { dir, velocity } = (history[i] ??= { dir: v(), velocity: v() })
    end.fromArray(until).applyMatrix4(a.b[i]).sub(root).normalize()
    if (history.dt > 0) velocity.subVectors(end, dir).multiplyScalar(1 / history.dt)
    dir.copy(end)
  }
  for (const { id, shoulder, elbow, wrist, knuckle } of a.body.arms) {
    save(id, shoulder, elbow)
    save(id + 1, elbow, wrist)
    save(id + 2, wrist, knuckle)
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
    if (local[i].hip) continue // This thigh begins inside its own socket.
    const { local: c, radius } = local[i]
    if (c.distanceToSquared(root) > 1.65 ** 2) continue
    cost += overlap(root, joint, c, radius + 0.07) ** 2 + overlap(joint, end, c, radius + 0.054) ** 2
  }
  return cost
}
function kneeRoom({ b, clearance }, { hip, knee, ankle, thigh: i }) {
  root.fromArray(hip).applyMatrix4(b[i])
  kneePoint.fromArray(knee).applyMatrix4(b[i])
  end.fromArray(ankle).applyMatrix4(b[i + 1])
  let best = legCost(kneePoint)
  const previous = clearance[i] ?? 0
  const stepLimit = 2.4 * clearance.dt
  if (best < 1e-7 && !previous) return
  axis.subVectors(end, root).normalize()
  let angle = 0
  if (best >= 1e-7)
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
  // Swivel around the fixed hip–ankle axis, including on release.
  angle = MathUtils.clamp(angle, previous - stepLimit, previous + stepLimit)
  clearance[i] = angle
  if (angle) {
    correction.makeRotationAxis(axis, angle)
    correction.setPosition(offset.copy(root).applyMatrix4(correction).negate().add(root))
    b[i].premultiply(correction)
    b[i + 1].premultiply(correction)
  }
}
const pool = [],
  local = []
// Sample along real bone segments, not solely at joints. Each person
// sees the already resolved arms of the preceding partner. Rebuild the
// outlines from scratch at each tick so that a correction never accumulates.
export function limbs(a) {
  const outline = (a.outline ??= [])
  let n = 0
  function mark(j, start, finish, r, count, first = 1) {
    root.fromArray(start).applyMatrix4(a.b[j]).applyMatrix4(a.o.matrixWorld)
    end.fromArray(finish).applyMatrix4(a.b[j]).applyMatrix4(a.o.matrixWorld)
    for (let k = first; k <= count; k++) {
      const dst = (outline[n++] ??= { centre: v(), radius: r })
      dst.centre.lerpVectors(root, end, k / count)
    }
  }
  for (const { thigh, hip, knee, ankle } of a.body.legs) {
    mark(thigh, hip, knee, 0.069, 4)
    mark(thigh + 1, knee, ankle, 0.045, 4)
  }
  for (const { id, shoulder, elbow, wrist, knuckle } of a.body.arms) {
    // Include the shoulder itself. A hand can otherwise slip behind the
    // first upper-arm sample and pin the joint from the inside.
    mark(id, shoulder, elbow, 0.045, 4, 0)
    mark(id + 1, elbow, wrist, 0.035, 4)
    mark(id + 2, wrist, knuckle, 0.031, 1)
  }
}
function obstacle(ball, ratio, centre, padding = 0) {
  const dst = (pool[local.length] ??= { local: v() })
  dst.local.copy(ball.centre).applyMatrix4(inverse)
  dst.radius = (ball.radius + padding) * ratio
  if (dst.local.distanceToSquared(centre) < (1.15 + dst.radius) ** 2) local.push(dst)
}
let mandatory = 0
function solve(a, neighbours, refine = false) {
  mandatory = a.shell.length
  local.length = 0
  for (const ball of a.shell) local.push(ball)
  props(a)
  if (neighbours.length || a.props?.length) {
    inverse.copy(a.o.matrixWorld).invert()
    for (const o of neighbours) {
      for (const ball of o.shell) obstacle(ball, o.size / a.size, a.shell[2].local)
    }
    mandatory = local.length
    for (const ball of a.props ?? [])
      obstacle(ball, Math.max(1 / a.size, inverse.getMaxScaleOnAxis()), a.shell[2].local)
    for (const o of neighbours)
      // Leave space between adjacent probes on the shin and wrist.
      if (o.outline)
        for (const ball of o.outline) obstacle(ball, o.size / a.size, a.shell[2].local, 0.012)
  }
  if (
    !refine &&
    (local.length > a.shell.length ||
      a.pose === 'bend' ||
      a.pose === 'sit' ||
      a.clearance[19] ||
      a.clearance[22])
  )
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
    const level = 1 - MathUtils.smootherstep(Math.abs(normal.y), 0.49, 0.61)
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
    const weight = level * MathUtils.smootherstep(limit, 0.135, 0.18)
    correction.makeRotationAxis(axis, -weight * Math.min(0.78, angle))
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
    if (close.length) limbs(a)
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
    const history = (a.clearance ??= {})
    const elapsed = t - (history.time ?? t)
    history.dt = history.time != null && elapsed >= 0 && elapsed <= 0.32 ? elapsed : Infinity
    // The first gesture was authored with full reach. Ease into the
    // available space instead of cutting its amplitude on frame two.
    const adjust = history.time == null ? 0 : history.dt * 3
    history.time = t
    const was = a.room ?? 1
    a.room = MathUtils.clamp(room, was - adjust, was + adjust)
    solve(a, neighbours)
    if (neighbours.length) limbs(a)
  }
  // A later neighbour can move into an already resolved arm when their
  // elbow is pinned. Reconcile the shared boundary in reverse order.
  for (let i = cast.length - 1; i >= 0; i--) {
    const a = cast[i]
    if (a.last !== t || !a.nearBodies?.length) continue
    const centre = a.shell[2].centre
    if (
      !a.nearBodies.some(
        (b) => b.shell[2].centre.distanceToSquared(centre) < (0.83 * (a.size + b.size)) ** 2
      )
    )
      continue
    solve(a, a.nearBodies, true)
    limbs(a)
  }
  for (const a of cast) if (a.shell && a.last === t) remember(a)
}
