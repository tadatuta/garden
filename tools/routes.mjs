import { walker, ready } from '../src/walker.js'
import { perch, point, project, waterline } from '../src/cove/studio.js'
import { glimpses } from '../src/cove/register.js'
import { createScene } from '../src/game.js'
import * as T from 'three'
import assert from 'node:assert/strict'
await ready
for (const [u, v, d] of [
  [349, 447, 9.4],
  [1141, 674, 9.23],
  [99, 1203, 5.02],
]) {
  const p = project(point(u, v, d))
  assert.ok(Math.hypot(u - p[0], v - p[1], d - p[2]) < 1e-7)
  assert.ok(Math.abs(point(u, v + 500, waterline(v + 500)).y) < 1e-6)
}
function checkCove(world) {
  let near = Infinity,
    far = -Infinity
  const sitters = []
  world.rookery.updateWorldMatrix(true, true)
  world.rookery.traverse((o) => {
    if (o.name.endsWith(' · голова') && o.parent.isMesh) sitters.push(o)
    if (!o.geometry) return
    o.geometry.computeBoundingBox()
    const box = o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld)
    near = Math.min(near, box.min.z)
    far = Math.max(far, box.max.z)
    for (const attribute of Object.values(o.geometry.attributes))
      assert.ok(attribute.array.every(Number.isFinite), o.name)
  })
  assert.ok(far - near > 10)
  assert.ok(sitters.length >= 16)
  const witness = sitters.find((o) => o.name.startsWith('Слушатель на крыле'))
  const eye = witness.getWorldPosition(new T.Vector3()).add(new T.Vector3(-0.43, 0.02, 0.92))
  for (const time of [0, 1, 1.5, 2.3, 4.4, 8.1]) {
    for (const fn of world.animate) fn(time, eye)
    world.rookery.updateMatrixWorld()
    for (const head of sitters) assert.ok(head.matrixWorld.elements.every(Number.isFinite))
  }
  assert.ok(world.nextCoveLook > 1)
  console.log(sitters.length, 'articulated portraits in the cove')
  for (const [name, start] of Object.entries(glimpses)) {
    const camera = new T.PerspectiveCamera()
    const p = walker(world, camera, start)
    p.tick(0.25)
    const eye = camera.position
    const free = () => Math.min(...world.blocks.map(([x, z, r]) => Math.hypot(eye.x - x, eye.z - z) - r))
    assert.ok(free() > 0.34 && Math.hypot(eye.x - start.x, eye.z - start.z) < 0.01, name)
    for (const key of ['KeyW', 'KeyS']) {
      const origin = eye.clone()
      p.keys.add(key)
      for (let j = 0; j < 135; j++) {
        p.tick(1 / 60)
        assert.ok(free() > 0.299 && eye.y > 0.85 && eye.y < 3, name + ' ' + key)
      }
      p.clear()
      const required = key === 'KeyW' ? (name === 'channel' ? 2.35 : 0.76) : 1.14
      assert.ok(eye.distanceTo(origin) > required, name + ' blocked ' + key)
    }
    p.dispose()
  }
  for (const [lateral, steps, x, z] of [
    // A short sidestep skirts the berry. The straight line is now blocked.
    [26, 348, 0.94, -33.79],
    [-65, 411, -3.12, -34.37],
    [110, 348, 6.21, -35.43],
  ]) {
    const camera = new T.PerspectiveCamera()
    const p = walker(world, camera, perch)
    p.tick(0.25)
    assert.ok(Math.abs(camera.position.y - perch.y) < 0.02)
    for (const [key, n] of [
      [lateral < 0 ? 'KeyA' : 'KeyD', Math.abs(lateral)],
      ['KeyW', steps],
    ]) {
      p.keys.add(key)
      for (let i = 0; i < n; i++) p.tick(1 / 60)
      p.clear()
    }
    assert.ok(
      Math.hypot(camera.position.x - x, camera.position.z - z) < 0.8,
      JSON.stringify(camera.position)
    )
    assert.ok(camera.position.y > 0.85 && camera.position.y < 1.5)
    p.dispose()
  }
}
for (const cpu of [true, false])
  for (const zone of [1, 0, 2]) {
    const world = createScene({ render() {}, setRenderTarget() {} }, zone, cpu)
    if (zone === 1) checkCove(world)
    const go = (start, dir) => {
      const camera = new T.PerspectiveCamera()
      const p = walker(world, camera, start)
      p.keys.add(dir < 0 ? 'KeyA' : 'KeyD')
      for (let i = 0; i < 25 * 60 && dir * camera.position.x < 28.5; i++) p.tick(1 / 60)
      assert.ok(Number.isFinite(camera.position.y) && camera.position.y > 0)
      p.dispose()
      return dir * camera.position.x > 28.49
    }
    if (zone !== 0) assert.ok(go(undefined, -1))
    if (zone !== 2) assert.ok(go(undefined, 1))
    if (zone !== 0) assert.ok(go({ x: 0, z: 9 }, -1))
    if (zone !== 2) assert.ok(go({ x: 0, z: 9 }, 1))
    world.dispose()
  }
console.log(
  '16 crossings, 6 descents to the birds and 10 two-way walks from the cove entrances passed at two detail settings.'
)
