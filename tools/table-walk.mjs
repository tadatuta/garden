// Quick local check before assembling the three panels with tools/world.mjs.
// Verify every dice camera against the walkable footprint, including the
// way down from portrait height and the first step away from the crowd.
import assert from 'node:assert/strict'
import { PerspectiveCamera } from 'three'
import { ready, walker } from '../src/walker.js'
import { closeUps, bounds } from '../src/world/map.js'
import { grottoWalls } from '../src/world/garden.js'
import jug from '../src/world/scenes/dice.js'
import { tableCast } from './table-cast.mjs'

await ready
const { w, cpu } = tableCast()
w.bounds = bounds
grottoWalls(w)
jug(w)
for (const fn of w.animate) fn(0)
w.scene.updateMatrixWorld()
const camera = new PerspectiveCamera()
const routes = Object.entries(closeUps.dice)
const motor = walker(w, camera, routes[0][1])
const eye = camera.position
function clearance() {
  return Math.min(...w.blocks.map(([x, z, r]) => Math.hypot(x - eye.x, z - eye.z) - r))
}
for (const [name, start] of routes) {
  motor.arrive(start)
  motor.tick(0.25)
  assert(clearance() > 0.34 && Math.hypot(eye.x - start.x, eye.z - start.z) < 0.03, name + ' entrance')
  if (start.flight) {
    assert(motor.flying && Math.abs(eye.y - start.y) < 0.01, name + ' portrait')
    motor.toggleFlight()
    for (let j = 0; j < 160; j++) motor.tick(1 / 60)
    assert(!motor.flying && clearance() > 0.293 && eye.y < start.y - 1, name + ' landing')
  }
  const origin = eye.clone()
  motor.keys.add('KeyS')
  for (let i = 0; i < 65; i++) {
    motor.tick(1 / 60)
    assert(eye.y > 0.75 && eye.y < 46 && clearance() > 0.293, name + ' retreat')
  }
  motor.clear()
  assert(eye.distanceTo(origin) > 0.55, name + ' blocked')
}
motor.dispose()
console.log({ cpu, entrances: routes.length })
