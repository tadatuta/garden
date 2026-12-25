import * as T from 'three'
import { clamp, TAU } from '../paint.js'
import { random } from './rig.js'

const ease = T.MathUtils.smootherstep
const unwrap = (a, b) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a))
const flat = (x, z) => new T.Vector3(x, 0, z)
const forward = (a) => (a.beast ? Math.PI / 2 : 0)
const radius = 0.654
// Build a clearance field around the existing Rapier shapes. Local
// excursions and visits to other groups use the same walkable corridors.
function paths(w) {
  const step = 0.59,
    n = 249,
    m = 177
  const point = (i) => flat(((i % n) - 124) * step, (Math.floor(i / n) - 88) * step)
  const cell = (p) => (Math.round(p.z / step) + 88) * n + Math.round(p.x / step) + 124
  const solid = new Int32Array(n * m)
  let self = 0
  const blocked = (i) => solid[i] !== 0 && solid[i] !== self
  for (const [idx, [x, z, r]] of w.blocks.entries()) {
    const extent = r + radius
    const i0 = Math.max(0, Math.floor((x - extent) / step) + 124)
    const j0 = Math.max(0, Math.floor((z - extent) / step) + 88)
    for (let j = j0; j < m && j <= Math.ceil((z + extent) / step) + 88; j++)
      for (let i = i0; i < n && i <= Math.ceil((x + extent) / step) + 124; i++)
        if (((i - 124) * step - x) ** 2 + ((j - 88) * step - z) ** 2 < extent ** 2)
          solid[i + j * n] = solid[i + j * n] === 0 ? idx + 1 : -1
  }
  const ground = new Float32Array(n * m)
  for (let i = 0; i < solid.length; i++) {
    const { x, z } = point(i)
    ground[i] = w.height(x, z)
    if (ground[i] < 0.092 || Math.abs(x) > 71 || z > 48 || z < -49) solid[i] = -1
  }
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
    return true
  }
  // Seats for guests in the host's forward field of view. Prefer open
  // ground a couple of steps away from someone already in the tableau.
  const seats = new Map()
  if (w.motion === 'roam')
    for (const host of w.cast) {
      if (!host.body || host.collider == null || ['open', 'stand', 'ride'].includes(host.pose)) continue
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
    self = a.collider + 1
    const start = a.home,
      x0 = cell(start)
    if (blocked(x0) || start.z > 47.9) return
    const length = far
      ? 9.8 + 11.3 * random(a.id, 35 + 4 * variant)
      : (a.beast ? 1.72 : 1.029 * a.o.scale.y) * (0.846 + 0.52 * random(a.id, 66 + 4 * variant))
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
    if (points.some((p) => blocked(cell(p)))) return
    const host = far && a.body ? seats.get(end) : undefined
    const turnTo = host
      ? Math.atan2(host.o.position.x - points.at(-1).x, host.o.position.z - points.at(-1).z)
      : undefined
    return { points, span, host, turnTo }
  }
}

export function routes(w, mode) {
  w.motion = mode
  w.walkers = []
  if (mode === 'posed') return
  const route = paths(w),
    moving = new Set()
  for (const a of w.cast) {
    const animal = a.beast && a.u && a.v && a.beast.kind !== 'bird'
    if (!animal && (!a.body || !['open', 'stand'].includes(a.pose) || a.carrier || a.crown)) continue
    if (a.collider == null || Math.abs(a.o.rotation.x) + Math.abs(a.o.rotation.z) > 0.02) continue
    if (a.v > 974 || (a.u > 1376 && a.pose !== 'stand')) continue
    a.home = flat(a.o.position.x, a.o.position.z)
    a.restAngle = a.o.rotation.y
    const far = mode === 'roam'
    const path = route(a, far) ?? (far ? route(a, false) : undefined)
    if (!path) continue
    const s = a.o.scale.y
    const alternatives = [path]
    for (let v = 1; v < 3; v++) {
      const next = route(a, far, v, alternatives)
      if (next) alternatives.push(next)
    }
    for (const leg of alternatives) {
      leg.count = Math.max(2, Math.round(leg.span / (animal ? 1.182 * s : 0.429 * s)))
      leg.duration = leg.count * (animal ? 1.018 : 0.611)
    }
    a.route = {
      ...path,
      alternatives,
      n: 0,
      homeYaw: a.restAngle,
      origin: a.o.position.clone(),
    }
    a.clock = 0
    a.wait = 0.875 + random(a.id, 42) * (far ? 7.3 : 12.25)
    a.stride = null
    w.walkers.push(a)
    moving.add(a.collider)
  }
  w.blocks = w.blocks.filter((_, index) => !moving.has(index))
}

