import { Matrix4 } from 'three'
import { color } from '../../paint.js'
import { bind, pivot } from '../rig.js'
import { hairStudy } from './hairStudy.js'

// The forehead stays open between the two small waves. The longer
// ridges turn back over the ears and tuck into the dark hair at the nape.
function waves(m, slot) {
  const root = color(0x583c26),
    edge = color(0xa88952)
  for (const d of [-1, 1]) {
    for (let j = 0; j < 7; j++) {
      const path = Array.from({ length: 26 }, (_, i) => {
        const t = i / 25
        const wave = 10.8 * t + 0.41 * j + 0.62 * d
        const turn = 0.24 * (1 - t) + d * ((1.6 + 0.19 * j) * t + 0.08 * Math.sin(wave))
        const arc = 1.13 - 0.147 * j + (0.64 + 0.18 * j) * t ** 1.7 - 0.091 * Math.sin(wave)
        const lift = 0.047 * Math.sin(Math.PI * t) + 0.028 * Math.cos(wave) - 0.087 * (2 * t - 1) ** 6
        return [
          (0.757 + lift) * Math.sin(arc) * Math.sin(turn),
          0.14 + (0.958 + lift) * Math.cos(arc),
          (0.867 + lift) * Math.sin(arc) * Math.cos(turn) - 0.057,
        ]
      })
      const lock = m.curl(
        path,
        [0.006, 0.061, 0.072, 0.05, 0.003],
        (x, y, z) => root.clone().lerp(edge, 0.33 + 0.28 * y + 0.14 * Math.cos(38 * z + 17 * x + j)),
        32,
        7
      )
      bind(lock, slot, 2)
    }
  }
}

export function recline(w, a) {
  const { o, b, body, mount } = a
  o.name = 'Запрокинувшийся всадник на пятнистом звере'
  o.position.x = -0.11
  o.rotation.x = 0
  // Low brows and heavy lids over a long bridge. The cheeks round
  // out above a small mouth, then narrow sharply towards the chin.
  b[27].elements.splice(0, 8, 0.38, 0.09, -0.21, -0.18, 0.26, 0.89, -0.11, -0.06)
  b[30].fromArray([
    0.04, -0.64, 0.48, 0.06, -0.18, 0.73, -0.42, -0.08, 0.09, 0.67, -0.17, -0.41, 0.78, -0.49, -0.18,
    -0.14,
  ])
  b[31].elements.splice(0, 7, 0.18, 0.24, -0.13, 0.16, 0.94, 0.63, 0.16)
  hairStudy(w, a, 'Короткие каштановые волны', waves)

  const [period, call] = mount.beast.voiceCue
  a.character = {
    name: o.name,
    cue: [period, call + 1.7],
    voice: 'sigh',
    rate: 0.91,
    look: -0.14,
    pitch: 0.21,
    brace: 0.23,
    clutch: 0.26,
    breath: period / 5,
  }

  const turn = new Matrix4()
  const act = a.update
  a.update = (actor, t, eye, distance) => {
    act(actor, t, eye, distance)
    // Retain the planted thighs and the gait. The near shin falls back
    // from the forward knee, then the toes point down and slightly ahead.
    for (const { d, thigh, knee, ankle } of body.legs) {
      const draw = a.character.braced
      pivot(turn, b[0], knee, (d < 0 ? -0.16 : -0.07) + 0.09 * draw, 0, -d * 0.057)
      b[thigh + 1].premultiply(turn)
      b[thigh + 2].premultiply(turn)
      pivot(turn, b[0], ankle, (d < 0 ? 0.62 : 0.46) - 0.12 * draw)
      b[thigh + 2].multiply(turn)
    }
  }
}
