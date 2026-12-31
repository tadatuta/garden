// Put the source skull into the painted silhouette. The reference skin
// only acts as a cage. Its vertices and index never reach the renderer.
import { BufferAttribute, Vector3 } from 'three'
import { forgeF, forgeM, rocketF, rocketM } from './nativeHeadData.js'

const cache = new Map()
const bytes = (str) => Uint8Array.from(atob(str), (c) => c.charCodeAt(0)).buffer
const side = 32
const cell = (v) => Math.min(side - 1, Math.max(0, Math.floor(((v + 1) * side) / 2)))

// Bin rays on a cube, once per source. The vertex order is the welded
// source order. The only extra vertex closes the neck cut under the jaw.
function skull(model, profile) {
  const key = model.family + Number(model.feminine) + Number(profile)
  if (!cache.has(key)) {
    const data =
      model.family === 'HumanForge'
        ? model.feminine
          ? forgeF
          : forgeM
        : model.feminine
          ? rocketF
          : rocketM
    const raw = new Int16Array(bytes(data.vertices))
    const index = new Uint16Array(bytes(data.faces))
    const cells = Array.from({ length: 6 * side * side }, () => [])
    const rays = []
    for (let j = 0; j < raw.length; j += 3) {
      const ray = new Vector3().fromArray(raw, j).divideScalar(32000)
      if (profile) ray.set(profile * ray.z, ray.y, -profile * ray.x)
      const v = ray.toArray()
      const k = v.map(Math.abs).indexOf(Math.max(...v.map(Math.abs)))
      const d = Math.abs(v[k])
      const col = cell(v[(k + 1) % 3] / d)
      const row = cell(v[(k + 2) % 3] / d)
      const face = k * 2 + Number(v[k] < 0)
      cells[(face * side + row) * side + col].push(rays.length)
      rays.push(ray)
    }
    cache.set(key, { rays, index, cells, count: data.original })
  }
  return cache.get(key)
}

// Intersect each ray with a triangle using the inverse of its three
// column vectors. Work in coordinates relative to the skull centre.
// At the sides of the nose or a lip fold take the outermost intersection.
function register(mesh, center, { rays, cells }) {
  const p = mesh.attributes.position
  // Some painted guides taper to a point. Others end in an open
  // section under a hood or neckline. Cap these for registration only.
  const skin = mesh.index.array
  const sides = skin[2]
  let idx = skin
  if (sides > 2 && skin[0] === 0 && skin[1] === 1 && skin.length === 6 * (p.count - sides)) {
    idx = new skin.constructor(skin.length + 6 * (sides - 2))
    idx.set(skin)
    let t = skin.length
    for (const base of [0, p.count - sides])
      for (let j = 1; j < sides - 1; j++) {
        idx[t++] = base
        idx[t++] = base + j
        idx[t++] = base + j + 1
      }
  }
  const n = rays.length
  const depth = new Float64Array(n),
    tri = new Uint32Array(n)
  const alpha = new Float64Array(n),
    beta = new Float64Array(n)
  const a = new Vector3(),
    b = new Vector3(),
    c = new Vector3()
  const bc = new Vector3(),
    ca = new Vector3(),
    ab = new Vector3()
  const u = new Vector3(),
    v = new Vector3(),
    w = new Vector3()
  for (let t = 0; t < idx.length; t += 3) {
    a.fromBufferAttribute(p, idx[t]).sub(center)
    b.fromBufferAttribute(p, idx[t + 1]).sub(center)
    c.fromBufferAttribute(p, idx[t + 2]).sub(center)
    bc.crossVectors(b, c)
    ca.crossVectors(c, a)
    ab.crossVectors(a, b)
    const det = a.dot(bc)
    if (!det) continue
    u.copy(a).normalize()
    v.copy(b).normalize()
    w.copy(c).normalize()
    const overscan = Math.sqrt(
      Math.max(u.distanceToSquared(v), v.distanceToSquared(w), w.distanceToSquared(u))
    )
    for (let face = 0; face < 6; face++) {
      const k = face >> 1
      const sign = face % 2 ? -1 : 1
      const da = sign * u.getComponent(k),
        db = sign * v.getComponent(k),
        dc = sign * w.getComponent(k)
      if (Math.max(da, db, dc) + overscan < 1 / Math.sqrt(3)) continue
      let l = 0,
        r = side - 1,
        bottom = 0,
        top = side - 1
      if (Math.min(da, db, dc) > 0) {
        const x = (k + 1) % 3,
          y = (k + 2) % 3
        const x0 = u.getComponent(x) / da,
          x1 = v.getComponent(x) / db,
          x2 = w.getComponent(x) / dc
        const y0 = u.getComponent(y) / da,
          y1 = v.getComponent(y) / db,
          y2 = w.getComponent(y) / dc
        l = cell(Math.min(x0, x1, x2))
        r = cell(Math.max(x0, x1, x2))
        bottom = cell(Math.min(y0, y1, y2))
        top = cell(Math.max(y0, y1, y2))
      }
      for (let j = bottom; j <= top; j++)
        for (let i = l; i <= r; i++) {
          const bucket = cells[(face * side + j) * side + i]
          for (let f = 0; f < bucket.length; f++) {
            const q = bucket[f],
              d = rays[q]
            const x = bc.dot(d),
              y = ca.dot(d),
              z = ab.dot(d)
            if (x * det < 0 || y * det < 0 || z * det < 0) continue
            const sum = x + y + z
            const distance = det / sum
            if (distance <= depth[q]) continue
            depth[q] = distance
            tri[q] = t
            alpha[q] = x / sum
            beta[q] = y / sum
          }
        }
    }
  }
  return { depth, tri, alpha, beta, source: idx }
}

