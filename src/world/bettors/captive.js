import { BufferAttribute } from 'three'
import { color, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { bind } from '../rig.js'
import { rings } from '../sculpt.js'

export default {
  name: 'Пленник в железном ошейнике',
  build: [0.34, 0.16, 0.51, -0.08],
  face: [0.38, 0.31, 0.69, -0.15, 0.24, 0.56, -0.32, 0.42],
  tones: [-0.67, 0.55, 0.46, -0.39, -0.52],
  cloth: 0x643a2c,
  metal: 'iron',
  cut: 'lozenge',
  thread: 0xb29873,
  trim: 0,
  cue: 9.91,
  clutch: 0.72,
  look: -0.68,
  pitch: 0.24,
  brace: 0.43,
  voice: 'groan',
  rate: 0.76,
  breath: 4.13,
}

export function collar(w, a) {
  const { pelvis, theta, yaw, dip } = a.body
  const m = new Model(w, a.u, a.v, 'Кованый ошейник')
  // Flare the lower lip where the neck widens into the shoulders.
  const rows = [
    [0.067, -0.019, 0x302722],
    [0.078, -0.019, 0x433932],
    [0.08, -0.016, 0x95846a],
    [0.077, -0.013, 0x423d38],
    [0.073, 0.012, 0x635f56],
    [0.075, 0.015, 0xb5aa8d],
    [0.073, 0.018, 0xe0cfaa],
    [0.064, 0.018, 0x6e6454],
    [0.062, 0.015, 0x2d2926],
    [0.067, -0.019, 0x302722],
  ]
  rings(
    m,
    rows.length,
    48,
    (j, t) => {
      const [r, h] = rows[j]
      return [r * Math.sin(t), h, (r + 0.004) * Math.cos(t)]
    },
    (x, y, z, i) =>
      color(rows[Math.floor(i / 48)][2]).multiplyScalar(0.92 + 0.12 * Math.cos(116 * x + 43 * z))
  )
  for (let i = 0; i < 8; i++) {
    const t = ((i + 0.5) * TAU) / 8
    m.oval([0.075 * Math.sin(t), 0, 0.079 * Math.cos(t)], [0.005, 0.005, 0.004], 0xc6b48d, [0, t, 0], 8)
  }
  // A short iron eye stands proud of the band behind the ear.
  m.box([0.078, 0, 0], [0.015, 0.028, 0.019], 0x55483e)
  m.ring([0.097, 0, 0], 0.017, 0.005, 0x867962, [0, 0, 0], 24)
  const iron = m.mesh(w.flesh)
  const g = bind(iron.geometry, 2)
  g.rotateZ(dip).rotateY(yaw).translate(-0.0013, 0.609, 0.0182).rotateX(theta).translate(0, pelvis, 0)
  const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
  g.setAttribute('art', art)
  iron.name = m.name
  iron.onBeforeRender = a.o.onBeforeRender
  a.o.add(iron)
}
