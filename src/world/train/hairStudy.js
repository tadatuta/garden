import { BufferAttribute } from 'three'
import { Model } from '../art.js'
import { assign } from '../rig.js'

// Comb the locks in portrait coordinates before moving them to the
// rider's head. Retain each strand's blend between scalp and nape.
export function hairStudy(w, a, label, draw) {
  const m = new Model(w, a.u, a.v, label)
  const { slot } = a.body.face
  draw(m, slot)
  assign(m, 0, slot)
  const locks = m.mesh(w.flesh)
  const g = locks.geometry.applyMatrix4(a.b[28])
  const art = new BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
  for (let i = 0; i < art.count; i++) art.setZ(i, -0.25)
  g.setAttribute('art', art)
  locks.name = label
  locks.onBeforeRender = a.o.onBeforeRender
  a.o.add(locks)
}
