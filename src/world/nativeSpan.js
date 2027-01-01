import { BufferAttribute } from 'three'
import { nativeDigit } from './nativeHand.js'
import sources from './nativeSpanData.js'

// These sculptures do not use the common biped. The artist's sweeps
// specify where the skin must pass in twisted poses. The surface itself
// comes from an annular strip of the source avatar, unwrapped offline.
const decode = (s) => new Uint16Array(Uint8Array.from(atob(s), (c) => c.charCodeAt(0)).buffer)
const templates = sources.map((parts) =>
  parts.map(([uv, index, depth]) => ({
    uv: decode(uv),
    index: decode(index),
    depth: Int8Array.from(atob(depth), (c) => c.charCodeAt(0)),
    plans: new Map(),
  }))
)
const wrap = (a) => a - Math.floor(a)
const delta = (a) => a - Math.round(a)

function topology(template, sides, rows, joint, front, coarse) {
  const { uv, index } = template
  const x = [],
    y = [],
    depth = Array.from(template.depth, (v) => (0.037 * v) / 127)
  // Keep a half strip for stitching each aperture to the existing
  // contact ring. The two source seams wrap without split vertices.
  const margin = Math.min(rows / 4, 0.52)
  for (let i = 0; i < uv.length; i += 2) {
    const v = uv[i + 1] / 65535
    const along =
      joint == null ? v : v <= 0.5 ? (v * 2 * joint) / rows : 1 - ((1 - v) * 2 * (rows - joint)) / rows
    x.push(wrap(uv[i] / 65535 + front / (2 * Math.PI)))
    y.push(margin + (rows - 2 * margin) * along)
  }
  // Refine long edges in the chart, before bending it onto the guide.
  // Always split the longest edge first, with one midpoint shared by
  // both incident triangles, including the angular seam.
  const midpoints = new Map(),
    triangles = []
  const length = (i, j) => Math.max(Math.abs(delta(x[i] - x[j])) * sides, Math.abs(y[i] - y[j]))
  const limit = coarse ? 1.84 : 1.09
  function refine(a, b, c) {
    const ab = length(a, b),
      bc = length(b, c),
      ca = length(c, a)
    if (Math.max(ab, bc, ca) <= limit) {
      triangles.push(a, b, c)
      return
    }
    if (bc > ab && bc >= ca) [a, b, c] = [b, c, a]
    else if (ca > ab && ca > bc) [a, b, c] = [c, a, b]
    const key = Math.max(a, b) * 65536 + Math.min(a, b)
    let m = midpoints.get(key)
    if (m === undefined) {
      m = x.length
      midpoints.set(key, m)
      x.push(wrap(x[a] + delta(x[b] - x[a]) * 0.5))
      y.push((y[a] + y[b]) * 0.5)
      depth.push((depth[a] + depth[b]) * 0.5)
    }
    refine(a, m, c)
    refine(m, b, c)
  }
  for (let i = 0; i < index.length; i += 3) refine(index[i], index[i + 1], index[i + 2])
  // Zipper the two cut rims onto the fixed end rings. Circumference
  // counts generally differ, even on the same arm at different resolution.
  const inner = x.length
  for (const top of [false, true]) {
    const rim = []
    for (let i = 0; i < inner; i++)
      if (Math.abs(y[i] - (top ? rows - margin : margin)) < 1e-6) rim.push(i)
    rim.sort((i, j) => x[i] - x[j])
    const first = x.length
    for (let i = 0; i < sides; i++) {
      x.push(i / sides)
      y.push(top ? rows : 0)
    }
    const n = rim.length
    let i = 0,
      j = x[rim[n - 1]] - 1 > -x[rim[0]] ? -1 : 0
    const end = j + n
    const face = (a, b, c) => (top ? triangles.push(a, c, b) : triangles.push(a, b, c))
    while (i < sides || j < end) {
      const a = first + (i % sides),
        b = rim[(j + n) % n]
      const nx = x[rim[(j + 1) % n]] + Math.floor((j + 1) / n)
      if (j === end || (i < sides && (i + 1) / sides < nx)) {
        face(a, first + ((i + 1) % sides), b)
        i++
      } else {
        face(a, rim[(j + 1) % n], b)
        j++
      }
    }
  }
  const samples = x.map((u, i) => {
    const a = u * sides,
      b = y[i],
      column = Math.floor(a),
      row = Math.min(rows - 1, Math.floor(b))
    const s = a - column,
      t = b - row
    const left = row * sides + column,
      right = row * sides + ((column + 1) % sides)
    return s + t <= 1
      ? [left, right, left + sides, 1 - s - t, s, t, depth[i]]
      : [right + sides, left + sides, right, s + t - 1, 1 - s, 1 - t, depth[i]]
  })
  return { inner, samples, triangles }
}

