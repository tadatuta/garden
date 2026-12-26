import { color } from '../../paint.js'
import { hairStudy } from './hairStudy.js'
import { bind, pivot } from '../rig.js'

function crop(m, slot) {
  for (let j = 0; j < 27; j++) {
    const angle = -1.17 + j * 0.09
    const line =
      0.154 +
      0.381 * Math.cos(angle) -
      0.19 * Math.exp(-(((Math.abs(angle) - 1.12) / 0.24) ** 2)) +
      0.119 * (j % 2) +
      0.024 * Math.sin(4.51 * j)
    const lock = Array.from({ length: 15 }, (_, i) => {
      const t = i / 14
      const q = 0.83 - 5.12 * t
      const u = angle + (0.119 - 0.059 * t) * Math.cos(q)
      const y = line + (0.108 - 0.057 * t) * Math.sin(q)
      const radius = Math.sqrt(1 - ((y - 0.14) / 0.96) ** 2)
      const lift = 0.042 * Math.sin(Math.PI * t) - 0.095 * (1 - t) ** 5
      return [(0.759 + lift) * radius * Math.sin(u), y, (0.87 + lift) * radius * Math.cos(u) - 0.057]
    })
    const umber = color([0x31211d, 0x402921, 0x251c19, 0x493227][j % 4])
    const curl = m.curl(
      lock,
      [0.012, 0.051, 0.043, 0.03, 0.003],
      (x, y, z) => umber.clone().multiplyScalar(0.93 + 0.23 * Math.sin(46 * y + 15 * x)),
      18,
      7
    )
    bind(curl, slot, 2)
  }
}

export function topaz(w, a) {
  const { b, mount } = a
  a.o.name = 'Кудрявый всадник на чалом'
  // Broad temples, a short bridge, rounded cheeks and a deep chin.
  // Draw the lower lids up a little over a wide, uneven smile.
  b[27].elements.splice(0, 8, 0.32, 0.21, 0.58, 0.34, 0.34, 0.49, 0.22, 0)
  b[30].fromArray([
    0.37, -0.47, 0.79, -0.26, 0.46, -0.72, 0.58, 0.63, -0.21, 0.13, -0.57, 0.15, -0.76, 0.45, -0.53, 0.29,
  ])
  b[31].elements.splice(0, 7, 0.57, -0.23, -0.46, 0.44, 0.51, -0.74, 0.93)
  b[31].elements[13] = 1
  a.character = {
    name: a.o.name,
    cue: [19.65, 7.48],
    voice: 'chuckle',
    rate: 0.96,
    look: 0.18,
    pitch: -0.94,
    brace: 0.41,
    clutch: 0.52,
    breath: 3.79,
  }
  // He looks up over her turned shoulder, opening his elbow to echo
  // her lifted wrist. Both fists turn outwards, clear of her back.
  a.elbowDirection = { '-1': [-0.5, -1, -0.4], 1: [0.64, -1, -0.38] }
  a.carry = (d, wrist, target) => {
    const { glance, braced, lip } = a.character
    const gait = (mount.rideTime ?? 0) * mount.pace + mount.phase
    const rock = (mount.gaitWeight ?? 1) * Math.sin(gait + d * 0.91)
    const lift = d > 0 ? 0.46 * glance + 1.03 * braced + 0.113 * lip : 0
    pivot(
      target,
      b[1],
      wrist,
      0.26 - 1.01 * lift,
      d * (0.73 + 0.21 * lift),
      -0.36 * lift,
      d * (0.277 + 0.045 * lift) - wrist[0],
      0.302 + 0.013 * rock + 0.226 * lift - wrist[1],
      0.312 - 0.042 * lift - wrist[2]
    )
  }
  hairStudy(w, a, 'Тёмные завитки', crop)
}
