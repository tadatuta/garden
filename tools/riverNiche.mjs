import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { detail, Forms } from '../src/forms.js'
import { riverNiche } from '../src/world/riverNiche.js'
import { riverGlass } from '../src/world/riverGlass.js'
import { X, Z } from '../src/world/map.js'
import { terrainY } from '../src/world/grove.js'
import { terrain } from './lib/terrain.mjs'
import { failPose, partition, surface, assertClear } from './lib/contacts.mjs'
import { gap } from './mesh-contact.mjs'

const origin = new Vector3(X(907), 0, Z(313))
const scale = 1.06
const ground = terrain()
function mesh(o) {
  const s = surface(o)
  s.test = partition(s)
  s.skin()
  return s
}
function supports(body, name, i) {
  // The left figure is in profile. Separate those two soles by
  // depth and the three other pairs by their lateral displacement.
  const minima = [Infinity, Infinity]
  const where = []
  for (const p of body.points) {
    const side =
      i === 1 ? p.z > origin.z + scale * 2.95 : p.x > origin.x + scale * [-0.248, 0, 0.063, 0.785][i]
    const dy = p.y - terrainY(ground, p.x, p.z)
    if (dy < minima[+side]) {
      minima[+side] = dy
      where[+side] = p
    }
  }
  for (const [k, d] of minima.entries())
    if (Math.abs(d) > 0.006) failPose('Foot off the riverbed', 0, [name, k], where[k])
}
for (const cpu of [true, false]) {
  detail(cpu)
  const w = { cpu, scene: new Group(), paints: [], animate: [], ground }
  riverNiche(w)
  w.scene.updateMatrixWorld()
  assert.equal(w.scene.children.length, 4)
  const troop = w.scene.children.map((o, i) => {
    const body = mesh(o)
    supports(body, o.name, i)
    return [body, mesh(o.children[0])]
  })
  const f = new Forms()
  riverGlass(f, cpu)
  const glass = f.mesh()
  glass.name = 'Синяя сфера'
  glass.scale.setScalar(scale)
  glass.position.copy(origin)
  glass.updateMatrixWorld()
  const shell = mesh(glass)
  // Include the submerged return and the space between the two heads
  // on the left. Sample all four glances through their common period.
  for (let t = 0; t <= 24; t += 0.5) {
    for (const update of w.animate) update(t)
    w.scene.updateMatrixWorld()
    for (const [, head] of troop) head.skin()
    for (const [i, pair] of troop.entries()) {
      const [body, head] = pair
      if (!head.test(body))
        failPose('Detached head', t, [w.scene.children[i].name], head.box.getCenter(new Vector3()))
      for (const [k, part] of pair.entries()) {
        if (!t || k) assertClear(part.test(shell), t)
        for (let j = 0; j < i; j++)
          for (const [l, other] of troop[j].entries()) if (!t || k || l) assertClear(part.test(other), t)
      }
    }
  }
  const waist = troop[0][0],
    arm = troop[1][0]
  const hand = {
    tris: arm.tris.filter(
      ({ tri }) => tri.a.z > origin.z + 3.1 * scale && tri.a.x > origin.x - 0.36 * scale
    ),
  }
  if (gap(hand, null, waist) > 0.005)
    failPose(
      'Palm detached from waist',
      0,
      w.scene.children.slice(0, 2).map((o) => o.name),
      hand.tris[0]?.tri.a
    )
  console.log('rivers niche', cpu ? 'lite' : 'full', '8 feet, hand, shell and 49 poses')
}
