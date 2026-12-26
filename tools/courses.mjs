// Grip in the local harp frame. Exercise arm IK and the final clearance
// pass together, including the forehead moving between the two forearms.
import assert from 'node:assert/strict'
import { Scene, Vector3 } from 'three'
import { detail } from '../src/forms.js'
import { harpFigure } from '../src/world/harpFigure.js'
import { perform } from '../src/world/rig.js'

for (const cpu of [true, false]) {
  detail(cpu)
  const w = { cpu, scene: new Scene(), paints: [], animate: [], block() {}, cast: [] }
  const o = harpFigure(w)
  const { b, body } = o.actor
  w.scene.updateMatrixWorld()
  const positions = []
  const eye = o.position.clone()
  let drift = 0,
    angle = 0,
    gap = 0
  for (let j = 0; j <= 300; j++) {
    perform(w, j * 0.079, eye)
    for (const { id, shoulder, elbow, wrist, knuckle } of body.arms) {
      const at = (x, i) => new Vector3(...x).applyMatrix4(b[i])
      const E = at(elbow, id + 1),
        W = at(wrist, id + 2),
        K = at(knuckle, id + 2)
      positions[id] ??= W.clone()
      drift = Math.max(drift, W.distanceTo(positions[id]) * o.scale.y)
      angle = Math.max(angle, (W.clone().sub(E).angleTo(K.sub(W)) * 180) / Math.PI)
      gap = Math.max(
        gap,
        E.distanceTo(at(elbow, id)),
        W.distanceTo(at(wrist, id + 1)),
        at(shoulder, id).distanceTo(at(shoulder, 2))
      )
    }
  }
  console.log(cpu ? 'lite' : 'full', { angle, drift, gap })
  assert(angle < 34 && gap < 0.001 && drift < 0.001)
}
