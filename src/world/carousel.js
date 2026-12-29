import { train } from './train/index.js'
import { fitRiders } from './train/seat.js'
import { courses } from './pasture.js'
import { terrainY } from './grove.js'
import { gryphon, redPassenger, angler, swingLine } from './skyRiders.js'
import { animalMotion } from './wildlife.js'
import { attach, pulse } from './rig.js'
import { actorAt, study } from './acting.js'
import * as T from 'three'
import { Model, brown, ivory, gold, cream, blue, teal, ink, coral, pink } from './art.js'
import { animal, bird, eye, flock } from './fauna.js'
import { person } from './people.js'
import { X, Z, base } from './map.js'
import { TAU, color } from '../paint.js'
export function carp(m, c = blue, tail = m) {
  m.oval([0, 0, 0], [1.23, 0.434, 0.295], c, [0, 0, -0.104], 21)
  m.oval([0.694, -0.106, 0], [0.486, 0.349, 0.302], 0x869585, [0, 0, -0.124], 15)
  for (const j of [-1, 1]) {
    tail.curl(
      [
        [-0.96, 0.053, 0],
        [-1.23, 0.131, 0],
        [-1.46, 0.108 + j * 0.22, 0],
        [-1.63, 0.108 + j * 0.389, 0],
      ],
      [0.176, 0.121, 0.103, 0.005],
      teal,
      11
    )
    m.oval([0.134, -0.24, j * 0.217], [0.368, 0.107, 0.056], gold, [0, 0.3 * j, 0.39], 10)
    eye(m, 0.881, 0.017, j * 0.266, 0.068)
    for (let k = 0; k < 18; k++) {
      const x = (k % 6) * 0.194 - 0.677,
        y = Math.floor(k / 6) * 0.146 - 0.09,
        z = Math.sqrt(1 - x * x * 0.65 - y * y * 5.29)
      m.oval(
        [x - 0.05 * (k % 2), y, z * 0.292 * j],
        [0.094, 0.075, 0.02],
        k % 3 === 0 ? 0x8da391 : 0x427781,
        [0, x * 0.29 * j, -0.11],
        7
      )
    }
  }
  m.oval([-0.12, 0.376, 0], [0.338, 0.154, 0.041], teal, [0, 0, -0.22])
  m.oval([1.168, -0.146, 0], [0.084, 0.039, 0.101], brown)
}

