import { detach, hem, tailDrop } from './abyss/jelly.js'
import { Euler, MathUtils, Matrix4, Vector3 } from 'three'
import { pivot, pulse } from './rig.js'
import { base } from './map.js'

export const period = 32
export const catches = [11.235, 23.21]
export const waterY = 0.069
const { smootherstep } = MathUtils
// The chair is registered on the right panel. Use the same local coordinates
// for the impact solver, the water surface, and the casts' bind poses.
export const waterline = waterY - base(1718, 835)
const idle = new Matrix4()
const foot = 0.932
const firstContact = foot - waterline
const fallStart = 13.7
const fallTime = 2.04
const contact = fallStart + fallTime
const speed = (2 * (firstContact - 0.28)) / fallTime
// After the feet enter the water, drag limits the terminal speed.
function fallAt(t) {
  if (t < fallStart) return 0.28 * smootherstep(t, 10.8, fallStart)
  if (t < contact) return 0.28 + (firstContact - 0.28) * ((t - fallStart) / fallTime) ** 2
  const dt = t - contact
  return firstContact + speed * dt + (0.39 * dt * dt) / (1 + dt)
}

// The outstretched hand of the inverted second figure arrives first.
// Keep the two falls separate even at the closest point of the handoff.
const handAt = 19.76
const secondDepth = 5.031 - waterline
const descent = 2.62
export function secondFall(t) {
  if (t < handAt) return secondDepth * Math.max(0, 1 + (t - handAt) / descent) ** 2
  const dt = t - handAt
  // Match the entry velocity, then slow the submerged torso.
  return secondDepth + ((2 * secondDepth) / descent) * dt * (0.55 + 0.45 / (1 + dt))
}

// The two contractions follow the throat and breast. Their crests
// travel only downwards. The second travels with the upper lobe.
const strokes = [
  [9.82, fallStart, 'slip'],
  [16.56, detach, 'peel'],
]

export const plunges = [
  { t: contact + 0.005, x: -0.096, z: 0.33, force: 0.66 },
  { t: contact + 0.056, x: 0.435, z: 0.032, force: 0.54 },
  { t: contact + 1.47, x: -0.19, z: 0.036, force: 1.24 },
  { t: contact + 2.33, x: 0.264, z: 0.81, force: 0.89 },
  { t: handAt, x: -0.537, z: 0.803, force: 0.45 },
  { t: handAt + 0.23, x: 0.19, z: 0.32, force: 1.37 },
  { t: handAt + 0.69, x: -0.11, z: -0.19, force: 0.84 },
  { t: handAt + 1.38, x: 0.17, z: -0.18, force: 0.37 },
]

