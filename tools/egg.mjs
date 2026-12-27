import { solidField } from '../src/world/solids.js'
import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { voices, locate } from '../src/acoustics.js'
import { conversations } from '../src/world/acting.js'
import { surface, partition } from './mesh-contact.mjs'
import { height } from '../src/world/map.js'
import { terrainY } from '../src/world/grove.js'
import { arrange } from '../src/world/arrangement.js'
import { perform } from '../src/world/rig.js'
import { crackedEgg } from '../src/world/fruits.js'
import responses from '../src/world/scenes/egg.js'

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    scene: new T.Scene(),
    height,
    cast: Array(429).fill(null),
    animate: [],
    after: [],
    paints: [],
    blocks: [],
    r: randomSeed(7934),
    block(...args) {
      this.blocks.push(args)
    },
  }
  // Match the triangulation under the ridge rather than the smooth height field.
  w.ground = new T.PlaneGeometry(192, 204, 256, 272).rotateX(-Math.PI / 2).translate(0, 0, 16)
  const p = w.ground.attributes.position
  for (let i = 0; i < p.count; i++) p.setY(i, height(p.getX(i), p.getZ(i)))
  crackedEgg(w)
  w.cast = w.cast.slice(429)
  responses(w)
  for (const fn of w.after) fn()
  arrange(w)
  w.scene.updateMatrixWorld()
  // Both thistles are on the outside. Their untransformed seed heads
  // used to register as large obstacles between the legs inside the egg.
  const shellForms = w.forms.find((f) => f.mesh.name === 'Треснувшее яйцо')
  for (const centre of [
    [-1.496, 6.603, 0.467],
    [3.273, 0.596, 2.426],
  ]) {
    assert(
      shellForms.solids.some(
        (s) => s.radius > 0.3 && new T.Vector3(...s.centre).distanceTo(new T.Vector3(...centre)) < 1e-5
      )
    )
  }
  solidField(w)
  conversations(w)
  const butterfly = w.scene.getObjectByName('Бабочка на синем соцветии')
  const [left, right] = butterfly.children
  const sources = voices(w)
  const wing = sources.find((s) => s.object?.name === 'Маховые перья синицы')
  assert.deepEqual(wing.cue, [8, 5.14])
  assert.equal(sources.filter((s) => s.detail).length, 1)
  const [stroke, at] = sources.find((s) => s.object === butterfly).cue
  const people = w.cast.filter((a) => a.body)
  assert.equal(people.length, 5)
  const period = stroke * 3
  const timings = new Set()
  for (const a of people) {
    const { face } = a.body
    const sound = sources.find((s) => s.actor === a)
    assert.equal(sound.bone, a.b[face.slot])
    assert.equal(sound.cue[0], period)
    assert(Math.abs(a.study(sound.cue[1] + 0.29).breath) > 0.1)
    assert.notEqual(face, a.o.geometry.sitter.face)
    timings.add(sound.cue[1])
  }
  assert.equal(timings.size, 5)
  const pos = new T.Vector3()
  const eye = butterfly.position.clone().add(new T.Vector3(1, -5, 4))
  const shell = w.scene.getObjectByName('Треснувшее яйцо')
  const meshes = [surface(shell), ...people.map((a) => surface(a.o, a.b))]
  const tests = meshes.map((m) => partition(m))
  meshes[0].skin()
  const watched = new Set()
  const angles = []
  for (let k = 0; k <= 720; k++) {
    const t = (k * period) / 360
    for (const fn of w.animate) fn(t, eye)
    w.scene.updateMatrixWorld()
    perform(w, t, eye)
    for (const a of people) if (a.fixation > 0.04) watched.add(a)
    if (k % 12 === 0)
      for (let i = 1; i < meshes.length; i++) {
        const m = meshes[i]
        m.skin()
        for (let j = 0; j < i; j++) {
          const hit = tests[i](meshes[j])
          if (hit)
            assert.fail(
              people[i - 1].id +
                ' hits ' +
                (j ? people[j - 1].id : 'shell') +
                ' at ' +
                t +
                ' ' +
                hit.point.sub(shell.position).toArray()
            )
        }
        let gap = Infinity
        for (const v of m.points) gap = Math.min(gap, v.y - terrainY(w.ground, v.x, v.z))
        assert(gap >= -0.001 && gap < 0.012, people[i - 1].id + ' ground ' + gap + ' t=' + t)
      }
    assert(Math.abs(left.rotation.x + right.rotation.x) < 1e-9)
    if (k < 360) angles.push(right.rotation.x)
    else assert(Math.abs(right.rotation.x - angles[k % 360]) < 1e-9)
    for (const s of sources) assert(Number.isFinite(locate(s, pos).lengthSq()))
  }
  for (const a of people) if (a.focusTarget) assert(watched.has(a), a.id + ' gaze')
  for (let cycle = 0; cycle < 3; cycle++) {
    const cue = cycle * 120 + Math.round((at * 120) / stroke)
    assert(angles[cue + 1] > angles[cue - 1])
  }
  console.log(cpu ? 'lite' : 'full', people.length, 'individual responses, six wing spreads')
}
