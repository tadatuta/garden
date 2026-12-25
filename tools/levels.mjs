import { triptych } from '../src/world/index.js'
import { readLevels } from '../src/world/reductions.js'
import { gzipSync, gunzipSync } from 'node:zlib'
import { writeFile } from 'node:fs/promises'
import assert from 'node:assert/strict'

const cpu = process.argv[2] === 'lite'
const levels = new Map()
const world = triptych({ render() {}, setRenderTarget() {} }, cpu, undefined, levels)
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
const file = 'public/world/' + (cpu ? 'lite' : 'full') + '.idx'
await writeFile(file, packed)
console.log(file, levels.size, packed.length)
world.dispose()
