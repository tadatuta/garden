import { cueSpeed, cueOffset, cueCycle } from './events.js'
import { seatFoot } from './embers/ground.js'
import { cuts } from '../foley.js'
import { stroke } from './swimming.js'
import * as T from 'three'
import { clamp } from '../paint.js'
import { blink, pivot, random, pulse, drift } from './rig.js'

// The portrait is already rotated and placed when its mesh is merged.
// Work in the face's bind frame so lid travel is always perpendicular to
// the eye line, even for a reclining or turned figure.
const basis = new T.Matrix4()
export function expression(b, face, blinkAmount, lookX, lookY, brow, smile, part, narrow = 0, bias = 0) {
  const { slot: s, frame, inverse, h, eyeline } = face
  part = Math.max(part, b.vocal?.[s] ?? 0)
  basis.multiplyMatrices(b[s], frame)
  const move = (i, x, y, z, scale = 1, centre = 0, slope = 0) => {
    b[s + i].makeScale(1, scale, 1).setPosition(h * x, h * (y + centre * (1 - scale)), h * z)
    b[s + i].elements[1] = slope
    b[s + i].premultiply(basis).multiply(inverse)
  }
  // The lower lid rises in a squint. A blink still closes the same
  // aperture. The iris keeps its depth until the blink actually begins.
  const squeeze = (1 - blinkAmount) * narrow
  const closed = blinkAmount + squeeze,
    centre = eyeline - 0.017
  move(1, 0, 0.018 * squeeze, -0.049 * blinkAmount - 0.026 * squeeze, 1 - 0.977 * closed, centre)
  const u = 0.052 * lookX * (1 - closed),
    v = 0.029 * lookY * (1 - closed)
  for (const d of [-1, 1]) {
    move(
      d < 0 ? 2 : 3,
      u,
      v + 0.003 * squeeze,
      -0.025 * lookX * d * (1 - closed) - 0.083 * blinkAmount - 0.026 * squeeze - 0.007 * Math.abs(lookX),
      1 - 0.977 * blinkAmount - 0.21 * squeeze,
      centre
    )
  }
  move(4, 0, -0.066 * closed + 0.021 * squeeze + 0.006 * lookY, 0.005 * closed)
  move(5, 0, 0.026 * closed + 0.021 * squeeze, 0.009 * closed)
  move(6, 0, 0.054 * brow - 0.014 * closed, -0.005 * brow, 1, 0, 0.039 * bias)
  move(7, 0, 0.054 * smile, 0.003, 1, 0, 0.041 * bias)
  move(8, 0, -0.043 * part, 0.009 * part)
  move(9, 0, 0, 0, 1 + 2.7 * part, -0.494)
}
export function tableau(a, t) {
  const { b, faces } = a
  // Adam has his own anchored chest and neck. Only the other two
  // portraits need this base turn before the individual motions.
  const turn = pulse(t % 13, 1.1, 2.6, 5.7, 7.2),
    answer = pulse(t % 13, 2.61, 3.94, 7.1, 9.2)
  for (let i = 0; i <= 2; i += 2) {
    const f = faces[i],
      id = 93.3 + i * 2.13,
      tilt = drift(t, id, 4, 3.1)
    const yaw = i === 0 ? 0.205 * turn - 0.177 * answer : -0.124 * turn
    const pitch = i === 0 ? 0.131 * turn + 0.081 * answer : 0.136 * turn
    pivot(
      b[f.slot],
      b[0],
      [f.origin[0], f.origin[1] - 0.741 * f.h, f.origin[2]],
      pitch + 0.043 * tilt,
      yaw + 0.041 * drift(t, id, 9, 3.3),
      0.029 * tilt
    )
  }
}

// Solve the knee explicitly from the two segment lengths. The same
// construction keeps a hand planted when the supporting shoulder turns.
const root = new T.Vector3(),
  bend = new T.Vector3(),
  tip = new T.Vector3(),
  axis = new T.Vector3(),
  pole = new T.Vector3(),
  joint = new T.Vector3(),
  v1 = new T.Vector3(),
  v2 = new T.Vector3(),
  rot = new T.Quaternion()
function segment(m, start, end, from, to, pinned = false) {
  v1.subVectors(end, start)
  v2.subVectors(to, from)
  const stretch = v2.length() / v1.length()
  rot.setFromUnitVectors(v1.normalize(), v2.normalize())
  m.makeRotationFromQuaternion(rot)
  if (pinned) {
    // On sloping ground both ends are prescribed. Scale along the
    // bone alone so the two rings meet at one joint without swelling
    // the knee or widening a palm. R + (s - 1) (R u) uᵀ.
    for (let col = 0; col < 3; col++) {
      const weight = (stretch - 1) * v1.getComponent(col)
      m.elements[4 * col] += weight * v2.x
      m.elements[4 * col + 1] += weight * v2.y
      m.elements[4 * col + 2] += weight * v2.z
    }
  } else if (stretch > 1) m.scale(v1.setScalar(Math.min(1.055, stretch)))
  v1.copy(start).applyMatrix4(m)
  m.setPosition(v1.subVectors(from, v1))
}
const plantedEnd = new T.Vector3(),
  plantedStart = new T.Vector3()