function passengers(w, portrait, group, mount, seat, i) {
  // The cavalcade of men encircles the women in the pond. The
  // palette and facial profile are independent of the torso.
  const rider = person(
    w,
    913,
    450,
    1.31,
    1.571,
    'ride',
    portrait?.riderKind ?? (i % 6 === 3 ? 3 : i % 3),
    0,
    (i % 4) * 0.129,
    0,
    false
  )
  rider.actor.mount = mount.actor
  // Keep the face and the fruit on the crown behind the sweep of the
  // horns. The named riders already have individual seated postures.
  if (!portrait && mount.actor.beast.kind === 'goat') rider.rotation.x = 0
  if (!portrait && mount.actor.beast.kind === 'stag') {
    rider.rotation.x = -0.09
    mount.actor.antlerClearance = true
  }
  rider.position.set(-0.11, seat, 0)
  group.add(rider)
  let passenger
  if ((i % 5 === 0 && !portrait?.solo) || portrait?.behind) {
    passenger = person(
      w,
      913,
      450,
      1.07,
      1.57,
      'ride',
      portrait?.passengerKind ?? i % 3,
      0,
      -0.22,
      0,
      false,
      i % 5 !== 0
    )
    passenger.actor.mount = mount.actor
    passenger.position.set(-0.73, seat - 0.066, 0)
    group.add(passenger)
  }
  portrait?.ahead?.(w, rider.actor)
  if (passenger) portrait?.behind?.(w, passenger.actor)
  // Only empty-handed leaders and passengers can safely turn to look
  // aside. The fish and birds stay balanced on a much steadier head.
  rider.actor.freeLook = i % 3 === 0 && !portrait?.offering
  if (passenger) {
    passenger.actor.freeLook = true
    if (rider.actor.character && passenger.actor.character) {
      rider.actor.pillion = passenger.actor
      passenger.actor.pilot = rider.actor
    }
  }
  const move = fitRiders(mount, passenger ? [rider, passenger] : [rider], portrait?.contact)
  if (portrait?.offering) portrait.offering(w, rider, group)
  else if (!portrait && i % 3 !== 0) {
    const pr = new Model(w, 913, 450, 'Дары всадников')
    if (i % 7 === 1) carp(pr)
    else if (i % 4 === 2) bird(pr, i % 8 === 2 ? ivory : teal, ink, gold, 'jay')
    else {
      pr.oval([0, 0, 0], [0.356, 0.32, 0.34], i % 2 ? coral : 0x392331)
      pr.curl(
        [
          [0, 0.26, 0],
          [-0.077, 0.637, 0],
          [0.147, 0.92, 0.06],
        ],
        [0.038, 0.023, 0.008],
        brown
      )
      for (const d of [-1, 1])
        pr.oval([d * 0.187, 0.74, 0.02], [0.214, 0.069, 0.034], 0x586125, [0.3, 0, d * 0.31], 8)
    }
    const o = pr.place(0.81)
    // Fish, fruit and perched birds rest on the rider's crown. Use the
    // current head pose in the shared mount frame, even on a banked turn.
    const lift = 0.81 * (i % 7 === 1 ? 0.434 : i % 4 === 2 ? -0.013 : 0.32)
    const { face } = rider.actor.body
    const crown = new T.Vector3(0, face.h * 0.96, 0).applyMatrix4(face.frame)
    const balance = (a) => {
      o.position.copy(crown).applyMatrix4(a.b[face.slot]).applyMatrix4(rider.matrix)
      o.position.y += lift
    }
    const act = rider.actor.update
    rider.actor.update = (a, ...args) => {
      act(a, ...args)
      balance(a)
    }
    rider.updateMatrix()
    balance(rider.actor)
    group.add(o)
  }
  return move
}

// Sample turns at the track vertices. A flank horse changes stride as the
// formation rounds a bend, including between the last and first samples.
function turns(track, metres) {
  const n = track.length - 1
  return track.map((p, k) => {
    const prev = track[(k + n - 2) % n],
      next = track[(k + 2) % n]
    const sx = p.x - prev.x,
      sz = p.z - prev.z,
      tx = next.x - p.x,
      tz = next.z - p.z
    return (Math.atan2(sz * tx - sx * tz, sx * tx + sz * tz) * n) / (2 * metres)
  })
}

