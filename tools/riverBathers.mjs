import assert from 'node:assert/strict'
import { Group } from 'three'
import { detail } from '../src/forms.js'
import { riverBathers } from '../src/world/riverBathers.js'
import { terrainY } from '../src/world/grove.js'
import { terrain } from './lib/terrain.mjs'
import { surface, crossing, assertClear, failPose } from './lib/contacts.mjs'
const ground = terrain()
for (const cpu of [true, false]) {
  detail(cpu)
  const w = { cpu, scene: new Group(), paints: [], animate: [] }
  const { egg, people, west, east, fork, floating } = riverBathers(w)
  assert.deepEqual([people.length, west.length, east.length], [10, 4, 16])
  const cast = [egg, ...people, ...west, ...east, ...fork, floating].map((body) =>
    [body, ...body.children].map((o) => surface(o))
  )
  for (let i = 0; i <= 32; i++) {
    const t = i / 2
    for (const update of w.animate) update(t)
    w.scene.updateMatrixWorld()
    for (const [j, pair] of cast.entries())
      for (const [k, part] of pair.entries()) {
        if (!i || k || j > people.length) part.skin()
        if (!k && j > 0 && (!i || j > people.length)) {
          for (const p of part.points)
            if (p.y < 0 && p.y < terrainY(ground, p.x, p.z) - 0.001)
              failPose('Bather below the river bed', t, [part.tris[0].id], p)
        }
      }
    for (const [j, parts] of cast.entries())
      for (let h = 0; h < j; h++)
        for (const [a, p] of parts.entries())
          for (const [b, q] of cast[h].entries()) {
            if (i && j <= people.length && !a && !b) continue
            assertClear(crossing(p, q), t)
          }
  }
  console.log(cpu ? 'lite' : 'full', '33 bathers, shell and river bed, 33 poses')
}
