// Check continuity of the joined skins independently of the camera.
// Internal shared edges must have two opposite windings. Only the
// boundaries tucked under a head, hands and feet may be open.
import * as T from 'three'
import assert from 'node:assert/strict'
import { person } from '../src/world/people.js'
import { sitter } from '../src/world/sitters.js'
import { Study, Model } from '../src/world/art.js'
import { animal } from '../src/world/animal.js'
import { detail } from '../src/forms.js'
function surface(mesh, open) {
  const {
    index,
    attributes: { position, joints },
  } = mesh.geometry
  // The connected trunk comes first, before the separate facial details.
  const ids = index.array
  const edges = new Map(),
    vertexCount = position.count
  const graph = new Map()
  function connect(a, b) {
    if (!graph.has(a)) graph.set(a, new Set())
    graph.get(a).add(b)
  }
  // Stop at the first vertex beyond the subdivision cage. The originals
  // appear in the first segment and the edge vertices follow them.
  let high = 0
  for (let i = 0; i < ids.length; i += 3) {
    const a = ids[i],
      b = ids[i + 1],
      c = ids[i + 2]
    if (i > 3 && Math.min(a, b, c) > high) break
    high = Math.max(high, a, b, c)
    for (let j = 0; j < 3; j++) {
      const p = ids[i + j],
        q = ids[i + ((j + 1) % 3)]
      const k = vertexCount * Math.min(p, q) + Math.max(p, q)
      if (edges.has(k)) {
        assert.equal(edges.get(k), q, mesh.name + ' winding')
        edges.set(k, -1)
      } else edges.set(k, p)
      connect(p, q)
      connect(q, p)
    }
  }
  const pending = [graph.keys().next().value],
    seen = new Set(pending)
  while (pending.length)
    for (const next of graph.get(pending.pop())) {
      if (!seen.has(next)) {
        pending.push(next)
        seen.add(next)
      }
    }
  assert.equal(seen.size, graph.size, mesh.name + ' detached limb')
  assert.equal([...edges.values()].filter((i) => i !== -1).length, open * 2, mesh.name + ' open edges')
  assert.ok(joints.array.every((n, i) => i % 3 === 2 || n < 32))
  for (const name of ['position', 'normal', 'color'])
    assert.ok(mesh.geometry.attributes[name].array.every(Number.isFinite), mesh.name + ' ' + name)
}
const cpu = !process.argv.includes('--full')
detail(cpu)
const w = { cpu, scene: new T.Scene(), paints: [], block() {} }
for (const [index, pose] of [
  'stand',
  'sit',
  'ride',
  'swim',
  'lift',
  'reach',
  'kneel',
  'bend',
  'open',
  'guard',
].entries()) {
  const o = person(w, 900, 590, 1, 0, pose, index % 6, 0)
  surface(o, 24 + 2 * 16 + 2 * 20)
}
for (const kind of ['horse', 'unicorn', 'ass', 'boar', 'dog', 'cat', 'stag', 'goat']) {
  const m = new Model(w, 900, 590, kind)
  animal(m, kind, 0x905333)
  surface(m.place(), 2 * 24 + 4 * 16)
}
for (const eve of [true, false]) {
  const study = new Study(w, 230, 830, eve ? 'Ева' : 'Адам', 232, 835)
  sitter(study, eve, 0xe3c996)
  surface({ name: study.name, geometry: study.shapes[0] }, 24 + 4 * 18)
}
console.log(
  'Connected skins, winding, seams and joint indices OK across 10 poses, two Creation figures and 8 animal types'
)
