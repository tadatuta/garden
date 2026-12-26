import { BufferAttribute, Vector3 } from 'three'
import { color, TAU } from '../../paint.js'
import { Model } from '../art.js'
import { bind } from '../rig.js'
import { rings, sweep } from '../sculpt.js'

export default {
  name: 'Игрок с завязанными глазами',
  build: [0.42, -0.27, 0.15, -0.14],
  face: [-0.16, 0.44, 0.53, 0.26, -0.31, 0.36, -0.33, -0.24],
  tones: [-0.89, 0.31, 0.69, -0.25, -0.33],
  cloth: 0x523229,
  metal: 'iron',
  cut: 'round',
  thread: 0xd2bda0,
  trim: 2,
  cue: 16.6,
  clutch: 0.9,
  look: -0.57,
  pitch: 0.52,
  brace: 0.86,
  voice: 'silk',
  rate: 0.87,
  breath: 3.16,
}

export function band(w, a) {
  const m = new Model(w, a.u, a.v, 'Льняная повязка')
  const face = a.body.face
  const { position, joints } = a.o.geometry.attributes
  // Measure across the bridge and over the locks, in the portrait's frame.
  const p = new Vector3()
  const n = 32,
    radius = Array(n).fill(0)
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    if (bone < face.slot || bone >= face.slot + 10) continue
    p.fromBufferAttribute(position, i).applyMatrix4(face.inverse).divideScalar(face.h)
    if (Math.abs(p.y - face.eyeline) > 0.17) continue
    const k = (n + Math.round((Math.atan2(p.x, p.z + 0.055) * n) / TAU)) % n
    radius[k] = Math.max(radius[k], Math.hypot(p.x, p.z + 0.055))
  }
  // The broad pleats gather into a narrow knot just ahead of the ear.
  const fold = [-0.019, 0.006, 0, 0.012, 0.018, 0, 0.006, 0.015, 0, 0.01, -0.015]
  const linen = color(0xf3e8d3)
  const strip = rings(
    m,
    fold.length,
    n,
    (j, t) => {
      const i = Math.round((t * n) / TAU)
      const gather = ((1 + Math.cos(t + (3 * TAU) / 16)) / 2) ** 9
      const near = (radius[(i + n - 1) % n] + radius[(i + 1) % n]) / 2
      const r = Math.max(radius[i], near) + 0.026 + fold[j]
      const y = face.eyeline + 0.033 * Math.sin(t) + (j - 5) * (0.032 - 0.019 * gather)
      return [r * Math.sin(t), y + 0.01 * Math.sin(3 * t + j * 0.5), r * Math.cos(t) - 0.055]
    },
    (x, y, z, i) => linen.clone().multiplyScalar(0.91 + 6 * fold[Math.floor(i / n)])
  )
  const [x, y, z] = p.fromBufferAttribute(strip.attributes.position, 5 * n + 26).toArray()
  for (const d of [-1, 1]) {
    sweep(
      m,
      [
        [x, y, z, 0.035, 0.024],
        [x - 0.115, y - 0.07, z + d * 0.03, 0.06, 0.019],
        [x - 0.14, y - 0.19, z + d * 0.09, 0.054, 0.021],
        [x - 0.12, y - 0.37 + 0.1 * d, z + d * 0.105, 0.072, 0.012],
        [x - 0.13, y - 0.405 + 0.1 * d, z + d * 0.13, 0.003, 0.004],
      ],
      d > 0 ? 0xede1c9 : 0xc4af99,
      10,
      [1, 0, 0]
    )
    m.oval(
      [x - 0.042, y + 0.026 * d, z],
      [0.072, 0.063, 0.105],
      d > 0 ? 0xfff5df : 0xd5c5ae,
      [0.55 * d, 0.39, 0],
      12
    )
  }
  const cloth = m.mesh(w.flesh)
  const g = bind(cloth.geometry.scale(face.h, face.h, face.h).applyMatrix4(face.frame), face.slot)
  const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
  g.setAttribute('art', art)
  cloth.name = m.name
  cloth.onBeforeRender = a.o.onBeforeRender
  a.o.add(cloth)
}
