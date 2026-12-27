import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { voices, locate } from '../src/acoustics.js'
import { conversations } from '../src/world/acting.js'
import { perform } from '../src/world/rig.js'
import { crackedEgg } from '../src/world/fruits.js'
import responses from '../src/world/scenes/egg.js'

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    cpu,
    scene: new T.Scene(),
    cast: [],
    animate: [],
    after: [],
    paints: [],
    blocks: [],
    r: randomSeed(7934),
    block(...args) {
      this.blocks.push(args)
    },
  }
  crackedEgg(w)
  responses(w)
  for (const fn of w.after) fn()
  w.scene.updateMatrixWorld()
  conversations(w)
  const butterfly = w.scene.getObjectByName('Бабочка на синем соцветии')
  const [left, right] = butterfly.children
  const sources = voices(w)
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
  const angles = []
  for (let k = 0; k <= 720; k++) {
    const t = (k * period) / 360
    for (const fn of w.animate) fn(t, eye)
    w.scene.updateMatrixWorld()
    perform(w, t, eye)
    assert(Math.abs(left.rotation.x + right.rotation.x) < 1e-9)
    if (k < 360) angles.push(right.rotation.x)
    else assert(Math.abs(right.rotation.x - angles[k % 360]) < 1e-9)
    for (const s of sources) assert(Number.isFinite(locate(s, pos).lengthSq()))
  }
  for (let cycle = 0; cycle < 3; cycle++) {
    const cue = cycle * 120 + Math.round((at * 120) / stroke)
    assert(angles[cue + 1] > angles[cue - 1])
  }
  console.log(cpu ? 'lite' : 'full', people.length, 'individual responses, six wing spreads')
}
