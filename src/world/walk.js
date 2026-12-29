import { reachRadius, outerMargin } from './pasture.js'
import { groundAnimals } from './footing.js'
import * as T from 'three'
import { clamp, TAU } from '../paint.js'
import { random } from './rig.js'

const ease = T.MathUtils.smootherstep
const unwrap = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a))
const flat = (x, z) => new T.Vector3(x, 0, z)
const forward = (a) => (a.beast ? Math.PI / 2 : 0)
// Walking envelopes include shoulders and the sweep of a turning head or
// haunch. Static camera blockers alone are too small for this purpose.
// Only the free-standing guards on the dry shore patrol. The figures
// on the bridge share its height and choreography.
function patrol(a) {
  return a.pose === 'guard' && a.u > 1376 && a.v > 258 && a.v < 359
}
function walkingRadius(a) {
  return a.o.scale.y * (a.beast ? 1.8 : 0.3)
}
function obstacles(w) {
  const shapes = w.blocks.map(([x, z, r], owner) => ({ x, z, r, owner }))
  for (const a of w.cast) {
    // A planted hand may project into a path at thigh height. Transform
    // the targets after arrangement so every route clears the final pose.
    for (const point of a.pathObstacles ?? []) {
      const { x, z } = point.clone().applyMatrix4(a.o.matrixWorld)
      shapes.push({ x, z, r: 0.16 * a.o.scale.y })
    }
    // A bent figure can project both shoulders and elbows well ahead
    // of its feet. Keep the walking corridor clear at the hip as well.
    if (a.pose === 'bend' && a.body?.arms) {
      a.o.updateMatrixWorld(true)
      for (const { shoulder, elbow } of a.body.arms) {
        for (const joint of [shoulder, elbow]) {
          const { x, z } = new T.Vector3(...joint).applyMatrix4(a.o.matrixWorld)
          shapes.push({ x, z, r: 0.142 * a.o.scale.y })
        }
      }
    }
    if (a.collider == null) {
      if (a.body && a.u && a.pose !== 'ride' && !a.trackMount) {
        const { x, y, z } = a.o.position
        if (y < w.height(x, z) + 2.9 && y + 1.7 * a.o.scale.y > w.height(x, z))
          shapes.push({ x, z, r: 0.33 * a.o.scale.y })
      }
      continue
    }
    // A walker clears the extended legs, not just the centre of the seat.
    if (a.pose === 'sit' && a.body?.legs) {
      a.o.updateMatrix()
      for (const leg of a.body.legs)
        for (const p of [leg.knee, leg.ankle]) {
          const { x, z } = new T.Vector3(...p).applyMatrix4(a.o.matrix)
          shapes.push({ x, z, r: 0.135 * a.o.scale.y })
        }
    }
    const shape = shapes[a.collider]
    if (!shape) continue
    shape.r = Math.max(
      shape.r,
      a.beast || patrol(a) || a.pose === 'stand' || a.pose === 'open'
        ? walkingRadius(a) + 0.019
        : a.o.scale.y * (a.pose === 'sit' ? 0.31 : 0.25)
    )
  }
  // The grotto admits seated figures but its vault is too low to walk
  // through. Preserve the visitor's entrance and route tall guests around it.
  shapes.push({ x: 32.4, z: 41.88, r: 5.69 })
  // Convex outer walls and a berry carried above the visitor's eye.
  // The small physical stem can be approached on foot. Route crowds
  // around the wider upper section.
  for (const [x, z, r] of [
    [-3.6, 34.44, 2.81],
    [-22.32, 40.68, 3.03],
    [3.92, 30.96, 1.46],
    [-19.2, 30.12, 1.4],
  ])
    shapes.push({ x, z, r })
  // Keep both riding lanes clear even when a walker stops to look around.
  for (const [lane, track] of (w.tracks ?? []).entries())
    for (let i = 0; i < track.length; i += 3) {
      const { x, z } = track[i]
      shapes.push({ x, z, r: lane ? outerMargin - 0.14 : 0.88 })
    }
  return shapes
}

