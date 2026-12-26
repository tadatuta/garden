import { readLevels } from '../src/world/reductions.js'
import { gzipSync, gunzipSync } from 'node:zlib'
import { readFile, writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

// Share the traversal between the geometry tests and optional cache refresh.
// The old file stays intact if a placement, motion or index check fails.
export async function levelCache(cpu, reuse = true) {
  const file = 'public/world/' + (cpu ? 'lite' : 'full') + '.idx'
  // Optional incremental build. Only keep keys that were used this run,
  // in traversal order, so obsolete sculptures disappear from both files.
  const previous = reuse ? readLevels(gunzipSync(await readFile(file))) : new Map()
  const levels = new Map()
  const cache = {
    get(key) {
      const value = levels.get(key) ?? previous.get(key)
      if (value) levels.set(key, value)
      return value
    },
    set(key, value) {
      levels.set(key, value)
    },
  }

  return {
    cache,
    async save() {
      const arrays = []
      function pack(value) {
        while (value >= 128) {
          arrays.push((value & 127) | 128)
          value >>>= 7
        }
        arrays.push(value)
      }
      pack(1)
      for (const [key, indices] of levels) {
        const chars = new TextEncoder().encode(key)
        pack(chars.length)
        arrays.push(...chars)
        pack(indices.length)
        let prev = 0
        for (const index of indices) {
          const d = index - prev
          pack(((d << 1) ^ (d >> 31)) >>> 0)
          prev = index
        }
      }
      const packed = gzipSync(Uint8Array.from(arrays), { level: 6 })
      const decoded = readLevels(gunzipSync(packed))
      assert.equal(levels.size, decoded.size)
      for (const [key, list] of levels) {
        const result = decoded.get(key)
        assert.equal(result.length, list.length)
        assert.ok(
          result.every((x, i) => x === list[i]),
          key
        )
      }
      await writeFile(file, packed)
      console.log(file, levels.size, packed.length)
    },
  }
}
