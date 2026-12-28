import assert from 'node:assert/strict'
import { Object3D, Scene } from 'three'
import { voices } from '../src/acoustics.js'
import { randomSeed } from '../src/paint.js'
import { beginScene, sceneRandom, resumeCast } from '../src/world/identity.js'
import { cueSpeed, cueOffset, crossedCue } from '../src/world/events.js'
import { attach, random } from '../src/world/rig.js'

for (const cpu of [true, false]) {
  const w = { cpu }
  beginScene(w, 'creation')
  for (let n = 0; n < 130; ++n) w.r()
  beginScene(w, 'garden')
  const legacy = randomSeed(cpu ? -96852383 : -889001623)
  for (let n = 0; n < 10; ++n) assert.equal(w.r(), legacy())
  const saved = sceneRandom('garden', cpu)
  beginScene(w, 'garden')
  assert.equal(w.r(), saved())
  assert.notEqual(sceneRandom('scenes/throne', cpu)(), sceneRandom('scenes/dice', cpu)())
}

// The first rider keeps the phase used in the actual procession, even
// though a workshop skips the preceding figures and the rest of Hell.
for (const preceding of [190, 194]) {
  const w = { scene: new Scene(), cast: [] }
  const add = (props = {}) => attach(w, new Object3D(), () => {}, props)
  beginScene(w, 'carousel')
  resumeCast(w, preceding, 18)
  assert.equal(add().id, preceding + 1)
  assert.equal(add({ additional: true }).id, 10019)
  add({ key: 'new-rider' })
  assert.equal(add().id, preceding + 2)
  resumeCast(w, 501, 28)
  assert.equal(add().id, 502)
  assert.equal(add({ additional: true }).id, 10029)
  assert.equal(w.cast.length, 6)
}

// Adding a named bird should not change numeric IDs, breathing phases or
// the pitch of either bank of existing actors, even across workshops.
function ensemble(keys) {
  const w = { scene: new Scene(), cpu: true }
  beginScene(w, 'garden')
  function add(props) {
    const o = new Object3D()
    o.name = 'Bird'
    w.scene.add(o)
    return attach(w, o, () => {}, { beast: { kind: 'bird' }, ...props })
  }
  const a = add({ u: 1057, v: 780 })
  assert.equal(a.key, 'garden/@1057,780')
  for (const key of keys) add({ key })
  add({ additional: true })
  beginScene(w, 'throne')
  add({ key: 'visitor' })
  add({})
  add({ additional: true })
  assert.throws(() => add({ key: 'visitor' }), /Duplicate actor/)
  assert.equal(new Set(w.cast.map((a) => a.key)).size, w.cast.length)
  return voices(w)
    .filter((s) => s.actor)
    .map(({ actor, id, pitch }) => [actor.key, actor.id, actor.phase, id, pitch])
    .sort()
}
const before = ensemble([])
const after = ensemble(['other', 'visitor'])
assert.deepEqual(
  before,
  after.filter(([key]) => before.some(([k]) => k === key))
)
assert.deepEqual(after, ensemble(['visitor', 'other']))
// A new architectural detail may precede a moving prop in traversal.
// Both the old numbering and the explicitly seeded call must survive.
function propVoices(keys) {
  const scene = new Scene()
  for (const key of [...keys, 'held', 'bird']) {
    const o = new Object3D()
    const props =
      key === 'held'
        ? { additional: true }
        : key === 'bird'
          ? { cue: [22, 3], cueSeed: 1305939 }
          : { key }
    o.name = key
    o.userData.foley = { profile: ['brush', 6, 0.08, 22, 1.1], ...props }
    scene.add(o)
  }
  return Object.fromEntries(
    voices({ scene, cast: [] })
      .filter((s) => s.detail)
      .map((s) => [s.object.name, [s.id, s.pitch, s.cueSeed]])
  )
}
const legacyProps = propVoices([])
const namedProps = propVoices(['test/shoot', 'test/hoop'])
assert.deepEqual(namedProps, propVoices(['test/hoop', 'test/shoot']))
assert.deepEqual(namedProps.held, legacyProps.held)
assert.deepEqual(namedProps.bird, legacyProps.bird)
assert.equal(namedProps.bird[2], 1305939)
assert.notEqual(namedProps['test/shoot'][0], namedProps['test/hoop'][0])
for (const [seed, cycle] of [
  [0, 0],
  [1, 1],
  [109, 7],
  [12090, 53],
]) {
  assert.equal(cueSpeed(seed, cycle), 0.975 + 0.05 * random(seed, cycle))
}
assert.equal(cueOffset(31.75, [32, 0], 1), -0.25)
assert.equal(cueOffset(32.25, [32, 0], 1), 0.25)
assert.equal(crossedCue(0.9, 1, 32, 1), 0)
assert.equal(crossedCue(31.99, 32.01, 32, 0), 1)
assert.equal(crossedCue(32, 32.01, 32, 0), null)
assert.equal(crossedCue(32, 32.01, 32, 0.01), 1)
assert.equal(cueOffset(32.01, [32, 0.01]), 0)
assert.equal(crossedCue(32.01, 32.02, 32, 0.01), null)
assert.equal(crossedCue(0, 33, 32, 1), null)
assert.equal(crossedCue(33, 33, 32, 1), null)
assert.equal(crossedCue(33, 0, 32, 1), null)
console.log('Stable actor and voice seeds, isolated scene streams, cue timing, pause and seek OK')
