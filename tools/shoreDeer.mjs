import assert from 'node:assert/strict'
import { Group, Vector3 } from 'three'
import { detail } from '../src/forms.js'
import { shoreDeer } from '../src/world/shoreDeer.js'
import { terrainY } from '../src/world/grove.js'
import { terrain } from './lib/terrain.mjs'
import { partition, surface, assertClear, failPose } from './lib/contacts.mjs'
import { gap } from './mesh-contact.mjs'
import { voices, locate } from '../src/acoustics.js'

const ground = terrain()
for (const cpu of [true, false]) {
  detail(cpu)
  const w = { cpu, ground, scene: new Group(), paints: [], cast: [], animate: [], block() {} }
  const [person, animal] = shoreDeer(w)
  function parts(root) {
    const list = []
    root.traverse((o) => {
      const s = surface(o)
      const hit = partition(s)
      list.push({ s, hit, o })
    })
    return list
  }
  const body = parts(person),
    deer = parts(animal)
  const sounds = voices(w).filter((s) => s.detailKey)
  assert.equal(sounds.length, 2)
  const nose = sounds.find((s) => s.detailKey === 'rivers/sniff')
  const breath = sounds.find((s) => s.detailKey === 'rivers/prone')
  const [period, at] = nose.cue
  assert(breath.cue[1] > at)
  const stamps = [
    ...Array.from({ length: 47 }, (_, i) => i * 0.4),
    at,
    breath.cue[1],
    period - 0.01,
    period + 0.01,
  ]
  for (const t of stamps) {
    for (const update of w.animate) update(t)
    w.scene.updateMatrixWorld()
    for (const part of [...body, ...deer]) {
      part.s.skin()
      const feet = [Infinity, Infinity, Infinity, Infinity]
      for (const p of part.s.points) {
        const h = p.y - terrainY(ground, p.x, p.z)
        if (h < -0.0032) failPose('Below the hillside', t, [part.o.name], p)
        if (part.o === animal) {
          const local = p.clone().sub(animal.position)
          const leg = Number(local.x > 0.34) * 2 + Number(local.z > -0.444)
          feet[leg] = Math.min(feet[leg], h)
        }
      }
      if (part.o === animal)
        assert(
          feet.every((f) => f < 0.004),
          'unsupported hoof ' + feet
        )
    }
    for (const a of body) for (const b of deer) assertClear(a.hit(b.s), t)
    if (t === at) {
      const d = gap(deer[1].s, null, body[1].s)
      assert(d > 0.008 && d < 0.047, 'muzzle to shoulder ' + d)
      const p = locate(nose, new Vector3())
      assert(p.distanceTo(locate(breath, new Vector3())) < 0.51)
    }
    assert(
      locate(breath, new Vector3()).distanceTo(breath.object.getWorldPosition(new Vector3())) < 0.105
    )
  }
  console.log(cpu ? 'lite' : 'full', stamps.length, 'poses, sleeper, four hooves, muzzle and breath')
}