// Project onto each segment, including the parts between samples and the
// first step from the exact painted position, which is rarely a grid node.
function gap2(p, q, x, z) {
  const u = q.x - p.x,
    v = q.z - p.z
  const t = clamp(((x - p.x) * u + (z - p.z) * v) / (u * u + v * v || 1))
  return (p.x + u * t - x) ** 2 + (p.z + v * t - z) ** 2
}
function paths(w, shapes) {
  // Animals turn in place at both ends. Reserve the complete sweep,
  // including the tips of branches that overhang a narrow trunk.
  const woods = [...(w.trees ?? []), ...(w.shrubs ?? [])]
  const dragon = w.scene.getObjectByName('Драконово дерево')
  if (dragon) woods.push({ x: dragon.position.x, z: dragon.position.z, r: 1.4 })
  const step = 0.295,
    n = 497,
    m = 353
  const point = (i) => flat(((i % n) - 248) * step, (Math.floor(i / n) - 176) * step)
  const cell = (p) => (Math.round(p.z / step) + 176) * n + Math.round(p.x / step) + 248
  const ground = new Float32Array(n * m)
  const terrain = new Uint8Array(n * m)
  for (let i = 0; i < terrain.length; i++) {
    const { x, z } = point(i)
    ground[i] = w.height(x, z)
    if (ground[i] < 0.092 || Math.abs(x) > 71 || z > 48 || z < -49) terrain[i] = 1
  }
  const solid = terrain.slice()

  const blocked = (i) => solid[i] !== 0
  let nearby, active
  function field(a) {
    if (active === a) return true
    solid.set(terrain)
    nearby = []
    const barriers = a.beast ? shapes.concat(woods) : shapes
    for (let shape = 0; shape < barriers.length; shape++) {
      const { x, z, r, owner } = barriers[shape]
      if (owner === a.collider) continue
      const room = r + (shape >= shapes.length ? reachRadius(a.beast.kind) * a.o.scale.y : a.radius)
      const dist = Math.hypot(a.home.x - x, a.home.z - z)
      if (dist < room) return false
      if (dist > room + 24) continue
      nearby.push({ x, z, room2: room * room })
      const extent = room + 0.046
      const i0 = Math.max(0, Math.floor((x - extent) / step) + 248)
      const j0 = Math.max(0, Math.floor((z - extent) / step) + 176)
      for (let j = j0; j < m && j <= Math.ceil((z + extent) / step) + 176; j++)
        for (let i = i0; i < n && i <= Math.ceil((x + extent) / step) + 248; i++)
          if (((i - 248) * step - x) ** 2 + ((j - 176) * step - z) ** 2 < extent ** 2)
            solid[i + j * n] = 1
    }
    // The short-legged sow can follow a contour yet hit the uphill bank
    // with its belly when it turns. Test the slope over its full stance.
    if (a.u === 392 && a.beast?.kind === 'boar') {
      const span = 3
      for (let i = span * n; i < ground.length - span * n; i++) {
        if (solid[i]) continue
        const dx = ground[i + span] - ground[i - span]
        const dz = ground[i + span * n] - ground[i - span * n]
        if (dx * dx + dz * dz > (2 * span * step * 0.38) ** 2) solid[i] = 1
      }
    }
    active = a
    return true
  }
  const fits = (a, b) => nearby.every((o) => gap2(a, b, o.x, o.z) >= o.room2)
  const dirs = [1, -1, n, -n, n + 1, n - 1, 1 - n, -1 - n]
  const queue = new Int32Array(n * m),
    parent = new Int32Array(n * m)
  const clear = (a, b) => {
    const count = Math.ceil(a.distanceTo(b) * 6)
    let prev = ground[cell(a)]
    for (let i = 1; i <= count; i++) {
      const k = cell(flat(a.x + ((b.x - a.x) * i) / count, a.z + ((b.z - a.z) * i) / count))
      if (blocked(k) || Math.abs(ground[k] - prev) > 0.32) return false
      prev = ground[k]
    }
    return fits(a, b)
  }
  // Seats for guests in the host's forward field of view. Prefer open
  // ground a couple of steps away from someone already in the tableau.
  const seats = new Map()
  for (const host of w.cast) {
    if (
      !host.body ||
      host.collider == null ||
      patrol(host) ||
      ['open', 'stand', 'ride'].includes(host.pose)
    )
      continue
    const centre = host.o.position
    for (const side of [-0.72, 0.22, 0.78, -0.24]) {
      const angle = host.o.rotation.y + side
      for (const r of [1.65, 2.19, 2.53]) {
        const key = cell(flat(centre.x + r * Math.sin(angle), centre.z + r * Math.cos(angle)))
        if (blocked(key) || Math.abs(ground[key] - centre.y) > 0.52) continue
        const p = point(key)
        if (p.distanceTo(flat(centre.x, centre.z)) < 1.4) continue
        seats.set(key, host)
        break
      }
    }
  }
  return (a, far, variant = 0, previous = []) => {
    if (!field(a)) return
    const start = a.home,
      x0 = cell(start)
    if (terrain[x0] || start.z > 47.9) return
    solid[x0] = 0
    const length = far
      ? 9.8 + 11.3 * random(a.id, 35 + 4 * variant)
      : (a.beast ? 1.72 : patrol(a) ? 1.65 : 1.029 * a.o.scale.y) *
        (0.846 + 0.52 * random(a.id, 66 + 4 * variant))
    const facing = a.restAngle + forward(a)
    const goal = far
      ? Math.PI * 2 * random(a.id, 14 + 4 * variant)
      : facing + (random(a.id, 26 + 4 * variant) - 0.5) * 1.973
    let end = x0,
      score = -1,
      read = 0,
      write = 1
    queue[0] = x0
    parent.fill(-1)
    parent[x0] = x0
    while (read < write) {
      const k = queue[read++]
      const p = point(k),
        dist = p.distanceTo(start)
      if (dist > length + 0.37) continue
      const yaw = Math.atan2(p.x - start.x, p.z - start.z)
      const host = far && a.body && seats.get(k)
      const repeated = previous.some(
        (other) =>
          (host && other.host === host) || p.distanceToSquared(other.points.at(-1)) < (far ? 10 : 0.5)
      )
      const fit =
        (host && host !== a.peer ? 1.64 : 0) -
        (repeated ? 5 : 0) +
        dist / length +
        0.294 * Math.cos(yaw - goal) +
        0.158 * Math.cos(yaw - facing) -
        0.133 * Math.abs(ground[k] - ground[x0])
      if (fit > score && dist > (far ? 5.2 : 1.044)) {
        score = fit
        end = k
      }
      for (const delta of dirs) {
        const j = k + delta
        if (parent[j] !== -1 || blocked(j) || Math.abs(ground[j] - ground[k]) > 0.312) continue
        if (
          Math.abs(delta) > n - 2 &&
          Math.abs(delta) !== n &&
          (blocked(k + Math.sign(delta) * n) || blocked(j - Math.sign(delta) * n))
        )
          continue
        parent[j] = k
        queue[write++] = j
      }
    }
    if (end === x0) return
    const route = []
    for (let k = end; k !== x0; k = parent[k]) route.push(point(k))
    route.push(start)
    // Remove the grid's right angles, then sample equal distances along
    // the resulting path. Reject a spline that cuts inside an obstacle.
    const path = [start]
    while (route.length > 1) {
      const i = route.findIndex((q) => clear(path.at(-1), q))
      if (i < 0 || i === route.length - 1) return
      path.push(route[i])
      route.length = i + 1
    }
    const curve = new T.CatmullRomCurve3(path)
    const span = curve.getLength()
    if (!far && span > length * 1.57) return
    const points = curve.getSpacedPoints(Math.ceil(span * 9))
    if (
      points.some(
        (p, i) =>
          (a.u === 392 && a.beast?.kind === 'boar' ? blocked(cell(p)) : terrain[cell(p)]) ||
          p.distanceToSquared(start) > (length + 1) ** 2 ||
          (i && !fits(points[i - 1], p))
      )
    )
      return
    const host = far && a.body ? seats.get(end) : undefined
    const turnTo = host
      ? Math.atan2(host.o.position.x - points.at(-1).x, host.o.position.z - points.at(-1).z)
      : undefined
    return { points, span, host, turnTo }
  }
}

