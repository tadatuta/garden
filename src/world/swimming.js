import * as T from 'three'
import { expression, plant } from './acting.js'
import { terrainY } from './grove.js'
import { rippleFragment } from './ripples.js'
import { blink, pivot, pulse, random } from './rig.js'

const tau = 2 * Math.PI
const { smoothstep } = T.MathUtils
const at = new T.Vector3(),
  dir = at.clone(),
  old = at.clone(),
  origin = at.clone(),
  shift = at.clone(),
  neck = [0, 0, 0],
  nod = new T.Matrix4(),
  identity = new T.Matrix4(),
  portrait = new T.Matrix4(),
  waist = new T.Vector3(),
  lip = new T.Vector3(),
  restingFace = Array.from({ length: 9 }, () => new T.Matrix4()),
  q = new T.Quaternion()

function poolExchange(w, group) {
  const settled = group.filter((a) => a.bather.gesture && !a.bather.run)
  let best = Infinity,
    diver,
    watcher
  for (const a of settled) {
    if (a.crown) continue
    const { position, scale } = a.o
    const { yaw } = a.bather
    const x = position.x + 0.68 * scale.y * Math.sin(yaw),
      z = position.z + 0.68 * scale.y * Math.cos(yaw)
    if (w.height(x, z) > -0.32) continue
    if (w.blocks.some(([bx, bz, r]) => Math.hypot(x - bx, z - bz) < r + 0.27 * scale.y)) continue
    if (
      group.some(
        (b) =>
          b !== a && Math.hypot(x - b.o.position.x, z - b.o.position.z) < 0.43 * (scale.y + b.o.scale.y)
      )
    )
      continue
    for (const b of settled) {
      if (a === b) continue
      const ray = dir.subVectors(a.o.position, b.o.position).setY(0)
      const gap = ray.length()
      if (gap < 1.05 || gap > 2.9) continue
      const angle = Math.atan2(ray.x, ray.z) - b.bather.yaw
      const facing = Math.cos(angle)
      if (facing < 0.48) continue
      const painted = Math.hypot((a.u - 826) * 0.08, (a.v - 441) * 0.12)
      const score = painted + gap * 0.55 - facing - (a.pose === 'swim' ? 0.32 : 0)
      if (score >= best) continue
      best = score
      diver = a
      watcher = b
    }
  }
  if (!diver) return
  const exchange = {
    diver,
    watcher,
    period: 9.8 + 2.2 * random(diver.id, 75),
    point: new T.Vector3(),
    time: -Infinity,
  }
  diver.bather.exchange = watcher.bather.exchange = exchange
  return exchange
}

