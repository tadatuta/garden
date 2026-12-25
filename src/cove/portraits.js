import * as T from 'three'
import { point } from './studio.js'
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
  [1233, -0.42],
  [802, -0.67],
  [727, 0.89],
  [1431, 1.05],
  [1734, -1.16],
  [589, 0.49],
  [44, 0.73],
  [98, 0.62],
  [164, 0.57],
])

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
  const part =
    speaking * (0.39 + 0.23 * Math.sin(t * 11.4 + a.phase) + 0.15 * Math.sin(t * 17.31)) * (1 - reaction)
  if (a.grouped)
    pivot(a.b[f.slot], a.b[0], [0, -f.h * 0.62, 0], 0.052 * y, 0.101 * x, 0.034 * drift(t, id, 8, 2.76))
  expression(
    a.b,
    f,
    blink(t, id),
    0.62 * x * (1 - reaction) + (a.lookX ?? 0),
    0.48 * y * (1 - reaction) + (a.lookY ?? 0),
    0.28 * y + 0.36 * reaction,
    0.27 * listening + 0.11 * x,
    part
  )
}
export function portrait(s, x, y, d, width, height, hair = 0x5e4127, roll = 0, skin = 0xc3996e, anchor) {
  const yaw = turn.get(x) ?? 0.46 * random(x, 1) - 0.23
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
  const size = (d / focal) * (height * 0.68 + width * 0.39)
  const k = Math.floor(random(x, 37) * 6)
  if (hair < 0x303030 && skin === 0xc3996e) skin = 0x534532
  const length = [802, 1459, 589, 1380, 1512, 1738].includes(x) ? 1.74 : 0.5 + 0.47 * random(x, 4)
  sculpt(m, centre.toArray(), k, [angles.x, angles.y, angles.z], {
    size,
    hero: true,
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
  if (grouped) (s.portraits ??= []).push(mesh)
  return { yaw, mesh, actor }
}
