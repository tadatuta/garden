import { courses } from './pasture.js'
import { terrainY } from './grove.js'
import { animalMotion } from './wildlife.js'
import { attach } from './rig.js'
import * as T from 'three'
import { Model, brown, ivory, ink } from './art.js'
import { animal, flock } from './fauna.js'
import { TAU } from '../paint.js'

const kinds = [
  'unicorn',
  'horse',
  'ass',
  'stag',
  'horse',
  'boar',
  'horse',
  'goat',
  'horse',
  'horse',
  'stag',
]
const coats = [0x463c32, 0x845437, 0xeee0bd, 0xb9aa91, 0xc79261, 0x43382d, 0xeee6d3, 0x6d5240]
function circuit(w, models, lane, count) {
  const { r } = w
  const { track, length: metres } = courses(w)[lane]
  const n = track.length - 1
  const herd = []
  const speed = 0.0107
  for (let j = 0; j < count; j++) {
    const i = j + lane * 3
    const kind = kinds[i % kinds.length]
    const tint = kind === 'unicorn' ? ivory : coats[i % coats.length]
    const key = kind + tint
    const phase = r(0, TAU)
    let beast
    if (models.has(key)) {
      const source = models.get(key)
      beast = source.clone()
      beast.actor = attach(w, beast, animalMotion, { beast: source.actor.beast })
    } else {
      const m = new Model(w, 913, 450, 'У озера · ' + kind)
      animal(m, kind, tint)
      beast = m.place()
      models.set(key, beast)
    }
    beast.position.set(0, 0, 0)
    const group = new T.Group()
    group.add(beast)
    w.scene.add(group)
    w.herd.push(group)
    const actor = beast.actor
    const s = r(0.73, 0.88)
    group.scale.setScalar(s)
    actor.phase = phase
    const cadence = 3.78 + 0.466 * Math.cos(phase * 3.718)
    const travel = (metres * speed * TAU * 0.53) / s
    const length = travel / cadence
    actor.length = length - 0.83 * Math.max(0, length - 1.02)
    actor.pace = travel / actor.length
    const start = (j + 0.53 + lane * 0.34 + r(-0.026, 0.026)) / count
    const place = (t) => {
      const a = ((start + t * speed) % 1) * n,
        k = Math.floor(a),
        p = track[k],
        q = track[k + 1]
      group.position.lerpVectors(p, q, a - k)
      const prev = track[(k + n - 1) % n],
        next = track[(k + 2) % n],
        f = a - k
      const dx = (q.x - prev.x) * (1 - f) + (next.x - p.x) * f
      const dz = (q.z - prev.z) * (1 - f) + (next.z - p.z) * f
      const yaw = Math.atan2(-dz, dx)
      const { x, z } = group.position
      const fore = 0.68 * s
      const u = Math.cos(yaw) * fore,
        v = -Math.sin(yaw) * fore
      const front = terrainY(w.ground, x + u, z + v),
        back = terrainY(w.ground, x - u, z - v)
      group.position.y = (front + back) * 0.5
      group.rotation.y = yaw
      group.rotation.z = Math.atan2(front - back, 2 * fore) + 0.022 * Math.sin(phase + t * actor.pace)
    }
    place(0)

    herd.push({ start, group, actor, place, time: 0 })
  }
  // Maintain a continuous clock per animal so the herd can wait at the visitor.
  let previous = 0
  w.animate.push((time, eye) => {
    const dt = time - previous
    previous = time
    if (!eye || dt <= 0 || dt > 0.26) {
      for (const member of herd) {
        member.time = time
        member.actor.pathTime = time
        member.actor.gaitWeight = 1
        member.actor.gaitVelocity = 0
        member.place(time)
      }
      return
    }
    for (const member of herd) {
      const { position: p, rotation, scale } = member.group
      const dx = eye.x - p.x,
        dz = eye.z - p.z
      const c = Math.cos(rotation.y),
        s = Math.sin(rotation.y)
      const front = dx * c - dz * s
      const blocked = front > 0 && Math.abs(dx * s + dz * c) < 0.87 && eye.y < p.y + 3.9
      const room = front - 1.79 * scale.x - 0.38
      const rate = blocked ? T.MathUtils.smoothstep(room, 0, 0.81) : 1
      member.next = member.time + dt * rate
    }
    // A second pass propagates a queue that straddles the end of the lap.
    for (let j = 2 * count - 1; j >= 0; j--) {
      const me = herd[j % count],
        lead = herd[(j + 1) % count]
      const gap = lead.start - me.start + (j % count === count - 1 ? 1 : 0)
      const clearance = 1.84 * me.group.scale.x + 1.62 * lead.group.scale.x + 0.08
      me.next = Math.max(me.time, Math.min(me.next, lead.next + (gap - clearance / metres) / speed))
    }
    // The queue can stop in one frame. Ease the reach of the limbs with
    // a critically damped spring without delaying the actual collision stop.
    const response = 17
    const decay = Math.exp(-response * dt)
    for (const r of herd) {
      const { actor, place } = r
      const amount = (r.next - r.time) / dt
      r.time = r.next
      const error = (actor.gaitWeight ?? 1) - amount
      const velocity = actor.gaitVelocity ?? 0
      const change = (velocity + response * error) * dt
      actor.gaitWeight = amount + (error + change) * decay
      actor.gaitVelocity = (velocity - response * change) * decay
      actor.pathTime = r.time
      place(r.time)
    }
  })
}

export function carousel(w) {
  const models = new Map()
  circuit(w, models, 0, 24)
  circuit(w, models, 1, 31)
  const globe = new Model(w, 1277, 397, 'Надломленная кожура')
  globe.wash(
    globe.oval([0, 2.16, 0], [2.77, 2.42, 2.33], 0xb73f23, [0, 0, -0.36], 34),
    [1244, 341, 55, 50],
    0.91
  )
  globe.oval([-0.49, 1.83, 1.74], [1.98, 1.81, 0.68], 0x471615)
  globe.curl(
    [
      [1.22, 3.77, 0],
      [3.1, 3.85, 0],
      [4, 2.93, 0],
      [4.28, 1.06, 0],
    ],
    [0.251, 0.151, 0.093, 0.009],
    brown
  )
  globe.place(1, 0, 1.67)
  flock(w, 1110, 240, 20.7, 29, 4.83, ink)
  flock(w, 828, 240, 21, 37, 7.21, ivory)
}