export function race(w, lane, total) {
  const { r } = w
  const { track: course, broad, length: metres } = courses(w)[lane]
  const tracks = (w.tracks ??= [])
  tracks.push(course)
  const riders = []
  const abreast = new Map()
  const bends = new Map()
  const n = course.length - 1
  const coats = [0x463c32, 0x845437, 0xeee0bd, 0xb9aa91, 0xc79261, 0x43382d, 0xeee6d3, 0x6d5240]
  for (let j = 0; j < total; j++) {
    const group = new T.Group(),
      i = j + lane * 3
    const portrait = train[lane][j]
    const kind =
      portrait?.kind ??
      ['unicorn', 'horse', 'ass', 'stag', 'horse', 'boar', 'horse', 'goat', 'horse', 'horse', 'stag'][
        i % 11
      ]
    const tint = portrait?.tint ?? (kind === 'unicorn' ? ivory : coats[i % 8])
    // Reuse geometry while keeping an independent gait and response per mount.
    const key = kind + tint
    const stable = (w.stable ??= new Map())
    const phase = r(0, TAU)
    let mount
    if (!portrait?.finish && stable.has(key)) {
      const copy = stable.get(key)
      mount = copy.mesh.clone()
      mount.actor = attach(w, mount, animalMotion, { beast: copy.mesh.actor.beast })
    } else {
      const m = new Model(w, 913, 450, 'Кавалькада · ' + kind)
      animal(m, kind, tint, portrait?.finish)

      mount = m.place()
      mount.material = w.coat
      if (!portrait?.finish) stable.set(key, { mesh: mount, phase })
    }
    const size = r(0.73, 0.88)
    const formation = portrait?.formation
    const track = formation?.count === 4 ? broad : course
    const s = formation?.scale ?? size,
      seat = kind === 'boar' ? 1.45 : 1.77
    mount.actor.settle = formation?.settle
    mount.actor.phase = phase
    const cadence = formation
      ? (formation.frequency ?? 4.18) + 0.22 * portrait.side + 0.094 * Math.cos(phase)
      : 3.78 + 0.466 * Math.cos(phase * 3.718)
    // On the outer track a small mount covers more body lengths per
    // second. Take quicker steps before the legs have to overextend.
    const travel = (metres * 0.0107 * TAU * 0.53) / s
    const length = travel / cadence
    mount.actor.length = length - 0.83 * Math.max(0, length - 1.02)
    mount.actor.pace = travel / mount.actor.length
    mount.position.set(0, 0, 0)
    group.add(mount)
    if (portrait?.name) mount.name = portrait.name
    const move = portrait?.perches
      ? portrait.perches(w, mount, group)
      : passengers(w, portrait, group, mount, seat, i)
    mount.actor.update = (a, t, eye) => {
      animalMotion(a, t, eye)
      portrait?.react?.(a, t)
      move()
    }
    group.scale.setScalar(s)
    w.scene.add(group)
    w.mounts.push(group)
    // Keep every random draw, including those of the flanking horses.
    const spot = ((portrait?.order ?? j) + 0.53 + lane * 0.34 + r(-0.026, 0.026)) / total
    const row = abreast.get(formation)
    const start = row?.start ?? spot
    const offset = formation ? formation.outside + portrait.side * formation.span * s : 0
    if (formation && !bends.has(track)) bends.set(track, turns(track, metres))
    const turn = bends.get(track)
    const stride = mount.actor.length
    const place = (t) => {
      const a = ((start + t * 0.0107) % 1) * n,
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
      if (formation) {
        // Parallel curves have different arc lengths. Adapt each stride
        // to the curvature while all mounts share the same angular motion.
        group.position.x += Math.sin(yaw) * offset
        group.position.z += Math.cos(yaw) * offset
        const curvature = T.MathUtils.lerp(turn[k], turn[k + 1], f)
        const along = (0.5 * n * Math.hypot(dx, dz)) / metres
        mount.actor.length = stride * (along + offset * curvature)
      }
      const { x, z } = group.position
      const fore = 0.68 * s
      const u = Math.cos(yaw) * fore,
        v = -Math.sin(yaw) * fore
      const front = terrainY(w.ground, x + u, z + v),
        back = terrainY(w.ground, x - u, z - v)
      group.position.y = (front + back) * 0.5
      group.rotation.y = yaw
      group.rotation.z =
        Math.atan2(front - back, 2 * fore) + 0.022 * Math.sin(phase + t * mount.actor.pace)
    }
    place(0)
    const member = { group, actor: mount.actor, place }
    if (row) row.members.push(member)
    else {
      const leader = { start, group, members: [member], time: 0, formation }
      riders.push(leader)
      if (formation) abreast.set(formation, leader)
    }
  }
  for (const [formation, row] of abreast) {
    if (row.members.length === formation.count) formation.join(w, row.members)
    for (const { group } of row.members) group.formation = row.group.uuid
  }
  riders.sort((a, b) => a.start - b.start)
  const count = riders.length
  // Keep an unwrapped clock per rider. A horse can wait for the visitor
  // while the others use the remaining space behind it, including at the seam.
  let previous = 0
  const speed = 0.0107
  w.animate.push((time, eye) => {
    const dt = time - previous
    previous = time
    if (!eye || dt <= 0 || dt > 0.26) {
      for (const rider of riders) {
        rider.time = time
        for (const member of rider.members) {
          // A seek also sets the phase for the rider's hands. Unlike
          // animalMotion, grip callbacks have no separate time argument.
          member.actor.rideTime = time
          member.actor.gaitWeight = 1
          member.actor.gaitVelocity = 0
          member.place(time)
        }
      }
      return
    }
    for (const rider of riders) {
      let rate = 1 - (rider.formation?.settle?.(time) ?? 0)
      for (const { group } of rider.members) {
        const { position: p, rotation, scale } = group
        const dx = eye.x - p.x,
          dz = eye.z - p.z
        const c = Math.cos(rotation.y),
          s = Math.sin(rotation.y)
        const front = dx * c - dz * s
        const lateral = dx * s + dz * c
        const side = Math.abs(lateral)
        const flank =
          rider.formation &&
          (lateral < 0 ? group === rider.members[0].group : group === rider.members.at(-1).group)
        const blocked = front > 0 && side < (flank ? 1.385 : 0.87) && eye.y < p.y + 3.9
        const room = front - (rider.formation?.reach ?? 1.79) * scale.x - 0.38
        if (blocked) rate = Math.min(rate, T.MathUtils.smoothstep(room, 0, 0.81))
      }
      rider.next = rider.time + dt * rate
    }
    // A second pass propagates a queue that straddles the end of the lap.
    for (let j = 2 * count - 1; j >= 0; j--) {
      const me = riders[j % count],
        lead = riders[(j + 1) % count]
      const gap = lead.start - me.start + (j % count === count - 1 ? 1 : 0)
      const clearance =
        (me.formation?.reach ?? 1.84) * me.group.scale.x +
        (lead.formation?.tail ?? 1.62) * lead.group.scale.x +
        0.08
      me.next = Math.max(me.time, Math.min(me.next, lead.next + (gap - clearance / metres) / speed))
    }
    // The queue can stop in one frame. Ease the reach of the limbs with
    // a critically damped spring without delaying the actual collision stop.
    const response = 17
    const decay = Math.exp(-response * dt)
    for (const r of riders) {
      const amount = (r.next - r.time) / dt
      r.time = r.next
      for (const { actor, place } of r.members) {
        const error = (actor.gaitWeight ?? 1) - amount
        const velocity = actor.gaitVelocity ?? 0
        const change = (velocity + response * error) * dt
        actor.gaitWeight = amount + (error + change) * decay
        actor.gaitVelocity = (velocity - response * change) * decay
        actor.rideTime = r.time
        place(r.time)
      }
    }
  })
}
function bathers(w) {
  const { r } = w
  for (let i = 0; i < 34; i++) {
    const a = i * 2.399,
      u = 912 + 109 * Math.cos(a) * r(0.56, 1),
      v = 449 + 20 * Math.sin(a) * r(0.52, 1)
    const y = r(-0.85, -0.39)
    const b = person(
      w,
      u,
      v,
      0.894,
      r(-1.8, 1.8),
      ['swim', 'reach', 'open', 'stand'][i % 4],
      i % 5 === 2 ? 3 : i % 3,
      y,
      0,
      0,
      true
    )
    w.animate.push((t) => (b.position.y = y + 0.041 * Math.sin(t + i)))
    if (i % 4 !== 2) continue
    const m = new Model(w, u, v, 'Птицы на головах купальщиц')
    if (i % 8 === 2) bird(m, i % 3 ? ink : ivory, teal, gold, 'heron')
    else m.oval([0, 0.31, 0], [0.31, 0.34, 0.31], coral)
    const o = m.place(0.59, r(-1, 1), 0, y + 1.61)
    b.actor.crown = o
  }
  // The original 42 placement attempts left these gaps along the river.
  // Retain the same people, atlas anchors and yaw draws when a bank moves.
  // swimming.js fits the group to free water after the palaces are built.
  const gaps = w.cpu ? [0, 2, 5, 16, 17, 22, 23, 24, 26] : [7, 9, 10, 18, 20, 21, 24, 33, 34, 35, 37]
  for (let i = 0; i < 42; i++) {
    const u = r(459, 1344),
      v = r(296, 326)
    if (gaps.includes(i)) continue
    const p = person(w, u, v, 0.92, r(-2.3, 2.3), i % 2 ? 'swim' : 'open', i % 4, -0.89)
    w.animate.push((t) => (p.position.y = -0.89 + 0.062 * Math.sin(1.63 * t + i)))
  }
}
function litter(w) {
  // The coiled pink carapace and its porters at the right of the pool.
  const u = 1227,
    v = 460,
    y = base(u, v)
  const m = new Model(w, u, v, 'Раковина на плечах')
  const g = m.curl(
    [
      [-2.83, 2.18, 0],
      [-1.81, 2.25, 0],
      [0.45, 2.16, 0],
      [1.95, 2.32, 0],
      [2.68, 3.01, 0],
      [2.55, 3.87, 0],
      [1.84, 4.22, 0],
      [0.72, 3.86, 0],
    ],
    [0.83, 1.02, 0.89, 0.82, 0.48, 0.2, 0.113, 0.014],
    (x, y, z) =>
      color(0x763b36).lerp(
        color(0xe59e77),
        0.47 + 0.21 * Math.sin(13.8 * x + 1.6 * y) + 0.17 * Math.cos(2.71 * z - 1.6 * y)
      ),
    111,
    23
  )
  // The figures at the mouth are already sculpted. Sample the bare
  // nacre inside the rim, avoiding a second silhouette on the shell.
  m.wash(g, [1205, 418, 27, 13], 0.29)
  m.oval([-2.81, 2.21, 0], [0.27, 0.79, 0.78], brown, [0, 0.42, 0], 18)
  m.ring([-2.9, 2.21, 0], 0.82, 0.07, cream, [0, 1.47, 0])
  // Growth lines lie on the tapered coil. A separate circular hoop
  // would float beside the tail and cut into the supporting hands.
  const shell = m.place(1, 0.23)
  for (let i = 0; i < 4; i++)
    for (let j of [-1, 1]) person(w, u - 21 + i * 12, v + 4.3 * j - i, 1.07, -1.1, 'bend', i % 3)
  person(w, 1230, 460, 0.86, 0.71, 'sit', 1, y + 2.94)

  // Every second succession of kicks at the mouth draws a quiet response
  // along the porters' row, then the sitter checks the curl of the shell.
  const beat = (t) => t % ((2 * TAU) / 0.84)
  const nearPorter = actorAt(w, 1206, 464.3)
  const leadPorter = actorAt(w, 1206, 455.7)
  const curl = shell.localToWorld(new T.Vector3(1.84, 4.22, 0.1))
  study(
    w,
    1206,
    455.7,
    (t) => {
      const k = beat(t)
      const brace = pulse(k, 0.66, 1.23, 1.7, 2.43)
      const ease = pulse(k, 1.84, 2.42, 2.86, 3.56)
      return { fix: 0.27 * brace, squint: 0.18 * brace, breath: 0.16 * brace - 0.2 * ease }
    },
    nearPorter
  )
  study(
    w,
    1218,
    454.7,
    (t) => {
      const k = beat(t)
      const follow = pulse(k, 1.28, 1.84, 2.43, 3.26)
      const ease = pulse(k, 2.17, 2.74, 3.18, 4.03)
      return { fix: 0.31 * follow, brow: -0.12 * follow, breath: 0.12 * follow - 0.16 * ease }
    },
    leadPorter
  )
  study(
    w,
    1230,
    460,
    (t) => {
      const check = pulse(beat(t), 2.08, 2.7, 3.38, 4.33)
      return { fix: 0.36 * check, brow: 0.11 * check, part: 0.13 * check }
    },
    curl
  )

  const cat = new Model(w, 1211, 457, 'Зверёк на раковине')
  animal(cat, 'cat', ink)
  cat.place(0.48, 3.24, 0, y + 3.18)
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
  for (let j = 0; j < 8; j++)
    person(
      w,
      1257 + (j % 4) * 8,
      416 + 0.76 * j,
      1.08,
      0.2 * j - 0.91,
      j < 4 ? 'stand' : 'sit',
      j % 3,
      base(1277, 397) + 0.22 + (j < 4 ? 0.84 : 0)
    )
  for (let j = 0; j < 9; j++)
    person(w, 1298 + 8 * (j % 3), 452 + 6 * Math.floor(j / 3), 1.03, -0.58, 'bend', j % 4)
}
// World-space passes at the still frame, in metres. The chimera turns
// towards the visitor, the angler away. The small fish on the right
// keep formation on parallel circles in front of the thorn palace.
const flights = [
  // x, height, z, heading, signed turn radius, scale of mount and rider
  [-23.1, 22.1, -20, 0, -5.4, 0.88],
  [-14.65, 22.1, -25, Math.PI, -2.6, 1],
  [25.25, 23.1, -23.8, 1.38, 2.9, 0.54],
  [25.65, 21.5, -20.45, 1.38, 2.9, 0.47],
  [23.05, 21, -17, 1.38, 2.9, 0.46],
  [-26, 17, -3, 0, 4.8, 1],
  [26, 18, -3, Math.PI, -4.8, 1],
]
export function skies(w) {
  flock(w, 1110, 240, 20.7, 29, 4.83, ink)
  flock(w, 828, 240, 21, 37, 7.21, ivory)
  for (const [i, [x, height, z, heading, radius, size]] of flights.entries()) {
    const u = [512, 635, 761, 849, 975, 1092, 1289][i],
      v = i % 2 ? 226 : 296
    const m = new Model(
      w,
      u,
      v,
      i === 0 ? 'Химера с добычей' : i === 1 ? 'Рыба с рыболовом' : 'Летучая рыба'
    )
    const tail = i === 0 ? gryphon(m) : null
    const fin = i ? new Model(w, u, v, 'Хвост летучей рыбы') : null
    if (fin) carp(m, i === 1 ? 0xb4c5b9 : i % 2 ? blue : 0x8d9472, fin)
    const line = i === 1 ? angler(m) : null
    const o = m.place(1.26 * size, 0, 0, 13)
    const rudder = fin?.place()
    if (rudder) {
      rudder.position.set(-0.96, 0.053, 0)
      rudder.geometry.translate(...rudder.position.clone().negate())
      o.add(rudder)
    }
    if (tail) redPassenger(m, o, tail)
    if (line) swingLine(m, o, line)
    const fins = []
    for (const d of [-1, 1]) {
      const fin = new Model(w, u, v, i === 0 ? 'Крыло химеры' : 'Крыло летучей рыбы')
      for (let j = 0; j < 12; j++) {
        fin.curl(
          [
            [0.31, 0, 0.16 * d],
            [0.13, 0.567, 0.59 * d],
            [-j * 0.061, 0.96 - j * 0.034, 1.42 * d],
            [-j * 0.101, 0.69 - j * 0.052, (2.02 - j * 0.041) * d],
          ],
          [0.071, 0.119, 0.103, 0.005],
          i === 0 ? (j % 3 ? 0x537e84 : 0x83a2a1) : j % 3 ? ivory : gold,
          8,
          5,
          (y) => y * 0.042
        )
      }
      const wing = fin.place()
      if (i === 0) wing.geometry.scale(1, 0.636, 1)
      wing.position.set(0.31, 0, 0.16 * d)
      wing.geometry.translate(...wing.position.clone().negate())
      o.add(wing)
      fins.push(wing)
    }
    const b = person(w, u, v, size * (i < 2 ? 1.067 : 0.86), 1.57, 'ride', i % 4, 13.31)
    const a = i * 2.2
    const cx = x - radius * Math.sin(heading)
    const cz = z - radius * Math.cos(heading)
    w.animate.push((t) => {
      const q = heading + Math.sign(radius) * t * 0.086
      o.position.set(
        cx + radius * Math.sin(q),
        height + 0.582 * size * Math.sin(t * 0.69 + a),
        cz + radius * Math.cos(q)
      )
      o.rotation.y = q
      const glide = 0.5 + 0.5 * Math.cos(t * 0.593 + a)
      const stroke = t * (2.44 + 0.193 * i) + a
      const lift = (0.091 + 0.364 * glide) * Math.sin(stroke)
      if (rudder) {
        rudder.rotation.y = (0.086 + 0.305 * glide) * Math.sin(stroke - 0.57)
        rudder.rotation.z = 0.079 * Math.sin(0.69 * t + a - 0.32)
      }
      for (const wing of fins) {
        const side = Math.sign(wing.position.z)
        wing.rotation.x = side * (0.125 - lift)
        wing.rotation.y = side * 0.084 * Math.sin(stroke - 0.831)
      }
      b.position.copy(o.position)
      b.position.y += size * (i === 0 ? 0.52 : 0.47)
      b.rotation.y = q + 1.57
    })
  }
}
export function carousel(w) {
  race(w, 0, 24)
  race(w, 1, 31)
  bathers(w)
  litter(w)
  skies(w)
}
export { litter }
