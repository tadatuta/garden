// Left of the pale fish. The two pink fruits have different supports:
// one touches the elbow and one the fingers of the opposite sitter.
import assert from 'node:assert/strict'
import * as T from 'three'
import { voices } from '../src/acoustics.js'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { lawnPair } from '../src/world/garden.js'
import { terrainY } from '../src/world/grove.js'
import { height } from '../src/world/map.js'
import { person } from '../src/world/people.js'
import { perform } from '../src/world/rig.js'
import { surface, partition, gap } from './mesh-contact.mjs'

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    height,
    scene: new T.Scene(),
    cast: Array(546),
    paints: [],
    after: [],
    animate: [],
    r: randomSeed(7934),
    blocks: [],
    block(...p) {
      this.blocks.push(p)
    },
  }
  w.ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
  const pos = w.ground.attributes.position
  for (let i = 0; i < pos.count; i++) pos.setY(i, height(pos.getX(i), pos.getZ(i)))
  const listener = person(w, 851, 810, 2.04, 0, 'kneel', 1)
  const sitter = person(w, 820, 830, 2.04, 0, 'sit', 2)
  const { fruit, mottled, cherry } = lawnPair(w, listener, sitter)
  w.cast = w.cast.filter(Boolean)
  w.scene.updateMatrixWorld()
  const sources = voices(w)
  for (const a of w.cast) {
    const s = sources.find((s) => s.actor === a)
    assert.equal(s.bone, a.b[a.body.face.slot])
    assert.deepEqual(s.cue, [a.body.face.breathPeriod, a.body.face.breathAt - 0.29])
  }
  function inspect(o) {
    const mesh = surface(o, o.actor?.b)
    const hits = partition(mesh)
    mesh.skin()
    return { mesh, hits }
  }
  const left = inspect(sitter),
    right = inspect(listener)
  const held = inspect(sitter.getObjectByName('Вишня в правой руке'))
  const rests = [fruit, mottled, cherry].map(inspect)
  for (const { mesh } of rests) {
    let low = Infinity
    for (const p of mesh.points) low = Math.min(low, p.y - terrainY(w.ground, p.x, p.z))
    assert(low >= 0 && low < 0.008, 'Fruit clearance ' + low)
  }
  const eye = new T.Vector3(-12.26, 2.69, 41.5)
  const target = new T.Vector3()
  let elbow = 0,
    palm = 0
  for (let i = 0; i <= 56; i++) {
    const t = i * 0.61
    perform(w, t, eye)
    w.scene.updateMatrixWorld()
    for (const { mesh } of [left, right, held]) mesh.skin()
    const checks = [
      [left, right],
      [left, held],
      [right, held],
    ]
    for (const prop of rests) checks.push([left, prop], [right, prop])
    for (const [a, b] of checks) {
      const hit = a.hits(b.mesh)
      if (hit) assert.fail(hit.a + ' and ' + hit.b + ' at ' + t + ' ' + hit.point.toArray())
    }
    listener.actor.focusTarget(target)
    assert(held.mesh.box.containsPoint(target))
    if (!i) palm = gap(left.mesh, 18, rests[0].mesh)
    if (i % 4 === 0)
      elbow = Math.max(
        elbow,
        Math.min(gap(right.mesh, 16, rests[1].mesh), gap(right.mesh, 17, rests[1].mesh))
      )
  }
  console.log(cpu ? 'lite' : 'full', { palm, elbow })
  assert(palm < 0.012 && elbow < 0.03)
}
