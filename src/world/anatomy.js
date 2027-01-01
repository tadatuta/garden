import * as T from 'three'
import { cageSpan, spanPositions } from './nativeSpan.js'

// A single subdivision surface for the trunk and limbs. The input cages
// use circumferential rows. Keep the same joints on both sides of a seam,
// so the skin stretches across the deltoid instead of opening when it turns.
export function skinCage(m, source, columns, first, last, openings, limbs, finish, sharpen) {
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
    const { low, high, plan } = cageSpan(source, limbs, g, n, start, end, cuts) ?? {}
    const ids = Array.from({ length: n * (end - start + 1) }, (_, i) => {
      const row = start + Math.floor(i / n)
      if (row > low && row < high) return
      return copy(g, start * n + i)
    })
    const get = (j, i) => ids[at(j, i)]
    if (plan) {
      // Reuse the rim vertices for the socket and saddle stitches. Only
      // the interpolated source vertex survives each three-point sample.
      const { samples, triangles, inner } = plan
      const fitted = spanPositions(g.attributes.position, plan, n, low)
      const mapped = samples.map(([a, b, c, u, v, w], i) => {
        if (i >= inner) return get(i < inner + n ? low : high, i - inner)
        const id = vertices.length
        const offset = low * n
        const k = mix([copy(g, offset + a), copy(g, offset + b), copy(g, offset + c)], [u, v, w])
        vertices[id] = vertices[k]
        vertices[id].p.fromArray(fitted, 3 * i)
        vertices.length = id + 1
        return id
      })
      for (let i = 0; i < triangles.length; i += 3)
        faces.push([mapped[triangles[i]], mapped[triangles[i + 1]], mapped[triangles[i + 2]]])
    }
    for (let j = start; j < end; j++) {
      if (j >= low && j < high) continue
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
  // The innermost arc is shared by the two legs, including the saddle
  // between them. Each of the other arcs runs around half the pelvis.
  let saddle
  function legRoot(side, curve) {
    if (!saddle)
      saddle = curve.map((p) => vertex(new T.Vector3(...p), vertices[at(first, 0)].c.clone(), [[1, 1]]))
    const n = columns / 2,
      start = side > 0 ? n : 0
    return Array.from({ length: n + 1 }, (_, i) => at(first, start - i)).concat(
      side > 0 ? saddle : saddle.slice().reverse()
    )
  }
  function bridge(a, b, posture, binding) {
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
    if (binding) Object.assign(binding, { offset, base: b[0], root: a, bands: [] })
    // A seated thigh points forward. A straight bridge would stretch the
    // back of the pelvis directly to the underside of the lifted thigh.
    // Round that bend through two more arcs and flatten the load-bearing
    // part on the seat. Leave the shared perineal seam on the saddle.
    const flexed = posture === 'bend'
    if (posture === 'sit' || posture === 'ride' || flexed) {
      const side = Math.sign(vertices[b[0]].p.x)
      let prev = a
      for (const t of flexed ? [0.16, 0.34, 0.53, 0.73, 0.88] : [1 / 3, 2 / 3]) {
        const ring = a.map((id, i) => {
          const q = offset + (k * i) / n,
            j = Math.floor(q),
            u = q - j
          const out = mix([id, b[j % k], b[(j + 1) % k]], [1 - t, t * (1 - u), t * u])
          const point = vertices[out].p,
            root = vertices[id].p
          if (flexed) {
            // In a forward bend, the line from the sacrum to the back
            // of the thigh is a long arc. Its maximum lies behind the
            // hip socket. Keep the inner seam and the front crease short.
            const { pelvis, theta, feminine } = m.body
            const rear = (root.y - pelvis) * Math.sin(theta) - root.z * Math.cos(theta)
            const depth = T.MathUtils.smoothstep(rear, 0.008, 0.129)
            const arc = 4 * t * (1 - t) * depth
            const x = Math.abs(point.x)
            const curve = Math.exp(-(((x - 0.087) / 0.092) ** 2))
            point.z -= arc * (0.038 + (feminine ? 0.058 : 0.05) * curve)
            point.x += side * arc * 0.008 * T.MathUtils.smoothstep(x, 0.006, 0.129)
            point.y += arc * (0.014 - 0.032 * t)
            return out
          }
          const rear = 1 - T.MathUtils.smoothstep(root.z, -0.112, 0.104)
          if (posture === 'ride') {
            // A bareback seat bears on a convex surface. Roll down
            // behind the femur without flattening the inner saddle.
            const outside = T.MathUtils.smoothstep(Math.abs(root.x), 0.003, 0.084)
            const roll = 4 * t * (1 - t) * outside * rear
            point.y -= 0.049 * roll
            point.z -= (0.032 - 0.017 * t) * roll
            point.x += side * 0.012 * roll
            return out
          }
          const seat = (1 - T.MathUtils.smoothstep(point.y, 0.151, 0.249)) * rear
          const curve = 4 * t * (1 - t)
          const drop = (0.105 + 0.016 * Math.min(1, Math.abs(root.x) * 8)) * curve * seat
          point.y -= Math.min(drop, Math.max(0, point.y - 0.006))
          point.z -= curve * (0.062 - 0.034 * t) * seat
          point.x += side * curve * seat * 0.017
          return out
        })
        // The arc inherits the circumferential order of the root.
        for (let j = 0; j < n; j++) {
          const next = (j + 1) % n
          faces.push([prev[j], prev[next], ring[j]], [prev[next], ring[next], ring[j]])
        }
        binding?.bands.push(ring)
        prev = ring
      }
      a = prev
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
    const { g, n, cut, port, side, curve } = part
    omitted.add(g)
    const last = part.foot ? 12 : g.attributes.position.count / n - 1
    const start = section(g, n, cut, last)
    bridge(
      curve ? legRoot(side, curve) : ports[port],
      Array.from({ length: n }, (_, i) => start(cut, i)),
      curve && m.body?.pose,
      part.binding
    )
    if (part.foot) {
      // Cut an opening around the instep. The entire ankle, heel and
      // ball of the foot share one skin with the shin. In a kneel the
      // leg runs straight into the heel through its posterior ring.
      const { foot, kneel } = part
      const width = foot.attributes.position.count / 14
      const edge = Math.round(width * 0.212)
      const hole = [width - edge, 2, 2 * edge, 5]
      const sole = section(foot, width, kneel ? 4 : 0, 13, kneel ? [] : [hole])
      omitted.add(foot)
      const circle = (row) => Array.from({ length: width }, (_, i) => sole(row, i))
      const close = (ring) => {
        const centre = mix(
          ring,
          ring.map(() => 1 / width)
        )
        for (let i = 0; i < width; i++) faces.push([ring[i], ring[(i + 1) % width], centre])
      }
      if (!kneel) close(circle(0).reverse())
      close(circle(13))
      bridge(
        Array.from({ length: n }, (_, i) => start(last, i)),
        kneel ? circle(4) : rim(sole, hole).reverse()
      )
    }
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
  const lap = m.body?.pose === 'sit' && limbs[0].foot
  if (m.body?.pose === 'bend' || lap) {
    // The thigh and the underside of the belly meet at an acute angle.
    // Redistribute stations on that inside arc before subdivision.
    const inner = []
    for (let i = 0; i < vertices.length; i++) {
      const { p, b } = vertices[i]
      if (!neighbours[i].size || ![1, 2, 19, 22].includes(b[0][0])) continue
      const h = p.y - m.body.pelvis
      // A high knee folds around the outer hip. Open that short return
      // without lifting either bearing patch away from the bench.
      const front = lap
        ? T.MathUtils.smoothstep(p.y, 0.043, 0.129) * (1 - T.MathUtils.smoothstep(p.z, 0.135, 0.258))
        : T.MathUtils.smoothstep(p.z, -0.065, 0.078)
      const influence = lap
        ? 1 - T.MathUtils.smoothstep(Math.abs(h - 0.065), 0.075, 0.17)
        : 1 - T.MathUtils.smoothstep(Math.abs(h + 0.047), 0.061, 0.149)
      if (front * influence > 0)
        inner.push({
          p,
          delta: new T.Vector3(),
          adj: [...neighbours[i]].map((id) => vertices[id].p),
          gain: 0.61 * front * influence,
        })
    }
    for (let step = 0; step < 8; step++) {
      for (const { delta, adj } of inner) {
        delta.set(0, 0, 0)
        for (const point of adj) delta.add(point)
        delta.divideScalar(adj.length)
      }
      for (const { p, delta, gain } of inner) p.lerp(delta, gain)
    }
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
  if (limbs[0]?.binding) {
    // Even vertices retain the input order. Keep a lookup for the new
    // midpoints before the adaptive passes reuse the edge map.
    Object.assign(limbs[0].binding, { saddle, mids: new Map(edges), stride })
  }
  let index = []
  for (const [a, b, c] of faces) {
    const ab = edges.get(key(a, b)),
      bc = edges.get(key(b, c)),
      ca = edges.get(key(c, a))
    index.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca)
  }
  // Split edges locally on the breast and the seat. Both neighbours
  // use the same new index even where only one side needs more facets.
  // This also keeps the two skin weights continuous in the hip crease.
  // A narrow turn can need another station after the broad first
  // pass. Only the selected edges and their opposite faces are split.
  const passes = !sharpen ? [] : Array.isArray(sharpen) ? sharpen : [sharpen]
  for (const select of passes) {
    const cells = []
    const n = vertices.length - base
    const flags = new Uint8Array(n)
    for (let i = 0; i < n; i++) {
      const { p, b } = vertices[base + i]
      flags[i] = select(p, b)
    }
    edges.clear()
    function half(a, b) {
      if (!flags[a] && !flags[b]) return -1
      const id = Math.min(a, b) * n + Math.max(a, b)
      let k = edges.get(id)
      if (k == null) {
        k = mix([base + a, base + b], [0.5, 0.5]) - base
        edges.set(id, k)
      }
      return k
    }
    function one(a, b, c, u) {
      cells.push(a, u, c, u, b, c)
    }
    function two(a, b, c, u, v) {
      cells.push(a, u, c, u, b, v, u, v, c)
    }
    for (let i = 0; i < index.length; i += 3) {
      const a = index[i],
        b = index[i + 1],
        c = index[i + 2]
      const ab = half(a, b),
        bc = half(b, c),
        ca = half(c, a)
      if (ab >= 0 && bc >= 0 && ca >= 0) cells.push(a, ab, ca, b, bc, ab, c, ca, bc, ab, bc, ca)
      else if (ab >= 0 && bc >= 0) two(a, b, c, ab, bc)
      else if (bc >= 0 && ca >= 0) two(b, c, a, bc, ca)
      else if (ca >= 0 && ab >= 0) two(c, a, b, ca, ab)
      else if (ab >= 0) one(a, b, c, ab)
      else if (bc >= 0) one(b, c, a, bc)
      else if (ca >= 0) one(c, a, b, ca)
      else cells.push(a, b, c)
    }
    index = cells
  }
  const size = vertices.length - base,
    pos = new Float32Array(3 * size),
    col = new Float32Array(3 * size),
    rig = new Uint8Array(3 * size)
  // The portrait's socket boundary changes direction abruptly at each
  // corner. Fair just the two shoulder caps, before adding the clavicle
  // highlights. Preserve the shared indices and the original rig weights.
  if (m.body?.arms) {
    const caps = new Map()
    const flex = m.body.pose === 'bend'
    const limit = flex ? 0.177 : 0.146
    for (let i = 0; i < size; i++) {
      const { p } = vertices[i + base]
      for (const {
        shoulder: [x, y, z],
      } of m.body.arms) {
        const t = Math.hypot(p.x - x, p.y - y, p.z - z)
        if (t < limit) {
          caps.set(i, {
            p,
            neighbors: [],
            gain: 0.74 * (1 - T.MathUtils.smoothstep(t, flex ? 0.093 : 0.071, limit)),
          })
          break
        }
      }
    }
    for (let i = 0; i < index.length; i += 3)
      for (let j = 0; j < 3; j++) {
        const cap = caps.get(index[i + j])
        if (cap) cap.neighbors.push(vertices[base + index[i + ((j + 1) % 3)]].p)
      }
    for (let pass = 0; pass < (flex ? 6 : 3); pass++) {
      for (const cap of caps.values()) {
        const sum = new T.Vector3()
        for (const n of cap.neighbors) sum.add(n)
        cap.average = sum.divideScalar(cap.neighbors.length || 1)
      }
      for (const { p, average, gain, neighbors } of caps.values())
        if (neighbors.length) p.lerp(average, gain)
    }
  }
  for (let i = 0; i < size; i++) {
    const { p, c, b } = vertices[i + base]
    if (m.body?.pose === 'bend' && (b[0][0] === 1 || b[0][0] === 19 || b[0][0] === 22)) {
      // On the inside of the bend the short arc lies almost horizontal.
      // Assign its blend by height so a moving thigh cannot double it back.
      const h = p.y - m.body.pelvis
      if (p.z > -0.036 && h > -0.237 && h < 0.04) {
        const thigh = p.x < 0 ? 19 : 22
        const f = T.MathUtils.smoothstep(p.z, -0.036, 0.059)
        const weight =
          (1 - T.MathUtils.smoothstep(h, -0.227, 0.009)) * T.MathUtils.smoothstep(Math.abs(p.x), 0, 0.064)
        const prev = b[0][0] === thigh ? b[0][1] : b[1]?.[0] === thigh ? b[1][1] : 0
        const amount = prev + f * (weight - prev)
        b[0] = amount > 0.5 ? [thigh, amount] : [1, 1 - amount]
        b[1] = amount > 0.5 ? [1, 1 - amount] : [thigh, amount]
      }
    }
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

// Add one station between consecutive rows of the joined skin. Keep a
// single index on both sides of each shoulder, elbow and folded hip.
export function refine(g, seat, soften) {
  const edges = new Map(),
    { position, color } = g.attributes,
    p = Array.from(position.array),
    c = Array.from(color.array),
    triangles = [],
    src = g.index.array
  function middle(i, j) {
    const key = Math.min(i, j) * position.count + Math.max(i, j)
    if (edges.has(key)) return edges.get(key)
    const n = p.length / 3
    for (let a = 0; a < 3; a++) {
      p.push(0.5 * (p[3 * i + a] + p[3 * j + a]))
      c.push(0.5 * (c[3 * i + a] + c[3 * j + a]))
    }
    edges.set(key, n)
    return n
  }
  for (let i = 0; i < src.length; i += 3) {
    const a = src[i],
      b = src[i + 1],
      d = src[i + 2]
    const ab = middle(a, b),
      bd = middle(b, d),
      da = middle(d, a)
    triangles.push(a, ab, da, ab, b, bd, da, bd, d, ab, bd, da)
  }
  const sum = new Float32Array(p.length),
    count = new Uint8Array(p.length / 3)
  for (const i of triangles) count[i]++
  seat?.(p, count)
  // Relax the abrupt changes of direction in the socket and hip. The
  // open rings at wrists, ankles and neck stay on their original anchors.
  for (let pass = 0; pass < (soften ? 12 : 3); pass++) {
    sum.fill(0)
    for (let k = 0; k < triangles.length; k++) {
      const i = triangles[k] * 3,
        j = triangles[k % 3 === 2 ? k - 2 : k + 1] * 3
      sum[i] += p[j]
      sum[i + 1] += p[j + 1]
      sum[i + 2] += p[j + 2]
    }
    for (let i = 0; i < count.length; i++) {
      if (count[i] < 4) continue
      const gain = pass < 3 ? 0.62 : soften(p[i * 3 + 1])
      if (!gain) continue
      for (let j = 3 * i; j < 3 * i + 3; j++) p[j] += gain * (sum[j] / count[i] - p[j])
    }
  }
  // Each sitter reprojects the paint and binds the finished surface.
  g.deleteAttribute('art')
  g.deleteAttribute('joints')
  g.boundingBox = g.boundingSphere = null
  g.setIndex(triangles)
  g.setAttribute('position', new T.Float32BufferAttribute(p, 3))
  g.setAttribute('color', new T.Float32BufferAttribute(c, 3))
  g.setAttribute('wind', new T.BufferAttribute(new Float32Array(count.length), 1))
  g.computeVertexNormals()
}