// A single score, sampled in world seconds. Each replacement starts out
// occluded (under the surface or inside the bronze seat), never in mid-air.
export function stageAt(seconds) {
  const t = seconds % period
  // Two different intervals of effort, separated by a short catch.
  // Changing the captive's bind transform is safe only while hidden.
  const turn = t >= 10.4 && t < 17.5 ? 1 : 0
  const loading = (t >= 10.4 && t < 13.01) || t >= 17.5
  const bill = pulse(t, 4, 6.8, 7.5, 10.28) + 0.88 * pulse(t, 11.84, 13.29, 14.26, 16.94)
  const swallow = turn ? smootherstep(t, 13.1, 16.89) : smootherstep(t, 5.7, 10.1)
  const lift = turn ? smootherstep(t, 10.49, 12.96) : smootherstep(t, 21.34, 27.86)
  // The panel leaves the supply unseen. A falling body is caught on the
  // lowered palm. The wrist yields under the weight before it can lift.
  const catchTime = catches[1 - turn]
  const dt = t - catchTime
  const approach = loading ? MathUtils.clamp(-dt / (turn ? 0.72 : 1.75), 0, 1) : 0
  const reveal = loading ? 1 - smootherstep(approach, 0.62, 1) : 1
  const catchWeight = loading ? pulse(dt, -0.045, 0.135, 0.159, turn ? 0.46 : 0.81) : 0
  const flutter =
    pulse(t, 4, 5.8, 8.3, 10.28) + pulse(t, 10.82, 12.64, 15.31, 17.29) + pulse(t, 21.72, 23.3, 25.3, 28)
  const jaw =
    pulse(t, 4.4, 5.86, 6.25, 7.41) +
    0.71 * pulse(t, 7.264, 8, 8.22, 9.16) +
    0.86 * pulse(t, 11.42, 12.87, 13.48, 14.3) +
    0.66 * pulse(t, 14.23, 14.88, 15.44, 16.73) +
    0.73 * pulse(t, 22, 25, 25.5, 27.86)
  const gulp = pulse(t, 8.18, 8.64, 8.76, 9.59) + pulse(t, 14.77, 15.38, 15.51, 16.59)
  const carry =
    -0.23 * bill + 0.64 * pulse(t, 8.6, 10.47, 10.58, 12.96) + 0.62 * pulse(t, 15.19, 18.24, 21.34, 27.86)
  const breath = pulse(t, 7, 11.6, 13.4, 16.3) + 0.84 * pulse(t, 16.35, 17.8, 18.65, 21.26)
  const reach = pulse(t, 7.6, 11.75, 12.3, 15.2)
  const slip = pulse(t, 10.8, fallStart, 14.1, 16.8)
  const first = pulse(t, 13.7, 15.22, 16.04, 16.94)
  const second = pulse(t, 17.51, 18.64, 19.95, 20.72)
  const release = Math.max(first, second)
  const recoil = pulse(t, 14.1, 16.01, 16.21, 17.83)
  // Keep the second prisoner in the neck until the first has cleared
  // the hem. Each swallowed body returns separately from the dark bore.
  // The leading foot clears it before the second reaches in headfirst.
  const incoming = t >= 20
  const refill = incoming ? 1 - smootherstep(t, 21.92, 26.64) : 0
  const drop = incoming ? -6.73 * refill : fallAt(t)
  const upperDrop = t < 22.16 ? secondFall(t) : -3.08 * (1 - smootherstep(t, 24.88, 27.89))
  const gather = incoming ? 1 - smootherstep(t, 24.24, 27.02) : smootherstep(t, 13.34, 15.5)
  const [onset, off] = strokes[t < 15 ? 0 : 1]
  const progress = MathUtils.clamp((t - onset) / (off - onset), 0, 1)
  const pressure = pulse(t, onset, onset + 0.44, off, off + 0.37)
  const crest = pressure > 0 ? 6.24 - (t < 15 ? 2.81 : 0.94) * progress : 6.24
  const shiver = release * Math.sin(5.37 * t)
  return {
    t,
    turn,
    loading,
    approach,
    reveal,
    catchWeight,
    gulp,
    second,
    upperDrop,
    pressure,
    crest,
    bill,
    swallow,
    lift,
    jaw,
    carry,
    reach,
    slip,
    release,
    flutter,
    shiver,
    breath,
    recoil,
    drop,
    gather,
    refill,
    incoming,
  }
}

// The lowest pair of folds and the trailing tip cross the surface at
// different times. Solve in material coordinates once, then sample the
// actual moving vertices so a skipped frame cannot displace a splash.
export function filmContacts(shell, deform, sides) {
  const { bindPoint, position } = shell.geometry.attributes
  let tip = position.count - sides
  for (let i = tip + 1; i < position.count; i++) if (bindPoint.getY(i) > bindPoint.getY(tip)) tip = i
  function contact(i, path, force, sound) {
    const travel = bindPoint.getY(i) - waterline
    let lo = fallStart,
      hi = 22
    for (let j = 0; j < 26; j++) {
      const t = (lo + hi) / 2
      if (path(t) < travel) lo = t
      else hi = t
    }
    const t = hi
    deform(stageAt(t), fallAt(t), secondFall(t), waterline)
    return { t, x: position.getX(i), z: position.getZ(i), force, sound, vertex: i }
  }
  return [
    contact(sides / 4, fallAt, 0.55, 'slosh'),
    contact((3 * sides) / 4, fallAt, 0.46),
    contact(tip, tailDrop, 0.32, 'drip'),
  ]
}

