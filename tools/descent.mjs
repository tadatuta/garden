import assert from 'node:assert/strict'
import { PerspectiveCamera, Scene } from 'three'
import { walker, ready } from '../src/walker.js'
import { detail } from '../src/forms.js'
import { views, bounds, height, closeUps } from '../src/world/map.js'
import { terrainY } from '../src/world/grove.js'
import { land } from '../src/world/land.js'
import { beginScene } from '../src/world/identity.js'
import { trail } from '../src/world/descent.js'

await ready
const cpu = !process.argv.includes('--full')
detail(cpu)
const blocks = []
const w = { cpu, scene: new Scene(), blocks, height, bounds, block: (...a) => blocks.push(a) }
beginScene(w, 'land')
land(w)
const camera = new PerspectiveCamera()
const player = walker(w, camera, views.world)
const eye = camera.position
const ground = (x, z) => terrainY(w.ground, x, z)
const tick = () => player.tick(1 / 60)
player.tick(0.25)
const initial = eye.clone()
let low = Infinity,
  high = -Infinity,
  steepest = 0,
  loose = 0
for (let z = 52.25; z < 104; z += 0.125) {
  const x = trail(z)
  for (const u of [0, x, x - 0.45, x + 0.45]) {
    const grade =
      Math.hypot(ground(u + 0.02, z) - ground(u - 0.02, z), ground(u, z + 0.02) - ground(u, z - 0.02)) /
      0.04
    steepest = Math.max(steepest, grade)
  }
}
player.keys.add('KeyW')
for (let i = 0; i < 892; i++) {
  tick()
  const gap = eye.y - ground(eye.x, eye.z)
  low = Math.min(low, gap)
  high = Math.max(high, gap)
  if (!player.grounded) loose++
}
console.log({ initial: initial.toArray(), bottom: eye.toArray(), steepest, low, high, loose })
assert.equal(loose, 0)
assert(initial.y > 33 && eye.z < 50 && eye.y < 3)
assert(steepest < Math.tan(0.83) && low > 1.47 && high < 2.08)
player.clear()
player.keys.add('KeyS')
for (let i = 0; i < 1900 && eye.z < 103.7; i++) tick()
console.log('Return', eye.toArray())
assert(eye.z > 103.65)
const trunks = blocks.filter(([, z]) => z > 52)
assert(trunks.length >= 8)
for (const [x, z, r] of trunks) {
  assert(Math.abs(x - trail(z)) > r + 1.4)
}
const [x, z, r] = trunks[0]
player.arrive({ x, z: z + 1.85 })
player.keys.add('KeyW')
let closest = Infinity
for (let i = 0; i < 76; i++) {
  tick()
  closest = Math.min(closest, Math.hypot(eye.x - x, eye.z - z))
}
assert(closest > r + 0.27 && closest < r + 0.39, 'Expected contact with the uphill trunk')
// A clear shot from the air can still leave the walker stuck on a
// steep bank. Catch the exposed landings before building the crowd.
for (const point of [
  closeUps.treeman.lanternDoor,
  closeUps.treeman.ewer,
  closeUps.treeman.key,
  closeUps.horizon.gold,
]) {
  player.arrive(point)
  player.tick(0.25)
  player.toggleFlight()
  for (let i = 0; i < 160; i++) tick()
  assert(!player.flying && player.grounded, point.name + ' landing')
  const from = eye.clone()
  player.keys.add('KeyS')
  for (let i = 0; i < 65; i++) tick()
  assert(eye.distanceTo(from) > 0.55, point.name + ' exit')
}
player.dispose()