function plan(route, a, animal, far) {
  const path = route(a, far) ?? (far ? route(a, false) : undefined)
  if (!path) return
  const s = a.o.scale.y
  const alternatives = [path]
  for (let v = 1; v < 3; v++) {
    const next = route(a, far, v, alternatives)
    if (next) alternatives.push(next)
  }
  for (const leg of alternatives) {
    leg.count = Math.max(2, Math.round(leg.span / (animal ? 1.182 * s : 0.429 * s)))
    leg.duration = leg.count * (animal ? 1.018 : 0.611)
    if (far && leg.span > 4) {
      // A guest delayed by a long crossing can use the clear first
      // strides of this same validated path and try the visit later.
      const n = Math.min(leg.points.length - 1, Math.ceil(10 * s))
      const span = (leg.span * n) / (leg.points.length - 1)
      const count = Math.max(2, Math.round((leg.count * span) / leg.span))
      leg.shortWalk = {
        points: leg.points.slice(0, n + 1),
        span,
        count,
        duration: count * (animal ? 1.018 : 0.611),
        host: undefined,
        turnTo: undefined,
      }
    }
  }
  return alternatives
}

// The shadow bake, shrub clearances and collision bodies outlive a
// change of pace. Reserve the union, but only advance the active routes.
export function routes(w, mode) {
  groundAnimals(w)
  const shapes = obstacles(w)
  const route = paths(w, shapes)
  const moving = new Set()
  w.walkingCast = []
  for (const a of w.cast) {
    const animal = a.beast && a.u && a.v && a.beast.kind !== 'bird'
    if (
      !animal &&
      !patrol(a) &&
      (!a.body || !['open', 'stand'].includes(a.pose) || a.carrier || a.crown || a.bather)
    )
      continue
    if (a.collider == null || Math.abs(a.o.rotation.x) + Math.abs(a.o.rotation.z) > 0.02) continue
    if (a.v > 974 || (a.u > 1376 && a.pose !== 'stand' && !patrol(a))) continue
    a.home = flat(a.o.position.x, a.o.position.z)
    a.radius = walkingRadius(a)
    a.restAngle = a.o.rotation.y
    const near = plan(route, a, animal, false)
    const roam = plan(route, a, animal, true)
    if (!near && !roam) continue
    a.paths = { near, roam }
    a.neighbours = shapes.filter(
      (b) => b.owner !== a.collider && Math.hypot(a.home.x - b.x, a.home.z - b.z) < b.r + 25
    )
    w.walkingCast.push(a)
    moving.add(a.collider)
  }
  w.blocks = w.blocks.filter((_, index) => !moving.has(index))
  setWalkMode(w, mode)
}

