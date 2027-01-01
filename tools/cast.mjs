import assert from 'node:assert/strict'
import { Matrix4, Scene, Vector3 } from 'three'
import { detail } from '../src/forms.js'
import { casting, phalanx, section, facialDepth } from '../src/world/cast.js'
import { supportedPose } from '../src/world/supportedPose.js'
import { donorBody } from '../src/world/nativeBody.js'
import { person } from '../src/world/people.js'
import { createScene } from './lib/scene.js'

// Inspect the actual combined draw buffer. The first component must
// use every triangle of the fitted donor, including both welded feet.
function checkSkin(g, form) {
  const { index, anchor, feet, wrists } = donorBody(form)
  const n = anchor.length / 5 + feet.length / 3
  assert.deepEqual(g.sitter.nativeSkin, {
    family: form.family,
    vertices: n,
    triangles: index.length / 3,
    wrists,
  })
  const edges = new Map(),
    rim = new Map()
  for (let i = 0; i < index.length; i++) {
    const a = g.index.array[i],
      b = g.index.array[i % 3 === 2 ? i - 2 : i + 1]
    assert.equal(a, index[i])
    assert(a < n && a !== b)
    const id = Math.min(a, b) * n + Math.max(a, b)
    if (edges.has(id)) {
      assert.deepEqual(edges.get(id), [b, a])
      edges.set(id, null)
    } else edges.set(id, [a, b])
  }
  for (const pair of edges.values())
    if (pair) {
      const [a, b] = pair
      assert(!rim.has(a))
      rim.set(a, b)
    }
  // A single surface with three openings at the neck and wrists.
  assert.equal(n - edges.size + index.length / 3, -1)
  let loops = 0
  while (rim.size) {
    const start = rim.keys().next().value
    let a = start
    do {
      const b = rim.get(a)
      assert(rim.delete(a))
      a = b
    } while (a !== start)
    loops++
  }
  assert.equal(loops, 3)
}

const v = new Vector3()
for (const cpu of [true, false]) {
  detail(cpu)
  const w = { cpu, scene: new Scene(), paints: [], portraitTemplates: new Map(), block() {} }
  for (const feminine of [false, true]) {
    const geometry = []
    for (const [u, y, family] of [
      [940, 529, 'SOMA'],
      [995, 930, 'SOMA'],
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
      checkSkin(g, m)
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
  // The orchard fittings change the plane of a bent arm after the
  // pose is solved. Check both segments and the saved hand frame.
  const mesh = person(w, 940, 529, 1, 0, 'stand', 1, 0, 0, 0, false)
  const bones = Array.from({ length: 32 }, () => new Matrix4())
  const actor = { o: mesh, b: bones, body: mesh.geometry.sitter, update() {}, last: 0 }
  const { id, shoulder, elbow, wrist } = actor.body.arms[0]
  const joint = (point, index) => new Vector3(...point).applyMatrix4(bones[index])
  const length = (from, to) => new Vector3(...from).distanceTo(new Vector3(...to))
  supportedPose(w, actor, () => {}, [0, -0.37, 0.012, 0, -0.02])
  actor.update(actor, 0)
  const upper = joint(elbow, id)
  assert(upper.distanceTo(new Vector3(...elbow)) > 0.001)
  assert(upper.distanceTo(joint(elbow, id + 1)) < 1e-9)
  assert(Math.abs(upper.distanceTo(joint(shoulder, id)) - length(shoulder, elbow)) < 1e-9)
  assert(Math.abs(upper.distanceTo(joint(wrist, id + 1)) - length(wrist, elbow)) < 1e-9)
  bones[id + 1].identity()
  bones[id + 2].makeTranslation(0.01, 0, 0)
  w.afterHands.at(-1)(0)
  assert(joint(wrist, id + 1).distanceTo(joint(wrist, id + 2)) < 1e-9)
  assert(bones[id + 2].equals(new Matrix4()))
  const scene = createScene('strawberry', { cpu })
  const sitter = scene.cast.find((a) => a.u === 1020 && a.v === 950)
  const { body, b } = sitter
  assert.equal(body.family, 'SOMA')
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
    'four SOMA profiles, isolated caches, nine hand poses at the strawberry'
  )
}
