import * as T from 'three'
import { Model } from '../art.js'
import { bind } from '../rig.js'

export default {
  name: 'Банкомёт в белом воротнике',
  build: [0.72, -0.29, -0.36, -0.17],
  face: [-0.23, -0.53, 0.76, 0.6, 0.23, 0.65, -0.38, 0.35],
  tones: [0.35, -0.22, 0.27, 0.59, 0.22],
  cloth: 0x343e40,
  metal: 'bone',
  cut: 'lozenge',
  thread: 0xc5b799,
  trim: 1,
  cue: 3.4,
  clutch: 0.16,
  look: -0.13,
  pitch: 0.54,
  brace: 0.76,
  voice: 'sigh',
  rate: 0.82,
  breath: 4.73,
}

export function ruff(w, a) {
  const { pelvis, theta, yaw, dip } = a.body
  const m = new Model(w, a.u, a.v, 'Сборчатый воротник')
  // The linen folds spread out from a snug band and turn back at the hem.
  const g = m.lathe(
    [0, 0, 0],
    [
      [0.052, 0.579],
      [0.085, 0.574],
      [0.119, 0.568],
      [0.125, 0.573],
      [0.122, 0.58],
      [0.091, 0.588],
      [0.069, 0.606],
      [0.053, 0.606],
      [0.052, 0.579],
    ],
    0xf4ebd5,
    112
  )
  const { position: p, color } = g.attributes
  const art = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i)
    const spread = (Math.hypot(x, z) - 0.052) / 0.073
    const fold = Math.cos(14 * Math.atan2(x, z) + spread)
    const y = p.getY(i) + spread * (0.012 * fold - 0.17 * z)
    p.setXYZ(i, x, y - 0.587, z * 0.91)
    const shade = 0.94 + 0.06 * fold
    color.setXYZ(i, color.getX(i) * shade, color.getY(i) * shade, color.getZ(i) * shade)
    art.setZ(i, -0.25)
  }
  g.rotateZ(dip).rotateY(yaw).translate(-0.001, 0.587, 0.018).rotateX(theta).translate(0, pelvis, 0)
  g.computeVertexNormals()
  g.setAttribute('art', art)
  bind(g, 2)
  const collar = m.mesh(w.flesh)
  collar.name = m.name
  collar.onBeforeRender = a.o.onBeforeRender
  a.o.add(collar)
}
