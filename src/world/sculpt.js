import * as T from 'three'
import { TAU, color } from '../paint.js'

// A closed series of rings. Joining the last vertex to the first keeps
// the normals continuous around profiles, including the unseen side.
export function rings(m, rows, sides, section, dye) {
  // Each pair of rows contributes two triangles per side.
  // Reserve 0xffff for primitive restart, as in BufferGeometry.setIndex().
  const count = rows * sides
  const verts = new Float32Array(count * 3)
  const Index = count > 65535 ? Uint32Array : Uint16Array
  const indices = new Index(6 * Math.max(0, rows - 1) * sides)
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < sides; i++) {
      const a = j * sides + i,
        b = j * sides + ((i + 1) % sides)
      verts.set(section(j, (TAU * i) / sides), 3 * a)
      if (j + 1 === rows) continue
      const k = 6 * a
      indices[k] = a
      indices[k + 1] = b
      indices[k + 2] = a + sides
      indices[k + 3] = b
      indices[k + 4] = b + sides
      indices[k + 5] = a + sides
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(verts, 3))
  g.setIndex(new T.BufferAttribute(indices, 1))
  g.computeVertexNormals()
  return m.ink(g, dye)
}
export function tone(hex, gain) {
  const dye = color(hex).multiplyScalar(gain)
  return () => dye
}
export function placeParts(m, begin, xyz, angles, scale = [1, 1, 1]) {
  const rotation = new T.Euler(...angles, 'YXZ')
  const matrix = new T.Matrix4().compose(
    new T.Vector3(...xyz),
    new T.Quaternion().setFromEuler(rotation),
    new T.Vector3(...scale)
  )
  for (let j = begin; j < m.shapes.length; j++) m.shapes[j].applyMatrix4(matrix)
  return matrix
}
// Elliptical sections orthogonal to the centre line. Use the binormal
// from the previous sample to parallel-transport the plane through joints.
export function sweep(m, stations, dye, sides = 10, axis = [0, 0, 1]) {
  const centers = stations.map((q) => new T.Vector3(...q))
  let b = new T.Vector3(...axis)
  const axes = centers.map((p, j) => {
    const prev = centers[j - 1] || p,
      next = centers[j + 1] || p
    const tangent = next.clone().sub(p).normalize().add(p.clone().sub(prev).normalize()).normalize()
    let a = new T.Vector3().crossVectors(tangent, b)
    if (a.lengthSq() < 1e-6) a.crossVectors(tangent, new T.Vector3(1, 0, 0))
    a.normalize()
    b = new T.Vector3().crossVectors(a, tangent).normalize()
    const [, , , r, d = r] = stations[j]
    return [a.multiplyScalar(r), b.clone().multiplyScalar(d)]
  })
  return rings(
    m,
    centers.length,
    sides,
    (j, t) => {
      const [a, b] = axes[j],
        p = centers[j],
        x = Math.sin(t),
        z = Math.cos(t)
      return [p.x + x * a.x + z * b.x, p.y + x * a.y + z * b.y, p.z + x * a.z + z * b.z]
    },
    dye
  )
}
export function blend(a, b, t) {
  return a.map((v, i) => v + (b[i] - v) * t)
}

// Blend surfaces across overlapping volumes near the deltoid and haunch.
// The two meshes share a rounded normal field only within the joint.
export function join(g, [cx, cy, cz], [w, h, d], gain = 0.86) {
  const { position: p, normal: n } = g.attributes
  const direction = new T.Vector3(),
    v = new T.Vector3()
  for (let i = 0; i < p.count; i++) {
    const x = (p.getX(i) - cx) / w,
      y = (p.getY(i) - cy) / h,
      z = (p.getZ(i) - cz) / d
    const r = x * x + y * y + z * z
    if (r > 1 || r < 0.0001) continue
    direction.set(x / w, y / h, z / d).normalize()
    v.fromBufferAttribute(n, i)
      .lerp(direction, gain * (1 - T.MathUtils.smoothstep(r, 0.27, 1)))
      .normalize()
    n.setXYZ(i, v.x, v.y, v.z)
  }
}

// Project small details onto a finished mesh in bind space. Restrict the
// candidates to a narrow band and keep the frontmost barycentric hit.
export function surfaceSampler(g, low, high, axis = 2) {
  const x = axis === 0 ? 2 : 0
  const p = g.attributes.position.array,
    indices = g.index.array
  const triangles = []
  for (let i = 0; i < indices.length; i += 3) {
    const a = 3 * indices[i],
      b = 3 * indices[i + 1],
      c = 3 * indices[i + 2]
    if (Math.max(p[a + 1], p[b + 1], p[c + 1]) < low || Math.min(p[a + 1], p[b + 1], p[c + 1]) > high)
      continue
    const s = p[b + x] - p[a + x],
      t = p[c + x] - p[a + x],
      u = p[b + 1] - p[a + 1],
      v = p[c + 1] - p[a + 1]
    const det = s * v - t * u
    if (Math.abs(det) > 1e-10) triangles.push({ a, b, c, s, t, u, v, det })
  }
  // Lids, eyebrows and lips each query the same narrow strip hundreds
  // of times. Keep both sides of each fold, in their original order.
  // Clamp the lookup rather than clipping the strip: the last row of
  // triangles also covers points just outside [low, high].
  const columns = Math.min(48, 1 + Math.floor(Math.sqrt(triangles.length / 2)))
  const rows = Math.min(12, Math.ceil(columns / 3))
  let left = Infinity,
    right = -Infinity
  for (const { a, b, c } of triangles) {
    left = Math.min(left, p[a + x], p[b + x], p[c + x])
    right = Math.max(right, p[a + x], p[b + x], p[c + x])
  }
  const scaleX = columns / (right - left || 1),
    scaleY = rows / (high - low || 1)
  const column = (p) => Math.max(0, Math.min(columns - 1, Math.floor((p - left) * scaleX)))
  const row = (p) => Math.max(0, Math.min(rows - 1, Math.floor((p - low) * scaleY)))
  const cells = Array.from({ length: rows * columns }, () => [])
  for (const tri of triangles) {
    const { a, b, c } = tri
    const x0 = column(Math.min(p[a + x], p[b + x], p[c + x]))
    const x1 = column(Math.max(p[a + x], p[b + x], p[c + x]))
    const y0 = row(Math.min(p[a + 1], p[b + 1], p[c + 1]))
    const y1 = row(Math.max(p[a + 1], p[b + 1], p[c + 1]))
    for (let i = y0; i <= y1; i++) for (let j = x0; j <= x1; j++) cells[i * columns + j].push(tri)
  }
  if (!triangles.length) return (_x, _y, fallback) => fallback
  // A caller attaching a movable feature can also sample the colour and
  // normal at the exact same triangle, including on a fold.
  return (px, y, fallback, hit = null) => {
    let best = -Infinity
    for (const { a, b, c, s, t, u, v, det } of cells[row(y) * columns + column(px)]) {
      const dx = px - p[a + x],
        dy = y - p[a + 1]
      const l = (v * dx - t * dy) / det
      if (l < 0 || l > 1) continue
      const k = (s * dy - u * dx) / det
      if (k < 0 || l + k > 1) continue
      const depth = (1 - l - k) * p[a + axis] + l * p[b + axis] + k * p[c + axis]
      if (depth <= best) continue
      best = depth
      if (hit) {
        hit.a = a / 3
        hit.b = b / 3
        hit.c = c / 3
        hit.l = l
        hit.k = k
      }
    }
    return best === -Infinity ? fallback : best
  }
}
