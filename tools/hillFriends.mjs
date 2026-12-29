import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { terrain } from './lib/terrain.mjs'
import { terrainY } from '../src/world/grove.js'
import { detail } from '../src/forms.js'
import { hillFriends } from '../src/world/hillFriends.js'
import { voices, locate } from '../src/acoustics.js'
import { partition, surface, assertClear, failPose } from './lib/contacts.mjs'

const ground = terrain()
for (const cpu of [true, false]) {
  detail(cpu)
  const w = { ground, cpu, scene: new Group(), paints: [], animate: [], cast: [], block() {} }
  const people = hillFriends(w)
  const calls = voices(w).filter((s) => s.detailKey)
  assert.equal(calls.length, 2)
  assert.equal(people.length, 5)
  const cast = people.map((o) =>
    [o, ...o.children].map((mesh) => {
      const s = surface(mesh)
      return { s, hit: partition(s) }
    })
  )
  const stamps = [...Array.from({ length: 33 }, (_, i) => (15.8 * i) / 32), 6.42, 7.93, 15.81]
  for (const t of stamps) {
    for (const f of w.animate) f(t)
    w.scene.updateMatrixWorld()
    for (const [j, parts] of cast.entries()) {
      for (const part of parts) {
        part.s.skin()
        for (const group of cast.slice(0, j)) for (const other of group) assertClear(part.hit(other.s), t)
      }
      if (parts.length === 3) assertClear(parts[1].hit(parts[2].s), t)
      if (!t) {
        const soles = [Infinity, Infinity]
        const o = people[j],
          local = new Vector3()
        for (const p of parts[0].s.points) {
          const h = p.y - terrainY(ground, p.x, p.z)
          const foot = Number(o.worldToLocal(local.copy(p)).x > 0)
          if (h < -0.001) failPose('Below the ridge', t, [o.name], p)
          soles[foot] = Math.min(soles[foot], h)
        }
        assert(
          soles.every((n) => n < 0.004),
          o.name + ' ' + soles
        )
      }
    }
    for (const s of calls)
      assert(locate(s, new Vector3()).distanceTo(s.object.getWorldPosition(new Vector3())) < 0.05)
  }
  console.log(cpu ? 'lite' : 'full', stamps.length, 'poses, ten feet on the ridge, two calls')
}
