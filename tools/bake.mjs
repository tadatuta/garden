import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { sceneRandom } from '../src/world/identity.js'
import { land, landscape } from '../src/world/land.js'
import { cachePath, pack, readBaked, saveSection, versions } from './lib/baked.mjs'

const cpu = !process.argv.includes('--full')
const verify = process.argv.includes('--verify')
const rebuild = process.argv.includes('--force')
const profile = cpu ? 'lite' : 'full'
const keys = Object.keys(landscape)
detail(cpu)

function generate(baked) {
  const captureLandscape = new Map()
  const w = {
    cpu,
    scene: new T.Scene(),
    paint: new T.MeshBasicMaterial(),
    baked,
    captureLandscape,
    r: sceneRandom('land', cpu),
    blocks: [],
    block(...p) {
      this.blocks.push(p)
    },
  }
  land(w)
  const digest = createHash('sha256')
    .update(JSON.stringify([w.blocks, w.trees, w.courses, w.pastures, w.ground.parameters, w.r()]))
    .digest('hex')
  return { captureLandscape, digest }
}

function hashes({ captureLandscape, digest }) {
  const sums = { layout: digest }
  for (const [key, meshes] of captureLandscape)
    sums[key] = createHash('sha256').update(pack(meshes)).digest('hex')
  return sums
}

const versionsAtStart = await versions(cpu)
assert.deepEqual(keys, Object.keys(versionsAtStart))
const hits = rebuild ? new Map() : await readBaked(cpu)
if (hits.size !== keys.length) {
  const generated = generate(hits)
  for (const key of keys) {
    if (hits.has(key)) continue
    const raw = pack(generated.captureLandscape.get(key))
    const bytes = await saveSection(cachePath, versionsAtStart[key], raw)
    console.log(profile, key, 'built', bytes, 'bytes compressed from', raw.length)
  }
}
console.log(profile, 'reused', hits.size, 'of', keys.length)

if (verify) {
  const start = performance.now()
  const expected = generate()
  const t = performance.now()
  const baked = await readBaked(cpu)
  assert.equal(baked.size, keys.length)
  const loaded = performance.now()
  const hydrated = generate(baked)
  const end = performance.now()
  const sums = hashes(expected)
  assert.deepEqual(hashes(hydrated), sums)
  const mixed = new Map(baked)
  mixed.delete('mountains')
  assert.deepEqual(hashes(generate(mixed)), sums)
  const ms = (n) => Math.round(n) + 'ms'
  console.log(
    profile,
    'identical meshes and layout including partial cache. Source',
    ms(t - start),
    'read+decode',
    ms(loaded - t),
    'placement',
    ms(end - loaded),
    'total cached',
    ms(end - t)
  )
}
