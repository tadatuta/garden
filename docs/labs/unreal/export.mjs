// A shared, versioned fixture, generated from the game without a DOM.
import { exchange, pose, end, takeAt, releaseAt, radius } from '../interaction/exchange.mjs'
import { vertices, triangles } from '../interaction/study.mjs'
import { apple, meadow } from '../interaction/meadow.mjs'
import { Matrix4 } from 'three'
import { readFile, readdir, writeFile, mkdir } from 'node:fs/promises'
import { join, relative as relativePath, sep } from 'node:path'
import { fileURLToPath } from 'node:url'
import { zipSync } from 'three/addons/libs/fflate.module.js'
import assert from 'node:assert/strict'

const game = exchange(true)
const chunks = [Buffer.from('HRT2')]
function uint(...values) {
  chunks.push(Buffer.from(Uint32Array.from(values).buffer))
}
function float(values) {
  assert(values.every(Number.isFinite))
  chunks.push(Buffer.from(Float32Array.from(values).buffer))
}
uint(end * 60 + 1, 60, takeAt * 60, releaseAt * 60)
float([radius])
const rows = ({ elements: e }) => [
  e[0],
  e[4],
  e[8],
  e[12],
  e[1],
  e[5],
  e[9],
  e[13],
  e[2],
  e[6],
  e[10],
  e[14],
]
for (const {
  body: { face },
} of game.pair)
  float([...rows(face.frame), face.h, face.eyeline])
function mesh({ position: p, normal: n, color: c, joints: j }, index) {
  const raw = Buffer.alloc(p.count * 32)
  uint(p.count, index.length)
  for (let i = 0; i < p.count; i++) {
    const offset = i * 32
    for (let k = 0; k < 3; k++) {
      const a = p.getComponent(i, k),
        b = n?.getComponent(i, k) ?? (k === 1 ? 1 : 0)
      assert(Number.isFinite(a) && Number.isFinite(b))
      raw.writeFloatLE(a, offset + 4 * k)
      raw.writeFloatLE(b, offset + 12 + 4 * k)
      raw[offset + 24 + k] = Math.round(Math.min(1, Math.max(0, c?.getComponent(i, k) ?? 0)) * 255)
      raw[offset + 28 + k] = j?.getComponent(i, k) ?? 0
    }
    raw[offset + 27] = 255
    assert(raw[offset + 28] < 27 && raw[offset + 29] < 27)
  }
  assert(index.every((i) => i >= 0 && i < p.count))
  chunks.push(raw, Buffer.from(Uint32Array.from(index).buffer))
}
mesh({ position: { count: vertices.length / 3, getComponent: (i, k) => vertices[i * 3 + k] } }, triangles)
for (const o of [meadow(true), apple(), ...game.pair.map((a) => a.o)]) {
  const g = o.geometry
  mesh(g.attributes, g.index.array)
}
const m = new Matrix4()
for (let tick = 0; tick <= end * 60; tick++) {
  if (tick) game.advance()
  const frame = [...game.fruit.toArray(), ...game.rotation.toArray(), 0, 0, 0]
  for (let track = 0; track < 2; track++) {
    if (track) pose(game.pair, game.time, 0, undefined, game.time, true).toArray(frame, 7)
    for (const a of game.pair) {
      for (const bone of a.b.slice(0, 27)) {
        const e = m.multiplyMatrices(a.o.matrixWorld, bone).elements
        for (let k = 0; k < 3; k++) frame.push(e[k], e[k + 4], e[k + 8], e[k + 12])
      }
    }
  }
  assert.equal(frame.length, 10 + 4 * 27 * 12)
  float(frame)
}
game.dispose()
const data = Buffer.concat(chunks)
const dir = fileURLToPath(new URL('./Garden/', import.meta.url))
const files = { 'Garden/Content/Study/transfer.bin': data }
for (const f of await readdir(dir, { recursive: true, withFileTypes: true })) {
  if (!f.isFile()) continue
  const path = join(f.parentPath, f.name)
  const relative = relativePath(dir, path).split(sep).join('/')
  if (
    !/^(Garden\.uproject|run\.py|Content\/Python\/init_unreal\.py|Config\/\w+\.ini|Source\/(Garden\/)?[\w.]+\.(cs|cpp|h))$/.test(
      relative
    )
  )
    continue
  files['Garden/' + relative] = await readFile(path)
}
for (const file of [
  'Garden.uproject',
  'Source/Garden/ExchangeMode.cpp',
  'Source/Garden/Study.h',
  'Source/Garden/Trial.h',
  'Source/Garden/Portrait.h',
  'run.py',
  'Content/Python/init_unreal.py',
  'Source/GardenEditor.Target.cs',
  'Config/DefaultEngine.ini',
])
  assert(files['Garden/' + file], file)
for (const name of ['README.md', 'blender.py'])
  files['Garden/' + name] = await readFile(new URL(name, import.meta.url))
await mkdir('dist', { recursive: true })
const zip = zipSync(files, { level: 6, mtime: new Date(2020, 0, 1) })
await writeFile('dist/garden-unreal.zip', zip)
console.log('garden-unreal.zip', zip.length, 'bytes, pose data', data.length)
