// The standard cap and the much smaller join at the throat use the
// same two bones. Keep the throat and replace only the continuous cap.
export function bareHead(w, a) {
  const source = a.o.geometry
  const geometry = source.clone()
  geometry.sitter = source.sitter
  const { joints, normal } = geometry.attributes
  const { slot } = a.body.face
  const followsNeck = (i) => joints.getX(i) === slot && joints.getY(i) === 2
  let first = 0,
    last = 0
  for (let i = 0; i < joints.count; i++) {
    if (!followsNeck(i)) continue
    const start = i
    while (i < joints.count && followsNeck(i)) i++
    if (i - start > last - first) [first, last] = [start, i]
  }
  const isCap = (i) => i >= first && i < last
  const keep = [],
    index = source.index.array
  for (let i = 0; i < index.length; i += 3) {
    const j = index[i],
      k = index[i + 1],
      l = index[i + 2]
    if (!isCap(j) && !isCap(k) && !isCap(l)) keep.push(j, k, l)
  }
  geometry.setIndex(keep)
  function install(includeLids = false) {
    // Only recompute the surface edited by the portrait sculptor.
    // The remaining normals bridge seams in the original body.
    geometry.computeVertexNormals()
    const old = source.attributes.normal
    for (let i = 0; i < normal.count; i++) {
      const primary = joints.getX(i),
        secondary = joints.getY(i)
      if (
        includeLids
          ? primary >= slot && primary <= slot + 9 && secondary !== 2
          : primary === slot && secondary === slot
      )
        continue
      normal.setXYZ(i, old.getX(i), old.getY(i), old.getZ(i))
    }
    geometry.computeBoundingSphere()
    for (const [key, cached] of w.poses ?? []) if (cached === a.o) w.poses.set(key, a.o.clone(false))
    a.o.geometry = geometry
  }
  return { geometry, isCap, followsNeck, install }
}