export function plant(b, i, p, mid, q, parent, target, elbowDirection, pinned = false) {
  root.fromArray(p)
  bend.fromArray(mid)
  tip.fromArray(q)
  const a = root.distanceTo(bend),
    c = bend.distanceTo(tip)
  v1.copy(root).applyMatrix4(parent)
  v2.copy(tip).applyMatrix4(target)
  axis.subVectors(v2, v1)
  const d = Math.max(0.001, axis.length())
  axis.normalize()
  const projection = pinned && d > a + c ? (d * a) / (a + c) : (a * a - c * c + d * d) / (2 * d)
  // A straightening leg reaches the end of its arc with an infinite
  // slope in sqrt(r² - x²). Round only the last few mm of reach.
  const floor = 0.00004,
    band = 0.0036
  const excess = a * a - projection * projection - floor
  const knee = i === 19 || i === 22
  const depth = Math.sqrt(
    floor + (knee && Math.abs(excess) < band ? (excess + band) ** 2 / (4 * band) : Math.max(0, excess))
  )
  pole.subVectors(bend, root).addScaledVector(axis, -pole.dot(axis)).normalize()
  if (elbowDirection) {
    pole.fromArray(elbowDirection)
    pole.addScaledVector(axis, -pole.dot(axis)).normalize()
  } else if (knee) {
    pole.set(0, 0, 1)
    pole.addScaledVector(axis, -axis.z).normalize()
  }
  joint.copy(v1).addScaledVector(axis, projection).addScaledVector(pole, depth)
  const end = plantedEnd.copy(v2)
  const begin = plantedStart.copy(v1)
  segment(b[i], root, bend, begin, joint, pinned)
  segment(b[i + 1], bend, tip, joint, end, pinned)
}

const focus = new T.Vector3(),
  inverse = new T.Matrix4()
export function eyes(a, out) {
  if (a.headPoint) out.copy(a.headPoint)
  else out.fromArray(a.body.face.origin)
  return out.applyMatrix4(a.o.matrixWorld)
}
export function conversations(w) {
  const people = w.cast.filter((a) => a.body && a.pose !== 'ride' && !a.trackMount)
  const pos = new T.Vector3(),
    other = new T.Vector3(),
    front = new T.Vector3()
  // Pair mutually visible neighbours. Both sample the same event but
  // different beats: offer a gesture, look up, then acknowledge it.
  for (const a of people) {
    if (a.peer) continue
    eyes(a, pos)
    let best = Infinity,
      peer
    for (const c of people) {
      if (a === c || c.peer || Math.abs(a.u - c.u) > 64 || Math.abs(a.v - c.v) > 41) continue
      const ray = eyes(c, other).sub(pos)
      const d = ray.length()
      if (d < 0.48 || d > 4.67) continue
      ray.normalize()
      const l = front.set(0, 0, 1).transformDirection(a.o.matrixWorld).dot(ray)
      const r = -front.set(0, 0, 1).transformDirection(c.o.matrixWorld).dot(ray)
      if (Math.min(l, r) < 0.039) continue
      const score = d - 0.78 * (l + r)
      if (score < best) {
        best = score
        peer = c
      }
    }
    if (!peer) continue
    a.peer = peer
    peer.peer = a
    a.lead = true
  }
}
// Bind by the original painting coordinates, independent of cast order.
// Isolated scenery previews may have no figure layer.
export function actorAt(w, u, v) {
  return w.cast?.find((a) => a.body?.face && Math.abs(a.u - u) < 0.01 && Math.abs(a.v - v) < 0.01)
}
// Cached poses share a bind frame. A timed voice belongs to one sitter.
export function breathCue(w, u, v, period, at, voice, rate, gain = 0.097) {
  const actor = actorAt(w, u, v)
  if (!actor) return
  const face = {
    ...actor.body.face,
    breathPeriod: period,
    breathAt: at,
    voice: [voice, 7.6, gain, period, rate],
  }
  actor.body = { ...actor.body, face }
}

export function study(w, u, v, cue, target) {
  const a = actorAt(w, u, v)
  if (a) {
    a.study = cue
    a.focusTarget = target
  }
}

// Sample landmarks in world space. A directly targeted face uses the
// same frame as a conversation. Never depend on which partner ticked first.
function landmark(target, point) {
  if (typeof target === 'function') target = target()
  if (!target) return
  if (target.body?.face) return eyes(target, point)
  if (target.isObject3D) return target.getWorldPosition(point)
  return point.copy(target)
}

