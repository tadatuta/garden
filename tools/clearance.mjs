import * as T from 'three'
import assert from 'node:assert/strict'
import { detail } from '../src/forms.js'
import { person } from '../src/world/people.js'
import { perform } from '../src/world/rig.js'
detail(true)
const w = { cpu: true, scene: new T.Scene(), paints: [], block() {} }
const poses = ['stand', 'open', 'bend', 'kneel', 'swim', 'ride', 'sit', 'guard', 'lift', 'reach']
for (const [i, pose] of poses.entries()) {
  for (const d of [-1, 1]) person(w, 900 + 3.8 * d, 590 + i * 19, 1, -d * 1.52, pose, 0, 0)
}
w.scene.updateMatrixWorld()
const eye = new T.Vector3(0, 1.6, 4),
  p = new T.Vector3(),
  q = new T.Vector3(),
  u = new T.Vector3()
const segment = new T.Line3(p, q)
let foreign = 0,
  deep = 0
const order = {},
  otherCentre = new T.Vector3(),
  inverse = new T.Matrix4()
let samples = 0,
  worst = 0,
  short = 0
for (let frame = 0; frame < 144; frame++) {
  perform(w, frame * 0.19, eye)
  for (const a of w.cast) {
    for (const m of a.b) assert(m.elements.every(Number.isFinite))
    for (const { id, elbow, wrist, knuckle, shoulder } of a.body.arms) {
      // A neighbour must see the anchored socket even when this arm
      // cannot turn any farther. Test the actual pose in world space.
      const socket = u.fromArray(shoulder).applyMatrix4(a.b[id]).applyMatrix4(a.o.matrixWorld)
      assert(
        a.outline.some((ball) => ball.centre.distanceToSquared(socket) < 1e-10),
        'unprotected shoulder'
      )
      for (const [i, start, end, r] of [
        [id, shoulder, elbow, 0.049],
        [id + 1, elbow, wrist, 0.044],
        [id + 2, wrist, knuckle, 0.034],
      ]) {
        p.fromArray(start).applyMatrix4(a.b[i])
        q.fromArray(end).applyMatrix4(a.b[i])
        const length = u.fromArray(start).distanceTo(new T.Vector3(...end))
        assert(Math.abs(length - p.distanceTo(q)) < 0.056 * length)
        if (i !== id) assert(p.distanceTo(u.fromArray(start).applyMatrix4(a.b[i - 1])) < 0.024)
        const b = w.cast[(a.id - 1) ^ 1]
        inverse.copy(a.o.matrixWorld).invert()
        for (const ball of b.shell) {
          otherCentre.copy(ball.centre).applyMatrix4(inverse)
          segment.closestPointToPoint(otherCentre, true, u)
          const depth = (ball.radius * b.size) / a.size + r - u.distanceTo(otherCentre)
          if (depth > 0.001) {
            foreign++
            order[a.pose] = (order[a.pose] || 0) + 1
            deep = Math.max(deep, depth)
          }
        }
        for (const { local, radius } of a.shell) {
          segment.closestPointToPoint(local, true, u)
          const depth = radius + r - u.distanceTo(local)
          // Contact right at the shoulder socket is intentional.
          if (depth > 0.001 && (i !== id || u.distanceTo(p) > 0.0001)) short++
          worst = Math.max(worst, depth)
          samples++
        }
      }
    }
  }
}
console.log({ samples, worst, short, foreign, deep, order })
assert.equal(foreign, 0, 'arm inside another figure')
assert.equal(short, 0, 'arm crossed torso outside its socket')
