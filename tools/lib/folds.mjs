import * as T from 'three'
import assert from 'node:assert/strict'

const v = () => new T.Vector3()
const temp = v(),
  edge = new T.Ray(),
  hit = v()
function cut(p, q, a, b, c) {
  edge.origin.copy(p)
  edge.direction.subVectors(q, p)
  if (!edge.intersectTriangle(a, b, c, false, hit)) return false
  const t = hit.sub(p).dot(edge.direction) / edge.direction.lengthSq()
  return t > 0.0001 && t < 0.9999
}
function pierce(a, b, c, d, e, f) {
  return (
    cut(a, b, d, e, f) ||
    cut(b, c, d, e, f) ||
    cut(c, a, d, e, f) ||
    cut(d, e, a, b, c) ||
    cut(e, f, a, b, c) ||
    cut(f, d, a, b, c)
  )
}

// Use the same source indices for each frame. Faces that share a vertex
// are neighbours. Only test non-adjacent faces for a crossing.
export function foldCheck(g, valid) {
  const { position: p, joints: j } = g.attributes
  const pts = new Map(),
    faces = []
  const at = (i) => {
    if (!pts.has(i)) pts.set(i, v())
    return pts.get(i)
  }
  const idx = g.index.array
  for (let i = 0; i < idx.length; i += 3) {
    const u = idx[i],
      v = idx[i + 1],
      r = idx[i + 2]
    if (valid(u) && valid(v) && valid(r))
      faces.push({ a: at(u), b: at(v), c: at(r), box: new T.Box3(), id: i })
  }

  assert(faces.length > 0, 'Empty fold sample')
  return (bones, description) => {
    for (const [i, pt] of pts) {
      pt.fromBufferAttribute(p, i)
      if (bones) {
        temp.copy(pt).applyMatrix4(bones[j.getY(i)])
        pt.applyMatrix4(bones[j.getX(i)]).lerp(temp, j.getZ(i) / 255)
      }
    }
    for (const { box, a, b, c } of faces)
      box.makeEmpty().expandByPoint(a).expandByPoint(b).expandByPoint(c)
    faces.sort((a, b) => a.box.min.y - b.box.min.y)
    let count = 0
    let first
    for (let i = 0; i < faces.length; i++) {
      const { box, a, b, c } = faces[i]
      for (let l = i + 1; l < faces.length; l++) {
        const o = faces[l]
        if (o.box.min.y > box.max.y) break
        if (!box.intersectsBox(o.box)) continue
        if (
          a === o.a ||
          a === o.b ||
          a === o.c ||
          b === o.a ||
          b === o.b ||
          b === o.c ||
          c === o.a ||
          c === o.b ||
          c === o.c
        )
          continue
        if (pierce(a, b, c, o.a, o.b, o.c)) {
          first ??= [faces[i].id, o.id]
          count++
        }
      }
    }

    assert.equal(count, 0, 'Intersecting faces ' + first + ' in ' + description)
    return faces.length
  }
}
