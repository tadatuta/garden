import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { color, TAU } from './paint.js'

let lite = false
export function detail(cpu) {
  lite = cpu
}
const sides = (n) => (lite ? Math.max(4, Math.round(n * 0.52)) : n)
const v = (p) => new T.Vector3(...p)
const UP = new T.Vector3(0, 1, 0)
// One unit mesh for each tessellation. Each sculpture gets independent
// arrays for modelling, while the trigonometry and topology are reused.
const spheres = new Map()
function sphere(n) {
  let template = spheres.get(n)
  if (!template) {
    template = new T.SphereGeometry(1, n, Math.max(4, (n * 0.69) | 0))
    template.deleteAttribute('uv')
    spheres.set(n, template)
  }
  return new T.BufferGeometry().copy(template)
}
export class Forms {
  shapes = []
  ink(geo, c, w = 0) {
    geo.deleteAttribute('uv')
    const p = geo.attributes.position
    const col = new Float32Array(p.count * 3),
      wind = new Float32Array(p.count)
    const dye = typeof c === 'function' ? c : color(c)
    for (let i = 0; i < p.count; i++) {
      const rgb = typeof c === 'function' ? dye(p.getX(i), p.getY(i), p.getZ(i), i) : dye
      rgb.toArray(col, i * 3)
      wind[i] = typeof w === 'function' ? w(p.getY(i)) : w
    }
    geo.setAttribute('color', new T.BufferAttribute(col, 3))
    geo.setAttribute('wind', new T.BufferAttribute(wind, 1))
    this.shapes.push(geo)
    return geo
  }
  oval(o, s, c, rot = [0, 0, 0], n = 16, w = 0) {
    n = sides(n)
    const shape = sphere(n).scale(...s)
    if (rot[0]) shape.rotateX(rot[0])
    if (rot[2]) shape.rotateZ(rot[2])
    if (rot[1]) shape.rotateY(rot[1])
    return this.ink(shape.translate(...o), c, w)
  }
  lathe(o, profile, c, n = 32) {
    return this.ink(
      new T.LatheGeometry(
        profile.map((p) => new T.Vector2(...p)),
        sides(n)
      ).translate(...o),
      c
    )
  }
  ring(o, r, s, c, rot = [Math.PI / 2, 0, 0], n = 40) {
    return this.ink(
      new T.TorusGeometry(r, s, lite ? 4 : 6, sides(n))
        .rotateX(rot[0])
        .rotateY(rot[1])
        .rotateZ(rot[2])
        .translate(...o),
      c
    )
  }
  rod(a, b, r1, r2, c, n = 9) {
    const dir = v(b).sub(v(a)),
      q = new T.Quaternion().setFromUnitVectors(UP, dir.clone().normalize())
    return this.ink(
      new T.CylinderGeometry(r2, r1, dir.length(), sides(n))
        .applyQuaternion(q)
        .translate(...v(a).lerp(v(b), 0.5)),
      c
    )
  }
  // Tapered tubes use a parallel-transport frame along the spine.
  curl(points, radii, c, segments = 18, n = 7, w = 0) {
    segments = sides(segments)
    n = sides(n)
    const path = new T.CatmullRomCurve3(points.map(v))
    const geo = new T.TubeGeometry(path, segments, 1, n)
    const p = geo.attributes.position
    for (let i = 0; i <= segments; i++) {
      const t = i / segments,
        k = t * (radii.length - 1),
        a = Math.floor(k)
      const center = path.getPointAt(t),
        r = T.MathUtils.lerp(radii[a], radii[Math.min(a + 1, radii.length - 1)], k - a)
      for (let j = 0; j <= n; j++) {
        const index = i * (n + 1) + j
        const pt = new T.Vector3().fromBufferAttribute(p, index).lerp(center, 1 - r)
        p.setXYZ(index, ...pt)
      }
    }
    return this.ink(geo, c, w)
  }
  box(o, s, c, rot = [0, 0, 0]) {
    return this.ink(
      new T.BoxGeometry(...s)
        .rotateZ(rot[2])
        .rotateX(rot[0])
        .rotateY(rot[1])
        .translate(...o),
      c
    )
  }
  mesh(material) {
    const g = mergeGeometries(this.shapes)
    this.shapes.length = 0
    return new T.Mesh(g, material)
  }
}
export function radial(count, fn) {
  for (let i = 0; i < count; i++) {
    const a = (i * TAU) / count
    fn(Math.sin(a), Math.cos(a), a, i)
  }
}
