import { Scene, Vector3 } from 'three'
import { detail } from '../src/forms.js'
import { riverCrescent } from '../src/world/riverCrescent.js'
import { terrainY } from '../src/world/grove.js'
import { terrain } from './lib/terrain.mjs'
import { assertClear, failPose, partition, surface } from './lib/contacts.mjs'
import { gap } from './mesh-contact.mjs'

const ground = terrain()
for (const cpu of [true, false]) {
  detail(cpu)
  const w = { scene: new Scene(), cpu, animate: [], paints: [] }
  const group = riverCrescent(w)
  const all = Object.keys(group)
  const moving = ['near', 'far', 'body', 'swimmerHead']
  const skins = {},
    hits = {}
  for (const name of all) {
    const s = surface(group[name])
    skins[name] = s
    hits[name] = partition(s)
  }
  const origin = new Vector3()
  const pose = (t) => {
    for (const fn of w.animate) fn(t)
    w.scene.updateMatrixWorld()
    for (const name of all) skins[name].skin()
  }
  pose(0)
  // The two supporting hands and the knees stay rigidly fixed in the
  // boat's frame, so their distances are invariant through the roll.
  function support(name, centre, radius, against = 'boat') {
    const near = new Vector3(...centre).applyMatrix4(group.boat.matrixWorld)
    const area = { tris: skins[name].tris.filter(({ tri }) => tri.a.distanceTo(near) < radius) }
    const d = gap(area, null, skins[against])
    if (!(d < 0.005)) failPose('Lost support at ' + d, 0, [group[name].name, group[against].name], near)
  }
  support('womanBody', [351, 84, -27], 0.12)
  support('womanBody', [309, 149, 118], 0.12)
  support('manBody', [385, 342, -30], 0.095, 'womanBody')
  support('manBody', [374, 149, 140], 0.11)
  support('manBody', [533, 84, 93], 0.13)
  support('manBody', [672, 84, 12], 0.13)
  for (const [a, b] of [
    ['boat', 'womanBody'],
    ['boat', 'manBody'],
    ['womanBody', 'manBody'],
  ])
    assertClear(hits[a](skins[b]), 0)
  const start = all.map((id) => group[id].matrixWorld.clone())
  for (let frame = 0; frame <= 128; frame++) {
    const t = frame / 8
    if (frame) pose(t)
    for (const part of moving) {
      assertClear(hits.boat(skins[part]), t)
      for (const p of skins[part].points) {
        if (p.y < 0 && p.y < terrainY(ground, p.x, p.z))
          failPose('Swimmer touches river bed', t, [group[part].name], p)
      }
    }
    for (const [a, b] of [
      ['lady', 'boat'],
      ['man', 'boat'],
      ['lady', 'man'],
      ['lady', 'manBody'],
      ['man', 'womanBody'],
      ['near', 'swimmerHead'],
      ['far', 'swimmerHead'],
      ['near', 'far'],
    ])
      assertClear(hits[a](skins[b]), t)
    for (const [a, b] of [
      ['lady', 'womanBody'],
      ['man', 'manBody'],
      ['swimmerHead', 'body'],
      ['near', 'body'],
      ['far', 'body'],
    ])
      if (!hits[a](skins[b]))
        failPose('Joint separated', t, [group[a].name, group[b].name], group[a].getWorldPosition(origin))
  }
  for (const [j, id] of all.entries()) {
    const mesh = group[id]
    if (mesh.matrixWorld.elements.some((x, i) => Math.abs(x - start[j].elements[i]) > 1e-7))
      failPose('Cycle seam', 16, [mesh.name], mesh.getWorldPosition(origin))
  }
  console.log('riverCrescent', cpu ? 'lite' : 'full', '129 poses, hands, seats, boat and river bed')
}
