import assert from 'node:assert/strict'
import * as T from 'three'
import { detail } from '../src/forms.js'
import { randomSeed } from '../src/paint.js'
import { bridge } from '../src/world/city.js'
import { X, Z, closeUps } from '../src/world/map.js'

for (const cpu of [true, false]) {
  detail(cpu)
  const w = {
    scene: new T.Scene(),
    paints: [],
    cast: Array(53),
    animate: [],
    cpu,
    r: randomSeed(2143019306),
    blocks: [],
    block(...p) {
      this.blocks.push(p)
    },
  }
  bridge(w)
  w.scene.updateMatrixWorld()
  const arch = w.scene.getObjectByName('Мост и ворота')
  const x = X(1518),
    z = Z(225)
  const through = new T.Vector3(0, 0, -1),
    down = new T.Vector3(0, -1, 0)
  const ray = new T.Raycaster()
  let openings = 0,
    width = 0,
    open = false
  for (let k = -106; k <= 106; k++) {
    const u = x + 0.05 * k
    ray.set(new T.Vector3(u, 0.232, z + 1.8), through)
    const clear = !ray.intersectObject(arch, false).length
    if (clear && !open) openings++
    if (clear) width += 0.05
    open = clear
    for (const v of [z - 0.88, z, z + 0.88]) {
      ray.set(new T.Vector3(u, 2, v), down)
      const hit = ray.intersectObject(arch, false)[0]
      assert(hit && Math.abs(hit.point.y - 1.565) < 0.0001, [u, v, hit?.point.y])
      assert(w.blocks.some(([a, b, r]) => Math.hypot(u - a, v - b) < r + 0.31))
    }
  }
  assert(openings === 1 && width > 2.7 && width < 3.05)
  for (const [key, p] of Object.entries(closeUps.fire)) {
    assert(
      w.blocks.every(([a, b, r]) => Math.hypot(p.x - a, p.z - b) > r + 0.4),
      key
    )
  }
  console.log({ cpu, openings, width, landings: Object.keys(closeUps.fire).length })
}
