import { BufferAttribute, StaticDrawUsage } from 'three'

// The desktop levels only change the index buffer. That still allocates and
// uploads EVERY vertex in the scene, even in the most distant shadow pass.
// On phones keep only vertices addressed by at least one selected level.
// The same remap must apply to every channel, including joint numbers.
export function compact(g, lists) {
  if (g.groups.length || Object.keys(g.morphAttributes).length) return null
  const n = g.attributes.position.count
  for (const a of Object.values(g.attributes)) {
    // CPU animation retains pointers and original vertex offsets.
    if (
      a.count !== n ||
      a.usage !== StaticDrawUsage ||
      a.isInterleavedBufferAttribute ||
      a.isInstancedBufferAttribute
    )
      return null
  }
  const remap = new Uint32Array(n)
  const survivors = new Uint32Array(n)
  let size = 0
  for (const list of new Set(lists)) {
    for (let i = 0; i < list.length; i++) {
      const id = list[i]
      if (id >= n) throw new RangeError('Invalid vertex in level of detail')
      if (!remap[id]) {
        survivors[size] = id
        remap[id] = ++size
      }
    }
  }
  if (!size) return null
  for (const [name, a] of Object.entries(g.attributes)) {
    const src = a.array
    const width = a.itemSize
    const normal = name === 'normal' && src instanceof Float32Array
    const half =
      typeof Float16Array !== 'undefined' &&
      (name === 'color' || name === 'art' || name === 'wind') &&
      src instanceof Float32Array
    // Positions retain full precision. Keep the highlight range above
    // 1.0 and the signed ink flags. Only unit normals use signed bytes.
    const ArrayType = normal ? Int8Array : half ? Float16Array : src.constructor
    const data = new ArrayType(size * width)
    const dst = new BufferAttribute(data, width, normal || a.normalized)
    let out = 0
    for (let i = 0; i < size; i++) {
      const start = survivors[i] * width
      for (let j = 0; j < width; j++) {
        const v = src[start + j]
        data[out++] = normal ? Math.round(Math.min(1, Math.max(-1, v)) * 127) : v
      }
    }
    g.setAttribute(name, dst)
  }
  const packed = new Map()
  return lists.map((ids) => {
    if (!packed.has(ids)) {
      const result = size > 65535 ? new Uint32Array(ids.length) : new Uint16Array(ids.length)
      for (let i = 0; i < ids.length; i++) result[i] = remap[ids[i]] - 1
      packed.set(ids, result)
    }
    return packed.get(ids)
  })
}