// A frontal head looks along +Z. Side views look along ±X.
export function nativeHead(mesh, model, origin = [0, 0, 0], profile = 0) {
  const template = skull(model, profile)
  const center = new Vector3(...origin)
  const { depth, tri, alpha, beta, source } = register(mesh, center, template)
  const { rays, index, count } = template
  const point = new Vector3()
  // A ray coinciding exactly with a seam can miss both incident triangles.
  let missed = 0
  for (let i = 0; i < rays.length; i++)
    if (!depth[i]) {
      missed++
      let nearest = Infinity,
        best = -1
      for (let j = 0; j < rays.length; j++)
        if (depth[j]) {
          const d = rays[i].distanceToSquared(rays[j])
          if (d < nearest) {
            best = j
            nearest = d
          }
        }
      if (best < 0) throw Error('No skin around portrait centre')
      depth[i] = depth[best]
      tri[i] = tri[best]
      alpha[i] = alpha[best]
      beta[i] = beta[best]
    }
  for (const [key, attr] of Object.entries(mesh.attributes)) {
    const width = attr.itemSize
    const data = new attr.array.constructor(rays.length * width)
    for (let i = 0; i < rays.length; i++) {
      if (key === 'position') {
        const ray = rays[i]
        point
          .copy(ray)
          .multiplyScalar(depth[i] * ray.length())
          .add(center)
          .toArray(data, i * 3)
        continue
      }
      const t = tri[i]
      const a = source[t],
        b = source[t + 1],
        c = source[t + 2]
      const x = alpha[i],
        y = beta[i],
        z = 1 - x - y
      for (let j = 0; j < width; j++) {
        data[i * width + j] =
          attr.array[a * width + j] * x + attr.array[b * width + j] * y + attr.array[c * width + j] * z
      }
    }
    mesh.setAttribute(key, new BufferAttribute(data, width, attr.normalized))
  }
  mesh.setIndex(new BufferAttribute(index.slice(), 1))
  const brushes = mesh.attributes.normal
  mesh.deleteAttribute('normal')
  mesh.computeVertexNormals()
  // Preserve the continuous light across the cheek. Uniform radial
  // sampling of an unfolded lip fold would give an artificial crease.
  const { normal } = mesh.attributes
  const axis = new Vector3()
  if (brushes)
    for (let i = 0; i < rays.length; i++) {
      point.fromBufferAttribute(normal, i)
      axis.fromBufferAttribute(brushes, i).normalize()
      if (point.dot(axis) > 0.25)
        point
          .lerp(axis, 0.86)
          .normalize()
          .toArray(normal.array, 3 * i)
    }
  mesh.boundingBox = mesh.boundingSphere = null
  mesh.userData.nativeHead = {
    family: model.family,
    feminine: model.feminine,
    originalTriangles: count,
    missed,
  }
  return mesh
}
