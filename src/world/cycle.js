import { MathUtils, Matrix4, Vector3 } from 'three'
import { pivot, pulse } from './rig.js'
import { base } from './map.js'

export const period = 32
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

export const plunges = [
  { t: contact + 0.01, x: -0.193, z: 0.325, force: 0.66 },
  { t: contact + 0.063, x: 0.376, z: -0.137, force: 0.54 },
  { t: contact + 1.47, x: -0.19, z: 0.036, force: 1.24 },
  { t: contact + 2.33, x: 0.264, z: 0.81, force: 0.89 },
]

// A single score, sampled in world seconds. Each replacement starts out
// occluded (under the surface or inside the bronze seat), never in mid-air.
export function stageAt(seconds) {
  const t = seconds % period
  const bill = pulse(t, 4, 6.8, 7.5, 11.4)
  const swallow = smootherstep(t, 5.7, 10.1)
  const lift = smootherstep(t, 20.4, 27.86)
  const flutter = pulse(t, 4, 5.8, 8.3, 11.1) + pulse(t, 21, 23.3, 25.3, 28)
  const jaw =
    pulse(t, 4.4, 5.86, 6.25, 7.41) +
    0.71 * pulse(t, 7.264, 8, 8.22, 9.16) +
    0.73 * pulse(t, 22, 25, 25.5, 27.86)
  const carry = -0.23 * bill + 0.62 * pulse(t, 8.67, 13.34, 21.4, 27.86)
  const breath = pulse(t, 7, 11.6, 13.4, 17.9)
  const reach = pulse(t, 7.6, 11.75, 12.3, 15.2)
  const slip = pulse(t, 10.8, fallStart, 14.1, 16.8)
  const release = pulse(t, 13.7, 15.22, 17.1, 19.12)
  const recoil = pulse(t, 14.1, 17.2, 20.1, 24.8)
  const incoming = t >= 19
  const refill = incoming ? 1 - smootherstep(t, 19.4, 27.6) : 0
  const drop = incoming ? -5.56 * refill : fallAt(t)
  const gather = incoming ? 1 - smootherstep(t, 22.6, 27.86) : smootherstep(t, 13.34, 15.5)
  const shiver = release * Math.sin(5.37 * t)
  return {
    t,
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
      force: 0.29 + k * 0.045,
      spin: (k === 1 ? -1 : 1) * (7.4 + 2.3 * i + k),
    }
  })
})
export function ducatAt(t, f) {
  const { from, start, spin, vx, vy, vz } = f
  const dt = t - start,
    wet = Math.max(0, t - f.t)
  const travel = dt - 0.8 * wet
  return {
    x: from.x + vx * travel,
    z: from.z + vz * travel,
    y: wet ? waterline - 1.34 * wet : from.y + vy * dt - 0.5 * gravity * dt * dt,
    angle: spin * travel,
  }
}

export function play(w, scene, origin) {
  let previous
  function poseAt(seconds) {
    const pose = (scene.pose = stageAt(seconds))
    const { t, breath, slip, recoil, drop, release, gather, refill } = pose
    // Keep the full painted column of three coins and the open mouth in
    // the still mode. In motion neither liquid nor gold hangs suspended.
    const beat = (pose.beat = w.motion === 'still' ? 11.63 : t)
    const stretch = 1 + slip * 0.09 - recoil * 0.18
    scene.shell.scale.set(1 - 0.037 * breath, stretch, 1 + 0.029 * breath)
    scene.shell.position.y = origin.y - 6.31 * (stretch - 1)
    const { wash, aperture } = scene.shell.material.uniforms
    wash.value = breath
    aperture.value = release + 0.45 * pulse(t, 21, 23.9, 24.7, 27.9)
    if (w.uniforms.soulHem) w.uniforms.soulHem.value = scene.shell.position.y + 3.19 * (stretch - 1)
    const size = 1 - 0.619 * smootherstep(refill, 0.245, 1)
    scene.lower.scale.setScalar(size)
    scene.lower.position.set(origin.x, origin.y - drop + foot * (1 - size), origin.z - 0.51 * refill)
    scene.lower.rotation.y = -0.205 * gather + 0.04 * pose.shiver
    scene.lower.visible = drop < 6.1 && refill < 0.995
    scene.upper.position.y = origin.y - 0.172 * pose.reach + 0.668 * recoil
    scene.upper.position.z = origin.z + 0.181 * recoil
    for (const coin of scene.coins) {
      coin.visible = false
      coin.position.copy(origin)
      coin.rotation.set(0, 0, 0)
    }
    const crossed = (at) => previous !== undefined && previous < at && t >= at && t - previous <= 0.45
    for (const f of flights) {
      if (crossed(f.t)) w.chime?.(origin.x + f.x, origin.z + f.z, f.k)
      if (beat < f.start || beat > f.t + 0.21) continue
      const coin = scene.coins[f.k]
      const { x, y, z, angle } = ducatAt(beat, f)
      coin.visible = true
      coin.position.set(origin.x + x, origin.y + y, origin.z + z)
      coin.rotation.set(1.28 + angle, 0.136 * f.k + 0.54 * Math.sin(angle), 0.15 + 0.34 * angle)
    }
    scene.flow.update(beat)
    if (w.pitSound) {
      if (crossed(8.64)) w.pitSound(origin.x - 1.46, origin.z, 'gulp')
      for (const [start] of heaves)
        if (crossed(start)) w.pitSound(origin.x + 1.03, origin.z + 0.12, 'retch')
      for (const hit of scene.flow.sounds)
        if (crossed(hit.t)) w.pitSound(origin.x + hit.x, origin.z + hit.z, 'pour')
      if (crossed(plunges[0].t)) w.pitSound(origin.x + plunges[0].x, origin.z + plunges[0].z, 'plunge')
    }
    previous = t
  }
  poseAt(0)
  w.animate.push(poseAt)
}
