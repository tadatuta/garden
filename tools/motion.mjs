import { triptych } from '../src/world/index.js'
import { readLevels } from '../src/world/reductions.js'
import { worldClock } from '../src/world/clock.js'
import { travel } from '../src/world/walk.js'
import { blink } from '../src/world/rig.js'
import { failPose } from './lib/contacts.mjs'
import { readFile } from 'node:fs/promises'
import { gunzipSync } from 'node:zlib'
import * as T from 'three'
import assert from 'node:assert/strict'
const levels = readLevels(gunzipSync(await readFile('public/world/lite.idx')))
const w = triptych({ render() {}, setRenderTarget() {} }, true, undefined, levels, 'posed')
const eye = new T.Vector3(9, 2.21, 40)
const clock = worldClock(w, 'posed')
const bodies = w.walkingCast
const wakes = w.wakes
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
  clock.setMode(mode)
  assert.equal(w.motion, mode)
  assert.equal(w.walkingCast, bodies)
  assert.equal(w.wakes, wakes)
  assert.equal(
    w.swimmers.some((a) => a.bather.run),
    mode === 'roam'
  )
  const active = w.walkers
  clock.setStill(true)
  assert.equal(w.motion, 'still')
  clock.setStill(false)
  assert.equal(w.motion, mode)
  assert.equal(w.walkers, active)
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
        const distance = Math.hypot(a.o.position.x - b.o.position.x, a.o.position.z - b.o.position.z)
        assert(distance >= a.radius + b.radius, mode + ' ' + a.id + '/' + b.id + ' at ' + t + ' s')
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
        w.blocks.every(([cx, cz, r]) => (cx - x) ** 2 + (cz - z) ** 2 > (r + a.radius) ** 2),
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
  // Move the spectator across several routes. Stops invalidate a
  // constant-speed forecast, particularly with a low frame rate.
  const visitor = new T.Vector3()
  for (let i = 0; i < 500; i++) {
    const t = i * 0.24
    visitor.set(16 * Math.sin(t * 0.17), 2.4, 24 + 18 * Math.sin(t * 0.25))
    travel(w, 120 + t, visitor)
    for (const [j, a] of w.walkers.entries()) {
      const { x, z } = a.o.position
      for (let k = 0; k < j; k++) {
        const b = w.walkers[k],
          p = b.o.position
        assert.ok(
          Math.hypot(p.x - x, p.z - z) >= a.radius + b.radius,
          mode + ' pause ' + a.id + '/' + b.id
        )
      }
      assert.ok(
        a.neighbours.every((b) => (b.x - x) ** 2 + (b.z - z) ** 2 >= (b.r + a.radius) ** 2),
        'swept silhouette ' + a.id
      )
    }
  }
  const homes = w.walkers.map((a) => [a, a.route.origin, a.route.homeYaw])
  clock.setMode('posed')
  assert.equal(w.walkers.length, 0)
  assert.ok(w.swimmers.every((a) => !a.bather.run && a.bather.radius === 0))
  for (const [a, origin, yaw] of homes) {
    assert.ok(a.o.position.equals(origin) && a.o.rotation.y === yaw && !a.stride && !a.route)
  }
}
// In posed mode the walking cast still uses dynamic collision bodies.
const blocks = w.blocks.concat(bodies.map(({ home, radius }) => [home.x, home.z, radius]))
// Stand in front of a horse across the lap seam, then let it leave.
const first = w.mounts[0]
const groupTime = first.children[0].actor
for (const fn of w.animate) fn(0)
const stop = new T.Vector3(2.12, 0, 0)
  .applyAxisAngle(new T.Vector3(0, 1, 0), first.rotation.y)
  .add(first.position)
stop.y += 1.6
for (let i = 1; i <= 160; i++) {
  for (const fn of w.animate) fn(i * 0.2, stop)
  assert.ok(
    Math.hypot(stop.x - first.position.x, stop.z - first.position.z) > 1.79 * first.scale.x + 0.33
  )
  for (const [j, a] of w.mounts.entries()) {
    for (let k = 0; k < j; k++) {
      const b = w.mounts[k]
      const gap = Math.hypot(a.position.x - b.position.x, a.position.z - b.position.z)
      const row = a.formation && a.formation === b.formation
      assert.ok(gap > (row ? a.scale.x * 1.4699 : 1.95), 'rider overlap ' + j + '/' + k)
    }
    const obstacle = blocks.find(
      ([x, z, r]) => !((x - a.position.x) ** 2 + (z - a.position.z) ** 2 > (r + 0.65) ** 2)
    )
    if (obstacle)
      failPose(
        'riding lane ' + j,
        i * 0.2,
        [a.children[0].name, 'obstacle x,z,r ' + obstacle],
        a.position
      )
  }
}
assert.ok(groupTime.gaitWeight < 0.01)
const stopped = groupTime.rideTime
for (let i = 161; i <= 180; i++) for (const fn of w.animate) fn(i * 0.2, eye)
assert.ok(groupTime.rideTime > stopped + 3.5)
console.log('Both riding lanes, queue at visitor and restart OK')
w.dispose()
