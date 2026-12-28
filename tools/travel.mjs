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

// The moving body must block a sprint and release the same path as soon
// as it moves away. Exercise both the walker disc and the mount's head.
for (const mounted of [false, true]) {
  const o = new T.Group()
  if (mounted) o.rotation.y = -Math.PI / 2
  const cast = [{ o, radius: 0.61 }]
  const scene = mounted ? { mounts: [o] } : { walkingCast: cast, walkers: cast }
  const motor = walker({ ...world, ...scene }, cam, { x: 0, z: 5, pitch: 0 })
  motor.keys.add('KeyW')
  motor.keys.add('ShiftLeft')
  const contact = mounted ? 1.34 + 0.37 + 0.31 : 0.61 + 0.31
  for (let i = 0; i < 40; i++) {
    motor.tick(1 / 60)
    assert.ok(cam.position.z >= contact - 0.01)
  }
  assert.ok(cam.position.z < contact + 0.05)
  o.position.x = 5
  for (let i = 0; i < 32; i++) motor.tick(1 / 60)
  assert.ok(cam.position.z < -1.5)
  motor.dispose()
}
console.log('Moving pedestrians and mounts block and release the player path')
// In posed mode nobody is walking, but the same people still block arrivals.
const guest = new T.Group()
const shared = { ...world, walkingCast: [{ o: guest, radius: 0.61 }], walkers: [] }
const arrival = walker(shared, cam, { x: 0, z: 0 })
arrival.tick(0.1)
assert.ok(Math.hypot(cam.position.x, cam.position.z) > 1)
arrival.dispose()

// Mixing map flights, crouching and a sprint must match a fresh entrance.
const next = new T.PerspectiveCamera()
const reused = walker(shared, cam, { x: 0, z: 6 })
for (let cycle = 0; cycle < 6; cycle++) {
  guest.position.x = cycle % 2 ? 0 : 5
  reused.toggleCrouch()
  reused.keys.add('KeyW')
  reused.stick.x = 0.6
  reused.tick(0.35)
  if (cycle % 2 === 0) {
    reused.toggleFlight()
    reused.toggleFlight()
    reused.tick(0.019)
  }
  const spot =
    cycle % 3 === 1
      ? { x: 2, y: 6, z: 6, flight: true, yaw: 0.6, pitch: -0.23 }
      : { x: 0, z: 0, yaw: 0.3 }
  reused.arrive(spot)
  const fresh = walker(shared, next, spot)
  assert.equal(reused.keys.size, 0)
  assert(!reused.crouched && !reused.stick.x && !reused.stick.y)
  for (let f = 0; f < 90; f++) {
    if (f === 20) for (const motor of [fresh, reused]) motor.keys.add('KeyS')
    for (const motor of [fresh, reused]) motor.tick(1 / 60)
    assert.equal(reused.grounded, fresh.grounded)
    assert.equal(reused.flying, fresh.flying)
    assert(cam.position.distanceTo(next.position) < 0.0001)
    assert(cam.quaternion.angleTo(next.quaternion) < 0.0001)
  }
  fresh.dispose()
}
reused.dispose()
console.log('Repeated map arrivals agree with fresh physics worlds')
