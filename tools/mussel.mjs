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
  for (let k = 0; k < 181; k++) {
    const t = k * 0.1
    for (const fn of w.animate) fn(t, eye)
    w.scene.updateMatrixWorld()
    perform(w, t, eye)
    if (t >= 2.7 && t <= 3.1) assert(passenger.fixation > 0.24)
    for (const [j, a] of [bearer, passenger].entries()) {
      for (const arm of a.body.arms) {
        point.fromArray(arm.knuckle).applyMatrix4(a.b[arm.finger]).applyMatrix4(a.o.matrixWorld)
        shell.worldToLocal(point)
        low[j] = Math.min(low[j], point.y)
        high[j] = Math.max(high[j], point.y)
        if (j === 0) assert(point.x < -2.45 && point.x > -3.7)
        else assert(point.x > 0 && point.x < 3.2)
      }
    }
  }
  console.log({ cpu, low, high })
  assert(low[0] > 2.16 && high[0] < 3.05)
  assert(low[1] > 2.05 && high[1] < 3.34)
}
