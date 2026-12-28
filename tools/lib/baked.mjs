import { createHash } from 'node:crypto'
import { readFile, mkdir, rename, writeFile } from 'node:fs/promises'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { gunzipSync, gzipSync } from 'node:zlib'
import { aligned, channels, decodeLandscape } from '../../src/world/landscape/binary.js'

const root = fileURLToPath(new URL('../../', import.meta.url))
export const cachePath = join(root, 'builds/geometry')
const digest = (data) => createHash('sha256').update(data).digest('hex')
const source = (name) => resolve(root, 'src/world', name)
// land.js controls the shared layout. Only these independent builders
// don't affect the other sectors. Unknown new imports default to shared.
const owners = new Map([
  [source('ranges.js'), 'mountains'],
  [source('pasture.js'), 'trees'],
  [source('botany.js'), 'flowers'],
  [source('../land.js'), 'grassland'],
])

export async function versions(cpu) {
  const shared = [join(root, 'package-lock.json'), source('landscape/binary.js'), source('identity.js')]
  const files = new Map()
  async function input(name) {
    if (!files.has(name)) files.set(name, await readFile(name, 'utf8'))
    return files.get(name)
  }
  const result = {}
  for (const section of owners.values()) {
    const hash = createHash('sha256').update(cpu ? 'lite' : 'full')
    const visited = new Set()
    async function add(name) {
      if (visited.has(name) || (owners.has(name) && owners.get(name) !== section)) return
      visited.add(name)
      const code = await input(name)
      hash.update(name.slice(root.length)).update('\0').update(code).update('\0')
      if (name.endsWith('.js'))
        for (const match of code.matchAll(/\b(?:from|import)\s*['"](\.[^'"]+)['"]/g))
          await add(resolve(dirname(name), match[1]))
    }
    for (const file of [...shared, source('land.js')]) await add(file)
    result[section] = section + '-' + hash.digest('hex')
  }
  return result
}

export function pack(meshes) {
  const chunks = []
  const rows = meshes.map(({ geometry: g, name }) => {
    const attrs = Object.entries(g.attributes)
    const count = g.attributes.position.count
    if (attrs.length !== 4 || !g.index || ![Uint16Array, Uint32Array].includes(g.index.array.constructor))
      throw Error('Unsupported landscape geometry')
    for (const [key, a] of attrs) {
      if (
        !(a.array instanceof Float32Array) ||
        a.count !== count ||
        channels[key] !== a.itemSize ||
        a.normalized
      )
        throw Error('Unsupported landscape attribute')
      chunks.push(Buffer.from(a.array.buffer, a.array.byteOffset, a.array.byteLength))
    }
    const index = g.index.array
    chunks.push(
      Buffer.from(index.buffer, index.byteOffset, index.byteLength),
      Buffer.alloc(aligned(index.byteLength) - index.byteLength)
    )
    return [name, count, index.length, index.BYTES_PER_ELEMENT, attrs.map(([k]) => k)]
  })
  const json = Buffer.from(JSON.stringify(rows))
  const header = Buffer.alloc(aligned(4 + json.length))
  header.writeUInt32LE(json.length)
  json.copy(header, 4)
  return Buffer.concat([header, ...chunks])
}

export async function saveSection(dir, version, raw) {
  const data = gzipSync(raw, { level: 1 })
  const sha = digest(data)
  await mkdir(dir, { recursive: true })
  // Publish metadata last. Parallel builds never expose a half-written file.
  for (const [name, value] of [
    [sha + '.bin', data],
    [version + '.json', JSON.stringify({ sha, size: raw.length })],
  ]) {
    const target = join(dir, name)
    const temp = target + '.' + process.pid + '.tmp'
    await writeFile(temp, value)
    await rename(temp, target)
  }
  return data.length
}

export async function available(cpu, dir = cachePath) {
  const entries = {}
  for (const [key, version] of Object.entries(await versions(cpu))) {
    try {
      const entry = JSON.parse(await readFile(join(dir, version + '.json'), 'utf8'))
      if (
        /^[0-9a-f]{64}$/.test(entry.sha) &&
        Number.isSafeInteger(entry.size) &&
        entry.size > 0 &&
        entry.size < 128 * 1024 * 1024
      )
        entries[key] = entry
    } catch {
      /* Not baked or interrupted. */
    }
  }
  return entries
}

export async function sectionBytes(sha, dir = cachePath) {
  const data = await readFile(join(dir, sha + '.bin'))
  if (digest(data) !== sha) throw Error('Corrupt landscape section')
  return data
}

export async function readBaked(cpu, dir = cachePath) {
  const result = new Map()
  for (const [key, { sha, size }] of Object.entries(await available(cpu, dir))) {
    try {
      const data = await sectionBytes(sha, dir)
      const raw = gunzipSync(data, { maxOutputLength: size })
      if (raw.length === size) result.set(key, decodeLandscape(raw))
    } catch {
      /* A broken section cannot poison the rest. */
    }
  }
  return result
}