// The hooded man's fingers and the mouth share the head transform. Sample
// at emission time, so a drop already in flight cannot follow a nod.
export const heaves = [
  [5.38, 0.52, 0.73],
  [10.96, 0.91, 1],
  [12.44, 0.32, 0.67],
  [19.96, 0.59, 0.8],
  [23.98, 0.81, 0.91],
]
export function heaveAt(t, chest, head) {
  let draw = 0,
    effort = 0,
    open = 0
  for (const [start, duration, strength] of heaves) {
    const dt = t - start
    draw += strength * pulse(dt, -1.17, -0.36, -0.24, 0.13)
    effort += strength * pulse(dt, -0.28, 0.13, duration * 0.67, duration + 0.62)
    open += pulse(dt, -0.27, -0.02, duration, duration + 0.46)
  }
  open = Math.min(open, 1)
  pivot(
    chest,
    idle,
    [2.31, 1.223, -0.245],
    -0.036 * effort,
    0.022 * effort,
    0.093 * effort - 0.057 * draw,
    -0.027 * effort
  )
  pivot(
    head,
    chest,
    [1.211, 0.943, 0.041],
    0.175 * effort - 0.16 * draw,
    -0.164 * effort,
    0.113 * draw - 0.128 * effort,
    0,
    -0.023 * effort
  )
  return { draw, effort, open }
}

const chest = new Matrix4(),
  head = new Matrix4()
export function mouthAt(t, face) {
  const { open } = heaveAt(t, chest, head)
  return new Vector3(0, -0.505 - 0.11 * open, 0.754)
    .multiplyScalar(face.h)
    .applyMatrix4(face.frame)
    .applyMatrix4(head)
}

const strains = [5.15, 10.96, 18.93, 23.69]
export function strainAt(t, hip) {
  let brace = 0,
    push = 0
  for (const start of strains) {
    const dt = t - start
    brace += pulse(dt, -1.07, -0.31, 0.39, 1.43)
    push += pulse(dt, -0.35, 0.017, 0.56, 1.22) * (0.84 + 0.16 * Math.cos(19 * dt))
  }
  pivot(
    hip,
    idle,
    [-1.79, 0.772, -0.227],
    -0.09 * push,
    0.125 * push,
    0.173 * brace - 0.14 * push,
    0.086 * push,
    0.042 * brace,
    0.057 * push
  )
  return { brace, push }
}

// The stream of gold in the panel contains three distinct disks. Reuse the
// three meshes in successive volleys, hiding them only below the waterline.
function orientDucat(rotation, k, angle) {
  return rotation.set(1.28 + angle, 0.136 * k + 0.54 * Math.sin(angle), 0.15 + 0.34 * angle)
}

const gravity = 3.56
export const flights = strains.flatMap((s, i) => {
  const times = [[0, 0.306], [0, 0.258, 0.517], [0], [0, 0.295, 0.54]][i]
  return times.map((delay, k) => {
    const t = s + delay
    const hip = new Matrix4()
    strainAt(t, hip)
    const from = new Vector3(-1.178, 1.043, -0.219).applyMatrix4(hip)
    const vx = 0.386 + 0.079 * Math.sin(4 * i + k * 2.4)
    const vz = 0.289 + 0.139 * Math.cos(i + k * 3.72)
    const vy = -0.22 + 0.096 * Math.sin(i + k)
    const duration = (vy + Math.sqrt(vy ** 2 + 2 * gravity * (from.y - waterline))) / gravity
    const spin = (k === 1 ? -1 : 1) * (7.4 + 2.3 * i + k)
    // Project the struck face onto the water at contact, even if the
    // rendered frame has already carried the coin below the surface.
    const rotation = orientDucat(new Euler(), k, spin * duration)
    const flat = Math.abs(new Vector3(0, 1, 0).applyEuler(rotation).y)
    return {
      k,
      start: t,
      t: t + duration,
      from,
      vx,
      vy,
      vz,
      x: from.x + vx * duration,
      z: from.z + vz * duration,
      force: 0.23 + 0.19 * flat,
      flat,
      spin,
    }
  })
})
export function ducatAt(t, f) {
  const { from, start, spin, vx, vy, vz } = f
  const dt = t - start,
    wet = Math.max(0, t - f.t)
  // Water brakes the spinning disc. Drag is integrated in closed form
  // so pause, seeking and different frame rates all give the same bend.
  const travel = dt - wet + (0.2 * Math.log1p(3 * wet)) / 3
  return {
    x: from.x + vx * travel,
    z: from.z + vz * travel,
    y: wet
      ? waterline - (1.34 * Math.log1p(1.65 * wet)) / 1.65
      : from.y + vy * dt - 0.5 * gravity * dt * dt,
    angle: spin * travel,
  }
}

