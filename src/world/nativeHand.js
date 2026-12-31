// The artist's section rings are temporary controls. The rendered surface
// has the vertex order, adjacency and nail caps of the cut source patches.
import { BufferAttribute } from 'three'
import { hands } from './nativeHandData.js'

const decode = (text) => new Uint16Array(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer)
const donors = hands.map((parts) =>
  parts.map(([rim, uv, faces, relief]) => ({
    rim,
    uv: decode(uv),
    faces: decode(faces),
    relief: relief && Int8Array.from(atob(relief), (c) => c.charCodeAt(0)),
  }))
)

function patch(form, index) {
  return donors[(form.family === 'HumanForge' ? 0 : 2) + Number(form.feminine)][index]
}

// Use the source vertex's longitudinal coordinate when the knuckles
// lift but the finger pads stay pinned to an object.
export function nativeDigitT(g, i, index) {
  const hand = g.userData.nativeHand
  if (!hand) return i / (g.attributes.position.count - 1)
  return patch(hand, index ?? hand.index).uv[2 * i] / 65535
}

function replacement(g, form, sides, index, stations, side, start = 0, pad = false) {
  const { rim, uv, faces, relief } = patch(form, index)
  const stride = sides + Number(pad)
  const rows = g.attributes.position.count / stride
  if (!Number.isInteger(rows) || rows < 2) throw new Error('Incomplete hand control section')
  const count = uv.length / 2
  // Transfer the signed residual of each original vertex relative to
  // its local ellipse. The silhouette is pinned at cuffs and tips.
  const centres = new Float32Array(3 * rows)
  const p = g.attributes.position.array
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < sides; i++)
      for (let k = 0; k < 3; k++) centres[3 * j + k] += p[3 * (j * stride + i) + k] / sides
  const data = Object.entries(g.attributes)
    .filter(([name]) => name !== 'normal')
    .map(([name, a]) => ({
      name,
      source: a.array,
      size: a.itemSize,
      target: new a.array.constructor(count * a.itemSize),
      normalized: a.normalized,
    }))
  for (let i = 0; i < count; i++) {
    const alongSection = uv[2 * i] / 65535
    const t = pad ? 0.016 + 0.968 * alongSection : alongSection
    let row = Math.min(rows - 2, Math.floor(start + t * (rows - 1 - start)))
    let along = start + t * (rows - 1 - start) - row
    if (stations) {
      row = 0
      while (row < rows - 2 && t > stations[row + 1]) row++
      along = (t - stations[row]) / (stations[row + 1] - stations[row])
    }
    const angle = ((((pad ? -side : side) * uv[2 * i + 1]) / 65535 + 1) % 1) * sides
    const col = Math.floor(angle)
    const mix = angle - col
    const a = row * stride + col
    const b = row * stride + ((col + 1) % sides)
    for (const { source, size, target, name } of data) {
      for (let k = 0; k < size; k++) {
        if (name === 'joints' && k < 2) {
          target[i * size + k] = source[(a + (along > 0.5 ? stride : 0)) * size + k]
          continue
        }
        const low = source[a * size + k] * (1 - mix) + source[b * size + k] * mix
        const high = source[(a + stride) * size + k] * (1 - mix) + source[(b + stride) * size + k] * mix
        let value = low * (1 - along) + high * along
        if (name === 'position') {
          const c = centres[3 * row + k] * (1 - along) + centres[3 * (row + 1) + k] * along
          value += ((value - c) * relief[i] * (index === 5 ? 0.037 : 0.066)) / 127
        }
        target[i * size + k] = value
      }
    }
  }
  const triangles = faces.slice()
  if (side < 0) {
    for (let i = 0; i < triangles.length; i += 3) {
      const b = triangles[i + 1]
      triangles[i + 1] = triangles[i + 2]
      triangles[i + 2] = b
    }
  }
  for (const { name, size, target, normalized } of data)
    g.setAttribute(name, new BufferAttribute(target, size, normalized))
  g.setIndex(new BufferAttribute(triangles, 1))
  g.deleteAttribute('normal')
  g.computeVertexNormals()
  g.boundingSphere = g.boundingBox = null
  g.userData = {
    ...g.userData,
    nativeHand: { family: form.family, feminine: form.feminine, index, rim, sides, side },
  }
  return g
}