function sight(a, t, eye, cue) {
  const {
    id,
    body: { face },
  } = a
  let weight = 0,
    talk = 0,
    agree = 0,
    attention = 0,
    swing = 0,
    inhale = 0
  inverse.copy(a.o.matrixWorld).invert()
  if (a.peer) {
    const lead = a.lead ? id : a.peer.id,
      period = 10.4 + 5.2 * random(lead, 27)
    // A shared beat is sampled analytically so even distant partners
    // agree about who initiated the exchange, regardless of frame rate.
    const elapsed = t + period * random(lead, 14)
    const round = Math.floor(elapsed / period)
    const u = elapsed - round * period
    const first = (round % 2 === 0) === !!a.lead
    const wait = 0.33 + 0.58 * random(lead, round + 84)
    const response = 1.88 + 0.93 * random(lead, round + 174)
    const beat = first ? u : u - response
    const listen = first ? u - response : u - wait
    const k = first ? u : u - wait
    eyes(a.peer, focus).applyMatrix4(inverse)
    weight =
      (1 - (a.stride?.weight ?? 0)) *
      (1 - (a.peer.stride?.weight ?? 0)) *
      pulse(k, 0.12, 0.81, 4.64, 5.41) *
      (1 - T.MathUtils.smoothstep(focus.distanceTo(v1.fromArray(face.origin)), 2.95, 4.41))
    const emphasis = 0.54 + 0.46 * random(id, round + 194)
    talk = pulse(beat, 0.46, 0.86, 1.69, 2.39) * weight * emphasis
    swing = pulse(beat, 0.11, 0.93, 1.28, 2.51) * weight * emphasis
    agree = pulse(listen, 0.58, 0.94, 1.09, 1.55) * weight * emphasis
    // The listener takes a breath to answer. A second, smaller nod
    // only occasionally follows the first one.
    if (random(id, round + 144) > 0.69) agree += 0.39 * pulse(listen, 1.37, 1.63, 1.72, 2.08) * weight
    inhale = 0.27 * pulse(beat, -0.26, 0.18, 0.44, 1.03) * weight
  }
  // Blend the actual target with a local exchange. Fade as it passes
  // behind the shoulder, before atan2 can jump across the back of the neck.
  let fixation = 0
  if (cue?.fix > 0 && landmark(a.focusTarget, v1)) {
    v1.applyMatrix4(inverse)
    const ray = v2.copy(v1).sub(root.fromArray(face.origin))
    const forward = ray.z / Math.max(0.001, Math.hypot(ray.x, ray.z))
    fixation =
      cue.fix *
      T.MathUtils.smoothstep(forward, -0.24, a.supper ? -0.012 : 0.32) *
      (a.dance || a.glide ? 1 : 1 - (a.stride?.weight ?? 0)) *
      T.MathUtils.smoothstep(ray.length(), 0.08, 0.25)
    if (fixation > 0) {
      // A scripted exchange takes precedence over idle company, even
      // when the nearby face happens to be much farther from the actor.
      const idle = 1 - T.MathUtils.smoothstep(fixation, 0, 0.31)
      weight *= idle
      const total = weight + (1 - weight) * fixation
      focus.lerp(v1, fixation / total)
      weight = total
      talk *= idle
      swing *= idle
      agree *= idle
      inhale *= idle
    }
  }
  // Visitors lead with a gesture, the host turns, nods and answers.
  // Fade both ways so the gaze rejoins the ongoing local conversation.
  const visit = a.greeting
  if (visit && t >= visit.start && t < visit.until) {
    const k = t - visit.start
    const amount = pulse(k - (visit.lead ? 0 : 0.39), 0, 0.57, 4.57, 5.38)
    const other = eyes(visit.partner, v1).applyMatrix4(inverse)
    fixation *= 1 - amount
    focus.lerp(other, weight ? amount : 1)
    weight += (1 - weight) * amount
    const beat = k - (visit.lead ? 0 : 2.08)
    swing += (pulse(beat, 0.18, 0.78, 1.22, 2.09) - swing) * amount
    talk += (pulse(beat, 0.56, 0.91, 1.46, 2.11) - talk) * amount
    agree += (pulse(k - (visit.lead ? 2.22 : 0), 0.85, 1.24, 1.42, 1.97) - agree) * amount
  }
  if (a.noticedAt !== undefined) {
    attention = pulse(t - a.noticedAt, 0.038, 0.379, 1.458, 2.128)
    if (attention > 0) {
      const local = v1.copy(eye).applyMatrix4(inverse)
      focus.lerp(local, weight > 0 ? attention : 1)
      weight = weight + (1 - weight) * attention
      fixation *= 1 - attention
      swing *= 1 - attention
      agree *= 1 - attention
      talk *= 1 - attention
    }
  }
  let h = 0,
    p = 0
  if (weight > 0) {
    focus.sub(v1.fromArray(face.origin))
    h = Math.atan2(focus.x, focus.z)
    p = -Math.atan2(focus.y, Math.hypot(focus.x, focus.z))
    // Neighbours at the long table are directly beside each other.
    weight *= 1 - T.MathUtils.smoothstep(Math.abs(h), a.supper ? 1.54 : 1.252, 1.976)
  }
  const [pitch, yaw] = face.angles
  const glance = drift(t, id, 14, 2.772, 0.189)
  const look = yaw * 0.86 + 0.376 * drift(t, id, 33, 3.26) + 0.107 * glance
  const down = pitch + 0.191 * drift(t, id, 5, 2.62)
  const role = a.character
  const alert = role ? (0.21 + 0.79 * role.glance) * (1 - weight) : 0
  let desired = look + (h - look) * weight + (role?.look ?? 0) * alert * 0.79
  const companion = a.pillion ?? a.pilot
  if (companion) {
    // A passenger can see the leading rider. The leader can only turn
    // partway towards the answering voice. Read the cue directly, so the
    // delay does not depend on which of the two rigs was animated first.
    const until = cueOffset(t, companion.character.cue, 1)
    const sign = Math.sign((a.pilot ?? a).character.look) || 1
    const response = pulse(until, 0.086, 0.437, 1.02, 1.985) * (1 - attention)
    const target = a.pilot ? sign * 0.173 : sign * (a.freeLook ? 1.07 : 0.584)
    desired += (target - desired) * response * 0.84
    agree += response * 0.64
    a.listening = response
  }
  // Both pupils acquire the new target before the neck turns. Let an
  // explicit exchange with the visitor take precedence over a local cue.
  const local = (1 - attention) * (1 - 0.72 * Math.max(0, weight - fixation))
  desired += local * ((a.restYaw ?? 0) + (cue?.yaw ?? 0))
  const elevation =
    local * ((a.restPitch ?? 0) + (cue?.pitch ?? 0)) +
    down +
    (p - down) * weight +
    (role?.pitch ?? 0) * alert * 0.406
  // Eye saccades precede the slower head. Relax to a new fixation
  // rather than immediately returning to the bind angle.
  const dt = clamp(t - (a.lookTime ?? t), 0, 0.25)
  const follow = 1 - Math.exp(-(4.2 + 1.87 * random(id, 56)) * dt)
  a.lookTime = t
  a.yaw = (a.yaw ?? look) + follow * (clamp(desired * 0.868, -1.15, 1.15) - (a.yaw ?? look))
  a.pitch = (a.pitch ?? down) + follow * (clamp(elevation * 0.88, -0.689, 0.764) - (a.pitch ?? down))
  a.fixation = fixation
  a.social = weight
  return {
    local,
    yaw: a.yaw,
    pitch: a.pitch,
    agree,
    talk,
    swing,
    attention,
    inhale: inhale * (1 - attention) * (1 - fixation),
    horizontal: clamp((desired - a.yaw) * 2.18 + 0.334 * glance * (1 - weight), -1, 1),
    vertical: clamp(
      (a.pitch - elevation) * 2.68 + 0.216 * drift(t, id, 39, 1.413, 0.088) * (1 - weight),
      -1,
      1
    ),
  }
}

