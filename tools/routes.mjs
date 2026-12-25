import { walker, ready } from '../src/walker.js'
import { createScene } from '../src/game.js'
import * as T from 'three'
import assert from 'node:assert/strict'
await ready
for (const cpu of [true, false])
  for (const zone of [1, 0, 2]) {
    const world = createScene({ render() {}, setRenderTarget() {} }, zone, cpu)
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
console.log('16 traversals completed at two detail settings.')