// The first six part numbers also index the pigment fields in cast.js.
// 7–10 are single segments for rigs with a separate elbow or knee.
const strip = (model, part) =>
  templates[Number(!!model.hero)][part >= 7 ? part - 2 : part === 5 ? 4 : part >> 1]

export function spanPlan(model, part, sides, rows, joint = null, front = 0, coarse = false) {
  const template = strip(model, part)
  const key = [sides, rows, joint, front, coarse].join('/')
  if (!template.plans.has(key))
    template.plans.set(key, topology(template, sides, rows, joint, front, coarse))
  return template.plans.get(key)
}

// Walk adjacent faces from the proximal rim. This keeps triangles
// from one continuous leg and sole together when toe and nail meshes
// are appended. The original SOMA indices interleave remote regions.
function joinedFaces(faces, n) {
  const head = new Int32Array(n).fill(-1)
  const next = new Int32Array(faces.length)
  for (let i = 0; i < faces.length; i++) {
    next[i] = head[faces[i]]
    head[faces[i]] = i
  }
  const seen = new Uint8Array(faces.length / 3)
  const queue = [0],
    out = []
  seen[0] = 1
  for (let k = 0; k < queue.length; k++) {
    for (let j = 0; j < 3; j++) {
      const v = faces[queue[k] * 3 + j]
      out.push(v)
      for (let i = head[v]; i >= 0; i = next[i]) {
        const tri = Math.floor(i / 3)
        if (!seen[tri]) {
          seen[tri] = 1
          queue.push(tri)
        }
      }
      head[v] = -1
    }
  }
  if (out.length !== faces.length) throw new Error('Disconnected limb')
  return out
}

// A continuous wrist or ankle is a single ring of shared indices. Both
// donor strips meet there and carry identical colour and bone weights.
function connect(a, b, offset, n) {
  const seam = a.inner + b.inner,
    inner = seam + n
  const samples = a.samples.slice(0, a.inner)
  for (let i = 0; i < b.inner; i++) {
    const [x, y, z, u, v, w, depth] = b.samples[i]
    samples.push([offset + x, offset + y, offset + z, u, v, w, depth])
  }
  for (let i = 0; i < n; i++) samples.push([offset + i, offset + i, offset + i, 1, 0, 0, 0])
  const triangles = a.triangles.map((i) =>
    i < a.inner ? i : i < a.inner + n ? inner + i - a.inner : seam + i - a.inner - n
  )
  for (const i of b.triangles) triangles.push(i < b.inner + n ? i + a.inner : i - b.inner + inner)
  return { samples, inner, triangles: joinedFaces(triangles, inner + 2 * n) }
}

// Keep at most two influences, as in skinCage. Joint numbers themselves
// are discrete labels and must never be interpolated across a crease.
function blendBones(attr, out, i, ids, weights) {
  const gains = new Map()
  const add = (id, w) => gains.set(id, (gains.get(id) ?? 0) + w)
  for (let j = 0; j < 3; j++) {
    const k = ids[j],
      t = attr.getZ(k) / 255
    add(attr.getX(k), weights[j] * (1 - t))
    add(attr.getY(k), weights[j] * t)
  }
  const [[a, w], [b, r] = [a, 0]] = [...gains].sort((a, b) => b[1] - a[1])
  out.setXYZ(i, a, b, Math.round((255 * r) / (w + r)))
}

