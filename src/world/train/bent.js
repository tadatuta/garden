import { color } from '../../paint.js'
import { bind, pivot } from '../rig.js'
import { hairStudy } from './hairStudy.js'

// A narrow part opens over the forehead. Sweep the ochre ridges back
// into the darker waves behind the ears, leaving the cheeks clear.
function waves(m, slot) {
  const umber = color(0x654427),
    ochre = color(0xb1834b)
  for (const d of [-1, 1]) {
    for (let j = 0; j < 5; j++) {
      const path = Array.from({ length: 33 }, (_, i) => {
        const t = i / 32
        const angle = -0.036 + d * (1.97 * t + 0.074 * Math.sin(7 * t))
        const arc = 0.97 - 0.096 * j + (1.06 + 0.07 * d) * t ** 1.8 - 0.127 * Math.sin(9 * t)
        const lift = 0.044 * Math.sin(Math.PI * t) - 0.086 * (2 * t - 1) ** 6
        return [
          (0.763 + lift) * Math.sin(arc) * Math.sin(angle),
          0.14 + (0.963 + lift) * Math.cos(arc),
          (0.872 + lift) * Math.sin(arc) * Math.cos(angle) - 0.057,
        ]
      })
      const lock = m.curl(
        path,
        [0.008, 0.055, 0.059, 0.047, 0.004],
        (x, y, z) => umber.clone().lerp(ochre, 0.34 + 0.31 * y + 0.19 * Math.sin(39 * z + j)),
        38,
        7
      )
      bind(lock, slot, 2)
    }
  }
}

export function bent(w, a) {
  const { b, mount } = a
  a.o.name = 'Всадник на светлом козле'
  a.o.position.x = -0.412
  a.o.rotation.x = 0.036
  // High cheekbones and a long, straight bridge over a narrow chin.
  b[27].elements.splice(0, 8, 0.31, -0.26, 0.16, 0.28, 0.32, 0.24, -0.15, -0.43)
  b[30].fromArray([
    -0.22, -0.63, 0.71, 0.44, -0.09, 0.73, -0.38, 0.22, -0.23, 0.94, -0.36, 0.52, -0.34, 0.08, -0.61,
    0.34,
  ])
  b[31].elements.splice(0, 7, 0.28, -0.37, -0.47, 0.43, -0.17, -0.47, 0.28)
  const [period, call] = mount.beast.voiceCue
  a.character = {
    name: a.o.name,
    cue: [period, call + 1.86],
    voice: 'laugh',
    rate: 0.94,
    look: -0.76,
    pitch: 0.56,
    brace: 0.49,
    clutch: 0.43,
    breath: 3.91,
  }

  // Keep the reaching arm outside the backward hook of the horn.
  // Draw it in at the end of the bleat, then extend it again.
  a.elbowDirection = { '-1': [-0.86, -0.44, -0.08], 1: [0.62, -1, -0.22] }
  a.carry = (d, wrist, target) => {
    const [x, y, z] = wrist
    const { glance, braced, lip } = a.character
    const gait = (mount.rideTime ?? 0) * mount.pace + mount.phase
    const sway = (mount.gaitWeight ?? 1) * Math.sin(gait + 0.72 * d)
    if (d < 0) {
      const draw = 0.37 * glance + 1.08 * braced + 0.12 * lip
      pivot(
        target,
        b[1],
        wrist,
        0.21 - 0.39 * draw,
        -0.61 - 0.19 * draw,
        0.13 + 0.33 * draw,
        -0.39 - 0.045 * draw - x,
        0.502 + 0.012 * sway + 0.05 * draw - y,
        0.584 - 0.115 * draw - z
      )
    } else {
      pivot(
        target,
        b[1],
        wrist,
        0.49,
        0.57,
        -0.09,
        0.316 - x,
        0.321 + 0.014 * sway - y,
        0.382 - 0.025 * braced - z
      )
    }
  }
  hairStudy(w, a, 'Волны над висками', waves)
}
