// Signed separation from the animated skin. Work in the victim's parent
// frame, including the placement of the armature and any nested wrists.
import * as T from 'three'

export function skinnedPoints(o) {
  const { position, joints } = o.geometry.attributes
  const { b } = o.actor
  const u = new T.Vector3()
  return Array.from({ length: position.count }, (_, i) =>
    new T.Vector3()
      .fromBufferAttribute(position, i)
      .applyMatrix4(b[joints.getX(i)])
      .lerp(u.fromBufferAttribute(position, i).applyMatrix4(b[joints.getY(i)]), joints.getZ(i) / 255)
      .applyMatrix4(o.matrix)
  )
}

export function skinGap(o, points, paw) {
  const inv = o.parent.matrixWorld.clone().invert().multiply(paw.matrixWorld)
  const p = paw.geometry.attributes.position
  const u = new T.Vector3(),
    v = u.clone()
  const bounds = new T.Box3()
  for (let i = 0; i < p.count; i++) bounds.expandByPoint(v.fromBufferAttribute(p, i).applyMatrix4(inv))
  const index = o.geometry.index.array
  // Bin the thin fingers, so the whole mesh can be tested in several
  // phases without looping over the entire chest for every claw vertex.
  const buckets = new Map()
  const cell = (x) => Math.floor(x * 50)
  const key = (x, y, z) => x + 2048 * (y + 2048 * z)
  const box = new T.Box3()
  for (let i = 0; i < index.length; i += 3) {
    const a = points[index[i]],
      b = points[index[i + 1]],
      c = points[index[i + 2]]
    box.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c).expandByScalar(0.017)
    if (!box.intersectsBox(bounds)) continue
    box.intersect(bounds)
    const tri = new T.Triangle(a, b, c)
    tri.normal = tri.getNormal(new T.Vector3())
    for (let x = cell(box.min.x); x <= cell(box.max.x); x++)
      for (let y = cell(box.min.y); y <= cell(box.max.y); y++)
        for (let z = cell(box.min.z); z <= cell(box.max.z); z++) {
          const id = key(x, y, z)
          if (!buckets.has(id)) buckets.set(id, [])
          buckets.get(id).push(tri)
        }
  }
  let gap = Infinity
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).applyMatrix4(inv)
    const candidates = buckets.get(key(cell(v.x), cell(v.y), cell(v.z)))
    if (!candidates) continue
    let d = Infinity
    for (const tri of candidates) {
      tri.closestPointToPoint(v, u)
      const distance = u.distanceTo(v)
      if (distance < Math.abs(d)) d = distance * (u.sub(v).dot(tri.normal) > 0 ? -1 : 1)
    }
    if (Math.abs(d) < 0.017) gap = Math.min(gap, d)
  }
  return gap
}
