import assert from 'node:assert/strict'
import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { basename, join } from 'node:path'
import * as T from 'three'
import { Forms } from '../src/forms.js'
import { decodeLandscape } from '../src/world/landscape/binary.js'
import { loadBaked } from '../src/world/landscape/load.js'
import { available, pack, readBaked, saveSection, versions } from './lib/baked.mjs'

const dir = await mkdtemp(join(tmpdir(), 'garden-bake-'))
const fetchOriginal = globalThis.fetch
try {
  const keys = await versions(true)
  const forms = new Forms()
  forms.oval([0, 0, 0], [1, 1, 1], 0x112233)
  const mesh = forms.mesh(new T.MeshBasicMaterial())
  mesh.name = 'Кряж'
  const raw = pack([mesh])
  assert.deepEqual(pack(decodeLandscape(raw)), raw)
  assert.throws(() => decodeLandscape(raw.subarray(0, raw.length - 4)))
  assert.throws(() => decodeLandscape(Buffer.concat([raw, Buffer.alloc(1)])))
  const broken = Buffer.from(raw)
  broken.fill(255, broken.length - 8)
  assert.throws(() => decodeLandscape(broken), /triangle/)
  await saveSection(dir, keys.mountains, raw)
  mesh.name = 'Роща'
  await saveSection(dir, keys.trees, pack([mesh]))
  await saveSection(dir, keys.grassland + '-old-version', raw)
  assert.equal((await readBaked(false, dir)).size, 0)
  const manifest = await available(true, dir)
  globalThis.fetch = async (url) =>
    new Response(
      url.endsWith('.json') ? JSON.stringify(manifest) : await readFile(join(dir, basename(url)))
    )
  for (const load of [() => readBaked(true, dir), () => loadBaked(true)]) {
    const hit = await load()
    assert.deepEqual([...hit.keys()], ['mountains', 'trees'])
    assert.deepEqual(pack(hit.get('mountains')), raw)
  }
  await writeFile(join(dir, manifest.mountains.sha + '.bin'), 'bad')
  for (const hit of [await readBaked(true, dir), await loadBaked(true)]) {
    assert.deepEqual([...hit.keys()], ['trees'])
    assert.equal(hit.get('trees')[0].name, 'Роща')
  }
  console.log(
    'Landscape cache OK: Node and Web API, byte parity, invalid index, stale profile, missing and damaged sections'
  )
} finally {
  globalThis.fetch = fetchOriginal
  await rm(dir, { recursive: true, force: true })
}
