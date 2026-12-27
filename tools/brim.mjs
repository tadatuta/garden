import assert from 'node:assert/strict'
import { Scene } from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { penitent } from '../src/world/costume.js'
import { person } from '../src/world/people.js'
import role, { brim } from '../src/world/procession/p67.js'

function inspect(index) {
  const triangles = new Set()
  const edges = new Map()
  for (let i = 0; i < index.length; i += 3) {
    const a = index[i],
      b = index[i + 1],
      c = index[i + 2]
    triangles.add([a, b, c].join(','))
    for (const [x, y] of [
      [a, b],
      [b, c],
      [c, a],
    ]) {
      const key = Math.min(x, y) + ',' + Math.max(x, y)
      edges.set(key, (edges.get(key) ?? 0) + 1)
    }
  }
  return { triangles, edges }
}

for (const cpu of [true, false]) {
  detail(cpu)
  const w = { cpu, r: randomSeed(67756), scene: new Scene(), cast: [], paints: [], block() {} }
  const o = person(w, 1568.76, 221.12, 0.64, -1.42, 'bend', 5, 1.565)
  const prior = o.geometry
  penitent(w, o, role, 21.8, 2.88)
  brim(w, o)
  const count = prior.attributes.position.count
  const before = inspect(prior.index.array)
  const after = inspect(o.geometry.index.array.filter((i) => i < count))
  const j = prior.attributes.joints
  const sharesHairJoints = (i) => j.getX(i) === 3 && j.getY(i) === 2
  let removed = 0,
    weighted = 0,
    nape = 0,
    boundaries = 0
  for (const key of before.triangles) {
    const ids = key.split(',').map(Number)
    if (after.triangles.has(key)) {
      if (ids.some(sharesHairJoints)) nape++
      continue
    }
    assert(ids.every(sharesHairJoints), 'removed skin triangle')
    removed++
    if (ids.some((i) => j.getZ(i) > 0)) weighted++
  }
  for (const [edge, multiplicity] of after.edges) {
    if (multiplicity === 1 && before.edges.get(edge) !== 1) boundaries++
  }
  assert(removed > 0 && weighted > 0 && nape > 0)
  assert.equal(boundaries, 0)
  console.log({ cpu, removed, weighted, retainedNeckTriangles: nape, newOpenEdges: boundaries })
}
