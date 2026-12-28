// The line of red beads, two pink buds and highlights belong to the
// sculpture. Resolve even the narrow point of contact on the lite mesh.
import assert from 'node:assert/strict'
import { Mesh, Vector3 } from 'three'
import { detail } from '../src/forms.js'
import { spottedShell } from '../src/world/westDome.js'
import { X, Z } from '../src/world/map.js'
import { terrainY } from '../src/world/grove.js'
import { terrain } from './lib/terrain.mjs'
import { failPose, partition, surface } from './lib/contacts.mjs'

for (const cpu of [true, false]) {
  detail(cpu)
  const m = spottedShell({ cpu })
  const ground = terrain()
  const x = X(m.u),
    z = Z(m.v)
  const origin = new Vector3(x, terrainY(ground, x, z), z)
  const parts = m.shapes.map((g, i) => {
    const o = new Mesh(g)
    o.name = m.name + ' ' + i
    o.position.copy(origin)
    o.updateMatrixWorld()
    const mesh = surface(o)
    const hit = partition(mesh)
    mesh.skin()
    return { mesh, hit, neighbours: [] }
  })
  for (const [i, a] of parts.entries()) {
    for (let j = 0; j < i; j++) {
      const b = parts[j]
      if (!a.mesh.box.intersectsBox(b.mesh.box) || !a.hit(b.mesh)) continue
      a.neighbours.push(j)
      b.neighbours.push(i)
    }
  }
  const joined = new Set([0])
  for (const i of joined) for (const j of parts[i].neighbours) joined.add(j)
  for (const [i, { mesh }] of parts.entries())
    if (!joined.has(i)) failPose('Detached ornament', 0, [m.name, i], mesh.box.getCenter(new Vector3()))
  // Each fruit touches the curl, its dark cap and its own tiny highlight.
  const curl = m.shapes.findIndex((g) => g.name === 'curl')
  const fruit = m.shapes.flatMap((g, i) => (g.name === 'berry' ? [i] : []))
  assert.equal(fruit.length, 8)
  for (const i of fruit) {
    assert(parts[i].neighbours.includes(curl))
    assert.equal(parts[i].neighbours.length, 3)
    for (const j of fruit)
      if (i < j && parts[i].neighbours.includes(j))
        failPose('Overlapping berries', 0, [i, j], parts[i].mesh.box.getCenter(new Vector3()))
  }
  console.log(cpu ? 'lite' : 'full', joined.size, 'connected parts,', fruit.length, 'berries')
}
