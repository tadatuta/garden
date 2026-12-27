import { taper } from '../taper.js'
import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { clamp, color, mix } from '../paint.js'

import { sheet, cx, cy, focal, perch } from './register.js'
export { sheet } from './register.js'
const S = Math.sin(perch.pitch),
  C = Math.cos(perch.pitch)
export function point(u, v, d) {
  const h = ((cy - v) * d) / focal
  return new T.Vector3(((u - cx) * d) / focal, perch.y + d * S + h * C, perch.z - d * C + h * S)
}
export function project(p) {
  const h = p.y - perch.y,
    z = perch.z - p.z,
    d = h * S + z * C
  return [cx + (focal * p.x) / d, cy - (focal * (h * C - z * S)) / d, d]
}
export const waterline = (v) => perch.y / (((v - cy) * C) / focal - S)
// Shape-preserving Hermite interpolation keeps neighbouring contours from
// overshooting one another at feathers, thin bills, and joints.
function sample(rows, u) {
  let i = 0
  while (i < rows.length - 2 && u > rows[i + 1][0]) i++
  const a = rows[i],
    b = rows[i + 1],
    before = rows[i - 1],
    after = rows[i + 2]
  const dx = b[0] - a[0],
    t = clamp((u - a[0]) / dx)
  return a.map((start, k) => {
    const end = b[k],
      s = (end - start) / dx
    const slope = (l) => (l * s > 0 ? (2 * l * s) / (l + s) : 0)
    const m = before ? slope((start - before[k]) / (a[0] - before[0])) : s
    const n = after ? slope((after[k] - end) / (after[0] - b[0])) : s
    return mix(start, end, t * t * (3 - 2 * t)) + dx * t * (1 - t) * ((1 - t) * m - t * n)
  })
}
const pale = color(0xd5c19a)
function tint(c) {
  if (c == null) return [...pale.toArray(), 1]
  if (Array.isArray(c)) return [...color(c[0]).toArray(), c[1]]
  return [...color(c).toArray(), 0]
}
export class Studio {
  constructor(world, name) {
    this.world = world
    this.name = name
    this.shapes = []
  }
  apply(g, c, uv) {
    const p = g.attributes.position
    const dye = new Float32Array(p.count * 4),
      tc = new Float32Array(p.count * 2)
    const constant = typeof c !== 'function' && tint(c)
    const pt = new T.Vector3()
    for (let i = 0; i < p.count; i++) {
      pt.fromBufferAttribute(p, i)
      const [u, v, d] = project(pt)
      const [a, b] = uv ? uv(i, u, v, d) : [u, v]
      tc[i * 2] = a / sheet[0]
      tc[i * 2 + 1] = 1 - b / sheet[1]
      dye.set(constant || tint(c(u, v, d, i)), i * 4)
    }
    g.setAttribute('brush', new T.BufferAttribute(new Float32Array(p.count * 4), 4))
    g.setAttribute('uv', new T.BufferAttribute(tc, 2))
    g.setAttribute('dye', new T.BufferAttribute(dye, 4))
    this.shapes.push(g)
    return g
  }
  // Each station describes an elliptical volume. The last two optional values
  // move the texture seam around a region hidden by another figure in the scan.
  // [axis, near edge, far edge, centre depth in m, half thickness in px, uv0, uv1]
  loft(axis, stations, c = null, segments = 20, remap = null) {
    const alongX = axis === 'x'
    const rows = stations.map(([a, b, h, d, r, l = b, j = h]) => [a, b, h, d, r, l, j])
    const rings = []
    for (let i = 0; i < rows.length - 1; i++) {
      const s = rows[i][0],
        e = rows[i + 1][0],
        n = Math.max(2, Math.ceil((e - s) / 22))
      for (let k = 0; k < n; k++) rings.push(sample(rows, mix(s, e, k / n)))
    }
    rings.push(rows.at(-1))
    const g = new T.PlaneGeometry(1, 1, segments, rings.length - 1)
    const pos = g.attributes.position,
      uv = []
    rings.forEach(([a, b, h, d, r, l, j], k) => {
      for (let m = 0; m <= segments; m++) {
        const angle = (m * Math.PI * 2) / segments,
          f = 0.5 - 0.5 * Math.cos(angle),
          v = mix(b, h, f)
        const depth = d * (1 - (Math.sin(angle) * r) / focal)
        const [x, y] = alongX ? [a, v] : [v, a]
        const i = k * (segments + 1) + m
        pos.setXYZ(i, ...point(x, y, depth))
        const tex = mix(l, j, 0.012 + 0.976 * f)
        uv.push(alongX ? [a, tex] : [tex, a])
      }
    })
    g.computeVertexNormals()
    // Average the normals along the duplicate edge where the loft closes.
    const normal = g.attributes.normal,
      a = new T.Vector3(),
      b = new T.Vector3()
    for (let i = 0; i < pos.count; i += segments + 1) {
      a.fromBufferAttribute(normal, i)
        .add(b.fromBufferAttribute(normal, i + segments))
        .normalize()
      normal.setXYZ(i, a.x, a.y, a.z)
      normal.setXYZ(i + segments, a.x, a.y, a.z)
    }
    this.apply(g, c, (i, x, y) => (remap ? remap(x, y) : uv[i]))
    return (u, v, side = 1) => {
      const [_, a, b, d, r] = sample(rows, alongX ? u : v)
      const k = (2 * ((alongX ? v : u) - a)) / Math.max(b - a, 0.01) - 1
      return d * (1 - ((side * r) / focal) * Math.sqrt(Math.max(0, 1 - k * k)))
    }
  }
  egg(x, y, d, w, h, r, c, rot = 0, n = 16) {
    const s = d / focal
    const g = new T.SphereGeometry(1, n, Math.max(5, Math.round(n * 0.7)))
    g.scale(w * s, h * s, r * s)
      .rotateZ(rot)
      .rotateX(perch.pitch)
      .translate(...point(x, y, d))
    return this.apply(g, c)
  }
  hose(nodes, radii, c, n = 7) {
    const curve = new T.CatmullRomCurve3(nodes.map((p) => point(...p)))
    const count = Math.max(5, 3 * nodes.length)
    const stops = curve.points.map((pt, i) => [i, (radii[i] * nodes[i][2]) / focal])
    const geo = taper(
      curve,
      count,
      n,
      (t) => sample(stops, curve.getUtoTmapping(t) * (nodes.length - 1))[1]
    )
    return this.apply(geo, c)
  }
  finish(anchor, animate) {
    const m = new T.Mesh(mergeGeometries(this.shapes), this.world.covePaint)
    m.name = this.name
    if (anchor) {
      m.position.copy(point(...anchor))
      m.geometry.translate(...m.position.clone().negate())
    }
    // Register the bill in the head's own frame, before attaching it to
    // a moving neck or to one of the independently scaled fruit groups.
    if (this.bill)
      m.userData.coveVoice = point(...this.bill)
        .sub(m.position)
        .toArray()
    // Background sitters on floating fruit follow its translation and roll.
    for (const head of this.portraits ?? []) {
      head.position.sub(m.position)
      m.add(head)
    }
    this.portraits = []
    this.world.rookery.add(m)
    if (animate) this.world.animate.push((t) => animate(m, t))
    this.shapes = []
    return m
  }
}
// Sweep from the rear pole of the shell to the lip, curl the lip inward,
// then return along a darker lining. Coordinates remain on the study rays.
export function rind(studio, centre, radii, opening, axis, outer, inner, edge) {
  const [u, v, d] = centre,
    [rx, ry, rz] = radii
  const normal = new T.Vector3(...axis).normalize()
  const across = new T.Vector3().crossVectors(normal, new T.Vector3(0, 1, 0)).normalize()
  const up = new T.Vector3().crossVectors(normal, across)
  const n = studio.world.cpu ? 48 : 88
  const rows = n / 2,
    last = 2 * rows + 4
  const g = new T.PlaneGeometry(1, 1, n, last)
  const vertex = new T.Vector3()
  for (let j = 0; j <= last; j++) {
    const turn = clamp((j - rows) / 4)
    const theta =
      Math.PI -
      ((Math.PI - opening) * Math.min(rows, j, last - j)) / rows -
      0.027 * Math.sin(Math.PI * turn)
    for (let i = 0; i <= n; i++) {
      const angle = (-Math.PI * 2 * i) / n
      const radius = 1 - 0.062 * turn + 0.003 * Math.cos(17 * angle) * Math.sin(theta)
      vertex
        .copy(normal)
        .multiplyScalar(Math.cos(theta))
        .addScaledVector(across, Math.sin(theta) * Math.cos(angle))
        .addScaledVector(up, Math.sin(theta) * Math.sin(angle))
        .multiplyScalar(radius)
      const pos = point(u + rx * vertex.x, v + ry * vertex.y, d * (1 + (rz * vertex.z) / focal))
      g.attributes.position.setXYZ(j * (n + 1) + i, ...pos)
    }
  }
  g.computeVertexNormals()
  const normals = g.attributes.normal
  for (let j = 0; j <= last; j++) {
    const a = j * (n + 1),
      b = a + n
    vertex
      .fromBufferAttribute(normals, a)
      .add(new T.Vector3().fromBufferAttribute(normals, b))
      .normalize()
    normals.setXYZ(a, ...vertex)
    normals.setXYZ(b, ...vertex)
  }
  return studio.apply(g, (x, y, z, i) => {
    const row = Math.floor(i / (n + 1))
    if (row > rows + 3) return [inner, 0.04]
    if (row > rows) return [edge, 0.13]
    return [outer, 0.92 * clamp((z - d) * -5) * clamp((sheet[0] - x) / 26)]
  })
}