function sample(path, u, out) {
  const f = clamp(u) * (path.points.length - 1),
    idx = Math.min(Math.floor(f), path.points.length - 2)
  return out.lerpVectors(path.points[idx], path.points[idx + 1], f - idx)
}
const here = new T.Vector3(),
  ahead = new T.Vector3(),
  sole = new T.Vector3(),
  reverse = new T.Matrix4()
function bearing(a, u) {
  const path = a.route,
    sign = path.n % 2 === 0 ? 1 : -1
  sample(path, u - 0.042 * sign, here)
  sample(path, u + 0.042 * sign, ahead)
  return Math.atan2(ahead.x - here.x, ahead.z - here.z) - forward(a)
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
    const flight = Math.sin(s * Math.PI)
    const marker = Math.floor((t + p) / 2) * 2 - p + 0.5 + 2 * ease(s, 0, 1)
    const k = clamp(marker / path.count)
    const progress = path.n % 2 === 0 ? k : 1 - k
    const yaw = bearing(a, progress)
    sample(path, progress, sole)
    sole.x += leg.ankle[0] * scale * Math.cos(yaw)
    sole.z -= leg.ankle[0] * scale * Math.sin(yaw)
    sole.y = w.height(sole.x, sole.z) + leg.ankle[1] * scale
    sole.applyMatrix4(reverse)
    feet.push({
      x: (sole.x - leg.ankle[0]) * amount,
      y: clamp(sole.y - leg.ankle[1] + flight * 0.127, -0.086, 0.213) * amount,
      z: clamp(sole.z - leg.ankle[2], -0.405, 0.405) * amount,
      pitch: amount * flight * Math.cos(s * Math.PI) * 0.375,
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
// Check an entire crossing before the first step. A later walker waits
// on the bank, where both feet can stay planted, instead of being pushed
// sideways on the path. Outbound and return trips are booked separately.
const walkerA = new T.Vector3(),
  walkerB = new T.Vector3()
function forecast(a, seconds, out) {
  if (!a.clock && seconds === 0) return out.copy(a.o.position)
  const path = a.route
  const f = clamp((a.clock + seconds - a.turnTime) / path.duration)
  return sample(path, path.n % 2 ? 1 - f : f, out)
}
function crossing(w, a) {
  const path = a.route
  const horizon = a.turnTime + path.duration
  for (const b of w.walkers) {
    if (b === a) continue
    const moving = b.clock > 0
    if (!moving && b.route.n % 2 === 0) continue
    const room =
      Math.min(1.24, Math.max(0.66, (a.o.scale.y + b.o.scale.y) * 0.266)) +
      (a.beast || b.beast ? 0.22 : 0)
    const reach = path.span + (moving ? b.route.span : 0) + room
    if (a.o.position.distanceToSquared(b.o.position) > reach * reach) continue
    const until = moving ? Math.max(horizon, b.turnTime + b.route.duration - b.clock) : horizon
    for (let t = 0; t <= until + 0.14; t += 0.14) {
      const p = forecast(a, t, walkerA)
      const q = moving ? forecast(b, t, walkerB) : b.o.position
      if ((p.x - q.x) ** 2 + (p.z - q.z) ** 2 < room * room) return true
    }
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
  const speed =
    1 - ease(clamp(1.34 - Math.hypot(a.o.position.x - eye.x, a.o.position.z - eye.z)), 0.14, 0.913)
  if (speed < 0.01 && a.clock < align) return
  if (a.clock === 0) {
    a.turnTime = align
    if (crossing(w, a)) {
      a.wait = 0.44 + 0.31 * random(a.id, path.n + 7)
      return
    }
  }
  a.clock += dt * (a.clock >= align && a.clock < align + path.duration ? speed : 1)
  const elapsed = a.clock - align
  if (elapsed < 0) {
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
  a.o.rotation.y = angle + (rest - angle) * ease(elapsed - path.duration, 0, settle)
  if (elapsed > path.duration + settle) {
    if (back) a.o.position.copy(path.origin)
    a.clock = 0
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
}