// The eyes turn first, then the shoulder contracts. The measured mouth
// curve follows the same take and playback speed even with audio muted.
function flinch(a, t) {
  const role = a.character
  const [period, at] = role.cue
  const cycle = cueCycle(t, period, at)
  const local = cueOffset(t, role.cue)
  const approach = cueOffset(t, role.cue, 1)
  const speed = role.rate * cueSpeed(a.id, cycle)
  const x = local * speed * 20,
    i = Math.floor(x)
  const curve = role.envelope ?? cuts[role.voice][2]
  role.lip = 0.83 * T.MathUtils.lerp(curve[i] || 0, curve[i + 1] || 0, x - i)
  if (a.choir || a.wager) {
    // Follow the end of the cropped groan used by the spatial player.
    const end = role.voice === 'groan' ? 0.864 : cuts[role.voice][1]
    role.lip *= pulse(local * speed, 0, 0.05, end - 0.16, end)
  }
  role.glance = pulse(approach, -0.82, -0.34, 1.1, 2.57)
  role.braced = role.brace * pulse(approach, -0.47, 0.18, 0.62, 2.32)
}

// The far hand follows the opening valve at the umbo. The near hand
// braces the fixed lip, with both elbows below the load.
const armFrame = new T.Matrix4(),
  handRest = new T.Matrix4(),
  handAlong = new T.Vector3(),
  handIn = new T.Vector3(),
  handSide = new T.Vector3(),
  handAt = new T.Vector3()
function musselGrip(a, { shoulder, elbow, wrist, id, finger, knuckle, d }) {
  const { b, shellSupport } = a
  const far = d < 0
  const valve = far ? shellSupport.upper : shellSupport.lower
  const hand = b[id + 2]
  handAlong.fromArray(knuckle).sub(handAt.fromArray(wrist)).normalize()
  handIn.set(-d, 0, 0.18)
  handIn
    .addScaledVector(handAlong, -handAlong.dot(handIn))
    .normalize()
    .applyAxisAngle(handAlong, -0.07 * d)
  handSide.crossVectors(handIn, handAlong)
  handRest
    .makeBasis(handIn, handAlong, handSide)
    .setPosition(...wrist)
    .invert()
  armFrame.copy(a.o.matrixWorld).invert().multiply(valve.matrixWorld)
  handAlong.set(far ? -0.29 : -0.1, 1, far ? 0.46 : -0.48).transformDirection(armFrame)
  handIn.set(far ? 1.13 : 0.27, 0, -d).transformDirection(armFrame)
  handSide.crossVectors(handIn, handAlong).normalize()
  handIn.crossVectors(handAlong, handSide)
  handAt.set(far ? 0.224 : -2.9, far ? -0.206 : 2.55, far ? -0.555 : 0.708).applyMatrix4(armFrame)
  hand.makeBasis(handIn, handAlong, handSide).setPosition(handAt).multiply(handRest)
  plant(b, id, shoulder, elbow, wrist, b[2], hand, [d * 1.02, -1, 0.08])
  if (far) {
    // The pads roll over the narrow upper rim without turning the wrist.
    handAt.fromArray(knuckle).applyMatrix4(hand)
    armFrame.makeRotationAxis(handSide, -0.087)
    armFrame.setPosition(handIn.copy(handAt).applyMatrix4(armFrame).negate().add(handAt))
    b[finger].multiplyMatrices(armFrame, hand)
  } else b[finger].copy(hand)
}