// The cut carries its own relief, measured against its local ellipse.
// Retain the ulna, shin and back ridges in the bent frame. The station's
// centre is blended with the same weights as the contact guide, so even
// an oblique or folded joint has no displacement along the limb.
export function spanPositions(
  attr,
  plan,
  sides,
  first,
  stride = sides,
  out = new Float32Array(plan.inner * 3)
) {
  const rows = attr.count / stride - first
  const centres = new Float64Array(rows * 3)
  for (let row = 0; row < centres.length / 3; row++) {
    for (let j = 0; j < sides; j++) {
      const k = ((first + row) * stride + j) * 3
      for (let c = 0; c < 3; c++) centres[3 * row + c] += attr.array[k + c] / sides
    }
  }
  out.fill(0, 0, plan.inner * 3)
  for (let i = 0; i < plan.inner; i++) {
    const sample = plan.samples[i]
    for (let k = 0; k < 3; k++) {
      const row = Math.floor(sample[k] / sides)
      const from = ((first + row) * stride + (sample[k] % sides)) * 3
      for (let c = 0; c < 3; c++) {
        const p = attr.array[from + c]
        out[i * 3 + c] += sample[k + 3] * (p + (p - centres[3 * row + c]) * sample[6])
      }
    }
  }
  return out
}

export function nativeSpan(
  g,
  model,
  part,
  sides,
  first = 0,
  last = g.attributes.position.count / sides - 1,
  joint = null,
  front = 0
) {
  const plane = g.type === 'PlaneGeometry'
  const stride = plane ? sides + 1 : sides
  const length = g.attributes.position.count / stride
  if (!Number.isInteger(length) || last >= length || first >= last)
    throw new Error('Invalid native skin guide')
  if (joint != null && (joint <= first || joint >= last)) joint = null
  let plan = spanPlan(model, part, sides, last - first, joint == null ? null : joint - first, front)
  let sourceTriangles = strip(model, part).index.length / 3
  if (last < length - 1 && (part === 0 || part === 2 || part === 10)) {
    const distal = part === 0 ? 5 : 6
    const next = spanPlan(model, distal, sides, length - 1 - last)
    plan = connect(plan, next, (last - first) * sides, sides)
    sourceTriangles += strip(model, distal).index.length / 3
    last = length - 1
  }
  const { samples, triangles, inner } = plan
  // Reuse the exact authored end rings. Extra rows, for instance a
  // connected palm or a foot beyond an ankle, are retained at the seam.
  const count = inner + (first + 1 + length - last) * sides
  const from = (i) => (Math.floor(i / sides) + first) * stride + (i % sides)
  const target = (i) => (i < inner ? i : i + first * sides)
  const end = (row, col) => inner + (row <= first ? row : first + 1 + row - last) * sides + (col % sides)
  const faces = triangles.map(target)
  for (let j = 0; j < length - 1; j++)
    if (j < first || j >= last)
      for (let k = 0; k < sides; k++) {
        const a = end(j, k),
          b = end(j, k + 1),
          c = end(j + 1, k),
          d = end(j + 1, k + 1)
        faces.push(a, b, c, b, d, c)
      }
  if (plane) faces.reverse()
  for (const [name, attr] of Object.entries(g.attributes)) {
    const size = attr.itemSize
    const out = new BufferAttribute(new attr.array.constructor(count * size), size, attr.normalized)
    if (name === 'position') spanPositions(attr, plan, sides, first, stride, out.array)
    else
      for (let i = 0; i < inner; i++) {
        const [a, b, c, u, v, w] = samples[i]
        const p = from(a),
          q = from(b),
          r = from(c)
        if (name === 'joints') {
          blendBones(attr, out, i, [p, q, r], [u, v, w])
          continue
        }
        for (let k = 0; k < size; k++)
          out.array[i * size + k] =
            u * attr.array[p * size + k] + v * attr.array[q * size + k] + w * attr.array[r * size + k]
      }
    for (let j = 0; j < length; j++)
      if (j <= first || j >= last)
        out.array.set(
          attr.array.subarray(j * stride * size, (j * stride + sides) * size),
          end(j, 0) * size
        )
    g.setAttribute(name, out)
  }
  g.setIndex(faces)
  g.computeVertexNormals()
  g.boundingBox = g.boundingSphere = null
  g.userData.nativeSpan = { family: model.family, part, sourceTriangles }
  return g
}

