import * as T from 'three'
import { fairShoulders } from './fairShoulders.js'

// The arm turns almost a right angle away from the ribs. A normal
// evaluated on the unbent seam would leave a dark cut under the clavicle.
// Recover the lighting of the fitted surface in the two-bone skin.
export function fitEggShoulders(o, passes, elbow) {
  fairShoulders(o, passes, elbow)
  const {
    geometry,
    actor: { b, body },
  } = o
  const { position, normal, joints } = geometry.attributes
  const posed = position.clone()
  const at = new T.Vector3()
  const centres = body.arms.map(({ shoulder }) => new T.Vector3(...shoulder))
  if (elbow) centres.push(new T.Vector3(...elbow.elbow))
  const matrix = new T.Matrix4()
  const patch = new Map()
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    if (bone > 2 && (bone < 13 || bone > 18)) continue
    at.fromBufferAttribute(position, i)
    const a = b[bone].elements
    const c = b[joints.getY(i)].elements
    const weight = joints.getZ(i) / 255
    for (let j = 0; j < 16; j++) matrix.elements[j] = T.MathUtils.lerp(a[j], c[j], weight)
    if (centres.some((p) => at.distanceToSquared(p) < 0.27 ** 2)) patch.set(i, matrix.clone().invert())
    at.applyMatrix4(matrix)
    posed.setXYZ(i, at.x, at.y, at.z)
  }
  const surface = new T.BufferGeometry().setIndex(geometry.index).setAttribute('position', posed)
  surface.computeVertexNormals()
  for (const [i, inverse] of patch) {
    at.fromBufferAttribute(surface.attributes.normal, i).transformDirection(inverse)
    normal.setXYZ(i, at.x, at.y, at.z)
  }
}