export function act(a, t, eye) {
  const {
    b,
    id,
    phase,
    pose,
    body: { face, pelvis, hips, arms, legs },
  } = a
  const ride = pose === 'ride',
    stoop = pose === 'bend',
    sit = pose === 'sit',
    kneel = pose === 'kneel',
    swim = pose === 'swim',
    held = pose === 'lift' || pose === 'guard' || a.carrier,
    stride = a.stride
  const steady = a.bather ? 0.18 : a.bearingShell ? 0.076 : held ? 0.21 : ride ? 0.63 : 1
  const role = a.character
  if (role) flinch(a, t)
  const reaction = a.choir ?? a.wager
  const cue = a.study?.(t)
  if (role && cue?.startle) role.braced = Math.max(role.braced, cue.startle)
  if (role && b[27].elements[11] === -2) b[27].elements[10] = role.braced
  const look = sight(a, t, eye, cue)
  const load = a.burden?.(t)
  if (load) {
    look.pitch -= 0.24 + 0.31 * load.track
    look.vertical += 0.24 * load.track
  }
  const cycle =
    t * (role ? (2 * Math.PI) / role.breath : 1.172 + 0.784 * random(id, 2)) +
    phase +
    0.291 * Math.sin(0.381 * t + phase)
  const breath = Math.sin(cycle)
  // Short intake, longer release. Keep the shift of weight on the
  // original beat and use the chest volume for the extra inhalation.
  const air = Math.sin(cycle + 0.22 * Math.sin(cycle)) + look.inhale + look.local * (cue?.breath ?? 0)
  b[31].elements[7] = clamp(air, -1.25, 1.25) * (0.53 + 0.47 * steady)
  const sway = drift(t, id, 7, 4.882, 0.564)
  const rest = drift(t, id, 23, 3.619)
  const gait = a.mount ? (a.mount.rideTime ?? t) * a.mount.pace + a.mount.phase : t * 3.8 + phase
  const lift =
    (a.bearingShell ? -0.272 : 0) +
    (stride?.rise ?? 0) +
    (ride && !a.seat ? 0.018 * Math.sin(2 * gait - 0.533) : 0)
  const pelvisCentre = [hips, pelvis, 0]
  const shift = a.supper || a.seat ? 0 : steady * (sit || kneel || ride ? 0.006 : 0.034) * sway
  pivot(
    b[1],
    b[0],
    pelvisCentre,
    0,
    (stride?.twist ?? 0) - shift * 0.81,
    -shift * 0.653,
    shift + (stride?.shift ?? 0),
    lift - 0.012 * Math.abs(shift),
    0
  )
  // The eyes lead, the head follows and the sternum turns last.
  // Keep fixed grips and rider choreography on their previous axes.
  const free = !held && !ride && !role && !a.bather && !a.bearingShell && !a.carry
  const dt = clamp(t - (a.chestTime ?? t), 0, 0.25)
  a.chestTime = t
  const chest = free
    ? (a.chestYaw ?? look.yaw) + (1 - Math.exp(-3.97 * dt)) * (look.yaw - (a.chestYaw ?? look.yaw))
    : look.yaw
  a.chestYaw = chest
  const turn = steady * (0.224 * chest + rest * 0.056) + (stride?.chest ?? 0)
  const freedom = (a.room ?? 1) * (1 - (stride?.weight ?? 0))
  let bow =
    (a.restBend ?? 0) +
    freedom * look.local * (cue?.incline ?? 0) +
    (a.sled ? role.lean * 0.62 + 0.054 * a.lurch : 0) +
    (a.glide ? role.lean * (stoop ? 0.25 : 1) + a.glide.pitch + look.local * (cue.incline ?? 0) : 0) +
    (a.dance
      ? role.lean +
        look.local * (cue?.incline ?? 0) +
        (role.gait?.[2] ?? 0.056) * Math.sin(2 * Math.PI * a.beat)
      : 0) +
    (role && stoop ? -0.236 + 0.38 * role.brace - 0.101 * role.build[1] : 0) +
    steady * (role?.braced ?? 0) * 0.136 +
    (a.bather?.tilt ?? 0) +
    steady *
      (stoop ? 0.173 * rest : ride ? 0.071 * Math.sin(gait) : swim ? 0.12 * breath : 0.067 * rest) +
    0.017 * breath +
    0.077 * look.agree
  // The scapulae stay under the lower valve as the bearer breathes.
  if (a.bearingShell) bow = 0.23 + 0.005 * breath
  pivot(
    b[2],
    b[1],
    pelvisCentre,
    bow,
    turn,
    steady * 0.073 * sway,
    0,
    (a.bearingShell ? 0.002 : 0.008) * breath,
    (a.bearingShell ? 0.001 : 0.005) * breath
  )
  const [x, y, z] = face.origin
  const tilt =
    (a.glide?.bank ?? 0) +
    look.local * ((a.restTilt ?? 0) + (cue?.tilt ?? 0)) +
    0.092 * drift(t, id, 10, 3.97) +
    0.061 * look.swing
  pivot(
    b[3],
    b[2],
    a.body.neck ?? [x, y - 0.108, z - 0.018],
    look.pitch -
      face.angles[0] -
      0.84 * (a.seatPitch ?? 0) -
      bow * (a.bather ? 0.94 : 0.61) -
      (a.bearingShell ? 0.62 : 0) +
      look.agree * 0.184,
    look.yaw - face.angles[1] - turn,
    tilt,
    0,
    a.bearingShell ? -0.049 : 0,
    a.bearingShell ? 0.03 : 0
  )
  a.answer = look.talk
  // In a wordless exchange the intake, opening and release have
  // different lengths. Avoid the regular chatter of a looping jaw.
  const voice = look.talk * (0.17 + 0.58 * (0.5 + 0.5 * Math.sin(cycle * 2.63 + phase)) ** 2)
  const smile =
    look.local * (cue?.smile ?? 0) +
    (0.535 * look.agree + 0.372 * look.talk + 0.253 * look.attention + 0.24 * drift(t, id, 22, 4.61)) *
      (a.u > 1376 ? -1 : 1)
  const narrow = clamp(
    look.local * ((a.restSquint ?? 0) + (cue?.squint ?? 0)) +
      0.16 * Math.max(0, smile) +
      0.08 * look.agree,
    0,
    0.42
  )
  const bias =
    (0.54 * look.talk + 0.48 * look.agree + 0.31 * look.attention + 0.38 * smile) *
    (random(id, 62) * 2 - 1)
  expression(
    b,
    face,
    Math.max(blink(t, id), 0.67 * (role?.braced ?? 0), cue?.blink ?? 0),
    look.horizontal,
    look.vertical,
    look.local * (cue?.brow ?? 0) -
      0.52 * (role?.braced ?? 0) +
      0.722 * look.talk +
      0.289 * rest +
      0.415 * look.attention,
    smile,
    Math.max(role ? role.lip : voice, look.local * (cue?.part ?? 0)),
    narrow,
    bias + (reaction?.bias ?? 0) * look.local
  )
  if (a.crown) {
    const [x, y, z] = face.origin
    a.crown.position
      .set(x, y + 0.124, z)
      .applyMatrix4(b[3])
      .applyMatrix4(a.o.matrixWorld)
  }
  if (a.bather) return stroke(a)
  for (const leg of legs) {
    const { hip, knee, ankle, thigh, d } = leg
    const foot = stride?.feet[d < 0 ? 0 : 1]
    if (a.support) {
      // Seated knees point up, unlike an upright walker's forward pole.
      b[thigh + 2].copy(a.support[thigh + 2])
      plant(b, thigh, hip, knee, ankle, b[1], b[thigh + 2], knee)
      continue
    }
    if (a.bank) {
      const rise = seatFoot(a, leg, foot)
      if (kneel) {
        root.fromArray(hip)
        bend.fromArray(knee)
        tip.fromArray(ankle)
        plantedStart.copy(root).applyMatrix4(b[1])
        joint.copy(bend)
        joint.y += rise
        plantedEnd.copy(tip).applyMatrix4(b[thigh + 2])
        for (let pass = 0; pass < 3; pass++) {
          segment(b[thigh], root, bend, plantedStart, joint, true)
          segment(b[thigh + 1], bend, tip, joint, plantedEnd, true)
          if (!a.kneeGap || pass === 2) break
          const correction = a.kneeGap(thigh)
          if (Math.abs(correction) < 0.0007) break
          joint.y -= clamp(correction, -0.029, 0.029)
        }
      } else plant(b, thigh, hip, knee, ankle, b[1], b[thigh + 2], undefined, true)
      continue
    }
    if (foot) pivot(b[thigh + 2], b[0], ankle, foot.pitch, foot.yaw ?? 0, 0, foot.x, foot.y, foot.z)
    else b[thigh + 2].identity()
    if (ride || kneel || sit || swim) {
      b[thigh].copy(b[1])
      if (a.seat) {
        // Bareback riders have no stirrups. The lower leg swings under
        // the supported knee and the foot trails the shin by part of a beat.
        const step = a.mount.gaitWeight ?? 1
        const angle = gait + d * 0.74 + 0.37 * phase
        const flex = 0.068 * step * Math.sin(angle)
        const point = 0.277 + 0.133 * random(id, 82 + d) - 0.53 * a.seatPitch
        const drop = point + 0.054 * step * Math.sin(angle - 0.83) + 0.013 * breath
        pivot(b[thigh + 1], b[1], knee, flex, 0, d * 0.019 * step * Math.cos(angle))
        pivot(b[thigh + 2], b[thigh + 1], ankle, drop, d * 0.105, -d * 0.049)
      } else {
        pivot(b[thigh + 1], b[1], knee, ride ? 0.086 * Math.sin(gait + d) : 0, 0, 0)
        b[thigh + 2].copy(b[thigh + 1])
      }
    } else plant(b, thigh, hip, knee, ankle, b[1], b[thigh + 2])
  }
  if (a.bearingShell && a.shellSupport) {
    for (const arm of arms) musselGrip(a, arm)
    return
  }
  for (const { shoulder, elbow, wrist, id: i, finger, knuckle, d } of arms) {
    const gesture = drift(t, id, 45 + d, 3.725 + d * 0.763, 0.432),
      which = random(id, 9) > 0.5 ? 1 : -1
    const reach = pose === 'reach' && d > 0,
      grip = (held && !(role && pose === 'guard' && d < 0)) || reach
    const phrase = look.swing * (which === d ? 1 : 0.219)
    const lead = clamp((gesture + 0.21) * 0.73 + 0.92 * phrase, 0, 1)
    const wave = Math.sin(t * (1.757 + 0.471 * random(id, 8)) + phase + d * 1.515)
    const effort = random(id, 31 + d)
    // The palm opens just after the forearm rises and settles a beat
    // after it drops. Exclude planted hands and load-bearing grips.
    const offer = free && !grip && !a.supper && !(sit && d < 0) ? phrase * freedom : 0
    const previous = (a.palms ??= [0, 0])
    const handIndex = d < 0 ? 0 : 1
    const lag = 1 - Math.exp(-dt * (offer > previous[handIndex] ? 8.3 : 5.7))
    const palm = (previous[handIndex] += (offer - previous[handIndex]) * lag)
    let raise = -0.128 - 0.537 * lead,
      out = d * (0.112 + effort * 0.189 + gesture * 0.096),
      bend = -0.113 - 0.946 * lead,
      turnHand = d * 0.355 * gesture
    if (grip) {
      raise = 0
      out = 0
      bend = 0
      turnHand = 0.031 * wave
    } else if (role && pose === 'guard') {
      // The left hand is free while the other stays wrapped around the haft.
      raise = 0.064 + 0.18 * role.look - 0.125 * gesture
      out = d * (0.079 + 0.077 * role.brace)
      bend = -0.28 - 0.38 * lead - 0.43 * role.braced
      turnHand = d * (0.26 * role.pitch + 0.181 * wave)
    } else if (ride) {
      raise = 0.098 * wave
      out = 0.064 * d * gesture
      bend = -0.194 * lead - 0.101 * wave
    } else if (swim) {
      raise = -0.46 + 0.613 * wave
      out = d * (0.158 + 0.237 * gesture)
      bend = -0.443 + 0.234 * wave
      turnHand = d * 0.716 * wave
    } else if (sit) {
      raise = -0.227 * lead
      out = -0.093 * rest
      bend = -0.812 * lead - 0.059 * breath
    } else if (kneel) {
      raise = -0.361 * lead
      out = d * (0.112 + 0.091 * gesture)
      bend = -0.427 * lead - 0.141 * gesture
    } else if (stoop) {
      raise = 0.371 * gesture - 0.157 * phrase - (role?.braced ?? 0) * (d > 0 ? 0.248 : 0.107)
      out = d * (0.198 + 0.127 * rest)
      bend = -0.422 * lead
      if (role) {
        // Some reach with an open hand, others draw one wrist up under
        // the ribs. Let the opposite arm act as a counterweight.
        const near = d * role.look > 0
        const tension = near ? 0.29 + 0.61 * role.brace + 0.1 * role.braced : 0.06
        bend -= tension * (0.69 + 0.48 * role.build[0])
        raise += 0.22 * role.pitch - 0.16 * tension
        turnHand += d * (0.38 * tension + 0.15 * role.look)
        out += d * (0.045 * role.build[1] + 0.063 * role.glance)
      }
    } else if (pose === 'open' || pose === 'reach') {
      out = d * (0.594 * gesture + 0.265 * phrase - 0.11)
      raise = 0.449 * rest - 0.362 * lead
      bend = -0.576 * lead
    }
    // A single attack scatters through the rows. The dominant arm
    // folds first and the other continues to bear weight on the ground
    // or the spear. Do this before the normal crowd clearance limit.
    if (a.listener && !grip && !stoop) {
      const front = d * role.look > 0
      const anticipation = role.glance * role.brace
      const recoil = role.braced * (front ? 1 : 0.42)
      if (sit) {
        raise -= 0.31 * recoil
        out += d * (0.08 + 0.16 * anticipation)
        bend -= 0.5 * recoil
      } else if (kneel) {
        out += d * (0.175 * recoil + 0.082 * role.look)
        raise -= 0.25 * anticipation
        bend -= 0.53 * recoil
      } else if (pose === 'stand' && cue?.startle) {
        // A free hand recoils towards the lower ribs. The trailing
        // arm counterbalances the lean instead of mirroring it.
        raise -= (front ? 0.325 : 0.095) * cue.startle
        bend -= (front ? 0.631 : 0.187) * cue.startle
        out += d * (0.175 * cue.startle + 0.063 * anticipation)
      } else if (pose === 'open' || pose === 'reach') {
        raise += 0.21 * role.pitch - 0.45 * recoil
        out += d * (0.12 * role.look + 0.27 * anticipation)
        bend -= 0.47 * recoil
      }
      turnHand += d * (0.24 * role.pitch - 0.35 * recoil)
    }
    if (reaction && !grip) {
      const rest = role.restArms?.[handIndex]
      if (rest) {
        // Counter the tilt of the ribs with the weight of the upper arm.
        // The two forearms keep different bends through the reaction.
        raise += rest[0]
        bend += rest[1]
        turnHand += rest[2]
        out += d * (rest[3] ?? 0)
      }
      const [side, , , fold, spread] = role.gesture
      const amount = cue.reach * (side === d ? 1 : 0.24) * look.local
      bend -= fold * amount
      out += d * spread * amount
      turnHand += d * (0.15 + fold) * amount
      raise -= 0.072 * amount
    }
    if (a.bearingShell) {
      // Brace at the hinge, elbows clear of the head. The weight is
      // taken up at the knees, with the original feet still planted.
      raise = -1.946
      out = d * 0.24
      bend = -0.964 + 0.012 * breath
      turnHand = d * 0.16
    } else if (a.room < 1 && !grip) {
      raise *= a.room
      bend *= a.room
      out *= a.room
      turnHand *= a.room
    }
    if (stride || a.tuck) {
      const f = Math.max(stride?.weight ?? 0, a.tuck || 0)
      // Fold open arms before walking. Gradually blend them into the
      // counter-swing of the opposite foot, including at the last step.
      const open = pose === 'open'
      raise =
        raise * (1 - f) +
        d * (stride?.swing ?? 0) * (1 - 0.68 * (a.tuck || 0)) +
        (open ? 0.78 * f : 0.14 * f)
      out = out * (1 - f) + d * (open ? -1.36 : -0.014) * f
      bend = bend * (1 - f) - (0.222 + 0.098 * gesture) * f
    }
    if (a.sled) {
      const load = d === role.hand
      raise = stoop ? 0.49 + 0.133 * a.lurch : -0.49 - 0.26 * role.braced
      out = d * (0.131 + role.shrug * 0.13)
      bend = stoop ? -0.33 - 0.21 * role.braced : -0.38
      turnHand = d * (0.44 * a.lurch - 0.12) * (load ? 0.88 : 0.43)
    }
    if (a.glide) {
      const lead = d === role.hand
      const moment = role.shrug * role.braced + 0.142 * cue.reach
      out = d * ((stoop ? 0.296 : 0.613) + role.shrug + moment + 0.147 * d * a.glide.swing)
      raise = lead ? -0.34 - 0.25 * a.glide.swing - 0.3 * moment : 0.32 + 0.218 * a.glide.swing
      bend = -0.24 - 0.38 * role.braced - 0.193 * gesture - (lead ? 0.23 : 0.09) * cue.reach
      turnHand = d * (0.44 * a.glide.swing - 0.215)
    }
    if (a.dance) {
      const front = d === role.hand
      const accent = Math.sin(a.beat * Math.PI + 0.58 * d)
      raise = front
        ? -0.561 - 0.456 * role.glance - 0.215 * accent
        : 0.18 + (role.gait?.[0] ?? 0.217) * accent
      out = d * (0.15 + role.shrug * (0.72 + 0.24 * accent))
      bend = front ? -0.184 - 0.336 * role.braced : -0.117 - 0.218 * role.glance
      turnHand = d * (0.31 * accent - 0.069)
    }
    if (kneel && (role?.response || reaction)) {
      // Palm targets share the chest frame, with a clear midline even
      // when both sets of fingers curl. The elbows still swing freely.
      const target = b[i + 2]
      const near = reaction ? reaction.side === d : d * role.look > 0
      const lift = (near ? 1 : 0.39) * (role.braced + (reaction ? 0.36 * cue.reach : 0))
      const open = 0.036 + 0.021 * (1 - (role.clutch ?? 0.45)) + 0.029 * lift
      pivot(
        target,
        b[2],
        wrist,
        -0.11 - 0.38 * lift + 0.079 * wave,
        d * (0.127 + 0.117 * role.glance),
        -d * (0.29 + 0.11 * lift),
        d * (open + (reaction ? role.gesture[4] * cue.reach * 0.3 : 0)),
        0.092 * lift + 0.036 * d * role.pitch + 0.026 * gesture,
        -0.054 * lift + 0.022 * wave
      )
      plant(b, i, shoulder, elbow, wrist, b[2], target)
    } else if (a.listener && reach) {
      // Follow the note with the free fingertips. The elbow can relax
      // on the way down rather than stretching the shoulder on the way up.
      const target = b[i + 2]
      const follow = reaction && d === reaction.side ? cue.reach * look.local : 0
      const lower =
        0.062 + 0.076 * role.glance + 0.084 * role.braced + follow * (role.gesture?.[3] ?? 0) * 0.28
      pivot(
        target,
        b[0],
        wrist,
        0.22 * rest,
        -0.34 * role.look,
        0.21 * wave,
        0.083 * role.look + 0.047 * wave + d * follow * (role.gesture?.[4] ?? 0) * 0.32,
        -lower,
        0.058 * role.braced
      )
      plant(b, i, shoulder, elbow, wrist, b[2], target)
    } else if (a.supper && d < 0) {
      // Ease over the lip of the table on the outward stroke and
      // withdraw above it. The supported hand remains on the bench.
      const reach = cue.reach
      const pose = role.handPose
      const lift = 4 * reach * (1 - reach)
      const target = b[i + 2]
      pivot(
        target,
        b[0],
        wrist,
        pose[0] + 0.38 * reach - 0.16 * lift,
        (pose[1] + 0.35 * turnHand) * (1 - reach) - 0.54 * reach,
        pose[2] + 0.12 * reach,
        pose[3] + 0.035 * reach,
        pose[4] + 0.038 * lift + (0.1 - pose[4]) * reach + 0.012 * rest * (1 - reach),
        pose[5] + (0.138 - pose[5]) * reach
      )
      plant(b, i, shoulder, elbow, wrist, b[2], target)
    } else if (a.carry) {
      const target = b[i + 2]
      a.carry(d, wrist, target)
      plant(b, i, shoulder, elbow, wrist, b[2], target, a.elbowDirection?.[d])
    } else if (kneel && free && !a.restBend && !a.supper) {
      // Keep the fingertips on their own side of the sternum. When
      // neighbours restrict the elbows, the two palms still need room
      // to turn inwards without the fingers passing through each other.
      const hand = b[i + 2]
      pivot(
        hand,
        b[2],
        wrist,
        -0.21 * lead + 0.08 * wave,
        d * (0.4 + 0.07 * gesture),
        -d * (0.19 + 0.12 * palm),
        d * (0.061 + 0.033 * lead * freedom),
        0.109 * lead * freedom + 0.025 * gesture,
        0.021 * wave - 0.047 * lead * freedom
      )
      plant(b, i, shoulder, elbow, wrist, b[2], hand)
    } else if (sit && d < 0 && !grip) {
      // Rest the palm on the moving kneecap. A completely free wrist
      // would cut through the raised leg on the return from a gesture.
      const hand = b[i + 2]
      const accent = (role?.braced ?? 0) + 0.25 * (role?.glance ?? 0)
      const tuck = a.wager ? cue.reach * role.gesture[3] : 0
      const lift = clamp(1.2 * lead + 0.68 * accent + 0.42 * tuck, 0, 1)
      // Measure from the bind wrist to the skinned patella. The Rocketbox
      // knees sit lower than the HumanForge pair after fitting the thigh.
      // Only the resting height changes, so the raised gesture stays put.
      const drop = a.body.family === 'HumanForge' ? 0.025 : a.body.feminine ? 0.039 : 0.052
      const leg = legs[0]
      v1.fromArray(leg.knee).applyMatrix4(b[leg.thigh])
      v1.sub(v2.fromArray(leg.knee))
      pivot(
        hand,
        b[0],
        wrist,
        -0.49 * lift,
        0.28 + 0.22 * lift,
        -0.035 + 0.24 * lift,
        v1.x - 0.021 * lift - 0.086 * tuck,
        v1.y + T.MathUtils.lerp(-drop, 0.123, lift),
        v1.z + 0.025 * lift
      )
      plant(b, i, shoulder, elbow, wrist, b[2], hand)
    } else if ((sit && d > 0) || grip) {
      const target = b[i + 2].identity()
      if (a.support) target.copy(a.support[18])
      else if (load) target.makeTranslation(0, -load.bend, load.bend * 0.47)
      else if (pose === 'lift' && role) {
        // Turn the empty palm inwards. The two load-bearing players
        // use the support frame above instead.
        const answer = a.wager?.side === d ? cue.reach : 0
        const draw = 0.085 * role.braced + 0.025 * (1 + d * wave)
        pivot(
          target,
          b[0],
          wrist,
          0.31 * role.pitch + answer * (role.gesture?.[3] ?? 0),
          turnHand + d * answer * (0.21 + (role.gesture?.[4] ?? 0)),
          0.16 * d * role.look,
          d * (draw - 0.046 * answer),
          -draw + 0.04 * answer,
          0.08 * role.glance
        )
      }
      plant(b, i, shoulder, elbow, wrist, b[2], target, a.support ? [0.77, 0, -0.71] : undefined, sit)
    } else if (pose === 'balance') {
      // Correct a small lean with the outstretched arm, then the wrist.
      pivot(b[i], b[2], shoulder, -0.038 * breath, -0.14 * sway, d * 0.068 * rest)
      pivot(b[i + 1], b[i], elbow, d * 0.081 * wave, 0, -0.063 * sway)
      pivot(b[i + 2], b[i + 1], wrist, 0.103 * gesture, 0, 0.084 * wave)
    } else {
      pivot(b[i], b[2], shoulder, raise, turnHand * 0.331, out)
      pivot(b[i + 1], b[i], elbow, bend, -0.149 * d * lead, d * 0.107 * gesture)
      pivot(
        b[i + 2],
        b[i + 1],
        wrist,
        -0.208 * gesture + 0.16 * palm,
        turnHand + d * 0.41 * palm,
        0.234 * d * wave
      )
    }
    if (a.support && d > 0) {
      // Keep the weight on the palm and spread fingers as the torso turns.
      b[finger].copy(b[i + 2])
      continue
    }
    const curlCue = look.local * (d < 0 ? (cue?.leftCurl ?? 0) : (cue?.rightCurl ?? 0))
    if (sit && d < 0 && !grip && !a.carry && !a.supper) {
      // The fingers follow the round front of the knee and straighten
      // when the hand lifts. The thumb remains alongside the kneecap.
      const curl = 0.42 * (1 - 0.76 * lead) + 0.032 * wave + curlCue * lead
      pivot(b[finger], b[i + 2], knuckle, curl, 0, -0.59 * curl)
      continue
    }
    pivot(
      b[finger],
      b[i + 2],
      knuckle,
      0,
      0,
      -d *
        (curlCue -
          0.2 * palm +
          0.087 +
          0.158 * lead +
          wave * 0.074 +
          (role?.clutch ?? 0) * (role?.braced ?? 0) * 0.55)
    )
  }
  if (a.dance) a.dance.follow(b, cue)
}
