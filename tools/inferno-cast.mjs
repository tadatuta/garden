import assert from 'node:assert/strict'
import { Group, PerspectiveCamera, Scene, Vector3 } from 'three'
import { detail } from '../src/forms.js'
import { bearing, voices, locate } from '../src/acoustics.js'
import { instruments } from '../src/world/hell.js'
import { harp } from '../src/world/instruments.js'
import { drones, huntsman, huntingCall } from '../src/world/revels.js'
import { X, Z } from '../src/world/map.js'

detail(true)
const events = []
const w = {
  cpu: true,
  scene: new Scene(),
  animate: [],
  paints: [],
  block() {},
  cue(name, o) {
    if (name === 'horn') {
      assert.equal(o, w.resonators.horn)
      events.push(o.getWorldPosition(new Vector3()))
    }
  },
}
harp(w)
instruments(w)
const tavern = new Group()
tavern.position.set(X(1551), 0, Z(524))
tavern.scale.setScalar(0.95)
w.scene.add(tavern)
drones(w, tavern)
huntingCall(w, huntsman(w))
const frame = (t) => {
  for (const f of w.animate) f(t)
  for (const a of w.cast) a.update(a, t)
  w.scene.updateMatrixWorld()
}
frame(0)
const players = voices(w)
const camera = new PerspectiveCamera()
camera.position.set(48, 2, 26)
for (const id of ['harp', 'lute', 'wheel', 'reed', 'bagpipe']) {
  const node = w.resonators[id]
  const sources = players.filter((v) => v.object === node)
  assert.equal(sources.length, 1, id)
  const p = locate(sources[0], new Vector3())
  assert(p.distanceTo(node.getWorldPosition(new Vector3())) < 1e-7)
  const side = bearing(camera, p, sources[0].range).side
  camera.rotation.y = Math.PI
  const opposite = bearing(camera, p, sources[0].range).side
  assert(Math.abs(side + opposite) < 1e-7, id)
  camera.rotation.y = 0
  assert((['harp', 'lute'].includes(id) ? -side : side) > 0.05, id)
}
assert.equal(w.cast.length, 2)
for (const a of w.cast) {
  assert(players.some((v) => v.actor === a && v.bone === a.b[a.face.slot]))
  assert(a.b.every((b) => b.elements.every(Number.isFinite)))
}
for (const id of ['harp', 'lute']) {
  const source = w.resonators[id]
  const o = source.parent.children.find((s) => s.name.startsWith('Струны'))
  const p = o.geometry.attributes.position
  const rest = p.array.slice()
  source.vibration = 1
  frame(0.4)
  assert(p.array.some((x, i) => Math.abs(x - rest[i]) > 0.005))
  assert.equal(p.getX(0), rest[0])
  assert.equal(p.getX(p.count - 1), rest[rest.length - 3])
  source.vibration = 0
  frame(0.4)
  assert.deepEqual(p.array, rest)
}
for (const [key, name] of [
  ['wheel', 'Рукоятка лиры'],
  ['bagpipe', 'Бурдоны волынки'],
  ['reed', 'Рука в раструбе шалмея'],
]) {
  const node = w.scene.getObjectByName(name)
  const original = node.matrixWorld.clone()
  w.resonators[key].vibration = 1
  frame(0.4)
  assert(!node.matrixWorld.equals(original), name)
  w.resonators[key].vibration = 0
  frame(0.4)
  assert(node.matrixWorld.equals(original), name)
}
for (const t of [2, 2.17, 9, 14.16, 102, 0]) frame(t)
assert.equal(events.length, 2)
assert(events[0].distanceTo(events[1]) > 0.02)
console.log('Five instrument anchors, reversed bearings, fixed string ends and two horn calls')
