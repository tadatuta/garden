import * as T from 'three'
import { point } from './studio.js'
import { clamp } from '../paint.js'
import { Model } from '../world/art.js'
import { portrait as sculpt } from '../world/portrait.js'
import { attach, blink, drift, pivot, pulse, random } from '../world/rig.js'
import { expression } from '../world/acting.js'
import { focal, perch } from './register.js'

// Yaw of the portraits seen in profile in the original. The cap is swept
// into the nape on the far side, leaving the profile open at the temples.
const turn = new Map([
  [475, 1.08],
  [557, -1.11],
  [298, -0.83],
  [322, 0.27],
  [901, -0.44],
  [1459, -1.12],
  [1380, 0.47],
  [1181, 0.73],
  [1303, -0.83],
  [347, 0.9],
  [1233, -2.55],
  [396, 2.79],
  [1938, -0.71],
  [2003, -0.46],
  [802, -1.12],
  [727, 1.04],
  [1431, 1.05],
  [1734, -1.16],
  [589, 0.49],
  [44, 0.73],
  [98, 0.62],
  [164, 0.57],
])
// Interpret the two riders as a quiet exchange after the drake calls.
// The listener inhales after every second dip of the goldfinch.
const breaths = new Map([
  [475, [18, 4.16, 'chuckle', 1.08]],
  [557, [18, 5.62, 'sigh', 0.94]],
  [901, [17.76, 2.47, 'sigh', 1.04]],
  [802, [16.8, 6.71, 'sigh', 1.12]],
  [727, [16.8, 5.03, 'chuckle', 0.96]],
])
// Each group hears its own bird. Delays and reactions are an interpretation.
const listeners = [
  ['Удод · раскрытый веер', [396, 322, 418, 589, 635]],
  ['Утка на заднем плане', [98, 164, 155]],
  ['Зимородок · длинный клюв', [44, 112, 81, 39, 347]],
  ['Сова · лицевой диск', [298]],
  ['Щегол · алая маска', [1181, 1303]],
]
const focus = new T.Vector3()

function eyes(face, out) {
  return out.set(0, face.h * face.eyeline, 0).applyMatrix4(face.frame)
}

