import { decodeLandscape } from './binary.js'

export async function loadBaked(cpu) {
  const result = new Map()
  if (!globalThis.DecompressionStream || !globalThis.crypto?.subtle) return result
  const folder = './world/geometry/'
  const options = { signal: AbortSignal.timeout(15000) }
  let manifest
  try {
    const response = await fetch(folder + (cpu ? 'lite' : 'full') + '.json', options)
    if (!response.ok) return result
    manifest = await response.json()
  } catch {
    return result
  }
  for (const key of ['mountains', 'trees', 'flowers', 'grassland']) {
    try {
      if (!manifest?.[key]) continue
      const { sha, size } = manifest[key]
      if (
        !/^[0-9a-f]{64}$/.test(sha) ||
        !Number.isSafeInteger(size) ||
        size <= 0 ||
        size > 128 * 1024 * 1024
      )
        continue
      const response = await fetch(folder + sha + '.bin', options)
      if (!response.ok) continue
      const data = await response.arrayBuffer()
      const hash = await crypto.subtle.digest('SHA-256', data)
      if ([...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, '0')).join('') !== sha) continue
      const stream = new Response(data).body.pipeThrough(new DecompressionStream('gzip'))
      const bytes = new Uint8Array(size)
      let at = 0
      const reader = stream.getReader()
      for (;;) {
        const { value, done } = await reader.read()
        if (done) break
        if (at + value.length > size) {
          await reader.cancel()
          at = -1
          break
        }
        bytes.set(value, at)
        at += value.length
      }
      if (at === size) result.set(key, decodeLandscape(bytes))
    } catch {
      /* Procedural fallback is per section. */
    }
  }
  return result
}
