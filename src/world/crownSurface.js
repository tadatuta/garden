import { MathUtils, Vector3 } from 'three'

// The visible contour differs from the undeformed head mesh. Use the
// same cap for a perched bird and for the heads under the large blue bird.
// Joint 3 still carries these bind-space points at each sampled time.
export function crownSurface(actor) {
  const { b, o } = actor
  const { origin } = actor.body.face
  const { smoothstep } = MathUtils
  const weights = b[30].elements
  const features = b[27].elements
  const crown = []

  // The upper cap has only the skull joint. Include its fixed shader
  // shaping so the toes can reach the same surface in both detail modes.
  const capPoint = (position, id) => {
    const p = new Vector3().fromBufferAttribute(position, id).applyMatrix4(b[29])
    const { y, z } = p
    const cap = smoothstep(y, 0.26, 0.88)
    const fringe = smoothstep(z, 0.23, 0.6) * smoothstep(y, 0.12, 0.53) * (1 - smoothstep(y, 0.62, 0.91))
    p.x *= 1 + 0.069 * weights[0]
    p.y += 0.063 * y * weights[3] + 0.021 * p.x * weights[7]
    p.x *= 1 + 0.058 * features[4] * cap
    p.x += 0.031 * cap * weights[8]
    p.y += fringe * (0.039 * weights[11] + 0.05 * features[0])
    p.z += cap * (0.026 * weights[10] + 0.018)
    return p.applyMatrix4(b[28])
  }
  const above = origin[1] + 0.086
  const {
    index,
    attributes: { joints, position },
  } = o.geometry
  const points = new Map()
  for (let i = 0; i < index.count; i += 3) {
    const ids = [index.getX(i), index.getX(i + 1), index.getX(i + 2)]
    if (ids.some((id) => joints.getX(id) !== 3 || joints.getY(id) !== 2 || position.getY(id) < above))
      continue
    crown.push(
      ids.map((id) => {
        if (!points.has(id)) points.set(id, capPoint(position, id))
        return points.get(id)
      })
    )
  }
  return { triangles: crown, crownPoint: (id) => points.get(id) }
}
