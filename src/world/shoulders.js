import { BufferGeometry, MathUtils, Matrix4, Vector3 } from 'three'
const { lerp, smoothstep } = MathUtils

// Relax the stitched deltoids in the folded pose. Carry the corrections
// back through the bind matrices so the same skin responds to both breaths.
export function fairShoulders(o, body, b) {
  const g = o.geometry
  const { position, normal, joints } = g.attributes
  const posed = position.clone()
  const patch = new Map()
  const centres = body.arms.map(({ shoulder }) => new Vector3(...shoulder))
  const matrix = new Matrix4()
  const p = new Vector3()
  for (let i = 0; i < position.count; i++) {
    p.fromBufferAttribute(position, i)
    const distance = Math.min(p.distanceTo(centres[0]), p.distanceTo(centres[1]))
    const a = b[joints.getX(i)].elements
    const c = b[joints.getY(i)].elements
    const blend = joints.getZ(i) / 255
    for (let j = 0; j < 16; j++) matrix.elements[j] = lerp(a[j], c[j], blend)
    posed.setXYZ(i, ...p.applyMatrix4(matrix))
    if (distance < 0.139) {
      patch.set(i, {
        strength: 1 - smoothstep(distance, 0.064, 0.139),
        inverse: matrix.clone().invert(),
        ring: new Set(),
        next: new Vector3(),
      })
    }
  }
  const index = g.index.array
  for (let i = 0; i < index.length; i += 3) {
    for (let j = 0; j < 3; j++)
      patch
        .get(index[i + j])
        ?.ring.add(index[i + ((j + 1) % 3)])
        .add(index[i + ((j + 2) % 3)])
  }
  const q = new Vector3()
  for (const pass of [0.62, -0.27, 0.62, -0.24, 0.41]) {
    for (const [i, { strength, ring, next }] of patch) {
      next.set(0, 0, 0)
      for (const j of ring) next.add(p.fromBufferAttribute(posed, j))
      p.fromBufferAttribute(posed, i)
      if (ring.size) next.divideScalar(ring.size).lerp(p, 1 - pass * strength)
      else next.copy(p)
    }
    for (const [i, { next }] of patch) posed.setXYZ(i, ...next)
  }
  const surface = new BufferGeometry().setIndex(g.index).setAttribute('position', posed)
  surface.computeVertexNormals()
  for (const [i, { strength, inverse }] of patch) {
    position.setXYZ(i, ...p.fromBufferAttribute(posed, i).applyMatrix4(inverse))
    q.fromBufferAttribute(surface.attributes.normal, i).transformDirection(inverse)
    normal.setXYZ(i, ...p.fromBufferAttribute(normal, i).lerp(q, strength).normalize())
  }
  g.computeBoundingSphere()
  surface.computeBoundingSphere()
  g.boundingSphere.union(surface.boundingSphere).radius += 0.045
}
