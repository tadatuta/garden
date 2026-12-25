import * as T from 'three'
import { TAU, color } from '../paint.js'

// A closed series of rings. Joining the last vertex to the first keeps
// the normals continuous around profiles, including the unseen side.
export function rings(m, rows, sides, section, dye) {
  const verts = new Float32Array(rows * sides * 3),
    indices = []
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < sides; i++) {
      const a = j * sides + i,
        b = j * sides + ((i + 1) % sides)
      verts.set(section(j, (TAU * i) / sides), 3 * a)
      if (j + 1 < rows) indices.push(a, b, a + sides, b, b + sides, a + sides)
    }
  const g = new T.BufferGeometry()
  g.setAttribute('position', new T.BufferAttribute(verts, 3))
  g.setIndex(indices)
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
