import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { person } from '../src/world/people.js'
import { Model } from '../src/world/art.js'
import { solidField } from '../src/world/solids.js'
import { perform } from '../src/world/rig.js'
detail(true)
const w = { scene: new T.Scene(), paints: [null, new T.MeshBasicMaterial()], cpu: true, block() {} }
const actor = person(w, 900, 590, 1, 0, 'stand', 0, 0).actor
const eye = new T.Vector3(0, 2, 4)
w.scene.updateMatrixWorld()
perform(w, 0, eye)
const { id, wrist, elbow } = actor.body.arms[1]
const at = new T.Vector3(...wrist).applyMatrix4(actor.b[id + 1]).applyMatrix4(actor.o.matrixWorld)
const prop = new Model(w, 900, 590, 'Круглый плод')
prop.oval(at.toArray(), [0.123, 0.126, 0.127], 0x993322)
prop.place(1, 0, 0, 0)
w.scene.updateMatrixWorld()
solidField(w)
let worst = 0
for (let i = 0; i < 120; i++) {
  perform(w, i / 12, eye)
  assert.equal(actor.props.length, 1)
  const arm = new T.Line3(
    new T.Vector3(...elbow).applyMatrix4(actor.b[id + 1]).applyMatrix4(actor.o.matrixWorld),
    new T.Vector3(...wrist).applyMatrix4(actor.b[id + 1]).applyMatrix4(actor.o.matrixWorld)
  )
  const gap = arm.closestPointToPoint(at, true, new T.Vector3()).distanceTo(at)
  worst = Math.max(worst, 0.123 + 0.041 - gap)
}
console.log('Hand and round fruit, penetration', worst)
assert(worst < 0.001)
