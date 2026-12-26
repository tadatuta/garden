import { Matrix4 } from 'three'
import { color } from '../../paint.js'
import { bind, pivot } from '../rig.js'
import { hairStudy } from './hairStudy.js'

// The short brown waves turn back just above the ear. A few lighter
// ridges break the silhouette of the upturned forehead.
function waves(m, slot) {
  const brown = color(0x593b24)
  const light = color(0xb48a54)
  for (const side of [-1, 1]) {
    for (let j = 0; j < 6; j++) {
      const path = Array.from({ length: 29 }, (_, i) => {
        const t = i / 28
        const angle = 0.34 * (1 - t) + side * (2.25 * t + 0.068 * Math.sin(9 * t))
        const arc = 1.19 - 0.114 * j + (0.68 + 0.05 * j) * t ** 1.7 - 0.091 * Math.sin(8 * t)
        const lift = 0.038 * Math.sin(11 * t + 0.3 * j) - 0.096 * (2 * t - 1) ** 6
        return [
          (0.767 + lift) * Math.sin(arc) * Math.sin(angle),
          0.14 + (0.969 + lift) * Math.cos(arc),
          (0.889 + lift) * Math.sin(arc) * Math.cos(angle) - 0.057,
        ]
      })
      const lock = m.curl(
        path,
        [0.009, 0.065, 0.048, 0.059, 0.003],
        (x, y, z) => brown.clone().lerp(light, 0.28 + 0.31 * y + 0.16 * Math.cos(32 * x + 12 * z + j)),
        36,
        7
      )
      bind(lock, slot, 2)
    }
  }
}

export function sway(w, a) {
  const { b, mount, body } = a
  a.o.name = 'Запрокинувшийся всадник на светлом коне'
  a.o.rotation.x = -0.138
  // Lean flanks, a lifted rib cage and a long, narrow profile with
  // a projecting bridge and slightly parted lips.
  b[27].elements.splice(0, 8, 0.34, -0.32, -0.16, 0.21, 0.14, 0.38, -0.23, -0.17)
  b[30].fromArray([
    -0.41, -0.56, 0.52, 0.37, 0.38, 0.75, -0.46, 0.17, -0.16, 0.47, 0.15, 0.38, 0.67, 0.18, -0.4, 0.12,
  ])
  b[31].elements.splice(0, 7, 0.71, -0.43, -0.63, 0.49, 0.78, 0.56, -0.27)
  const [period, huff] = mount.beast.voiceCue
  a.character = {
    name: a.o.name,
    cue: [period, huff + 1.82],
    voice: 'sigh',
    rate: 0.91,
    look: -0.34,
    pitch: -0.81,
    brace: 0.38,
    clutch: 0.22,
    breath: period / 4,
  }

  // His far hand rises past his brow as the horse exhales. The near
  // forearm slopes down alongside the mane, clear of the lifted knee.
  a.elbowDirection = { '-1': [-0.82, -0.3, 0.65], 1: [1, -0.31, -0.36] }
  a.carry = (d, wrist, target) => {
    const [x, y, z] = wrist
    const { glance, braced, lip } = a.character
    const gait = mount.phase + (mount.rideTime ?? 0) * mount.pace
    const step = (mount.gaitWeight ?? 1) * Math.sin(gait + 0.61 * d)
    if (d < 0) {
      const rise = 0.51 * glance + 0.97 * braced + 0.13 * lip
      pivot(
        target,
        b[2],
        wrist,
        -0.87 - 0.19 * rise,
        -0.39,
        0.47 + 0.18 * rise,
        -0.218 + 0.036 * rise - x,
        0.902 + 0.072 * rise + 0.013 * step - y,
        0.456 - 0.059 * rise - z
      )
    } else {
      pivot(
        target,
        b[1],
        wrist,
        1.39,
        0.48,
        0.02,
        0.246 - x,
        0.055 + 0.011 * step - y,
        0.328 - 0.025 * braced - z
      )
    }
  }

  // Hinge the chest, portrait and both arms together after the hand
  // solve. The pelvis and knees retain their fitted contact with the horse.
  const hip = [body.hips, body.pelvis, 0]
  const lean = new Matrix4()
  const act = a.update
  a.update = (actor, t, eye, d) => {
    act(actor, t, eye, d)
    pivot(lean, b[0], hip, -0.496 - 0.054 * a.character.glance)
    for (let i = 2; i <= 18; i++) b[i].premultiply(lean)
    for (const arm of body.arms) b[arm.finger].premultiply(lean)
  }
  hairStudy(w, a, 'Волны над лбом', waves)
}
