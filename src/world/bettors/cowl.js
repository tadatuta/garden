import { BufferAttribute } from 'three'
import { color, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { bind } from '../rig.js'
import { rings } from '../sculpt.js'

export default {
  name: 'Свидетель в синем капюшоне',
  build: [0.61, -0.39, -0.53, 0.12],
  face: [-0.47, -0.32, 0.83, 0.58, 0.66, 0.78, -0.52, -0.37],
  tones: [-0.56, 0.19, 0.67, 0.41, 0.24],
  cloth: 0x203e50,
  metal: 'bone',
  cut: 'leaf',
  thread: 0xd5c199,
  trim: 3,
  cue: 11.07,
  clutch: 0.85,
  look: 0.47,
  pitch: -0.84,
  brace: 0.52,
  voice: 'sigh',
  rate: 0.79,
  breath: 4.62,
}

export function cowl(w, a) {
  const m = new Model(w, a.u, a.v, 'Синий капюшон с отворотом')
  const { slot, frame, h } = a.body.face
  // Turn the lining out above his eyebrows, then gather the crown
  // towards the back of the head, a little to one side.
  const rows = [
    // radius, height, rise at brow, shift back, dye
    [0.57, -0.09, 0.52, 0.06, 0x544539],
    [0.93, -0.15, 0.55, 0.06, 0x9f896a],
    [1.01, -0.12, 0.54, 0.06, 0xe4cfaa],
    [1.015, -0.045, 0.53, 0.06, 0xffefca],
    [0.985, 0.052, 0.52, 0.06, 0xe3d1ae],
    [0.956, 0.063, 0.52, 0.06, 0xac9776],
    [0.956, 0.069, 0.52, 0.06, 0x102739],
    [0.98, 0.23, 0.48, 0.09, 0x1c435b],
    [0.965, 0.51, 0.36, 0.12, 0x235476],
    [0.88, 0.8, 0.24, 0.17, 0x1b4564],
    [0.73, 1.03, 0.14, 0.22, 0x295c7c],
    [0.53, 1.19, 0.07, 0.32, 0x316481],
    [0.32, 1.28, 0.01, 0.51, 0x23516b],
    [0.14, 1.32, 0, 0.68, 0x193b55],
    [0.001, 1.3, 0, 0.78, 0x285675],
  ]
  const point = (j, t) => {
    const [r, height, rise, back] = rows[j]
    const fold = 0.036 * Math.sin(7 * t + height * 2) + 0.022 * Math.cos(4 * t - height)
    const radius = r * (1 + fold * (j < 7 ? 0.28 : 1))
    return [
      radius * Math.sin(t) - 0.34 * (back - 0.06),
      height + rise * (Math.cos(t) - 0.11 * Math.sin(t)),
      1.13 * radius * Math.cos(t) - back,
    ]
  }
  rings(m, rows.length, 72, point, (x, y, z, i) => {
    const row = rows[Math.floor(i / 72)]
    return color(row[4]).multiplyScalar(0.94 + 0.14 * Math.sin((7 * TAU * i) / 72 + row[1] * 2))
  })
  // Indigo running stitches in the rolled linen.
  for (let i = 0; i < 36; i++) {
    const t = (TAU * i) / 36
    m.curl([point(3, t), point(3, t + 0.03), point(3, t + 0.06)], [0.006, 0.016, 0.006], 0x374453, 4, 5)
  }
  const hood = m.mesh(w.flesh)
  const g = bind(hood.geometry.scale(h, h, h).applyMatrix4(frame), slot)
  const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
  g.setAttribute('art', art)
  hood.name = m.name
  hood.onBeforeRender = a.o.onBeforeRender
  a.o.add(hood)
}
