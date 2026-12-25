import * as T from 'three'
import { Forms } from '../forms.js'
import { X, Z, base } from './map.js'
import { clamp } from '../paint.js'
const bounds = [
  [0, 432],
  [432, 944],
  [1376, 424],
]
const panel = (u) => (u < 432 ? 0 : u < 1376 ? 1 : 2)
export const ink = 0x231f19,
  cream = 0xf1dcad,
  ivory = 0xf2e7cb,
  gold = 0xc38c39,
  coral = 0xc35a46,
  pink = 0xe9a089,
  blue = 0x245578,
  teal = 0x27555a,
  brown = 0x6f422c
export class Model extends Forms {
  constructor(w, u, v, name) {
    super()
    this.world = w
    this.u = u
    this.v = v
    this.name = name
    this.wing = panel(u)
  }
  // Texture the front of the volume with an identified rectangle of varnish.
  // Across its silhouette transition to the pigment carried by the far side.
  wash(g, box, amount = 0.89) {
    const [x, y, width, height] = box
    const [left, span] = bounds[this.wing]
    g.computeBoundingBox()
    const { min, max } = g.boundingBox,
      { position: p, normal: n } = g.attributes
    const art = new T.BufferAttribute(new Float32Array(p.count * 3), 3)
    for (let i = 0; i < p.count; i++) {
      const a = (p.getX(i) - min.x) / Math.max(0.001, max.x - min.x)
      const b = (max.y - p.getY(i)) / Math.max(0.001, max.y - min.y)
      const facing = clamp((n.getZ(i) + 0.03) * 1.8)
      art.setXYZ(i, (x - left + width * a) / span, 1 - (y + height * b) / 1024, amount * facing)
    }
    g.setAttribute('art', art)
    return g
  }
  luminous(g) {
    const a = new T.BufferAttribute(new Float32Array(g.attributes.position.count * 3), 3)
    for (let j = 0; j < a.count; j++) a.setZ(j, -2)
    g.setAttribute('art', a)
  }
  place(s = 1, yaw = 0, r = 0, altitude = base(this.u, this.v)) {
    for (const g of this.shapes)
      if (!g.hasAttribute('art'))
        g.setAttribute('art', new T.BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3))
    const w = this.world,
      o = this.mesh(w.paints[this.wing])
    o.position.set(X(this.u), altitude, Z(this.v))
    o.name = this.name
    o.rotation.y = yaw
    o.scale.setScalar(s)
    w.scene.add(o)
    if (r) w.block(o.position.x, o.position.z, r * s)
    return o
  }
}
// Existing sculptures use their own local coordinates. Transform points of
// contact and the graphics together, including any animated parts.
export function transplant(w, build, u, v, s, cx, cz, y = 0) {
  const scene = new T.Group(),
    x = X(u) - s * cx,
    z = Z(v) - s * cz
  scene.position.set(x, y, z)
  scene.scale.setScalar(s)
  const local = { ...w, scene, block: (a, b, r) => w.block(x + a * s, z + b * s, s * r) }
  build(local)
  w.scene.add(scene)
  return local
}
