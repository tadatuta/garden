import { Matrix4 } from 'three'
import { color, TAU } from '../../paint.js'
import { bind, pivot } from '../rig.js'
import { sweep } from '../sculpt.js'
import { hairStudy } from './hairStudy.js'

// The dark edge of the hair runs almost straight down to the ear.
// Lay shallow overlapping locks over the crown, ending inside the crop.
function crop(m, slot) {
  const umber = color(0x775435)
  const ochre = color(0xb39566)
  for (const d of [-1, 1]) {
    for (let j = 0; j < 8; j++) {
      const phase = 0.61 * j + d
      const end = 1.54 + 0.087 * j
      const path = Array.from({ length: 25 }, (_, i) => {
        const t = i / 24
        const arc = 0.99 - 0.102 * j + (end - 0.99 + 0.102 * j) * t ** 1.72
        const angle = -0.24 * (1 - t) + d * ((1.21 + 0.232 * j) * t + 0.068 * Math.sin(9 * t + phase))
        const bow = Math.sin(Math.PI * t)
        const rise = 0.023 * Math.sin(13 * t + phase) + 0.026 * bow - 0.072 * (2 * t - 1) ** 6
        const r = 0.062 * bow ** 0.57 + 0.001
        return [
          (0.756 + rise) * Math.sin(arc) * Math.sin(angle),
          0.14 + (0.962 + rise) * Math.cos(arc),
          (0.865 + rise) * Math.sin(arc) * Math.cos(angle) - 0.057,
          r * 0.57,
          r,
        ]
      })
      const lock = sweep(
        m,
        path,
        (x, y, z, i) =>
          umber
            .clone()
            .lerp(
              ochre,
              0.32 + 0.21 * y + 0.24 * Math.cos((TAU * i) / 8) + 0.09 * Math.sin(31 * z + phase)
            ),
        8,
        [0, 1, 0.3]
      )
      bind(lock, slot, 2)
    }
  }
}

export function branch(w, a) {
  const { b, body, mount } = a
  a.o.name = 'Обернувшийся всадник у развилки рогов'
  // A high forehead, a pale ridge along the nose and a small blunt
  // chin. Keep the lower cheek in shadow and the brows almost level.
  b[27].elements.splice(0, 8, 0.43, -0.12, 0.19, 0.32, 0.45, 0.31, -0.18, -0.24)
  b[30].fromArray([
    -0.29, 0.16, 0.45, 0.57, -0.15, 0.82, -0.43, -0.14, -0.28, 0.79, -0.52, 0.19, -0.89, -0.48, -0.63,
    -0.18,
  ])
  b[31].elements.splice(0, 7, 0.32, -0.27, -0.42, 0.28, -0.67, -0.54, 0.42)
  const [period, call] = mount.beast.voiceCue
  a.character = {
    name: a.o.name,
    cue: [period, call + 1.08],
    voice: 'sigh',
    rate: 0.98,
    look: -1.92,
    pitch: -0.21,
    brace: 0.37,
    clutch: 0.28,
    breath: period / 5,
  }
  hairStudy(w, a, 'Короткие русые пряди', crop)

  // The fork crosses the hand in projection. Keep the elbow low and
  // the palm free, clear of both the horse's crest and the second rider.
  a.elbowDirection = { '-1': [-0.57, -1, -0.16], 1: [0.07, -1, -0.26] }
  a.carry = (d, wrist, target) => {
    const [x, y, z] = wrist
    const { braced, glance, lip } = a.character
    const beat = (mount.rideTime ?? 0) * mount.pace + mount.phase
    const step = (mount.gaitWeight ?? 1) * Math.sin(beat + 0.62 * d)
    if (d > 0) {
      const rise = 0.43 * glance + 1.13 * braced + 0.12 * lip
      pivot(
        target,
        b[2],
        wrist,
        -0.55 - 0.15 * rise,
        1.47 + 0.17 * rise,
        -0.46 + 0.06 * step,
        0.411 + 0.028 * rise - x,
        0.541 + 0.046 * rise + 0.008 * step - y,
        0.379 - 0.022 * rise - z
      )
    } else {
      pivot(
        target,
        b[1],
        wrist,
        0.58,
        -0.41,
        0.12,
        -0.249 - x,
        0.268 + 0.015 * step - y,
        0.393 - 0.021 * braced - z
      )
    }
  }

  // Turn above the seat, taking the arms and portrait with the ribs.
  // Let the fingers uncurl a little before he hears the reply.
  const twist = new Matrix4()
  const waist = [body.hips, body.pelvis + 0.117, 0.019]
  const { knuckle, finger } = body.arms[1]
  const act = a.update
  a.update = (actor, t, eye, distance) => {
    act(actor, t, eye, distance)
    const { glance, braced } = a.character
    const turn = 0.38 + 0.19 * glance + 0.089 * (a.listening ?? 0)
    pivot(twist, b[0], waist, -0.148 - 0.13 * braced, -turn)
    for (let i = 2; i <= 18; i++) b[i].premultiply(twist)
    for (const arm of body.arms) b[arm.finger].premultiply(twist)
    pivot(twist, b[0], knuckle, 0, 0.29 + 0.24 * glance, -0.12 * braced)
    b[finger].multiply(twist)
  }
}