export function setWalkMode(w, mode) {
  w.motion = mode
  w.walkers = []
  w.lastWalk = 0
  for (const a of w.walkingCast) {
    if (a.route) {
      a.o.position.copy(a.route.origin)
      a.o.rotation.y = a.restAngle = a.route.homeYaw
      a.route = null
      a.stride = null
      a.tuck = 0
      if (a.greeting) {
        a.greeting.partner.greeting = null
        a.greeting = null
      }
    }
    const alternatives = a.paths[mode]
    if (!alternatives) continue
    a.route = {
      ...alternatives[0],
      alternatives,
      n: 0,
      homeYaw: a.restAngle,
      origin: a.o.position.clone(),
    }
    a.clock = 0
    a.queued = 0
    a.wait = 0.875 + random(a.id, 42) * (mode === 'roam' ? 7.3 : 12.25)
    w.walkers.push(a)
  }
}

function sample(path, u, out) {
  const f = clamp(u) * (path.points.length - 1),
    idx = Math.min(Math.floor(f), path.points.length - 2)
  return out.lerpVectors(path.points[idx], path.points[idx + 1], f - idx)
}
const here = new T.Vector3(),
  ahead = new T.Vector3(),
  sole = new T.Vector3(),
  midStep = new T.Vector3(),
  landing = new T.Vector3(),
  reverse = new T.Matrix4()
