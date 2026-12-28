import * as T from 'three'

export function surface(o, bones, include, displaced) {
  const g = o.geometry,
    { position: p, joints: j } = g.attributes
  const source = Array.from(
    { length: p.count },
    (_, i) => displaced?.(i) ?? new T.Vector3().fromBufferAttribute(p, i)
  )
  const v = source.map((x) => x.clone()),
    q = new T.Vector3(),
    skin = () => {
      for (let i = 0; i < p.count; i++) {
        // Some creatures deform their vertex buffer directly, without bones.
        if (!bones && p.version) source[i].fromBufferAttribute(p, i)
        const pt = v[i].copy(source[i])
        if (bones)
          pt.applyMatrix4(bones[j.getX(i)]).lerp(
            q.copy(source[i]).applyMatrix4(bones[j.getY(i)]),
            j.getZ(i) / 255
          )
        pt.applyMatrix4(o.matrixWorld)
      }
      box.setFromPoints(v)
    }
  const tris = [],
    box = new T.Box3()
  const ids = g.index.array
  for (let k = 0; k < ids.length; k += 3) {
    const a = ids[k],
      b = ids[k + 1],
      c = ids[k + 2]
    if (include && !include(source[a], source[b], source[c])) continue
    tris.push({
      tri: new T.Triangle(v[a], v[b], v[c]),
      bone: bones ? j.getX(a) : null,
      id: o.name + (bones ? ' ' + j.getX(a) + '-' + j.getY(a) : ''),
    })
  }
  return { skin, tris, box, points: v }
}
const bucket = (x) => Math.floor(x / 0.047)
function forCells(tri, fn) {
  const { a, b, c } = tri
  for (let x = bucket(Math.min(a.x, b.x, c.x)); x <= bucket(Math.max(a.x, b.x, c.x)); x++)
    for (let y = bucket(Math.min(a.y, b.y, c.y)); y <= bucket(Math.max(a.y, b.y, c.y)); y++)
      for (let z = bucket(Math.min(a.z, b.z, c.z)); z <= bucket(Math.max(a.z, b.z, c.z)); z++)
        fn(x + 100 * y + 10000 * z)
}
// Test all six finite edges. A nearest-vertex probe alone can give a
// small positive distance even when the two surfaces cross.
const d = new T.Vector3(),
  v = new T.Vector3(),
  ray = new T.Ray()
function cross(u, t) {
  for (const [a, b] of [
    [u.a, u.b],
    [u.b, u.c],
    [u.c, u.a],
  ]) {
    d.subVectors(b, a)
    if (!d.lengthSq()) continue
    ray.set(a, d)
    if (ray.intersectTriangle(t.a, t.b, t.c, false, v) && v.distanceToSquared(a) <= d.lengthSq())
      return true
  }
}

// Hash only the parts within the other mesh's bounding volume.
// Return an actual intersection point for reproducing a failure.
export function crossing(left, right) {
  if (!left.box.intersectsBox(right.box)) return
  const box = new T.Box3()
  const grid = new Map()
  for (const item of left.tris) {
    if (!box.setFromPoints([item.tri.a, item.tri.b, item.tri.c]).intersectsBox(right.box)) continue
    forCells(item.tri, (k) => {
      if (!grid.has(k)) grid.set(k, [])
      grid.get(k).push(item)
    })
  }
  for (const item of right.tris) {
    if (!box.setFromPoints([item.tri.a, item.tri.b, item.tri.c]).intersectsBox(left.box)) continue
    let hit
    forCells(item.tri, (k) => {
      const arr = grid.get(k)
      if (!hit && arr)
        for (const other of arr) {
          if (cross(item.tri, other.tri) || cross(other.tri, item.tri)) {
            hit = { a: other.id, b: item.id, point: v.clone() }
            break
          }
        }
    })
    if (hit) return hit
  }
}

// Scenery can contain metre-long facets. Partition these once,
// instead of expanding their bounding boxes across thousands of cells.
export function partition(source, skipAdjacent = false) {
  const size = new T.Vector3()
  function split(items) {
    const bounds = new T.Box3()
    for (const { tri } of items) bounds.expandByPoint(tri.a).expandByPoint(tri.b).expandByPoint(tri.c)
    if (items.length < 10) return { bounds, items }
    bounds.getSize(size)
    const key = size.x > size.y && size.x > size.z ? 'x' : size.y > size.z ? 'y' : 'z'
    const centre = ({ tri }) => tri.a[key] + tri.b[key] + tri.c[key]
    items.sort((a, b) => centre(a) - centre(b))
    const mid = items.length >> 1
    return { bounds, lo: split(items.slice(0, mid)), hi: split(items.slice(mid)) }
  }
  const tree = split(source.tris.slice())
  function refit(node) {
    const box = node.bounds.makeEmpty()
    if (node.items) {
      for (const { tri } of node.items) box.expandByPoint(tri.a).expandByPoint(tri.b).expandByPoint(tri.c)
    } else {
      box.union(refit(node.lo)).union(refit(node.hi))
    }
    return box
  }
  const skin = source.skin
  source.skin = () => {
    skin()
    refit(tree)
  }
  source.tree = tree
  const box = new T.Box3(),
    otherBox = new T.Box3()
  function test(a, b) {
    if (!a.bounds.intersectsBox(b.bounds)) return
    if (!a.items) return test(a.lo, b) ?? test(a.hi, b)
    if (!b.items) return test(a, b.lo) ?? test(a, b.hi)
    for (const first of a.items) {
      const u = first.tri
      box.makeEmpty().expandByPoint(u.a).expandByPoint(u.b).expandByPoint(u.c)
      if (!box.intersectsBox(b.bounds)) continue
      for (const second of b.items) {
        const t = second.tri
        // When inspecting two regions of a single skin, their common
        // vertices and edges are part of the seam.
        if (skipAdjacent && [u.a, u.b, u.c].some((p) => p === t.a || p === t.b || p === t.c)) continue
        otherBox.makeEmpty().expandByPoint(t.a).expandByPoint(t.b).expandByPoint(t.c)
        if (box.intersectsBox(otherBox) && (cross(t, u) || cross(u, t)))
          return { a: first.id, b: second.id, point: v.clone() }
      }
    }
  }
  return (other) => test(tree, other.tree)
}

// Use after testing triangle crossings. This is a vertex-to-surface
// estimate of the small positive clearance at a support.
export function gap(figure, bone, skin) {
  const pts = new Set()
  for (const item of figure.tris)
    if (item.bone === bone) for (const p of [item.tri.a, item.tri.b, item.tri.c]) pts.add(p)
  const q = new T.Vector3()
  let min = Infinity
  function visit(node, p) {
    if (node.bounds.distanceToPoint(p) >= min) return
    if (node.items) {
      for (const { tri } of node.items) min = Math.min(min, tri.closestPointToPoint(p, q).distanceTo(p))
    } else {
      visit(node.lo, p)
      visit(node.hi, p)
    }
  }
  for (const point of pts) visit(skin.tree, point)
  return min
}

// Use the skinned points from the same mesh on both sides of the
// shoulder. A bent arm can fold across the ribs inside its capsule.
export function shoulderContact(mesh) {
  function region(bones) {
    const patch = { tris: mesh.tris.filter((t) => bones.includes(t.bone)), skin() {} }
    const hit = partition(patch, true)
    return { patch, hit }
  }
  const trunk = region([1, 2])
  const arms = region([13, 14, 15, 16, 17, 18, 25, 26])
  return () => {
    trunk.patch.skin()
    arms.patch.skin()
    return trunk.hit(arms.patch)
  }
}
