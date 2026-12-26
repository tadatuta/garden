import { collectForms } from './solids.js'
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
  oval(o, s, ...rest) {
    const g = super.oval(o, s, ...rest)
    const radius = Math.min(...s)
    if (radius > 0.047) g.interior = { centre: o.slice(), radius: radius * 0.975 }
    return g
  }
  rod(a, b, r1, r2, ...rest) {
    const g = super.rod(a, b, r1, r2, ...rest)
    const width = Math.min(r1, r2)
    if (width > 0.044) g.interior = { from: a.slice(), to: b.slice(), width: width * 0.96 }
    return g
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
    this.beforeMerge?.()
    for (const g of this.shapes)
      if (!g.hasAttribute('art'))
        g.setAttribute('art', new T.BufferAttribute(new Float32Array(3 * g.attributes.position.count), 3))
    const solids = this.shapes.filter((g) => g.interior).map((g) => g.interior)
    const w = this.world,
      o = this.mesh(w.paints[this.wing])
    o.position.set(X(this.u), altitude, Z(this.v))
    o.name = this.name
    o.rotation.y = yaw
    o.scale.setScalar(s)
    w.scene.add(o)
    this.onPlace?.(o)
    collectForms(solids, o, w)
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

// A drawing is expressed directly in atlas pixels. Each horizontal station
// of a sculpted form gives the left, right, half-depth and spine offset.
export class Study extends Model {
  constructor(w, u, v, name, ox = u, oy = v) {
    super(w, u, v, name)
    this.ox = ox
    this.oy = oy
  }
  p(x, y, z = 0) {
    return [x - this.ox, this.oy - y, z]
  }
  surface(g, amt) {
    const { min, max } = new T.Box3().setFromBufferAttribute(g.attributes.position)
    return this.wash(g, [this.ox + min.x, this.oy - max.y, max.x - min.x, max.y - min.y], amt)
  }
  egg(x, y, z, a, b, c, d, tilt = 0, amt = 0.89, n = 20) {
    return this.surface(this.oval(this.p(x, y, z), [a, b, c], d, [0, 0, tilt], n), amt)
  }
  line(nodes, d, amt = 0.83, n = 9) {
    const g = this.curl(
      nodes.map(([x, y, r, z]) => this.p(x, y, z)),
      nodes.map((p) => p[2]),
      d,
      Math.max(9, 4 * nodes.length),
      n
    )
    return this.surface(g, amt)
  }
  cut(rows, d, amt = 0.94, pleats = 0) {
    const n = pleats ? 60 : 28
    const path = new T.CatmullRomCurve3(rows.map(([y, a, b]) => new T.Vector3(y, a, b)))
    const depth = new T.CatmullRomCurve3(rows.map(([y, , , r, z = 0]) => new T.Vector3(y, r, z)))
    const h = (rows.length - 1) * 4
    const g = new T.PlaneGeometry(1, 1, n, h),
      pos = g.attributes.position
    for (let j = 0; j <= h; j++) {
      const { x: y, y: a, z: b } = path.getPoint(j / h)
      const { y: r, z } = depth.getPoint(j / h)
      for (let i = 0; i <= n; i++) {
        const t = (2 * Math.PI * i) / n
        const fold =
          1 + pleats * (0.068 * Math.sin(12 * t + (3 * j) / h) + 0.045 * Math.sin(21 * t - j / h))
        pos.setXYZ(
          j * (n + 1) + i,
          ...this.p((a + b) * 0.5 + (b - a) * 0.5 * Math.cos(t) * fold, y, z + r * fold * Math.sin(t))
        )
      }
    }
    g.computeVertexNormals()
    // The front of the clockwise section faces the observer.
    if (g.attributes.normal.getZ((h >> 1) * (n + 1) + Math.floor(n / 4)) < 0) {
      const p = g.attributes.normal
      for (let j = 0; j < p.count; j++) p.setXYZ(j, -p.getX(j), -p.getY(j), -p.getZ(j))
    }
    return this.surface(this.ink(g, d), amt)
  }
}
