import assert from 'node:assert/strict'
import * as T from 'three'
import { ready, walker } from '../src/walker.js'
await ready
const world = {
  ground: new T.PlaneGeometry(80, 80, 40, 40).rotateX(-Math.PI / 2),
  height: () => 0,
  blocks: [[0, -8, 1.2]],
  bounds: { xmin: -35, xmax: 35, zmin: -35, zmax: 35 },
}
const cam = new T.PerspectiveCamera()
const p = walker(world, cam, { x: 0, z: 6, pitch: 0 })
const wait = (n) => {
  for (let i = 0; i < n; i++) p.tick(1 / 60)
}
const eye = cam.position
wait(20)
assert(p.grounded)
const stand = eye.y
p.keys.add('KeyC')
wait(25)
assert(eye.y < stand - 0.55 && p.grounded)
p.clear()
wait(25)
assert(Math.abs(stand - eye.y) < 0.01)
p.keys.add('Space')
wait(20)
assert(!p.grounded && eye.y > stand + 0.82)
p.jump()
wait(70)
assert(p.grounded && Math.abs(stand - eye.y) < 0.01)
p.clear()
p.keys.add('ShiftLeft')
p.keys.add('KeyW')
wait(60)
assert(eye.z < -3.4)
wait(40)
assert(eye.z > -6.51)
p.clear()
p.toggleFlight()
p.keys.add('KeyE')
wait(50)
assert(p.flying && eye.y > 6)
p.clear()
p.keys.add('KeyW')
wait(18)
p.clear()
assert(Math.abs(eye.z + 8) < 1.4)
p.toggleFlight()
wait(200)
assert(!p.flying && p.grounded && Math.hypot(eye.x, eye.z + 8) > 1.5)
assert(Math.abs(stand - eye.y) < 0.03)
p.toggleFlight()
p.keys.add('KeyE')
p.keys.add('ShiftLeft')
wait(320)
assert(eye.y < 65 && eye.y > 63)
p.clear()
p.toggleFlight()
wait(445)
assert(p.grounded)
p.dispose()
console.log('Crouch, jump, sprint, collisions, flight, landing and bounds OK')