export function play(w, scene, origin) {
  // The dark recess inside the seat hides both returns, including their shadows.
  if (w.uniforms.soulSeat) w.uniforms.soulSeat.value = origin.y + 7.46
  const surface = origin.y + waterline
  let previous
  function poseAt(seconds) {
    const pose = (scene.pose = stageAt(seconds))
    const { t, recoil, drop, gather } = pose
    // Keep the full painted column of three coins and the open mouth in
    // the still mode. In motion neither liquid nor gold hangs suspended.
    const beat = (pose.beat = w.motion === 'still' ? 11.63 : t)
    // Continue the outgoing trajectories under water even when the two
    // actor meshes have already been recycled inside the chair.
    const lip = scene.deform(pose, fallAt(t), secondFall(t), waterline)
    if (w.uniforms.soulHem) w.uniforms.soulHem.value = origin.y + lip - 3.19
    scene.lower.position.set(origin.x, origin.y - drop, origin.z)
    scene.lower.rotation.y = -0.205 * gather + 0.04 * pose.shiver
    scene.lower.visible = drop < 6.1 && drop > -6.56
    const { second, upperDrop } = pose
    scene.upper.position.set(
      origin.x - 0.117 * second,
      origin.y - 0.172 * pose.reach - 0.139 * recoil - upperDrop,
      // The reaching wrist passes behind the raised fingers, then slips free.
      origin.z + 0.181 * recoil - 0.204 * second - 0.389 * pulse(t, 7.6, 9.87, 13.2, 15.2)
    )
    scene.upper.rotation.y = -0.41 * second
    scene.upper.visible = upperDrop < 10.21 && upperDrop > -2.64
    scene.flow.gold.clear()
    for (const coin of scene.coins) {
      coin.visible = false
      coin.position.copy(origin)
      coin.rotation.set(0, 0, 0)
    }
    const crossed = (at) => previous !== undefined && previous < at && t >= at && t - previous <= 0.45
    for (const f of flights) {
      if (crossed(f.t)) w.chime?.(origin.x + f.x, origin.z + f.z, f.k, surface, f.flat)
      if (beat < f.start || beat > f.t + 0.71) continue
      const coin = scene.coins[f.k]
      const { x, y, z, angle } = ducatAt(beat, f)
      coin.visible = y > waterline - 0.21
      coin.position.set(origin.x + x, origin.y + y, origin.z + z)
      orientDucat(coin.rotation, f.k, angle)
      scene.flow.gold.track(f.k, x, y, z, coin.rotation)
    }
    scene.flow.update(beat)
    if (w.pitSound) {
      // Two separate weights stretch the collar as they pass the
      // underside of the chair. Keep these quiet and above the pit.
      if (crossed(23.47)) w.pitSound(origin.x, origin.z, 'settle', origin.y + 6.29)
      if (crossed(26.51)) w.pitSound(origin.x, origin.z, 'draw', origin.y + 6.29)
      for (const [, at, kind] of strokes) {
        if (!crossed(at)) continue
        const y = origin.y + (kind === 'peel' ? 6.29 : hem - fallAt(at))
        w.pitSound(origin.x, origin.z, kind, y)
      }
      for (const hit of scene.flow.film) {
        if (hit.sound && crossed(hit.t))
          w.pitSound(origin.x + hit.x, origin.z + hit.z, hit.sound, surface)
      }
      const feet = plunges[0],
        hand = plunges[4]
      if (crossed(feet.t)) w.pitSound(origin.x + feet.x, origin.z + feet.z, 'plunge', surface)
      if (crossed(hand.t)) w.pitSound(origin.x + hand.x, origin.z + hand.z, 'dive', surface)
      // The first drop carries two cues. Its launch point stays at the lips
      // even after the head recoils and the drop reaches the pool.
      for (const { s, p, t, x, z } of scene.flow.sounds) {
        if (crossed(s)) w.pitSound(origin.x + p.x, origin.z + p.z, 'retch', origin.y + p.y)
        if (crossed(t)) w.pitSound(origin.x + x, origin.z + z, 'pour', surface)
      }
    }
    previous = t
  }
  poseAt(0)
  w.animate.push(poseAt)
}
