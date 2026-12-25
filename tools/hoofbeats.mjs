import assert from 'node:assert/strict'
import { Group, PerspectiveCamera } from 'three'
import { hoofbeats } from '../src/acoustics.js'

const camera = new PerspectiveCamera()
camera.position.z = 2
const feet = [true, false].flatMap((hind) =>
  [-1, 1].map((d) => ({ x: hind ? -0.696 : 0.669, hind, d, z: 0.262 * d }))
)
const groups = [6, -3].map((x) => {
  const group = new Group(),
    o = new Group()
  group.position.x = x
  group.add(o)
  o.actor = { o, phase: 0, pace: Math.PI * 2, length: 0.8, beast: { kind: 'horse', feet } }
  return group
})
const check = (start, end) => {
  const heard = []
  hoofbeats(groups, camera, start, end, (gain, side, at) => heard.push([gain, side, at]))
  return heard
}
assert.deepEqual(check(0.41, 0.49), [])
const left = check(0.49, 0.52)
assert.equal(left.length, 2)
assert(left.every(([gain, side]) => gain > 0 && side < 0))
assert.notEqual(left[0][2], left[1][2])
assert.notDeepEqual(check(0.98, 1.03), left)
camera.rotation.y = Math.PI
assert(check(0.49, 0.51).every(([, side]) => side > 0))
camera.position.y = 32
assert.deepEqual(check(0.49, 0.51), [])
camera.position.y = 0
assert.deepEqual(check(0.19, 2.15), [])
console.log('Nearest diagonal pair, second stride, bearing, flight and pause verified')