// Swim lanes are inscribed in disjoint discs. The stem of a fruit, a
// neighbour, or the bank can turn an excursion into treading water.
export function bathers(w, mode) {
  const group = (w.swimmers = w.cast.filter(
    (a) =>
      a.body?.arms &&
      a.o.parent === w.scene &&
      a.u > 430 &&
      a.u < 1376 &&
      a.o.position.y < -0.3 &&
      ((a.v >= 296 && a.v <= 326) ||
        (a.v >= 429 && a.v <= 469) ||
        (a.u >= 688 && a.u <= 754 && a.v >= 617 && a.v <= 631))
  ))
  // The large spiked bulb actually occupies the water at the painted
  // coordinates. Move only obstructed starts, to the closest free water.
  for (const a of group) {
    const p = a.o.position,
      size = a.o.scale.y
    const clear = (x, z) =>
      !w.blocks.some(([u, v, r]) => (u - x) ** 2 + (v - z) ** 2 < (r + 0.49 * size) ** 2)
    const packed = group.some(
      (b) =>
        b !== a && Math.hypot(p.x - b.o.position.x, p.z - b.o.position.z) < 0.44 * (size + b.o.scale.y)
    )
    if (!packed && clear(p.x, p.z) && w.height(p.x, p.z) < -0.12) continue
    outer: for (let i = 1; i < 82; i++)
      for (let j = 0; j < 48; j++) {
        const angle = (tau * j) / 48
        const x = p.x + 0.17 * i * Math.sin(angle),
          z = p.z + 0.17 * i * Math.cos(angle)
        if (w.height(x, z) > -0.22 || !clear(x, z)) continue
        if (
          group.some(
            (b) =>
              b !== a &&
              Math.hypot(x - b.o.position.x, z - b.o.position.z) <
                (i < 17 ? 0.61 : 0.49) * (size + b.o.scale.y)
          )
        )
          continue
        p.set(x, p.y, z)
        break outer
      }
  }
  // Refit lanes from the original waterline, never from a swimmer's
  // current stroke. Only the lane state changes, not the wake mesh.
  const starts = group.map(({ o }) => ({ point: o.position.clone(), yaw: o.rotation.y }))
  const pool = { height: w.height, ground: w.ground, blocks: w.blocks.slice() }
  w.setSwimMode = (pace) => {
    group.forEach(({ o }, i) => {
      o.position.copy(starts[i].point)
      o.rotation.y = starts[i].yaw
    })
    lanes(pool, group, pace)
  }
  w.setSwimMode(mode)
  const drinkers = (w.drinkers = w.cast
    .filter((a) => a.beast?.lip || a.beast?.billTip)
    .map((actor) => ({
      actor,
      point: new T.Vector3(),
      raised: false,
      time: -Infinity,
    })))
  const paddles = (w.paddles = w.cast
    .filter((a) => a.beast?.paddle)
    .flatMap((actor) => {
      const { point, first, period } = actor.beast.paddle
      return [1, -1].map((side) => ({
        actor,
        period,
        at: first + (side === 1 ? 0 : period / 2),
        source: new T.Vector3(point[0], point[1], side * point[2]),
        hit: new T.Vector3(),
        last: -1,
      }))
    }))
  // A single, smaller ring as each animal splashes back down.
  for (const actor of w.cast) {
    if (!actor.beast?.skip) continue
    paddles.push({ actor, ...actor.beast.skip, source: new T.Vector3(), hit: new T.Vector3(), last: -1 })
  }
  const trails = (w.trails = w.cast
    .filter((a) => a.beast?.fin)
    .map((actor) => ({
      actor,
      hit: new T.Vector3(),
      time: -Infinity,
      side: 0,
      edge: null,
    })))
  if (!group.length && !drinkers.length && !paddles.length && !trails.length) return
  // One draw call. Rings stay at the point of entry as the swimmer glides away.
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 p,place;varying float amp;
   void main(){p=uv-.5;amp=instanceMatrix[1].y;
   vec4 hit=instanceMatrix*vec4(position,1.);
   place=hit.xz;
   gl_Position=projectionMatrix*viewMatrix*hit;}`,
    fragmentShader: rippleFragment,
  })
  const rings = (w.wakes = new T.InstancedMesh(
    new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
    material,
    group.length * 2 + drinkers.length + paddles.length + trails.length + 1
  ))
  rings.name = 'Круги на воде'
  rings.frustumCulled = false
  rings.count = 0
  w.scene.add(rings)
}

function lanes(w, group, mode) {
  for (const a of group) {
    const { position: p, scale: s } = a.o
    let room = 3.3
    for (const b of group)
      if (b !== a) room = Math.min(room, p.distanceTo(at.copy(b.o.position).setY(p.y)) * 0.5)
    for (const [x, z, r] of w.blocks) room = Math.min(room, Math.hypot(x - p.x, z - p.z) - r)
    for (let i = 0; i < 12; i++)
      for (let d = 0.2; d < room; d += 0.21)
        if (w.height(p.x + d * Math.sin((i * tau) / 12), p.z + d * Math.cos((i * tau) / 12)) > -0.13) {
          room = d
          break
        }
    const open = mode === 'roam' && !a.crown
    const lane = Math.max(0, room - 1.03 * s.y)
    const radius = mode === 'posed' ? 0 : Math.min(open ? 2.2 : 0.074, lane)
    const reach = smoothstep(room / s.y, 0.32, 1.19)
    a.bather = {
      home: p.clone(),
      yaw: a.o.rotation.y,
      period: 2.52 + 1.51 * random(a.id, 73),
      gesture: a.u >= 803 && a.u <= 1021 && a.v >= 429 && a.v <= 469 ? 2 * random(a.id, 74) - 1 : 0,
      travel: 0,
      radius,
      reach,
      effort: open ? 0.36 + 0.64 * reach : mode === 'near' ? 0.29 : 0.08,
      open,
      run: open && radius > 0.32,
      ripples: [new T.Vector3(), new T.Vector3()],
    }
  }
  // A guest near one shore may have an entire empty bay on the other
  // side. Fit an offset circle tangent to the starting position. Reserve
  // the entire lane before considering the next swimmer, including turns.
  if (mode === 'roam')
    for (const a of group) {
      const s = a.bather,
        scale = a.o.scale.y
      if (!s.open || s.run || s.reach < 0.22) continue
      const p = a.o.position
      const nearby = w.blocks.filter(([x, z, r]) => Math.hypot(x - p.x, z - p.z) < r + 5)
      search: for (const radius of [1.39, 1.07, 0.83, 0.61, 0.44]) {
        for (let k = 0; k < 16; k++) {
          const yaw = s.yaw + (Math.ceil(k / 2) * (k % 2 ? 1 : -1) * tau) / 16
          const x = p.x - radius * Math.cos(yaw),
            z = p.z + radius * Math.sin(yaw)
          if (
            group.some((b) => {
              if (b === a) return false
              const t = b.bather
              const min = radius + t.radius + 0.67 * (scale + b.o.scale.y)
              return (x - t.home.x) ** 2 + (z - t.home.z) ** 2 < min * min
            })
          )
            continue
          if (
            nearby.some(([bx, bz, r]) => (x - bx) ** 2 + (z - bz) ** 2 < (radius + 0.91 * scale + r) ** 2)
          )
            continue
          let clear = true
          for (let j = 0; j < 20; j++) {
            const turn = (j * tau) / 20
            const dx = x + radius * Math.cos(turn),
              dz = z - radius * Math.sin(turn)
            if (
              w.height(dx, dz) > -0.18 ||
              w.height(dx + 0.68 * scale * Math.sin(turn), dz + 0.68 * scale * Math.cos(turn)) > -0.13
            ) {
              clear = false
              break
            }
          }
          if (!clear) continue
          s.home.set(x, p.y, z)
          s.radius = radius
          s.yaw = yaw
          s.run = true
          s.effort = Math.max(0.73, s.effort)
          break search
        }
      }
    }
  const exchange = poolExchange(w, group)
  for (const a of group) {
    const s = a.bather
    // In a crowded pocket, tread water with the elbows beside the ribs.
    // A swimmer who found an offset lane can still take a full stroke.
    s.tread = s.run ? 0 : 1 - smoothstep(s.reach, 0.3, 0.58)
    if (!s.gesture || s.run || a.pose === 'swim' || exchange?.diver === a) continue
    // The painted pool has three groups with exposed waists, separated
    // by low heads. A bird or fruit must stay balanced above the water.
    const cluster = Math.min(
      Math.hypot((a.u - 832) / 32, (a.v - 438) / 12),
      Math.hypot((a.u - 889) / 36, (a.v - 453) / 16),
      Math.hypot((a.u - 978) / 32, (a.v - 456) / 15)
    )
    if (!a.crown && cluster > 1.13) continue
    // The basin is shallow. Keep both soles in place while the hips
    // shift between them. The knees bend outwards under the surface.
    const { x, z } = s.home
    const floor = (x, z) => (w.ground ? terrainY(w.ground, x, z) : w.height(x, z))
    if (floor(x, z) > -0.35) continue
    const frame = new T.Matrix4().makeRotationY(s.yaw).scale(a.o.scale).setPosition(x, 0, z)
    s.feet = a.body.legs.map(({ d, ankle }) => {
      // In this low squat, placing the heels directly below the hips
      // folds the shins onto the tops of the feet. Set the heels ahead
      // of the pelvis and turn the toes out with the knees.
      const p = new T.Vector3(0.154 * d, 0, 0.287 + d * 0.016).applyMatrix4(frame)
      p.y = floor(p.x, p.z) + a.o.scale.y * ankle[1]
      const foot = frame
        .clone()
        .multiply(new T.Matrix4().makeRotationY(0.21 * d))
        .setPosition(p)
      foot.multiply(new T.Matrix4().makeTranslation(-ankle[0], -ankle[1], -ankle[2]))
      return { foot, pole: [0.35 * d, 0, 1] }
    })
    s.shoulder = 0.358 + 0.079 * (1 - smoothstep(cluster, 0.25, 1.2)) + 0.017 * s.gesture
  }
}

export function swim(w, t, eye) {
  for (const a of w.swimmers) {
    const {
      o,
      phase,
      body: { theta },
      bather: s,
    } = a
    if (s.exchange?.diver === a) s.exchange.age = (t + 0.6) % s.exchange.period
    const dt = Math.min(0.25, t - (s.last ?? t))
    s.last = t
    const gap = eye.distanceToSquared(at.copy(o.position).setY(eye.y))
    const beat = (s.beat = (t * tau) / s.period + phase)
    // Pull lifts the chin. Heels draw up before the faster kick and glide.
    const pull = (s.pull = 0.5 - 0.5 * Math.cos(beat))
    s.kick = (0.5 - 0.5 * Math.cos(beat - 0.63)) ** 2
    // Positive local Z is the chest direction. Advance on the kick,
    // then coast; never reverse during a recovery or a turn.
    s.travel += dt * smoothstep(gap, 0.75, 2.9) * (0.79 + 0.56 * s.kick)
    const excursion = (s.travel / (s.period * (3.6 + 2.7 * s.radius))) * tau
    const angle = s.yaw - excursion
    const yaw = s.run ? angle : s.yaw + 0.096 * Math.sin(beat * 0.51)
    const tilt = (s.tilt =
      (s.feet ? 0.099 + 0.057 * s.gesture + 0.049 * pull : 0.16 + (0.76 - 0.23 * pull) * s.effort) -
      theta)
    const height =
      (s.feet
        ? s.shoulder + 0.013 * Math.sin(0.5 * beat) - 0.009 * pull
        : 0.119 + 0.092 * pull * s.effort + 0.02 * Math.sin(0.5 * beat)) -
      a.body.pelvis -
      0.49 * Math.cos(theta + tilt)
    o.position.set(
      s.home.x + s.radius * Math.cos(angle),
      height * o.scale.y,
      s.home.z - s.radius * Math.sin(angle)
    )
    o.rotation.y = yaw
  }
}
function followDip(a, level) {
  const {
    b,
    o,
    body: { face, hips, pelvis },
    bather: { exchange },
  } = a
  const age = exchange.age
  if (!Number.isFinite(age) || age > 3.43) return
  const diving = exchange.diver === a
  const dip = diving ? pulse(age, 0.93, 1.65, 1.82, 2.5) : 0
  const intake = diving ? pulse(age, 2.01, 2.28, 2.43, 2.91) : 0
  const watching = diving ? pulse(age, 2.29, 2.67, 3, 3.43) : pulse(age, 0.72, 1.18, 2.83, 3.39)
  const answer = diving ? 0 : pulse(age, 2.36, 2.63, 2.85, 3.34)
  const focus = Math.max(dip, intake, watching)
  if (!focus) return
  const { slot, h } = face
  const [x, y, z] = face.origin
  const neckPoint = a.body.neck ?? [x, y - 0.108, z - 0.018]
  const turn = diving ? watching : pulse(age, 0.96, 1.39, 2.93, 3.43)
  // Counter the forward lean at the neck so the eyes stay above the surface.
  at.fromArray(neckPoint).applyMatrix4(b[2]).toArray(neck)
  pivot(nod, identity, neck, -0.38 * dip - 0.12 * intake + 0.1 * answer)
  for (let i = slot; i <= slot + 9; i++) b[i].premultiply(nod)
  if (dip) {
    waist
      .set(hips, pelvis + 0.05, 0)
      .applyMatrix4(b[1])
      .toArray(neck)
    lip
      .set(0, -0.5 * h, 0.73 * h)
      .applyMatrix4(face.frame)
      .applyMatrix4(b[slot])
    at.copy(lip).sub(waist)
    const reach = Math.hypot(at.y, at.z)
    const tilt = Math.acos(T.MathUtils.clamp((level - waist.y - 0.013) / reach, -1, 1))
    const bend = dip * T.MathUtils.clamp(tilt - Math.atan2(at.z, at.y), 0, 0.83)
    pivot(nod, identity, neck, bend)
    for (let i = 2; i <= slot + 9; i++) b[i].premultiply(nod)
    lip.applyMatrix4(nod).applyMatrix4(o.matrixWorld)
    if (lip.y <= 0.002 && a.last - exchange.time > 3.43) {
      exchange.point.copy(lip).setY(0.008)
      exchange.time = a.last
    }
  }
  const other = diving ? exchange.watcher : exchange.diver
  portrait.multiplyMatrices(b[slot], face.frame).premultiply(o.matrixWorld).invert()
  at.copy(other.o.position)
    .setY(diving ? 0.3 : 0.29 * (1 - pulse(age, 0.98, 1.68, 1.85, 2.45)))
    .applyMatrix4(portrait)
  const lookX = T.MathUtils.clamp(Math.atan2(at.x, at.z), -0.9, 0.9)
  at.fromArray(neckPoint).applyMatrix4(b[2]).toArray(neck)
  pivot(nod, identity, neck, 0, 0.22 * turn * lookX)
  for (let i = slot; i <= slot + 9; i++) b[i].premultiply(nod)
  for (let i = 0; i < 9; i++) restingFace[i].copy(b[slot + 1 + i])
  expression(
    b,
    face,
    Math.max(blink(a.last, a.id), 0.96 * dip, diving ? 0.73 * pulse(age, 2.14, 2.19, 2.25, 2.4) : 0),
    lookX,
    diving ? -0.36 * dip : -0.49 * watching * (1 - answer),
    0.4 * intake + 0.34 * answer - 0.38 * dip,
    0.44 * answer + 0.28 * watching,
    0.61 * intake + 0.12 * answer
  )
  for (let i = 0; i < 9; i++) {
    const e = b[slot + 1 + i].elements
    for (let j = 0; j < 16; j++) e[j] = T.MathUtils.lerp(restingFace[i].elements[j], e[j], focus)
  }
}
// Orient a bind segment from an already solved joint, preserving its
// exact length. Water depth constrains the vertical component of each bone.
function paddle(m, start, end, from, angle, depth) {
  origin.fromArray(start)
  old.fromArray(end).sub(origin)
  const l = old.length(),
    dy = T.MathUtils.clamp(depth - from.y, -l * 0.94, l * 0.94),
    span = Math.sqrt(l * l - dy * dy)
  dir.set(Math.sin(angle) * span, dy, Math.cos(angle) * span)
  q.setFromUnitVectors(old.normalize(), shift.copy(dir).normalize())
  m.makeRotationFromQuaternion(q)
  m.setPosition(shift.copy(origin).applyMatrix4(m).negate().add(from))
  from.add(dir)
}
function armBeat(s, side) {
  return s.beat + side * (1 - s.effort) * (0.68 + 0.22 * s.gesture)
}
export function stroke(a) {
  const {
    b,
    body: { arms, legs, face },
    bather: s,
    o,
  } = a
  const level = -o.position.y / o.scale.y
  if (s.gesture) {
    const [x, y, z] = face.origin
    const head = face.slot
    at.fromArray(a.body.neck ?? [x, y - 0.108, z - 0.018])
      .applyMatrix4(b[2])
      .toArray(neck)
    // The chin lifts just after the shoulders load. The face and its
    // expression joints follow the same rotation about the base of the neck.
    const breath = 0.5 - 0.5 * Math.cos(s.beat - 0.28)
    const pitch = (0.031 - 0.092 * breath) * (0.46 + 0.36 * s.effort + 0.18 * s.gesture)
    pivot(nod, identity, neck, pitch, 0, s.gesture * 0.018 * Math.sin(s.beat))
    for (let i = head; i <= head + 9; i++) b[i].premultiply(nod)
  }
  if (s.exchange) followDip(a, level)
  if (a.crown && s.gesture) {
    const [x, y, z] = face.origin
    a.crown.position
      .set(x, y + 0.124, z)
      .applyMatrix4(b[face.slot])
      .applyMatrix4(o.matrixWorld)
  }
  for (const { d, id: i, finger, shoulder, elbow, wrist, knuckle } of arms) {
    const f = armBeat(s, d)
    const sweep = (1 - Math.cos(f)) * 0.5,
      recover = Math.sin(f)
    const power = s.reach * 0.86 + 0.14
    const down = 0.044 + 0.059 * sweep + 0.021 * recover + 0.08 * s.tread
    const spread = s.feet
      ? 1.28 + 0.54 * sweep
      : T.MathUtils.lerp(
          0.13 + power * (0.25 + 1.85 * sweep + 0.26 * recover),
          1.3 + 0.56 * sweep + 0.13 * recover,
          s.tread
        )
    at.fromArray(shoulder).applyMatrix4(b[2])
    if (s.gesture) {
      // The shoulder blade slides over the ribs before the elbow opens.
      // The movement stays shallow in the cluster along the bank.
      const slide = (0.24 + 0.46 * s.reach) * (0.77 + 0.23 * d * s.gesture)
      at.y += slide * (0.021 * sweep - 0.009 * recover)
      at.z += slide * (0.027 * recover - 0.016 * sweep)
    }
    paddle(b[i], shoulder, elbow, at, d * spread, s.feet ? level + 0.208 - 0.014 * sweep : level - down)
    paddle(
      b[i + 1],
      elbow,
      wrist,
      at,
      d *
        (s.feet
          ? 0.18 + power * (0.59 * recover - 0.21 * sweep)
          : -0.31 + power * (0.79 * recover - 0.38 * sweep)),
      level - (s.feet ? 0.013 + 0.027 * sweep : 0.031 + 0.068 * sweep)
    )
    pivot(b[i + 2], b[i + 1], wrist, 0.069 + 0.19 * sweep, d * recover * 0.23, d * 0.12)
    pivot(b[finger], b[i + 2], knuckle, 0.099, 0, -0.12 * d)
  }
  if (s.feet) {
    portrait.copy(o.matrixWorld).invert()
    for (const { d, thigh: i, hip, knee, ankle } of legs) {
      const { foot, pole } = s.feet[d < 0 ? 0 : 1]
      b[i + 2].multiplyMatrices(portrait, foot)
      plant(b, i, hip, knee, ankle, b[1], b[i + 2], pole)
    }
    return
  }
  for (const { d, thigh: i, hip, knee, ankle } of legs) {
    const thrust = s.effort
    const phase = s.beat - 0.63 + d * s.gesture * (0.38 - 0.24 * thrust)
    const fold = s.gesture ? (0.5 - 0.5 * Math.cos(phase)) ** 2 : s.kick
    const draw = s.gesture ? (0.5 - 0.5 * Math.cos(phase + 0.19)) ** 2 : fold
    const point = s.gesture ? (0.5 - 0.5 * Math.cos(phase - 0.32)) ** 2 : fold
    pivot(b[i], b[1], hip, 0.18 + thrust * (1.02 - 0.78 * draw), 0, d * (0.08 + 0.31 * draw) * thrust)
    pivot(b[i + 1], b[i], knee, 0.19 + thrust * (0.16 + 1.11 * fold), d * 0.25 * fold, 0)
    pivot(b[i + 2], b[i + 1], ankle, 0.38 - 0.29 * point, -d * 0.33 * fold, 0)
  }
}
const matrix = new T.Matrix4()
export function wakes(w, t, eye) {
  if (!w.wakes) return
  let n = 0
  for (const a of w.swimmers) {
    const s = a.bather
    const exchange = s.exchange
    if (exchange?.diver === a) {
      const age = (t - exchange.time) / 1.08
      const p = exchange.point
      if (age >= 0 && age < 1 && p.distanceToSquared(eye) < 24 ** 2) {
        const span = (0.09 + 0.58 * age) * a.o.scale.y
        matrix.makeScale(span, 0.63 * (1 - age) ** 2, span * 0.88).setPosition(p)
        w.wakes.setMatrixAt(n++, matrix)
      }
    }
    for (const { d, wrist, id } of a.body.arms) {
      const p = s.ripples[d === -1 ? 0 : 1]
      const beat = armBeat(s, d) / tau
      const lap = Math.floor(beat)
      if (p.lap !== lap) {
        p.fromArray(wrist)
          .applyMatrix4(a.b[id + 1])
          .applyMatrix4(a.o.matrixWorld)
        p.y = 0.009
        if (d > 0 && p.lap !== undefined && p.distanceToSquared(eye) < 36)
          w.pitSound?.(p.x, p.z, 'paddle')
        p.lap = lap
      }
      const f = (beat - lap) * 1.37
      if (f >= 1 || p.distanceToSquared(eye) > 36 ** 2) continue
      const span = (0.11 + f * 0.92) * a.o.scale.y
      matrix.makeScale(span, (1 - f) ** 2 * (0.44 + 0.56 * s.effort), span * 0.89).setPosition(p)
      w.wakes.setMatrixAt(n++, matrix)
    }
  }
  // At the pool a swallow leaves a ring where the wet lip touched.
  // Latch the point in world space, even if the head turns mid-ripple.
  for (const sip of w.drinkers ?? []) {
    const { actor: a, point: p } = sip
    const tip = a.beast.billTip
    // The bill skims and then dips below the surface. Latch it once,
    // resetting only after it clears the water on the return stroke.
    if (tip) at.fromArray(tip).applyMatrix4(a.b[3]).applyMatrix4(a.o.matrixWorld)
    const contact = tip ? at.y < (sip.raised ? 0.055 : 0.006) : !a.stride && a.beast.sip > 0.26
    if (contact && !sip.raised) {
      if (!tip) at.fromArray(a.beast.lip).applyMatrix4(a.b[4]).applyMatrix4(a.o.matrixWorld)
      if (tip || Math.abs(at.y) < 0.035) {
        p.copy(at).setY(0.008)
        sip.time = t
        sip.raised = true
        if (tip && p.distanceToSquared(eye) < 25) w.pitSound?.(p.x, p.z, 'sip')
      }
    }
    if (!contact) sip.raised = false
    const age = (t - sip.time) / 1.24
    if (age < 0 || age >= 1 || p.distanceToSquared(eye) > 24 ** 2) continue
    const diameter = (0.092 + age * (1.16 - 0.23 * age)) * (a.beast.kind === 'duck' ? 0.56 : 1)
    matrix.makeScale(diameter, 0.82 * (1 - age) ** 2, diameter * 0.93).setPosition(p)
    w.wakes.setMatrixAt(n++, matrix)
  }
  // One stroke per foot. Fix the centre where the web pushed off,
  // even as the breast glides ahead and the foot folds for recovery.
  for (const stroke of w.paddles) {
    const { at, period, actor, hit, source } = stroke
    if (t < at) continue
    const lap = Math.floor((t - at) / period)
    const age = (t - at - lap * period) / Math.min(period, 1.38)
    if (age >= 1 || eye.distanceToSquared(actor.o.position) > 32 ** 2) continue
    if (lap !== stroke.last) {
      hit.copy(source).applyMatrix4(actor.b[1]).applyMatrix4(actor.o.matrixWorld)
      hit.y = 0.006
      stroke.last = lap
      if (age < 0.09 && hit.distanceToSquared(eye) < 16)
        w.pitSound?.(hit.x, hit.z, stroke.scale ? 'fin' : 'web')
    }
    const size =
      (0.19 + age * (1.51 - 0.28 * age)) * (stroke.scale ? 0.32 * stroke.scale : actor.o.scale.y)
    matrix.makeScale(size, 0.68 * (1 - age) ** 2, size * 0.94).setPosition(hit)
    w.wakes.setMatrixAt(n++, matrix)
  }
  // Only a change in the direction of the caudal fin pushes a fresh
  // ridge outwards. Measure it in body space, separately from head turns.
  for (const trail of w.trails) {
    const { actor: a, hit } = trail
    const { tip, bone, width } = a.beast.fin
    if (eye.distanceToSquared(a.o.position) > 22 ** 2) {
      trail.side = 0
      trail.edge = null
      continue
    }
    at.fromArray(tip).applyMatrix4(a.b[bone])
    if (!trail.side) {
      if (trail.edge == null) trail.edge = at.z
      if (Math.abs(at.z - trail.edge) < 0.012) continue
      trail.side = Math.sign(at.z - trail.edge)
    }
    const delta = (at.z - trail.edge) * trail.side
    if (delta > 0) trail.edge = at.z
    if (delta < -0.012) {
      trail.side *= -1
      trail.edge = at.z
      at.applyMatrix4(a.o.matrixWorld)
      if (t > trail.time + 0.64 && Math.abs(at.y) < 0.29 && Math.abs(trail.edge) > 0.067) {
        hit.copy(at).setY(0.008)
        trail.time = t
        if (hit.distanceToSquared(eye) < 16) w.pitSound?.(hit.x, hit.z, 'fin')
      }
    }
    const age = (t - trail.time) / 1.06
    if (age < 0 || age >= 1) continue
    const span = (0.17 + age * (1.43 - 0.33 * age)) * width * a.o.scale.y
    matrix.makeScale(span, 0.59 * (1 - age) ** 2, span * 0.82).setPosition(hit)
    w.wakes.setMatrixAt(n++, matrix)
  }
  w.wakes.count = n
  w.wakes.instanceMatrix.needsUpdate = true
}
