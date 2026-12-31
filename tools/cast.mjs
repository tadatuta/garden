import assert from 'node:assert/strict'
import { Scene, Vector3 } from 'three'
import { detail } from '../src/forms.js'
import { casting, phalanx, section, facialDepth } from '../src/world/cast.js'
import { person } from '../src/world/people.js'
import { createScene } from './lib/scene.js'

const v = new Vector3()
for (const cpu of [true, false]) {
  detail(cpu)
  const w = { cpu, scene: new Scene(), paints: [], portraitTemplates: new Map(), block() {} }
  for (const feminine of [false, true]) {
    const geometry = []
    for (const [u, y, family] of [
      [940, 529, 'Rocketbox'],
      [995, 930, 'HumanForge'],
    ]) {
      const m = casting({ u, v: y }, feminine)
      assert.equal(m.surface.length, 29 * 65 + 6 * 32 * 13)
      for (let j = 0; j < 5; j++) {
        const [p, d] = phalanx(m, j)
        assert(p > 0 && p < d && d < 1)
      }
      for (let j = 0; j < 6; j++) {
        const probe = Array.from({ length: 24 }, (_, i) => section(m, j, 0.43, (2 * Math.PI * i) / 24))
        assert(Math.max(...probe) - Math.min(...probe) > 0.001)
        for (const end of [0, 1]) assert.equal(section(m, j, end, 0.73), 1)
      }
      assert(facialDepth(m, 0.18, -0.29, 0.6) !== 0.6)
      const build = () => person(w, u, y, 1, 0, 'stand', 1, 0, 0, 0, feminine).geometry
      const g = build()
      assert.equal(g, build())
      assert.equal(g.sitter.family, family)
      assert.equal(g.sitter.face.family, family)
      assert(g.attributes.position.array.every(Number.isFinite))
      geometry.push(g)
    }
    const [a, b] = geometry
    assert.notEqual(a, b)
    assert.deepEqual(a.sitter.arms, b.sitter.arms)
    assert.deepEqual(a.sitter.legs, b.sitter.legs)
    assert.notDeepEqual(a.attributes.position.array, b.attributes.position.array)
  }
  assert.equal(w.poses.size, 4)
  assert.equal(w.portraitTemplates.size, 4)
  const scene = createScene('strawberry', { cpu })
  const sitter = scene.cast.find((a) => a.u === 1020 && a.v === 950)
  const { body, b } = sitter
  assert.equal(body.family, 'HumanForge')
  for (const actor of scene.cast)
    if (actor.body?.family) assert.equal(actor.body.family, actor.body.face.family, actor.o.name)
  const eye = new Vector3(9.4, 2.5, 46)
  for (const t of [0, 0.6, 2.9, 5.3, 6.5, 8.1, 11.7, 16, 19.6]) {
    scene.pose(t, eye)
    for (const { id, finger, d, wrist } of body.arms) {
      assert(b[finger].equals(b[id + 2]))
      if (d > 0) assert(b[finger].equals(b[3]))
      else
        assert(
          v
            .fromArray(wrist)
            .applyMatrix4(b[finger])
            .distanceTo(new Vector3(...wrist)) < 1e-6
        )
    }
  }
  console.log(
    cpu ? 'lite' : 'full',
    'four source meshes, isolated caches, nine hand poses at the strawberry'
  )
}
