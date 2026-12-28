// node tools/blueMass.mjs [--full]
// Sample the seven figures, including both sides of the suspension,
// with real terrain triangles but without constructing the world.
import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { height, X, Z, base } from '../src/world/map.js'
import { terrainY } from '../src/world/grove.js'
import { perform } from '../src/world/rig.js'
import { voices } from '../src/acoustics.js'
import { cuts } from '../src/foley.js'
import { surfaceSampler } from '../src/world/sculpt.js'
import { blueMass } from '../src/world/blueMass.js'
import { crossing, surface } from './mesh-contact.mjs'

const cpu = !process.argv.includes('--full')
const w = {
  cpu,
  paint: {},
  paints: [],
  flesh: {},
  scene: new T.Scene(),
  blocks: [],
  block(...p) {
    this.blocks.push(p)
  },
}
detail(cpu)
const g = (w.ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16))
const p = g.attributes.position
for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
const actors = blueMass(w)
const eye = new T.Vector3(X(1417), 2, Z(405) + 3.9)
const basePoint = new T.Vector3(X(1417), base(1417, 405), Z(405))
const anchor = new T.Vector3(-0.16, 2.22, 1.16)
const entries = Object.entries(actors)
w.scene.updateMatrixWorld()
assert.equal(w.cast.length, 7)
assert.equal(w.additionalActors, 7)
assert.equal(w.blocks.length, 8)
const soundtrack = voices(w).filter((v) => v.actor)
assert.equal(soundtrack.length, 7)
for (const [key, a] of entries) {
  const voice = soundtrack.find((v) => v.actor === a)
  assert.ok(cuts[voice.name] && voice.event && voice.bone === a.b[a.masque.joint], key)
  assert.equal(voice.cue[0], 17.42)
  assert.ok(voice.cue[1] > 0 && voice.cue[1] < 17.42)
  assert.ok(a.o.position.distanceTo(basePoint) < 1e-8)
  for (const { array } of Object.values(a.o.geometry.attributes))
    assert.ok(array.every(Number.isFinite), key)
}
// Measure the underside of the seat against the actual dorsal surface.
// A non-intersection alone would also pass if the reader floated above it.
const back = surfaceSampler(actors.readerMount.o.geometry.clone().rotateX(Math.PI / 2), -1.63, -0.95)
const seat = actors.readerBody.o.geometry.attributes.position
let gap = Infinity
for (let i = 0; i < seat.count; i++) {
  const x = seat.getX(i),
    y = seat.getY(i),
    z = seat.getZ(i)
  if (x < -1.372 && y < 1 && z > 1 && z < 1.629) gap = Math.min(gap, y - back(x, -z, -1))
}
assert.ok(gap >= 0 && gap < 0.002, 'reader above carrier ' + gap)
const sample = (t) => {
  perform(w, t, eye)
  assert.ok(actors.animal.b[5].equals(actors.readerBody.b[15]), 'thread detached from the page')
  assert.ok(actors.bird.b[6].equals(actors.man.b[1]), 'claw tips must travel with the upper arms')
  assert.ok(anchor.clone().applyMatrix4(actors.animal.b[1]).distanceTo(anchor) < 1e-8, 'fork detached')
  return w.cast.map((a) => a.b.flatMap((m) => m.elements))
}
const initial = sample(0),
  motions = new Set()
for (let i = 1; i < 367; i++)
  for (const [a, pose] of sample((17.42 * i) / 367).entries()) {
    assert.ok(pose.every(Number.isFinite))
    if (pose.some((v, j) => Math.abs(v - initial[a][j]) > 0.035)) motions.add(a)
  }
assert.equal(motions.size, 7)
assert.deepEqual(sample(12.27), sample(12.27), 'paused pose')
for (const [a, pose] of sample(17.42 - 1e-6).entries()) {
  assert.ok(
    pose.every((v, j) => Math.abs(v - initial[a][j]) < 0.0001),
    w.cast[a].o.name + ' cycle seam'
  )
}
assert.deepEqual(sample(17.42), initial)
const skins = entries.map(([key, { o, b }]) => {
  const shell = surface(o, b)
  // Four threads terminate in the edge of the book, a fold of the
  // robe and the two knots on the pin. Check the creature itself.
  if (key === 'animal')
    shell.tris = shell.tris.filter((t) => !t.id.endsWith('1-0') && !t.id.endsWith('1-5'))
  return shell
})
let count = 0
for (const t of [0, 2.5, 4.2, 6.2, 7.81, 9.55, 11.25, 12.28]) {
  sample(t)
  for (const [i, skin] of skins.entries()) {
    skin.skin()
    let floor = Infinity
    const [key] = entries[i]
    for (const { x, y, z } of skin.points) {
      assert.ok(y < basePoint.y + 2.6)
      if (y < basePoint.y + 0.42) floor = Math.min(floor, y - terrainY(g, x, z))
    }
    if (key === 'animal') assert.ok(floor > 0.05, 'tail in terrain')
    else assert.ok(floor >= -0.001 && floor < 0.005, key + ' lift ' + floor)
    for (let j = 0; j < i; j++) {
      const hit = crossing(skins[j], skin)
      if (hit) assert.fail(`${t} ${hit.a} / ${hit.b} at ${hit.point.sub(basePoint).toArray()}`)
      count++
    }
  }
}
console.log(
  cpu ? 'mobile' : 'full',
  motions.size,
  'actors',
  soundtrack.length,
  'voices',
  count,
  'pairs checked'
)
