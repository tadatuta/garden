// The artist's section rings are temporary controls. The rendered surface
// has the vertex order, adjacency and nail caps of the cut source patches.
import { BufferAttribute } from 'three'
import { hands } from './nativeHandData.js'

const decode = (text) => new Uint16Array(Uint8Array.from(atob(text), (c) => c.charCodeAt(0)).buffer)
const donors = hands.map(({ charts }) =>
  charts.map(([rim, uv, faces, relief]) => ({
    rim,
    uv: decode(uv),
    faces: decode(faces),
    relief: relief && Int8Array.from(atob(relief), (c) => c.charCodeAt(0)),
  }))
)

function patch(form, index) {
  return donors[Number(form.hero)][index]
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
    nativeHand: {
      family: form.family,
      hero: form.hero,
      feminine: form.feminine,
      index,
      rim,
      sides,
      side,
    },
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
