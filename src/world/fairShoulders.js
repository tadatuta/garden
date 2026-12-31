import { MathUtils, Matrix4, Vector3 } from 'three'

// Fair the shoulder joins in this deep bend before transferring the
// surface back to bind coordinates. The joined indices and rig stay shared.
export function fairShoulders(o, passes, elbow) {
  const {
    geometry,
    actor: {
      b,
      body: { arms, pelvis, theta },
    },
  } = o
  const { position, joints } = geometry.attributes
  // Rows bunch up along the clavicle. Weight the ribs by height on
  // the spine, so a raised arm blends into the chest instead of the pelvis.
  for (let i = 0; i < position.count; i++) {
    const first = joints.getX(i),
      second = joints.getY(i)
    if (first !== 1 && first !== 2 && first !== 13 && first !== 16) continue
    const h = (position.getY(i) - pelvis) * Math.cos(theta) + position.getZ(i) * Math.sin(theta)
    if (h < 0.075) continue
    if ((first === 1 || first === 2) && (second === 1 || second === 2)) {
      const weight = MathUtils.smoothstep(h, 0.076, 0.345)
      joints.setZ(i, Math.round(255 * (first === 2 ? 1 - weight : weight)))
    }
    if ((first === 13 || first === 16) && second === 1) joints.setY(i, 2)
    if ((second === 13 || second === 16) && first === 1) joints.setX(i, 2)
  }
  const jointsAt = arms.map(({ shoulder }) => new Vector3(...shoulder))
  const hinge = elbow && new Vector3(...elbow.elbow)
  const working = new Map()
  const at = new Vector3()
  const matrix = new Matrix4()
  const vertices = new Map()
  function blend(index) {
    const first = b[joints.getX(index)].elements
    const second = b[joints.getY(index)].elements
    const weight = joints.getZ(index) / 255
    for (let j = 0; j < 16; j++) matrix.elements[j] = MathUtils.lerp(first[j], second[j], weight)
    return matrix
  }
  function posed(index) {
    if (!vertices.has(index))
      vertices.set(index, new Vector3().fromBufferAttribute(position, index).applyMatrix4(blend(index)))
    return vertices.get(index)
  }
  for (let i = 0; i < position.count; i++) {
    const bone = joints.getX(i)
    if (bone !== 1 && bone !== 2 && bone !== 13 && bone !== 16) continue
    at.fromBufferAttribute(position, i)
    const distance = Math.min(at.distanceTo(jointsAt[0]), at.distanceTo(jointsAt[1]))
    let gain = 0.75 * (1 - MathUtils.smoothstep(distance, 0.125, 0.27))
    // The deeply folded arm at the eggshell has a second crease along
    // the inside of the elbow. Fair only the rings next to that hinge.
    if (hinge && bone === elbow.id)
      gain = Math.max(gain, 0.34 * (1 - MathUtils.smoothstep(at.distanceTo(hinge), 0.05, 0.107)))
    if (!gain) continue
    working.set(i, { point: posed(i), gain, neighbours: new Set(), next: new Vector3() })
  }
  const triangles = geometry.index.array
  for (let i = 0; i < triangles.length; i += 3) {
    for (let j = 0; j < 3; j++) {
      const corner = working.get(triangles[i + j])
      if (!corner) continue
      corner.neighbours.add(posed(triangles[i + ((j + 1) % 3)]))
      corner.neighbours.add(posed(triangles[i + ((j + 2) % 3)]))
    }
  }
  // The original solver used the much shorter edges of a subdivided
  // socket. Diffusion scales with squared edge length. On the avatar
  // triangles twenty-four passes would collapse the upper arm.
  const steps = geometry.sitter?.nativeSkin ? Math.min(passes, 6) : passes
  for (let pass = 0; pass < steps; pass++) {
    for (const { point, gain, neighbours, next } of working.values()) {
      if (!neighbours.size) {
        next.copy(point)
        continue
      }
      next.set(0, 0, 0)
      for (const neighbour of neighbours) next.add(neighbour)
      next.multiplyScalar(1 / neighbours.size).lerp(point, 1 - gain)
    }
    for (const { point, next } of working.values()) point.copy(next)
  }
  for (const [i, { point }] of working) {
    point.applyMatrix4(blend(i).invert())
    position.setXYZ(i, point.x, point.y, point.z)
  }
  geometry.computeVertexNormals()
}

// Roll the skin around the humerus. The two joint centres and the
// planted wrist stay in place as the inside of the elbow turns out.
export function armRoll(arm, angle) {
  const shoulder = new Vector3(...arm.shoulder)
  const axis = new Vector3(...arm.elbow).sub(shoulder).normalize()
  return new Matrix4()
    .makeTranslation(shoulder)
    .multiply(new Matrix4().makeRotationAxis(axis, angle))
    .multiply(new Matrix4().makeTranslation(shoulder.negate()))
}