export function nativeDigit(g, form, sides, index, stations) {
  return replacement(g, form, sides, index, stations, 1)
}
export function nativePalm(g, form, sides, side = 1, start = 0) {
  return replacement(g, form, sides, 5, null, side, start)
}

// SphereGeometry duplicates the seam, with opposite winding at the
// first station. Preserve its orientation and keep both poles finite.
export function nativePad(g, form) {
  const count = g.attributes.position.count
  let sides = 4
  while ((sides + 1) * (Math.max(4, Math.floor(sides * 0.69)) + 1) < count) sides++
  return replacement(g, form, sides, 5, null, 1, 0, true)
}

// Preserve the complete HumanForge wrist and webbing in the Creation.
// The Creator's two gestures each have their own oriented guide rings.
// Adam and Eve use the same orientation for the two mirrored palms.
export function nativeJoined(
  vertices,
  pigment,
  flex,
  palm,
  angles,
  guides,
  raised,
  side = 0,
  feminine = false
) {
  const donor = donors[Number(feminine)]
  const {
    rim: [wrist, base, ...lengths],
    uv,
    faces,
  } = donor[6]
  const count = base + lengths.reduce((a, b) => a + b)
  const points = new Float32Array(3 * count)
  const colors = new Float32Array(3 * count)
  const bends = new Float32Array(count)
  const relax = new Float32Array(count)
  const tau = 2 * Math.PI

  function interpolate(i, a, b, t, w) {
    for (let k = 0; k < 3; k++) {
      points[3 * i + k] += w * ((1 - t) * vertices[3 * a + k] + t * vertices[3 * b + k])
      colors[3 * i + k] += w * ((1 - t) * pigment[3 * a + k] + t * pigment[3 * b + k])
    }
    bends[i] += w * ((1 - t) * flex[a] + t * flex[b])
  }

  const rings = palm.map((row) =>
    row
      .map((id, j) => [id, angles[j] / tau])
      .filter(([id]) => id >= 0)
      .sort((a, b) => a[1] - b[1])
  )
  for (let i = 0; i < base; i++) {
    const y = (uv[2 * i] / 65535) * (rings.length - 1)
    const j = Math.min(Math.floor(y), rings.length - 2)
    for (let k = j; k <= j + 1; k++) {
      const row = rings[k]
      const a =
        ((((side || 1) * uv[2 * i + 1]) / 65535 + (raised ? 0.5 : 0) - row[0][1] + 2) % 1) + row[0][1]
      let r = 0
      while (r + 1 < row.length && a >= row[r + 1][1]) r++
      const [lo, u] = row[r],
        [hi, v] = row[(r + 1) % row.length]
      interpolate(i, lo, hi, (a - u) / ((v <= u ? 1 : 0) + v - u), 1 - Math.abs(y - k))
    }
    relax[i] = i < wrist ? 0 : 0.38
  }
  let start = base
  for (let d = 0; d < 5; d++) {
    const row = guides[d === 0 ? 4 : raised ? 4 - d : d - 1]
    const n = row[0].length
    const info = donor[d].uv
    for (let v = 0; v < lengths[d]; v++) {
      const t = info[2 * v] / 65535
      const y = t * (row.length - 1)
      const j = Math.min(Math.floor(y), row.length - 2)
      const phi = info[2 * v + 1] / 65535
      const a = side
        ? ((side * (phi + (d === 0 ? 0.48 : 0)) + 2) % 1) * n
        : ((phi + 0.125 + (d === 0 ? (raised ? 0.25 : 0.56) : 0)) % 1) * n
      const r = Math.floor(a)
      for (let k = j; k <= j + 1; k++)
        interpolate(start + v, row[k][r], row[k][(r + 1) % n], a - r, 1 - Math.abs(y - k))
      for (let k = 0; k < 3; k++) {
        const mid = (rj) =>
          0.5 * (vertices[3 * row[rj][r] + k] + vertices[3 * row[rj][(r + Math.floor(n / 2)) % n] + k])
        const center = mid(j) * (1 - y + j) + mid(j + 1) * (y - j)
        const at = 3 * (start + v) + k
        points[at] += ((points[at] - center) * donor[d].relief[v] * 0.042) / 127
      }
      if (side) {
        const web = d === 0 ? (feminine ? 0.42 : 0.33) : 0.58
        relax[start + v] = t < 0.25 ? web : t < 0.82 ? 0.16 : !feminine && d === 0 ? 0.12 : 0
      } else {
        const joint = raised && d === 4 ? 0.46 : d > 2 ? 0.35 : 0.11
        relax[start + v] = t > 0.9 ? 0 : t < 0.15 ? 0.65 : joint
      }
    }
    start += lengths[d]
  }

  // Relax the webbing and flexion creases most strongly. Keep the wrist
  // and the distal nail caps fixed throughout the transition.
  const sums = new Float32Array(points.length)
  const degree = new Uint16Array(count)
  for (const v of faces) degree[v] += 2
  for (let pass = 0; pass < 15; pass++) {
    sums.fill(0)
    for (let j = 0; j < faces.length; j += 3)
      for (let k = 0; k < 3; k++) {
        const a = faces[j + k],
          b = faces[j + ((k + 1) % 3)],
          c = faces[j + ((k + 2) % 3)]
        if (!relax[a]) continue
        for (let s = 0; s < 3; s++) sums[3 * a + s] += points[3 * b + s] + points[3 * c + s]
      }
    for (let i = wrist; i < count; i++)
      for (let k = 0; k < 3; k++) {
        const v = 3 * i + k
        points[v] += relax[i] * (sums[v] / degree[i] - points[v])
      }
  }
  const tris = faces.slice()
  if (side < 0)
    for (let i = 0; i < tris.length; i += 3) {
      const b = tris[i + 1]
      tris[i + 1] = tris[i + 2]
      tris[i + 2] = b
    }
  return {
    vertices: points,
    pigment: colors,
    flex: bends,
    index: new BufferAttribute(tris, 1),
    digitT: (d, i) => donor[d].uv[2 * i] / 65535,
    wrist,
    base,
    lengths,
  }
}

