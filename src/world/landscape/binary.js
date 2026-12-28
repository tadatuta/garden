import { BufferGeometry, BufferAttribute } from 'three'

// The drawing order, normals and wind weights are kept bit-for-bit. The
// header records each mesh's attribute order and width of its indices.
// All views in a section share one decompressed buffer, including in WebGL.
export const channels = { position: 3, normal: 3, color: 3, wind: 1 }
export const aligned = (n) => Math.ceil(n / 4) * 4

export function decodeLandscape(bytes) {
  const { buffer, byteOffset, byteLength } = bytes
  const n = new DataView(buffer, byteOffset, byteLength).getUint32(0, true)
  if (!n || n > 16384 || n + 4 > byteLength) throw Error('Invalid landscape header')
  const rows = JSON.parse(new TextDecoder().decode(bytes.subarray(4, 4 + n)))
  if (!Array.isArray(rows) || !rows.length || rows.length > 64)
    throw Error('Invalid landscape mesh count')
  let at = aligned(n + 4)
  function take(Type, count, width) {
    const length = count * width
    if (at + length * Type.BYTES_PER_ELEMENT > byteLength) throw Error('Short landscape section')
    const array = new Type(buffer, byteOffset + at, length)
    at += aligned(array.byteLength)
    return new BufferAttribute(array, width)
  }
  const result = rows.map(([name, vertices, indices, size, names]) => {
    if (
      typeof name !== 'string' ||
      !Number.isSafeInteger(vertices) ||
      vertices <= 0 ||
      !Number.isSafeInteger(indices) ||
      indices <= 0 ||
      indices % 3 ||
      ![2, 4].includes(size) ||
      !Array.isArray(names) ||
      names.length !== 4 ||
      new Set(names).size !== 4
    )
      throw Error('Invalid landscape mesh')
    const geometry = new BufferGeometry()
    for (const key of names) {
      if (!Object.hasOwn(channels, key)) throw Error('Invalid landscape attribute')
      geometry.setAttribute(key, take(Float32Array, vertices, channels[key]))
    }
    geometry.setIndex(take(size === 4 ? Uint32Array : Uint16Array, indices, 1))
    for (const i of geometry.index.array) if (i >= vertices) throw Error('Invalid landscape triangle')
    return { name, geometry }
  })
  if (at !== byteLength) throw Error('Trailing landscape bytes')
  return result
}