function bearing(a, u) {
  const path = a.route,
    sign = path.n % 2 === 0 ? 1 : -1
  sample(path, u - 0.042 * sign, here)
  sample(path, u + 0.042 * sign, ahead)
  return Math.atan2(ahead.x - here.x, ahead.z - here.z) - forward(a)
}
function footprint(a, marker, side, out) {
  const path = a.route
  const k = clamp(marker / path.count)
  const progress = path.n % 2 === 0 ? k : 1 - k
  const yaw = bearing(a, progress)
  sample(path, progress, out)
  out.x += side * Math.cos(yaw)
  out.z -= side * Math.sin(yaw)
}
function poseFeet(w, a, amount, t) {
  const path = a.route,
    scale = a.o.scale.y
  if (a.beast) {
    a.stride = { weight: amount, angle: t * TAU, length: (path.span / path.count / scale) * 0.53 }
    return
  }
  const swing = Math.cos(t * Math.PI),
    side = Math.sin(t * Math.PI)
  const feet = []
  a.o.updateMatrixWorld()
  reverse.copy(a.o.matrixWorld).invert()
  for (const leg of a.body.legs) {
    const p = leg.d < 0 ? 0 : 1
    const f = (t + p + 2) % 2
    // The left and right sole stay in world space during their support
    // phase. The other foot passes over it along a lifted arc.
    const s = clamp(f - 1)
    // Ease both lift and pitch out of the planted half of each step.
    const flight = Math.sin(s * Math.PI) ** 2
    const marker = Math.floor((t + p) / 2) * 2 - p + 0.5
    const offset = leg.ankle[0] * scale
    footprint(a, marker, offset, sole)
    if (s > 0) {
      // The tangent can turn through a right angle in a single swing.
      // Guide the foot around the bend with a quadratic arc between the
      // two fixed footprints instead of spinning it with the path normal.
      footprint(a, marker + 1, offset, midStep)
      footprint(a, marker + 2, offset, landing)
      const u = T.MathUtils.smoothstep(s, 0, 1)
      sole.lerp(midStep, u)
      midStep.lerp(landing, u)
      sole.lerp(midStep, u)
    }
    sole.y = w.height(sole.x, sole.z) + leg.ankle[1] * scale
    sole.applyMatrix4(reverse)
    feet.push({
      x: (sole.x - leg.ankle[0]) * amount,
      y: clamp(sole.y - leg.ankle[1] + flight * 0.127, -0.086, 0.213) * amount,
      z: clamp(sole.z - leg.ankle[2], -0.405, 0.405) * amount,
      pitch: amount * flight * Math.cos(s * Math.PI) * 0.375,
      lift: amount * flight * 0.127,
    })
  }
  a.stride = {
    feet,
    weight: amount,
    swing: swing * 0.444 * amount,
    shift: -0.033 * side * amount,
    rise: -(0.043 + 0.021 * Math.cos(t * TAU)) * amount,
    twist: 0.127 * swing * amount,
    chest: -0.195 * swing * amount,
  }
}
// Reserve only intersecting paths. The reservation lasts through the
// visit and the return, so a pause near the camera cannot invalidate
// a time prediction, and nobody has to back out of a narrow passage.
function overlap(a, b, room) {
  const path = a.route.points,
    other = b.route.points
  if (a.home.distanceToSquared(b.home) > (a.route.span + b.route.span + room) ** 2) return false
  for (const p of path)
    for (let j = 1; j < other.length; j++)
      if (gap2(other[j - 1], other[j], p.x, p.z) < room * room) return true
  return false
}
function crossing(w, a) {
  if (a.route.n % 2) return false
  for (const b of w.walkers) {
    if (a === b) continue
    const room = a.radius + b.radius + 0.018
    // All potential routes already clear every home position.
    if (!b.clock && !(b.route.n % 2)) {
      // A waiting visitor gets the next turn at a busy intersection.
      if (!b.queued || b.queued > w.lastWalk - 4) continue
      if (a.queued && b.queued >= a.queued) continue
    }
    if (overlap(a, b, room)) return true
  }
  return false
}

