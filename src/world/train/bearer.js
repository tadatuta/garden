import { BufferAttribute } from 'three'
import { TAU, color } from '../../paint.js'
import { Model } from '../art.js'
import { bind } from '../rig.js'
import { rings } from '../sculpt.js'

function rushPad(w, a) {
  const m = new Model(w, a.u, a.v, 'Плетёная подкладка')
  // The lower turn sinks into the locks. The compressed centre supports
  // the belly at [0, 1.13, -0.065] in units of the portrait radius.
  const course = [
    [0.28, 0.79],
    [0.53, 0.82],
    [0.6, 0.87],
    [0.602, 0.94],
    [0.565, 1.023],
    [0.515, 1.108],
    [0.44, 1.164],
    [0.33, 1.17],
    [0.22, 1.144],
    [0.001, 1.13],
  ]
  const point = (angle, r, y) => [r * Math.sin(angle), y, 1.1 * r * Math.cos(angle) - 0.065]
  const rush = color(0xbe8e49)
  const straw = color(0xe3bf73)
  rings(
    m,
    course.length,
    96,
    (j, angle) => {
      const [r, y] = course[j]
      const weave = Math.cos(24 * angle + Math.PI * j)
      return point(angle, r * (1 + 0.019 * weave), y + 0.009 * r * Math.sin(7 * angle))
    },
    (x, y, z, i) => {
      const row = Math.floor(i / 96)
      const over = Math.cos((i * Math.PI) / 2 + Math.PI * row)
      return rush
        .clone()
        .lerp(straw, 0.44 + 0.4 * over)
        .multiplyScalar(0.54 + 1.22 * (y - 0.79))
    }
  )
  // Two plaits cross over and under one another, caught at intervals
  // by pairs of madder stitches that fold over the lip of the pad.
  for (const d of [-1, 1]) {
    const braid = Array.from({ length: 97 }, (_, i) => {
      const t = (TAU * i) / 96
      const y = d * 0.039 * Math.sin(12 * t)
      return point(t, 0.589 - 0.44 * y + d * 0.024 * Math.cos(12 * t), 0.978 + y)
    })
    m.curl(braid, [0.033, 0.029, 0.033], d < 0 ? 0xa06a31 : 0xe5c070, 120, 7)
    for (let j = 0; j < 8; j++) {
      const t = (TAU * (j + 0.5)) / 8 + d * 0.033
      const stitch = [
        point(t, 0.54, 0.837),
        point(t, 0.62, 0.899),
        point(t + 0.034, 0.638, 0.971),
        point(t + 0.058, 0.565, 1.086),
        point(t + 0.097, 0.44, 1.159),
        point(t + 0.108, 0.35, 1.131),
      ]
      m.curl(stitch, [0.013, 0.021, 0.016], d < 0 ? 0x8d3926 : 0xc45d36, 12, 5)
    }
  }

  const pad = m.mesh(w.flesh)
  const g = bind(pad.geometry.applyMatrix4(a.b[28]), a.body.face.slot)
  const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
  g.setAttribute('art', art)
  pad.name = m.name
  pad.onBeforeRender = a.o.onBeforeRender
  a.o.add(pad)
}

export function bearer(w, a) {
  a.o.name = 'Всадник с карпом'
  const { b } = a
  // Broad ribs, a heavy lower lip, sun-creased eyes and silver at the temples.
  b[27].elements.splice(0, 8, 0.76, 0.64, 0.84, 0.16, -0.37, 0.76, -0.28, 0.19)
  b[30].fromArray([
    -0.23, 0.45, 0.84, 0, 0.57, -0.58, 0.67, -0.49, 0.14, 0.36, -0.68, -0.37, -0.64, 0.22, 0.53, 0.79,
  ])
  b[31].elements.splice(0, 7, 0.78, 0.21, -0.16, 0.48, -0.74, -0.67, 0.37)
  // He glances up as the carp stirs, then ducks and exhales under the weight.
  a.character = {
    name: a.o.name,
    cue: [14.2, 3.8],
    voice: 'sigh',
    rate: 0.84,
    look: -0.34,
    pitch: -0.48,
    brace: 1.18,
    clutch: 0.82,
    breath: 4.72,
  }
  rushPad(w, a)
}