export function sitterHand(palm, digits, side, feminine) {
  const vertices = [],
    pigment = []
  function rows(g, n) {
    const base = vertices.length / 3
    vertices.push(...g.attributes.position.array)
    pigment.push(...g.attributes.color.array)
    return Array.from({ length: g.attributes.position.count / n }, (_, j) =>
      Array.from({ length: n }, (_, k) => base + j * n + k)
    )
  }
  const rings = rows(palm, 18).slice(feminine ? 2 : 1, 4)
  const theta = rings[0].map((_, j) => (j * Math.PI) / 9)
  const guides = digits.map((g) => rows(g, g.attributes.position.count / 12))
  const mesh = nativeJoined(
    vertices,
    pigment,
    new Float32Array(vertices.length / 3),
    rings,
    theta,
    guides,
    false,
    side,
    feminine
  )
  const count = mesh.vertices.length / 3
  palm.setAttribute('position', new BufferAttribute(mesh.vertices, 3))
  palm.setAttribute('color', new BufferAttribute(mesh.pigment, 3))
  palm.setAttribute('wind', new BufferAttribute(new Float32Array(count), 1))
  palm.setIndex(mesh.index)
  palm.deleteAttribute('normal')
  palm.computeVertexNormals()
  palm.userData.nativeHand = {
    family: 'HumanForge',
    feminine,
    index: 5,
    side,
    sides: 18,
    rim: mesh.wrist,
    base: mesh.base,
    lengths: mesh.lengths,
  }
}
