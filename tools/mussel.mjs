import { surface, partition } from './mesh-contact.mjs'
import assert from 'node:assert/strict'
import * as T from 'three'
import { mussel } from '../src/world/fruits.js'
import lid from '../src/world/scenes/mussel.js'
import { perform } from '../src/world/rig.js'
import { detail } from '../src/forms.js'

// Check the two sides of the hinge and the position of the rider's
// knuckles over several breaths. Use valve space, independent of camera.
for (const cpu of [true, false]) {
  detail(cpu)
  const w = { cpu, scene: new T.Scene(), paints: [], animate: [], block() {} }
  mussel(w)
  lid(w)
  const shell = w.scene.getObjectByName('Две створки мидии')
  const [bearer, passenger] = w.cast
  const eye = new T.Vector3(-16, 2.3, 26),
    point = new T.Vector3()
  const low = [Infinity, Infinity],
    high = [-Infinity, -Infinity]
  const hinge = shell.getObjectByName('Верхняя створка мидии')
  const [period, cue] = hinge.userData.foley.cue
  assert.equal(period, 12.8)
  const surfaces = [
    surface(shell),
    surface(hinge),
    surface(bearer.o, bearer.b),
    surface(passenger.o, passenger.b),
  ]
  const collisions = surfaces.map((mesh) => partition(mesh))
  const angles = []
  for (let k = 0; k <= 512; k++) {
    const t = k / 20
    for (const fn of w.animate) fn(t, eye)
    const angle = hinge.rotation.z
    if (k < 256) angles.push(angle)
    else assert(Math.abs(angle - angles[k % 256]) < 1e-10)
    if (k % 256 === 0) assert.equal(angle, 0)
    if (k === Math.round(cue * 20)) assert(angle > 0)
    w.scene.updateMatrixWorld()
    perform(w, t, eye)
    if (k % 4 === 0) {
      for (const mesh of surfaces) mesh.skin()
      for (let i = 2; i < 4; i++)
        for (let j = 0; j < i; j++) {
          assert.equal(collisions[i](surfaces[j]), undefined, 'surface ' + i + ' hits ' + j + ' at ' + t)
        }
    }
    if (t % period >= 2.7 && t % period <= 3.1) assert(passenger.fixation > 0.24)
    for (const [j, a] of [bearer, passenger].entries()) {
      for (const arm of a.body.arms) {
        point.fromArray(arm.knuckle).applyMatrix4(a.b[arm.finger]).applyMatrix4(a.o.matrixWorld)
        shell.worldToLocal(point)
        low[j] = Math.min(low[j], point.y)
        high[j] = Math.max(high[j], point.y)
        if (j === 0) assert(point.x < -2.45 && point.x > -3.7)
        else if (arm === passenger.body.arms[0]) {
          assert(Math.abs(point.x + 1.1) < 0.08 && Math.abs(point.z - 1.41) < 0.08, point.toArray())
        } else assert(Math.abs(point.x - 1.44) < 0.1 && Math.abs(point.z - 0.03) < 0.1, point.toArray())
      }
    }
  }
  console.log({ cpu, low, high })
  assert(low[0] > 2.16 && high[0] < 3.05)
  assert(low[1] > 2.05 && high[1] < 3.34)
}
