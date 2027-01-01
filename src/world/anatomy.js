import * as T from 'three'

// A single subdivision surface for the trunk and limbs. The input cages
// use circumferential rows. Keep the same joints on both sides of a seam,
// so a leg stays attached through the full stride.
export function skinCage(m, source, columns, first, last, openings, limbs, finish) {
  const vertices = [],
    faces = [],
    omitted = new Set([source])
  function vertex(p, c, b) {
    vertices.push({ p, c, b })
    return vertices.length - 1
  }
  function copy(g, k) {
    const { position, color, joints } = g.attributes
    const p = new T.Vector3().fromBufferAttribute(position, k)
    const c = new T.Vector3().fromBufferAttribute(color, k)
    const a = joints.getX(k),
      b = joints.getY(k),
      f = joints.getZ(k) / 255
    return vertex(
      p,
      c,
      a === b
        ? [[a, 1]]
        : [
            [a, 1 - f],
            [b, f],
          ]
    )
  }
  // Joint IDs are bytes. Reuse the accumulator across vertices and
  // visit just the touched joints in insertion order. Strict comparisons
  // preserve the stable tie-breaking of the original descending sort.
  const gains = new Float64Array(256).fill(-1)
  const touched = []
  const mix = (indices, weights) => {
    const p = new T.Vector3(),
      c = new T.Vector3()
    for (let i = 0; i < indices.length; i++) {
      const v = vertices[indices[i]],
        w = weights[i]
      p.addScaledVector(v.p, w)
      c.addScaledVector(v.c, w)
      for (const [j, gain] of v.b) {
        if (gains[j] < 0) {
          touched.push(j)
          gains[j] = 0
        }
        gains[j] += gain * w
      }
    }
    let first, second
    for (const j of touched) {
      if (first === undefined || gains[j] > gains[first]) {
        second = first
        first = j
      } else if (second === undefined || gains[j] > gains[second]) second = j
    }
    const bones = [[first, gains[first]]]
    if (second !== undefined) bones.push([second, gains[second]])
    for (const j of touched) gains[j] = -1
    touched.length = 0
    return vertex(p, c, bones)
  }
  function section(g, n, start, end, cuts = []) {
    const at = (j, i) => (j - start) * n + ((i + n) % n)
    const ids = Array.from({ length: n * (end - start + 1) }, (_, i) => {
      return copy(g, start * n + i)
    })
    const get = (j, i) => ids[at(j, i)]
    for (let j = start; j < end; j++) {
      for (let i = 0; i < n; i++) {
        if (cuts.some(([x, y, w, h]) => j >= y && j < y + h && (i - x + n) % n < w)) continue
        const a = get(j, i),
          b = get(j, i + 1),
          c = get(j + 1, i),
          d = get(j + 1, i + 1)
        faces.push([a, b, c], [b, d, c])
      }
    }
    return get
  }
  const at = section(source, columns, first, last, openings)
  const rim = (at, [x, y, w, h]) => [
    ...Array.from({ length: w }, (_, i) => at(y, x + i)),
    ...Array.from({ length: h }, (_, i) => at(y + i, x + w)),
    ...Array.from({ length: w }, (_, i) => at(y + h, x + w - i)),
    ...Array.from({ length: h }, (_, i) => at(y + h - i, x)),
  ]
  const ports = openings.map((opening) => rim(at, opening))
  function bridge(a, b) {
    const n = a.length,
      k = b.length
    const delta = (i, j) => vertices[a[i % n]].p.distanceToSquared(vertices[b[j % k]].p)
    let offset = 0,
      best = Infinity
    for (let l = 0; l < k; l++) {
      let cost = 0
      for (let i = 0; i < n; i++) cost += delta(i, l + Math.round((k * i) / n))
      if (cost < best) {
        best = cost
        offset = l
      }
    }
    // Advance one edge at a time, avoiding thin fans at acute flexions.
    let i = 0,
      j = 0
    while (i < n || j < k) {
      const p = a[i % n],
        q = b[(j + offset) % k]
      if (j === k || (i < n && (i + 0.5) / n < (j + 0.5) / k)) {
        faces.push([p, a[(i + 1) % n], q])
        i++
      } else {
        faces.push([p, b[(j + 1 + offset) % k], q])
        j++
      }
    }
  }
  for (const part of limbs) {
    const { g, n, cut, port } = part
    omitted.add(g)
    const last = g.attributes.position.count / n - 1
    const start = section(g, n, cut, last)
    bridge(
      ports[port],
      Array.from({ length: n }, (_, i) => start(cut, i))
    )
  }
  // Loop edge stencils and even-vertex stencils on the joined cage.
  const neighbours = vertices.map(() => new Set()),
    edges = new Map(),
    stride = vertices.length
  const key = (a, b) => Math.max(a, b) * stride + Math.min(a, b)
  for (const tri of faces)
    for (let i = 0; i < 3; i++) {
      const a = tri[i],
        b = tri[(i + 1) % 3],
        c = tri[(i + 2) % 3],
        id = key(a, b)
      neighbours[a].add(b)
      neighbours[b].add(a)
      if (!edges.has(id)) edges.set(id, [a, b, c])
      else edges.get(id).push(c)
    }
  const base = vertices.length
  for (const [i, adj] of neighbours.entries()) {
    if (!adj.size) {
      vertices.push(vertices[i])
      continue
    }
    const n = adj.size,
      f = n === 3 ? 3 / 16 : 3 / (8 * n)
    mix([i, ...adj], [1 - f * n, ...Array(n).fill(f)])
  }
  for (const [id, edge] of edges) {
    const [a, b, l, r] = edge
    const index = r == null ? mix([a, b], [0.5, 0.5]) : mix([a, b, l, r], [0.375, 0.375, 0.125, 0.125])
    edges.set(id, index - base)
  }
  const index = []
  for (const [a, b, c] of faces) {
    const ab = edges.get(key(a, b)),
      bc = edges.get(key(b, c)),
      ca = edges.get(key(c, a))
    index.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca)
  }
  const size = vertices.length - base,
    pos = new Float32Array(3 * size),
    col = new Float32Array(3 * size),
    rig = new Uint8Array(3 * size)
  for (let i = 0; i < size; i++) {
    const { p, c, b } = vertices[i + base]
    finish?.(p, c, b)
    p.toArray(pos, 3 * i)
    c.toArray(col, 3 * i)
    const [[j, w], [k, f] = [j, 0]] = b
    rig.set([j, k, Math.round((255 * f) / (w + f))], 3 * i)
  }
  const result = new T.BufferGeometry()
  for (const [name, buf] of Object.entries({
    position: pos,
    color: col,
    joints: rig,
    wind: new Float32Array(size),
  }))
    result.setAttribute(name, new T.BufferAttribute(buf, name === 'wind' ? 1 : 3))
  result.setIndex(index)
  result.computeVertexNormals()
  m.shapes = m.shapes.filter((g) => !omitted.has(g))
  m.shapes.unshift(result)
  return result
}