// Compose the registration tilt, roll in the painting and turn in depth.
// The same eyelids, eyebrows and lips as the rest of the garden are skinned
// in this local frame. No second pair of eyes is projected from the scan.
function animate(a, t) {
  const f = a.face
  const id = a.seed
  const reaction = a.reaction ?? 0
  const listening = a.engaged ?? 0
  const x = drift(t, id, 12, 2.49, 0.14)
  const y = drift(t, id, 13, 3.71, 0.19)
  const speaking = pulse((t + a.phase) % 7.6, 0.23, 0.57, 2.12, 2.69)
  let part =
    speaking * (0.39 + 0.23 * Math.sin(t * 11.4 + a.phase) + 0.15 * Math.sin(t * 17.31)) * (1 - reaction)
  let lookX = 0.62 * x * (1 - reaction) + (a.lookX ?? 0)
  let lookY = 0.48 * y * (1 - reaction) + (a.lookY ?? 0)
  let brow = 0.28 * y + 0.36 * reaction
  let smile = 0.27 * listening + 0.11 * x
  let closed = blink(t, id)
  if (f.breathAt != null) {
    const age = (t % f.breathPeriod) - f.breathAt
    const exhale = pulse(age, -0.32, -0.08, 0.4, 1.03)
    part = 0.18 * exhale
    brow += 0.12 * exhale
    smile += (f.voice[0] === 'chuckle' ? 0.24 : 0.05) * exhale
  }
  if (a.hushed) {
    closed = Math.max(closed, 0.87 * (1 - reaction))
    lookY -= 0.37 * (1 - reaction)
    part *= 0.28
  }
  if (a.listen) {
    const { bird, delay } = a.listen
    const [period, at] = bird.userData.coveVoiceCue
    const age = (t + period - at - delay) % period
    const glance = pulse(age, 0, 0.32, 1.03, 1.78) * (1 - reaction)
    if (glance > 0) {
      bird.localToWorld(focus.fromArray(bird.userData.coveVoice))
      a.o.worldToLocal(focus).applyMatrix4(f.inverse)
      focus.y -= f.h * f.eyeline
      const depth = Math.max(0.13, focus.z)
      lookX += (clamp(Math.atan2(focus.x, depth), -0.74, 0.74) - lookX) * glance
      lookY += (clamp(Math.atan2(focus.y, Math.hypot(focus.x, depth)), -0.64, 0.64) - lookY) * glance
      brow += 0.21 * glance
      part *= 1 - glance
    }
  }
  if (a.exchange?.peer) {
    const { lead, peer, bird } = a.exchange
    // Match the goldfinch's existing bill dip in birds.js, then allow time
    // for the first glance to settle before the other bather answers.
    const beat = (t + 9.23) % 8.88
    const birdLook = bird ? pulse(beat, 1.39, 1.68, 2.05, 2.52) : 0
    const answer = beat - (lead ? 0 : 0.48)
    const meeting = pulse(answer, 2.55, 2.85, 3.82, 4.47)
    const warmth = pulse(answer, 2.88, 3.21, 3.96, 4.63) * (1 - reaction)
    const weight = Math.max(birdLook, meeting) * (1 - reaction)
    if (weight > 0) {
      if (birdLook) bird.localToWorld(focus.fromArray(bird.userData.coveVoice))
      else peer.o.localToWorld(eyes(peer.face, focus))
      a.o.worldToLocal(focus).applyMatrix4(f.inverse)
      focus.y -= f.h * f.eyeline
      const depth = Math.max(0.12, focus.z)
      const horizontal = clamp(Math.atan2(focus.x, depth) * 1.35, -0.76, 0.76)
      const vertical = clamp(Math.atan2(focus.y, Math.hypot(focus.x, depth)) * 1.45, -0.72, 0.72)
      lookX += weight * (horizontal - lookX)
      lookY += weight * (vertical - lookY)
    }
    brow += 0.24 * birdLook * (1 - reaction) + 0.12 * warmth
    smile = 0.1 * listening + 0.08 * x + 0.36 * warmth
    part = (lead ? 0.16 : 0.09) * pulse(answer, 3.12, 3.26, 3.44, 3.67) * (1 - reaction)
    closed = Math.max(closed, 0.88 * pulse(answer, 4.12, 4.2, 4.25, 4.41) * (1 - reaction))
  }
  if (a.grouped)
    pivot(a.b[f.slot], a.b[0], [0, -f.h * 0.62, 0], 0.052 * y, 0.101 * x, 0.034 * drift(t, id, 8, 2.76))
  expression(a.b, f, closed, lookX, lookY, brow, smile, part)
}
export function portrait(
  s,
  x,
  y,
  d,
  width,
  height,
  hair = 0x5e4127,
  roll = 0,
  skin = 0xc3996e,
  anchor,
  yaw = turn.get(x) ?? 0.46 * random(x, 1) - 0.23
) {
  const w = s.world
  const grouped = !anchor
  const root = anchor ? point(...anchor) : point(x, y, d)
  const centre = point(x, y, d).sub(root)
  const orientation = new T.Matrix4()
    .makeRotationX(perch.pitch)
    .multiply(new T.Matrix4().makeRotationZ(roll))
    .multiply(new T.Matrix4().makeRotationY(yaw))
  const angles = new T.Euler().setFromRotationMatrix(orientation, 'YXZ')
  const m = new Model(w, 573, 656, s.name + ' · голова')
  m.heldCheeks = x === 901
  const size = (d / focal) * (height * 0.68 + width * 0.39)
  // The high brow at the hoopoe's crest, long profile on the duck,
  // and rounder head inside the shell are distinct in the painted group.
  const k =
    { 322: 0, 475: 1, 557: 4, 1380: 5, 1459: 2, 1715: 0, 1938: 1, 2003: 2, 727: 5 }[x] ??
    Math.floor(random(x, 37) * 6)
  if (hair < 0x303030 && skin === 0xc3996e) skin = 0x534532
  const length = [802, 1459, 589, 1380, 1512, 1738].includes(x) ? 1.74 : 0.5 + 0.47 * random(x, 4)
  sculpt(m, centre.toArray(), k, [angles.x, angles.y, angles.z], {
    size,
    hero: true,
    sitter: true,
    skin,
    wig: hair,
    length,
  })
  const mesh = m.mesh(w.flesh)
  mesh.position.copy(root)
  mesh.name = m.name
  const actor = attach(w, mesh, animate, {
    face: m.faces[0],
    seed: x + 197.36,
    grouped,
    covePortrait: true,
  })
  for (const [name, xs] of listeners) {
    const i = xs.indexOf(x)
    if (i < 0) continue
    const bird = w.rookery?.getObjectByName(name)
    if (bird?.userData.coveVoiceCue) actor.listen = { bird, delay: 0.12 + 0.163 * i }
    break
  }
  if (!grouped && breaths.has(x)) {
    const [period, at, sound, pitch] = breaths.get(x)
    actor.hushed = x === 901
    actor.face.breathPeriod = period
    actor.face.breathAt = at
    actor.face.voice = [sound, 6.3, 0.086, period, pitch]
  }
  if (!grouped && (x === 1459 || x === 1380)) {
    const lead = x === 1459
    const peer = w.cast.find((a) => a.exchange?.lead === !lead)
    const bird = lead ? w.rookery?.getObjectByName('Щегол · алая маска') : undefined
    actor.exchange = { lead, peer, bird }
    if (peer) peer.exchange.peer = actor
  }
  if (grouped) (s.portraits ??= []).push(mesh)
  return { yaw, mesh, actor }
}