// Many custom rigs bind each station by its row number. Resolve the
// source mesh after all those rig and pigment attributes are present.
export function deferSpan(g, model, part, sides, first, last, joint, front) {
  g.skinGuide = { model, part, joint, front }
  g.finishSkin = () => {
    delete g.finishSkin
    return nativeSpan(g, model, part, sides, first, last, joint, front)
  }
  return g
}

// A cage with sockets is resolved in anatomy.section, before Loop
// subdivision. Keep the complete row grid only around the sockets.
export function nativeTrunk(g, model) {
  g.skinGuide = { model, part: 4 }
  return g
}

export function cageSpan(source, limbs, g, n, start, end, cuts) {
  if (!source.skinGuide) return
  let low = start,
    high = end,
    prev = start
  // The prone gambler has hip sockets as well as shoulder sockets,
  // while the ankle opens onto the middle of the foot. Use the longest
  // uninterrupted band of skin, without touching any socket boundary.
  if (cuts.length) {
    high = low
    for (const [, y, , h] of [...cuts, [0, end, 0, 0]].sort((a, b) => a[1] - b[1])) {
      if (y - prev > high - low) [low, high] = [prev, y]
      prev = Math.max(prev, y + h)
    }
  }
  if (high <= low) return
  const limb = limbs.find((p) => p.g === g)
  const { part, joint, front } = g.skinGuide ?? { part: limb ? (limb.curve ? 2 : 0) : 6 }
  const hinge = joint > low && joint < high ? joint - low : null
  return { low, high, plan: spanPlan(source.skinGuide.model, part, n, high - low, hinge, front, true) }
}

// Tapered strokes use Three's tube winding and repeat the first vertex at
// the end of every row. Match sweep's clockwise welded rings at the guide.
function weldTube(g) {
  const { tubularSegments: rows, radialSegments: sides } = g.parameters
  for (const [name, a] of Object.entries(g.attributes)) {
    const size = a.itemSize
    const data = new a.array.constructor(size * sides * (rows + 1))
    for (let row = 0; row <= rows; row++)
      for (let col = 0; col < sides; col++) {
        const from = (row * (sides + 1) + sides - col) * size
        data.set(a.array.subarray(from, from + size), (row * sides + col) * size)
      }
    g.setAttribute(name, new BufferAttribute(data, size, a.normalized))
  }
  return sides
}
export function tubeDigit(g, model, index) {
  return nativeDigit(g, model, weldTube(g), index)
}
export function tubeSpan(g, model, part, hinge = null) {
  const sides = weldTube(g)
  return nativeSpan(g, model, part, sides, 0, undefined, hinge)
}
export function tubeFoot(g, model) {
  return tubeSpan(g, model, 6)
}

// For displacements driven by a moving grip, sample the station's
// influence along with the surface. The render mesh has no row stride.
export function movingArm(g, model, sides, influence, joint = null) {
  const weights = new Float32Array(g.attributes.position.count)
  for (let i = 0; i < weights.length; i++) weights[i] = influence(Math.floor(i / sides))
  g.setAttribute('grip', new BufferAttribute(weights, 1))
  nativeSpan(g, model, 0, sides, 0, undefined, joint)
  const blend = g.attributes.grip.array
  g.deleteAttribute('grip')
  return blend
}
