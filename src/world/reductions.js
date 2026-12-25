// Delta-coded index lists, never vertex data. Cache misses use the same
// Meshoptimizer path as fresh builds. Quantise sample coordinates for
// round-off differences between JS engines.
export function keyFor(g, s, ratio, error) {
  const p = g.attributes.position.array
  let shape = 0
  for (let j = 0; j < 60; j++) {
    const sample = Math.round(p[Math.floor(((p.length - 1) * j) / 59)] * 100)
    shape = (Math.imul(shape, 31) + sample) | 0
  }
  return [p.length, g.index.count, shape, Math.round(s * 1000), ratio, error].join('/')
}

export function readLevels(bytes) {
  let i = 0
  const next = () => {
    let value = 0
    for (let shift = 0; shift < 35 && i < bytes.length; shift += 7) {
      const b = bytes[i++]
      value |= (b & 127) << shift
      if (b < 128) return value >>> 0
    }
    throw Error('Invalid geometry data')
  }
  if (next() !== 1) throw Error('Unknown index version')
  const table = new Map(),
    utf8 = new TextDecoder()
  while (i < bytes.length) {
    const size = next(),
      key = utf8.decode(bytes.subarray(i, i + size))
    i += size
    const length = next(),
      n = Number(key.split('/')[0]) / 3
    if (length % 3 || length > bytes.length - i || !(n > 0)) throw Error('Invalid index list')
    const index = n > 65535 ? new Uint32Array(length) : new Uint16Array(length)
    let last = 0
    for (let j = 0; j < length; j++) {
      const b = next()
      last += (b >>> 1) ^ -(b & 1)
      if (last < 0 || last >= n) throw Error('Index out of bounds')
      index[j] = last
    }
    table.set(key, index)
  }
  return table
}
export async function loadLevels(cpu) {
  if (typeof DecompressionStream === 'undefined') return
  try {
    const response = await fetch('./world/' + (cpu ? 'lite' : 'full') + '.idx')
    if (!response.ok) return
    const data = response.body.pipeThrough(new DecompressionStream('gzip'))
    return readLevels(new Uint8Array(await new Response(data).arrayBuffer()))
  } catch {
    return undefined
  }
}
