import { color, TAU } from '../../paint.js'
import { hairStudy } from './hairStudy.js'
import { bind } from '../rig.js'

function coils(m, slot) {
  // Gather two loops over the crown. The low bend of each loop sinks
  // into the parting and the high bend follows the skull.
  for (const d of [-1, 1]) {
    for (let j = 0; j < 3; j++) {
      const lock = Array.from({ length: 39 }, (_, i) => {
        const u = i / 38,
          a = TAU * u
        const r = 0.325 + 0.052 * j
        return [
          d * (0.251 - r * Math.cos(a)),
          0.927 + 0.238 * Math.sin(Math.PI * u) - 0.034 * j + 0.061 * Math.sin(2 * a),
          1.39 * r * Math.sin(a) - 0.094 + 0.052 * d,
        ]
      })
      const dye = color([0x956436, 0xc08a46, 0x926037][j])
      bind(
        m.curl(
          lock,
          [0.029, 0.094, 0.099, 0.078, 0.016],
          (x, y, z) => dye.clone().multiplyScalar(0.96 + 0.17 * Math.sin(79 * y + 12 * z)),
          48,
          9
        ),
        slot,
        2
      )
    }
    // Leave a spiral in front of each ear, longer on the right.
    for (let j = 0; j < 2; j++) {
      const spiral = Array.from({ length: 39 }, (_, i) => {
        const u = i / 38,
          a = u * 10.42 + j * 0.51
        const arc = 0.83 + 0.88 * u,
          turn = 0.62 + 0.56 * u + 0.093 * Math.sin(a)
        const r = 0.075 * Math.cos(a) + 0.061 * u
        return [
          d * (0.739 + r) * Math.sin(arc) * Math.sin(turn),
          0.756 - (1.16 - 0.098 * d) * u + 0.041 * Math.sin(a),
          (0.861 + r) * Math.sin(arc) * Math.cos(turn) - 0.057,
        ]
      })
      bind(m.curl(spiral, [0.014, 0.056, 0.064, 0.027, 0.002], j ? 0xd29c57 : 0x95562d, 49, 7), slot, 2)
    }
  }
}

export function pome(w, a) {
  const { b, mount } = a
  a.o.name = 'Всадник на рыжей лошади'
  // A long bridge, sloping brows, full cheeks and a small tilted mouth.
  b[27].elements.splice(0, 8, 0.39, -0.27, 0.68, 0.27, 0.21, 0.54, -0.43, -0.38)
  b[30].fromArray([
    -0.32, -0.46, 0.92, 0.26, -0.63, 0.88, -0.62, 0.59, 0.27, -0.33, 0.09, -0.64, -0.32, 0.61, -0.27,
    0.29,
  ])
  b[31].elements.splice(0, 7, 0.46, -0.53, -0.37, 0.41, -0.47, -0.56, 0.65)
  // The snort draws her eyes down to the near ear before she laughs.
  const [period, call] = mount.beast.voiceCue
  a.character = {
    name: a.o.name,
    cue: [period, call + 1.16],
    voice: 'laugh',
    rate: 0.93,
    look: -0.61,
    pitch: 1.09,
    brace: 0.71,
    clutch: 0.82,
    breath: 3.79,
  }
  hairStudy(w, a, 'Волосы у пробора', coils)
}
