import { triptych } from '../src/world/index.js'
import { readLevels } from '../src/world/reductions.js'
import { routes, travel } from '../src/world/walk.js'
import { blink } from '../src/world/rig.js'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import assert from 'node:assert/strict'
const levels = readLevels(gunzipSync(await readFile('public/world/lite.idx')))
const w = triptych({ render() {}, setRenderTarget() {} }, true, undefined, levels, 'posed')
const eye = new T.Vector3(9, 2.21, 40),
  blocks = w.blocks
const paired = w.cast.filter((a) => a.peer)
assert.ok(paired.length > 160 && paired.every((a) => a.peer.peer === a))
assert.equal(w.walkers.length, 0)
const watcher = w.cast.find((a) => a.u === 1020 && a.v === 950)
const camera = new T.Vector3(...watcher.body.face.origin)
camera.z += 0.69
camera.applyMatrix4(watcher.o.matrixWorld)
const anchor = watcher.o.position.clone()
let closed = false,
  social = false
for (let i = 0; i <= 115; i++) {
  const t = i / 10
  for (const fn of w.animate) fn(t)
  w.perform(t, camera)
  assert.ok(watcher.o.position.distanceTo(anchor) < 0.001)
  if (blink(t, watcher.id) > 0.85) closed = true
  if (paired.some((a) => a.social > 0.56 && a.peer.social > 0.56)) social = true
  if (i % 6 === 0)
    for (const a of w.cast) {
      assert.ok(a.o.geometry.attributes.joints, a.o.name)
      assert.ok(
        a.b.every((b) => b.elements.every(Number.isFinite)),
        a.o.name
      )
    }
}
assert.ok(closed && social && watcher.noticedAt < 2)
assert.ok(w.cast.filter((a) => a.noticedAt != null).length < 4)
console.log('Posed, blink, glance, response', w.cast.length, 'rigs', paired.length / 2, 'pairs')
for (const mode of ['near', 'roam']) {
  w.blocks = blocks
  w.lastWalk = 0
  routes(w, mode)
  assert.ok(w.walkers.length >= 29)
  const moved = new Set(),
    longest = Math.max(...w.walkers.map((a) => a.route.span))
  assert.ok(mode === 'roam' ? longest > 12 : longest < 5)
  const greeted = new Set()
  const varied = w.walkers.filter((a) => a.route.alternatives.length > 1)
  assert.ok(varied.length > 25)
  const changed = new Set()
  let closest = Infinity
  for (let i = 0; i < 1200; i++) {
    const t = i * 0.1
    travel(w, t, eye)
    for (const [j, a] of w.walkers.entries())
      for (let k = 0; k < j; k++) {
        const b = w.walkers[k]
        if (!a.stride && !b.stride) continue
        const distance = a.o.position.distanceTo(b.o.position)
        assert(distance > 0.31, mode + ' ' + a.id + '/' + b.id + ' at ' + t + ' s')
        closest = Math.min(closest, distance)
      }
    for (const a of w.walkers) {
      if (i % 4 === 0) {
        a.o.updateMatrixWorld()
        a.update(a, t, eye)
        assert.ok(
          a.o.matrixWorld.elements.every(Number.isFinite) &&
            a.b.every((b) => b.elements.every(Number.isFinite)),
          a.id
        )
      }
      if (a.route.points !== a.route.alternatives[0].points) changed.add(a)
      const visit = a.greeting
      if (visit && visit.lead && t - visit.start > 1.25 && t - visit.start < 3.5 && i % 4 === 0) {
        const other = visit.partner
        other.update(other, t, eye)
        assert.equal(other.greeting.partner, a)
        assert.equal(a.stride, null)
        if (a.social > 0.67 && other.social > 0.67) greeted.add(a)
      }
      if (!a.stride) continue
      moved.add(a)
      const { x, z, y } = a.o.position
      assert.ok(Math.abs(y - w.height(x, z)) < 0.05 && y > -0.01)
      assert.ok(
        w.blocks.every(([a, b, r]) => (a - x) ** 2 + (b - z) ** 2 > r * r),
        'obstacle ' + a.id
      )
    }
  }
  assert.ok(mode === 'roam' ? greeted.size >= 16 : greeted.size === 0)
  assert.ok(changed.size > 22)
  console.log(
    mode,
    closest.toFixed(3),
    'm min spacing',
    greeted.size,
    'visitors',
    changed.size,
    'changed routes'
  )
  assert.equal(moved.size, w.walkers.length)
  assert.ok(w.walkers.every((a) => a.route.n > 0))
  console.log(mode, moved.size, 'walkers', longest.toFixed(1), 'm longest route')
  for (const a of w.walkers) {
    a.o.position.copy(a.route.origin)
    a.o.rotation.y = a.route.homeYaw
  }
}
w.dispose()
