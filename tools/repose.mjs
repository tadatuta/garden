import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { createScene } from './lib/scene.js'
import { surface, partition, assertClear } from './lib/contacts.mjs'
import { gap } from './mesh-contact.mjs'
import { voices, locate } from '../src/acoustics.js'
import { period } from '../src/world/cycle.js'

import { reposeScale } from '../src/world/abyss/repose.js'

const cpu = !process.argv.includes('--full')
const w = createScene('throne', { cpu })
const actor = w.cast.find((a) => a.key === 'scenes/throne/reclining-witness')
assert(actor)
const { o, b, face } = actor
const voice = voices(w).find((s) => s.actor === actor)
assert.equal(voice.bone, b[face.slot])
const bed = w.scene.getObjectByName('Складки под локтем')
w.pose(0)
const sheet = surface(bed)
const textile = partition(sheet)
sheet.skin()
const body = surface(o, b)
body.skin()
const arm = { tris: body.tris.filter((q) => q.bone === 13) }
const cheek = { tris: body.tris.filter((q) => q.bone >= 3 && q.bone <= 12) }
const skin = partition(arm)
partition(cheek)
const origin = new Vector3()
const first = b.map((v) => v.clone())
const near = gap(cheek, 3, arm)
const elbow = gap(arm, 13, sheet)
assert(near < 0.0015 * reposeScale && elbow < 0.001 * reposeScale, 'unsupported head or elbow')
assertClear(textile(arm), 0)
assertClear(skin(cheek), 0)
// Only the eyelids and lips move on the head. The supporting palm and
// temple stay in the same frame through both plunges, even at full inhale.
let breath = 0
for (let i = 0; i <= period * 20; i++) {
  const t = i / 20
  actor.update(actor, t)
  for (const j of [3, 13]) assert(first[j].equals(b[j]), 'sliding support at ' + t)
  breath = Math.max(breath, b[14].elements[14])
  assert(
    locate(voice, origin).distanceTo(new Vector3(...face.origin).applyMatrix4(o.matrixWorld)) <
      0.15 * reposeScale
  )
}
assert(breath > 0.006)
for (const [i, v] of first.entries()) assert(v.equals(b[i]), 'loop ' + i)
for (const t of [0, face.breathAt, period]) {
  w.pose(t)
  body.skin()
  for (const other of w.cast) {
    if (
      other === actor ||
      !['У края ямы · чревоугодие', 'Счётчица монет', 'Молодой меняла со слухом на золото'].includes(
        other.o.name
      )
    )
      continue
    const figure = surface(other.o, other.b)
    figure.skin()
    if (!figure.box.intersectsBox(sheet.box)) continue
    partition(figure)
    assertClear(textile(figure), t)
  }
}
console.log(
  cpu ? 'lite' : 'full',
  'cheek and elbow gaps in mm',
  near * 1000,
  elbow * 1000,
  'breath and return OK'
)