function walk(w, a, dt, eye) {
  const path = a.route,
    back = path.n % 2 === 1
  if (a.wait > 0) {
    a.wait -= dt
    return
  }
  const start = back ? 1 : 0
  const initial = unwrap(a.restAngle, bearing(a, start))
  const align = 0.39 + 0.374 * Math.abs(initial - a.restAngle)
  // Bound a single step by the remaining clearance, including frames
  // that end the initial turn. Ignore the visitor high above the ground.
  const distance = Math.hypot(a.o.position.x - eye.x, a.o.position.z - eye.z)
  const gap = distance - a.radius - 0.36
  const speed =
    eye.y > a.o.position.y + 2.1 * a.o.scale.y + 1.6
      ? 1
      : Math.min(ease(gap, -0.08, 0.78), (Math.max(0, gap) * path.duration) / (path.span * 0.26))
  if (speed < 0.01 && a.clock < align) return
  if (a.clock === 0) {
    if (crossing(w, a)) {
      a.queued ||= w.lastWalk
      // Try another destination on the next beat rather than repeatedly
      // attempting the same blocked path.
      const idx = path.alternatives.findIndex((leg) => leg.points === path.points)
      const next = path.alternatives[(idx + 1) % path.alternatives.length]
      const delayed = w.lastWalk - a.queued > 4.1 && next.shortWalk
      Object.assign(path, delayed || next)
      a.wait = 0.44 + 0.31 * random(a.id, path.n + 7)
      return
    }
  }
  a.queued = 0
  const turning = Math.min(dt, Math.max(0, align - a.clock))
  a.clock += turning + (dt - turning) * (a.clock < align + path.duration ? speed : 1)
  const elapsed = a.clock - align
  if (elapsed < 0) {
    if (a.beast) path.stampWeight = 1 - ease(a.clock, 0, align)
    a.o.rotation.y = a.restAngle + (initial - a.restAngle) * ease(a.clock, 0, align)
    return
  }
  const f = clamp(elapsed / path.duration)
  const u = back ? 1 - f : f
  const angle = unwrap(a.o.rotation.y, bearing(a, u))
  if (f < 1) {
    const q = sample(path, u, here)
    a.o.position.set(q.x, w.height(q.x, q.z), q.z)
    a.o.rotation.y += (angle - a.o.rotation.y) * (1 - Math.exp(-9.25 * dt))
    const amount = ease(f * path.count, 0, 0.591) * (1 - ease((f - 1) * path.count, -0.599, 0))
    poseFeet(w, a, amount, f * path.count)
    return
  }
  const dest = back ? 0 : 1
  const p = sample(path, dest, here)
  a.o.position.set(p.x, w.height(p.x, p.z), p.z)
  a.stride = null
  const target = back ? path.homeYaw : (path.turnTo ?? bearing(a, 1) + 0.471)
  const rest = unwrap(angle, target)
  const settle = 0.413 + 0.361 * Math.abs(rest - angle)
  if (a.beast) path.stampWeight = ease(elapsed - path.duration, 0, settle)
  // At a tight bend the walker still trails the path tangent when the
  // last foot lands. Carry that angular lag into the turn towards the
  // host, fading it completely by the original end of the visit.
  if (a.body) {
    path.arrivalLag ??= angle - a.o.rotation.y
    path.arrivalLag *= Math.exp(-9.25 * dt)
  }
  const facing = angle - (path.arrivalLag ?? 0)
  a.o.rotation.y = facing + (rest - facing) * ease(elapsed - path.duration, 0, settle)
  if (elapsed > path.duration + settle) {
    if (back) a.o.position.copy(path.origin)
    a.clock = 0
    path.arrivalLag = undefined
    path.n++
    a.wait = (w.motion === 'roam' ? 2.38 : 4.21) + random(a.id, path.n + 100) * 6.732
    a.restAngle = back ? path.homeYaw : a.o.rotation.y
    if (back) {
      Object.assign(path, path.alternatives[(path.n / 2) % path.alternatives.length])
    } else if (path.host && (path.host.greeting?.until ?? -1) <= w.lastWalk) {
      const start = w.lastWalk
      const until = start + 5.8
      a.wait = Math.max(a.wait, 6.1)
      a.greeting = { start, until, partner: path.host, lead: true }
      path.host.greeting = { start, until, partner: a, lead: false }
    }
  }
}
export function travel(w, t, eye) {
  const dt = Math.min(0.25, Math.max(0, t - (w.lastWalk ?? 0)))
  w.lastWalk = t
  for (const a of w.walkers) walk(w, a, dt, eye)
  for (const a of w.walkers) {
    if (!a.body) continue
    const { x, z } = a.o.position
    const scale = a.o.scale.y
    let gap = Math.hypot(eye.x - x, eye.z - z) - 0.31
    for (const b of a.neighbours) {
      const d2 = (x - b.x) ** 2 + (z - b.z) ** 2
      if (d2 < (scale + b.r) ** 2) gap = Math.min(gap, Math.sqrt(d2) - b.r)
    }
    for (const b of w.walkers) {
      if (b === a) continue
      const p = b.o.position
      gap = Math.min(gap, Math.hypot(x - p.x, z - p.z) - b.radius)
    }
    a.tuck = 1 - ease(gap / scale, 0.41, a.pose === 'open' ? 0.88 : 0.62)
  }
}
