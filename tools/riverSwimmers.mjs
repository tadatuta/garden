import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { voices, locate } from '../src/acoustics.js'
import { detail } from '../src/forms.js'
import { terrainY } from '../src/world/grove.js'
import { X } from '../src/world/map.js'
import { riverBalcony } from '../src/world/riverBalcony.js'
import { riverSwimmers } from '../src/world/riverSwimmers.js'
import { assertClear, failPose, partition, surface } from './lib/contacts.mjs'
import { terrain } from './lib/terrain.mjs'

const ground = terrain()
for (const cpu of [true, false]) {
  detail(cpu)
  const w = { cpu, scene: new Group(), paints: [], animate: [], cast: [] }
  riverBalcony(w)
  riverSwimmers(w)
  const byKey = (key) => {
    const actor = w.cast.find((a) => a.key === 'local/river-' + key)
    assert(actor, key)
    const mesh = surface(actor.o, actor.b)
    mesh.check = partition(mesh)
    mesh.name = actor.o.name
    return mesh
  }
  const kick = byKey('kick'),
    floating = byKey('float'),
    fair = byKey('gold'),
    dark = byKey('embrace')
  const group = [kick, floating, fair, dark]
  const breath = voices(w).filter((s) => s.actor?.key.startsWith('local/river-'))
  assert.equal(breath.length, 4)
  const neighbour = surface(w.scene.getObjectByName('Пловец под галереей'))
  partition(neighbour)
  const centre = new Vector3()
  // Include the exact extremes of both the sculling and kicking cycles.
  const times = new Set([0, 0.45, 0.9, 1.35, 1.8, 2.25, 2.7, 3.15, 3.6, 5.3])
  for (let i = 1; i <= 16; i++) times.add(i * 0.4)
  for (const t of times) {
    for (const update of w.animate) update(t)
    for (const a of w.cast) a.update(a, t)
    w.scene.updateMatrixWorld()
    neighbour.skin()
    for (const source of breath) {
      const p = locate(source, new Vector3())
      if (!Number.isFinite(p.y) || p.y < 0) failPose('Breath below waterline', t, [source.object.name], p)
    }
    for (const mesh of group) {
      mesh.skin()
      for (const p of mesh.points) {
        if (!(p.y > terrainY(ground, p.x, p.z))) failPose('Swimmer below river bed', t, [mesh.name], p)
        if (Math.abs(p.x - X(907)) < 0.6 * 1.06)
          failPose('Approach to the niche obstructed', t, [mesh.name], p)
      }
    }
    for (const [i, mesh] of group.entries()) {
      for (const other of group.slice(0, i)) assertClear(mesh.check(other), t)
      assertClear(mesh.check(neighbour), t)
    }
    if (floating.box.max.y > 0.25 || floating.box.max.y < 0.16)
      failPose(
        'Waterline at the face beside the sphere',
        t,
        [floating.name],
        floating.box.getCenter(centre)
      )
    // The showing heel belongs to the near leg. The far leg stays submerged.
    if (!t)
      for (const sign of [-1, 1]) {
        const heel = kick.points.filter(
          (p) => p.x > X(907) - 1.06 * 1.3 && sign * (p.z - kick.box.getCenter(centre).z) > 0
        )
        const high = heel.reduce((a, b) => (a.y > b.y ? a : b))
        if (sign > 0 ? high.y < 0.22 : high.y > 0)
          failPose('Wrong heel at waterline', t, [kick.name], high)
      }
  }
  console.log('River swimmers', cpu ? 'lite' : 'full', times.size, 'poses, clear river bed and approach')
}
